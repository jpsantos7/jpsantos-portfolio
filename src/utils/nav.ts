import { normalPath } from "./path";

/** Whether a nav link's href is the current page; trailing slashes, `.html` and `index.html` are ignored. */
export function isCurrentPath(pathname: string, href: string) {
  return normalPath(pathname) === normalPath(href);
}
