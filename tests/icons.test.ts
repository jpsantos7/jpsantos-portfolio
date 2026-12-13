import { readFileSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

const pub = new URL("../public/", import.meta.url);
const read = (name: string) => readFileSync(new URL(name, pub));
const colors = JSON.parse(
  readFileSync(
    new URL("../src/design-tokens/colors.json", import.meta.url),
    "utf8",
  ),
) as { items: { name: string; value?: string; light?: string }[] };
const token = (name: string) => {
  const c = colors.items.find((i) => i.name === name);
  return c?.value ?? c?.light;
};

describe("icon files", () => {
  const pngs: [string, number][] = [
    ["apple-touch-icon.png", 180],
    ["icon-192.png", 192],
    ["icon-512.png", 512],
    ["icon-maskable-512.png", 512],
  ];
  for (const [name, size] of pngs) {
    it(`${name} is a ${size}px square PNG`, async () => {
      const meta = await sharp(read(name)).metadata();
      expect(meta.format).toBe("png");
      expect([meta.width, meta.height]).toEqual([size, size]);
    });
  }

  it("maskable icon is a full-bleed square, the others have rounded corners", async () => {
    const alpha = async (name: string) => {
      const { data, info } = await sharp(read(name))
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      return data[info.channels - 1]; // alpha of pixel (0,0)
    };
    expect(await alpha("icon-maskable-512.png")).toBe(255);
    expect(await alpha("icon-512.png")).toBe(0);
    expect(await alpha("icon-192.png")).toBe(0);
    expect(await alpha("apple-touch-icon.png")).toBe(0);
  });

  it("favicon.ico is one 32px PNG image", () => {
    const ico = read("favicon.ico");
    expect(ico.readUInt16LE(0)).toBe(0); // reserved
    expect(ico.readUInt16LE(2)).toBe(1); // type: icon
    expect(ico.readUInt16LE(4)).toBe(1); // image count
    expect(ico[6]).toBe(32); // width
    expect(ico[7]).toBe(32); // height
    const length = ico.readUInt32LE(14);
    const offset = ico.readUInt32LE(18);
    expect(offset + length).toBeLessThanOrEqual(ico.length);
    const signature = ico.subarray(offset, offset + 8);
    expect([...signature]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  });

  it("icon.svg is outlined paths in the token colours, with no live text", () => {
    const svg = read("icon.svg").toString("utf8");
    expect(svg).toMatch(/^<svg[^>]*viewBox="0 0 100 100"/);
    expect(svg).not.toMatch(/<text|<tspan|font-family/);
    expect(svg).toContain(token("ink")!);
    expect(svg).toContain(token("yellow")!);
    expect(svg).toContain(token("bg")!);
    expect(svg).toMatch(/<path /);
  });
});

describe("manifest", () => {
  const manifest = JSON.parse(read("manifest.webmanifest").toString("utf8"));

  it("has the approved names and token colours", () => {
    expect(manifest.name).toBe("JP Santos — Design Engineer");
    expect(manifest.short_name).toBe("JP Santos");
    expect(manifest.theme_color).toBe(token("ink"));
    expect(manifest.background_color).toBe(token("ink"));
  });

  it("has start_url and display", () => {
    expect(manifest.start_url).toBe("/");
    expect(manifest.display).toBe("standalone");
  });

  it("lists 192, 512 and 512 maskable icons that exist", async () => {
    const icons = manifest.icons as {
      src: string;
      sizes: string;
      type: string;
      purpose?: string;
    }[];
    expect(icons.map((i) => `${i.sizes} ${i.purpose ?? "any"}`).sort()).toEqual(
      ["192x192 any", "512x512 any", "512x512 maskable"],
    );
    for (const icon of icons) {
      expect(icon.type).toBe("image/png");
      const meta = await sharp(read(icon.src.replace(/^\//, ""))).metadata();
      expect(`${meta.width}x${meta.height}`).toBe(icon.sizes);
    }
  });
});

describe("jp. mark geometry (mark-paths.json)", () => {
  // Only the large variant is stored in mark-paths.json; the small and maskable variants
  // come from the same layout() code in scripts/generate-icons.py, so this checks that code.
  const mark = JSON.parse(
    readFileSync(
      new URL("../src/components/mark-paths.json", import.meta.url),
      "utf8",
    ),
  ) as { paths: { d: string; role: string }[] };

  type Box = [number, number, number, number];
  // Bounds from the path data (absolute M/L/H/V/Q/C/Z, as the script writes them). The hull
  // of on- and off-curve points bounds a curve, so it overstates slightly: fine for a
  // +-0.5 unit check.
  const boundsOf = (d: string): Box => {
    const unsupported = d
      .match(/[A-Za-z]/g)
      ?.filter((c) => !"MLHVQCZ".includes(c));
    if (unsupported?.length) {
      throw new Error(
        `boundsOf does not handle path command(s): ${unsupported.join("")}`,
      );
    }
    const xs: number[] = [];
    const ys: number[] = [];
    let x = 0;
    let y = 0;
    for (const [, cmd, args] of d.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
      const n = (args ?? "")
        .trim()
        .split(/[\s,]+/)
        .filter(Boolean)
        .map(Number);
      if (cmd === "H") x = n[0]!;
      else if (cmd === "V") y = n[0]!;
      else if (cmd !== "Z") {
        for (let i = 0; i < n.length; i += 2) {
          xs.push(n[i]!);
          ys.push(n[i + 1]!);
        }
        x = n[n.length - 2]!;
        y = n[n.length - 1]!;
      }
      xs.push(x);
      ys.push(y);
    }
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };
  const [j, p, stop] = mark.paths.map((path) => boundsOf(path.d)) as [
    Box,
    Box,
    Box,
  ];

  it("has the j, the p and the yellow period, in that order", () => {
    expect(mark.paths.map((path) => path.role)).toEqual([
      "letter",
      "letter",
      "stop",
    ]);
  });

  it("centres the ink box on the 100x100 tile, both ways (within 0.5 unit)", () => {
    const x0 = Math.min(j[0], p[0], stop[0]);
    const y0 = Math.min(j[1], p[1], stop[1]);
    const x1 = Math.max(j[2], p[2], stop[2]);
    const y1 = Math.max(j[3], p[3], stop[3]);
    expect(Math.abs((y0 + y1) / 2 - 50)).toBeLessThanOrEqual(0.5);
    expect(Math.abs((x0 + x1) / 2 - 50)).toBeLessThanOrEqual(0.5);
  });

  it("leaves a gap between the j and the p", () => {
    // The curve hull overstates the j's right edge, so the real gap is a little wider.
    expect(p[0] - j[2]).toBeGreaterThanOrEqual(1.5);
  });
});
