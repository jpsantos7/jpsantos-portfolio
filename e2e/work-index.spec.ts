import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

// The expected rows come from the content files: published entries in `order`.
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

test("/work has one row per published Case study, in order", async ({
  page,
}) => {
  await page.goto("/work/");
  const hrefs = await page
    .locator(".work-row .work-title a")
    .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(hrefs).toEqual(expected.map((id) => `/work/${id}`));
});

test("each row has exactly one link, and drafts are absent", async ({
  page,
}) => {
  await page.goto("/work/");
  const rows = page.locator(".work-row");
  await expect(rows).toHaveCount(expected.length);
  for (const row of await rows.all()) {
    await expect(row.getByRole("link")).toHaveCount(1);
    await expect(row.locator(".photo")).toHaveCount(1);
  }
});

test("/work has one h1 and the row titles are h2", async ({ page }) => {
  await page.goto("/work/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(
    expected.length,
  );
});

test("a focused row link shows a visible focus ring", async ({ page }) => {
  await page.goto("/work/");
  await page.locator(".work-row .work-title a").first().focus();
  const outline = await page
    .locator(".work-row .work-title a")
    .first()
    .evaluate((a) => getComputedStyle(a, "::after").outlineStyle);
  expect(outline).toBe("solid");
});

test("only the first row's Photo loads eagerly", async ({ page }) => {
  await page.goto("/work/");
  const imgs = page.locator(".work-row .photo img");
  await expect(imgs.first()).toHaveAttribute("fetchpriority", "high");
  await expect(imgs.first()).toHaveAttribute("loading", "eager");
  for (const img of (await imgs.all()).slice(1)) {
    await expect(img).toHaveAttribute("loading", "lazy");
  }
});
