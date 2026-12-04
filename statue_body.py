"""The founder's body: torso, legs, feet, arms, fists and cloak.

The head is a scanned portrait, so the body under it cannot be a handful of
tapered cones. Everything here is lofted from cross-sections whose radii follow
the anatomy: a waist over the hips, a rib cage above it, pectorals and a
sternum groove, thighs that swell and taper into calves, and closed fists with
knuckles, curled fingers and a thumb laid across them.

The cloak is a real sheet rather than a cone: its radius is taken from the
trunk's own surface at every point, so it wraps the carved back instead of
slicing through it, and it only flares near the plinth.

All the work is done at human scale in the statue's local frame (+Y forward,
Z up); the caller doubles it about the plinth.
"""
import bpy
import bmesh
import math
from mathutils import Matrix, Vector

TAU = math.tau

_mat = None


def setup(mat):
    global _mat
    _mat = mat


# ------------------------------------------------------------------ geometry
def _obj(bm, name):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(_mat)
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return ob


def _stitch(bm, rings):
    """Quad bands between consecutive rings of equal length."""
    for i in range(len(rings) - 1):
        a, b = rings[i], rings[i + 1]
        n = len(a)
        for k in range(n):
            j = (k + 1) % n
            bm.faces.new((a[k], a[j], b[j], b[k]))


def _frames(path, hint):
    """A stable, twist-free frame at every station of a polyline.

    The normal is carried along the path (parallel transport) instead of being
    rebuilt from a fixed up vector, so a limb that bends through a joint does
    not spin its cross-section and pinch.
    """
    n = len(path)
    tans = []
    for i in range(n):
        if i == 0:
            t = path[1] - path[0]
        elif i == n - 1:
            t = path[-1] - path[-2]
        else:
            t = path[i + 1] - path[i - 1]
        tans.append(t.normalized())

    u = hint - tans[0] * hint.dot(tans[0])
    if u.length < 1e-5:
        alt = Vector((0.0, 1.0, 0.0))
        u = alt - tans[0] * alt.dot(tans[0])
    u.normalize()
    us = [u]
    for i in range(1, n):
        a, b = tans[i - 1], tans[i]
        ax = a.cross(b)
        uu = us[-1].copy()
        if ax.length > 1e-7:
            ang = math.atan2(ax.length, a.dot(b))
            uu.rotate(Matrix.Rotation(ang, 3, ax.normalized()))
        uu -= b * uu.dot(b)
        if uu.length < 1e-6:
            uu = us[-1].copy()
        uu.normalize()
        us.append(uu)
    vs = [tans[i].cross(us[i]).normalized() for i in range(n)]
    return us, vs


def _tube(path, radii, name, sides=20, hint=Vector((1.0, 0.0, 0.0))):
    """Loft a tapered, elliptical section along a path. Radii may be (rx, ry)."""
    us, vs = _frames(path, hint)
    bm = bmesh.new()
    rings = []
    for i, p in enumerate(path):
        rr = radii[i]
        rx, ry = (rr, rr) if isinstance(rr, (int, float)) else rr
        ring = []
        for k in range(sides):
            a = TAU * k / sides
            ring.append(bm.verts.new(p + us[i] * (rx * math.cos(a))
                                     + vs[i] * (ry * math.sin(a))))
        rings.append(ring)
    _stitch(bm, rings)
    bm.faces.new(rings[0])
    bm.faces.new(list(reversed(rings[-1])))
    return _obj(bm, name)


# -------------------------------------------------------------------- torso
# half-width and half-depth of the trunk, hip to the top of the neck
TRUNK = ((0.860, 0.132, 0.088),
         (0.920, 0.174, 0.108),
         (0.990, 0.194, 0.120),
         (1.060, 0.192, 0.116),
         (1.140, 0.176, 0.106),
         (1.220, 0.196, 0.114),
         (1.300, 0.216, 0.124),
         (1.380, 0.238, 0.134),
         (1.460, 0.256, 0.144),
         (1.530, 0.244, 0.136),
         (1.600, 0.228, 0.124),
         (1.655, 0.206, 0.112),
         (1.700, 0.186, 0.104),
         (1.745, 0.150, 0.098),
         (1.790, 0.108, 0.095),
         (1.805, 0.094, 0.088))          # last ring is inside the scanned neck


