import { expect, test, type Page } from "@playwright/test";
import { routes } from "./routes";

// Ticket 040: motion and page transitions (decisions 008 and 012). These tests check
// structure and end states, never timing: which photos share a view-transition-name, what
// the reduced-motion rules are, and that nothing stays hidden or displaced once animations
// have run (or when the browser lacks the CSS features).

const caseStudyRoutes = routes().filter((r) => /^\/work\/[^/]+$/.test(r));

const supportsViewTransitionName = (page: Page) =>
  page.evaluate(() => CSS.supports("view-transition-name", "x"));

/** Every element whose computed view-transition-name is not `none`, in document order. */
const transitionNames = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("*")]
      .map((el) => ({
        name: getComputedStyle(el).viewTransitionName,
        cls: el.className,
      }))
      // `root` is the browser's own name for the page.
      .filter((e) => e.name && e.name !== "none" && e.name !== "root"),
  );

test.describe("view transition names", () => {
  test("each Work row Photo shares one unique name with its Case study Cover", async ({
    page,
  }) => {
    await page.goto("/work");
    test.skip(
      !(await supportsViewTransitionName(page)),
      "no view-transition-name in this browser",
    );
    const rows = await page.locator(".work-row").evaluateAll((els) =>
      els.map((row) => ({
        href: row.querySelector("a")?.getAttribute("href") ?? "",
        name: getComputedStyle(row.querySelector(".photo")!).viewTransitionName,
      })),
    );
    expect(rows.length).toBe(caseStudyRoutes.length);
    expect(new Set(rows.map((r) => r.name)).size).toBe(rows.length);
    for (const row of rows) {
      expect(row.name).not.toBe("none");
      await page.goto(row.href);
      const cover = await page
        .locator('.photo[data-crop="cover"]')
        .evaluate((el) => getComputedStyle(el).viewTransitionName);
      expect(cover).toBe(row.name);
    }
  });

  test("no page repeats a name, and only Work rows and Covers (plus the header) have one", async ({
    page,
  }) => {
    await page.goto("/");
    test.skip(
      !(await supportsViewTransitionName(page)),
      "no view-transition-name in this browser",
    );
    for (const route of routes()) {
      await page.goto(route);
      const named = await transitionNames(page);
      const names = named.map((n) => n.name);
      expect(new Set(names).size, `${route}: ${names.join(", ")}`).toBe(
        names.length,
      );
      for (const n of named) {
        const ok = n.name === "site-header" || /\bphoto\b/.test(String(n.cls));
        expect(ok, `${route}: ${n.name} on .${n.cls}`).toBe(true);
      }
      // Home's Project cards do not morph: only Work and the Case study pair do.
      if (route === "/") expect(names).toEqual(["site-header"]);
    }
  });

  test("the header has its own name on every page", async ({ page }) => {
    await page.goto("/");
    test.skip(
      !(await supportsViewTransitionName(page)),
      "no view-transition-name in this browser",
    );
    for (const route of routes()) {
      await page.goto(route);
      const name = await page
        .locator(".site-header")
        .evaluate((el) => getComputedStyle(el).viewTransitionName);
      expect(name, route).toBe("site-header");
    }
  });
});

test.describe("page crossfade", () => {
  /** The animation duration of the root snapshots, read during a same-document transition. */
  const rootFade = (page: Page) =>
    page.evaluate(async () => {
      if (!document.startViewTransition) return null;
      const t = document.startViewTransition(() => {});
      await t.ready;
      const read = (which: "old" | "new") => {
        const s = getComputedStyle(
          document.documentElement,
          `::view-transition-${which}(root)`,
        );
        return {
          duration: s.animationDuration,
          timing: s.animationTimingFunction,
        };
      };
      const out = { old: read("old"), new: read("new") };
      await t.finished;
      return out;
    });

  test("starts at 0.3s on the ease-out curve", async ({ page }) => {
    await page.goto("/about");
    const fade = await rootFade(page);
    test.skip(!fade || fade.old.duration === "", "no view transitions here");
    for (const side of [fade!.old, fade!.new]) {
      expect(side.duration).toBe("0.3s");
      expect(side.timing).toBe("cubic-bezier(0.2, 0.8, 0.2, 1)");
    }
  });

  test("is 0.15s under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about");
    const fade = await rootFade(page);
    test.skip(!fade || fade.old.duration === "", "no view transitions here");
    for (const side of [fade!.old, fade!.new]) {
      expect(parseFloat(side.duration)).toBeLessThanOrEqual(0.15);
    }
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("no Photo morphs", async ({ page }) => {
    for (const route of ["/work", ...caseStudyRoutes.slice(0, 1)]) {
      await page.goto(route);
      const names = (await transitionNames(page)).map((n) => n.name);
      expect(
        names.filter((n) => n !== "site-header"),
        route,
      ).toEqual([]);
    }
  });

  test("nothing rises on load or on scroll", async ({ page }) => {
    const risers: Record<string, string> = {
      "/": ".home-title span, .home-intro",
      [caseStudyRoutes[0] ?? "/work"]:
        ".cs-title, .cs-outcome, .cs-glance, .cs-result",
      "/work": ".work-row",
    };
    for (const [route, selector] of Object.entries(risers)) {
      await page.goto(route);
      const animated = await page
        .locator(selector)
        .evaluateAll(
          (els) =>
            els.filter((el) => getComputedStyle(el).animationName !== "none")
              .length,
        );
      expect(animated, `${route} ${selector}`).toBe(0);
    }
  });
});

