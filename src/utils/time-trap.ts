// Signed time trap for the contact form (decision 010): the page embeds `<ms>.<hmac>`; a
// submit sooner than MIN_FILL_MS after it, or with a missing or forged token, is a probable
// bot. The message is still delivered, with the subject flagged. No sessions: the token
// carries its own proof. Web Crypto only, so it runs in the Netlify function.

export const MIN_FILL_MS = 3000;
/** A token older than this is flagged too (still delivered), so a slow visitor loses nothing. */
export const MAX_AGE_MS = 60 * 60 * 1000;

export type TimeTrap = "ok" | "too-fast" | "expired" | "invalid";

async function hmac(secret: string, data: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return [...new Uint8Array(sig)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function signTimeTrap(secret: string, now: number) {
  return `${now}.${await hmac(secret, String(now))}`;
}

export async function verifyTimeTrap(
  token: string | null,
  secret: string,
  now: number,
): Promise<TimeTrap> {
  const match = /^(\d{1,15})\.([0-9a-f]{64})$/.exec(token ?? "");
  if (!match) return "invalid";
  const issued = Number(match[1]);
  const expected = await hmac(secret, match[1] as string);
  // Hex of equal length from our own HMAC; a timing leak here reveals nothing useful
  // (the trap only flags a subject), so a plain comparison is enough.
  if (expected !== match[2] || issued > now) return "invalid";
  const age = now - issued;
  return age < MIN_FILL_MS ? "too-fast" : age > MAX_AGE_MS ? "expired" : "ok";
}
