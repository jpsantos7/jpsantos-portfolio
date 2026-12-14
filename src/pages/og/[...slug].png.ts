// OG cards: one 2400x1260 PNG (a 1200x630 layout at 2x) per page at /og/<slug>.png,
// prerendered at build. Content rules are in src/utils/og-card.ts. A card whose text does not fit
// fails the build.
import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";
import { pageNames } from "../../data/page-names";
import { publishedCaseStudies } from "../../utils/case-studies";
import { type OgCard, ogCards } from "../../utils/og-card";
import { renderOgCard } from "../../utils/og-render";

export const getStaticPaths = (async () => {
  const entries = publishedCaseStudies(await getCollection("case-studies"), {
    production: import.meta.env.PROD,
  });
  return ogCards(pageNames, entries).map(({ slug, card }) => ({
    params: { slug },
    props: { card },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params, props }) => {
  const png = await renderOgCard(
    String(params["slug"]),
    props["card"] as OgCard,
  );
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
};
