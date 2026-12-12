"""The quarry court: a long walled precinct cut into a hillside.

A sunken ring arena sits at the centre. Rooms and a spiral stair fill the west
wing, a long hall runs along the south, a gallery with cells wraps the north of
the ring, and a terraced quarry with two cave mouths rises on the east side.
Built on the platform kit in arena_lib.py, the same kit as the ring court.

    blender -b -P quarry_scene.py
"""
import bpy
import bmesh
import math
import os
import random
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import arena_lib as L  # noqa: E402
from arena_lib import (arc_solid, barrel, bench, blob, box, bush, column, crate,
                       curved_stairs, disc, gates_on_line, leaf_patch, lintel, M,
                       patch, pave, planter, puddle, rack, rock, seat_bowl, stairs,
                       table, tree, urn, wall, wall_run, TAU)

D = math.radians
random.seed(11)

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "files")
os.makedirs(OUT, exist_ok=True)

# ------------------------------------------------------------------ dimensions
X0, X1 = -30.0, 30.0            # site west and east
Y0, Y1 = -15.0, 15.0            # site south and north
T = 1.0                          # perimeter wall thickness
H = 4.4                          # perimeter wall height

CX, CY = 1.5, 0.0               # ring centre
R_IN, R_OUT, R_PAR = 5.6, 9.8, 10.9
Z_ARENA = -2.88
RISE = -Z_ARENA / 8.0
SEAT_A = (D(110), D(250))       # west, north-west and south-west
SEAT_B = (D(290), D(430))       # east, south-east and north-east
GAP_N = (D(70), D(110))         # door to the north gallery
GAP_S = (D(250), D(290))        # passage to the south hall

QX0 = 16.6                       # quarry foot
Q_STEP = 3.4                     # terrace depth
Q_RISE = 1.35

bpy.ops.wm.read_factory_settings(use_empty=True)
L.build_materials()
M['rock'] = L.textured("quarry rock", (0.062, 0.056, 0.048, 1), (0.168, 0.150, 0.124, 1),
                       scale=1.7, rough=0.94, bump=1.0, bump_scale=12.0, bump_dist=0.09,
                       stretch=(1.0, 1.6, 0.55))
M['gravel'] = L.textured("quarry gravel", (0.150, 0.134, 0.112, 1), (0.268, 0.244, 0.202, 1),
                         scale=6.0, rough=0.98, bump=0.7, bump_scale=90.0, bump_dist=0.03)
M['seat'] = L.stone("worn seat stone", (0.238, 0.212, 0.170, 1), (0.150, 0.134, 0.108, 1),
                    courses=False, moss=0.0, rough=0.7, bump_amt=0.7, z_moss=False)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'


def at(a, r, cx=CX, cy=CY):
    return cx + math.cos(a) * r, cy + math.sin(a) * r


def polar(x, y):
    return math.atan2(y - CY, x - CX) % TAU, math.hypot(x - CX, y - CY)


# ------------------------------------------------------------------ ground
# wide packed earth round the walls, in four slabs so the pit stays open
for cx, cy, sx, sy in ((0, 63, 260, 94), (0, -63, 260, 94),
                       (-81, 0, 100, 32), (81, 0, 100, 32)):
    box(cx, cy, -0.9, sx, sy, 0.9, M['path'], bevel=0.0, name="outer ground")
# a bed under the flags, cut away round the pit
L.ground_ring("site bed", 11.4, 46.0, -0.06, M['gravel'], seg=96, rings=7)


def site_ok(x, y):
    """Floor flags everywhere except the pit, the quarry and the gate passages."""
    if polar(x, y)[1] < R_PAR + 0.12:
        return False
    if x > QX0 - 0.3:
        return False
    if x < -26.0 and abs(y + 0.5) < 2.2:      # west gate passage
        return False
    return True


pave("site paving", X0 + 0.6, Y0 + 0.6, X1 - 0.6, Y1 - 0.6, 1.42, z=0.0, mat=M['court'],
     seed=5, shape=site_ok, thick=0.10, jitter=0.012)
pave("arena paving", CX - R_IN - 0.1, CY - R_IN - 0.1, CX + R_IN + 0.1, CY + R_IN + 0.1,
     0.72, z=Z_ARENA, mat=M['floor'], seed=9, thick=0.12, jitter=0.011, gap=0.04,
     shape=lambda x, y: polar(x, y)[1] <= R_IN + 0.05)
disc(CX, CY, Z_ARENA - 0.02, R_IN + 0.06, thick=0.2, mat=M['floor'], seg=80,
     name="arena base")

# the passages out of the pit, flagged, plus their own steps
for a0, a1, y0_, y1_ in ((GAP_N[0], GAP_N[1], CY + R_IN - 0.4, CY + R_PAR + 0.5),
                         (GAP_S[0], GAP_S[1], CY - R_PAR - 0.5, CY - R_IN + 0.4)):
    box(CX, (y0_ + y1_) / 2, Z_ARENA, 3.3, abs(y1_ - y0_), 0.12, M['floor'],
        bevel=0.0, name="passage floor")


# ------------------------------------------------------------------ the ring
for a0, a1 in (SEAT_A, SEAT_B):
    span = math.degrees(a1 - a0)
    seat_bowl("seating", R_IN, R_OUT, Z_ARENA, RISE, 8, a0, a1, M['seat'],
              nseg=int(span * 1.5), nwedge=max(6, int(span / 6.0)), cx=CX, cy=CY)

