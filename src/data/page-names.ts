// The name of each page that is not Home or a Case study. One source for the page's own
// title and its OG card headline. About is final (ticket 049); the rest stay PLACEHOLDERs
// until their tickets.
export const pageNames = {
  work: "PLACEHOLDER: Work page title",
  about: "About me",
  contact: "PLACEHOLDER: Contact page title",
  privacy: "PLACEHOLDER: Privacy page title",
} as const;

export type PageNames = Record<keyof typeof pageNames, string>;
