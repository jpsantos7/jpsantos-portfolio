import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { htmlFileFor, routes } from "../scripts/routes.mjs";

const dist = (files: string[]) => {
  const root = mkdtempSync(join(tmpdir(), "routes-"));
  for (const file of files) {
    mkdirSync(join(root, file, ".."), { recursive: true });
    writeFileSync(join(root, file), "");
  }
  return root;
};

describe("routes", () => {
  it("throws a clear error when dist is missing", () => {
    expect(() => routes(join(tmpdir(), "no-such-dist-dir"))).toThrow(
      "dist/ not found: run npm run build first",
    );
  });

  it("lists flat pages as slashless URL paths", () => {
    const root = dist([
      "index.html",
      "about.html",
      "404.html",
      "contact/sent.html",
      "work/a-study.html",
      "work.html",
    ]);
    expect(routes(root).sort()).toEqual(
      ["/", "/404", "/about", "/contact/sent", "/work", "/work/a-study"].sort(),
    );
  });

  it("refuses a directory index, which would cost a redirect hop on Netlify", () => {
    const root = dist(["index.html", "about/index.html"]);
    expect(() => routes(root)).toThrow(/about\/index\.html.*flat/);
  });
});

describe("htmlFileFor", () => {
  it("maps a route back to its file", () => {
    expect(htmlFileFor("/")).toBe("index.html");
    expect(htmlFileFor("/work/a-study")).toBe("work/a-study.html");
  });
});