def _trunk_r(z):
    """Interpolate half-width / half-depth down the trunk table."""
    if z <= TRUNK[0][0]:
        return TRUNK[0][1], TRUNK[0][2]
    for i in range(len(TRUNK) - 1):
        z0, r0, d0 = TRUNK[i]
        z1, r1, d1 = TRUNK[i + 1]
        if z <= z1:
            t = (z - z0) / (z1 - z0)
            t = t * t * (3.0 - 2.0 * t)          # smooth the levels together
            return r0 + (r1 - r0) * t, d0 + (d1 - d0) * t
    return TRUNK[-1][1], TRUNK[-1][2]


# muscle: (angle, angular width, height, height width, depth)
_MUSCLE = ((0.40, 0.32, 1.448, 0.052, 0.034),      # pectorals
           (-0.40, 0.32, 1.448, 0.052, 0.034),
           (0.30, 0.26, 1.376, 0.024, -0.012),     # crease under the pec
           (-0.30, 0.26, 1.376, 0.024, -0.012),
           (0.00, 0.080, 1.460, 0.075, -0.014),    # sternum
           (0.17, 0.09, 1.230, 0.090, 0.010),      # abdominal blocks
           (-0.17, 0.09, 1.230, 0.090, 0.010),
           (0.00, 0.075, 1.190, 0.115, -0.009),    # linea alba
           (0.64, 0.24, 1.150, 0.090, 0.010),      # obliques
           (-0.64, 0.24, 1.150, 0.090, 0.010),
           (0.00, 0.060, 1.140, 0.026, -0.008),    # navel
           (0.36, 0.10, 1.598, 0.028, -0.012),     # pit above the collarbone
           (-0.36, 0.10, 1.598, 0.028, -0.012),
           (0.36, 0.13, 1.616, 0.022, 0.009),      # collarbone ridge
           (-0.36, 0.13, 1.616, 0.022, 0.009),
           (0.66, 0.36, 1.640, 0.048, 0.020),      # trapezius rising to the neck
           (-0.66, 0.36, 1.640, 0.048, 0.020),
           (math.pi, 0.085, 1.320, 0.190, -0.013),  # spine groove
           (1.02, 0.30, 1.400, 0.100, 0.015),      # latissimus
           (-1.02, 0.30, 1.400, 0.100, 0.015),
           (0.00, 0.40, 1.120, 0.110, 0.011),      # belly
           (2.36, 0.34, 0.985, 0.070, 0.016),      # glutes
           (-2.36, 0.34, 0.985, 0.070, 0.016))


def _wrap(a):
    return (a + math.pi) % TAU - math.pi


def _trunk_xy(th, z):
    """Surface point of the trunk at angle th (+Y is 0) and height z."""
    rx, ry = _trunk_r(z)
    sn, cs = math.sin(th), math.cos(th)
    x = rx * math.copysign(abs(sn) ** 0.86, sn)
    y = ry * math.copysign(abs(cs) ** 0.86, cs)
    off = 0.0
    for m in _MUSCLE:
        da = abs(_wrap(th - m[0])) / m[1]
        dz = (z - m[2]) / m[3]
        e = da * da + dz * dz
        if e < 4.0:
            off += m[4] * math.exp(-e)
    nrm = Vector((x / (rx * rx), y / (ry * ry), 0.0))
    if nrm.length < 1e-6:
        nrm = Vector((0.0, 1.0, 0.0))
    nrm.normalize()
    return Vector((x + nrm.x * off, y + nrm.y * off))


