import { defineMiddleware } from "astro:middleware";
import { THEME_SCRIPT } from "./scripts/theme-init";
import { isNonProduction } from "../scripts/noindex-headers.mjs";
import { DEPLOY_CONTEXT } from "./utils/deploy-context";
import { isStrayActionRequest } from "./utils/action-path";
import { securityHeaders } from "./utils/security-headers";

// The one inline script in every page head is the theme script; its hash is the only
// inline script the CSP allows.
const themeHash = crypto.subtle
  .digest("SHA-256", new TextEncoder().encode(THEME_SCRIPT))
  .then((d) => `sha256-${btoa(String.fromCharCode(...new Uint8Array(d)))}`);

// Prerendered pages pass through at build time and get nothing here (they are static
// files, headed by Netlify's `_headers`). Only on-demand responses are headed.
export const onRequest = defineMiddleware(async (context, next) => {
  // Before any route runs: an Action reached by a non-canonical path is refused (second line behind the edge rate limit).
  if (isStrayActionRequest(context.request.method, context.request.url))
    return new Response(null, { status: 404 });
  const response = await next();
  if (context.isPrerendered) return response;
  const headers = new Headers(response.headers);
  const set = securityHeaders({
    scriptHashes: [await themeHash],
    noindex: isNonProduction(DEPLOY_CONTEXT),
  });
  for (const [name, value] of Object.entries(set)) headers.set(name, value);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
});
