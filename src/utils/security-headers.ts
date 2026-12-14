// The Site's security headers (ticket 041, decision 010; static pages: ticket 082). The Contact
// page and its Action POST set them from src/middleware.ts (`securityHeaders`, plus no-store);
// every prerendered page and static file gets the same policy without no-store from
// dist/_headers, written by scripts/security-headers.mjs (`staticSecurityHeaders`).

/** The policy shared by on-demand responses and static files (no caching, no noindex). */
export function staticSecurityHeaders(scriptHashes: string[]) {
  const hashes = scriptHashes.map((h) => ` '${h}'`).join("");
  const csp = [
    "default-src 'self'",
    `script-src 'self'${hashes}`,
    // Astro inlines each page's CSS in <style>, and Photo sets style attributes.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
  return {
    "Content-Security-Policy": csp,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  } as Record<string, string>;
}

/** On-demand responses: the shared policy, kept out of caches (form responses). */
export function securityHeaders(options: {
  scriptHashes: string[];
  /** A non-production deploy (decision 019): also send `X-Robots-Tag: noindex`. */
  noindex?: boolean;
}) {
  return {
    ...(options.noindex ? { "X-Robots-Tag": "noindex" } : {}),
    ...staticSecurityHeaders(options.scriptHashes),
    "Cache-Control": "no-store",
  } as Record<string, string>;
}
