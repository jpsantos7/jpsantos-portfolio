// Security headers for on-demand responses (ticket 041, decision 010). Only on-demand
// responses get them: the Contact page and its Action POST set their own, from
// src/middleware.ts. Prerendered (static) pages are served without these headers.

export function securityHeaders(options: {
  scriptHashes: string[];
  /** A non-production deploy (decision 019): also send `X-Robots-Tag: noindex`. */
  noindex?: boolean;
}) {
  const hashes = options.scriptHashes.map((h) => ` '${h}'`).join("");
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
    ...(options.noindex ? { "X-Robots-Tag": "noindex" } : {}),
    "Content-Security-Policy": csp,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Cache-Control": "no-store",
  } as Record<string, string>;
}
