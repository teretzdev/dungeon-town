"""The ring court: a walled precinct with a sunken amphitheatre at its heart,
stores and a garden in the wings, and a monumental stair down through the south
gate. Built from scratch on the platform kit in arena_lib.py.

    blender -b -P arena_scene.py
"""
import bpy
import bmesh
import math
import random
import os
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import arena_lib as L  # noqa: E402
from arena_lib import (box, wall, wall_run, gates_on_line, lintel, pave, slab, disc,
                       arc_solid, seat_bowl, stairs, curved_stairs, column, urn,
                       barrel, crate, bench, table, rack, planter, bush, tree,
                       blob, leaf_patch, rock, puddle, patch, mesh_obj, bm_new,
                       bm_box, M, TAU)

D = math.radians
random.seed(7)

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "files")
os.makedirs(OUT, exist_ok=True)

# ------------------------------------------------------------------ dimensions
Z_ARENA = -4.05
Z_TOP = 0.35
R_IN = 10.3
R_OUT = 17.0
N_STEPS = 12
RISE = (Z_TOP - Z_ARENA) / N_STEPS
R_PAR = 18.30
SEAT_A = (D(315), D(446))        # 315 deg round through north to 86 deg
SEAT_B = (D(94), D(225))
X_OUT, Y_S, Y_N = 27.0, -19.5, 28.2
T_OUT = 1.2
X_IN = X_OUT - T_OUT             # 25.8
YIN_S, YIN_N = Y_S + T_OUT, Y_N - T_OUT
Z_STREET = -1.15
GATE_W = 2.6

bpy.ops.wm.read_factory_settings(use_empty=True)
L.build_materials()
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'


def at(a, r):
    return math.cos(a) * r, math.sin(a) * r


def polar(x, y):
    return math.atan2(y, x) % TAU, math.hypot(x, y)


# ------------------------------------------------------------------ ground
# the street the precinct stands on
L.ground_ring("earth", 19.0, 430.0, Z_STREET - 0.065, M['path'], seg=128, rings=11)

# worn flags only on the approach, the rest is packed earth
pave("gate flags", -11.5, -31.0, 11.5, -23.6, 1.32, z=Z_STREET + 0.004, mat=M['street'],
     seed=21, thick=0.10, jitter=0.012, gap=0.02)
pave("west path", -31.5, -23.6, -28.4, 4.0, 1.30, z=Z_STREET + 0.004, mat=M['street'],
     seed=22, thick=0.10, jitter=0.012, gap=0.02)

# the precinct floor: one field of flags, held back from the arena mouth
def plaza_ok(x, y):
    r = math.hypot(x, y)
    if r < R_OUT + 0.06:
        return False
    if abs(x) < 3.05 and y < -16.7:
        return False
    if abs(x) < 1.3 and y > 16.2:
        return False
    return True


pave("precinct paving", -X_IN, YIN_S, X_IN, YIN_N, 1.36, z=0.0, mat=M['court'],
     seed=3, shape=plaza_ok, thick=0.10, jitter=0.011)
# dark bedding under the joints so no sky shows between flags
pave("bedding", -X_IN, YIN_S, X_IN, YIN_N, 2.6, z=-0.19, mat=M['wall_dark'],
     seed=4, shape=plaza_ok, thick=0.06, gap=0.0, jitter=0.0, bevel=0.0)

# arena floor, plus the wide mouth of the south entrance
def arena_ok(x, y):
    a, r = polar(x, y)
    if r <= R_IN - 0.02:
        return True
    return D(225) <= a <= D(315) and r < R_OUT - 0.02


pave("arena paving", -R_OUT, -R_OUT, R_OUT, R_OUT, 0.74, z=Z_ARENA, mat=M['floor'],
     seed=9, shape=arena_ok, thick=0.12, jitter=0.011, gap=0.045)
arc_solid("arena slab", 0.0, R_OUT, D(225), D(315), Z_ARENA - 0.18, Z_ARENA,
          M['floor'], nseg=90, bevel=0.0)
disc(0, 0, Z_ARENA - 0.01, R_IN + 0.02, thick=0.18, mat=M['floor'], seg=72, name="arena base")

# concentric inlay in the sand-worn floor
for r0, r1 in ((2.05, 2.30), (4.86, 5.08), (7.26, 7.48)):
    arc_solid("floor inlay", r0, r1, 0, TAU, Z_ARENA + 0.004, Z_ARENA + 0.016,
              M['carved'], nseg=120, bevel=0.0)
for i in range(8):
    a = i * TAU / 8 + D(22.5)
    box(math.cos(a) * 4.95, math.sin(a) * 4.95, Z_ARENA + 0.004, 2.7, 0.12, 0.008,
        M['carved'], rot=a, bevel=0.0, name="floor mark")
disc(0, 0, Z_ARENA + 0.003, 1.05, thick=0.006, mat=M['ring'], seg=48, name="centre disc")

# ------------------------------------------------------------------ the bowl
for a0, a1 in (SEAT_A, SEAT_B):
    span = math.degrees(a1 - a0)
    seat_bowl("seating", R_IN, R_OUT, Z_ARENA, RISE, N_STEPS, a0, a1, M['seat'],
              nseg=int(span * 1.4), nwedge=max(6, int(span / 6.2)))

# parapet and its coping
for a0, a1 in (SEAT_A, SEAT_B):
    arc_solid("parapet", R_OUT - 0.06, R_PAR, a0, a1, -0.65, 1.46, M['ring'],
              nseg=int(math.degrees(a1 - a0) * 1.5), bevel=0.03)
    arc_solid("parapet coping", R_OUT - 0.12, R_PAR + 0.09, a0, a1, 1.46, 1.60,
              M['coping'], nseg=int(math.degrees(a1 - a0) * 1.5), bevel=0.02)

