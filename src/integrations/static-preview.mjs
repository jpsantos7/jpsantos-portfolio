import { fileURLToPath } from "node:url";

/**
 * `astro preview` needs an adapter once any route is on demand (Contact), and the Netlify
 * adapter has no preview server. This stand-in adapter only gives `astro preview` a server:
 * it serves dist/ as static files (see static-preview-server.mjs). It is used for the
 * preview command only; builds use the Netlify adapter.
 * @returns {import("astro").AstroIntegration}
 */
export default function staticPreview() {
  return {
    name: "static-preview",
    hooks: {
      "astro:config:done": ({ setAdapter }) => {
        setAdapter({
          name: "static-preview",
          entrypointResolution: "auto",
          serverEntrypoint: fileURLToPath(
            new URL("./static-preview-server.mjs", import.meta.url),
          ),
          previewEntrypoint: fileURLToPath(
            new URL("./static-preview-server.mjs", import.meta.url),
          ),
          supportedAstroFeatures: {
            serverOutput: "stable",
            hybridOutput: "stable",
            sharpImageService: "stable",
            staticOutput: "stable",
            envGetSecret: "stable",
          },
        });
      },
    },
  };
}
