# Fonts

Subset woff2 files served through Astro's Fonts API (`src/fonts.config.mjs`).
Rebuild with `scripts/subset-fonts.sh`, which records the google/fonts commit,
the fonttools version, the axis limits and the unicode ranges.
Each family's SIL OFL licence sits beside the file (`OFL-*.txt`).

The `og-*.woff2` files are static single-weight instances from the same script, read at
build time by the OG card renderer (`src/utils/og-render.ts`). Build-only: they are not in
`src/fonts.config.mjs` and never ship to the browser.