# buttresses against the outer face, as in the plan
for a0, a1 in (SEAT_A, SEAT_B):
    a = a0 + D(7.5)
    while a < a1 - D(3.0):
        x, y = at(a, (R_PAR + 0.42))
        box(x, y, -0.65, 1.02, 0.66, 2.28, M['ring'], rot=a, bevel=0.03, name="buttress")
        box(x, y, 1.63, 1.02, 0.72, 0.12, M['coping'], rot=a, bevel=0.02, name="buttress cap")
        a += D(15)

# retaining band holding the plaza back from the pit, split by the gate passage
for a0, a1 in ((D(225), D(261)), (D(279), D(315))):
    arc_solid("pit wall", R_OUT - 0.04, R_OUT + 0.86, a0, a1, Z_ARENA - 0.35, 0.02,
              M['ring'], nseg=int(math.degrees(a1 - a0) * 2), bevel=0.02)

# north aisle: stair from the arena to the plaza, and its landing
stairs("north aisle", 0, R_IN, D(90), 1.68, R_OUT - R_IN, Z_ARENA, Z_TOP, 16,
       M['seat'], solid=True, bevel=0.015)
box(0, R_OUT + 0.46, 0.0, 2.1, 0.92, 0.36, M['coping'], bevel=0.02, name="north landing")

# the two grand flights that climb out of the arena at the mouth
for a0, a1 in ((D(227), D(241)), (D(299), D(313))):
    curved_stairs("mouth stair", R_IN, R_OUT, a0, a1, Z_ARENA, Z_TOP, 16,
                  M['seat'], nseg=14)
    arc_solid("stair landing", R_OUT - 0.05, R_OUT + 0.94, a0, a1, 0.0, 0.36,
              M['coping'], nseg=16, bevel=0.02)

# ------------------------------------------------------------------ gate + entry
# perimeter walls (south wall broken by the gate)
wall_run([(-X_OUT, Y_S), (-GATE_W, Y_S)], h=4.75, t=T_OUT, z0=-1.55, cap=False)
wall_run([(GATE_W, Y_S), (X_OUT, Y_S)], h=4.75, t=T_OUT, z0=-1.55, cap=False)
# south wall coping, either side of the gate
for x0, x1 in ((-X_OUT - 0.08, -GATE_W), (GATE_W, X_OUT + 0.08)):
    box((x0 + x1) / 2, Y_S, 3.2, x1 - x0, T_OUT + 0.16, 0.12, M['coping'],
        bevel=0.02, name="wall cap")

wall_run([(-X_OUT, Y_N), (X_OUT, Y_N)], h=4.75, t=T_OUT, z0=-1.55)
wall_run([(-X_OUT, Y_S), (-X_OUT, Y_N)], h=4.75, t=T_OUT, z0=-1.55)
wall_run([(X_OUT, Y_S), (X_OUT, Y_N)], h=4.75, t=T_OUT, z0=-1.55)

# plinth course around the outside
for (x0, y0), (x1, y1) in (((-X_OUT, Y_S), (-GATE_W, Y_S)), ((GATE_W, Y_S), (X_OUT, Y_S)),
                           ((-X_OUT, Y_N), (X_OUT, Y_N)), ((-X_OUT, Y_S), (-X_OUT, Y_N)),
                           ((X_OUT, Y_S), (X_OUT, Y_N))):
    dx, dy = x1 - x0, y1 - y0
    ln = math.hypot(dx, dy)
    box((x0 + x1) / 2, (y0 + y1) / 2, -1.35, ln, T_OUT + 0.34, 1.42, M['wall_dark'],
        rot=math.atan2(dy, dx), bevel=0.03, name="plinth")

# pilasters on the outer faces
for side in range(4):
    for k in range(9):
        t = (k + 0.5) / 9
        if side == 0:      # south
            x = -X_OUT + 1.2 + t * (2 * X_OUT - 2.4)
            y = Y_S - T_OUT / 2 - 0.16
            if abs(x) < GATE_W + 2.4:
                continue
            box(x, y, -1.0, 0.62, 0.3, 4.0, M['wall'], bevel=0.02, name="pilaster")
        elif side == 1:    # north
            x = -X_OUT + 1.2 + t * (2 * X_OUT - 2.4)
            box(x, Y_N + T_OUT / 2 + 0.16, -1.0, 0.62, 0.3, 4.0, M['wall'],
                bevel=0.02, name="pilaster")
        elif side == 2:    # west
            y = Y_S + 1.5 + t * (Y_N - Y_S - 3.0)
            box(-X_OUT - T_OUT / 2 - 0.16, y, -1.0, 0.3, 0.62, 4.0, M['wall'],
                bevel=0.02, name="pilaster")
        else:
            y = Y_S + 1.5 + t * (Y_N - Y_S - 3.0)
            box(X_OUT + T_OUT / 2 + 0.16, y, -1.0, 0.3, 0.62, 4.0, M['wall'],
                bevel=0.02, name="pilaster")

# gatehouse: two square bastions and the lintel between them
for sx in (-1, 1):
    x = sx * 5.3
    box(x, -21.4, -1.55, 4.6, 4.9, 5.0, M['wall'], bevel=0.04, name="gate bastion")
    box(x, -21.4, 3.45, 4.95, 5.25, 0.22, M['coping'], bevel=0.03, name="bastion cap")
    for ox in (-1.85, 1.85):
        for oy in (-2.05, 2.05):
            box(x + ox, -21.4 + oy, 3.67, 0.72, 0.72, 0.85, M['wall'],
                bevel=0.025, name="merlon")
    box(x, -21.4, 3.67, 4.2, 4.5, 0.18, M['wall'], bevel=0.02, name="bastion parapet")

