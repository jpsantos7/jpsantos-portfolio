import { appendHeadersBlock } from "./append-headers.mjs";
import { assertInlineScriptsHashed } from "./check-inline-scripts.mjs";
import { inlineScriptHashes } from "../src/utils/inline-script-hashes.ts";
import { staticSecurityHeaders } from "../src/utils/security-headers.ts";

/*
 * Security headers for every prerendered page and static file (ticket 082). Why a build step
 * that writes dist/_headers, out of the options the docs give:
 * - Astro's `security.csp` + the adapter's `staticHeaders` hash only Astro's own scripts and
 *   styles, per page, and also change the on-demand Contact response; our inline scripts,
 *   the non-script headers and `unsafe-inline` styles would need a second mechanism anyway.
 * - A `[[headers]]` block in netlify.toml would hold literal hashes that drift from the code.
 * - This step reads the same exports as src/middleware.ts (src/utils/inline-script-hashes.ts,
 *   src/utils/security-headers.ts), so there is one source of truth; the policy is a function
 *   of the script sources, rebuilt every build. No Cache-Control here, so `/_astro/*`
 *   (immutable, from the adapter's .netlify/v1/config.json) and Netlify's defaults stand.
 * Netlify applies `_headers` only to files it serves itself, never to function responses
 * (docs.netlify.com/manage/routing/headers), so the on-demand /contact keeps the single CSP
 * its middleware sets; the two policies are identical anyway.
 * scripts/noindex-headers.mjs appends its own `/*` block to the same file (different header),
 * so the two do not clobber each other, in either order; both are idempotent.
 */

/** @returns {Promise<string>} the `_headers` block */
export async function staticHeadersFile() {
  const headers = staticSecurityHeaders(await inlineScriptHashes());
  const lines = Object.entries(headers).map(([k, v]) => `  ${k}: ${v}`);
  return `/*\n${lines.join("\n")}\n`;
}

/**
 * @param {string} distDir
 * @returns {Promise<boolean>} whether a block was written
 */
export async function writeStaticSecurityHeaders(distDir) {
  return appendHeadersBlock(distDir, await staticHeadersFile());
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dist = process.argv[2] ?? "dist";
  await writeStaticSecurityHeaders(dist);
  // A page with an inline script outside the hash list would break under this CSP.
  await assertInlineScriptsHashed(dist);
  console.log(
    "security headers: wrote _headers, every inline script is hashed",
  );
}
