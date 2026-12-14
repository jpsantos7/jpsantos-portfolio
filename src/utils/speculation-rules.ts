// Speculation Rules for every page (ticket 080). Native cross-document view transitions
// (decision 012) take the new page's snapshot before its eager Cover photo has loaded on a
// first visit, so the Work row to Cover morph ran on an empty frame. Prerendering the link
// the visitor is about to open (hover or focus: `moderate`) has the page, photo included,
// ready at navigation. This is inline JSON read by the browser, not JavaScript: decision
// 012 (CSS only, no client router, no script) stands. Astro's own `prefetch` ships a client
// script, so it is not used. Browsers without support ignore the script.

/** Paths that must never be prerendered. */
export const NOT_PRERENDERED = [
  // On demand (ADR 0002): a prerender would invoke the function and count against the
  // rate limit.
  "/contact",
  "/contact/*",
  // Files, not pages: any path containing a dot (the CV PDF and other file-like paths).
  // No page slug has a dot today.
  "/*.*",
];

export const speculationRules = {
  prerender: [
    {
      where: {
        and: [
          { href_matches: "/*" },
          ...NOT_PRERENDERED.map((p) => ({ not: { href_matches: p } })),
          { not: { selector_matches: "[rel~=nofollow]" } },
        ],
      },
      eagerness: "moderate",
    },
  ],
};

/**
 * The script's exact text. The Site's CSP allows it by this text's SHA-256 hash
 * (src/utils/inline-script-hashes.ts), like the theme script, so no CSP keyword is needed:
 * 'inline-speculation-rules' is not understood by every browser and logs a console error
 * where it is not (WebKit).
 */
export const SPECULATION_RULES_JSON = JSON.stringify(speculationRules);
