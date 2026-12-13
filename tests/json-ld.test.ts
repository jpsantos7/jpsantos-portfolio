import { describe, expect, it } from "vitest";
import { homeJsonLd, serializeJsonLd } from "../src/utils/json-ld";
import { SITE_URL } from "../src/utils/seo";

const links = {
  github: "https://g.example/x",
  linkedin: "https://l.example/x",
};

describe("homeJsonLd", () => {
  const graph = homeJsonLd(links)["@graph"];
  const person = graph.find((n) => n["@type"] === "Person");
  const site = graph.find((n) => n["@type"] === "WebSite");

  it("describes the Person", () => {
    expect(homeJsonLd(links)["@context"]).toBe("https://schema.org");
    expect(person).toEqual({
      "@type": "Person",
      name: "João Santos",
      alternateName: "JP Santos",
      jobTitle: "Design Engineer",
      url: SITE_URL,
      sameAs: [links.github, links.linkedin],
      worksFor: { "@type": "Organization", name: "Premium Minds" },
    });
  });

  it("describes the WebSite", () => {
    expect(site).toEqual({
      "@type": "WebSite",
      name: "JP Santos",
      url: SITE_URL,
    });
  });
});

describe("serializeJsonLd", () => {
  it("round-trips and never contains a raw <", () => {
    const out = serializeJsonLd({ a: "</script><b>" });
    expect(out).not.toContain("<");
    expect(JSON.parse(out)).toEqual({ a: "</script><b>" });
  });
});
