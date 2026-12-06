import { describe, expect, it } from "vitest";
import { sendContactEmail } from "../src/utils/contact";

const base = {
  apiKey: "re_test_not_real",
  apiUrl: "https://resend.test/emails",
  from: "from@example.test",
  to: "to@example.test",
  replyTo: "visitor@example.com",
  subject: "Subject",
  text: "Body",
};

function fakeFetch(status: number) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchFn = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response("{}", { status });
  }) as unknown as typeof fetch;
  return { calls, fetchFn };
}

describe("sendContactEmail", () => {
  it("posts once to Resend with the key as a bearer token and the visitor as reply_to", async () => {
    const { calls, fetchFn } = fakeFetch(200);
    expect(await sendContactEmail(base, fetchFn)).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe(base.apiUrl);
    const init = calls[0]?.init;
    expect(init?.method).toBe("POST");
    expect((init?.headers as Record<string, string>)["Authorization"]).toBe(
      "Bearer re_test_not_real",
    );
    expect(JSON.parse(String(init?.body))).toEqual({
      from: base.from,
      to: [base.to],
      reply_to: base.replyTo,
      subject: base.subject,
      text: base.text,
    });
  });
  it("is false without a key and does not call out", async () => {
    const { calls, fetchFn } = fakeFetch(200);
    expect(
      await sendContactEmail({ ...base, apiKey: undefined }, fetchFn),
    ).toBe(false);
    expect(calls).toHaveLength(0);
  });
  it("is false when Resend refuses (cap, bad request) or the call throws", async () => {
    for (const status of [400, 429, 500]) {
      expect(await sendContactEmail(base, fakeFetch(status).fetchFn)).toBe(
        false,
      );
    }
    const throwing = (async () => {
      throw new Error("network");
    }) as unknown as typeof fetch;
    expect(await sendContactEmail(base, throwing)).toBe(false);
  });
});

describe("composeEmail", () => {
  const fields = { name: "Ada", email: "ada@example.com", message: "Hi" };
  it("flags the subject only for a suspected bot", async () => {
    const { composeEmail, EMAIL_SPAM_FLAG } =
      await import("../src/utils/contact");
    expect(composeEmail(fields, false).subject).not.toContain(EMAIL_SPAM_FLAG);
    expect(composeEmail(fields, true).subject).toContain(EMAIL_SPAM_FLAG);
  });
  it("carries the visitor's text in the body, never in the subject", async () => {
    const { composeEmail } = await import("../src/utils/contact");
    const email = composeEmail(fields, false);
    expect(email.text).toContain("Ada");
    expect(email.text).toContain("Hi");
    expect(email.subject).not.toContain("Ada");
  });
});