# parapet, coping and the outer face of the drum
for a0, a1 in (SEAT_A, SEAT_B):
    seg = int(math.degrees(a1 - a0) * 1.6)
    arc_solid("drum face", R_OUT - 0.05, R_PAR, a0, a1, Z_ARENA - 0.3, 1.15,
              M['ring'], nseg=seg, cx=CX, cy=CY, bevel=0.02)
    arc_solid("parapet coping", R_OUT - 0.12, R_PAR + 0.08, a0, a1, 1.15, 1.31,
              M['coping'], nseg=seg, cx=CX, cy=CY, bevel=0.02)

# buttresses and the ring of columns on the arena floor
for a0, a1 in (SEAT_A, SEAT_B):
    a = a0 + D(8.0)
    while a < a1 - D(4.0):
        x, y = at(a, R_PAR + 0.36)
        box(x, y, -0.4, 0.9, 0.6, 1.75, M['ring'], rot=a, bevel=0.03, name="buttress")
        a += D(16)
for i in range(8):
    a = D(22.5) + i * TAU / 8
    x, y = at(a, 4.6)
    column(x, y, Z_ARENA, 2.9, r=0.3, mat=M['carved'])
    box(x, y, Z_ARENA, 0.82, 0.82, 0.16, M['coping'], rot=a, bevel=0.02, name="column base")

# floor inlay: two rings and eight spokes, as on the drawing
for r0, r1 in ((1.55, 1.78), (3.3, 3.52)):
    arc_solid("floor inlay", r0, r1, 0, TAU, Z_ARENA + 0.004, Z_ARENA + 0.016,
              M['carved'], nseg=90, cx=CX, cy=CY, bevel=0.0)
for i in range(8):
    a = i * TAU / 8
    box(*at(a, 3.2), Z_ARENA + 0.004, 2.0, 0.1, 0.008, M['carved'], rot=a,
        bevel=0.0, name="floor mark")

# the two flights out of the pit, straight and wide
stairs("south steps", CX, CY - 9.3, D(90), 4.0, 3.1, 0.0, Z_ARENA, 10, M['seat'], bevel=0.02)
stairs("north steps", CX, CY + 6.2, D(90), 4.0, 3.1, Z_ARENA, 0.0, 10, M['seat'], bevel=0.02)

# side walls holding the passage, so the steps read as a gate in the drum
for sx in (-1, 1):
    x = CX + sx * 2.05
    wall(x, CY - 9.6, x, CY - 6.0, h=1.6, t=0.5, z0=Z_ARENA, mat=M['ring'], cap=False)
    wall(x, CY + 6.0, x, CY + 9.6, h=1.6, t=0.5, z0=Z_ARENA, mat=M['ring'], cap=False)
    box(CX + sx * 2.05, CY - 8.0, 0.86, 0.5, 0.9, 0.12, M['coping'], bevel=0.015,
        name="passage post")
    box(CX + sx * 2.05, CY - 6.8, 0.62, 0.5, 0.9, 0.12, M['coping'], bevel=0.015,
        name="passage post")
    box(CX + sx * 2.05, CY + 8.0, 0.86, 0.5, 0.9, 0.12, M['coping'], bevel=0.015,
        name="passage post")
    box(CX + sx * 2.05, CY + 6.8, 0.62, 0.5, 0.9, 0.12, M['coping'], bevel=0.015,
        name="passage post")

# ------------------------------------------------------------------ west wing
# inner wall with doors, and four cross walls
WXO, WXI = X0 + T / 2, -11.2
wall_run([(WXI, Y0 + T), (WXI, -6.6)], h=2.95, t=0.42, cap=False)
gates_on_line(WXI, -6.6, WXI, 4.6, [(2.0, 3.5), (6.4, 7.9), (10.2, 11.7)],
              h=2.95, t=0.42, cap=False)
wall_run([(WXI, 4.6), (WXI, Y1 - T)], h=2.95, t=0.42, cap=False)

for yy in (9.6, 4.6, -1.4, -6.6):
    wall(WXI, yy, WXO + 0.4, yy, h=2.9, t=0.40, cap=False)
    box((WXI + WXO) / 2, yy, 2.78, WXI - WXO, 0.62, 0.1, M['coping'], bevel=0.014,
        name="wing cap")
wall((WXI + WXO) / 2, 4.6, (WXI + WXO) / 2, 9.6, h=2.85, t=0.38, cap=False)
wall((WXI + WXO) / 2, -6.6, (WXI + WXO) / 2, -1.4, h=2.85, t=0.38, cap=False)
for x, y in ((-24.6, 7.1), (-19.4, 1.6), (-24.6, -9.9)):
    box(x, y, 0.0, 1.5, 0.66, 0.1, M['coping'], bevel=0.012, name="threshold")

# two round towers at the north-west, one with the spiral stair
for tx, ty, tr, th in ((-26.0, 11.4, 2.5, 3.4), (-21.4, 12.1, 1.9, 2.8)):
    arc_solid("tower wall", tr - 0.34, tr, 0, TAU, 0.0, th, M['wall'],
              nseg=48, cx=tx, cy=ty, bevel=0.02)
    arc_solid("tower coping", tr - 0.44, tr + 0.10, 0, TAU, th, th + 0.16, M['coping'],
              nseg=48, cx=tx, cy=ty, bevel=0.02)
    disc(tx, ty, 0.02, tr - 0.34, thick=0.1, mat=M['court'], seg=48, name="tower floor")
    box(tx, ty - tr + 0.6, 0.0, 1.5, 0.9, 2.6, M['carved'], bevel=0.02, name="tower door")
