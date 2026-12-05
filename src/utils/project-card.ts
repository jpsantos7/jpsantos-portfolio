interface CaseStudyCardLike<Cover> {
  id: string;
  data: {
    title: string;
    outcome: string;
    period: string;
    client?: string | undefined;
    industry?: string | undefined;
    cover: Cover;
  };
}

/**
 * The fields a Project card shows for a Case study: shared by the Work index and Home so
 * the entry-to-card shaping lives once. `meta` is the client when named, else the industry.
 */
export const projectCardFields = <Cover>(entry: CaseStudyCardLike<Cover>) => ({
  id: entry.id,
  title: entry.data.title,
  outcome: entry.data.outcome,
  meta: entry.data.client ?? entry.data.industry,
  period: entry.data.period,
  cover: entry.data.cover,
});
