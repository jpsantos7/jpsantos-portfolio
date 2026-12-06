const DEFAULT_PORT = 4321;

/**
 * The port the preview server binds: PREVIEW_PORT, else Astro's default.
 * Parallel worktrees set distinct values so they never share a server.
 * @param {Record<string, string | undefined>} [env]
 * @returns {number}
 */
export function previewPort(env = process.env) {
  const raw = env["PREVIEW_PORT"];
  if (raw === undefined || raw === "") return DEFAULT_PORT;
  const port = /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("PREVIEW_PORT must be a whole number from 1 to 65535");
  return port;
}

/**
 * @param {Record<string, string | undefined>} [env]
 * @returns {string}
 */
export function previewUrl(env = process.env) {
  return `http://localhost:${previewPort(env)}`;
}