spiral = curved_stairs("spiral stair", 0.35, 1.55, D(20), D(380), 0.0, 3.2, 15,
                       M['seat'], nseg=22)
spiral.location = (-21.4, 12.1, 0.0)
column(-21.4, 12.1, 0.0, 3.3, r=0.22, mat=M['carved'])
disc(-26.0, 11.4, 0.03, 1.15, thick=0.06, mat=M['ring'], seg=36, name="well rim")
disc(-26.0, 11.4, 0.09, 0.95, thick=0.03, mat=M['water'], seg=36, name="well water")

# fittings in the rooms
rack(-28.4, 7.2, 0, length=3.4, depth=0.6, h=1.6, rot=D(90))
rack(-28.4, 1.6, 0, length=3.4, depth=0.6, h=1.6, rot=D(90))
table(-20.0, 7.0, 0.0, w=3.2, d=1.1, h=0.78, rot=D(90))
table(-14.6, 2.0, 0.0, w=3.0, d=1.05, h=0.78)
bench(-20.4, -4.2, 0.0, length=3.4, rot=D(90))
bench(-16.0, -9.6, 0.0, length=3.0, rot=0.0)
for x, y, s, r in ((-28.0, -4.0, 0.66, 0.2), (-27.2, -4.6, 0.5, -0.3), (-28.6, -12.2, 0.72, 0.1),
                   (-19.0, -12.6, 0.58, 0.4), (-13.6, -8.4, 0.62, -0.2)):
    crate(x, y, 0.0, s=s, rot=r)
for x, y in ((-27.6, 0.6), (-15.2, -1.0), (-13.4, 6.4), (-26.2, -13.4)):
    barrel(x, y, 0.0, r=0.35, h=0.94)
for x, y in ((-25.4, 3.4), (-18.4, -6.6), (-13.2, 11.2)):
    urn(x, y, 0.0, h=0.95, r=0.35)
leaf_patch(WXI - 0.24, 8.0, 1.6, 4.0, 2.0, n=90, seed=21, facing='x', dir=-1)
leaf_patch(X0 + T / 2 + 0.02, -9.0, 1.7, 4.0, 2.2, n=80, seed=22, facing='x', dir=1)

# small rooms carved out of the long bands, each with its own doorway
def partition(x, y0, y1, door):
    wall(x, y0, x, door - 0.7, h=2.85, t=0.38, cap=False)
    wall(x, door + 0.7, x, y1, h=2.85, t=0.38, cap=False)
    box(x, door, 0.0, 0.62, 1.5, 0.1, M['coping'], bevel=0.012, name="threshold")


partition(-20.8, 9.6, 14.0, 11.6)
partition(-15.4, 4.6, 9.6, 7.0)
partition(-20.8, -1.4, 4.6, 1.2)
partition(-15.4, -6.6, -1.4, -3.8)
partition(-20.8, -11.6, -6.6, -9.2)
for x, y in ((-22.6, 12.4), (-18.0, 12.2), (-17.0, 7.8), (-22.8, 2.2),
             (-13.0, -3.2), (-24.0, -8.4), (-17.6, -8.8)):
    crate(x, y, 0.0, s=0.52, rot=random.uniform(-0.4, 0.4))
for x, y in ((-23.4, 12.6), (-13.6, 5.4), (-22.0, -3.0), (-14.0, -10.4)):
    barrel(x, y, 0.0, r=0.3, h=0.82)
for x, y in ((-17.2, 12.6), (-14.6, 1.4), (-26.4, -4.4), (-12.6, 7.8)):
    urn(x, y, 0.0, h=0.8, r=0.28)
bench(-19.6, 12.8, 0.0, length=2.6, rot=0.0)
bench(-22.4, 5.8, 0.0, length=2.4, rot=D(90))
table(-23.8, -3.2, 0.0, w=2.8, d=1.0, rot=0.0)

# ------------------------------------------------------------------ north gallery
# an arc corridor round the north of the drum, with three cells behind it
arc_solid("gallery floor", R_PAR + 0.1, 13.6, D(48), D(132), -0.06, 0.06, M['court'],
          nseg=88, cx=CX, cy=CY, bevel=0.0)
for a0, a1 in ((D(48), D(64)), (D(68), D(84)), (D(88), D(104)), (D(108), D(116)),
               (D(120), D(132))):
    arc_solid("gallery wall", 13.6, 14.25, a0, a1, 0.0, 3.1, M['wall'],
              nseg=int(math.degrees(a1 - a0) * 2), cx=CX, cy=CY, bevel=0.02)
    arc_solid("gallery cap", 13.52, 14.33, a0, a1, 3.1, 3.24, M['coping'],
              nseg=int(math.degrees(a1 - a0) * 2), cx=CX, cy=CY, bevel=0.015)