lintel(0, Y_S, 6.4, 1.5, 3.2, h=0.42, mat=M['carved'])
box(0, Y_S, 3.62, 5.6, 1.35, 0.3, M['wall'], bevel=0.02, name="lintel course")
lintel(0, Y_S + 0.02, 4.0, 0.9, 3.95, h=0.22, mat=M['coping'])
box(0, Y_S - 0.63, 3.05, 2.6, 0.12, 0.55, M['carved'], bevel=0.02, name="plaque")
box(0, Y_S - 0.66, 3.28, 2.1, 0.06, 0.1, M['coping'], bevel=0.008, name="plaque mark")

# outside flight up to the gate
stairs("gate steps", 0, -23.7, D(90), 5.9, 2.35, Z_STREET, 0.0, 8, M['seat'], bevel=0.02)
box(0, -21.45, -1.3, 6.5, 1.5, 0.22, M['coping'], bevel=0.02, name="gate threshold")

# the passage down into the bowl: heavy flanking walls, beams, doors
for sx in (-1, 1):
    wall(sx * 3.05, -19.9, sx * 3.05, -10.55, h=7.2, t=0.9, z0=-4.4,
         mat=M['wall'], cap=False)
    box(sx * 3.05, -15.2, 2.8, 1.05, 9.55, 0.15, M['coping'], bevel=0.02, name="passage cap")
    # door leaf folded back against the passage wall
    box(sx * 2.47, -18.55, 0.02, 0.17, 2.5, 3.05, M['wood_dark'], bevel=0.02, name="door leaf")
    for t in (0.4, 1.5, 2.6):
        box(sx * 2.56, -18.55, t, 0.05, 2.3, 0.16, M['iron'], bevel=0.01, name="door band")
    # threshold stone under the gate
    box(sx * 1.5, -19.4, -0.02, 2.4, 1.4, 0.14, M['coping'], bevel=0.02, name="sill")

# flights between the gate and the arena
stairs("entry stair", 0, -(R_IN - 0.15), D(-90), 5.1, 9.25, Z_ARENA, 0.0, 17,
       M['seat'], bevel=0.018)
for y in (-15.6,):
    box(0, y, 2.78, 6.7, 0.55, 0.46, M['carved'], bevel=0.02, name="passage beam")

# bridge over the gate passage, tying the two bastions into a gatehouse
box(0, -21.3, 3.02, 15.4, 4.4, 0.62, M['wall'], bevel=0.03, name="gate bridge")
box(0, -21.3, 3.64, 15.9, 4.9, 0.16, M['coping'], bevel=0.02, name="bridge cap")
for sx in (-1, 1):
    box(sx * 6.6, -21.3, 3.8, 1.2, 4.6, 0.9, M['wall'], bevel=0.03, name="bridge pier")
box(0, -23.5, 3.8, 15.0, 0.3, 0.8, M['wall'], bevel=0.02, name="bridge parapet")
box(0, -19.1, 3.8, 15.0, 0.3, 0.8, M['wall'], bevel=0.02, name="bridge parapet")

# open gate leaves, hinged at the jambs
for sx in (-1, 1):
    box(sx * 2.15, -20.6, 0.0, 0.2, 2.9, 3.4, M['wood_dark'], rot=sx * D(58), bevel=0.02,
        name="gate leaf")
    for t in (0.7, 1.7, 2.7):
        box(sx * 2.15, -20.6, t, 0.24, 2.7, 0.14, M['iron'], rot=sx * D(58), bevel=0.01,
            name="gate band")

# torch brackets on the bastions
for sx in (-1, 1):
    box(sx * 5.3, -23.95, 2.1, 0.7, 0.18, 0.2, M['iron'], bevel=0.01, name="bracket")
    bm = bm_new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=0.13, radius2=0.21, depth=0.24)
    torch = mesh_obj(bm, "torch basket", M['iron'], bevel=0.0)
    torch.location = (sx * 5.3, -24.06, 2.3)
    bm = bm_new()
    bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=7, radius=0.11)
    fl = bpy.data.materials.get("flame")
    if fl is None:
        fl = bpy.data.materials.new("flame")
        fl.use_nodes = True
        nb = fl.node_tree.nodes.get("Principled BSDF")
        nb.inputs["Base Color"].default_value = (1.0, 0.62, 0.22, 1)
        for k, v in (("Emission Color", (1.0, 0.38, 0.08, 1)), ("Emission Strength", 3.2)):
            if k in nb.inputs:
                nb.inputs[k].default_value = v
    fire = mesh_obj(bm, "torch flame", fl, bevel=0.0)
    fire.location = (sx * 5.3, -24.06, 2.44)
    fire.scale = (1.0, 1.0, 1.5)

# ------------------------------------------------------------------ west wing: stores
WX0, WX1 = -X_IN + 0.1, -20.6
for y in (13.0, 6.0, -1.0):
    wall(WX0, y, WX1, y, h=2.85, t=0.42, cap=False)
wall_run([(WX0, 20.0), (WX1, 20.0)], h=2.95, t=0.5, cap=False)
wall_run([(WX0, -8.6), (WX1, -8.6)], h=2.95, t=0.5, cap=False)
# coping along the wing
for x0, y0, x1, y1 in ((WX1, -8.6, WX1, 20.0), (WX0, 13.0, WX1, 13.0),
                       (WX0, 6.0, WX1, 6.0), (WX0, -1.0, WX1, -1.0),
                       (WX0, -8.6, WX1, -8.6), (WX0, 20.0, WX1, 20.0)):
    dx, dy = x1 - x0, y1 - y0
    box((x0 + x1) / 2, (y0 + y1) / 2, 2.8, math.hypot(dx, dy) + 0.1, 0.66, 0.1,
        M['coping'], rot=math.atan2(dy, dx), bevel=0.015, name="wing cap")

