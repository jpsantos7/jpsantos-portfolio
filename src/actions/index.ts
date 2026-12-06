import { defineAction } from "astro:actions";
import {
  CONTACT_FROM_ADDRESS,
  CONTACT_PUBLIC_ADDRESS,
  CONTACT_SIGNING_SECRET,
  RESEND_API_KEY,
  RESEND_API_URL,
} from "astro:env/server";
import {
  type ContactErrors,
  type ContactFields,
  composeEmail,
  readContactFields,
  resendUrl,
  sendContactEmail,
  validateContact,
} from "../utils/contact";
import { DEPLOY_CONTEXT } from "../utils/deploy-context";
import { verifyTimeTrap } from "../utils/time-trap";

export type ContactResult =
  | { status: "sent" }
  | { status: "invalid"; values: ContactFields; errors: ContactErrors }
  | { status: "failed"; values: ContactFields };

// Name of the honeypot field (hidden in contact.astro). Not a name a real field will use.
export const HONEYPOT = "homepage";
export const TRAP_FIELD = "t";

// Form action: no client JS calls it, the Contact page's <form> posts to it and the page
// renders the result in the same response (decision 010).
export const server = {
  contact: defineAction({
    accept: "form",
    handler: async (form): Promise<ContactResult> => {
      // Honeypot filled: a bot. Drop it, and show success so it learns nothing.
      if (String(form.get(HONEYPOT) ?? "") !== "") return { status: "sent" };

      const values = readContactFields(form);
      const errors = validateContact(values);
      if (errors) return { status: "invalid", values, errors };

      // Too fast, or no valid token: still delivered, subject flagged. With no signing
      // secret set there is no trap, so nothing is flagged.
      const trap = CONTACT_SIGNING_SECRET
        ? await verifyTimeTrap(
            String(form.get(TRAP_FIELD) ?? ""),
            CONTACT_SIGNING_SECRET,
            Date.now(),
          )
        : "ok";
      const email = composeEmail(values, trap !== "ok");
      const sent = await sendContactEmail({
        apiKey: RESEND_API_KEY,
        apiUrl: resendUrl(RESEND_API_URL, DEPLOY_CONTEXT),
        from: CONTACT_FROM_ADDRESS ?? "",
        to: CONTACT_PUBLIC_ADDRESS ?? "",
        replyTo: values.email,
        ...email,
      });
      return sent ? { status: "sent" } : { status: "failed", values };
    },
  }),
};