for a in (D(64), D(86), D(106), D(118)):
    x0, y0 = at(a, 13.6)
    x1, y1 = at(a, Y1 - T)
    wall(x0, y0, x1, y1, h=3.0, t=0.44, cap=False)
    box((x0 + x1) / 2, (y0 + y1) / 2, 0.0, 1.4, 0.7, 0.1, M['coping'], rot=a,
        bevel=0.012, name="threshold")
for i, a in enumerate((D(54), D(76), D(96), D(114), D(126))):
    x, y = at(a, 12.4)
    box(x, y, 0.0, 0.9, 0.9, 0.5, M['carved'], rot=a, bevel=0.02, name="plinth")
    urn(x, y, 0.5, h=0.8, r=0.3) if i % 2 == 0 else column(x, y, 0.5, 1.9, r=0.24)
for i in range(3):
    a = D(58) + i * D(26)
    x, y = at(a, 13.0)
    bench(x, y, 0.0, length=2.0, rot=a + D(90))
puddle(*at(D(100), 11.6), 0.014, 0.7, seed=4)
patch(*at(D(112), 12.8), 0.012, 1.1, seed=6, mat=M['sand'])

# ------------------------------------------------------------------ south hall
SH_N = -11.6
wall(-12.4, SH_N, -3.4, SH_N, h=2.9, t=0.44, cap=False)
wall(6.4, SH_N, 13.0, SH_N, h=2.9, t=0.44, cap=False)
wall(-3.4, SH_N, 3.2, SH_N, h=2.9, t=0.44, cap=False)
wall(3.2, SH_N, 6.4, SH_N, h=2.9, t=0.44, cap=False)
for x0, x1 in ((-12.4, -3.4), (6.4, 13.0)):
    box((x0 + x1) / 2, SH_N, 2.78, x1 - x0 + 0.1, 0.66, 0.1, M['coping'],
        bevel=0.015, name="hall cap")
gates_on_line(-3.4, SH_N, 3.2, SH_N, [(2.3, 3.7)], h=2.9, t=0.44)
for x in (-8.4, 9.6):
    wall(x, SH_N, x, Y0 + T, h=2.85, t=0.4, cap=False)
for x in (-8.4, 9.6):
    box(x, (SH_N + Y0) / 2, 0.0, 1.4, 2.2, 0.1, M['coping'], bevel=0.012, name="threshold")
for x in (-10.8, -6.0, 8.0, 11.4):
    column(x, -9.0, 0.0, 2.6, r=0.28, mat=M['carved'])
    box(x, -9.0, 0.0, 0.76, 0.76, 0.14, M['coping'], bevel=0.02, name="column base")
table(-5.6, -13.4, 0.0, w=4.0, d=1.2, rot=0.0)
bench(-5.6, -12.2, 0.0, length=3.6, rot=0.0)
bench(-5.6, -14.4, 0.0, length=3.6, rot=0.0)
for x, y, s, r in ((11.4, -12.0, 0.7, 0.15), (10.5, -12.5, 0.5, 0.4), (12.2, -14.0, 0.62, -0.2),
                   (-11.0, -13.8, 0.6, 0.3)):
    crate(x, y, 0.0, s=s, rot=r)
for x, y in ((12.6, -9.6), (-11.6, -9.6)):
    barrel(x, y, 0.0, r=0.34, h=0.9)

# ------------------------------------------------------------------ quarry
# terraced faces with two cave mouths, and a flight up the south side
cave_y = ((-7.2, -3.4), (3.0, 6.6))
box(QX0, 0, -0.1, 0.6, 28.0, 0.14, M['gravel'], bevel=0.0, name="quarry apron")
for i in range(4):
    fx = QX0 + i * Q_STEP
    top = (i + 1) * Q_RISE
    face_top = top
    # retaining face, splashed with the whole precinct's weight of shadow
    if i == 0:
        for a, b in ((Y0 + 0.4, cave_y[0][0]), (cave_y[0][1], cave_y[1][0]), (cave_y[1][1], Y1 - 0.4)):
            box(fx + 0.5, (a + b) / 2, -0.1, 1.0, b - a, face_top + 0.1, M['rock'],
                bevel=0.05, name="quarry face")
        for c0, c1 in cave_y:
            # cave mouth: a shallow shelter, kept open to the sky so it reads in plan
            box(fx + 1.5, (c0 + c1) / 2, 0.0, 2.0, c1 - c0, 0.06, M['wall_dark'],
                bevel=0.0, name="cave floor")
            box(fx + 2.6, (c0 + c1) / 2, 0.0, 0.5, c1 - c0 + 0.2, face_top - 0.12, M['rock'],
                bevel=0.04, name="cave back")
            for sy in (-1, 1):
                box(fx + 1.5, (c0 + c1) / 2 + sy * (c1 - c0) / 2 * 0.94, 0.0, 2.2, 0.6,
                    face_top - 0.18, M['rock'], bevel=0.04, name="cave side")
            box(fx + 0.6, (c0 + c1) / 2, face_top - 0.3, 1.25, c1 - c0 + 0.5, 0.45,
                M['rock'], bevel=0.06, name="cave lintel")
            # no terrace floor over the mouth: it stays a dark notch from above
    else:
        # no straight lines in a quarry: the face steps in and out
        for k in range(6):
            y0s = Y0 + 0.4 + k * 4.8
            y1s = y0s + 5.0
            box(fx + 0.5 + random.uniform(-0.42, 0.42), (y0s + y1s) / 2, -0.1, 1.0,
                y1s - y0s, face_top + 0.1, M['rock'], bevel=0.05, name="quarry face")
    # a broken rock lip, then the terrace floor set back behind it
    for k in range(6):
        sy0 = Y0 + 0.4 + k * 4.8
        box(fx + 0.5 + random.uniform(-0.25, 0.25), sy0 + 2.4, face_top, 1.2,
            4.9, 0.2 + random.uniform(-0.06, 0.1), M['rock'],
            rot=random.uniform(-0.04, 0.04), bevel=0.04, name="terrace lip")
    if i == 0:
        spans = ((Y0 + 0.4, cave_y[0][0] - 0.3), (cave_y[0][1] + 0.3, cave_y[1][0] - 0.3),
                 (cave_y[1][1] + 0.3, Y1 - 0.4))
        for a, b in spans:
            box(fx + 2.9 + (Q_STEP - 1.7) / 2, (a + b) / 2, face_top - 0.4, Q_STEP - 1.7, b - a,
                0.5, M['gravel'], bevel=0.03, name="terrace top")
    else:
        box(fx + 1.15 + Q_STEP / 2, 0, face_top - 0.4, Q_STEP - 0.2, Y1 - Y0 - 0.8, 0.5,
            M['gravel'], bevel=0.03, name="terrace top")

