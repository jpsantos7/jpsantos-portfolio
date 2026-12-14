// Crawl files, OG meta and OG card images, checked on the built Site (ticket 044).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { expect, test } from "@playwright/test";
import { contactPorts } from "../scripts/preview-port.mjs";
import { htmlFileFor, routes } from "./routes";

const ORIGIN = "https://jpsantos.eu";
const dist = join(process.cwd(), "dist");
const noindexRoutes = ["/404", "/contact/sent"];
// Home is `https://jpsantos.eu/`: the origin with its one unavoidable slash.
const slashless = (route: string) =>
  route === "/"
    ? `${ORIGIN}/`
    : `${ORIGIN}${route.replace(/(\.html|\/)$/, "")}`;

const pngSize = (body: Buffer) => ({
  signature: body.subarray(0, 8).toString("hex"),
  width: body.readUInt32BE(16),
  height: body.readUInt32BE(20),
});

test("robots.txt allows every crawler and points to the sitemap", async ({
  request,
}) => {
  const res = await request.get("/robots.txt");
  expect(res.status()).toBe(200);
  const text = await res.text();
  expect(text).toMatch(/^User-agent: \*$/m);
  expect(text).toMatch(/^Allow: \/$/m);
  expect(text).not.toMatch(/^Disallow: ./m);
  expect(text).toContain(`Sitemap: ${ORIGIN}/sitemap-index.xml`);
});

test("the sitemap lists the indexed pages, slashless, and not the noindex ones", async ({
  request,
}) => {
  const index = await (await request.get("/sitemap-index.xml")).text();
  expect(index).toContain(`${ORIGIN}/sitemap-0.xml`);
  const xml = await (await request.get("/sitemap-0.xml")).text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  // Every built page except the noindex ones, plus Contact (on demand, so not in dist/).
  const expected = [
    ...routes()
      .filter((r) => !noindexRoutes.includes(r))
      .map(slashless),
    `${ORIGIN}/contact`,
  ];
  expect([...urls].sort()).toEqual([...new Set(expected)].sort());
  expect(urls).not.toContain(`${ORIGIN}/contact/sent`);
  expect(urls.some((u) => u?.includes("404"))).toBe(false);
});

for (const route of routes()) {
  test(`${route} has OG image meta and the card is a 2400x1260 PNG`, async ({
    page,
    request,
  }) => {
    await page.goto(route);
    const meta = (property: string) =>
      page.locator(`meta[property="${property}"]`).getAttribute("content");
    const image = await meta("og:image");
    expect(image).toMatch(new RegExp(`^${ORIGIN}/og/[a-z0-9/-]+\\.png$`));
    expect(await meta("og:image:width")).toBe("2400");
    expect(await meta("og:image:height")).toBe("1260");
    expect(await meta("og:image:type")).toBe("image/png");
    const alt = await meta("og:image:alt");
    // `<headline>: <subtitle>`
    expect(alt).toMatch(/^\S.*: \S.*$/);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
      "content",
      image!,
    );
    // Served by the preview server from this build, not the live origin.
    const res = await request.get(new URL(image!).pathname);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/png");
    expect(pngSize(await res.body())).toEqual({
      signature: "89504e470d0a1a0a",
      width: 2400,
      height: 1260,
    });
  });
}

test("404 and 'message sent' reuse the Home card", async ({ page }) => {
  for (const route of noindexRoutes) {
    await page.goto(route);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      `${ORIGIN}/og/home.png`,
    );
    await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute(
      "content",
      "João Santos: Design Engineer",
    );
  }
});

test("a Case study's card says its title and Outcome", async ({ page }) => {
  await page.goto("/work/bion-access");
  const title = await page.locator("h1").innerText();
  const outcome = await page
    .locator('meta[name="description"]')
    .getAttribute("content");
  await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute(
    "content",
    `${title}: ${outcome}`,
  );
});

