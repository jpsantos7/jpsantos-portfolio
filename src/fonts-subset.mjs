// The code points every Site font file is subset to (scripts/subset-fonts.sh, UNICODES, keeps
// the same list; tests/font-subset.test.ts checks they match). The OG card renderer fails the
// build on any other character, because the font files have no glyph for it.
// Subset: Basic Latin, Latin-1 Supplement, and the punctuation listed below.
export const unicodeRange = [
  "U+0020-007E",
  "U+00A0-00FF",
  "U+2013",
  "U+2014",
  "U+2018",
  "U+2019",
  "U+201C",
  "U+201D",
  "U+2026",
  "U+2022",
  "U+20AC",
  "U+2122",
];

/**
 * Whether the fonts have a glyph for a code point.
 * @param {number} codePoint
 */
export function inSubset(codePoint) {
  return unicodeRange.some((entry) => {
    const [from, to = from] = entry
      .replace("U+", "")
      .split("-")
      .map((hex) => parseInt(hex, 16));
    return codePoint >= from && codePoint <= to;
  });
}
