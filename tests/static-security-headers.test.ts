import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { writeHeaders as writeNoindex } from "../scripts/noindex-headers.mjs";
import {
  staticHeadersFile,
  writeStaticSecurityHeaders,
} from "../scripts/security-headers.mjs";
import { PRERENDER_HOLD_SCRIPT } from "../src/scripts/prerender-hold";
import { THEME_SCRIPT } from "../src/scripts/theme-init";
import { securityHeaders } from "../src/utils/security-headers";
import { SPECULATION_RULES_JSON } from "../src/utils/speculation-rules";

const sha = (text: string) =>
  `sha256-${createHash("sha256").update(text).digest("base64")}`;
const hashes = [
  THEME_SCRIPT,
  PRERENDER_HOLD_SCRIPT,
  SPECULATION_RULES_JSON,
].map(sha);

const field = (file: string, name: string) =>
  file
    .split("\n")
    .filter((l) => l.trim().toLowerCase().startsWith(`${name.toLowerCase()}:`))
    .map((l) =>
      l
        .trim()
        .slice(name.length + 1)
        .trim(),
    );

describe("static security headers (ticket 082)", () => {
  it("applies to every path with one rule", async () => {
    const file = await staticHeadersFile();
    expect(file.split("\n").filter((l) => l && !l.startsWith(" "))).toEqual([
      "/*",
    ]);
  });

  it("carries the hash of every inline script in the CSP", async () => {
    const [csp] = field(await staticHeadersFile(), "Content-Security-Policy");
    for (const hash of hashes) expect(csp).toContain(`'${hash}'`);
  });

  it("is the same policy the on-demand responses send, minus Cache-Control", async () => {
    const file = await staticHeadersFile();
    const onDemand = securityHeaders({ scriptHashes: hashes });
    for (const name of [
      "Content-Security-Policy",
      "X-Content-Type-Options",
      "Referrer-Policy",
    ])
      expect(field(file, name)).toEqual([onDemand[name]]);
    expect(field(file, "Cache-Control")).toEqual([]);
  });

  it("never sets noindex itself", async () => {
    expect(field(await staticHeadersFile(), "X-Robots-Tag")).toEqual([]);
  });

  it("leaves /_astro/* and other cache rules alone", async () => {
    expect(await staticHeadersFile()).not.toMatch(/_astro|cache-control/i);
  });

  it("writes dist/_headers and keeps what public/ put there", async () => {
    const dir = mkdtempSync(join(tmpdir(), "static-headers-"));
    writeFileSync(join(dir, "_headers"), "/a\n  X-Test: 1");
    await writeStaticSecurityHeaders(dir);
    const text = readFileSync(join(dir, "_headers"), "utf8");
    expect(text.startsWith("/a\n  X-Test: 1\n/*\n")).toBe(true);
  });

  it("is idempotent", async () => {
    const dir = mkdtempSync(join(tmpdir(), "static-headers-twice-"));
    await writeStaticSecurityHeaders(dir);
    await writeStaticSecurityHeaders(dir);
    const text = readFileSync(join(dir, "_headers"), "utf8");
    expect(text.split("Content-Security-Policy")).toHaveLength(2);
  });

  it("still gets X-Robots-Tag on non-production, in either write order", async () => {
    for (const noindexFirst of [true, false]) {
      const dir = mkdtempSync(join(tmpdir(), "static-headers-both-"));
      const noindex = () => writeNoindex(dir, "deploy-preview");
      if (noindexFirst) noindex();
      await writeStaticSecurityHeaders(dir);
      if (!noindexFirst) noindex();
      const text = readFileSync(join(dir, "_headers"), "utf8");
      expect(field(text, "X-Robots-Tag")).toEqual(["noindex"]);
      expect(field(text, "Content-Security-Policy")).toHaveLength(1);
    }
  });

  it("works as the build step", () => {
    const dir = mkdtempSync(join(tmpdir(), "static-headers-cli-"));
    execFileSync("node", ["scripts/security-headers.mjs", dir]);
    const text = readFileSync(join(dir, "_headers"), "utf8");
    for (const hash of hashes) expect(text).toContain(hash);
  });
});