# doorways in the inner wall
gates_on_line(WX1, -8.6, WX1, 20.0, [(1.5, 2.9), (8.0, 9.4), (15.0, 16.4), (24.0, 25.4)],
              h=3.0, t=0.5, cap=False)
for y in (16.9, 10.7, 3.7, -3.9):
    bx = (WX0 + WX1) / 2
    box(bx, y, 0.0, 1.5, 0.68, 0.09, M['coping'], bevel=0.01, name="threshold")

rack(-23.3, 16.4, 0, length=4.4, depth=0.66, h=1.65)
rack(-23.3, 9.6, 0, length=4.4, depth=0.66, h=1.65)
rack(-23.3, 2.6, 0, length=4.4, depth=0.66, h=1.65)
for yy in (16.4, 9.6, 2.6):
    urn(-21.3, yy + 0.7, 0.78, h=0.55, r=0.24)
    crate(-24.9, yy - 0.6, 0.78, s=0.42)
    crate(-24.2, yy - 0.7, 0.78, s=0.32, rot=0.4)
crate(-21.4, 11.3, 0.0, s=0.55, rot=0.2)
barrel(-22.2, -4.3, 0.0, r=0.36, h=0.95)
barrel(-23.1, -4.5, 0.0, r=0.34, h=0.92)
barrel(-21.5, -5.4, 0.0, r=0.35, h=0.9)
crate(-24.6, -6.8, 0.0, s=0.7, rot=-0.15)
crate(-24.7, -6.7, 0.72, s=0.5, rot=0.35)
crate(-23.2, -7.6, 0.0, s=0.62, rot=0.5)
urn(-21.4, -7.4, 0.0, h=1.0, r=0.36)

# bench along the far wall of the top bay
bench(-23.1, 19.0, 0.0, length=4.2, rot=0.0)

# ------------------------------------------------------------------ north-west chamber
RX0, RX1 = -X_IN + 0.1, -18.4
wall_run([(RX0, 21.6), (RX1, 21.6)], h=2.9, t=0.45, cap=False)
wall_run([(RX0, YIN_N), (RX1, YIN_N)], h=2.9, t=0.45, cap=False)
box((RX0 + RX1) / 2, 21.6, 2.8, RX1 - RX0 + 0.12, 0.6, 0.1, M['coping'],
    bevel=0.015, name="room cap")
gates_on_line(RX1, 21.6, RX1, YIN_N, [(2.6, 4.0)], h=2.9, t=0.45, cap=False)
bench(-22.6, 26.6, 0.0, length=4.6, rot=0.0)
box(-20.8, 25.4, 0.0, 1.4, 0.8, 0.78, M['carved'], bevel=0.03, name="altar")
urn(-24.6, 22.8, 0.0, h=1.1, r=0.4)
leaf_patch(-23.0, 21.75, 1.7, 4.2, 2.4, n=90, seed=4, facing='y', dir=1)

# ------------------------------------------------------------------ east wing
EX0, EX1 = 20.6, X_IN - 0.1
# inner wall with four doors
gates_on_line(EX0, -13.6, EX0, YIN_N, [(4.3, 5.7), (11.1, 12.5), (18.1, 19.5), (28.6, 30.0)],
              h=3.05, t=0.55, cap=False)
for y in (18.8, 12.8, 5.2, -1.6, -9.2):
    box((EX0 + EX1) / 2, y, 0.0, 1.55, 0.72, 0.1, M['coping'], bevel=0.01, name="threshold")
for y in (17.5, 9.2, 3.4, -4.2, -13.6):
    gates_on_line(EX0, y, EX1, y, [(2.9, 4.3)], h=2.95, t=0.5, cap=False)
    box((EX0 + EX1) / 2, y, 2.86, EX1 - EX0 + 0.1, 0.66, 0.1, M['coping'],
        bevel=0.015, name="room cap")
box(EX0, (YIN_N - 13.6) / 2, 2.95, 0.62, YIN_N + 13.6, 0.1, M['coping'],
    bevel=0.015, name="wing cap")

# --- store room (south end)
barrel(22.2, -12.0, 0.0, r=0.4, h=1.05)
barrel(23.2, -12.4, 0.0, r=0.38, h=1.0)
barrel(21.9, -13.0, 0.0, r=0.36, h=0.95)
crate(24.0, -8.0, 0.0, s=0.8, rot=0.1)
crate(24.1, -8.1, 0.82, s=0.6, rot=-0.25)
crate(22.6, -6.1, 0.0, s=0.7, rot=0.45)
urn(25.3, -5.0, 0.0, h=1.15, r=0.42)
crate(24.9, -12.8, 0.0, s=0.55, rot=-0.4)
bench(21.7, -6.6, 0.0, length=2.2, rot=D(90))

# --- dining hall
table(23.6, -0.4, 0.0, w=4.2, d=1.35, h=0.78, rot=D(90))
for sx in (-1, 1):
    bench(23.6 + sx * 1.15, -0.4, 0.0, length=3.9, rot=D(90))
urn(24.9, 2.5, 0.0, h=0.85, r=0.32)
urn(22.0, 2.6, 0.0, h=0.7, r=0.28)
crate(25.4, -3.5, 0.0, s=0.5, rot=0.3)
box(23.6, -0.4, 0.8, 0.9, 0.5, 0.1, M['cloth'], bevel=0.01, name="runner")

# --- vestibule
rack(21.9, 6.2, 0, length=3.2, depth=0.55, h=1.6, rot=D(90))
crate(24.8, 4.6, 0.0, s=0.6, rot=0.25)
crate(24.6, 5.2, 0.62, s=0.45, rot=-0.2)
barrel(24.9, 8.5, 0.0, r=0.33, h=0.85)
urn(20.9, 8.2, 0.0, h=0.8, r=0.3)