# the back wall of the quarry closes the site at the east, in broken masses
for k in range(7):
    sy0 = Y0 + 0.4 + k * 4.3
    box(X1 - 0.5 + random.uniform(-0.35, 0.3), sy0 + 2.1, -0.1, 1.2, 4.4,
        9.2 + random.uniform(-1.8, 0.6), M['rock'], bevel=0.05, name="quarry back")
for k in range(9):
    rock(random.uniform(27.4, 29.6), random.uniform(Y0 + 1.0, Y1 - 1.0),
         random.uniform(6.2, 7.4), random.uniform(0.6, 1.4), mat=M['rock'], seed=520 + k)
for i in range(16):
    x = random.uniform(QX0 + 0.4, X1 - 2.0)
    y = random.uniform(Y0 + 1.0, Y1 - 1.0)
    if any(c0 - 0.6 < y < c1 + 0.6 for c0, c1 in cave_y) and x < QX0 + 2.2:
        continue
    level = min(3, max(0, int((x - QX0) / Q_STEP)))
    rock(x, y, (level + 1) * Q_RISE - 0.1, random.uniform(0.4, 1.3), mat=M['rock'], seed=70 + i)

# big broken masses standing proud of the terraces, to kill the straight lines
for i in range(30):
    x = random.uniform(QX0 + 1.4, X1 - 1.6)
    y = random.uniform(Y0 + 1.2, Y1 - 1.2)
    level = min(3, max(0, int((x - QX0) / Q_STEP)))
    rock(x, y, (level + 1) * Q_RISE - 0.2, random.uniform(0.55, 1.5), mat=M['rock'],
         seed=400 + i)
    if i % 3 == 0:
        blob(x + 0.4, y - 0.3, (level + 1) * Q_RISE + 0.5, random.uniform(0.3, 0.55),
             M['grass'], seed=440 + i, squash=0.5)

# scrub and loose stone on the terraces
for i in range(20):
    x = random.uniform(QX0 + 1.6, X1 - 1.6)
    y = random.uniform(Y0 + 1.4, Y1 - 1.4)
    level = min(3, max(0, int((x - QX0) / Q_STEP)))
    if level == 0 and any(c0 - 0.4 < y < c1 + 0.4 for c0, c1 in cave_y):
        continue
    blob(x, y, (level + 1) * Q_RISE + 0.12, random.uniform(0.18, 0.45), M['grass'],
         seed=200 + i, squash=0.4)
for i in range(14):
    x = random.uniform(QX0 + 1.6, X1 - 1.4)
    y = random.uniform(Y0 + 1.2, Y1 - 1.2)
    level = min(3, max(0, int((x - QX0) / Q_STEP)))
    rock(x, y, (level + 1) * Q_RISE + 0.1, random.uniform(0.3, 0.85), mat=M['rock'], seed=260 + i)

# the climb from the apron up to the first terrace, on the south side
stairs("quarry stair", QX0 - 2.3, -13.4, D(0), 2.0, 2.0, 0.0, Q_RISE, 6, M['rock'],
       bevel=0.03)
box(QX0 + 2.6, -13.4, Q_RISE - 0.05, 1.4, 2.4, 0.12, M['coping'], bevel=0.02,
    name="stair landing")

# a second flight carries on up the terraces at the north end
for k in range(3):
    stairs("quarry flight", QX0 + 0.2 + k * Q_STEP, 11.6, D(0), 1.9, Q_STEP + 0.4,
           (k + 1) * Q_RISE - 0.9, (k + 2) * Q_RISE, 6, M['rock'], bevel=0.03)

# timber frames over the cave mouths and the mine road
for c0, c1 in cave_y:
    for y in (c0 + 0.5, c1 - 0.5):
        box(QX0 - 0.4, y, 0.0, 0.24, 0.24, 2.1, M['wood_dark'], bevel=0.01, name="pit prop")
    box(QX0 - 0.4, (c0 + c1) / 2, 2.0, 0.3, c1 - c0 - 0.4, 0.26, M['wood_dark'],
        bevel=0.012, name="pit beam")
