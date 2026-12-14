#!/usr/bin/env python3
"""Seat the three DIFFERENT dungeon layouts into the knot stages and cut a
stone doorway into the stone at every bridge mouth (two per dungeon)."""
import math
from collections import deque

from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance

from knot_layout import seat, grade, S, N, disc

VARIANTS = ["files/dungeon-crossroads.jpg",
            "files/dungeon-spiral.jpg",
            "files/dungeon-twinloops.jpg"]

STAGE_A = ("knot-base-4.jpg",
           [(512, 188, 96), (292, 762, 118), (740, 755, 116)],
           "files/knot-v2-layout.jpg")
STAGE_B = ("knot-base-6.jpg",
           [(515, 300, 95), (258, 487, 95), (770, 487, 95)],
           "files/knot-v2-triquetra.jpg")


def key_arch(path):
    """Cut the doorway out of its black backdrop by flood-filling from the rim."""
    im = Image.open(path).convert("RGB")
    w, h = im.size
    px = im.load()
    bg = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            q.append((x, y))
    while q:
        x, y = q.popleft()
        i = y * w + x
        if bg[i]:
            continue
        r, g, b = px[x, y]
        if max(r, g, b) > 16:
            continue
        bg[i] = 1
        if x > 0:
            q.append((x - 1, y))
        if x < w - 1:
            q.append((x + 1, y))
        if y > 0:
            q.append((x, y - 1))
        if y < h - 1:
            q.append((x, y + 1))

    a = Image.frombytes("L", (w, h), bytes(0 if v else 255 for v in bg))
    a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    rgb = im.copy()
    return rgb, a


ARCH_RGB, ARCH_A = key_arch("arch-door.jpg")
# trim the arch to its solid content so scaling is predictable
_bbox = ARCH_A.point(lambda v: 255 if v > 40 else 0).getbbox()
ARCH_RGB = ARCH_RGB.crop(_bbox)
ARCH_A = ARCH_A.crop(_bbox)


def mouths(platforms, centre):
    """Door positions: where each bridge leaves its platform toward the others."""
    ctr = (centre[0] * S, centre[1] * S)
    out = []
    for i, j in ((0, 1), (1, 2), (2, 0)):
        ax, ay, ar = platforms[i]
        bx, by, br = platforms[j]
        a, b = (ax * S, ay * S), (bx * S, by * S)
        ang = math.atan2(b[1] - a[1], b[0] - a[0])
        out.append(((a[0] + math.cos(ang) * ar * S, a[1] + math.sin(ang) * ar * S), i))
        out.append(((b[0] - math.cos(ang) * br * S, b[1] - math.sin(ang) * br * S), j))
    return out


def place_arch(board, cx, cy, height, warm=0.5):
    """Stand a portal upright in the stone, with torch spill and a contact shadow."""
    h = int(height)
    w = int(h * ARCH_RGB.width / ARCH_RGB.height)
    arch = ARCH_RGB.resize((w, h), Image.LANCZOS)
    mask = ARCH_A.resize((w, h), Image.LANCZOS)

    x = int(cx - w / 2)
    y = int(cy - h * 0.94)

    # warm light pooling out of the opening
    glow = Image.new("RGBA", board.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gr = int(w * 0.85)
    for k in range(gr, 0, -1):
        t = k / gr
        gd.ellipse([cx - k, cy - k * 0.62, cx + k, cy + k * 0.62],
                   fill=(255, 168, 82, int(46 * warm * (1 - t) ** 1.6)))
    board = Image.alpha_composite(board.convert("RGBA"),
                                  glow.filter(ImageFilter.GaussianBlur(gr * 0.3)))

    # the stone sits in shadow at its feet
    shadow = Image.new("RGBA", board.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).ellipse([x - w * 0.15, y + h * 0.80,
                                    x + w * 1.15, y + h * 1.06],
                                   fill=(0, 0, 0, 150))
    shadow = shadow.filter(ImageFilter.GaussianBlur(max(2, w * 0.06)))
    board = Image.alpha_composite(board, shadow)

    layer = Image.new("RGBA", board.size, (0, 0, 0, 0))
    layer.paste(arch.convert("RGBA"), (x, y))
    layer.putalpha(Image.new("L", board.size, 0))
    full = Image.new("L", board.size, 0)
    full.paste(mask, (x, y))
    layer.putalpha(full)
    return Image.alpha_composite(board, layer)


def build(board_file, platforms, centre, out, door_h):
    board = Image.open(board_file).convert("RGB").resize((N, N), Image.LANCZOS)
    for (cx, cy, rr), v in zip(platforms, VARIANTS):
        board = seat(board, v, cx * S, cy * S, rr * S, target=88.0)

    for (mx, my), _ in mouths(platforms, centre):
        board = place_arch(board, mx, my, door_h)

    grade(board.convert("RGB")).save(out, quality=93)
    print("wrote", out)


def main():
    build(STAGE_A[0], STAGE_A[1], (520, 475), STAGE_A[2], 210)
    build(STAGE_B[0], STAGE_B[1], (512, 480), STAGE_B[2], 190)


if __name__ == "__main__":
    main()
