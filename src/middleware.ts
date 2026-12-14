import { defineMiddleware } from "astro:middleware";
import { isNonProduction } from "../scripts/noindex-headers.mjs";
import { DEPLOY_CONTEXT } from "./utils/deploy-context";
import { isStrayActionRequest } from "./utils/action-path";
import { inlineScriptHashes } from "./utils/inline-script-hashes";
import { securityHeaders } from "./utils/security-headers";

const scriptHashes = inlineScriptHashes();

// Prerendered pages pass through at build time and get nothing here; their headers come from
// scripts/security-headers.mjs (dist/_headers). Only on-demand responses are headed here.
export const onRequest = defineMiddleware(async (context, next) => {
  // Before any route runs: an Action reached by a non-canonical path is refused (second line behind the edge rate limit).
  if (isStrayActionRequest(context.request.method, context.request.url))
    return new Response(null, { status: 404 });
  const response = await next();
  if (context.isPrerendered) return response;
  const headers = new Headers(response.headers);
  const set = securityHeaders({
    scriptHashes: await scriptHashes,
    noindex: isNonProduction(DEPLOY_CONTEXT),
  });
  for (const [name, value] of Object.entries(set)) headers.set(name, value);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
});
