// Netlify's CONTEXT exists only at build time, so astro.config.mjs bakes it in (vite `define`).
// "" means a local or CI build, not a Netlify deploy.
declare const __DEPLOY_CONTEXT__: string;
export const DEPLOY_CONTEXT: string = __DEPLOY_CONTEXT__;
