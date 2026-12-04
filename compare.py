#!/usr/bin/env python3
"""Build a side-by-side comparison: parchment map | cavern render, same size, same grid."""
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont

W, H = 948, 1252           # panel size = gridded render size
GAP = 24
HEADER = 64

RENDER = "files/cavern-3d-grid.jpg"   # already gridded
OUT = "files/map-vs-cavern.jpg"

# grid geometry measured from files/cavern-3d-grid.jpg (fractions of the panel)
GX0, GX1 = 33 / W, 921 / W
GY0, GY1 = 30 / H, 1226 / H
COLS, ROWS = 4, 6
RED = (210, 74, 40, 210)


def font(size):
    for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
              "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def find_map():
    if len(sys.argv) > 1:
        return sys.argv[1]
    known = {
        "cavern-3d-clean.jpg", "cavern-3d-grid.jpg", "cavern-3d-kraken.jpg",
        "cavern-3d-traced.jpg", "cavern-3d.jpg", "left-strip.jpg",
        "maze-3d-v2.jpg", "maze-3d-v3.jpg", "maze-3d.jpg",
        "maze-cavern-banner.jpg", "map-vs-cavern.jpg",
    }
    cands = [p for p in glob.glob("files/*")
             if os.path.splitext(p)[1].lower() in (".jpg", ".jpeg", ".png", ".webp")
             and os.path.basename(p) not in known
             and not os.path.basename(p).startswith(".")]
    if not cands:
        sys.exit("No map image found in files/")
    cands.sort(key=os.path.getmtime)
    return cands[-1]


def panel_map(path):
    """Fit the whole map sheet inside the panel frame, centred on dark background."""
    im = Image.open(path).convert("RGB")
    scale = min(W / im.width, H / im.height)
    im = im.resize((max(1, int(im.width * scale)), max(1, int(im.height * scale))), Image.LANCZOS)
    canvas = Image.new("RGB", (W, H), (18, 16, 15))
    canvas.paste(im, ((W - im.width) // 2, (H - im.height) // 2))
    return canvas


def draw_grid(im):
    ov = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    x0, x1 = GX0 * W, GX1 * W
    y0, y1 = GY0 * H, GY1 * H
    cw, ch = (x1 - x0) / COLS, (y1 - y0) / ROWS
    word = "ABCD"
    for i in range(COLS + 1):
        x = x0 + i * cw
        d.line([(x, y0), (x, y1)], fill=RED, width=3)
    for j in range(ROWS + 1):
        y = y0 + j * ch
        d.line([(x0, y), (x1, y)], fill=RED, width=3)
    d.rectangle([x0, y0, x1, y1], outline=RED, width=4)
    for i in range(COLS):
        cx = x0 + (i + 0.5) * cw
        d.text((cx, y0 - 20), word[i], font=font(24), fill=(255, 240, 230), anchor="mm")
    for j in range(ROWS):
        cy = y0 + (j + 0.5) * ch
        d.text((x0 - 20, cy), str(j + 1), font=font(26), fill=(255, 240, 230), anchor="mm")
    for i in range(COLS):
        for j in range(ROWS):
            d.text((x0 + i * cw + 12, y0 + j * ch + 10), f"{word[i]}{j+1}",
                   font=font(20), fill=(255, 245, 235, 225))
    return Image.alpha_composite(im.convert("RGBA"), ov)


def main():
    mp = find_map()
    print("map:", mp)
    left = draw_grid(panel_map(mp))
    right = Image.open(RENDER).convert("RGBA")
    if right.size != (W, H):
        right = right.resize((W, H), Image.LANCZOS)
    out = Image.new("RGBA", (W * 2 + GAP, H + HEADER), (18, 16, 15, 255))
    out.paste(left, (0, HEADER))
    out.paste(right, (W + GAP, HEADER))
    d = ImageDraw.Draw(out)
    d.text((W / 2, HEADER / 2), "PARCHMENT MAP", font=font(28),
           fill=(232, 214, 190), anchor="mm")
    d.text((W + GAP + W / 2, HEADER / 2), "CAVERN RENDER", font=font(28),
           fill=(232, 214, 190), anchor="mm")
    d.line([(W + GAP / 2, HEADER), (W + GAP / 2, H + HEADER)], fill=(90, 70, 60), width=3)
    out.convert("RGB").save(OUT, quality=92)
    print("wrote", OUT, out.size)


if __name__ == "__main__":
    main()