# --- pool room
pool_cx, pool_cy, pool_w, pool_d = 23.4, 13.2, 3.6, 2.5
box(pool_cx, pool_cy, -0.55, pool_w, pool_d, 0.55, M['wall_dark'], bevel=0.02, name="pool floor")
for sx, sy, w, d in ((0, -1, pool_w + 0.5, 0.34), (0, 1, pool_w + 0.5, 0.34),
                     (-1, 0, 0.34, pool_d + 0.5), (1, 0, 0.34, pool_d + 0.5)):
    box(pool_cx + sx * (pool_w / 2 + 0.17), pool_cy + sy * (pool_d / 2 + 0.17), 0.0,
        w, d, 0.34, M['coping'], bevel=0.02, name="pool rim")
box(pool_cx, pool_cy, 0.0, pool_w - 0.1, pool_d - 0.1, 0.31, M['water'],
    bevel=0.0, name="pool water")
# steps down into the water at one end
for i in range(3):
    box(pool_cx - pool_w / 2 + 0.35 + i * 0.36, pool_cy, -0.4 + i * 0.09, 0.36, pool_d - 0.5, 0.2,
        M['coping'], bevel=0.01, name="pool step")
pool_cx2, pool_cy2 = 23.5, 15.9
box(pool_cx2, pool_cy2, -0.42, 1.1, 0.7, 0.42, M['water'], bevel=0.0, name="spill")
bench(21.7, 10.6, 0.0, length=2.4, rot=D(90))
urn(25.3, 10.0, 0.0, h=0.9, r=0.34)
leaf_patch(25.85, 11.0, 2.2, 1.4, 3.0, n=70, seed=8, facing='x', dir=-1)

# --- garden court
pool2_cx, pool2_cy, pool2_w, pool2_d = 23.4, 25.6, 2.9, 1.7
box(pool2_cx, pool2_cy, -0.35, pool2_w, pool2_d, 0.35, M['wall_dark'], bevel=0.02, name="basin floor")
for sx, sy, w, d in ((0, -1, pool2_w + 0.44, 0.3), (0, 1, pool2_w + 0.44, 0.3),
                     (-1, 0, 0.3, pool2_d + 0.44), (1, 0, 0.3, pool2_d + 0.44)):
    box(pool2_cx + sx * (pool2_w / 2 + 0.15), pool2_cy + sy * (pool2_d / 2 + 0.15), 0.0,
        w, d, 0.3, M['coping'], bevel=0.02, name="basin rim")
box(pool2_cx, pool2_cy, 0.0, pool2_w - 0.1, pool2_d - 0.1, 0.27, M['water'],
    bevel=0.0, name="basin water")
for i in range(3):
    blob(23.0 + i * 0.55, 25.4 + 0.2 * (i % 2), 0.12, 0.2, M['leaf'], seed=40 + i, squash=0.35)
planter(22.6, 22.4, 0.0, 1.9, 0.8)
planter(25.6, 21.9, 0.0, 0.9, 2.6)
planter(22.2, 26.5, 0.0, 2.1, 0.75)
bush(22.6, 22.4, 0.3, 1.1, seed=11)
bush(25.6, 21.6, 0.3, 1.0, seed=12, dark=True)
bush(22.4, 27.0, 0.3, 1.2, seed=13)
bush(25.9, 26.6, 0.0, 0.8, seed=14, dark=True)
tree(21.7, 24.1, 0.0, h=4.6, r=1.7, seed=5)
bench(21.6, 18.6, 0.0, length=2.6, rot=0.0)
urn(25.2, 18.4, 0.0, h=0.95, r=0.36)
leaf_patch(25.85, 20.0, 2.4, 2.2, 3.6, n=100, seed=9, facing='x', dir=-1)

# ------------------------------------------------------------------ north plaza
column(-8.4, 20.4, 0.0, 2.3, r=0.34, mat=M['carved'], broken=1)
box(-8.4, 20.4, 0.0, 1.0, 1.0, 0.18, M['coping'], bevel=0.02, name="column base")
box(-6.9, 20.1, 0.18, 1.6, 0.42, 0.42, M['carved'], rot=0.4, bevel=0.03, name="fallen drum")
crate(-15.2, 23.2, 0.0, s=0.72, rot=0.2)
crate(-15.4, 23.4, 0.74, s=0.5, rot=-0.3)
barrel(-14.2, 22.2, 0.0, r=0.36, h=0.95)
urn(-16.6, 25.2, 0.0, h=1.0, r=0.36)
bench(-13.0, 25.4, 0.0, length=2.8, rot=0.0)
for i in range(5):
    rock(-5.2 + i * 1.8, 18.4 + (i % 2) * 0.5, 0.0, 0.22 + 0.12 * (i % 3), seed=i)
puddle(-11.4, 22.2, 0.014, 0.9, seed=2)
puddle(6.4, 20.6, 0.014, 0.7, seed=5)
patch(-3.0, 22.0, 0.012, 1.5, seed=3, mat=M['sand'])
patch(8.0, 23.0, 0.012, 1.9, seed=4, mat=M['sand'], jitter=0.4)
leaf_patch(-2.0, YIN_N - 0.02, 2.4, 5.2, 2.6, n=150, seed=21, facing='y', dir=-1)
bush(-16.2, 20.8, 0.0, 0.8, seed=31, dark=True)
bush(19.0, 20.6, 0.0, 0.7, seed=32)

# ------------------------------------------------------------------ grounds + yard
# south-east yard, between the wing and the wall
crate(24.2, -16.6, 0.0, s=0.8, rot=0.2)
crate(23.2, -17.2, 0.0, s=0.6, rot=-0.4)
barrel(21.8, -16.4, 0.0, r=0.36, h=0.95)
patch(23.0, -17.0, 0.004, 2.2, seed=12, mat=M['sand'], jitter=0.35)

