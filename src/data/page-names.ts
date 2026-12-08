// The name of each page that is not Home or a Case study. One source for the page's own
// title and its OG card headline. About is final (ticket 049); the rest are final (ticket 050).
export const pageNames = {
  work: "Work",
  about: "About me",
  contact: "Contact",
  privacy: "Privacy notice",
} as const;

export type PageNames = Record<keyof typeof pageNames, string>;
