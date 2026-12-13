import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  aboutBand,
  aboutLinks,
  aboutPortrait,
  capabilities,
} from "../src/data/about";
import { pageNames } from "../src/data/page-names";

const root = join(import.meta.dirname, "..");
const source = (path: string) => readFileSync(join(root, path), "utf8");
const href = (id: string) => aboutLinks.find((l) => l.id === id)?.href;

describe("About links", () => {
  it("point at the owner's real profiles", () => {
    expect(href("github")).toBe("https://github.com/jpsantos7");
    expect(href("linkedin")).toBe(
      "https://www.linkedin.com/in/jpsantosdesign/",
    );
  });

  it("serve the CV from a file that exists in public/", () => {
    expect(href("cv")).toBe("/joao-santos-cv.pdf");
    expect(existsSync(join(root, "public", "joao-santos-cv.pdf"))).toBe(true);
  });

  it("carry link text, none of it a placeholder", () => {
    for (const l of aboutLinks) expect(l.text).not.toMatch(/PLACEHOLDER/);
  });
});

describe("capabilities", () => {
  it("are six, each with a heading and a paragraph, and no placeholder", () => {
    expect(capabilities).toHaveLength(6);
    for (const c of capabilities) {
      expect(c.heading).not.toBe("");
      expect(c.paragraph).not.toBe("");
      expect(JSON.stringify(c)).not.toMatch(/PLACEHOLDER/);
    }
  });

  it("have link text exactly when they link to a Case study", () => {
    for (const c of capabilities) {
      expect(c.linkText === undefined, c.id).toBe(c.study === undefined);
    }
  });
});

describe("page copy", () => {
  it("names About 'About me'", () => {
    expect(pageNames.about).toBe("About me");
  });

  it("leaves no PLACEHOLDER on Home (the portrait alt lives in data/about.ts)", () => {
    const code = source("src/pages/index.astro")
      .split("\n")
      .filter((l) => !l.trim().startsWith("//"));
    expect(code.join("\n")).not.toMatch(/PLACEHOLDER/);
  });

  it("passes Home no title (the layout sets it)", () => {
    expect(source("src/pages/index.astro")).not.toMatch(/<Base[^>]*\btitle=/);
  });

  it("shows no portrait credit", () => {
    expect(aboutPortrait).not.toHaveProperty("credit");
  });

  it("leaves no PLACEHOLDER on About", () => {
    const all = {
      capabilities,
      aboutLinks,
      aboutBand,
      aboutPortrait,
      about: pageNames.about,
    };
    expect(JSON.stringify(all)).not.toMatch(/PLACEHOLDER/);
    const code = source("src/pages/about.astro")
      .split("\n")
      .filter((l) => !l.trim().startsWith("//"));
    expect(code.join("\n")).not.toMatch(/PLACEHOLDER/);
  });

  it("never uses the banned words", () => {
    for (const f of [
      "src/pages/index.astro",
      "src/pages/about.astro",
      "src/data/about.ts",
    ]) {
      expect(source(f)).not.toMatch(/Web Developer|specialist|product design/i);
    }
  });
});

describe("the CV", () => {
  it("is served with X-Robots-Tag: noindex (netlify.toml)", () => {
    const toml = source("netlify.toml");
    expect(toml).toMatch(
      /\[\[headers\]\]\s+for = "\/joao-santos-cv\.pdf"\s+\[headers\.values\]\s+X-Robots-Tag = "noindex"/,
    );
  });
});
