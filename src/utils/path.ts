/**
 * A request pathname in the Site's one slashless form: `/about`, `/work/<slug>`, `/` for
 * Home. The build writes flat files (`build.format: "file"`), so Astro reports `/about.html`
 * for a page in the build; `index.html`, `.html` and trailing slashes are all dropped.
 */
export function normalPath(pathname: string) {
  return (
    pathname
      .replace(/(^|\/)index\.html$/, "$1")
      .replace(/\.html$/, "")
      .replace(/\/+$/, "") || "/"
  );
}
