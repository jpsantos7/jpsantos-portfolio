import { expect, test, type Page } from "@playwright/test";

// Ticket 079: the Photo colour reveal and the link hovers ease instead of jumping. These
// tests read computed transitions and the colour copy's markup, never timing.

const transitionOf = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        properties: s.transitionProperty.split(", "),
        durations: s.transitionDuration.split(", "),
      };
    });

const durationFor = (
  t: { properties: string[]; durations: string[] },
  property: string,
) => t.durations[t.properties.indexOf(property)];

const photoHosts = [
  ["/work/", ".work-row"],
  ["/", ".project-card"],
] as const;

for (const [path, host] of photoHosts) {
  test.describe(`${host} Photo colour layer`, () => {
    test("is a decorative copy of the same image, loaded once", async ({
      page,
    }) => {
      const requests: string[] = [];
      page.on("request", (r) => {
        if (r.resourceType() === "image") requests.push(r.url());
      });
      await page.goto(path);
      const imgs = page
        .locator(`${host} .photo img`)
        .first()
        .locator("xpath=..");
      await expect(imgs.locator("img")).toHaveCount(2);
      const [duo, colour] = await imgs.locator("img").evaluateAll((els) =>
        els.map((el) => ({
          cls: el.className,
          alt: el.getAttribute("alt"),
          hidden: el.getAttribute("aria-hidden"),
        })),
      );
      expect(duo?.cls).not.toContain("photo-colour");
      expect(colour?.cls).toContain("photo-colour");
      expect(colour?.alt).toBe("");
      expect(colour?.hidden).toBe("true");
      await imgs.locator("img").first().scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          imgs
            .locator("img")
            .evaluateAll((els) =>
              els.every((e) => (e as HTMLImageElement).complete),
            ),
        )
        .toBe(true);
      const urls = await imgs
        .locator("img")
        .evaluateAll((els) =>
          els.map((e) => (e as HTMLImageElement).currentSrc),
        );
      expect(urls[0]).toBeTruthy();
      expect(urls[1]).toBe(urls[0]);
      const hits = requests.filter((u) => u === urls[0]);
      expect(hits.length).toBeLessThanOrEqual(1);
    });

    test("fades over 0.6s; on a Work row the zoom moves both layers", async ({
      page,
    }) => {
      await page.goto(path);
      const colour = await transitionOf(page, `${host} .photo-colour`);
      expect(durationFor(colour, "opacity")).toBe("0.6s");
      const duo = await transitionOf(
        page,
        `${host} .photo img:not(.photo-colour)`,
      );
      if (host === ".work-row") {
        expect(durationFor(colour, "transform")).toBe("0.8s");
        expect(durationFor(duo, "transform")).toBe("0.8s");
      } else {
        // Project cards do not zoom.
        expect(colour.properties).not.toContain("transform");
        expect(duo.properties).not.toContain("transform");
      }
    });

    test("reduced motion: 0.15s fade, no transform transition", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      const colour = await transitionOf(page, `${host} .photo-colour`);
      expect(durationFor(colour, "opacity")).toBe("0.15s");
      expect(colour.properties).not.toContain("transform");
      const duo = await transitionOf(
        page,
        `${host} .photo img:not(.photo-colour)`,
      );
      expect(duo.properties).not.toContain("transform");
    });
  });
}

test.describe("no hover (touch)", () => {
  test.use({ hasTouch: true, isMobile: true });

  for (const [path, host] of photoHosts) {
    test(`${host}: the colour copy is not displayed, so never fetched`, async ({
      page,
      browserName,
    }) => {
      test.skip(
        browserName !== "chromium",
        "isMobile is Chromium and WebKit only",
      );
      await page.goto(path);
      expect(
        await page.evaluate(() => matchMedia("(hover: hover)").matches),
      ).toBe(false);
      const display = await page
        .locator(`${host} .photo-colour`)
        .first()
        .evaluate((el) => getComputedStyle(el).display);
      expect(display).toBe("none");
    });
  }
});

test("only Work rows and Project cards get a colour layer", async ({
  page,
}) => {
  for (const path of ["/", "/work/", "/about/"]) {
    await page.goto(path);
    const bad = await page
      .locator(".photo-colour")
      .evaluateAll(
        (els) =>
          els.filter((e) => !e.closest(".work-row, .project-card")).length,
      );
    expect(bad).toBe(0);
  }
});

const linkSelectors: [string, string, string[]][] = [
  ["/about/", "main a:not(.stretched-link)", ["background-size"]],
  [
    "/work/",
    ".work-title a",
    ["text-decoration-color", "text-decoration-thickness"],
  ],
  [
    "/",
    ".project-title a",
    ["text-decoration-color", "text-decoration-thickness"],
  ],
  ["/", ".site-header nav a", ["text-decoration-thickness"]],
  ["/", ".site-footer a", ["text-decoration-color"]],
];

for (const [path, selector, properties] of linkSelectors) {
  test(`link hover on ${selector} eases over 0.3s`, async ({ page }) => {
    await page.goto(path);
    const t = await transitionOf(page, selector);
    for (const p of properties) expect(durationFor(t, p)).toBe("0.3s");
  });
  test(`link hover on ${selector} eases over 0.15s when reduced`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    const t = await transitionOf(page, selector);
    for (const p of properties) expect(durationFor(t, p)).toBe("0.15s");
  });
}
