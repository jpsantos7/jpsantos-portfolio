import { expect, type Page } from "@playwright/test";

/** The page's main headings start at h1 and never skip a level going down. */
export async function expectNoSkippedHeadingLevels(page: Page) {
  const levels = await page
    .locator("main :is(h1, h2, h3, h4)")
    .evaluateAll((hs) => hs.map((h) => Number(h.tagName[1])));
  expect(levels[0]).toBe(1);
  levels.forEach((level, i) => {
    if (i > 0) expect(level - levels[i - 1]!).toBeLessThanOrEqual(1);
  });
}
