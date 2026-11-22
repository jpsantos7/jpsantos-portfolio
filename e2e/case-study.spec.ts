import { expect, test } from "@playwright/test";
import { routes } from "./routes";

const pages = routes().filter((r) => /^\/work\/[^/]+\/$/.test(r));

test("every published Case study has a page", () => {
  expect(pages.length).toBeGreaterThan(0);
});

for (const route of pages) {
  test.describe(route, () => {
    test("title and description follow the Outcome, with one h1", async ({
      page,
    }) => {
      await page.goto(route);
      const h1 = page.getByRole("heading", { level: 1 });
      await expect(h1).toHaveCount(1);
      const title = (await h1.textContent())?.trim();
      await expect(page).toHaveTitle(`${title} — JP Santos`);
      const outcome = (await page.locator(".cs-outcome").textContent())?.trim();
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        "content",
        outcome ?? "",
      );
    });

    test("opens on a full-screen eager Cover", async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(route);
      const cover = page.locator('.photo[data-crop="cover"]');
      expect((await cover.boundingBox())?.height).toBe(800);
      await expect(cover.locator("img")).toHaveAttribute(
        "fetchpriority",
        "high",
      );
    });

    for (const [width, height] of [
      [320, 640],
      [360, 640],
      [1280, 800],
    ] as const) {
      test(`title and Outcome are on screen at load, ${width}x${height}`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height });
        await page.goto(route);
        await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({
          ratio: 1,
        });
        await expect(page.locator(".cs-outcome")).toBeInViewport({ ratio: 1 });
      });
    }

    test("ends with a next link inside a navigation landmark", async ({
      page,
    }) => {
      await page.goto(route);
      const nav = page.getByRole("navigation", {
        name: /^PLACEHOLDER: Case study navigation label/,
      });
      await expect(nav).toHaveCount(1);
      const href = await nav.getByRole("link").getAttribute("href");
      expect(href).toMatch(/^\/work(\/[^/]+)?$/);
    });
  });
}
