import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import Base from "../src/layouts/Base.astro";

const render = async (
  props: Record<string, unknown>,
  path = "/about.html",
): Promise<string> => {
  const container = await AstroContainer.create();
  return container.renderToString(Base, {
    props,
    request: new Request(`https://jpsantos.eu${path}`),
    partial: false,
  });
};

describe("Base layout head", () => {
  it("rejects a title on Home", async () => {
    await expect(
      render({ title: "x", description: "d", home: true }, "/"),
    ).rejects.toThrow(/Home takes no "title"/);
  });

  it("rejects a whitespace-only title on Home too", async () => {
    await expect(
      render({ title: " ", description: "d", home: true } as never, "/"),
    ).rejects.toThrow(/Home takes no "title"/);
  });

  it("names Home, not an empty title, in the description error", async () => {
    await expect(render({ home: true, description: "" }, "/")).rejects.toThrow(
      /\(Home\)/,
    );
  });

  it("needs a title on every page but Home", async () => {
    await expect(render({ description: "d" })).rejects.toThrow(/"title"/);
  });

  it("renders title, description, canonical and social tags", async () => {
    const html = await render({ title: "About", description: "A description" });
    expect(html).toContain('<html lang="en-GB"');
    expect(html).toContain("<title>About — JP Santos</title>");
    expect(html).toContain('name="description" content="A description"');
    expect(html).toContain('rel="canonical" href="https://jpsantos.eu/about"');
    expect(html).toContain('property="og:type" content="website"');
    expect(html).toContain('property="og:locale" content="en_GB"');
    expect(html).toContain('property="og:title" content="About — JP Santos"');
    expect(html).toContain(
      'property="og:url" content="https://jpsantos.eu/about"',
    );
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).not.toContain("twitter:site");
    expect(html).not.toContain("noindex");
  });

  it("uses the Home title and a slashless canonical on /", async () => {
    const html = await render({ description: "d", home: true }, "/");
    expect(html).toContain("<title>JP Santos — Design Engineer</title>");
    expect(html).toContain('rel="canonical" href="https://jpsantos.eu"');
  });

  it("noindex pages get a robots meta and no canonical", async () => {
    const html = await render(
      { title: "Not found", description: "d", noindex: true },
      "/404.html",
    );
    expect(html).toContain('name="robots" content="noindex"');
    expect(html).not.toContain('rel="canonical"');
  });

  it("fails when the description is missing or blank", async () => {
    await expect(render({ title: "About" })).rejects.toThrow(/description/i);
    await expect(render({ title: "About", description: "  " })).rejects.toThrow(
      /description/i,
    );
  });
});

describe("Base layout OG image meta", () => {
  it("wires og:image, its size, type and alt, and the twitter image", async () => {
    const html = await render(
      { title: "About", description: "d" },
      "/about.html",
    );
    expect(html).toContain(
      'property="og:image" content="https://jpsantos.eu/og/about.png"',
    );
    expect(html).toContain('property="og:image:width" content="2400"');
    expect(html).toContain('property="og:image:height" content="1260"');
    expect(html).toContain('property="og:image:type" content="image/png"');
    expect(html).toContain(
      'property="og:image:alt" content="About: JP Santos — Design Engineer"',
    );
    expect(html).toContain(
      'name="twitter:image" content="https://jpsantos.eu/og/about.png"',
    );
  });

  it("Home and the noindex pages use the Home card", async () => {
    const home = await render({ description: "d", home: true }, "/");
    expect(home).toContain("https://jpsantos.eu/og/home.png");
    expect(home).toContain(
      'property="og:image:alt" content="João Santos: Design Engineer"',
    );
    const nf = await render(
      { title: "Not found", description: "d", noindex: true },
      "/404.html",
    );
    expect(nf).toContain("https://jpsantos.eu/og/home.png");
  });

  it("a Case study uses its title and Outcome", async () => {
    const html = await render(
      {
        title: "A study",
        description: "The outcome.",
        ogSubtitle: "The outcome.",
      },
      "/work/a-study.html",
    );
    expect(html).toContain("https://jpsantos.eu/og/work/a-study.png");
    expect(html).toContain(
      'property="og:image:alt" content="A study: The outcome."',
    );
  });
});
