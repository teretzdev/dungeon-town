#!/usr/bin/env python3
"""Seat the three cavern variants into the three platforms of the knot stage,
then optionally route the three interlaced paths between them."""
import math
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageStat, ImageEnhance

S = 2.0                    # plate upscale: 1024 -> 2048
N = int(1024 * S)
BOARD = "knot-base-4.jpg"
OUT_PLAIN = "files/knot-level-layout.jpg"
OUT_TRIQUETRA = "files/knot-level-triquetra.jpg"

# (cx, cy, ry) measured on the 1024 plate
PLATFORMS = [(512, 188, 96), (292, 762, 118), (740, 755, 116)]
VARIANTS = ["files/variant-flooded.jpg",
            "files/variant-overgrown.jpg",
            "files/variant-firelit.jpg"]
CENTRE = (520, 475)

WARM = (255, 196, 128)
TARGET_L = 86.0            # plans are lit so they read against the dark stone


def disc(d, feather):
    m = Image.new("L", (d, d), 0)
    ImageDraw.Draw(m).ellipse([0, 0, d - 1, d - 1], fill=255)
    return m.filter(ImageFilter.GaussianBlur(feather)) if feather else m


def mean_rgb(im, mask):
    bg = Image.new("RGB", im.size, (0, 0, 0))
    return ImageStat.Stat(Image.composite(im, bg, mask)).mean


def luma(im, mask):
    m = mean_rgb(im, mask)
    return 0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]


