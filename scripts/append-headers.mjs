import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Append a block to `dist/_headers`: the one writer both header scripts use
 * (security-headers.mjs, noindex-headers.mjs). Keeps a `_headers` copied from `public/`,
 * adds a newline separator when needed, and is idempotent.
 * @param {string} distDir
 * @param {string} block
 * @returns {boolean} whether the block was written
 */
export function appendHeadersBlock(distDir, block) {
  mkdirSync(distDir, { recursive: true });
  const file = join(distDir, "_headers");
  const existing = existsSync(file) ? readFileSync(file, "utf8") : "";
  if (existing.includes(block)) return false;
  const separator = existing === "" || existing.endsWith("\n") ? "" : "\n";
  appendFileSync(file, `${separator}${block}`);
  return true;
}
