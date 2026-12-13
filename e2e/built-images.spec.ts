import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { htmlFileFor, routes } from "./routes";

// Images are built at build time (Netlify adapter imageCDN: false): every <img> and srcset
// candidate is a real .avif file in dist/, never a /.netlify/images URL.
const dist = join(process.cwd(), "dist");
const pages = routes().filter((r) => /^\/work\/[^/]+$/.test(r));
const BUDGET = 150_000;

const urls = (html: string) =>
  [...html.matchAll(/<img[^>]*>/g)].flatMap(([tag]) => {
    const src = /\ssrc="([^"]+)"/.exec(tag)?.[1];
    const srcset = /\ssrcset="([^"]+)"/.exec(tag)?.[1] ?? "";
    return [
      ...(src ? [src] : []),
      ...srcset.split(",").map((c) => c.trim().split(/\s+/)[0] ?? ""),
    ];
  });

for (const route of pages) {
  test(`${route} images are built AVIF files in dist`, () => {
    const html = readFileSync(join(dist, htmlFileFor(route)), "utf8");
    const all = urls(html);
    expect(all.length).toBeGreaterThan(0);
    for (const url of all) {
      expect(url).not.toContain(".netlify/images");
      expect(url).toMatch(/\.avif$/);
      expect(statSync(join(dist, url)).size).toBeGreaterThan(0);
    }
  });

  test(`${route} Cover's 1280 px file is within 150 KB`, () => {
    const html = readFileSync(join(dist, htmlFileFor(route)), "utf8");
    const tag =
      /<div class="photo"[^>]*data-crop="cover"[\s\S]*?<img[^>]*>/.exec(
        html,
      )?.[0];
    expect(tag, "Cover Photo not found in the built page").toBeTruthy();
    const srcset = /\ssrcset="([^"]+)"/.exec(tag ?? "")?.[1] ?? "";
    const file = /(\S+)\s+1280w/.exec(srcset)?.[1];
    expect(file, "no 1280w candidate in the Cover srcset").toBeTruthy();
    expect(statSync(join(dist, file ?? "")).size).toBeLessThanOrEqual(BUDGET);
  });
}
