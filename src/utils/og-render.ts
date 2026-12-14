// Renders an OG card to PNG at build time (Satori for layout, resvg for pixels). Imported
// only by the prerendered endpoint src/pages/og/[...slug].png.ts, so it never reaches the
// client. The fonts are static single-weight woff2 instances made by scripts/subset-fonts.sh
// (Satori renders a variable font at its default weight); they sit in src/assets/fonts but are
// not in fonts.config.mjs, so they never ship to the browser.
import { Resvg } from "@resvg/resvg-js";
import satori, { type SatoriNode } from "satori";
import colors from "../design-tokens/colors.json";
import { inSubset } from "../fonts-subset.mjs";
import bricolage800 from "../assets/fonts/og-bricolage-grotesque-800.woff2?inline";
import geist400 from "../assets/fonts/og-geist-400.woff2?inline";
import geistMono500 from "../assets/fonts/og-geist-mono-500.woff2?inline";
import {
  OG_CARD_HEIGHT,
  OG_CARD_WIDTH,
  OG_IMAGE_WIDTH,
  type OgCard,
} from "./og-card";

const PADDING = 72;
const MAX_LINES = 2;

// Headline and label values are the 022 prototype's (commit 753507d).
const HEADLINE = { size: 96, lineHeight: 100, tracking: "-0.045em" };
// 28px is the owner's call (2026-12-06): the real Outcomes (139-158 characters) wrap to three
// lines at 30px and above, and 022 forbids shrinking or truncating per card.
const SUBTITLE = { size: 28, lineHeight: 38 };

const colour = (name: string) => {
  const item = colors.items.find((c) => c.name === name);
  if (!item || !("value" in item))
    throw new Error(`OG card: colour token "${name}" has no single value`);
  return item.value;
};
const YELLOW = colour("yellow");
const INK = colour("ink");

// The font files are imported as data URIs (`?inline`), so they are bundled into the server
// chunk and need no path at run time, wherever the chunk ends up.
const font = (dataUri: string) =>
  Buffer.from(dataUri.slice(dataUri.indexOf(",") + 1), "base64");

let fonts: Parameters<typeof satori>[1]["fonts"] | undefined;
const loadFonts = () =>
  (fonts ??= [
    {
      name: "Bricolage Grotesque",
      data: font(bricolage800),
      weight: 800,
      style: "normal",
    },
    {
      name: "Geist",
      data: font(geist400),
      weight: 400,
      style: "normal",
    },
    {
      name: "Geist Mono",
      data: font(geistMono500),
      weight: 500,
      style: "normal",
    },
  ]);

type El = {
  type: string;
  props: { style: Record<string, unknown>; children: unknown };
};
const el = (
  type: string,
  style: Record<string, unknown>,
  children: unknown,
): El => ({ type, props: { style, children } });

const headlineStyle = {
  fontFamily: "Bricolage Grotesque",
  fontWeight: 800,
  fontSize: HEADLINE.size,
  lineHeight: `${HEADLINE.lineHeight}px`,
  letterSpacing: HEADLINE.tracking,
};
const subtitleStyle = {
  fontFamily: "Geist",
  fontWeight: 400,
  fontSize: SUBTITLE.size,
  lineHeight: `${SUBTITLE.lineHeight}px`,
};

const cardElement = ({ headline, subtitle }: OgCard) =>
  el(
    "div",
    {
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      width: OG_CARD_WIDTH,
      height: OG_CARD_HEIGHT,
      boxSizing: "border-box",
      padding: PADDING,
      backgroundColor: YELLOW,
      color: INK,
    },
    [
      el(
        "div",
        {
          fontFamily: "Geist Mono",
          fontWeight: 500,
          fontSize: 24,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
        },
        "JPSANTOS.EU",
      ),
      el("div", { display: "flex", flexDirection: "column", gap: 28 }, [
        el("div", headlineStyle, headline),
        el("div", subtitleStyle, subtitle),
      ]),
    ],
  );

