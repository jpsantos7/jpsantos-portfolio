import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { headersFor, writeHeaders } from "../scripts/noindex-headers.mjs";

describe("noindex headers", () => {
  it("sends noindex for every non-production context", () => {
    for (const context of ["deploy-preview", "branch-deploy", "dev"]) {
      expect(headersFor(context)).toContain("X-Robots-Tag: noindex");
    }
  });

  it("sends nothing for production or without a context", () => {
    expect(headersFor("production")).toBeNull();
    expect(headersFor(undefined)).toBeNull();
  });

  it("writes _headers only for non-production", () => {
    const dir = mkdtempSync(join(tmpdir(), "headers-"));
    expect(writeHeaders(dir, "production")).toBe(false);
    expect(existsSync(join(dir, "_headers"))).toBe(false);
    expect(writeHeaders(dir, "branch-deploy")).toBe(true);
    expect(readFileSync(join(dir, "_headers"), "utf8")).toBe(
      "/*\n  X-Robots-Tag: noindex\n",
    );
  });

  it("appends to an existing _headers instead of overwriting it", () => {
    const dir = mkdtempSync(join(tmpdir(), "headers-append-"));
    writeFileSync(join(dir, "_headers"), "/a\n  X-Test: 1");
    writeHeaders(dir, "deploy-preview");
    expect(readFileSync(join(dir, "_headers"), "utf8")).toBe(
      "/a\n  X-Test: 1\n/*\n  X-Robots-Tag: noindex\n",
    );
  });

  it("is idempotent: running twice writes the block once", () => {
    const dir = mkdtempSync(join(tmpdir(), "headers-twice-"));
    writeHeaders(dir, "branch-deploy");
    writeHeaders(dir, "branch-deploy");
    const text = readFileSync(join(dir, "_headers"), "utf8");
    expect(text.split("X-Robots-Tag: noindex")).toHaveLength(2);
  });

  it("works as the build step", () => {
    const dir = mkdtempSync(join(tmpdir(), "headers-cli-"));
    const run = (context: string) =>
      execFileSync("node", ["scripts/noindex-headers.mjs", dir], {
        env: { ...process.env, CONTEXT: context },
      });
    run("production");
    expect(existsSync(join(dir, "_headers"))).toBe(false);
    run("branch-deploy");
    expect(readFileSync(join(dir, "_headers"), "utf8")).toContain("noindex");
  });
});

describe("isNonProduction", () => {
  it("is true only for a Netlify context other than production", async () => {
    const { isNonProduction } = await import("../scripts/noindex-headers.mjs");
    for (const c of ["deploy-preview", "branch-deploy", "dev"])
      expect(isNonProduction(c)).toBe(true);
    for (const c of ["production", "", undefined])
      expect(isNonProduction(c)).toBe(false);
  });
});
