// The edge rate limit (netlify/edge-functions/contact-rate-limit.ts) covers every POST on the
// Site (verified on a draft deploy 2026-12-10: POSTs to `/x/../contact` and `/contact` get 429
// from about the 26th request; 60 page and asset GETs in a minute all return 200). This is the
// second line of defence: the middleware refuses an Action reached by any path other than the
// two below, such as `/c%6Fntact` or `/contact/index.html`. `/contact/` is left out on purpose:
// it is not a route (404 on the deploy), so nothing needs it.
const CONTACT_PATHS: ReadonlySet<string> = new Set([
  "/contact",
  "/_actions/contact",
]);

/**
 * True for a request that may run an Action (any POST, or anything carrying `_action`)
 * whose raw, undecoded path is not exactly one of the canonical Contact paths.
 */
export function isStrayActionRequest(method: string, url: string): boolean {
  const { pathname, searchParams } = new URL(url);
  const runsAnAction = method === "POST" || searchParams.has("_action");
  return runsAnAction && !CONTACT_PATHS.has(pathname);
}
