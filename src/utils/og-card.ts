// What each page's OG card says (vault decision 022), and where its image lives.
import type { PageNames } from "../data/page-names";
import { normalPath } from "./path";
import { BRAND, PERSON_NAME, ROLE, SITE_URL } from "./seo";

export interface OgCard {
  headline: string;
  subtitle: string;
}

/** Home's card; the 404 and "message sent" pages reuse it. */
export const HOME_CARD: OgCard = {
  headline: PERSON_NAME,
  subtitle: ROLE,
};

/** Subtitle of Work, About, Contact and Privacy. */
export const SECONDARY_SUBTITLE = `${BRAND} — ${ROLE}`;

interface PageCardInput {
  title: string;
  home?: boolean;
  noindex?: boolean;
  /** Overrides `title` as the headline (Contact's title can carry `Error: `). */
  ogHeadline?: string | undefined;
  /** A Case study's Outcome. */
  ogSubtitle?: string | undefined;
}

export function cardForPage(page: PageCardInput): OgCard {
  if (page.home || page.noindex) return HOME_CARD;
  return {
    headline: page.ogHeadline ?? page.title,
    subtitle: page.ogSubtitle ?? SECONDARY_SUBTITLE,
  };
}

/** `og:image:alt`: the card's text. */
export const ogAlt = (card: OgCard) => `${card.headline}: ${card.subtitle}`;

/** Card slug for a pathname: `home`, `about`, `work/<slug>`. noindex pages share Home's. */
export function ogSlug(pathname: string, options: { noindex?: boolean } = {}) {
  const path = normalPath(pathname);
  return options.noindex || path === "/" ? "home" : path.slice(1);
}

export const ogImageUrl = (slug: string) => `${SITE_URL}/og/${slug}.png`;

/** Every card to generate: Home, the named pages, then one per Case study. */
export function ogCards(
  names: PageNames,
  caseStudies: readonly {
    id: string;
    data: { title: string; outcome: string };
  }[],
): { slug: string; card: OgCard }[] {
  const named = Object.entries(names).map(([key, name]) => ({
    slug: key,
    card: cardForPage({ title: name }),
  }));
  return [
    { slug: "home", card: HOME_CARD },
    ...named,
    ...caseStudies.map((e) => ({
      slug: `work/${e.id}`,
      card: { headline: e.data.title, subtitle: e.data.outcome },
    })),
  ];
}
