import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import Figure from "../src/components/Figure.astro";
import Photo from "../src/components/Photo.astro";
import cover from "../src/content/case-studies/email-builder-cover.jpg";
import tall from "../src/content/case-studies/email-builder-figure-tall.jpg";
import wide from "../src/content/case-studies/email-builder-figure-wide.jpg";

const render = async (
  component: Parameters<AstroContainer["renderToString"]>[0],
  props: Record<string, unknown>,
) => (await AstroContainer.create()).renderToString(component, { props });

describe("Photo", () => {
  it.each([
    ["row", "50% 50%"],
    ["cover", "50% 50%"],
    ["band", "50% 50%"],
  ])("renders the %s crop decorative, with the focal point", async (crop) => {
    const html = await render(Photo, {
      src: cover,
      crop,
      focalPoint: { x: 50, y: 50 },
    });
    expect(html).toContain(`data-crop="${crop}"`);
    expect(html).toMatch(/<img[^>]* alt(=""|\s|>)/);
    expect(html).toContain("--fx: 50%; --fy: 50%");
    expect(html).toMatch(/[?&;]f=avif\b/);
    expect(html).toContain("sizes=");
  });

  it("adds a decorative full-colour copy only when hover is set", async () => {
    const props = { src: cover, crop: "row", focalPoint: { x: 50, y: 50 } };
    const plain = await render(Photo, props);
    expect(plain.match(/<img/g)).toHaveLength(1);
    expect(plain).not.toContain("photo-colour");
    const hover = await render(Photo, { ...props, hover: true });
    expect(hover.match(/<img/g)).toHaveLength(2);
    const copy = hover.match(/<img[^>]*photo-colour[^>]*>/)?.[0] ?? "";
    expect(copy).toMatch(/ alt(=""| )/);
    expect(copy).toContain('aria-hidden="true"');
    // Same file as the duotone image, so the browser reuses it.
    const attr = (tag: string, name: string) =>
      tag.match(new RegExp(` ${name}="([^"]*)"`))?.[1];
    const first = hover.match(/<img[^>]*>/)?.[0] ?? "";
    for (const name of ["src", "srcset", "sizes"]) {
      expect(attr(copy, name)).toBe(attr(first, name));
    }
  });

  it("applies the focal point as object-position", async () => {
    const html = await render(Photo, {
      src: cover,
      crop: "band",
      focalPoint: { x: 20, y: 80 },
    });
    expect(html).toContain("--fx: 20%; --fy: 80%");
  });

  it("sizes the cover for the frame height, not just the width", async () => {
    const html = await render(Photo, {
      src: cover,
      crop: "cover",
      focalPoint: { x: 50, y: 50 },
    });
    // The fixture cover is 3200x2133 (ratio 1.5002): it draws max(100vw, 150.02svh) wide.
    expect(html).toContain('sizes="max(100vw, 150.02svh)"');
  });

  it("marks only the eager Photo fetchpriority high", async () => {
    const props = { src: cover, crop: "cover", focalPoint: { x: 50, y: 50 } };
    const eager = await render(Photo, { ...props, eager: true });
    const lazy = await render(Photo, props);
    expect(eager).toContain('fetchpriority="high"');
    expect(eager).toContain('loading="eager"');
    expect(lazy).not.toContain("fetchpriority");
  });

  it("offers a 1280 px candidate for the full-screen cover", async () => {
    const html = await render(Photo, {
      src: cover,
      crop: "cover",
      focalPoint: { x: 50, y: 50 },
    });
    expect(html).toMatch(/w=1280[^"]*1280w/);
  });
});

// Owner decision 2026-11-19: every image is AVIF only. A fallback file in any other
// format (the image URL carries it as f=) or a <picture> would break that.
describe("AVIF only", () => {
  const other =
    /[?&;]f=(webp|jpe?g|png|gif)\b|<picture|<source|\.(webp|jpe?g|png)\s+\d+w/;

  it("Photo and Figure reference only avif variants", async () => {
    const photo = await render(Photo, {
      src: cover,
      crop: "cover",
      focalPoint: { x: 50, y: 50 },
    });
    const figure = await render(Figure, { src: wide, alt: "a" });
    for (const html of [photo, figure]) {
      expect(html).toMatch(/[?&;]f=avif\b/);
      expect(html).not.toMatch(other);
    }
  });
});

describe("Figure", () => {
  it("renders full alt text, a layout by aspect ratio and an optional figcaption", async () => {
    const withCaption = await render(Figure, {
      src: wide,
      alt: "Full alt",
      caption: "A caption",
    });
    expect(withCaption).toContain('data-layout="wide"');
    expect(withCaption).toContain('alt="Full alt"');
    expect(withCaption).toContain(
      '<figcaption class="figure-caption">A caption</figcaption>',
    );
    const bare = await render(Figure, { src: tall, alt: "Full alt" });
    expect(bare).toContain('data-layout="tall"');
    expect(bare).not.toContain("figcaption");
  });

  it("fails on empty alt", async () => {
    await expect(render(Figure, { src: wide, alt: "" })).rejects.toThrow(
      /alt/i,
    );
  });

  it("fails on an undersized source, landscape and portrait", async () => {
    const fake = (width: number, height: number) => ({
      src: "/x.jpg",
      width,
      height,
      format: "jpg" as const,
    });
    await expect(
      render(Figure, { src: fake(2000, 1000), alt: "a" }),
    ).rejects.toThrow(/2560/);
    await expect(
      render(Figure, { src: fake(1000, 1600), alt: "a" }),
    ).rejects.toThrow(/1280/);
  });

  it("fails on an edited Figure with no caption", async () => {
    await expect(
      render(Figure, { src: wide, alt: "a", edited: true }),
    ).rejects.toThrow(/caption/i);
    await expect(
      render(Figure, { src: wide, alt: "a", edited: true, caption: "Redrawn" }),
    ).resolves.toContain("Redrawn");
  });
});

// The filter in Base.astro copies the colour tokens as table values.
describe("duotone filter", () => {
  const tokens = JSON.parse(
    readFileSync(
      new URL("../src/design-tokens/colors.json", import.meta.url),
      "utf8",
    ),
  ) as { items: { name: string; value?: string }[] };
  const hex = (name: string) =>
    tokens.items.find((i) => i.name === name)?.value ?? "";
  const channels = (h: string) =>
    [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

  it("maps ink to yellow, derived from the colour tokens", () => {
    const base = readFileSync(
      new URL("../src/layouts/Base.astro", import.meta.url),
      "utf8",
    );
    const tables = [...base.matchAll(/tableValues="([^"]+)"/g)].map((m) =>
      (m[1] ?? "").split(" ").map(Number),
    );
    const [ink, yellow] = [channels(hex("ink")), channels(hex("yellow"))];
    expect(tables).toHaveLength(3);
    tables.forEach((table, c) => {
      expect(table[0]).toBeCloseTo(ink[c] ?? NaN, 3);
      expect(table[1]).toBeCloseTo(yellow[c] ?? NaN, 3);
    });
  });

  it("uses gamma 0.5 and the same filter for both themes", () => {
    const base = readFileSync(
      new URL("../src/layouts/Base.astro", import.meta.url),
      "utf8",
    );
    expect(base.match(/exponent="0.5"/g)).toHaveLength(3);
    expect(base.match(/<filter /g)).toHaveLength(1);
  });
});