test.describe("reading progress", () => {
  const scrollProgress = (page: Page) =>
    page.locator(".cs-progress").evaluate((el) => {
      const m = new DOMMatrix(getComputedStyle(el).transform);
      return m.a;
    });

  test("is on Case study pages only, hidden from assistive tech", async ({
    page,
  }) => {
    await page.goto(caseStudyRoutes[0]!);
    await expect(page.locator(".cs-progress")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await page.goto("/work");
    await expect(page.locator(".cs-progress")).toHaveCount(0);
  });

  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`fills as the page scrolls (${reducedMotion})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto(caseStudyRoutes[0]!);
      test.skip(
        !(await page.evaluate(() =>
          CSS.supports("animation-timeline", "scroll()"),
        )),
        "no scroll-driven animations in this browser",
      );
      // A scaled-to-zero line has no box, so check it is displayed rather than visible.
      await expect(page.locator(".cs-progress")).toHaveCSS("display", "block");
      expect(await scrollProgress(page)).toBeLessThan(0.05);
      await page.evaluate(() =>
        scrollTo(0, document.documentElement.scrollHeight),
      );
      await expect.poll(() => scrollProgress(page)).toBeGreaterThan(0.95);
    });
  }

  test("is linear in the scroll position (half-scroll is about half)", async ({
    page,
  }) => {
    await page.goto(caseStudyRoutes[0]!);
    test.skip(
      !(await page.evaluate(() =>
        CSS.supports("animation-timeline", "scroll()"),
      )),
      "no scroll-driven animations in this browser",
    );
    await page.evaluate(() =>
      scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2),
    );
    await expect
      .poll(async () => Math.abs((await scrollProgress(page)) - 0.5))
      .toBeLessThan(0.08);
  });

  test("is not left on screen where scroll timelines do not exist", async ({
    page,
  }) => {
    await page.goto(caseStudyRoutes[0]!);
    const supported = await page.evaluate(() =>
      CSS.supports("animation-timeline", "scroll()"),
    );
    if (supported) return;
    await expect(page.locator(".cs-progress")).toBeHidden();
  });
});

// Content must be fully visible once animations have run, and wherever they do not run.
// Scroll-driven rises finish as the element's end edge enters the viewport, so each
// candidate is scrolled to the bottom of the viewport first.
const rising =
  ".home-title span, .home-intro, .cs-title, .cs-outcome, .work-row, .cs-glance, .cs-result";

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test.describe(`content is visible after load (${reducedMotion})`, () => {
    test.use({ reducedMotion });

    for (const route of routes()) {
      test(route, async ({ page }) => {
        await page.goto(route);
        await page.evaluate(async () => {
          await Promise.all(
            document
              .getAnimations()
              .filter((a) => a.timeline === document.timeline)
              .map((a) => a.finished),
          );
          for (const el of document.querySelectorAll(
            "main > *, main section, main li",
          ))
            el.scrollIntoView({ block: "end" });
          await new Promise((r) => requestAnimationFrame(() => r(null)));
          await new Promise((r) => requestAnimationFrame(() => r(null)));
        });
        const bad = await page.evaluate((selector) => {
          const out: string[] = [];
          for (const el of document.querySelectorAll(selector)) {
            const s = getComputedStyle(el);
            // A finished animation may leave an identity matrix instead of `none`.
            const moved =
              s.transform !== "none" && !new DOMMatrix(s.transform).isIdentity;
            if (s.opacity !== "1" || moved)
              out.push(`${el.className}: ${s.opacity} ${s.transform}`);
          }
          return out;
        }, rising);
        expect(bad).toEqual([]);
      });
    }
  });
}

test.describe("narrow Case study header", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("below 21rem the header scrolls away with the page, opaque at the top", async ({
    page,
  }) => {
    await page.goto(caseStudyRoutes[0]!);
    const header = page.locator(".site-header");
    await expect(header).toHaveCSS("position", "absolute");
    const bg = await header.evaluate(
      (el) => getComputedStyle(el).backgroundColor,
    );
    expect(bg).not.toBe("rgba(0, 0, 0, 0)");
    expect((await header.boundingBox())!.y).toBe(0);
    await page.evaluate(() => scrollTo(0, 800));
    await expect
      .poll(async () => {
        const box = await header.boundingBox();
        return box!.y + box!.height;
      })
      .toBeLessThan(0);
  });

  test("other pages keep their sticky header", async ({ page }) => {
    await page.goto("/work");
    await expect(page.locator(".site-header")).toHaveCSS("position", "sticky");
  });
});

test.describe("theme change", () => {
  test("the theme fade leaves no name on the header or Photos", async ({
    page,
  }) => {
    await page.goto("/work");
    test.skip(
      !(await supportsViewTransitionName(page)),
      "no view-transition-name in this browser",
    );
    const names = await page.evaluate(() => {
      document.documentElement.classList.add("theme-fade");
      return [...document.querySelectorAll(".site-header, .photo")].map(
        (el) => getComputedStyle(el).viewTransitionName,
      );
    });
    expect(names.length).toBeGreaterThan(1);
    expect(new Set(names)).toEqual(new Set(["none"]));
  });
});
