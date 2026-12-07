import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { routes } from "./routes";

// axe runs on Chromium only (launch quality bar).
test.skip(
  ({ browserName }) => browserName !== "chromium",
  "axe scan runs on Chromium only",
);

for (const colorScheme of ["light", "dark"] as const) {
  for (const route of routes()) {
    test(`axe: ${route} in ${colorScheme} scheme`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(route);
      // Scan the settled page: axe blends colours, so text still rising in (opacity below
      // 1, ticket 040) reads as low contrast.
      await page.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((a) => a.timeline === document.timeline)
            .map((a) => a.finished),
        ),
      );
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations).toEqual([]);
    });
  }
}
