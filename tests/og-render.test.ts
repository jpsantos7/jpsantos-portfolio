import { describe, expect, it } from "vitest";
import { renderOgCard } from "../src/utils/og-render";

const png = (buf: Buffer) => ({
  signature: buf.subarray(0, 8).toString("hex"),
  width: buf.readUInt32BE(16),
  height: buf.readUInt32BE(20),
});

describe("renderOgCard", () => {
  it("renders a 2400x1260 PNG", async () => {
    const buf = await renderOgCard("home", {
      headline: "João Santos",
      subtitle: "Design Engineer",
    });
    expect(png(buf)).toEqual({
      signature: "89504e470d0a1a0a",
      width: 2400,
      height: 1260,
    });
  });

  it("accepts a headline and subtitle of two lines each", async () => {
    await expect(
      renderOgCard("work/x", {
        headline: "One design system, built to be handed over",
        subtitle: "I turned a design system into a package for a portal.",
      }),
    ).resolves.toBeInstanceOf(Buffer);
  });

  it("fails naming the page when the headline wraps past two lines", async () => {
    await expect(
      renderOgCard("work/long", {
        headline: "word ".repeat(40).trim(),
        subtitle: "ok",
      }),
    ).rejects.toThrow(/work\/long.*headline/s);
  });

  it("fails naming the page when the subtitle wraps past two lines", async () => {
    await expect(
      renderOgCard("about", {
        headline: "About",
        subtitle: "word ".repeat(80).trim(),
      }),
    ).rejects.toThrow(/about.*subtitle/s);
  });

  it("accepts a hyphen or slash chain Satori breaks across lines", async () => {
    await expect(
      renderOgCard("work/chain", {
        headline: "Accessibility-first-engineering-systems",
        subtitle: "design/code/review/handover/audit/release/support/learning",
      }),
    ).resolves.toBeInstanceOf(Buffer);
  });

  it("fails on a hyphen or slash segment wider than the card", async () => {
    await expect(
      renderOgCard("privacy", {
        headline: "Short-" + "Supercalifragilisticexpialidocious".repeat(2),
        subtitle: "ok",
      }),
    ).rejects.toThrow(/privacy.*headline/s);
  });

  it("does not break at a no-break space, so a joined phrase can overflow", async () => {
    await expect(
      renderOgCard("about", {
        headline: "word\u00a0".repeat(30).trim(),
        subtitle: "ok",
      }),
    ).rejects.toThrow(/about.*headline/s);
    await expect(
      renderOgCard("about", {
        headline: "Design\u00a0Engineer",
        subtitle: "ok",
      }),
    ).resolves.toBeInstanceOf(Buffer);
  });

  it("fails naming the page and the character when a glyph is outside the font subset", async () => {
    await expect(
      renderOgCard("work/lodz", { headline: "Łódź", subtitle: "ok" }),
    ).rejects.toThrow(/work\/lodz.*"Ł" \(U\+0141\)/s);
    await expect(
      renderOgCard("about", { headline: "About", subtitle: "Fast \u{1F680}" }),
    ).rejects.toThrow(/about.*U\+1F680/s);
  });

  it("ignores whitespace such as the newline a YAML block scalar ends with", async () => {
    await expect(
      renderOgCard("work/block", {
        headline: "A title from a block scalar\n",
        subtitle: "An outcome\n",
      }),
    ).resolves.toBeInstanceOf(Buffer);
  });

  it("accepts the characters the subset keeps", async () => {
    await expect(
      renderOgCard("home", {
        headline: "João — “Santos”…",
        subtitle: "€ ™ • ’ – é",
      }),
    ).resolves.toBeInstanceOf(Buffer);
  });

  it("fails on a single word wider than the card", async () => {
    await expect(
      renderOgCard("privacy", {
        headline: "Supercalifragilisticexpialidocious".repeat(2),
        subtitle: "ok",
      }),
    ).rejects.toThrow(/privacy.*headline/s);
  });
});
