import { expect, test } from "@playwright/test";
import { routes } from "./routes";

const caseStudies = routes().filter((r) => /^\/work\/[^/]+$/.test(r));

// Safari's Tab key skips links unless a system setting is on (Option-Tab otherwise),
// so Playwright's WebKit cannot walk links with Tab.
const tabSkipsLinks = (browserName: string) => browserName === "webkit";

test.describe("shell on Home", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("landmarks: banner, navigation, main, contentinfo", async ({ page }) => {
    await expect(page.getByRole("banner")).toHaveCount(1);
    await expect(page.getByRole("navigation")).toHaveCount(1);
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.getByRole("contentinfo")).toHaveCount(1);
  });

  test("the skip link is the first tab stop, shows on focus and moves to main", async ({
    page,
    browserName,
  }) => {
    test.skip(tabSkipsLinks(browserName), "Safari Tab skips links");
    await page.keyboard.press("Tab");
    const skip = page.locator(".skip-link");
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
    await page.keyboard.press("Tab");
    // After the jump, focus continues inside or after main, never back in the header.
    const inHeader = await page.evaluate(() =>
      Boolean(document.activeElement?.closest("header")),
    );
    expect(inHeader).toBe(false);
  });

  test("header: home link, nav links and a sticky position", async ({
    page,
  }) => {
    const header = page.locator("header.site-header");
    await expect(header.locator('a[href="/"]')).toHaveCount(1);
    await expect(header.locator("a[href='/'] svg.mark")).toHaveCount(1);
    await expect(header.getByRole("navigation").getByRole("link")).toHaveText([
      /Work/,
      /About/,
      /Contact/,
    ]);
    await expect(header).toHaveCSS("position", "sticky");
  });

  test("footer: ink background, Contact, Privacy and Colophon links", async ({
    page,
  }) => {
    const footer = page.getByRole("contentinfo");
    await expect(footer).toHaveCSS("background-color", "rgb(22, 20, 18)");
    await expect(footer.locator('a[href="/contact"]')).toHaveCount(1);
    await expect(footer.locator('a[href="/privacy"]')).toHaveCount(1);
    await expect(footer.locator('a[href="/about#colophon"]')).toHaveCount(1);
  });

  test("footer stays ink in the dark scheme too", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.getByRole("contentinfo")).toHaveCSS(
      "background-color",
      "rgb(22, 20, 18)",
    );
  });

  test("focus is visible on header links", async ({ page, browserName }) => {
    test.skip(tabSkipsLinks(browserName), "Safari Tab skips links");
    await page.keyboard.press("Tab"); // skip link
    await page.keyboard.press("Tab"); // home link
    const outline = await page.evaluate(
      () => getComputedStyle(document.activeElement!).outlineStyle,
    );
    expect(outline).toBe("solid");
  });
});

test.describe("head metadata", () => {
  test("Home: title, description, canonical, social tags", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("JP Santos — Design Engineer");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://jpsantos.eu",
    );
    await expect(page.locator('meta[name="description"]')).toHaveCount(1);
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute(
      "content",
      "website",
    );
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute(
      "content",
      "en_GB",
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
    await expect(page.locator('meta[name="twitter:site"]')).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  });
});

test.describe("404 page", () => {
  test("is noindex, has no canonical, and keeps the shell", async ({
    page,
  }) => {
    await page.goto("/404.html");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex",
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.getByRole("banner")).toHaveCount(1);
    await expect(page.getByRole("contentinfo")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  });

  test("an unknown path serves the 404 page", async ({ page }) => {
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex",
    );
  });
});

test.describe("sticky header", () => {
  test("is opaque once the page has scrolled (built CSS)", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto("/");
    // Make the page scrollable whatever the placeholder content is.
    await page.evaluate(() => {
      document.querySelector("main")!.style.minBlockSize = "200vh";
    });
    await page.evaluate(() => window.scrollTo(0, 400));
    const header = page.locator("header.site-header");
    await expect
      .poll(() => header.evaluate((el) => getComputedStyle(el).backgroundColor))
      .not.toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
    await expect
      .poll(() =>
        header.evaluate((el) => getComputedStyle(el).borderBlockEndColor),
      )
      .not.toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
  });

  test("stays opaque when scroll-driven animations are unsupported", async ({
    page,
  }) => {
    await page.goto("/");
    const supported = await page.evaluate(() =>
      CSS.supports("animation-timeline: scroll()"),
    );
    test.skip(supported, "only meaningful without scroll-driven animations");
    await expect(page.locator("header.site-header")).not.toHaveCSS(
      "background-color",
      "rgba(0, 0, 0, 0)",
    );
  });

  test("is sticky on a tall viewport and not on a short one", async ({
    page,
  }) => {
    const header = page.locator("header.site-header");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await expect(header).toHaveCSS("position", "sticky");
    await page.setViewportSize({ width: 320, height: 256 });
    await expect(header).toHaveCSS("position", "static");
  });

  test("scroll padding clears the sticky header at 320 and 1280 wide", async ({
    page,
  }) => {
    const sizes: [number, number][] = [
      [320, 700],
      [1280, 800],
    ];
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      const { header, padding } = await page.evaluate(() => ({
        header: document
          .querySelector("header.site-header")!
          .getBoundingClientRect().height,
        padding: parseFloat(
          getComputedStyle(document.documentElement).scrollPaddingBlockStart,
        ),
      }));
      expect(padding, `${width}px`).toBeGreaterThanOrEqual(header);
    }
  });

  test("at 320x256 a focused footer link is not covered", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "Safari Tab skips links");
    await page.setViewportSize({ width: 320, height: 256 });
    await page.goto("/");
    await page.locator('footer a[href="/privacy"]').focus();
    const covered = await page.evaluate(() => {
      const el = document.activeElement!;
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(r.x + 2, r.y + r.height / 2);
      return !(top === el || el.contains(top));
    });
    expect(covered).toBe(false);
  });
});

