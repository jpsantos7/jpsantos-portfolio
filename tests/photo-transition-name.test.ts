import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { photoTransitionName } from "../src/utils/case-studies";

// The ids Astro's glob loader gives the Case studies (src/content.config.ts): the path under
// the folder without the extension, so a subfolder would put a `/` in the id.
const dir = join(import.meta.dirname, "../src/content/case-studies");
const ids = readdirSync(dir, { recursive: true, encoding: "utf8" })
  .filter((f) => f.endsWith(".md"))
  .map((f) => f.replace(/\.md$/, ""));

describe("photoTransitionName (decision 012)", () => {
  it("finds the Case studies", () => {
    expect(ids.length).toBeGreaterThan(0);
  });

  it("every real id is safe as part of a CSS ident", () => {
    for (const id of ids) expect(id, id).toMatch(/^[a-z0-9-]+$/);
  });

  it("gives each Case study a unique, valid name", () => {
    const names = ids.map(photoTransitionName);
    expect(new Set(names).size).toBe(ids.length);
    for (const name of names) expect(name).toMatch(/^[a-z][a-z0-9-]*$/);
  });
});
