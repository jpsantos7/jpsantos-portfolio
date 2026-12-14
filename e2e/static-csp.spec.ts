import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { routes } from "./routes";

// `astro preview` cannot send Netlify headers, so this applies the header block that
// scripts/security-headers.mjs wrote to dist/_headers (ticket 082) to every document through
// a route handler, and checks no page violates it in Chromium, Firefox and WebKit. What
// Netlify then does with the file is only checkable on a deploy.
const written = readFileSync(join(process.cwd(), "dist", "_headers"), "utf8");
// Header names from Playwright are lowercase; drop any CSP the response already has, so a
// route never carries two (both would enforce).
const withoutCsp = (all: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(all).filter(
      ([name]) => name.toLowerCase() !== "content-security-policy",
    ),
  );
const headers: Record<string, string> = {};
for (const line of written.split("\n")) {
  const m =
    /^\s+(Content-Security-Policy|X-Content-Type-Options|Referrer-Policy):\s*(.+)$/.exec(
      line,
    );
  if (m?.[1] && m[2]) headers[m[1].toLowerCase()] = m[2];
}

test("dist/_headers holds the CSP", () => {
  expect(headers["content-security-policy"]).toContain(
    "script-src 'self' 'sha256-",
  );
});

for (const route of routes()) {
  test(`${route} has no CSP violation under the static headers`, async ({
    page,
  }) => {
    const problems: string[] = [];
    await page.route("**/*", async (r) => {
      const response = await r.fetch();
      const isDocument = r.request().resourceType() === "document";
      await r.fulfill({
        response,
        headers: isDocument
          ? { ...withoutCsp(response.headers()), ...headers }
          : response.headers(),
      });
    });
    await page.addInitScript(() => {
      document.addEventListener("securitypolicyviolation", (e) =>
        (window as unknown as { __csp: string[] }).__csp.push(
          `${e.violatedDirective} ${e.blockedURI}`,
        ),
      );
      (window as unknown as { __csp: string[] }).__csp = [];
    });
    page.on("console", (msg) => {
      if (msg.type() === "error") problems.push(`console error: ${msg.text()}`);
    });
    await page.goto(route, { waitUntil: "load" });
    const violations = await page.evaluate(
      () => (window as unknown as { __csp: string[] }).__csp,
    );
    // Requests still in flight must not reach the handler once the page is gone.
    await page.unrouteAll({ behavior: "ignoreErrors" });
    expect([...violations, ...problems]).toEqual([]);
  });
}
