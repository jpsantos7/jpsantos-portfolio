interface StudyLike {
  id: string;
}

/**
 * The published Case study a capability links to, or null when it has none. A mapped study
 * that is not published (a draft in production, or a wrong slug) throws, so a broken link
 * can never reach production.
 */
export const capabilityStudy = <T extends StudyLike>(
  capability: { id: string; study?: string },
  published: readonly T[],
): T | null => {
  if (capability.study === undefined) return null;
  const study = published.find((e) => e.id === capability.study);
  if (!study) {
    throw new Error(
      `About: capability "${capability.id}" links to Case study "${capability.study}", which is not published (a draft in production, or no such slug). Fix src/data/about.ts or publish the study.`,
    );
  }
  return study;
};
