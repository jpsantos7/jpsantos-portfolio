import { expect, test } from "@playwright/test";
import { routes } from "./routes";

const pages = routes().filter((r) => /^\/work\/[^/]+$/.test(r));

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
      [320, 568],
      [320, 640],
      [360, 640],
      [1280, 800],
      [1280, 720],
      [1920, 1080],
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
        // The header overlays the Cover: it starts at the top of the page, and the Cover is
        // at least the screen tall. Where the text fits (wide sizes) it is exactly the screen.
        const box = await page.locator(".cs-cover").boundingBox();
        expect(box!.y).toBeCloseTo(0, 0);
        if (width >= 1280) expect(box!.height).toBeCloseTo(height, 0);
        else expect(box!.height).toBeGreaterThanOrEqual(height);
        // The header must not cover the title.
        const header = await page.locator(".site-header").boundingBox();
        const title = await page
          .getByRole("heading", { level: 1 })
          .boundingBox();
        expect(title!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
      });
    }

    test("the Cover text stays above the Cover image without .wrapper's positioning", async ({
      page,
    }) => {
      await page.goto(route);
      // .wrapper is positioned today, which incidentally lifts the text over the
      // out-of-flow image. Take that away: the text must stay on top on its own.
      await page.addStyleTag({ content: ".wrapper { position: static; }" });
      // The title is what a click at its centre reaches, not the image behind it.
      const box = await page.getByRole("heading", { level: 1 }).boundingBox();
      const topIsTitle = await page.evaluate(
        ([x, y]: [number, number]) =>
          !!document.elementFromPoint(x, y)?.closest(".cs-title"),
        [box!.x + box!.width / 2, box!.y + box!.height / 2] as [number, number],
      );
      expect(topIsTitle).toBe(true);
    });

    test("the Cover title's line-height is 1.05 × its font-size (the ink-bar title leading token)", async ({
      page,
    }) => {
      await page.goto(route);
      const [lineHeight, fontSize] = await page
        .locator(".cs-title")
        .evaluate((el) => {
          const style = getComputedStyle(el);
          return [style.lineHeight, style.fontSize];
        });
      expect(
        Math.abs(parseFloat(lineHeight) - 1.05 * parseFloat(fontSize)),
      ).toBeLessThan(0.5);
    });

    test("the Cover title text is positioned, so it paints over every ink bar", async ({
      page,
    }) => {
      await page.goto(route);
      const text = page.locator(".cs-title .cs-title-text");
      await expect(text).toHaveCSS("position", "relative");
      // The bar belongs to the outer span only: no second bar, no doubled padding.
      await expect(text).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(text).toHaveCSS("padding-left", "0px");
      await expect(text).toHaveCSS("padding-right", "0px");
    });

    test("the header never covers a long title, 320x640", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(route);
      // Real copy is longer than any placeholder: grow the text, then check nothing slides
      // under the fixed header and the text, however long, ends inside the first screen.
      await page.evaluate(() => {
        document.querySelector(".cs-title-text")!.textContent =
          "BION: one system for design and code";
        document.querySelector(".cs-outcome span")!.textContent =
          "I helped turn Taquillero, the operator app behind Telpark's autonomous car parks, into one system shared by design and code, and rebuilt the codebase it runs on.";
      });
      const header = await page.locator(".site-header").boundingBox();
      const title = await page.getByRole("heading", { level: 1 }).boundingBox();
      const outcome = await page.locator(".cs-outcome").boundingBox();
      expect(title!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
      expect(outcome!.y + outcome!.height).toBeLessThanOrEqual(640);
    });

    // 060: 1280x720 at 200% zoom. The height is under the breakpoint, so the header is in flow.
    test("the title starts above the fold at 640x360", async ({ page }) => {
      await page.setViewportSize({ width: 640, height: 360 });
      await page.goto(route);
      const title = await page.getByRole("heading", { level: 1 }).boundingBox();
      expect(title!.y).toBeLessThan(360);
    });

    test("a focused Sources link scrolls clear of the fixed header", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(route);
      const link = page.locator(".cs-sources a").first();
      test.skip((await link.count()) === 0, "no Sources on this Case study");
      await link.focus();
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
      const box = await link.boundingBox();
      const header = await page.locator(".site-header").boundingBox();
      expect(box!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
    });

    test("the header is opaque at scroll 0 over the Cover", async ({
      page,
    }) => {
      await page.goto(route);
      const bg = await page
        .locator(".site-header")
        .evaluate((e) => getComputedStyle(e).backgroundColor);
      expect(bg).not.toMatch(/rgba\(.*, 0\)$|^transparent$/);
    });

    test("ends with a next link inside a navigation landmark", async ({
      page,
    }) => {
      await page.goto(route);
      const nav = page.getByRole("navigation", {
        name: "More case studies",
      });
      await expect(nav).toHaveCount(1);
      const href = await nav.getByRole("link").getAttribute("href");
      expect(href).toMatch(/^\/work(\/[^/]+)?$/);
    });
  });
}

test("the header stays in the flow on other pages", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/404.html");
  const position = await page
    .locator(".site-header")
    .evaluate((e) => getComputedStyle(e).position);
  expect(position).toBe("sticky");
  const main = await page.locator("main").boundingBox();
  const header = await page.locator(".site-header").boundingBox();
  expect(main!.y).toBeGreaterThanOrEqual(header!.height);
});