# outside the gate: crates on pallets, barrels, a handcart
for i, (x, y, s, r) in enumerate(((-25.6, -22.6, 1.0, 0.1), (-26.2, -21.4, 0.9, -0.2),
                                  (-24.4, -21.6, 0.8, 0.35), (-25.0, -22.1, 0.65, 0.5))):
    box(x, y, Z_STREET + 0.1, s + 0.5, s + 0.5, 0.12, M['wood_dark'], rot=r, bevel=0.02,
        name="pallet")
    crate(x, y, Z_STREET + 0.22, s=s, rot=r)
crate(-26.4, -20.6, Z_STREET + 0.1, s=0.6, rot=0.15)
barrel(-23.0, -22.9, Z_STREET, r=0.36, h=0.95)
barrel(-22.2, -22.4, Z_STREET, r=0.32, h=0.88)
barrel(-22.4, -23.3, Z_STREET, r=0.30, h=0.8)

# handcart
cart_x, cart_y = 24.0, -25.2
box(cart_x, cart_y, Z_STREET + 0.55, 2.2, 1.2, 0.16, M['wood'], rot=0.5, bevel=0.02, name="cart bed")
for sx in (-1, 1):
    for sy in (-1, 1):
        box(cart_x + sx * 0.95, cart_y + sy * 0.5, Z_STREET + 0.55, 0.14, 0.1, 0.6,
            M['wood_dark'], rot=0.5, bevel=0.01, name="cart side")
for sx in (-1, 1):
    bpy.ops.mesh.primitive_torus_add(major_segments=20, minor_segments=8,
                                     major_radius=0.46, minor_radius=0.07,
                                     location=(cart_x + sx * 0.8, cart_y - 0.35, Z_STREET + 0.5),
                                     rotation=(0, D(90), 0.5))
    w = bpy.context.object
    w.name = "cart wheel"
    w.data.materials.append(M['wood_dark'])
box(cart_x + 0.1, cart_y, Z_STREET + 0.72, 1.9, 0.12, 0.12, M['wood'], rot=0.5,
    bevel=0.01, name="cart shaft")

for i in range(12):
    rock(random.uniform(-5, 5), random.uniform(-36, -23), Z_STREET, random.uniform(0.08, 0.2), seed=500 + i)

# weeds and scrub at the edges of the street
for i in range(26):
    a = random.uniform(0, TAU)
    r = random.uniform(30, 40)
    x, y = math.cos(a) * r, math.sin(a) * r
    if y > 8:
        continue
    blob(x, y, Z_STREET + 0.02, random.uniform(0.18, 0.4), M['grass'], seed=i, squash=0.5)
for i in range(18):
    x = random.uniform(-X_OUT + 1.0, X_OUT - 1.0)
    y = random.uniform(YIN_S + 0.5, YIN_N - 0.5)
    if math.hypot(x, y) < R_PAR + 1.2:
        continue
    blob(x, y, 0.01, random.uniform(0.10, 0.24), M['leaf_dark'], seed=100 + i, squash=0.5)

# ------------------------------------------------------------------ wear and rubble
for i in range(46):
    a = random.uniform(0, TAU)
    r = random.uniform(R_IN + 0.4, R_OUT - 0.4)
    if not (D(225) <= a % TAU <= D(315)):
        continue
    rock(math.cos(a) * r, math.sin(a) * r, Z_ARENA, random.uniform(0.16, 0.34), seed=i)
for i in range(26):
    a = random.uniform(D(230), D(310))
    r = random.uniform(R_IN - 2.4, R_IN - 0.4)
    rock(math.cos(a) * r, math.sin(a) * r, Z_ARENA, random.uniform(0.12, 0.3), seed=200 + i)
for i in range(40):
    x = random.uniform(-X_IN + 0.8, X_IN - 0.8)
    y = random.uniform(YIN_S + 0.8, YIN_N - 0.8)
    if math.hypot(x, y) < R_PAR + 0.4:
        continue
    rock(x, y, 0.0, random.uniform(0.10, 0.26), seed=300 + i)
for i in range(16):
    a = random.uniform(D(225), D(315))
    r = random.uniform(R_OUT - 3.0, R_OUT - 0.6)
    if abs(math.cos(a) * r) < 3.2:
        continue
    patch(math.cos(a) * r, math.sin(a) * r, Z_ARENA + 0.004, random.uniform(0.8, 1.6),
          seed=400 + i, mat=M['sand'], jitter=0.45)
puddle(3.6, -6.4, Z_ARENA + 0.02, 1.25, seed=6)
puddle(-6.0, -4.0, Z_ARENA + 0.02, 1.0, seed=7)
puddle(-9.6, 6.8, Z_ARENA + 0.02, 0.8, seed=8)
puddle(-19.4, -3.0, 0.014, 0.9, seed=9)


# ------------------------------------------------------------------ outside the walls
# A treeline and low ground close the horizon so the precinct does not float on
# a bare plain. Kept simple: trunk plus a few canopy blobs, softened by the haze.
def far_tree(x, y, h, r, seed):
    rng = random.Random(seed)
    column(x, y, Z_STREET - 0.1, h * 0.55, r=0.18 + h * 0.018, mat=M['bark'])
    L.leaf_mass(x, y, Z_STREET + h * 0.66, r, seed=seed, mat=M['leaf_dark'], clumps=18)
    L.leaf_mass(x, y, Z_STREET + h * 0.86, r * 0.62, seed=seed + 1, mat=M['leaf'], clumps=10)

for i in range(38):
    a = D(128) + i * D(4.8) + random.uniform(-2.4, 2.4)
    rr = random.uniform(44, 92) + random.uniform(-6, 6)
    x, y = math.cos(a) * rr, math.sin(a) * rr
    if y < -26:
        continue
    far_tree(x, y, random.uniform(6.0, 11.0), random.uniform(2.4, 4.0), seed=600 + i)
    for k in range(2):
        bx = x + random.uniform(-7, 7)
        by = y + random.uniform(-7, 7)
        blob(bx, by, Z_STREET + 0.05, random.uniform(0.4, 1.2), M['leaf_dark'],
             seed=600 + i * 3 + k, squash=0.4)
