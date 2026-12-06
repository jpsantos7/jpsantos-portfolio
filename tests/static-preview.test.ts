import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { resolveStatic } from "../src/integrations/static-preview-server.mjs";

const root = mkdtempSync(join(tmpdir(), "static-preview-"));
mkdirSync(join(root, "about"));
mkdirSync(join(root, "contact"));
writeFileSync(join(root, "index.html"), "");
writeFileSync(join(root, "about", "index.html"), "");
writeFileSync(join(root, "404.html"), "");
writeFileSync(join(root, "contact", "sent.html"), "");

describe("resolveStatic", () => {
  it("finds a file, a directory index, and a .html sibling", () => {
    expect(resolveStatic(root, "/")).toBe(`${root}/index.html`);
    expect(resolveStatic(root, "/404.html")).toBe(`${root}/404.html`);
    expect(resolveStatic(root, "/about")).toBe(`${root}/about/index.html`);
    expect(resolveStatic(root, "/about/")).toBe(`${root}/about/index.html`);
    expect(resolveStatic(root, "/contact/sent")).toBe(
      `${root}/contact/sent.html`,
    );
  });
  it("is null for a missing path, a directory without index, traversal and bad encoding", () => {
    expect(resolveStatic(root, "/missing")).toBeNull();
    expect(resolveStatic(root, "/contact")).toBeNull();
    expect(resolveStatic(root, "/../etc/passwd")).toBeNull();
    expect(resolveStatic(root, "/%2e%2e/x")).toBeNull();
    expect(resolveStatic(root, "/%")).toBeNull();
  });
});
