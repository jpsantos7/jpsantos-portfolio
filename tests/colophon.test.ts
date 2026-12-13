import { describe, expect, it } from "vitest";
import { colophonCredits } from "../src/utils/colophon";

const study = (id: string, title: string, order: number, draft = false) => ({
  id,
  data: {
    title,
    order,
    draft,
    cover: { sourceUrl: `https://example.com/${id}`, photographer: `P ${id}` },
  },
});

const band = { sourceUrl: "https://example.com/band", photographer: "P band" };

describe("colophonCredits", () => {
  it("credits the About band first, then each Case study cover in order", () => {
    const credits = colophonCredits({
      band,
      caseStudies: [study("b", "B", 2), study("a", "A", 1)],
      production: true,
    });
    expect(credits.map((c) => c.sourceUrl)).toEqual([
      "https://example.com/band",
      "https://example.com/a",
      "https://example.com/b",
    ]);
    expect(credits[1]).toMatchObject({ for: "A", photographer: "P a" });
  });

  it("drops draft Case studies in production only", () => {
    const caseStudies = [study("a", "A", 1), study("d", "D", 2, true)];
    expect(
      colophonCredits({ band, caseStudies, production: true }),
    ).toHaveLength(2);
    expect(
      colophonCredits({ band, caseStudies, production: false }),
    ).toHaveLength(3);
  });
});