test("nav marks the current page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("header [aria-current]")).toHaveCount(0);
});

test.describe("link underlines", () => {
  // The nav links are underlined at rest, in yellow (ticket 074); the rest stay plain.
  const plain = [
    ["home mark link", "header a.site-header-home"],
    ["footer call to action", "footer .site-footer-cta a"],
    ["footer Privacy link", 'footer a[href="/privacy"]'],
    ["footer Colophon link", 'footer a[href="/about#colophon"]'],
  ] as const;
  const line = (el: Element) => getComputedStyle(el).textDecorationLine;
  // A transparent underline is no underline to the eye: the footer links rest on one so the
  // hover can fade it in (ticket 079).
  // Runs in the page, so it is self-contained. alpha is that of the computed underline
  // colour (rgb()/rgba() or `color(srgb r g b / a)`), 1 when none is written. An underline
  // with alpha 0 is no underline to the eye: the footer links rest on one so the hover can
  // fade it in (ticket 079).
  const underline = (el: Element) => {
    const s = getComputedStyle(el);
    const m = s.textDecorationColor.match(
      /\/\s*([\d.]+%?)\s*\)|rgba\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*,\s*([\d.]+)\s*\)/,
    );
    const raw = m?.[1] ?? m?.[2];
    const alpha =
      raw === undefined
        ? 1
        : raw.endsWith("%")
          ? parseFloat(raw) / 100
          : parseFloat(raw);
    return {
      alpha,
      visible: alpha === 0 ? "none" : s.textDecorationLine,
    };
  };
  test("nav link: yellow underline at rest", async ({ page }) => {
    await page.goto("/");
    const link = page.locator("header nav a >> nth=0");
    await expect.poll(() => link.evaluate(line)).toBe("underline");
    await expect(link).toHaveCSS(
      "text-decoration-color",
      await page.evaluate(() => {
        const probe = document.createElement("i");
        probe.style.color = "var(--color-yellow)";
        document.body.append(probe);
        const colour = getComputedStyle(probe).color;
        probe.remove();
        return colour;
      }),
    );
  });

  test("prose link: an ink underline on a yellow band, not a yellow underline", async ({
    page,
  }) => {
    await page.goto("/about");
    const link = page.locator("main a:not(.stretched-link)").first();
    const yellow = await page.evaluate(() => {
      const probe = document.createElement("i");
      probe.style.color = "var(--color-yellow)";
      document.body.append(probe);
      const colour = getComputedStyle(probe).color;
      probe.remove();
      return colour;
    });
    const style = await link.evaluate((el) => {
      const cs = getComputedStyle(el);
      return {
        line: cs.textDecorationLine,
        decoration: cs.textDecorationColor,
        colour: cs.color,
        image: cs.backgroundImage,
      };
    });
    expect(style.line).toBe("underline");
    expect(style.decoration).toBe(style.colour);
    expect(style.decoration).not.toBe(yellow);
    expect(style.image).toContain("linear-gradient");
    expect(style.image).toContain(yellow);
  });

  test("prose link: the yellow band grows on hover", async ({ page }) => {
    await page.goto("/about");
    const link = page.locator("main a:not(.stretched-link)").first();
    await link.scrollIntoViewIfNeeded();
    const band = () =>
      link.evaluate((el) =>
        parseFloat(getComputedStyle(el).backgroundSize.split(" ")[1] ?? "0"),
      );
    const before = await band();
    await link.hover();
    await expect.poll(band).toBeGreaterThan(before);
  });

  test("next case study link: no prose band", async ({ page }) => {
    await page.goto("/work/bion-access");
    const link = page.locator(".cs-next a");
    await expect(link).toHaveCSS("background-image", "none");
  });

  test("nav link: the current page's underline is thicker", async ({
    page,
  }) => {
    await page.goto("/about");
    const thickness = (selector: string) =>
      page
        .locator(selector)
        .first()
        .evaluate((el) =>
          parseFloat(getComputedStyle(el).textDecorationThickness),
        );
    const current = await thickness("header nav a[aria-current]");
    const other = await thickness("header nav a:not([aria-current])");
    expect(current).toBeGreaterThan(other);
  });

  for (const [name, selector] of plain) {
    test(`${name}: no underline at rest`, async ({ page }) => {
      await page.goto("/");
      await expect
        .poll(
          async () =>
            (await page.locator(selector).evaluate(underline)).visible,
        )
        .toBe("none");
    });
  }

  test("nav link: the underline thickens on hover", async ({ page }) => {
    await page.goto("/");
    const link = page.locator("header nav a >> nth=0");
    const thickness = () =>
      link.evaluate((el) =>
        parseFloat(getComputedStyle(el).textDecorationThickness),
      );
    const before = await thickness();
    await link.hover();
    await expect.poll(thickness).toBeGreaterThan(before);
  });

  for (const [name, selector] of plain.filter(
    ([name]) => name !== "home mark link",
  )) {
    test(`${name}: underline on hover`, async ({ page }) => {
      await page.goto("/");
      const link = page.locator(selector);
      await link.scrollIntoViewIfNeeded();
      await link.hover();
      await expect
        .poll(async () => (await link.evaluate(underline)).visible)
        .toBe("underline");
      // The fade has settled: the underline colour is fully opaque.
      await expect
        .poll(async () => (await link.evaluate(underline)).alpha)
        .toBe(1);
    });
  }

  test("footer links keep a 24px target and the focus ring", async ({
    page,
  }) => {
    await page.goto("/");
    const link = page.locator('footer a[href="/privacy"]');
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(24);
    await link.focus();
    await expect(link).toHaveCSS("outline-style", "solid");
  });

  test("forced colours restore the underline", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/");
    await expect
      .poll(() => page.locator("header nav a >> nth=0").evaluate(line))
      .toBe("underline");
    await expect
      .poll(() => page.locator('footer a[href="/privacy"]').evaluate(line))
      .toBe("underline");
  });
});

