import { defineMiddleware } from "astro:middleware";
import { PRERENDER_HOLD_SCRIPT } from "./scripts/prerender-hold";
import { THEME_SCRIPT } from "./scripts/theme-init";
import { isNonProduction } from "../scripts/noindex-headers.mjs";
import { DEPLOY_CONTEXT } from "./utils/deploy-context";
import { isStrayActionRequest } from "./utils/action-path";
import { securityHeaders } from "./utils/security-headers";
import { SPECULATION_RULES_JSON } from "./utils/speculation-rules";

// The inline scripts in every page head are the theme script, the prerender hold and the speculation
// rules (data, not JavaScript); their hashes are the only inline scripts the CSP allows.
const hashOf = (text: string) =>
  crypto.subtle
    .digest("SHA-256", new TextEncoder().encode(text))
    .then((d) => `sha256-${btoa(String.fromCharCode(...new Uint8Array(d)))}`);
const scriptHashes = Promise.all([
  hashOf(THEME_SCRIPT),
  hashOf(PRERENDER_HOLD_SCRIPT),
  hashOf(SPECULATION_RULES_JSON),
]);

// Prerendered pages pass through at build time and get nothing here, so they carry no
// security headers. Only on-demand responses are headed.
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
