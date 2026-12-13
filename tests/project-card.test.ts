import { describe, expect, it } from "vitest";
import { projectCardFields } from "../src/utils/project-card";

const base = {
  id: "a",
  data: {
    title: "T",
    outcome: "O",
    period: "2024",
    client: "Acme",
    industry: "Retail",
    cover: { image: "img", focalPoint: { x: 1, y: 2 } },
  },
};

describe("projectCardFields", () => {
  it("shapes an entry into the card fields", () => {
    expect(projectCardFields(base)).toEqual({
      id: "a",
      title: "T",
      outcome: "O",
      meta: "Acme",
      period: "2024",
      cover: base.data.cover,
    });
  });

  it("falls back to the industry when there is no client", () => {
    const e = { ...base, data: { ...base.data, client: undefined } };
    expect(projectCardFields(e).meta).toBe("Retail");
  });
});
