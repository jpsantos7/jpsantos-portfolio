// About page data: the stock band's credit, the capabilities (order, copy and the Case study
// each links to), and the outbound links with their link text. The links are real (owner,
// ticket 049); the band label, the portrait alt and the portrait credit stay PLACEHOLDERs
// until the owner writes them.
import band from "../assets/about/band.jpg";
import portrait from "../assets/about/portrait.jpg";

/** The About band: a stock Photo, credited in the Colophon like a Cover. */
export const aboutBand = {
  image: band,
  focalPoint: { x: 50, y: 60 },
  /** What the Photo shows, for its credit line in the Colophon. */
  label: "PLACEHOLDER: what the About band Photo shows",
  sourceUrl:
    "https://unsplash.com/photos/macbook-pro-on-top-of-brown-table-1SAnrIxw5OY",
  photographer: "Kari Shea",
};

/**
 * The owner's portrait, a Premium Minds photo (2017). About and Home both show it, so the alt
 * text lives here once. The credit is recorded but not shown on the Site: no credit wording
 * is approved yet, and the Colophon lists stock Photos only.
 */
export const aboutPortrait = {
  image: portrait,
  alt: "PLACEHOLDER: portrait alt text, owner-written",
  /** Copyright holder, from the file's metadata ("PREMIUM MINDS", "PMINDS.PT"). */
  owner: "Premium Minds",
  /**
   * How the file was made (not shown): a 4:5 crop of the Premium Minds original (1200x800),
   * upscaled 2x with AI (Real-ESRGAN, blended 50/50 with a Lanczos resize), metadata stripped.
   */
  edit: "4:5 crop of the Premium Minds original, AI upscaled 2x (Real-ESRGAN blended 50/50 with Lanczos)",
  /** Visitor-facing credit, if any; the owner writes it. */
  credit: "PLACEHOLDER: portrait credit, owner to write",
};

/** One "How I work" capability: its owner-written copy and the Case study that shows it. */
interface CapabilityCopy {
  id: string;
  heading: string;
  paragraph: string;
}

/** A capability links to a Case study (slug and link text together) or to none. */
export type Capability = CapabilityCopy &
  (
    | {
        /** Slug of the Case study that shows the capability. */
        study: string;
        /** Link text to that Case study. */
        linkText: string;
      }
    | { study?: never; linkText?: never }
  );

export const capabilities: readonly Capability[] = [
  {
    id: "design-systems",
    heading: "Systems that design and code share",
    paragraph:
      "A design system works when designers and developers reach for the same thing. I build them as tokens, components and CSS architecture a team can extend, and I turned one into a package that gave a portal's mismatched apps one look.",
    study: "portal-design-system",
    linkText: "See it in the portal design system",
  },
  {
    id: "accessibility",
    heading: "Accessible from the first screen",
    paragraph:
      "I build accessibility in, not on: semantic HTML first, keyboard and focus handling, ARIA only where HTML runs out, and checks with axe, NVDA, Lighthouse and WAVE. When accessibility became mandatory on a bank's products, nearly everything was already done. I also report, and fix where I can, accessibility bugs in the design systems I build on.",
    study: "account-opening",
    linkText: "See it in the banking work",
  },
  {
    id: "ui-engineering",
    heading: "Front ends built to last",
    paragraph:
      "I lead front-end architecture: routing, permissions, reusable services and components, and CSS that scales. On BION I moved a large React codebase to TypeScript and redesigned its routing and permission model.",
    study: "bion-access",
    linkText: "See it in BION / Access",
  },
  {
    id: "interaction",
    heading: "Every state, every screen",
    paragraph:
      "A mock-up shows one state at one width. I design and build the rest: loading, empty, error, disabled and focus, and layouts that hold from a phone to a wide screen. On BION that meant patterns for complex operational screens that go beyond tables.",
    study: "bion-access",
    linkText: "See the BION / Access patterns",
  },
  {
    id: "collaboration",
    heading: "Between design, product and engineering",
    paragraph:
      "I work in the overlap. On BION I shaped UI and UX in weekly product meetings. On a bank's products, product owners asked me to design new screens from established patterns and iterate them in code, instead of waiting for a design handoff.",
    study: "account-opening",
    linkText: "See how the banking work grew",
  },
  // No Case study shows this one (owner decision), so it renders without a link.
  {
    id: "ai",
    heading: "How I use AI",
    paragraph:
      "I use AI agents to move faster, not to decide for me. On a bank's projects, an Angular MCP server helped keep the code to the new architecture's practices. This Site is built with agents that implement, review and check each page in a browser, while I write or approve every word and make every design call.",
  },
];

/** Outbound links with their link text. */
export const aboutLinks = [
  {
    id: "cv",
    text: "Download my CV (PDF)",
    href: "/joao-santos-cv.pdf",
  },
  {
    id: "github",
    text: "GitHub",
    href: "https://github.com/jpsantos7",
  },
  {
    id: "linkedin",
    text: "LinkedIn",
    href: "https://www.linkedin.com/in/jpsantosdesign/",
  },
] as const;
