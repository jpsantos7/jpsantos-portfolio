import { normalPath } from "./path";

/**
 * The `aria-current` value for a nav link's href on the current page: `"page"` for the page
 * itself, `"true"` when the page sits inside the link's section (a Case study under Work),
 * `undefined` otherwise. Trailing slashes, `.html` and `index.html` are ignored; Home (`/`)
 * is never a parent section.
 */
export function ariaCurrent(pathname: string, href: string) {
  const path = normalPath(pathname);
  const target = normalPath(href);
  if (path === target) return "page";
  if (target !== "/" && path.startsWith(`${target}/`)) return "true";
  return undefined;
}
