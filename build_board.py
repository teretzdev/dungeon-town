#!/usr/bin/env python3
"""Seat the three DIFFERENT dungeon layouts into the three circular arenas of
the connection stage, so each dungeon has two real doorway exits onto the
causeway loop."""
import math

from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance, ImageStat

S = 2.0
N = int(1024 * S)
BOARD = "stage-connect2.jpg"
OUT = "files/knot-v3-layout.jpg"

# (cx, cy, rx, ry) measured on the 1024 plate, inner arena floor
ARENAS = [(510, 216, 126, 104),      # top      -> crossroads
          (252, 711, 150, 138),      # lower left -> spiral
          (762, 712, 148, 136)]      # lower right -> twin loops

VARIANTS = ["files/dungeon-crossroads.jpg",
            "files/dungeon-spiral.jpg",
            "files/dungeon-twinloops.jpg"]

TARGET_L = 92.0


def mean_rgb(im, mask):
    bg = Image.new("RGB", im.size, (0, 0, 0))
    return ImageStat.Stat(Image.composite(im, bg, mask)).mean


def luma(im, mask):
    m = mean_rgb(im, mask)
    return 0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]


def seat_ellipse(board, path, cx, cy, rx, ry, target=TARGET_L):
    cx, cy, rx, ry = cx * S, cy * S, rx * S, ry * S
    w = int(rx * 2)
    h = int(ry * 2)
    src = Image.open(path).convert("RGB")
    # cover the ellipse, then crop it out of the perspective render
    sh = int(h * 1.12)
    sw = int(sh * src.width / src.height)
    if sw < w:
        sw = int(w * 1.05)
        sh = int(sw * src.height / src.width)
    src = src.resize((sw, sh), Image.LANCZOS)
    crop = src.crop(((sw - w) // 2, int((sh - h) * 0.52),
                     (sw - w) // 2 + w, int((sh - h) * 0.52) + h))

    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, w - 1, h - 1], fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(int(min(w, h) * 0.05)))

    box = (int(cx - rx), int(cy - ry))
    plate = board.crop((box[0], box[1], box[0] + w, box[1] + h))
    pm = mean_rgb(plate, mask.filter(ImageFilter.GaussianBlur(6)))

    g = max(1.0, min(3.2, target / max(luma(crop, mask), 1.0)))
    crop = Image.merge("RGB", [ch.point(lambda v, k=g: min(255, int(v * k)))
                               for ch in crop.split()])
    crop = Image.blend(crop, Image.new("RGB", crop.size, tuple(int(v * g) for v in pm)), 0.12)
    crop = ImageEnhance.Color(crop).enhance(1.08)
    crop = ImageEnhance.Contrast(crop).enhance(1.06)

    # sink it into the arena floor: rim fades to the stone it sits in
    grad = Image.new("L", (w, h), 0)
    gd = ImageDraw.Draw(grad)
    steps = min(w, h) // 2
    for i in range(steps, 0, -1):
        t = i / steps
        k = int(255 * max(0.0, min(1.0, 1.0 - 0.45 * (t ** 8) - 0.10 * (t ** 2))))
        gd.ellipse([w / 2 - w / 2 * t, h / 2 - h / 2 * t,
                    w / 2 + w / 2 * t, h / 2 + h / 2 * t], fill=k)
    grad = grad.filter(ImageFilter.GaussianBlur(3))
    crop = Image.composite(crop, Image.new("RGB", (w, h), (8, 10, 13)), grad)
    mask = ImageChops.multiply(mask, grad)

    board.paste(crop, box, mask)
    return board


def grade(board):
    w, h = board.size
    board = Image.blend(board.convert("RGB"), Image.new("RGB", (w, h), (44, 30, 18)), 0.05)
    m = Image.new("L", (w, h), 255)
    d = ImageDraw.Draw(m)
    R = int(math.hypot(w / 2, h / 2))
    for k in range(240, 0, -1):
        t = k / 240
        d.ellipse([w / 2 - R * t, h / 2 - R * t, w / 2 + R * t, h / 2 + R * t],
                  fill=int(255 * (1 - 0.42 * t ** 2.2)))
    m = m.filter(ImageFilter.GaussianBlur(44))
    board = ImageChops.multiply(board, Image.merge("RGB", (m, m, m)))
    return ImageEnhance.Contrast(board).enhance(1.05)


def main():
    board = Image.open(BOARD).convert("RGB").resize((N, N), Image.LANCZOS)
    for (cx, cy, rx, ry), v in zip(ARENAS, VARIANTS):
        board = seat_ellipse(board, v, cx, cy, rx, ry)
    grade(board).save(OUT, quality=93)
    print("wrote", OUT)


if __name__ == "__main__":
    main()
