import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { routes } from "./routes";

const dir = join(import.meta.dirname, "../src/content/case-studies");

// Published Case studies, read from the content files (the same data the Colophon uses).
const studies = readdirSync(dir)
  .filter((f) => f.endsWith(".md"))
  .map((f) => {
    const front = readFileSync(join(dir, f), "utf8").split("---")[1] ?? "";
    const line = (key: string) =>
      new RegExp(`^\\s*${key}: "?(.+?)"?$`, "m").exec(front)?.[1] ?? "";
    return {
      slug: f.replace(/\.md$/, ""),
      draft: line("draft") === "true",
      sourceUrl: line("sourceUrl"),
      photographer: line("photographer"),
    };
  })
  .filter((s) => !s.draft);

const CAPABILITIES = [
  "design-systems",
  "accessibility",
  "ui-engineering",
  "interaction",
  "collaboration",
  "ai",
];

test("/about is a built route", () => {
  expect(routes()).toContain("/about/");
});

test("one h1, and headings never skip a level", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  const levels = await page
    .locator("main :is(h1, h2, h3, h4)")
    .evaluateAll((hs) => hs.map((h) => Number(h.tagName[1])));
  expect(levels[0]).toBe(1);
  levels.forEach((level, i) => {
    if (i > 0) expect(level - levels[i - 1]!).toBeLessThanOrEqual(1);
  });
});

test("the band, bio, portrait and experience come before How I work", async ({
  page,
}) => {
  await page.goto("/about");
  const order = await page.evaluate(() => {
    const at = (sel: string) => {
      const el = document.querySelector(sel);
      return el ? el.getBoundingClientRect().top + scrollY : -1;
    };
    return [
      at(".about-band"),
      at(".about-bio"),
      at(".about-bio .figure"),
      at("#about-experience-heading"),
      at("#about-work-heading"),
    ];
  });
  expect(order.every((n) => n >= 0)).toBe(true);
  expect(order).toEqual([...order].sort((a, b) => a - b));
});

test("How I work has six capability sections in order; five link to a Case study that exists, the AI one has no link", async ({
  page,
  request,
}) => {
  await page.goto("/about");
  const sections = page.locator("[data-capability]");
  await expect(sections).toHaveCount(6);
  expect(
    await sections.evaluateAll((els) =>
      els.map((e) => e.getAttribute("data-capability")),
    ),
  ).toEqual(CAPABILITIES);
  for (const id of CAPABILITIES) {
    const links = page.locator(`[data-capability="${id}"] a`);
    if (id === "ai") {
      await expect(links).toHaveCount(0);
      continue;
    }
    await expect(links).toHaveCount(1);
    const href = (await links.getAttribute("href")) ?? "";
    const slug = /^\/work\/([^/]+)\/$/.exec(href)?.[1];
    expect(
      studies.map((s) => s.slug),
      href,
    ).toContain(slug);
    expect((await request.get(href)).ok(), href).toBe(true);
  }
});

test("the capability sections are not landmark regions", async ({ page }) => {
  await page.goto("/about");
  await expect(page.locator("[data-capability][aria-labelledby]")).toHaveCount(
    0,
  );
});

test("the band Photo covers the text block at 320px (400% zoom)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/about");
  const photo = await page.locator(".about-band .photo").boundingBox();
  const text = await page.locator(".about-band-text").boundingBox();
  expect(photo!.y).toBeLessThanOrEqual(text!.y);
  expect(photo!.y + photo!.height).toBeGreaterThanOrEqual(
    text!.y + text!.height - 1,
  );
});

test("CV, GitHub and LinkedIn links are present; no skills list", async ({
  page,
}) => {
  await page.goto("/about");
  for (const id of ["cv", "github", "linkedin"]) {
    await expect(page.locator(`[data-link="${id}"]`)).toHaveCount(1);
  }
  await expect(page.getByRole("heading", { name: /skills/i })).toHaveCount(0);
});

test("the footer Colophon link reaches #colophon", async ({ page }) => {
  await page.goto("/");
  await page.locator('footer a[href="/about#colophon"]').click();
  await expect(page).toHaveURL(/\/about\/?#colophon$/);
  await expect(page.locator("#colophon")).toBeInViewport();
});

test("the Colophon is the last section and credits every cover and the band", async ({
  page,
}) => {
  await page.goto("/about");
  const last = await page
    .locator(".about-sections > section")
    .last()
    .getAttribute("id");
  expect(last).toBe("colophon");
  const credits = page.locator("#colophon [data-credits] li a");
  // Every published Case study cover, plus the About band.
  await expect(credits).toHaveCount(studies.length + 1);
  // The band's credit comes first, from the About data.
  // about.ts imports image files, which Playwright cannot load, so read its source.
  const data = readFileSync(
    join(import.meta.dirname, "../src/data/about.ts"),
    "utf8",
  );
  const field = (key: string) =>
    new RegExp(`${key}: "(.+?)"`).exec(data)?.[1] ?? "";
  const band = {
    sourceUrl: field("sourceUrl"),
    photographer: field("photographer"),
  };
  expect(band.sourceUrl).not.toBe("");
  expect(
    await credits
      .first()
      .evaluate((e) => [e.getAttribute("href"), e.textContent?.trim()]),
  ).toEqual([band.sourceUrl, band.photographer]);
  // Stand-in sources repeat one URL, so compare the whole list, not one link per URL.
  const shown = await credits.evaluateAll((els) =>
    els.map((e) => [e.getAttribute("href"), e.textContent?.trim()]),
  );
  for (const s of studies) {
    expect(shown).toContainEqual([s.sourceUrl, s.photographer]);
  }
});

for (const width of [320, 360, 1280]) {
  test(`no horizontal scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/about");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
