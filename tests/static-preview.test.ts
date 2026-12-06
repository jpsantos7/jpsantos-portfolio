import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  resolveStatic,
  slashRedirect,
} from "../src/integrations/static-preview-server.mjs";

const root = mkdtempSync(join(tmpdir(), "static-preview-"));
mkdirSync(join(root, "contact"));
mkdirSync(join(root, "stray"));
writeFileSync(join(root, "index.html"), "");
writeFileSync(join(root, "about.html"), "");
writeFileSync(join(root, "404.html"), "");
writeFileSync(join(root, "contact", "sent.html"), "");
writeFileSync(join(root, "stray", "index.html"), "");

// A stand-in for how Netlify answers a flat-file Site, not proof of it.
describe("resolveStatic", () => {
  it("serves a file, and a slashless path from its .html file", () => {
    expect(resolveStatic(root, "/")).toBe(`${root}/index.html`);
    expect(resolveStatic(root, "/404.html")).toBe(`${root}/404.html`);
    expect(resolveStatic(root, "/about")).toBe(`${root}/about.html`);
    expect(resolveStatic(root, "/contact/sent")).toBe(
      `${root}/contact/sent.html`,
    );
  });
  it("does not serve a directory index: pages are flat files", () => {
    expect(resolveStatic(root, "/stray")).toBeNull();
  });
  it("does not serve a trailing-slash path", () => {
    expect(resolveStatic(root, "/about/")).toBeNull();
  });
  it("is null for a missing path, a directory without index, traversal and bad encoding", () => {
    expect(resolveStatic(root, "/missing")).toBeNull();
    expect(resolveStatic(root, "/contact")).toBeNull();
    expect(resolveStatic(root, "/../etc/passwd")).toBeNull();
    expect(resolveStatic(root, "/%2e%2e/x")).toBeNull();
    expect(resolveStatic(root, "/%")).toBeNull();
  });
});

describe("slashRedirect", () => {
  it("sends a slashed path that has a page to the slashless one", () => {
    expect(slashRedirect(root, "/about/")).toBe("/about");
    expect(slashRedirect(root, "/contact/sent/")).toBe("/contact/sent");
  });
  it("is null for Home, a slashless path or a path with no page", () => {
    expect(slashRedirect(root, "/")).toBeNull();
    expect(slashRedirect(root, "/about")).toBeNull();
    expect(slashRedirect(root, "/missing/")).toBeNull();
  });
});
