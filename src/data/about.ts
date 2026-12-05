// About page data that is not copy: the stock band's credit, the capability order and the
// Case study each capability links to, and the outbound links. Every URL and name below is a
// PLACEHOLDER the owner replaces (real photos: ticket 045; copy: ticket 049).
import band from "../assets/about/band-stand-in.jpg";
import portrait from "../assets/about/portrait-stand-in.jpg";

/** The About band: a stock Photo, credited in the Colophon like a Cover. */
export const aboutBand = {
  image: band,
  focalPoint: { x: 50, y: 50 },
  sourceUrl: "https://example.com/PLACEHOLDER-stand-in-band-source",
  photographer: "PLACEHOLDER: photographer of the stand-in About band",
};

/**
 * The owner's own photo (not stock, so no credit). A stand-in until ticket 045. About and
 * Home both show it, so the alt text lives here once.
 */
export const aboutPortrait = {
  image: portrait,
  alt: "PLACEHOLDER: portrait alt text, owner-written",
};

/**
 X
 */
export interface Capability {
  id: string;
  name: string;
  /** Slug of the Case study that shows the capability; omitted when none does. */
  study?: string;
}

export const capabilities = [
  {
    id: "design-systems",
    name: "design systems",
    study: "portal-design-system",
  },
  { id: "accessibility", name: "accessibility", study: "account-opening" },
  {
    id: "ui-engineering",
    name: "UI engineering and front-end architecture",
    study: "bion-access",
  },
  {
    id: "interaction",
    name: "interaction and responsive design",
    study: "bion-access",
  },
  {
    id: "collaboration",
    name: "working across design, product and engineering",
    study: "account-opening",
  },
  // No Case study shows this one (owner decision), so it renders without a link.
  { id: "ai", name: "how I use AI" },
] as const satisfies readonly Capability[];

/** Outbound links; each href is a placeholder until the owner supplies the real URL. */
export const aboutLinks = [
  { id: "cv", name: "CV PDF", href: "https://example.com/PLACEHOLDER-cv.pdf" },
  {
    id: "github",
    name: "GitHub",
    href: "https://example.com/PLACEHOLDER-github-profile",
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    href: "https://example.com/PLACEHOLDER-linkedin-profile",
  },
] as const;