def _torso(cx, cy, z0, name="trunk"):
    cols = 72
    levels = [0.860 + (1.805 - 0.860) * i / 47.0 for i in range(48)]
    bm = bmesh.new()
    rings = []
    for z in levels:
        ring = []
        for k in range(cols):
            th = -math.pi + TAU * k / cols          # 0 is dead ahead, +Y
            p = _trunk_xy(th, z)
            # the scanned head sits 2 cm forward of the trunk's axis; carry the
            # neck across to it so no ledge shows at the join
            dy = 0.020 * min(1.0, max(0.0, (z - 1.700) / 0.105))
            ring.append(bm.verts.new((cx + p.x, cy + p.y + dy, z0 + z)))
        rings.append(ring)
    _stitch(bm, rings)
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    return _obj(bm, name)


# --------------------------------------------------------------------- legs
def _leg(points, name):
    path = [Vector(p[0]) for p in points]
    radii = [p[1] for p in points]
    return _tube(path, radii, name, sides=24, hint=Vector((1.0, 0.0, 0.0)))


def _foot(ankle, fwd, name):
    """A planted slab of foot: heel, instep, toe box, sole flat on the plinth."""
    f = Vector((fwd[0], fwd[1], 0.0)).normalized()
    u = Vector((-f.y, f.x, 0.0))                    # across the foot
    base = Vector((ankle[0], ankle[1], 0.0))
    # (distance along the foot, half width, height of the top)
    prof = ((-0.088, 0.038, 0.092),
            (-0.062, 0.054, 0.114),
            (-0.020, 0.060, 0.110),
            (0.030, 0.062, 0.092),
            (0.090, 0.064, 0.068),
            (0.150, 0.060, 0.052),
            (0.200, 0.052, 0.042),
            (0.234, 0.038, 0.032))
    sides = 20
    bm = bmesh.new()
    rings = []
    for s, hw, top in prof:
        hh = top * 0.5
        ring = []
        for k in range(sides):
            a = TAU * k / sides
            ca, sa = math.cos(a), math.sin(a)
            dx = hw * math.copysign(abs(ca) ** 0.62, ca)
            h = hh + hh * math.copysign(abs(sa) ** 0.62, sa)
            h = max(h, 0.0)
            p = base + f * s + u * dx
            ring.append(bm.verts.new((p.x, p.y, h)))
        rings.append(ring)
    _stitch(bm, rings)
    bm.faces.new(rings[0])
    bm.faces.new(list(reversed(rings[-1])))
    return _obj(bm, name)


# --------------------------------------------------------------------- hands
def _fist(pos, axis, palm, name, size=1.12):
    """A closed hand: palm block, four curled fingers, thumb over them.

    Local frame: +Z along the forearm, +Y out of the palm, so the knuckles sit
    on the -Y side where they catch the light.
    """
    Z = Vector(axis).normalized()
    Y = Vector(palm) - Z * Vector(palm).dot(Z)
    Y.normalize()
    X = Y.cross(Z).normalized()
    Y = Z.cross(X).normalized()
    O = Vector(pos)
    S = size

    def W(x, y, z):
        return O + X * (x * S) + Y * (y * S) + Z * (z * S)

    # palm: wrist to the knuckle row, a rounded brick, deepest at the knuckles
    palm_prof = ((-0.062, 0.042, 0.030),
                 (-0.005, 0.046, 0.032),
                 (0.030, 0.052, 0.036),
                 (0.060, 0.056, 0.038),
                 (0.080, 0.054, 0.036))
    sides = 18
    bm = bmesh.new()
    rings = []
    for z, hw, hd in palm_prof:
        ring = []
        for k in range(sides):
            a = TAU * k / sides
            ca, sa = math.cos(a), math.sin(a)
            x = hw * math.copysign(abs(ca) ** 0.55, ca)
            y = hd * math.copysign(abs(sa) ** 0.55, sa)
            if y < 0:                       # the back of the hand is flatter
                y *= 0.86
            ring.append(bm.verts.new(W(x, y, z)))
        rings.append(ring)
    _stitch(bm, rings)
    bm.faces.new(rings[0])
    bm.faces.new(list(reversed(rings[-1])))
    _obj(bm, "%s palm" % name)

    # four fingers, each curled over the palm, the outer ones shorter
    extra = (0.006, 0.026, 0.018, -0.014)
    for i, dx in enumerate((-0.041, -0.014, 0.012, 0.039)):
        big = (1.0 - 0.06 * abs(i - 1.6)) * S
        g = extra[i]
        pts = ((dx * 0.94, -0.012, 0.074),
               (dx * 0.98, 0.004, 0.098),
               (dx, 0.040, 0.094),
               (dx * 0.98, 0.058, 0.064),
               (dx * 0.94, 0.052, 0.034 + g))
        rads = [0.0195 * big, 0.0175 * big, 0.0152 * big,
                0.0130 * big, 0.0100 * big]
        _tube([W(*p) for p in pts], rads, "%s finger%d" % (name, i),
              sides=10, hint=X)

    # thumb: off the side of the palm, laid across the middle joints
    tpts = ((-0.048, 0.006, 0.018),
            (-0.058, 0.030, 0.044),
            (-0.046, 0.054, 0.064),
            (-0.022, 0.064, 0.074))
    _tube([W(*p) for p in tpts], [r * S for r in (0.024, 0.022, 0.019, 0.015)],
          "%s thumb" % name, sides=10, hint=Z)


