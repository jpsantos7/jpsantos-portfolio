// Netlify rate limit for the Contact Action: every POST on the Site. Ticket 042 (from 041),
// decision 010.
//
// Why `path: "/*"` with `method: ["POST"]`: the form posts to `/contact?_action=contact` and
// Astro also serves the Action at `/_actions/contact`. A path list missed a request that
// normalises to `/contact` after the edge function's match (`/x/../contact?_action=contact`
// sent with `--path-as-is`): it reached the Action and returned 303 for 45 requests in one
// window. Matching every POST closes that gap, and page loads (GET) are no longer limited.
// `/contact/` is not a route (404 on the deploy). `method` is a documented inline `config`
// property (https://docs.netlify.com/build/edge-functions/declarations/); the rate-limit page
// does not mention it, but a draft deploy confirmed the combination (2026-12-10): POSTs to
// `/x/../contact` and `/contact` get 429 from about the 26th request, and 60 page and asset
// GETs in a minute all return 200.
//
// Why a function of its own: the Netlify adapter writes the SSR function's `config`
// (path `/*`) itself and has no rate-limit option, and Netlify says a function's rate limit
// can only be set in that function's exported `config`, not in netlify.toml. A rate-limited
// edge function in front of every POST does the job: it only passes the request on, and
// Netlify blocks the visitor with a 429 once they are over the limit.
// Docs: https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/
//
// Verified on a draft deploy (2026-12-10): the limit is enforced. 429s were observed from
// about the 26th to 27th request in a window, not exactly the 20th. The numbers (20 requests
// per IP per 60 seconds) are the builder's pick for the owner to confirm.
// `astro dev` does not run edge functions (devFeatures.edgeFunctions is off in
// astro.config.mjs), so e2e does not cover this.
export default async (
  _request: Request,
  context: { next: () => Promise<Response> },
) => context.next();

export const config = {
  path: "/*",
  method: ["POST"],
  rateLimit: {
    windowLimit: 20,
    windowSize: 60,
    aggregateBy: ["ip", "domain"],
  },
};
