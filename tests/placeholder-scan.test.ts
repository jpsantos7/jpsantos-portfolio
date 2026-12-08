import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  findPlaceholders,
  isStrict,
  scanDirs,
} from "../scripts/placeholder-scan.mjs";

function fixture(files: Record<string, string | Buffer>) {
  const root = mkdtempSync(join(tmpdir(), "placeholder-scan-"));
  for (const [name, body] of Object.entries(files)) {
    const file = join(root, name);
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, body);
  }
  return root;
}

function run(root: string, env: Record<string, string>) {
  const clean = { ...process.env };
  delete clean["CONTEXT"];
  delete clean["PLACEHOLDER_STRICT"];
  return spawnSync("node", ["scripts/placeholder-scan.mjs", root], {
    env: { ...clean, ...env },
    encoding: "utf8",
  });
}

describe("findPlaceholders", () => {
  it("finds text, comment, attribute and URL placeholders", () => {
    const html =
      "<h1>PLACEHOLDER: heading</h1><!-- PLACEHOLDER: skip link text -->" +
      '<img alt="PLACEHOLDER: alt"><a href="https://example.com/PLACEHOLDER-cover">x</a>';
    expect(findPlaceholders(html)).toEqual([
      "PLACEHOLDER: heading",
      "PLACEHOLDER: skip link text",
      "PLACEHOLDER: alt",
      "PLACEHOLDER-cover",
    ]);
  });

  it("finds nothing in clean text and ignores the lowercase HTML attribute", () => {
    expect(findPlaceholders('<input placeholder="Name"><p>Hello</p>')).toEqual(
      [],
    );
  });
});

describe("isStrict", () => {
  it("is on for the production context or the explicit switch", () => {
    expect(isStrict({ CONTEXT: "production" })).toBe(true);
    expect(isStrict({ PLACEHOLDER_STRICT: "1" })).toBe(true);
  });

  it("is off for previews, branch deploys and plain builds", () => {
    for (const CONTEXT of ["deploy-preview", "branch-deploy", "dev", ""])
      expect(isStrict({ CONTEXT })).toBe(false);
    expect(isStrict({})).toBe(false);
    for (const PLACEHOLDER_STRICT of ["", "0", "false"])
      expect(isStrict({ PLACEHOLDER_STRICT })).toBe(false);
  });
});

describe("scanDirs", () => {
  it("reports each file and placeholder, in nested text files, skipping binaries", () => {
    const root = fixture({
      "index.html": "<h1>PLACEHOLDER: heading</h1>",
      "work/a.html": "<p>Fine</p>",
      "fn/chunk.mjs": 'const s = "PLACEHOLDER: contact email subject";',
      "logo.png": Buffer.from([0, 1, 2, 80, 76, 65, 67, 69]),
      "cv.pdf": "%PDF PLACEHOLDER: in a pdf",
    });
    const { hits } = scanDirs([root]);
    expect(hits.map((h: { file: string }) => h.file).sort()).toEqual([
      join(root, "fn/chunk.mjs"),
      join(root, "index.html"),
    ]);
  });

  it("skips a directory that does not exist", () => {
    const missing = join(tmpdir(), "no-such-dir-067");
    expect(scanDirs([missing])).toEqual({
      hits: [],
      scanned: 0,
      missing: [missing],
    });
  });

  it("skips node_modules at any depth but scans our own files beside it", () => {
    const root = fixture({
      "ssr/node_modules/lib/index.js": "PLACEHOLDER: third party",
      "ssr/chunks/own.mjs": "PLACEHOLDER: contact email subject",
    });
    const { hits } = scanDirs([root]);
    expect(hits.map((h: { file: string }) => h.file)).toEqual([
      join(root, "ssr/chunks/own.mjs"),
    ]);
  });

  it("skips a file with a null byte even without a binary extension", () => {
    const root = fixture({
      blob: Buffer.concat([Buffer.from([0]), Buffer.from("PLACEHOLDER: x")]),
      "note.txt": "PLACEHOLDER: y",
    });
    const { hits, scanned } = scanDirs([root]);
    expect(hits.map((h: { text: string }) => h.text)).toEqual([
      "PLACEHOLDER: y",
    ]);
    expect(scanned).toBe(1);
  });
});

describe("placeholder-scan CLI", () => {
  const dirty = () =>
    fixture({ "index.html": "<h1>PLACEHOLDER: heading</h1>" });

  it("fails strictly on a placeholder, naming the page and the text", () => {
    const result = run(dirty(), { CONTEXT: "production" });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("index.html");
    expect(result.stderr).toContain("PLACEHOLDER: heading");
  });

  it("passes strictly on clean output", () => {
    const root = fixture({ "index.html": "<h1>Hello</h1>" });
    const result = run(root, { PLACEHOLDER_STRICT: "1" });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("no placeholders");
  });

  it("fails strictly when a folder is missing or nothing was scanned", () => {
    const gone = join(tmpdir(), "no-such-dir-067");
    const missing = run(gone, { PLACEHOLDER_STRICT: "1" });
    expect(missing.status).toBe(1);
    expect(missing.stderr).toContain(gone);
    const empty = run(fixture({ "logo.png": Buffer.from([0, 1]) }), {
      CONTEXT: "production",
    });
    expect(empty.status).toBe(1);
    expect(empty.stderr).toContain("no text files");
  });

  it("does not fail outside strict mode", () => {
    for (const env of [{}, { CONTEXT: "deploy-preview" }]) {
      const result = run(dirty(), env);
      expect(result.status).toBe(0);
      expect(result.stderr).toBe("");
    }
  });
});