for i in range(4):
    box(QX0 + 1.6 + i * 2.2, -10.6, 1.4 + i * 0.5, 0.22, 0.22, 1.4, M['wood_dark'],
        bevel=0.01, name="rail post")
for i in range(3):
    bpy.ops.mesh.primitive_torus_add(major_segments=14, minor_segments=6, major_radius=0.5,
                                     minor_radius=0.09,
                                     location=(QX0 + 8.6, -10.4, 1.0 + i * 0.16),
                                     rotation=(0, D(90), 0))
    w = bpy.context.object
    w.name = "spoil drum"
    w.data.materials.append(M['wood_dark'])

# spoil heaps at the foot of the face
for i, (hx, hy, hs) in enumerate(((QX0 + 1.2, -1.6, 1.0), (QX0 + 1.6, 8.2, 0.8),
                                  (QX0 + 0.9, 3.4, 0.9), (QX0 + 1.4, -11.0, 0.7))):
    for k in range(4):
        rock(hx + random.uniform(-0.7, 0.7), hy + random.uniform(-0.7, 0.7), 0.0,
             hs * random.uniform(0.35, 0.7), mat=M['gravel'], seed=320 + i * 5 + k)

# mine track and cart at the south-east
for sy in (-0.34, 0.34):
    box(QX0 + 4.0, -8.4 + sy, 0.02, 9.0, 0.12, 0.1, M['iron'], bevel=0.01, name="rail")
for i in range(9):
    box(QX0 + 0.2 + i * 1.05, -8.4, 0.0, 0.22, 1.0, 0.09, M['wood_dark'], bevel=0.008,
        name="sleeper")
box(QX0 + 6.6, -8.4, 0.12, 1.7, 1.0, 0.75, M['iron'], bevel=0.03, name="cart body")
box(QX0 + 6.6, -8.4, 0.10, 1.5, 0.8, 0.5, M['rock'], bevel=0.03, name="cart load")
for sx in (-1, 1):
    for sy in (-1, 1):
        bpy.ops.mesh.primitive_torus_add(major_segments=14, minor_segments=6,
                                         major_radius=0.24, minor_radius=0.05,
                                         location=(QX0 + 6.6 + sx * 0.5, -8.4 + sy * 0.6, 0.32),
                                         rotation=(0, D(90), 0))
        w = bpy.context.object
        w.name = "cart wheel"
        w.data.materials.append(M['iron'])
for i in range(10):
    rock(QX0 + random.uniform(1.0, 9.0), random.uniform(-14.0, -9.6), 0.0,
         random.uniform(0.2, 0.6), mat=M['rock'], seed=120 + i)

# ------------------------------------------------------------------ gates
# west gate: a gap in the wall, a gatehouse and a short flight up from the field
wall_run([(X0, Y0), (X0, -2.2)], h=H, t=T, z0=-0.2)
wall_run([(X0, 1.2), (X0, Y1)], h=H, t=T, z0=-0.2)
for sx in (-1, 1):
    box(X0 - 0.4, sx * 3.2, -0.2, 2.4, 2.6, 5.0, M['wall'], bevel=0.04, name="gate tower")
    box(X0 - 0.4, sx * 3.2, 4.8, 2.7, 2.9, 0.2, M['coping'], bevel=0.03, name="tower cap")
lintel(X0, 0, 1.6, 3.2, 3.9, h=0.42)
box(X0, 0, 4.34, 1.7, 3.4, 0.22, M['coping'], bevel=0.02, name="lintel cap")
stairs("gate steps", X0 - 1.9, 0.0, D(0), 3.0, 1.9, -0.9, 0.0, 5, M['seat'], bevel=0.02)
box(X0 + 1.4, 0, 0.0, 2.6, 3.0, 0.12, M['coping'], bevel=0.02, name="gate sill")
for sx in (-1, 1):
    box(X0 - 0.2, sx * 1.5, 0.0, 0.16, 2.9, 3.2, M['wood_dark'], rot=sx * D(62),
        bevel=0.02, name="gate leaf")

# south service gate, for the mine road
wall_run([(X0 + T, Y0), (14.0, Y0)], h=H, t=T, z0=-0.2)
wall_run([(18.0, Y0), (X1 - T * 0.5, Y0)], h=H, t=T, z0=-0.2)
box(16.0, Y0, 3.9, 4.6, 1.6, 0.5, M['carved'], bevel=0.03, name="south lintel")
for sx in (-1, 1):
    box(16.0 + sx * 2.6, Y0, -0.2, 1.8, 1.9, 4.6, M['wall'], bevel=0.03, name="south jamb")
box(16.0, Y0, 0.0, 4.4, 1.6, 0.1, M['coping'], bevel=0.02, name="south sill")

# coping and pilasters round the site
wall_run([(X0, Y1), (X1, Y1)], h=H, t=T, z0=-0.2)
wall_run([(X1, Y0), (X1, Y1)], h=H, t=T, z0=-0.2)
for yy in (-11.0, -6.0, -2.2, 1.2, 6.0, 11.0):
    box(X0 + T / 2 + 0.16, yy, -0.2, 0.34, 0.62, 4.0, M['wall'], bevel=0.02,
        name="pilaster")
    box(X1 - T / 2 - 0.16, yy, -0.2, 0.34, 0.62, 4.0, M['wall'], bevel=0.02,
        name="pilaster")
