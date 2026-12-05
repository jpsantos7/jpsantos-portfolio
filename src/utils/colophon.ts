import { publishedCaseStudies } from "./case-studies";

export interface PhotoCredit {
  sourceUrl: string;
  photographer: string;
}

interface CoverStudy {
  id: string;
  data: { draft: boolean; order: number; title: string; cover: PhotoCredit };
}

export interface ColophonCredit extends PhotoCredit {
  /** What the Photo illustrates: the Case study's title, or `forBand` for the About band. */
  for: string;
}

/**
 * Every stock Photo's credit, from content data: the About band, then each published Case
 * study Cover in `order`. Nothing is hand-listed, so a new Case study is credited on its own.
 * Pass `production: import.meta.env.PROD` so drafts are dropped as /work drops them.
 */
export const colophonCredits = ({
  band,
  bandLabel = "",
  caseStudies,
  production,
}: {
  band: PhotoCredit;
  /** Label for the band's credit (the owner's copy goes here). */
  bandLabel?: string;
  caseStudies: readonly CoverStudy[];
  production: boolean;
}): ColophonCredit[] => [
  { for: bandLabel, ...band },
  ...publishedCaseStudies(caseStudies, { production }).map((e) => ({
    for: e.data.title,
    sourceUrl: e.data.cover.sourceUrl,
    photographer: e.data.cover.photographer,
  })),
];
