// The one list of the Site's inline scripts and their CSP hashes. The inline scripts in every
// page head are the theme script, the prerender hold and the speculation rules (data, not
// JavaScript); their hashes are the only inline scripts the CSP allows. Both writers of the
// policy read this: src/middleware.ts (on-demand responses) and scripts/security-headers.mjs
// (static pages, at build time), so the hashes cannot drift apart.
// Relative imports carry `.ts` because Node runs the build script without a bundler.
import { PRERENDER_HOLD_SCRIPT } from "../scripts/prerender-hold.ts";
import { THEME_SCRIPT } from "../scripts/theme-init.ts";
import { SPECULATION_RULES_JSON } from "./speculation-rules.ts";

const hashOf = (text: string) =>
  crypto.subtle
    .digest("SHA-256", new TextEncoder().encode(text))
    .then((d) => `sha256-${btoa(String.fromCharCode(...new Uint8Array(d)))}`);

export const inlineScriptHashes = () =>
  Promise.all(
    [THEME_SCRIPT, PRERENDER_HOLD_SCRIPT, SPECULATION_RULES_JSON].map(hashOf),
  );