test("Contact (on demand) carries OG image meta too", async ({ request }) => {
  const res = await request.get(
    `http://localhost:${contactPorts().dev}/contact`,
  );
  const html = await res.text();
  expect(html).toContain(
    `property="og:image" content="${ORIGIN}/og/contact.png"`,
  );
  expect(html).toMatch(/property="og:image:alt" content="[^"]+: [^"]+"/);
});

// AC2: slashless URLs cost no redirect hop. Netlify serves /about straight from about.html,
// but answers /about with a 301 to /about/ when the page is a directory index (checked on the
// live main deploy). These tests prove what can be proved locally: the build output is flat
// files, nothing in the repo forces a slash or a redirect, and the Site's own links, canonicals,
// sitemap and Contact redirect are slashless. They do NOT prove what Netlify answers: only a
// deploy check does (ticket 042). The preview server only models Netlify's answer.
test.describe("slashless URLs: what the repo guarantees (Netlify's answer needs a deploy check)", () => {
  const htmlOf = (route: string) =>
    readFileSync(join(dist, htmlFileFor(route)), "utf8");

  test("every page builds as a flat .html file, with no directory index", () => {
    const indexes = readdirSync(dist, { recursive: true, encoding: "utf8" })
      .map((f) => f.split(sep).join("/"))
      .filter((f) => f.endsWith("index.html") && f !== "index.html");
    expect(indexes, "directory indexes in dist").toEqual([]);
    for (const route of routes())
      expect(existsSync(join(dist, htmlFileFor(route))), route).toBe(true);
  });

  test("netlify.toml and a built _redirects add no rule that forces a slash, and keep Pretty URLs", () => {
    const toml = readFileSync("netlify.toml", "utf8");
    expect(toml).not.toMatch(/pretty_urls\s*=\s*false/);
    expect(toml).not.toMatch(/skip_processing\s*=\s*true/);
    expect(toml).not.toMatch(/\[\[redirects\]\]/);
    const file = join(dist, "_redirects");
    const redirects = existsSync(file) ? readFileSync(file, "utf8") : "";
    expect(redirects).not.toMatch(/\S+\/\s+\S/);
  });

  test("links, canonicals and og:url in the built pages are slashless", () => {
    for (const route of routes()) {
      const html = htmlOf(route);
      for (const [, href] of html.matchAll(/<a [^>]*href="(\/[^"#?]*)"/g))
        expect(href, `${route} links to ${href}`).toMatch(/^\/$|[^/]$/);
      for (const [, url] of html.matchAll(
        /(?:rel="canonical" href|property="og:url" content)="([^"]+)"/g,
      ))
        expect(url, `${route} canonical or og:url`).toMatch(/[^/]$/);
    }
  });

  test("the sitemap's URLs are slashless, except the origin itself", async ({
    request,
  }) => {
    const xml = await (await request.get("/sitemap-0.xml")).text();
    for (const [, loc] of xml.matchAll(/<loc>([^<]+)<\/loc>/g))
      expect(loc, loc).toMatch(new RegExp(`^${ORIGIN}/$|[^/]$`));
  });

  test("Contact's success redirect points at a slashless built page", () => {
    const source = readFileSync("src/pages/contact.astro", "utf8");
    const target = /Astro\.redirect\("([^"]+)", 303\)/.exec(source)?.[1];
    expect(target).toBeTruthy();
    expect(target).not.toMatch(/\/$/);
    expect(routes()).toContain(target);
  });

  test("the local preview, which models Netlify, serves slashless pages directly and slashed ones by redirect", async ({
    request,
  }) => {
    for (const route of ["/about", "/work", "/work/bion-access", "/privacy"]) {
      const res = await request.get(route, { maxRedirects: 0 });
      expect(res.status(), route).toBe(200);
      const slashed = await request.get(`${route}/`, { maxRedirects: 0 });
      expect(slashed.status(), `${route}/`).toBe(301);
      expect(slashed.headers()["location"]).toBe(route);
    }
  });
});
