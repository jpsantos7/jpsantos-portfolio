import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const dir = join(import.meta.dirname, "../src/content/case-studies");
const expected = readdirSync(dir)
  .filter((f) => f.endsWith(".md"))
  .map((f) => {
    const front = readFileSync(join(dir, f), "utf8").split("---")[1] ?? "";
    const line = (key: string) =>
      new RegExp(`^${key}: (.+)$`, "m").exec(front)?.[1];
    return {
      id: f.replace(/\.md$/, ""),
      order: Number(line("order")),
      draft: line("draft") === "true",
    };
  })
  .filter((e) => !e.draft)
  .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
  .map((e) => e.id);

test("one h1 with the name and title, then h2 sections with h3 cards", async ({
  page,
}) => {
  await page.goto("/");
  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveCount(1);
  await expect(h1).toContainText("João Santos");
  await expect(h1).toContainText("Design Engineer");
  await expect(page.getByRole("heading", { level: 3 })).toHaveCount(
    expected.length,
  );
});

test("sections come in the decided order, contact last", async ({ page }) => {
  await page.goto("/");
  const order = await page
    .locator("main [data-section]")
    .evaluateAll((els) => els.map((e) => e.getAttribute("data-section")));
  expect(order).toEqual(["hero", "positioning", "work", "about", "contact"]);
});

test("the hero has no link, and the h1 comes before the portrait in the DOM", async ({
  page,
}) => {
  await page.goto("/");
  const hero = page.locator('[data-section="hero"]');
  await expect(hero.getByRole("link")).toHaveCount(0);
  const portraitAfterH1 = await hero.evaluate(
    (el) =>
      !!(
        el
          .querySelector("h1")!
          .compareDocumentPosition(el.querySelector("img")!) &
        Node.DOCUMENT_POSITION_FOLLOWING
      ),
  );
  expect(portraitAfterH1).toBe(true);
  await expect(hero.getByRole("img")).toHaveAttribute("alt", /.+/);
});

test("one card per published Case study, each linking to its page", async ({
  page,
}) => {
  await page.goto("/");
  const cards = page.locator(".project-card");
  await expect(cards).toHaveCount(expected.length);
  const hrefs = await page
    .locator(".project-card a")
    .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(hrefs).toEqual(expected.map((id) => `/work/${id}`));
  for (const card of await cards.all()) {
    await expect(card.getByRole("link")).toHaveCount(1);
    await expect(card.locator(".photo")).toHaveCount(1);
  }
});

test("a card leads with its Outcome, then the title", async ({ page }) => {
  await page.goto("/");
  const first = page.locator(".project-card").first();
  const outcomeFirst = await first.evaluate(
    (el) =>
      !!(
        el
          .querySelector(".project-outcome")!
          .compareDocumentPosition(el.querySelector(".project-title")!) &
        Node.DOCUMENT_POSITION_FOLLOWING
      ),
  );
  expect(outcomeFirst).toBe(true);
});

test("a focused card link shows a visible focus ring", async ({ page }) => {
  await page.goto("/");
  const link = page.locator(".project-card a").first();
  await link.focus();
  const outline = await link.evaluate(
    (a) => getComputedStyle(a, "::after").outlineStyle,
  );
  expect(outline).toBe("solid");
});

test("About teaser links /about and Contact prompt links /contact", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.locator('[data-section="about"]').getByRole("link"),
  ).toHaveAttribute("href", "/about");
  await expect(
    page.locator('[data-section="contact"]').getByRole("link"),
  ).toHaveAttribute("href", "/contact");
});

test("the portrait bleeds to the inline-end edge from 48rem, and the page never scrolls sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto("/");
  const right = await page
    .locator('[data-section="hero"] img')
    .evaluate((img) => img.getBoundingClientRect().right);
  const width = await page.evaluate(() => document.documentElement.clientWidth);
  expect(Math.round(right)).toBe(width);
  // 400% zoom of 1280 is 320 CSS px; also check a mid width.
  for (const w of [320, 768]) {
    await page.setViewportSize({ width: w, height: 900 });
    const m = await page.evaluate(() => ({
      s: document.documentElement.scrollWidth,
      c: document.documentElement.clientWidth,
    }));
    expect(m.s).toBeLessThanOrEqual(m.c);
  }
});

test("JSON-LD is present on Home, parses, and has the Person and WebSite", async ({
  page,
}) => {
  await page.goto("/");
  const scripts = page.locator('script[type="application/ld+json"]');
  await expect(scripts).toHaveCount(1);
  const data = JSON.parse((await scripts.textContent()) ?? "");
  const types = data["@graph"].map((n: { "@type": string }) => n["@type"]);
  expect(types).toEqual(["Person", "WebSite"]);
  const person = data["@graph"][0];
  expect(person.name).toBe("João Santos");
  expect(person.alternateName).toBe("JP Santos");
  expect(person.jobTitle).toBe("Design Engineer");
  expect(person.url).toBe("https://jpsantos.eu");
  expect(person.sameAs).toHaveLength(2);
  expect(person.worksFor.name).toBe("Premium Minds");
});

for (const route of [
  "/work",
  "/about",
  ...expected.map((id) => `/work/${id}`),
]) {
  test(`${route} emits no ld+json`, async ({ page }) => {
    await page.goto(route);
    await expect(
      page.locator('script[type="application/ld+json"]'),
    ).toHaveCount(0);
  });
}

test("no word of the h1 breaks across lines from 320 to 1440px", async ({
  page,
}) => {
  await page.goto("/");
  for (const width of [
    320, 360, 480, 600, 767, 768, 790, 820, 900, 1024, 1280, 1440,
  ]) {
    await page.setViewportSize({ width, height: 900 });
    const split = await page.locator(".home-title").evaluate((h1) => {
      const words: string[] = [];
      const walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        for (const m of (n.textContent ?? "").matchAll(/\S+/g)) {
          const r = document.createRange();
          r.setStart(n, m.index);
          r.setEnd(n, m.index + m[0].length);
          if (r.getClientRects().length > 1) words.push(m[0]);
        }
      }
      return words;
    });
    expect(split, `at ${width}px`).toEqual([]);
  }
});

test("the portrait keeps its frame: about 4:3 at 360px, 4:5 at 1280px", async ({
  page,
}) => {
  for (const [width, ratio] of [
    [360, 4 / 3],
    [1280, 4 / 5],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const box = await page.locator('[data-section="hero"] img').boundingBox();
    expect(box!.width / box!.height, `at ${width}px`).toBeCloseTo(ratio, 1);
  }
});

const displayParagraphs = [
  { route: "/", selector: ".home-positioning" },
  { route: "/work/account-opening", selector: ".cs-outcome" },
  { route: "/about", selector: ".about-lead" },
];

for (const { route, selector } of displayParagraphs) {
  test(`${selector} is balanced like the headings, body text is not`, async ({
    page,
  }) => {
    await page.goto(route);
    const wrap = (sel: string) =>
      page
        .locator(sel)
        .first()
        .evaluate((el) => getComputedStyle(el).textWrapStyle);
    expect(await wrap(selector)).toBe("balance");
    expect(
      await wrap(
        "main p:not(.home-positioning):not(.cs-outcome):not(.about-lead)",
      ),
    ).not.toBe("balance");
  });
}
