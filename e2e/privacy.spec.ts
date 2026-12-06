import { expect, test } from "@playwright/test";
import { expectNoSkippedHeadingLevels } from "./headings";
import { routes } from "./routes";

// Sections follow the GDPR Art. 13 checklist of vault ticket 025, in its order.
const SECTIONS = [
  "controller",
  "data",
  "purpose",
  "processors",
  "retention",
  "rights",
  "device",
  "updated",
];

test("/privacy is a built route", () => {
  expect(routes()).toContain("/privacy/");
});

test("sections are labelled regions, one h2 each, in Art. 13 order, no skipped levels", async ({
  page,
}) => {
  await page.goto("/privacy");
  const expected = SECTIONS.map((s) => `privacy-${s}-heading`);
  expect(
    await page.locator("main h2").evaluateAll((hs) => hs.map((h) => h.id)),
  ).toEqual(expected);
  expect(
    await page
      .locator("main section[aria-labelledby]")
      .evaluateAll((els) => els.map((e) => e.getAttribute("aria-labelledby"))),
  ).toEqual(expected);
  await expectNoSkippedHeadingLevels(page);
});

test("is indexed, with a canonical, and is not in the main nav", async ({
  page,
}) => {
  await page.goto("/privacy");
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  await expect(page.locator('header nav a[href="/privacy"]')).toHaveCount(0);
});

test("last updated is a semantic time element", async ({ page }) => {
  await page.goto("/privacy");
  const time = page.locator("#privacy-updated-heading ~ * time[datetime]");
  await expect(time).toHaveCount(1);
  await expect(time).toHaveAttribute("datetime", /^\d{4}-\d{2}-\d{2}$/);
});
