// Netlify rate limit for every URL that runs the Contact Action: the form posts to
// `/contact?_action=contact`, `/contact/` renders the page too, and Astro always serves the
// Action at `/_actions/contact`. `path` takes an array of URLPattern expressions
// (https://docs.netlify.com/build/edge-functions/declarations/); that page does not say whether
// `/contact` also matches `/contact/`, so both are listed. Ticket 041, decision 010.
//
// Why a function of its own: the Netlify adapter writes the SSR function's `config`
// (path `/*`) itself and has no rate-limit option, and Netlify says a function's rate limit
// can only be set in that function's exported `config`, not in netlify.toml. A rate-limited
// edge function in front of the path does the job: it only passes the request on, and
// Netlify blocks the visitor with a 429 once they are over the limit.
// Docs: https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/
//
// UNVERIFIED until a deploy: that the limit is enforced on the Contact POST. The numbers
// (20 requests per IP per 60 seconds, loads and sends together) are the builder's pick for
// the owner to confirm. `astro dev` does not run edge functions (devFeatures.edgeFunctions
// is off in astro.config.mjs), so e2e does not cover this.
export default async (
  _request: Request,
  context: { next: () => Promise<Response> },
) => context.next();

export const config = {
  path: ["/contact", "/contact/", "/_actions/*"],
  rateLimit: {
    windowLimit: 20,
    windowSize: 60,
    aggregateBy: ["ip", "domain"],
  },
};
