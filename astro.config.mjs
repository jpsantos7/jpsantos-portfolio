import netlify from "@astrojs/netlify";
import sitemap from "@astrojs/sitemap";
import { satteri } from "@astrojs/markdown-satteri";
import { defineConfig, envField } from "astro/config";
import { fonts } from "./src/fonts.config.mjs";
import { figureMarkdownPlugin } from "./src/integrations/figure-markdown.mjs";
import cssTestPage from "./src/integrations/css-test-page.mjs";
import staticPreview from "./src/integrations/static-preview.mjs";
import { normalPath } from "./src/utils/path.ts";
import { canonicalUrl, SITE_URL } from "./src/utils/seo.ts";

// The noindex pages; the same two the Base layout marks `noindex`.
const notInSitemap = new Set(["/contact/sent", "/404"]);

// `astro preview` serves static output itself, but the Netlify adapter does not
// implement a preview server, so the adapter is left out for that one command. Contact is
// on demand, though, and a site with an on-demand route needs an adapter to preview at all;
// static-preview stands in as one that serves dist/ as it is (Contact is not in dist/, so
// preview does not serve it: e2e runs Contact under `astro dev`).
// The adapter's Image CDN is off (`imageCDN: false`): Astro writes the AVIF files into
// dist/ at build time, so preview, tests and Lighthouse serve the real files.
const isPreview = process.argv.includes("preview");

// Static output. Only Contact is on demand (`prerender = false`; ticket 041, ADR 0002).
// Secrets are declared here so they are read through `astro:env/server` only: never in the
// repo or netlify.toml (protocol rule 11), set in Netlify's environment settings. Both are
// optional on purpose: unset (local, previews) means no email is sent and the form takes the
// fallback, and no time trap is issued.
export default defineConfig({
  site: SITE_URL,
  output: "static",
  // Flat files (about.html, not about/index.html): Netlify serves /about straight from
  // about.html, while a directory index costs a 301 to /about/ (checked on the live main
  // deploy). Links, canonicals and the sitemap are slashless to match (decision 022).
  build: { format: "file" },
  trailingSlash: "never",
  fonts,
  // The form keeps no state between requests (decision 010), so no session storage.
  session: false,
  // Netlify's CONTEXT is a build-time variable; the Contact function's middleware reads this
  // copy (src/middleware.ts) to send noindex on non-production deploys (decision 019).
  vite: {
    define: {
      __DEPLOY_CONTEXT__: JSON.stringify(process.env["CONTEXT"] ?? ""),
    },
  },
  // Dev only: the toolbar injects inline scripts that the Contact page's CSP blocks.
  devToolbar: { enabled: false },
  env: {
    schema: {
      RESEND_API_KEY: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      CONTACT_SIGNING_SECRET: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      // Addresses are the owner's to pick (decision 015); not secrets.
      CONTACT_FROM_ADDRESS: envField.string({
        context: "server",
        access: "public",
        optional: true,
      }),
      // The address printed on /contact and the mail's recipient; the default is the
      // owner's decision (2026-12-09), so no env var is needed in production.
      CONTACT_PUBLIC_ADDRESS: envField.string({
        context: "server",
        access: "public",
        default: "hello@jpsantos.eu",
      }),
      // Only the e2e suite sets this, to a local stub of Resend; ignored in production.
      RESEND_API_URL: envField.string({
        context: "server",
        access: "public",
        optional: true,
      }),
    },
  },
  // Case study body images become Figures (src/integrations/figure-markdown.mjs).
  // Astro's own image optimisation still runs on them afterwards.
  markdown: { processor: satteri({ hastPlugins: [figureMarkdownPlugin] }) },
  // Sitemap lists the indexed pages (decision 022). The noindex pages ("message sent" and 404)
  // are left out; Contact is on demand, so the integration cannot see it and it is added by hand.
  integrations: [
    cssTestPage(),
    sitemap({
      filter: (page) => !notInSitemap.has(normalPath(new URL(page).pathname)),
      customPages: [`${SITE_URL}/contact`],
      // Slashless, like each page's canonical.
      serialize: (item) => ({
        ...item,
        url: canonicalUrl(new URL(item.url).pathname),
      }),
    }),
  ],
  adapter: isPreview
    ? staticPreview()
    : netlify({
        imageCDN: false,
        // Only the Contact rate limit is an Edge Function (netlify/edge-functions); `astro dev`
        // does not need it, and its Deno emulation fails to start under e2e.
        devFeatures: { edgeFunctions: false },
      }),
});
