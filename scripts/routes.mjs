import { existsSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";

/** @param {string} dir @returns {string[]} */
function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? htmlFiles(join(dir, e.name))
      : e.name.endsWith(".html")
        ? [join(dir, e.name)]
        : [],
  );
}

/**
 * Every built page as a slashless URL path, read from the build output so no route is
 * missed. The Site builds flat files (`build.format: "file"`: `about.html`, not
 * `about/index.html`), so Netlify serves `/about` straight from `about.html`. A page built
 * as a directory index would cost a redirect hop, so it is refused here.
 * @param {string} [dist]
 * @returns {string[]}
 */
export function routes(dist = join(process.cwd(), "dist")) {
  if (!existsSync(dist))
    throw new Error("dist/ not found: run npm run build first");
  return htmlFiles(dist).map((file) => {
    const rel = relative(dist, file).split(sep).join("/");
    if (rel === "index.html") return "/";
    if (rel.endsWith("/index.html"))
      throw new Error(
        `dist/${rel} is a directory index: pages must build as flat files (build.format "file")`,
      );
    return `/${rel.slice(0, -".html".length)}`;
  });
}

/**
 * The file in dist that holds a route from `routes()`.
 * @param {string} route
 * @returns {string}
 */
export const htmlFileFor = (route) =>
  route === "/" ? "index.html" : `${route.replace(/^\//, "")}.html`;