# -------------------------------------------------------------------- cloak
def cloak(cx, cy, z0, scale=1.0, name="cloak"):
    """A stone mantle off the shoulders, hem flaring clear of the striding legs.

    A sheet rather than a cone: it is kept off the body so it reads as cloth
    with a shadow behind it, and its hem stops above the ankles so the feet and
    the stride stay visible from the square.
    """
    TH = 1.30
    nx, nv = 54, 20
    bm = bmesh.new()
    rows = []
    for r in range(nv + 1):
        v = r / float(nv)
        z = 1.645 - 1.365 * v
        halfw = 0.242 + 0.250 * v ** 0.70
        halfd = 0.172 + 0.150 * v ** 0.70
        row = []
        for k in range(nx + 1):
            th = -TH + 2.0 * TH * k / nx
            fold = 0.020 * v ** 1.15 * math.sin(4.6 * th + 0.7)
            row.append(bm.verts.new((cx + (halfw + fold) * math.sin(th),
                                     cy - (halfd + fold) * math.cos(th) + 0.030,
                                     z0 + z + 0.014 * v * math.sin(1.7 * th)
                                     + 0.048 * v ** 2 * math.sin(3.1 * th + 1.2)
                                     + 0.020 * v * math.cos(6.0 * th))))
        rows.append(row)
    for j in range(len(rows) - 1):
        for i in range(nx):
            bm.faces.new((rows[j][i], rows[j][i + 1],
                          rows[j + 1][i + 1], rows[j + 1][i]))
    ob = _obj(bm, name)
    sol = ob.modifiers.new("cloth thick", 'SOLIDIFY')
    sol.thickness = 0.030 * scale
    sol.offset = -1.0
    return ob


