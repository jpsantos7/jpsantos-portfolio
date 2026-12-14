import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  assertInlineScriptsHashed,
  unhashedInlineScripts,
} from "../scripts/check-inline-scripts.mjs";
import { THEME_SCRIPT } from "../src/scripts/theme-init";
import { SPECULATION_RULES_JSON } from "../src/utils/speculation-rules";

const dist = (pages: Record<string, string>) => {
  const root = mkdtempSync(join(tmpdir(), "inline-scripts-"));
  for (const [name, html] of Object.entries(pages)) {
    mkdirSync(join(root, name, ".."), { recursive: true });
    writeFileSync(join(root, name), html);
  }
  return root;
};

describe("inline script guard", () => {
  it("passes the real inline scripts, the speculation rules and JSON-LD", async () => {
    const root = dist({
      "a.html": `<script>${THEME_SCRIPT}</script><script type="speculationrules">${SPECULATION_RULES_JSON}</script><script type="application/ld+json">{"a":1}</script><script src="/x.js"></script>`,
    });
    await expect(assertInlineScriptsHashed(root)).resolves.toBeUndefined();
  });

  it("finds an inline script whose hash is not allowed, in a nested page", async () => {
    const root = dist({
      "ok.html": `<script>${THEME_SCRIPT}</script>`,
      "work/x.html": `<script>alert(1)</script>`,
    });
    const bad = await unhashedInlineScripts(root, []);
    expect(bad.map((b) => b.body)).toEqual([THEME_SCRIPT, "alert(1)"]);
    await expect(assertInlineScriptsHashed(root)).rejects.toThrow("alert(1)");
  });
});