for i in range(20):
    a = D(6) + i * D(7.2)
    rr = random.uniform(50, 98)
    x, y = math.cos(a) * rr, math.sin(a) * rr
    far_tree(x, y, random.uniform(5.5, 9.5), random.uniform(2.0, 3.2), seed=700 + i)

for i in range(34):
    a = random.uniform(D(-46), D(204))
    rr = random.uniform(44, 100)
    x, y = math.cos(a) * rr, math.sin(a) * rr
    if y < -26:
        continue
    blob(x, y, Z_STREET + 0.1, random.uniform(0.7, 2.2), M['leaf_dark'], seed=800 + i,
         squash=0.22, subd=2, amp=0.4)

# a low ridge of stones to the north, catching the sun
for i in range(9):
    a = D(60) + i * D(8)
    rr = random.uniform(88, 120)
    rock(math.cos(a) * rr, math.sin(a) * rr, Z_STREET - 0.4, random.uniform(3.0, 6.5), seed=900 + i)


# ------------------------------------------------------------------ planted detail
def cypress(x, y, z0, h=6.0, r=0.8, seed=1):
    column(x, y, z0, h * 0.4, r=0.16 + h * 0.012, mat=M['bark'])
    for i in range(5):
        t = i / 4
        blob(x + (random.random() - 0.5) * 0.16, y + (random.random() - 0.5) * 0.16,
             z0 + h * (0.28 + 0.62 * t), r * (1.0 - 0.52 * t),
             M['leaf_dark'] if i < 3 else M['leaf'], seed=seed * 11 + i, squash=1.25)

cypress(-16.4, 22.0, 0.0, h=6.4, r=0.95, seed=41)
cypress(19.4, 23.6, 0.0, h=5.6, r=0.8, seed=42)
cypress(-8.8, 26.4, 0.0, h=5.2, r=0.75, seed=43)
tree(28.6, 26.6, Z_STREET, h=8.0, r=2.9, seed=8)

for i in range(7):
    a = D(210) + i * D(22)
    r = random.uniform(8.6, 10.1)
    patch(math.cos(a) * r, math.sin(a) * r, Z_ARENA + 0.022,
          random.uniform(0.9, 1.9), seed=430 + i, mat=M['sand'], jitter=0.5)
for i in range(6):
    a = D(250) + i * D(13)
    patch(math.cos(a) * 10.0, math.sin(a) * 10.0, Z_ARENA + 0.023,
          random.uniform(0.6, 1.2), seed=440 + i, mat=M['sand'], jitter=0.55)

# a pair of stone benches on the arena's north side
for sx in (-1, 1):
    box(sx * 3.2, 8.0, Z_ARENA, 2.6, 0.8, 0.44, M['carved'], rot=D(90), bevel=0.03,
        name="arena bench")
    for k in (-1, 1):
        box(sx * 3.2 + k * 1.0, 8.0, Z_ARENA, 0.4, 0.9, 0.5, M['coping'], rot=D(90),
            bevel=0.02, name="bench foot")

# growth on the shade side of the wings and the north wall
leaf_patch(-20.55, 9.0, 1.5, 5.0, 2.2, n=120, seed=31, facing='x', dir=1)
leaf_patch(-20.55, 15.5, 1.6, 3.0, 2.0, n=80, seed=32, facing='x', dir=1)
leaf_patch(6.5, 27.55, 1.9, 7.0, 2.8, n=190, seed=33, facing='y', dir=-1)
leaf_patch(-14.0, 27.55, 1.8, 6.0, 2.5, n=160, seed=34, facing='y', dir=-1)
leaf_patch(-26.55, 2.0, 1.8, 5.0, 2.4, n=150, seed=35, facing='x', dir=1)

# more bustle in the garden
bush(21.0, 21.2, 0.0, 1.3, seed=61)
bush(25.2, 24.0, 0.0, 1.1, seed=62, dark=True)
bush(22.3, 26.4, 0.0, 1.4, seed=63)
urn(20.9, 19.6, 0.0, h=1.1, r=0.42)

# fallen blocks along the ring's outer foot, between the wings and the parapet
for i in range(9):
    a = D(320) + i * D(13)
    rr = random.uniform(18.5, 20.0)
    x, y = math.cos(a) * rr, math.sin(a) * rr
    if abs(x) < 3.6 and y < 0:
        continue
    box(x, y, 0.0, random.uniform(0.5, 0.9), random.uniform(0.4, 0.7), random.uniform(0.25, 0.45),
        M['wall'], rot=a, bevel=0.03, name="fallen block")

# ------------------------------------------------------------------ field
for i in range(40):
    a = random.uniform(0, TAU)
    r = random.uniform(34, 95)
    x, y = math.cos(a) * r, math.sin(a) * r
    if abs(x) < 30 and -34 < y < 30:
        continue
    blob(x, y, Z_STREET + 0.04, random.uniform(0.35, 1.1), M['grass'], seed=950 + i,
         squash=0.35, amp=0.4)
for i in range(26):
    a = random.uniform(0, TAU)
    r = random.uniform(33, 90)
    x, y = math.cos(a) * r, math.sin(a) * r
    if abs(x) < 29 and -32 < y < 29:
        continue
    rock(x, y, Z_STREET, random.uniform(0.3, 1.4), seed=980 + i)


# ------------------------------------------------------------------ yard clutter
for x, y, r in ((-19.0, 15.0, 0.0), (-18.6, 16.1, 0.3), (17.8, 15.2, 0.5),
                (18.2, -10.0, 0.2), (-18.4, -6.2, -0.2), (18.4, 3.5, 0.1)):
    crate(x, y, 0.0, s=0.62, rot=r)
