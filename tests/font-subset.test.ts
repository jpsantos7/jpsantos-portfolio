import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { inSubset, unicodeRange } from "../src/fonts-subset.mjs";

describe("font subset", () => {
  it("lists the same code points as scripts/subset-fonts.sh", () => {
    const script = readFileSync("scripts/subset-fonts.sh", "utf8");
    const unicodes = /^UNICODES="([^"]+)"/m.exec(script)?.[1];
    expect(unicodes?.split(",")).toEqual(unicodeRange);
  });
  it("tells a kept code point from a missing one", () => {
    for (const ch of ["a", "~", "ã", "é", "—", "’", "…", "€"])
      expect(inSubset(ch.codePointAt(0)!), ch).toBe(true);
    for (const ch of ["Ł", "ź", "→", "\u{1F680}"])
      expect(inSubset(ch.codePointAt(0)!), ch).toBe(false);
  });
});
