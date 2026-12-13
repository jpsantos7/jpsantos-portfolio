interface CaseStudyLike {
  id: string;
  data: { draft: boolean; order: number };
}

/**
 * The Case studies a page may show, in `order`. Drafts are dropped in
 * production builds only. Pass `production: import.meta.env.PROD`.
 */
export const publishedCaseStudies = <T extends CaseStudyLike>(
  entries: readonly T[],
  { production }: { production: boolean },
): T[] =>
  entries
    .filter((e) => !(production && e.data.draft))
    .sort(
      (a, b) =>
        a.data.order - b.data.order || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );

/** The entry after `id` in an already ordered list, or null for the last (or an unknown id). */
export const nextCaseStudy = <T extends { id: string }>(
  ordered: readonly T[],
  id: string,
): T | null => {
  const i = ordered.findIndex((e) => e.id === id);
  return i >= 0 ? (ordered[i + 1] ?? null) : null;
};

/**
 * The view-transition-name shared by a Case study's Work row Photo and its Cover (decision
 * 012): one unique name per Case study, so the Photo morphs between exactly that pair. The
 * `case-study-` prefix keeps it clear of the reserved names (`root`, `none`) and `site-header`.
 */
export const photoTransitionName = (id: string): string => `case-study-${id}`;