for xx in (-24.0, -16.0, -8.0, 0.0, 8.0, 24.0):
    box(xx, Y0 + T / 2 + 0.16, -0.2, 0.62, 0.34, 4.0, M['wall'], bevel=0.02,
        name="pilaster")
    box(xx, Y1 - T / 2 - 0.16, -0.2, 0.62, 0.34, 4.0, M['wall'], bevel=0.02,
        name="pilaster")
box(0, Y1 - T / 2, 4.2, 40.0, T + 0.16, 0.12, M['coping'], bevel=0.02, name="wall cap")
box(0, Y0 + T / 2, 4.2, 26.0, T + 0.16, 0.12, M['coping'], bevel=0.02, name="wall cap")
box(X0 + T / 2, 0, 4.2, T + 0.16, 27.0, 0.12, M['coping'], bevel=0.02, name="wall cap")
box(X1 - T / 2, 0, 4.2, T + 0.16, 30.0, 0.12, M['coping'], bevel=0.02, name="wall cap")

# ------------------------------------------------------------------ yard details
# planting in the strips between the ring and the wings
for i, (x, y, h, r) in enumerate(((-14.0, 5.0, 5.2, 1.5), (-14.2, 10.6, 4.4, 1.3),
                                  (-13.8, -5.6, 4.6, 1.4), (13.6, 9.0, 4.8, 1.4),
                                  (14.2, -4.4, 4.2, 1.2))):
    tree(x, y, 0.0, h=h, r=r, seed=90 + i)
for x, y, s, dark in ((-15.4, 2.4, 0.9, False), (14.6, 2.0, 0.8, True),
                      (12.8, 12.8, 0.7, False), (-12.6, 12.6, 0.8, True),
                      (-12.8, -13.8, 0.7, False), (13.4, -13.6, 0.6, True)):
    bush(x, y, 0.0, s, seed=int(x * 3 + y), dark=dark)
planter(-11.8, 6.6, 0.0, 1.6, 0.7)
planter(12.2, 6.4, 0.0, 0.8, 2.2)
for i in range(26):
    x = random.uniform(X0 + 2.0, 14.0)
    y = random.uniform(Y0 + 2.0, Y1 - 2.0)
    if polar(x, y)[1] < R_PAR + 1.0:
        continue
    rock(x, y, 0.0, random.uniform(0.1, 0.26), mat=M['rock'], seed=300 + i)
for i in range(10):
    x = random.uniform(-14.0, 13.0)
    y = random.uniform(-11.0, 11.0)
    if polar(x, y)[1] < R_PAR + 0.8:
        continue
    patch(x, y, 0.012, random.uniform(0.7, 1.6), seed=400 + i, mat=M['sand'], jitter=0.4)
puddle(-13.0, 8.6, 0.014, 0.9, seed=7)
puddle(13.8, -2.2, 0.014, 0.8, seed=8)
puddle(*at(D(200), 12.4), 0.014, 0.7, seed=9)

# outside the walls: a treeline, so the horizon is closed
for i in range(26):
    x = random.uniform(-70.0, 70.0)
    y = random.uniform(-52.0, -18.0) if i % 2 else random.uniform(18.0, 52.0)
    if abs(x) < 34 and abs(y) < 17:
        continue
    L.leaf_mass(x, y, 3.6, random.uniform(2.2, 3.6), seed=500 + i, mat=M['leaf_dark'], clumps=16)
    column(x, y, -0.9, 3.0, r=0.22, mat=M['bark'])
for i in range(10):
    x = random.uniform(-60.0, 60.0)
    y = random.choice((-1, 1)) * random.uniform(34.0, 60.0)
    rock(x, y, -0.9, random.uniform(1.2, 3.2), mat=M['rock'], seed=600 + i)

# ------------------------------------------------------------------ lighting
world = bpy.data.worlds.new("sky")
scene.world = world
world.use_nodes = True
wnt = world.node_tree
wnt.nodes.clear()
wout = wnt.nodes.new('ShaderNodeOutputWorld')
tc = wnt.nodes.new('ShaderNodeTexCoord')
sep = wnt.nodes.new('ShaderNodeSeparateXYZ')
wnt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])
mr = wnt.nodes.new('ShaderNodeMapRange')
mr.inputs['From Min'].default_value = -0.1
mr.inputs['From Max'].default_value = 0.8
wnt.links.new(sep.outputs['Z'], mr.inputs['Value'])
ramp = wnt.nodes.new('ShaderNodeValToRGB')
els = ramp.color_ramp.elements
els[0].position = 0.0
els[0].color = (0.62, 0.62, 0.60, 1)
els[1].position = 0.62
els[1].color = (0.50, 0.58, 0.68, 1)
e3 = els.new(1.0)
e3.color = (0.28, 0.40, 0.58, 1)
wnt.links.new(mr.outputs['Result'], ramp.inputs['Fac'])
bg = wnt.nodes.new('ShaderNodeBackground')
bg.inputs['Strength'].default_value = 0.46
wnt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
wnt.links.new(bg.outputs['Background'], wout.inputs['Surface'])

sun_data = bpy.data.lights.new("sun", 'SUN')
sun_data.energy = 5.2
sun_data.angle = D(0.8)
sun_data.color = (1.0, 0.88, 0.72)
sun = bpy.data.objects.new("sun", sun_data)
scene.collection.objects.link(sun)
sun.rotation_euler = Vector((0.36, 0.26, -0.90)).to_track_quat('-Z', 'Y').to_euler()
sun.location = (-40, -30, 50)

