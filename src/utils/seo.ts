// Head metadata rules from the SEO decision (vault ticket 022).
import { normalPath } from "./path";

/** Canonical origin: HTTPS, apex (no `www`), no trailing slash. */
export const SITE_URL = "https://jpsantos.eu";

/** The name, role and full name the Site uses in titles, OG cards and structured data. */
export const BRAND = "JP Santos";
export const ROLE = "Design Engineer";
export const PERSON_NAME = "João Santos";

/** `Page — JP Santos`; Home is `JP Santos — Design Engineer`. */
export function pageTitle(title: string, options: { home?: boolean } = {}) {
  return options.home ? `${BRAND} — ${ROLE}` : `${title} — ${BRAND}`;
}

/** Self-referencing canonical for a pathname: slashless, no `.html`, no `index.html`. */
export function canonicalUrl(pathname: string) {
  const path = normalPath(pathname);
  return `${SITE_URL}${path === "/" ? "" : path}`;
}
