import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};

/**
 * The file that answers a URL path in a static output directory, the way Netlify serves a
 * Site built as flat files (`build.format: "file"`): the file itself, or `<path>.html` for
 * a slashless path. Home is `/index.html`. A directory index and a trailing-slash path are
 * not served: pages are flat files, and `slashRedirect` handles the slashed spelling.
 * This models Netlify for local runs; only a deploy proves Netlify's own answer.
 * @param {string} root absolute directory, no trailing slash
 * @param {string} pathname
 * @returns {string | null}
 */
export function resolveStatic(root, pathname) {
  let path;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  // Never leave the output directory.
  if (path.split("/").includes("..")) return null;
  if (path === "/") return `${root}/index.html`;
  if (path.endsWith("/")) return null;
  for (const file of [`${root}${path}`, `${root}${path}.html`]) {
    if (existsSync(file) && statSync(file).isFile()) return file;
  }
  return null;
}

/**
 * Where a slashed path that has a page should be sent: the slashless URL (Netlify's Pretty
 * URLs do the same). Null for Home, a slashless path, or a path with no page.
 * @param {string} root
 * @param {string} pathname
 * @returns {string | null}
 */
export function slashRedirect(root, pathname) {
  if (pathname === "/" || !pathname.endsWith("/")) return null;
  const slashless = pathname.replace(/\/+$/, "");
  return resolveStatic(root, slashless) ? slashless : null;
}

/** Astro's `previewEntrypoint` contract: start a server, return `closed()` and `stop()`. */
export default async function preview({ outDir, host, port, logger }) {
  const root = fileURLToPath(outDir).replace(/\/$/, "");
  const send = (res, status, file) => {
    res.writeHead(status, {
      "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
    });
    createReadStream(file).pipe(res);
  };
  const server = createServer((req, res) => {
    const { pathname } = new URL(req.url ?? "/", "http://localhost");
    const file = resolveStatic(root, pathname);
    if (file) return send(res, 200, file);
    const slashless = slashRedirect(root, pathname);
    if (slashless) {
      res.writeHead(301, { Location: slashless }).end();
      return;
    }
    const notFound = `${root}/404.html`;
    if (existsSync(notFound)) return send(res, 404, notFound);
    res.writeHead(404).end("Not Found");
  });
  await new Promise((resolve) => server.listen(port, host, resolve));
  logger.info(`Preview server listening on http://localhost:${port}`);
  const closed = new Promise((resolve) => server.on("close", resolve));
  return { host, port, closed: () => closed, stop: () => server.close() };
}