# a very soft sun straight down lifts the shadows enough to read a plan
fill_data = bpy.data.lights.new("map fill", 'SUN')
fill_data.energy = 1.7
fill_data.angle = D(38)
fill_data.color = (0.92, 0.94, 1.0)
map_fill = bpy.data.objects.new("map fill", fill_data)
scene.collection.objects.link(map_fill)
map_fill.rotation_euler = (0, 0, 0)

for name, loc, aim, energy, size, colour in (
        ("sky fill", (10, 60, 40), (0.3, -0.6, -0.75), 95, 60, (0.54, 0.68, 0.94)),
        ("warm bounce", (0, -40, 12), (-0.1, 0.6, -0.6), 55, 34, (1.0, 0.86, 0.7)),
        ("quarry fill", (34, 0, 16), (-0.9, 0.1, -0.4), 45, 30, (0.9, 0.84, 0.74))):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.energy = energy
    ld.size = size
    ld.color = colour
    ob = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = Vector(aim).to_track_quat('-Z', 'Y').to_euler()


# ------------------------------------------------------------------ cameras
def cam(name, loc, target, lens=40.0, ortho=None):
    cdat = bpy.data.cameras.new(name)
    cdat.lens = lens
    cdat.sensor_width = 36
    cdat.clip_start = 0.1
    cdat.clip_end = 500
    ob = bpy.data.objects.new(name, cdat)
    scene.collection.objects.link(ob)
    ob.location = loc
    t = bpy.data.objects.new(name + " tgt", None)
    scene.collection.objects.link(t)
    t.location = target
    con = ob.constraints.new('TRACK_TO')
    con.target = t
    con.track_axis = 'TRACK_NEGATIVE_Z'
    con.up_axis = 'UP_Y'
    if ortho:
        cdat.type = 'ORTHO'
        cdat.ortho_scale = ortho
    return ob


cam("cam_hero", (-46.0, -52.0, 46.0), (1.0, 0.0, -0.6), lens=48.0)
cam("cam_bowl", (CX - 3.2, CY + 2.4, Z_ARENA + 1.9), (CX + 2.0, CY - 4.0, Z_ARENA + 0.3), lens=20.0)
cam("cam_hall", (-24.6, -12.8, 1.75), (-14.0, 4.0, 1.2), lens=24.0)
cam("cam_quarry", (6.0, -27.0, 17.0), (24.5, 0.0, 1.6), lens=40.0)
plan = cam("cam_plan", (0, 0, 100.0), (0, 0, 0), lens=50.0, ortho=62.423)
plan.constraints.clear()
plan.rotation_euler = (0, 0, 0)

# tabletop camera: straight down on the whole site. At 4096 px the ortho width
# makes one 5 ft square (1.524 m) exactly 100 px, so a 100 px grid fits.
vtt = cam("cam_vtt", (0, 0, 100.0), (0, 0, 0), lens=50.0, ortho=62.423)
vtt.constraints.clear()
vtt.rotation_euler = (0, 0, 0)
scene.camera = bpy.data.objects["cam_hero"]

# ------------------------------------------------------------------ render set-up
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 96
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.028
scene.cycles.use_denoising = True
scene.cycles.denoiser = 'OPENIMAGEDENOISE'
scene.cycles.max_bounces = 6
scene.cycles.diffuse_bounces = 3
scene.cycles.glossy_bounces = 3
scene.cycles.transmission_bounces = 3
scene.cycles.transparent_max_bounces = 4
scene.cycles.sample_clamp_indirect = 6.0
scene.render.resolution_x = 1500
scene.render.resolution_y = 1500
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_depth = '16'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = 0.15

scene.view_layers[0].use_pass_mist = True
scene.world.mist_settings.start = 95.0
scene.world.mist_settings.depth = 220.0
scene.world.mist_settings.falloff = 'QUADRATIC'

scene.use_nodes = True
nt = scene.node_tree
nt.nodes.clear()
rl = nt.nodes.new('CompositorNodeRLayers')
mix = nt.nodes.new('CompositorNodeMixRGB')
mix.blend_type = 'MIX'
mix.inputs[2].default_value = (0.80, 0.76, 0.66, 1)
mist = nt.nodes.new('CompositorNodeMapRange')
mist.inputs['From Min'].default_value = 0.0
mist.inputs['From Max'].default_value = 1.0
mist.inputs['To Max'].default_value = 0.22
nt.links.new(rl.outputs['Mist'], mist.inputs['Value'])
nt.links.new(mist.outputs[0], mix.inputs[0])
nt.links.new(rl.outputs['Image'], mix.inputs[1])
glare = nt.nodes.new('CompositorNodeGlare')
glare.glare_type = 'FOG_GLOW'
glare.quality = 'MEDIUM'
glare.threshold = 1.1
glare.size = 7
glare.mix = -0.82
nt.links.new(mix.outputs[0], glare.inputs['Image'])
comp = nt.nodes.new('CompositorNodeComposite')
nt.links.new(glare.outputs['Image'], comp.inputs['Image'])

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "quarry-diorama.blend"))
print("QUARRY_DONE objects=%d" % len(bpy.data.objects))
