import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  MAX,
  readContactFields,
  resendUrl,
  RESEND_URL,
  validateContact,
} from "../src/utils/contact";

const good = { name: "Ada", email: "ada@example.com", message: "Hello" };

describe("validateContact", () => {
  it("accepts a complete, valid message", () => {
    expect(validateContact(good)).toBeNull();
  });
  it("requires each field, treating whitespace as empty", () => {
    expect(validateContact({ name: " ", email: "", message: "\n" })).toEqual({
      name: "required",
      email: "required",
      message: "required",
    });
  });
  it("treats a value with no visible characters (zero-width, format, spaces) as empty", () => {
    const hidden = "\u200b\u200d\u2060 \ufeff";
    expect(
      validateContact({ name: hidden, email: hidden, message: hidden }),
    ).toEqual({ name: "required", email: "required", message: "required" });
  });
  it("rejects an email without a domain or with spaces", () => {
    for (const email of [
      "ada",
      "ada@",
      "ada@x",
      "a da@example.com",
      "ada@exam\u200Bple.com",
      "ada\u200B@example.com",
      "ada@example.com\uFEFF",
    ]) {
      expect(validateContact({ ...good, email })?.email).toBe("invalid");
    }
  });
  it("caps each field's length", () => {
    expect(validateContact({ ...good, name: "n".repeat(201) })?.name).toBe(
      "too-long",
    );
    expect(
      validateContact({ ...good, message: "m".repeat(5001) })?.message,
    ).toBe("too-long");
    expect(
      validateContact({ ...good, email: `${"a".repeat(250)}@x.eu` })?.email,
    ).toBe("too-long");
  });
});

describe("readContactFields", () => {
  it("trims strings and turns missing or non-string values into empty", () => {
    const form = new FormData();
    form.set("name", "  Ada ");
    form.set("message", new File(["x"], "x.txt"));
    expect(readContactFields(form)).toEqual({
      name: "Ada",
      email: "",
      message: "",
    });
  });
});

describe("resendUrl", () => {
  it("honours a local override everywhere except production", () => {
    expect(resendUrl("http://localhost:1/emails", "")).toBe(
      "http://localhost:1/emails",
    );
    expect(resendUrl("http://127.0.0.1:2/e", "deploy-preview")).toBe(
      "http://127.0.0.1:2/e",
    );
  });
  it("ignores an override that is not local, or not a URL", () => {
    for (const url of [
      "http://evil.test/e",
      "https://api.resend.com.evil.test/emails",
      "http://localhost.evil.test/e",
      "not a url",
    ])
      expect(resendUrl(url, "deploy-preview"), url).toBe(RESEND_URL);
  });
  it("always uses Resend itself in production", () => {
    expect(resendUrl("http://evil.test/e", "production")).toBe(RESEND_URL);
    expect(resendUrl(undefined, "production")).toBe(RESEND_URL);
  });
  it("falls back to Resend when nothing is configured", () => {
    expect(resendUrl(undefined, "")).toBe(RESEND_URL);
  });
});

describe("too-long messages", () => {
  const page = readFileSync("src/pages/contact.astro", "utf8");

  it("are built from MAX, grouped en-GB, with no limit typed into the page", () => {
    expect(MAX).toEqual({ name: 200, email: 254, message: 5000 });
    expect(MAX.message.toLocaleString("en-GB")).toBe("5,000");
    for (const key of Object.keys(MAX)) {
      expect(page).toContain(`count(MAX.${key})`);
    }
    expect(page).not.toMatch(/Shorten your [a-z ]+ to \d/);
  });
});
