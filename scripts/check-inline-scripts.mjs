import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { inlineScriptHashes } from "../src/utils/inline-script-hashes.ts";

/** @param {string} dir @returns {string[]} */
function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? htmlFiles(join(dir, e.name))
      : e.name.endsWith(".html")
        ? [join(dir, e.name)]
        : [],
  );
}

/**
 * The inline script bodies in built HTML that the CSP does not allow: any inline script (the
 * speculation rules count, they are hashed) whose SHA-256 is not in `allowedHashes`. External
 * scripts (`src`) and JSON-LD data blocks are not governed by the hashes.
 * @param {string} distDir
 * @param {string[]} allowedHashes
 * @returns {Promise<{ file: string, body: string }[]>}
 */
export async function unhashedInlineScripts(distDir, allowedHashes) {
  const found = [];
  for (const file of htmlFiles(distDir)) {
    const html = readFileSync(file, "utf8");
    for (const [, attrs = "", body = ""] of html.matchAll(
      /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
    )) {
      if (/\bsrc\s*=/i.test(attrs)) continue;
      if (/\btype\s*=\s*["']?application\/ld\+json/i.test(attrs)) continue;
      if (body.trim() === "") continue;
      const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(body),
      );
      const hash = `sha256-${Buffer.from(digest).toString("base64")}`;
      if (!allowedHashes.includes(hash)) found.push({ file, body });
    }
  }
  return found;
}

/** Throws when a page carries an inline script the CSP would block. */
export async function assertInlineScriptsHashed(distDir) {
  const bad = await unhashedInlineScripts(distDir, await inlineScriptHashes());
  if (bad.length)
    throw new Error(
      `Inline script not in the CSP hashes (src/utils/inline-script-hashes.ts):\n${bad
        .map((b) => `  ${b.file}: ${b.body.slice(0, 80)}`)
        .join("\n")}`,
    );
}
