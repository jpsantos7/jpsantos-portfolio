// The edge rate limit (netlify/edge-functions/contact-rate-limit.ts) matches the exact paths
// below. A request spelling the path another way (`/c%6Fntact`, `/contact/index.html`) can
// still be routed to the Action by the framework, so it would skip the limit.
const CONTACT_PATHS: ReadonlySet<string> = new Set([
  "/contact",
  "/contact/",
  "/_actions/contact",
]);

/**
 * True for a request that may run an Action (any POST, or anything carrying `_action`)
 * whose raw, undecoded path is not exactly one of the rate-limited Contact paths.
 */
export function isStrayActionRequest(method: string, url: string): boolean {
  const { pathname, searchParams } = new URL(url);
  const runsAnAction = method === "POST" || searchParams.has("_action");
  return runsAnAction && !CONTACT_PATHS.has(pathname);
}