// WCAG 2.4.7: Tab scrolls a footer link into view only as far as its edge, so the 6px focus
// halo (global-styles.css) must still fit: scroll-padding-block-end leaves room for it.
const HALO = 6;
for (const height of [568, 640, 700]) {
  for (const href of ["/privacy", "/about#colophon"]) {
    test(`320x${height}: the focused footer link ${href} and its halo are in the viewport`, async ({
      page,
      browserName,
    }) => {
      await page.setViewportSize({ width: 320, height });
      await page.goto("/404.html");
      const link = page.locator(`.site-footer a[href="${href}"]`);
      if (tabSkipsLinks(browserName)) {
        await link.focus();
      } else {
        for (let i = 0; i < 60; i++) {
          await page.keyboard.press("Tab");
          if (await link.evaluate((e) => e === document.activeElement)) break;
        }
      }
      await expect(link).toBeFocused();
      const bottom = await link.evaluate(
        (e) => e.getBoundingClientRect().bottom,
      );
      expect(bottom + HALO).toBeLessThanOrEqual(height);
    });
  }
}

test("every page has no body margin: the header meets the viewport edge", async ({
  page,
}) => {
  for (const route of ["/", "/404.html"]) {
    await page.goto(route);
    const margin = await page.evaluate(
      () => getComputedStyle(document.body).margin,
    );
    expect(margin, route).toBe("0px");
    const header = await page.locator(".site-header").boundingBox();
    expect(header!.x, route).toBe(0);
    expect(header!.y, route).toBe(0);
  }
});

// 060: --header-clearance is a tuned value, not a measurement. Where the header is sticky or
// fixed, its real height must fit in it, or Cover text and scroll-padding slide under it.
// Below 21rem (336px) a Case study header is absolute (040): it still overlays the Cover at
// first. At 21rem and wider it is fixed; every other page keeps it sticky.
const expectedPosition = (route: string, width: number) =>
  !caseStudies.includes(route) ? "sticky" : width < 336 ? "absolute" : "fixed";
const widths = [320, 360, 390, 600, 640, 768, 1024, 1280, 1440, 2560];

for (const route of [...caseStudies, "/404.html"]) {
  for (const width of widths) {
    test(`the header fits in --header-clearance, ${route} at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      const { height, clearance, position } = await page.evaluate(() => {
        const header = document.querySelector(".site-header")!;
        const probe = document.createElement("div");
        probe.style.blockSize = "var(--header-clearance)";
        document.body.append(probe);
        const clearance = probe.getBoundingClientRect().height;
        probe.remove();
        return {
          height: header.getBoundingClientRect().height,
          clearance,
          position: getComputedStyle(header).position,
        };
      });
      expect(position).toBe(expectedPosition(route, width));
      expect(height).toBeLessThanOrEqual(clearance);
    });
  }
}
