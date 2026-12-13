#!/usr/bin/env python3
# Generates the "jp." mark and every icon file (ticket 031). Outputs are committed, so the
# build never runs this; re-run it when the mark or the font changes.
#
# Geometry is the owner-approved mark E of prototype 027 (vault ticket 027), on a 100x100
# grid, retuned by ticket 081 (spacing and centring):
#   large  (> 32px): tile radius 18, font-size 56, letter-spacing -1, dot 1x
#   small  (<= 32px): tile radius 14, font-size 60, letter-spacing 0, dot 1.3x
#   maskable: no radius (full bleed), font-size 38, letter-spacing -1, dot 1x
# Letter-spacing is added after every glyph, the last included (the SVG rule); centring on
# the ink box cancels the trailing term, so only the spacing between glyphs shows. It leaves
# a clear gap between the j and the p (about 2.3 units large, 3.5 small, 1.2 maskable; the
# original -3/-5/-3 merged their stems).
# The ink box (top of the j's dot to the bottom of the descenders, period included) is
# centred on the tile both ways: the baseline and start x are computed from the outlines'
# real bounds, so there is no hand-set baseline. The full stop is the font's period glyph
# in yellow, outlined like the letters.
# Colours come from src/design-tokens/colors.json (ink tile, bg light off-white, yellow).
#
# Outlines: src/assets/fonts/bricolage-grotesque.woff2, instanced at wght 800 (the subset
# already pins opsz 96 and wdth 100, see scripts/subset-fonts.sh).
#
# Usage (versions pinned as in fallback-metrics.py; needs node_modules for sharp and prettier):
#   python3 -m venv /tmp/fm && /tmp/fm/bin/pip install fonttools==4.68.0 brotli==1.2.1 uharfbuzz==0.57.0
#   /tmp/fm/bin/python scripts/generate-icons.py
import io
import json
import subprocess
import tempfile
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"

colors = {c["name"]: c for c in json.loads((ROOT / "src/design-tokens/colors.json").read_text())["items"]}
INK = colors["ink"]["value"]
YELLOW = colors["yellow"]["value"]
PAPER = colors["bg"]["light"]

# name: (tile radius, font-size, letter-spacing, dot scale)
VARIANTS = {
    "large": (18, 56, -1, 1.0),
    "small": (14, 60, 0, 1.3),
    "maskable": (0, 38, -1, 1.0),
}

font = TTFont(ROOT / "src/assets/fonts/bricolage-grotesque.woff2")
font = instancer.instantiateVariableFont(font, {"wght": 800}, inplace=False)
font.flavor = None  # hb reads plain sfnt, not woff2
buf = io.BytesIO()
font.save(buf)
blob = buf.getvalue()
hbfont = hb.Font(hb.Face(blob))
upem = font["head"].unitsPerEm
cmap = font.getBestCmap()
glyphs = font.getGlyphSet()


def shape(text):
    b = hb.Buffer()
    b.add_str(text)
    b.guess_segment_properties()
    hb.shape(hbfont, b, {"liga": False})
    return [(font.getGlyphName(i.codepoint), p.x_advance) for i, p in zip(b.glyph_infos, b.glyph_positions)]


def num(v):
    return f"{v:.2f}".rstrip("0").rstrip(".") if "." in f"{v:.2f}" else f"{v:.2f}"


def outline(name, x, y, scale):
    pen = SVGPathPen(glyphs, ntos=num)
    glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, x, y)))
    return pen.getCommands()


def bounds(name, x, y, scale):
    pen = BoundsPen(glyphs)
    glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, x, y)))
    return pen.bounds  # (xmin, ymin, xmax, ymax) in grid units


def layout(variant):
    """Glyph outlines plus their real bounds. The ink box (top of the j's dot to the bottom of
    the descenders, period included) is centred on the tile both ways, so the baseline and
    the start x come from the outlines, not from hand-set numbers."""
    r, fs, ls, dot = VARIANTS[variant]
    s = fs / upem
    runs = [(shape("jp"), s, PAPER, "letter"), (shape("."), s * dot, YELLOW, "stop")]
    placed = []  # (glyph name, x, scale, fill, role), baseline 0 and start x 0 for now
    x = 0
    for run, sc, fill, role in runs:
        for name, adv in run:
            placed.append((name, x, sc, fill, role))
            x += adv * sc + ls
    boxes = [bounds(n, x, 0, sc) for n, x, sc, _, _ in placed]
    ink = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    dx = 50 - (ink[0] + ink[2]) / 2
    dy = 50 - (ink[1] + ink[3]) / 2
    paths = []  # (d, fill, role, bounds)
    for (n, x, sc, fill, role), b in zip(placed, boxes):
        paths.append((outline(n, x + dx, dy, sc), fill, role, (b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy)))
    ink = (ink[0] + dx, ink[1] + dy, ink[2] + dx, ink[3] + dy)
    return r, paths, ink


def svg(variant):
    r, paths, _ = layout(variant)
    body = "".join(f'<path d="{d}" fill="{f}"/>' for d, f, _, _ in paths)
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
        f'<rect width="100" height="100" rx="{r}" fill="{INK}"/>{body}</svg>\n'
    )


# Fail before writing anything if prettier is missing, so a run is never half-regenerated.
subprocess.run(["npx", "--no-install", "prettier", "--version"], check=True, cwd=ROOT, stdout=subprocess.DEVNULL)

PUBLIC.mkdir(exist_ok=True)
# The SVG favicon shows at 16 and 32 in tabs, so it carries the simplified drawing.
(PUBLIC / "icon.svg").write_text(svg("small"))
# Component data: the full-size drawing, so the header mark matches the large icon.
r, paths, _ = layout("large")
(ROOT / "src/components").mkdir(exist_ok=True)
(ROOT / "src/components/mark-paths.json").write_text(
    json.dumps(
        {
            "radius": r,
            "paths": [{"d": d, "role": role} for d, _, role, _ in paths],
        },
        indent=2,
    )
    + "\n"
)

# Keep the JSON in the repo's Prettier format so format:check passes after a regeneration.
subprocess.run(["npx", "--no-install", "prettier", "--write", str(ROOT / "src/components/mark-paths.json")], check=True, cwd=ROOT)

# Intermediate SVGs go to a temp dir outside the repo, removed even if the node step fails.
with tempfile.TemporaryDirectory() as work:
    for v in VARIANTS:
        (Path(work) / f"{v}.svg").write_text(svg(v))
    subprocess.run(["node", str(ROOT / "scripts/render-icons.mjs"), work, str(PUBLIC)], check=True)
