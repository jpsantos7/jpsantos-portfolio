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
 * The file that answers a URL path in a static output directory, as Astro's own static
 * preview does: the file itself, `<path>/index.html`, or `<path>.html`.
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
  const clean = path.replace(/\/+$/, "");
  for (const file of [
    `${root}${clean}`,
    `${root}${clean}/index.html`,
    `${root}${clean}.html`,
  ]) {
    if (existsSync(file) && statSync(file).isFile()) return file;
  }
  return null;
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
    const notFound = `${root}/404.html`;
    if (existsSync(notFound)) return send(res, 404, notFound);
    res.writeHead(404).end("Not Found");
  });
  await new Promise((resolve) => server.listen(port, host, resolve));
  logger.info(`Preview server listening on http://localhost:${port}`);
  const closed = new Promise((resolve) => server.on("close", resolve));
  return { host, port, closed: () => closed, stop: () => server.close() };
}
