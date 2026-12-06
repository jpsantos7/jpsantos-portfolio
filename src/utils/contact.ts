// Contact form logic with no framework in it, so Vitest covers it (ticket 041).
// The server is the only validator (authorship protocol rule 12; no client validation).

export const FIELD_NAMES = ["name", "email", "message"] as const;
export type FieldName = (typeof FIELD_NAMES)[number];
export type ContactFields = Record<FieldName, string>;
export type FieldError = "required" | "invalid" | "too-long";
export type ContactErrors = Partial<Record<FieldName, FieldError>>;

const MAX = { name: 200, email: 254, message: 5000 } as const;
// Deliberately loose: one @, no spaces, a dot in the domain. Delivery is the real check.
// No whitespace and no format characters (zero-width space, joiners, BOM), which `\s` misses.
const EMAIL = /^[^\s\p{Cf}@]+@[^\s\p{Cf}@]+\.[^\s\p{Cf}@]+$/u;

/** Reads the three fields from a submitted form: trimmed strings, anything else is empty. */
export function readContactFields(form: FormData): ContactFields {
  const text = (key: FieldName) => {
    const value = form.get(key);
    return typeof value === "string" ? value.trim() : "";
  };
  return { name: text("name"), email: text("email"), message: text("message") };
}

// No visible characters: only whitespace and format characters (zero-width space, joiners, BOM).
const visible = (value: string) => value.replace(/[\s\p{Cf}]/gu, "");

/** Null when valid, else one error code per failing field (the page maps codes to wording). */
export function validateContact(fields: ContactFields): ContactErrors | null {
  const errors: ContactErrors = {};
  for (const key of FIELD_NAMES) {
    const value = fields[key];
    if (visible(value) === "") errors[key] = "required";
    else if (value.length > MAX[key]) errors[key] = "too-long";
    else if (key === "email" && !EMAIL.test(value)) errors[key] = "invalid";
  }
  return Object.keys(errors).length > 0 ? errors : null;
}

// Owner-facing email subject: PLACEHOLDER until the owner writes it (protocol rule 1).
export const EMAIL_SUBJECT = "PLACEHOLDER: contact email subject";
export const EMAIL_SPAM_FLAG = "PLACEHOLDER: possible spam flag";

/** Subject and plain-text body for the owner's inbox. A flagged message is still delivered. */
export function composeEmail(fields: ContactFields, flagged: boolean) {
  return {
    subject: flagged ? `${EMAIL_SPAM_FLAG} ${EMAIL_SUBJECT}` : EMAIL_SUBJECT,
    text: `name: ${fields.name}\nemail: ${fields.email}\n\n${fields.message}`,
  };
}

export const RESEND_URL = "https://api.resend.com/emails";

const LOCAL_HOSTS: ReadonlySet<string> = new Set(["localhost", "127.0.0.1"]);

/**
 * Only e2e overrides the endpoint, and only with a local stub. Production, and any other host,
 * send to Resend itself, key and all.
 */
export function resendUrl(configured: string | undefined, context: string) {
  if (context === "production" || !configured) return RESEND_URL;
  try {
    return LOCAL_HOSTS.has(new URL(configured).hostname)
      ? configured
      : RESEND_URL;
  } catch {
    return RESEND_URL;
  }
}

export interface ResendMessage {
  /** Undefined (non-production): nothing is sent and the caller takes the fallback. */
  apiKey: string | undefined;
  apiUrl: string;
  from: string;
  to: string;
  replyTo: string;
  subject: string;
  text: string;
}

/** One `fetch` to Resend. True only on a 2xx; a cap (429), refusal or network error is false. */
export async function sendContactEmail(
  message: ResendMessage,
  fetchFn: typeof fetch = fetch,
): Promise<boolean> {
  if (!message.apiKey) return false;
  try {
    const response = await fetchFn(message.apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${message.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: message.from,
        to: [message.to],
        reply_to: message.replyTo,
        subject: message.subject,
        text: message.text,
      }),
      signal: AbortSignal.timeout(8000),
    });
    return response.ok;
  } catch {
    return false;
  }
}
