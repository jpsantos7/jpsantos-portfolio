import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { contactPorts } from "../scripts/preview-port.mjs";
import { PRERENDER_HOLD_SCRIPT } from "../src/scripts/prerender-hold";
import { THEME_SCRIPT } from "../src/scripts/theme-init";
import { SPECULATION_RULES_JSON } from "../src/utils/speculation-rules";
import { htmlFileFor, routes } from "./routes";

// Ticket 080: Speculation Rules prerender the link a visitor is about to open, so the
// Work row to Cover view transition finds the new page's photo loaded.

const staticRoutes = routes();
const caseStudy = staticRoutes.find((r) => /^\/work\/[^/]+$/.test(r)) ?? "";

type Rules = {
  prerender: { eagerness: string; where: { and: unknown[] } }[];
};

const readRules = async (page: import("@playwright/test").Page) =>
  page.evaluate(() => {
    const el = document.querySelector('script[type="speculationrules"]');
    return el?.textContent ?? null;
  });

// The Contact CSP allows the script by the hash of SPECULATION_RULES_JSON
// (src/middleware.ts), so the emitted bytes must equal it exactly.
test("every built page inlines exactly SPECULATION_RULES_JSON", () => {
  for (const route of staticRoutes) {
    const html = readFileSync(
      join(process.cwd(), "dist", htmlFileFor(route)),
      "utf8",
    );
    const text =
      /<script[^>]*type="speculationrules"[^>]*>([\s\S]*?)<\/script>/.exec(
        html,
      )?.[1];
    expect(text, route).toBe(SPECULATION_RULES_JSON);
  }
});

// Same for both inline scripts: each CSP hash is of its source export.
test("every built page inlines exactly THEME_SCRIPT and PRERENDER_HOLD_SCRIPT", () => {
  for (const route of staticRoutes) {
    const html = readFileSync(
      join(process.cwd(), "dist", htmlFileFor(route)),
      "utf8",
    );
    expect(html, route).toContain(`<script>${THEME_SCRIPT}</script>`);
    expect(html, route).toContain(`<script>${PRERENDER_HOLD_SCRIPT}</script>`);
  }
});

test("the rise is paused while html[data-prerendering] is set and resumes without it", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const state = () =>
    page.evaluate(
      () =>
        getComputedStyle(document.querySelector(".rise-on-load")!)
          .animationPlayState,
    );
  await page.evaluate(
    () => (document.documentElement.dataset["prerendering"] = ""),
  );
  expect(await state()).toBe("paused");
  await page.evaluate(
    () => delete document.documentElement.dataset["prerendering"],
  );
  expect(await state()).toBe("running");
});

for (const route of staticRoutes) {
  test(`${route} carries valid speculation rules that skip Contact and files`, async ({
    page,
  }) => {
    await page.goto(route);
    const text = await readRules(page);
    expect(text).not.toBeNull();
    const rules = JSON.parse(text ?? "") as Rules;
    expect(rules.prerender[0]?.eagerness).toBe("moderate");
    const json = JSON.stringify(rules.prerender[0]?.where);
    expect(json).toContain('"/contact"');
    expect(json).toContain('"/contact/*"');
    expect(json).toContain('"/*.*"');
    expect(json).toContain("nofollow");
  });
}

test("no CSP or console errors on the pages that load rules", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(m.text());
  });
  for (const route of ["/", "/work", caseStudy, "/about"]) {
    await page.goto(route);
  }
  expect(problems).toEqual([]);
});

test.describe("Contact page under its CSP", () => {
  test.use({ baseURL: `http://localhost:${contactPorts().dev}` });

  test("loads the rules without a CSP violation", async ({ page }) => {
    const problems: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") problems.push(m.text());
    });
    await page.goto("/contact");
    expect(await readRules(page)).not.toBeNull();
    expect(problems).toEqual([]);
  });
});