for x, y in ((-19.2, -1.0), (18.0, 7.2), (-17.6, 22.2), (19.4, -12.6)):
    barrel(x, y, 0.0, r=0.34, h=0.9)
for i in range(14):
    a = random.uniform(0, TAU)
    r = random.uniform(19.2, 25.2)
    x, y = math.cos(a) * r, math.sin(a) * r
    if abs(x) < 22 and abs(y) < 18:
        continue
    rock(x, y, 0.0, random.uniform(0.12, 0.3), seed=1200 + i)
for i in range(6):
    a = random.uniform(0, TAU)
    r = random.uniform(19.5, 24.6)
    x, y = math.cos(a) * r, math.sin(a) * r
    if abs(x) < 21 and -16 < y < 18:
        continue
    puddle(x, y, 0.014, random.uniform(0.6, 1.3), seed=1300 + i)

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
mr.inputs['From Min'].default_value = -0.15
mr.inputs['From Max'].default_value = 0.85
mr.inputs['To Min'].default_value = 0.0
mr.inputs['To Max'].default_value = 1.0
wnt.links.new(sep.outputs['Z'], mr.inputs['Value'])
ramp = wnt.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.interpolation = 'B_SPLINE'
els = ramp.color_ramp.elements
els[0].position = 0.0
els[0].color = (0.58, 0.60, 0.60, 1)
els[1].position = 0.55
els[1].color = (0.46, 0.54, 0.64, 1)
e3 = els.new(1.0)
e3.color = (0.26, 0.38, 0.56, 1)
wnt.links.new(mr.outputs['Result'], ramp.inputs['Fac'])
bg = wnt.nodes.new('ShaderNodeBackground')
bg.inputs['Strength'].default_value = 0.28
wnt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
wnt.links.new(bg.outputs['Background'], wout.inputs['Surface'])

sun_data = bpy.data.lights.new("sun", 'SUN')
sun_data.energy = 7.2
sun_data.angle = D(0.7)
sun_data.color = (1.0, 0.875, 0.715)
sun = bpy.data.objects.new("sun", sun_data)
scene.collection.objects.link(sun)
sun.rotation_euler = Vector((0.66, 0.44, -0.61)).to_track_quat('-Z', 'Y').to_euler()
sun.location = (-30, -34, 44)

fill_data = bpy.data.lights.new("sky fill", 'AREA')
fill_data.energy = 115
fill_data.size = 55
fill_data.color = (0.52, 0.66, 0.92)
fill = bpy.data.objects.new("sky fill", fill_data)
scene.collection.objects.link(fill)
fill.location = (-30, 30, 34)
fill.rotation_euler = Vector((0.45, -0.5, -0.74)).to_track_quat('-Z', 'Y').to_euler()

# a warm bounce off the western paving, keeps the shaded wing from going flat
bounce_data = bpy.data.lights.new("bounce", 'AREA')
bounce_data.energy = 95
bounce_data.size = 26
bounce_data.color = (1.0, 0.86, 0.7)
bounce = bpy.data.objects.new("bounce", bounce_data)
scene.collection.objects.link(bounce)
bounce.location = (6, -18, 2.0)
bounce.rotation_euler = Vector((-0.2, 0.5, 0.84)).to_track_quat('-Z', 'Y').to_euler()

pit_data = bpy.data.lights.new("pit light", 'AREA')
pit_data.energy = 70
pit_data.size = 26
pit_data.color = (0.74, 0.82, 0.95)
pit = bpy.data.objects.new("pit light", pit_data)
scene.collection.objects.link(pit)
pit.location = (0, 2.0, 8.0)
pit.rotation_euler = (0, 0, 0)

# ------------------------------------------------------------------ cameras
def cam(name, loc, target, lens=40.0, ortho=None):
    cdat = bpy.data.cameras.new(name)
    cdat.lens = lens
    cdat.sensor_width = 36
    cdat.clip_start = 0.1
    cdat.clip_end = 400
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


cam("cam_hero", (-29.0, -58.0, 53.0), (0.5, 4.5, -0.8), lens=47.0)
cam("cam_bowl", (-6.6, 3.2, -2.25), (0.6, -13.5, -0.4), lens=19.0)
cam("cam_gate", (21.0, -49.0, 14.5), (0.0, -18.5, 2.0), lens=44.0)
cam("cam_court", (15.0, 4.5, 12.5), (23.4, 12.0, -0.2), lens=38.0)
plan = cam("cam_plan", (0, 0, 100.0), (0, 0, 0), lens=50.0, ortho=74.0)
plan.constraints.clear()
plan.rotation_euler = (0, 0, 0)
# tabletop camera: straight down, framed on the precinct. At 4096 px the ortho width
# makes one 5 ft square (1.524 m) exactly 100 px, so a grid of 100 px squares fits.
vtt = cam("cam_vtt", (0, 4.35, 100.0), (0, 4.35, 0.0), lens=50.0, ortho=62.423)
vtt.constraints.clear()
vtt.rotation_euler = (0, 0, 0)
scene.camera = bpy.data.objects["cam_hero"]

# ------------------------------------------------------------------ render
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
scene.render.film_transparent = False
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_depth = '16'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = 0.3

# depth haze, mixed from the mist pass in the compositor (free to render)
scene.view_layers[0].use_pass_mist = True
scene.world.mist_settings.start = 85.0
scene.world.mist_settings.depth = 210.0
scene.world.mist_settings.falloff = 'QUADRATIC'

use_nodes = scene.use_nodes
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
mist.inputs['To Min'].default_value = 0.0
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

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "arena-diorama.blend"))
print("SCENE_DONE objects=%d" % len(bpy.data.objects))