# -------------------------------------------------------------------- figure
def figure(cx, cy, z0, scale=1.0):
    """Torso, legs, feet, arms, both fists and the mantle."""

    def P(x, y, z):
        return Vector((cx + x, cy + y, z0 + z))

    _torso(cx, cy, z0)

    # ---- left leg: planted, almost straight, carrying the weight
    _leg([(P(-0.100, 0.010, 1.040), (0.118, 0.114)),
          (P(-0.110, 0.014, 0.960), (0.117, 0.112)),
          (P(-0.119, 0.018, 0.870), (0.111, 0.106)),
          (P(-0.127, 0.022, 0.775), (0.104, 0.099)),
          (P(-0.132, 0.024, 0.700), (0.088, 0.085)),
          (P(-0.135, 0.026, 0.640), (0.079, 0.077)),
          (P(-0.137, 0.028, 0.585), (0.069, 0.069)),
          (P(-0.140, 0.032, 0.522), (0.077, 0.078)),
          (P(-0.144, 0.038, 0.445), (0.089, 0.088)),
          (P(-0.148, 0.045, 0.360), (0.074, 0.075)),
          (P(-0.152, 0.048, 0.250), (0.058, 0.060)),
          (P(-0.157, 0.055, 0.160), (0.049, 0.052)),
          (P(-0.159, 0.058, 0.100), (0.047, 0.051))], "left leg")
    _foot((cx - 0.159, cy + 0.058), (-0.10, 1.0), "left foot")

    # ---- right leg: striding forward, knee carried ahead of the hip
    _leg([(P(0.100, 0.020, 1.040), (0.118, 0.114)),
          (P(0.113, 0.055, 0.955), (0.116, 0.111)),
          (P(0.130, 0.105, 0.865), (0.110, 0.105)),
          (P(0.154, 0.155, 0.775), (0.103, 0.098)),
          (P(0.178, 0.200, 0.700), (0.087, 0.084)),
          (P(0.196, 0.232, 0.640), (0.078, 0.076)),
          (P(0.212, 0.258, 0.585), (0.068, 0.068)),
          (P(0.226, 0.280, 0.522), (0.076, 0.077)),
          (P(0.240, 0.302, 0.445), (0.088, 0.087)),
          (P(0.256, 0.325, 0.360), (0.073, 0.074)),
          (P(0.270, 0.342, 0.250), (0.057, 0.059)),
          (P(0.279, 0.357, 0.160), (0.049, 0.052)),
          (P(0.283, 0.365, 0.100), (0.047, 0.051))], "right leg")
    _foot((cx + 0.284, cy + 0.365), (0.22, 1.0), "right foot")

    # ---- arms. Left (-X) is akimbo, right (+X) is raised with a fist.
    _tube([P(-0.200, 0.004, 1.672), P(-0.244, 0.010, 1.690),
           P(-0.292, 0.022, 1.648), P(-0.342, 0.036, 1.558),
           P(-0.382, 0.046, 1.466), P(-0.408, 0.056, 1.384),
           P(-0.418, 0.062, 1.326), P(-0.402, 0.076, 1.268),
           P(-0.364, 0.096, 1.208), P(-0.306, 0.116, 1.158),
           P(-0.254, 0.130, 1.124)],
          ((0.104, 0.098), (0.110, 0.103), (0.101, 0.095), (0.094, 0.089),
           (0.087, 0.083), (0.076, 0.073), (0.065, 0.063), (0.081, 0.077),
           (0.074, 0.071), (0.060, 0.058), (0.048, 0.048)),
          "left arm", sides=22, hint=Vector((0.0, 1.0, 0.0)))
    _fist((cx - 0.216, cy + 0.146, z0 + 1.086),
          (-0.30, 0.12, -0.95), (1.0, 0.25, 0.0), "left fist")

    _tube([P(0.200, 0.004, 1.672), P(0.246, 0.012, 1.686),
           P(0.296, 0.024, 1.716), P(0.354, 0.046, 1.762),
           P(0.412, 0.072, 1.810), P(0.462, 0.102, 1.856),
           P(0.500, 0.126, 1.896), P(0.528, 0.148, 1.948),
           P(0.542, 0.170, 2.020), P(0.553, 0.187, 2.100),
           P(0.560, 0.200, 2.168)],
          ((0.104, 0.098), (0.110, 0.103), (0.101, 0.095), (0.095, 0.090),
           (0.088, 0.084), (0.079, 0.075), (0.065, 0.063), (0.081, 0.077),
           (0.074, 0.071), (0.061, 0.059), (0.049, 0.049)),
          "right arm", sides=22, hint=Vector((1.0, 0.0, 0.0)))
    _fist((cx + 0.568, cy + 0.208, z0 + 2.236),
          (0.06, 0.03, 1.0), (0.0, -1.0, 0.0), "right fist", size=1.22)

    cloak(cx, cy, z0, scale)