def seat(board, variant_path, cx, cy, r, target=TARGET_L):
    """Paste one variant as a lit, sunken circular plan inside a platform."""
    r = int(r)
    d = r * 2
    src = Image.open(variant_path).convert("RGB")
    h = int(d * 1.13)
    w = int(h * src.width / src.height)
    src = src.resize((w, h), Image.LANCZOS)
    crop = src.crop(((w - d) // 2, (h - d) // 2, (w - d) // 2 + d, (h - d) // 2 + d))

    mask = disc(d, int(d * 0.06))
    box = (int(cx - r), int(cy - r), int(cx - r) + d, int(cy - r) + d)

    # lift the plan until it clearly reads, keeping a trace of the stone's colour
    g = max(1.0, min(3.2, target / max(luma(crop, mask), 1.0)))
    plate = board.crop(box)
    pm = mean_rgb(plate, mask.filter(ImageFilter.GaussianBlur(6)))
    crop = Image.merge("RGB", [ch.point(lambda v, k=g: min(255, int(v * k)))
                               for ch in crop.split()])
    crop = Image.blend(crop, Image.new("RGB", crop.size, tuple(int(v * g) for v in pm)), 0.12)
    crop = ImageEnhance.Color(crop).enhance(1.08)
    crop = ImageEnhance.Contrast(crop).enhance(1.06)

    # sink it: rim falls away into the stone it sits in
    grad = Image.new("L", (d, d), 0)
    gd = ImageDraw.Draw(grad)
    for i in range(d // 2, 0, -1):
        t = i / (d / 2)
        k = int(255 * max(0.0, min(1.0, 1.0 - 0.42 * (t ** 8) - 0.10 * (t ** 2))))
        gd.ellipse([d / 2 - i, d / 2 - i, d / 2 + i, d / 2 + i], fill=k)
    grad = grad.filter(ImageFilter.GaussianBlur(3))
    crop = Image.composite(crop, Image.new("RGB", (d, d), (8, 10, 13)), grad)
    mask = ImageChops.multiply(mask, grad)

    board.paste(crop, box[:2], mask)
    return board


def qbez(p0, p1, c, n=600):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t ** 2 * p1[0],
             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t ** 2 * p1[1])
            for t in (i / (n - 1) for i in range(n))]


def route(board):
    """One path per pairing, so each variant has exactly two path mouths.
    Each path bows in toward the middle; where they cross, one dives under."""
    pts = []
    ctr = (CENTRE[0] * S, CENTRE[1] * S)
    for i, j in ((0, 1), (1, 2), (2, 0)):
        ax, ay, ar = PLATFORMS[i]
        bx, by, br = PLATFORMS[j]
        a, b = (ax * S, ay * S), (bx * S, by * S)
        ang = math.atan2(b[1] - a[1], b[0] - a[0])
        a2 = (a[0] + math.cos(ang) * ar * S, a[1] + math.sin(ang) * ar * S)
        b2 = (b[0] - math.cos(ang) * br * S, b[1] - math.sin(ang) * br * S)
        mx, my = (a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2
        dx, dy = ctr[0] - mx, ctr[1] - my
        L = math.hypot(dx, dy) or 1
        # perpendicular offset = 0.56 * span -> a sagitta of 0.28 * span
        off = 0.56 * math.hypot(b2[0] - a2[0], b2[1] - a2[1])
        pts.append(qbez(a2, b2, (mx + dx / L * off, my + dy / L * off)))

    under = [[] for _ in pts]
    for i in range(3):
        for j in range(i + 1, 3):
            best, bd = None, 1e9
            for u in range(0, len(pts[i]), 3):
                px, py = pts[i][u]
                for v in range(0, len(pts[j]), 3):
                    qx, qy = pts[j][v]
                    dd = (px - qx) ** 2 + (py - qy) ** 2
                    if dd < bd:
                        bd, best = dd, (u, v)
            if best and bd < 70 ** 2:
                u, v = best
                low, hip = (i, j) if (i + j) % 2 == 0 else (j, i)
                idx = u if low == i else v
                under[low].append((max(0, idx - 30), idx + 30))

    def spans(i):
        out, start = [], 0
        for s, e in sorted(under[i]):
            if s > start:
                out.append((start, s))
            start = max(start, e)
        out.append((start, len(pts[i]) - 1))
        return out

    layer = Image.new("RGBA", board.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for width, alpha in ((34, 34), (17, 80), (7, 220)):
        for i in range(3):
            for s, e in spans(i):
                if e - s > 2:
                    d.line(pts[i][s:e], fill=WARM + (alpha,), width=width, joint="curve")
    layer = layer.filter(ImageFilter.GaussianBlur(1.0))
    return Image.alpha_composite(board.convert("RGBA"), layer)


def grade(board):
    w, h = board.size
    board = Image.blend(board.convert("RGB"),
                        Image.new("RGB", (w, h), (44, 30, 18)), 0.06)
    m = Image.new("L", (w, h), 255)
    d = ImageDraw.Draw(m)
    R = int(math.hypot(w / 2, h / 2))
    for k in range(220, 0, -1):
        t = k / 220
        d.ellipse([w / 2 - R * t, h / 2 - R * t, w / 2 + R * t, h / 2 + R * t],
                  fill=int(255 * (1 - 0.5 * t ** 2.0)))
    m = m.filter(ImageFilter.GaussianBlur(40))
    board = ImageChops.multiply(board, Image.merge("RGB", (m, m, m)))
    return ImageEnhance.Contrast(board).enhance(1.06)


def build(board_file, platforms, out):
    board = Image.open(board_file).convert("RGB").resize((N, N), Image.LANCZOS)
    for (cx, cy, rr), v in zip(platforms, VARIANTS):
        board = seat(board, v, cx * S, cy * S, rr * S)
    grade(board).save(out, quality=93)
    print("wrote", out)


# stage A: three platforms round a central void, two bridges leaving each
# stage B: a woven triquetra band with a dry courtyard inside each lobe
STAGE_A = ("knot-base-4.jpg", [(512, 188, 96), (292, 762, 118), (740, 755, 116)], OUT_PLAIN)
STAGE_B = ("knot-base-6.jpg", [(515, 300, 95), (258, 487, 95), (770, 487, 95)], OUT_TRIQUETRA)


def main():
    build(*STAGE_A)
    build(*STAGE_B)


if __name__ == "__main__":
    main()
