import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import HeroPortrait from "../src/components/HeroPortrait.astro";

const src = {
  src: "/p.jpg",
  width: 1280,
  height: 1600,
  format: "jpg",
} as const;

const render = async (props: Record<string, unknown>) =>
  (await AstroContainer.create()).renderToString(HeroPortrait, { props });

describe("HeroPortrait", () => {
  it("renders the alt, eager and high priority, with a hero-sized sizes hint", async () => {
    const html = await render({ src, alt: "Full alt" });
    expect(html).toContain('alt="Full alt"');
    expect(html).toContain('loading="eager"');
    expect(html).toContain('fetchpriority="high"');
    expect(html).toContain('sizes="(min-width: 48rem) 50vw, 100vw"');
    expect(html).toMatch(/[?&;]f=avif\b/);
  });

  it("fails on an empty alt", async () => {
    await expect(render({ src, alt: " " })).rejects.toThrow(/alt/);
  });
});
