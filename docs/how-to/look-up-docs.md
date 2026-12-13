# Look up docs

Each library or platform gets one docs source, decided with the owner when it is first needed. Add the row here when it is decided; until then, ask.

| Library / platform | Source | Notes |
|---|---|---|
| Astro | Astro Docs MCP (`astro-docs` in `.mcp.json`, tool `search_astro_docs`) | Official; current docs index. Also covers official integrations such as `@astrojs/sitemap` |
| Netlify | Netlify MCP (`netlify` in `.mcp.json`) | Official; OAuth on first use. Also manages forms, env vars, deploys: read-only use unless the ticket says otherwise |
| satori | GitHub README (vercel/satori), read with `defuddle` | Renders the OG card markup to SVG at build time |
| @resvg/resvg-js | GitHub README (thx/resvg-js), read with `defuddle` | Converts the OG card SVG to PNG at build time |
| Playwright | playwright.dev, read with `defuddle` | |
| Vitest | vitest.dev, read with `defuddle` | |
| ESLint | eslint.org, read with `defuddle` | |
| Prettier | prettier.io, read with `defuddle` | |
| Stylelint | stylelint.io, read with `defuddle` | |
| eslint-plugin-astro | GitHub README (ota-meshi/eslint-plugin-astro) | Includes the jsx-a11y config for `.astro` templates |
| prettier-plugin-astro | GitHub README (withastro/prettier-plugin-astro) | |
| axe-core | GitHub docs (dequelabs/axe-core, incl. rule descriptions) | Used through `@axe-core/playwright`. The paid axe DevTools / axe MCP is not used |
| html-validate | html-validate.org, read with `defuddle` | Run on the built HTML in `dist` |
| Lighthouse CI | GitHub docs (GoogleChrome/lighthouse-ci: `docs/configuration.md`, `docs/getting-started.md`), read with `defuddle` | `@lhci/cli`; performance budget gate |
| utopia-core | GitHub README (trys/utopia-core), read with `defuddle` | Fluid type and space maths; `calculateClamp` and `checkWCAG` are used by `src/css-utils/generate.mjs` |
| CUBE boilerplate | github.com/Set-Creative-Studio/cube-boilerplate, pinned at commit `f8c626c` | Source for the reset, global styles, compositions and utilities (ported to logical properties and `vi`) |
| fonttools | fonttools.readthedocs.io, read with `defuddle` | `pyftsubset` and `varLib.instancer` in `scripts/subset-fonts.sh`, version pinned there |
| uharfbuzz | GitHub README (harfbuzz/uharfbuzz), read with `defuddle` | Shapes kerned sample widths in `scripts/fallback-metrics.py`; version pinned there |
| google/fonts | GitHub (github.com/google/fonts), pinned at the commit in `scripts/subset-fonts.sh` | Source of the font files and their `OFL.txt` |
