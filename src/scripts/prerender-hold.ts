/*
The second inline script in the Site's head (ticket 080; the owner's 2026-12-14 amendment of
decision 012's "no JavaScript", for this one case). Authorship protocol rule 8: progressive
enhancement, justified here.

- Why a script at all: a page the browser prerenders (src/utils/speculation-rules.ts) runs its
  load animations before the visitor sees it, so the rise (.rise-on-load) would be over at
  activation. CSS cannot see "prerendering" or "activated"; only `document.prerendering` and the
  `prerenderingchange` event can.
- What it does: while `document.prerendering`, it sets data-prerendering on <html>;
  src/css/utilities/rise.css pauses the rise under it; on `prerenderingchange` (activation) it
  removes the attribute, once, and the rise plays. Nothing else.
- Why a separate script, not folded into the theme script: that script sits at its byte
  allowance (THEME_SCRIPT_MAX_BYTES, render-blocking), and the fold would cost about 160 bytes.
  Each inline script has one hash in the Site's CSP
  (src/utils/inline-script-hashes.ts), from this export.
- Without JS, or where prerendering is unsupported: `document.prerendering` is undefined and
  the script does nothing; the rise runs on load as before.
*/
const source = `
(() => {
if (!document.prerendering) return;
const d = document.documentElement;
d.dataset.prerendering = "";
document.addEventListener("prerenderingchange", () => { delete d.dataset.prerendering; }, { once: true });
})();
`;

export const PRERENDER_HOLD_SCRIPT = source.replace(/\s*\n\s*/g, "").trim();
