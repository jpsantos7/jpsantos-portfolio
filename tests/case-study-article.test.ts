import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import CaseStudy from "../src/components/CaseStudy.astro";
import cover from "../src/content/case-studies/email-builder-cover.jpg";

const data = (over: Record<string, unknown> = {}) => ({
  title: "PLACEHOLDER: title",
  outcome: "PLACEHOLDER: outcome",
  results: [
    { claim: "PLACEHOLDER: claim one", evidence: "PLACEHOLDER: evidence one" },
    { claim: "PLACEHOLDER: claim two" },
  ],
  disclosure: "anonymised",
  role: "PLACEHOLDER: role",
  team: "PLACEHOLDER: team",
  period: "PLACEHOLDER: period",
  employer: "PLACEHOLDER: employer",
  industry: "PLACEHOLDER: industry",
  scale: "PLACEHOLDER: scale",
  stack: ["PLACEHOLDER: stack 1", "PLACEHOLDER: stack 2"],
  cover: {
    image: cover,
    focalPoint: { x: 50, y: 50 },
    sourceUrl: "https://example.com/p",
    photographer: "PLACEHOLDER: photographer",
  },
  order: 1,
  draft: false,
  ...over,
});

const render = async (
  props: Record<string, unknown>,
  body = "<h2>Challenge</h2><p>PLACEHOLDER: body</p>",
) =>
  (await AstroContainer.create()).renderToString(CaseStudy, {
    props,
    slots: { default: body },
  });

describe("CaseStudy article", () => {
  it("has one h1 (the title), then h2 sections in the ticket's order", async () => {
    const html = await render({ data: data(), next: null });
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(html).toMatch(/<h1[^>]*>[\s\S]*PLACEHOLDER: title/);
    const at = (s: string) => html.indexOf(s);
    const order = [
      "PLACEHOLDER: outcome",
      "cs-glance",
      "cs-results",
      "<h2>Challenge</h2>",
    ].map(at);
    expect(order.every((i) => i > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("opens with an eager, decorative full-screen cover", async () => {
    const html = await render({ data: data(), next: null });
    expect(html).toContain('data-crop="cover"');
    expect(html).toContain('fetchpriority="high"');
    expect(html).toContain('loading="eager"');
  });

  it("shows industry and scale, not client, when the client is not named", async () => {
    const html = await render({ data: data(), next: null });
    expect(html).toContain("PLACEHOLDER: industry");
    expect(html).toContain("PLACEHOLDER: scale");
    expect(html).not.toContain("PLACEHOLDER: client");
  });

  it("shows the client when named", async () => {
    const html = await render({
      data: data({
        disclosure: "named",
        client: "PLACEHOLDER: client",
        industry: undefined,
        scale: undefined,
      }),
      next: null,
    });
    expect(html).toContain("PLACEHOLDER: client");
    expect(html).not.toContain("PLACEHOLDER: industry");
  });

  it("renders evidence only where given", async () => {
    const html = await render({ data: data(), next: null });
    expect(html).toContain("PLACEHOLDER: evidence one");
    expect(html.match(/cs-result-evidence/g)).toHaveLength(1);
  });

  it("renders Sources only when present", async () => {
    const without = await render({ data: data(), next: null });
    expect(without).not.toContain("cs-sources");
    const withSources = await render({
      data: data({
        sources: [
          { label: "PLACEHOLDER: source", url: "https://example.com/s" },
        ],
      }),
      next: null,
    });
    expect(withSources).toContain("cs-sources");
    expect(withSources).toContain('href="https://example.com/s"');
  });

  it("links to the next Case study, or to /work from the last", async () => {
    const next = await render({
      data: data(),
      next: { id: "a-study", data: { title: "PLACEHOLDER: next title" } },
    });
    expect(next).toContain('href="/work/a-study"');
    expect(next).toContain("PLACEHOLDER: next title");
    const last = await render({ data: data(), next: null });
    expect(last).toContain('href="/work"');
    expect(last).not.toContain('href="/work/');
  });
});