/**
 * The pieces of text Satori can break between: after whitespace (not a no-break space),
 * after `-` and `/`, and either side of an en or em dash.
 */
export const breakSegments = (text: string) =>
  text
    .split(/[ \t\n\r\f]+/)
    .flatMap((word) => word.split(/(?<=[-/])|(?=[–—])|(?<=[–—])/))
    .filter(Boolean);

/**
 * Width of the widest unbreakable piece of text, laid out on one line. A word wider than the text area does not
 * wrap or change its box's height in Satori, it just runs past the edge, so it is measured
 * on its own: each word is a flex item, which takes the width of its text.
 */
async function widestWord(text: string, style: Record<string, unknown>) {
  const words = breakSegments(text);
  const nodes: SatoriNode[] = [];
  await satori(
    el(
      "div",
      { display: "flex", width: 20000, height: 200 },
      words.map((w) => el("div", { ...style, whiteSpace: "nowrap" }, w)),
    ) as never,
    {
      width: 20000,
      height: 200,
      fonts: loadFonts(),
      onNodeDetected: (node) => nodes.push(node),
    },
  );
  return Math.max(0, ...nodes.filter((n) => n.textContent).map((n) => n.width));
}

/** The card's text blocks as laid out, matched to headline or subtitle by their text. */
async function problems(nodes: SatoriNode[], { headline, subtitle }: OgCard) {
  const found: string[] = [];
  const blocks = [
    {
      name: "headline",
      text: headline,
      style: headlineStyle,
      lineHeight: HEADLINE.lineHeight,
    },
    {
      name: "subtitle",
      text: subtitle,
      style: subtitleStyle,
      lineHeight: SUBTITLE.lineHeight,
    },
  ];
  const textWidth = OG_CARD_WIDTH - 2 * PADDING;
  const bottom = OG_CARD_HEIGHT - PADDING;
  for (const { name, text, style, lineHeight } of blocks) {
    const node = nodes.find((n) => n.textContent === text);
    if (!node) {
      found.push(`${name} was not laid out`);
      continue;
    }
    const lines = Math.round(node.height / lineHeight);
    if (lines > MAX_LINES)
      found.push(`${name} wraps to ${lines} lines (limit ${MAX_LINES})`);
    // 0.5px of slack for rounding.
    if (node.top + node.height > bottom + 0.5)
      found.push(`${name} overflows the card`);
    const word = await widestWord(text, style);
    if (word > textWidth + 0.5)
      found.push(`${name} has a piece of text wider than the card's text area`);
  }
  return found;
}

/** The first character of the card's text that the font files have no glyph for. */
function missingGlyph({ headline, subtitle }: OgCard) {
  for (const char of `${headline}${subtitle}`) {
    if (/\s/.test(char)) continue;
    const codePoint = char.codePointAt(0) ?? 0;
    if (!inSubset(codePoint))
      return `"${char}" (U+${codePoint.toString(16).toUpperCase().padStart(4, "0")})`;
  }
  return undefined;
}

/**
 * @param slug the page's card slug, named in the error when the text does not fit
 * @throws when a headline or subtitle wraps past two lines or overflows the card, or uses a
 * character outside the font subset
 */
export async function renderOgCard(slug: string, card: OgCard) {
  const missing = missingGlyph(card);
  if (missing)
    throw new Error(
      `OG card for "${slug}" uses ${missing}, which the card fonts have no glyph for. Change the copy or extend the font subset.`,
    );
  const nodes: SatoriNode[] = [];
  const svg = await satori(cardElement(card) as never, {
    width: OG_CARD_WIDTH,
    height: OG_CARD_HEIGHT,
    fonts: loadFonts(),
    onNodeDetected: (node) => nodes.push(node),
  });
  const found = await problems(nodes, card);
  if (found.length > 0)
    throw new Error(
      `OG card for "${slug}" does not fit: ${found.join("; ")}. Shorten the copy.`,
    );
  return new Resvg(svg, { fitTo: { mode: "width", value: OG_IMAGE_WIDTH } })
    .render()
    .asPng();
}
