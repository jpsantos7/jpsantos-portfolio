// The name of each page that is not Home or a Case study. One source for the page's own
// title and its OG card headline. Every name is a PLACEHOLDER until the owner's copy.
export const pageNames = {
  work: "PLACEHOLDER: Work page title",
  about: "PLACEHOLDER: About page title",
  contact: "PLACEHOLDER: Contact page title",
  privacy: "PLACEHOLDER: Privacy page title",
} as const;

export type PageNames = Record<keyof typeof pageNames, string>;
