import { existsSync, readdirSync, readFileSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { isNonProduction } from "./noindex-headers.mjs";

// Netlify writes the server function bundle here; it carries the contact
// emails' text, so it is scanned with the pages.
const DEFAULT_DIRS = ["dist", ".netlify/v1/functions"];
const BINARY_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".avif",
  ".ico",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
  ".pdf",
  ".zip",
  ".gz",
  ".br",
]);
// The marker text and the placeholder URLs (`example.com/PLACEHOLDER-…`) both
// contain the uppercase word; the lowercase HTML attribute does not match.
const PLACEHOLDER = /PLACEHOLDER[^<>"'`\\\n]*/g;
const SNIPPET_MAX = 80;

/**
 * Strict mode fails the build. On for the Netlify production deploy and for
 * CI on pull requests into `production` (PLACEHOLDER_STRICT is exactly "1"). The
 * production rule is the one in noindex-headers.mjs.
 * @param {Record<string, string | undefined>} env
 * @returns {boolean}
 */
export function isStrict(env) {
  const { CONTEXT: context, PLACEHOLDER_STRICT: strict } = env;
  const production = Boolean(context) && !isNonProduction(context);
  return production || strict === "1";
}

/**
 * @param {string} text
 * @returns {string[]} each placeholder found, trimmed
 */
export function findPlaceholders(text) {
  return [...text.matchAll(PLACEHOLDER)].map((m) =>
    m[0]
      .replace(/\s*--$/, "")
      .trim()
      .slice(0, SNIPPET_MAX),
  );
}

/** @param {string} dir @returns {string[]} */
function filesIn(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((file) => !relative(dir, file).split(sep).includes("node_modules"));
}

/**
 * Third-party code (`node_modules`) is not ours to fix and is skipped.
 * @param {string[]} dirs
 * @returns {{
 *   hits: { file: string, text: string }[],
 *   scanned: number,
 *   missing: string[],
 * }} one hit per file and distinct text; text files scanned; absent folders
 */
export function scanDirs(dirs) {
  const hits = [];
  let scanned = 0;
  const missing = dirs.filter((dir) => !existsSync(dir));
  for (const dir of dirs.filter(existsSync)) {
    for (const file of filesIn(dir)) {
      if (BINARY_EXTENSIONS.has(extname(file).toLowerCase())) continue;
      const bytes = readFileSync(file);
      if (bytes.subarray(0, 8000).includes(0)) continue; // binary
      scanned += 1;
      for (const text of new Set(findPlaceholders(bytes.toString("utf8"))))
        hits.push({ file, text });
    }
  }
  return { hits, scanned, missing };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dirs = process.argv.length > 2 ? process.argv.slice(2) : DEFAULT_DIRS;
  const { hits, scanned, missing } = scanDirs(dirs);
  const strict = isStrict(process.env);
  // A moved bundle or an empty output must not pass as clean.
  if (strict && (missing.length > 0 || scanned === 0)) {
    console.error(
      missing.length > 0
        ? `placeholders: folder not found: ${missing.join(", ")}`
        : `placeholders: no text files found in ${dirs.join(", ")}`,
    );
    process.exit(1);
  }
  if (hits.length === 0) {
    console.log("placeholders: no placeholders in the build output");
  } else if (strict) {
    console.error(
      `placeholders: ${hits.length} left in the build output, which must not ship:`,
    );
    for (const { file, text } of hits)
      console.error(`  ${relative(process.cwd(), file)}: ${text}`);
    process.exit(1);
  } else {
    console.log(
      `placeholders: ${hits.length} found (allowed outside production)`,
    );
  }
}
