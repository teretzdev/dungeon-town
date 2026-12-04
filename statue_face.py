"""Carved head for the town's founder statue.

The face is not modelled here. A real sculpted head (Lee Perry-Smith, scanned
by Infinite-Realities, CC BY 3.0) is imported as a basemesh, cut off at the
neck, scaled to the statue's skull and shaded with the limestone material.

Everything that turns a portrait head into the town's founder is built here:
the moustache and a beard of chiselled locks. The locks are anchored by ray
casting onto the real jaw, so they follow the face instead of hovering near
an approximation of it, and a thin shell sits behind them so no skin shows
through the gaps.
"""
import bpy
import bmesh
import math
import os
from mathutils import Matrix, Vector

_mass = None
_limb = None
_mat = None

_here = os.path.dirname(os.path.abspath(__file__))
HEAD_GLB = os.path.join(_here, "assets", "LeePerrySmith.glb")

# measurements in the scan's own units, taken off its vertex slices: the crown,
# the point of the chin, and the narrow band of neck above the shoulder flare
SCAN_CROWN = 7.945
SCAN_CHIN = 3.45
SCAN_CUT = 2.55

# the statue's head: crown height and chin-to-crown length, in statue units.
# The figure is modelled at human scale and doubled by the caller, so this is
# a 25 cm skull on a 2.2 unit body -- a slightly heroic head, as carved.
HEAD_CROWN = 2.160
HEAD_TALL = 0.320
SCALE = HEAD_TALL / (SCAN_CROWN - SCAN_CHIN)


def setup(mass, limb, mat):
    """Hand the scene's helpers and stone material to this module."""
    global _mass, _limb, _mat
    _mass, _limb, _mat = mass, limb, mat


def _hz(local_z):
    """Scan-local height (crown = SCAN_CROWN) to height on the statue."""
    return HEAD_CROWN - (SCAN_CROWN - local_z) * SCALE


# landmarks read off the scan, so the beard sits on the real mouth
LIP = _hz(4.72)
CHIN = _hz(3.45)
BEARD_TOP = LIP - 0.022
BEARD_TIP = CHIN - 0.235


def _lock(phase):
    """Lock cross-section: broad plateau, narrow cut between."""
    return (0.5 + 0.5 * math.cos(phase)) ** 0.45


def _mesh_obj(bm, name):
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


def _loft(rows, name, centre, closed=True, thickness=0.0):
    """Quad surface through rows of points, thickened away from `centre`."""
    bm = bmesh.new()
    grid = [[bm.verts.new(p) for p in row] for row in rows]
    n = len(rows[0])
    for i in range(len(rows) - 1):
        span = n if closed else n - 1
        for k in range(span):
            k2 = (k + 1) % n
            bm.faces.new((grid[i][k], grid[i][k2], grid[i + 1][k2], grid[i + 1][k]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    c = Vector(centre)
    score = sum((f.calc_center_median() - c).dot(f.normal) for f in bm.faces)
    if score < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)

    ob = _mesh_obj(bm, name)
    if thickness:
        sol = ob.modifiers.new("thick", 'SOLIDIFY')
        sol.thickness = thickness
        sol.offset = -1.0
    return ob


def _strand(path, widths, thicks, axis, sides=8, name="lock"):
    """One tapered lock with a squared-off, chisel-cut section.

    The section is a superellipse rather than a circle: a round tube reads as
    rope, a flattened one with a shoulder catches the light along its crest
    the way a tooled lock does.
    """
    bm = bmesh.new()
    rings = []
    n = len(path)
    for i, p in enumerate(path):
        if i == 0:
            t = path[1] - path[0]
        elif i == n - 1:
            t = path[-1] - path[-2]
        else:
            t = path[i + 1] - path[i - 1]
        t.normalize()
        rad = Vector((p.x - axis[0], p.y - axis[1], 0.0))
        if rad.length < 1e-6:
            rad = Vector((0.0, 1.0, 0.0))
        rad.normalize()
        nrm = rad - t * rad.dot(t)
        if nrm.length < 1e-5:
            nrm = Vector((0.0, 1.0, 0.0))
        nrm.normalize()
        tan = t.cross(nrm).normalized()
        ring = []
        for k in range(sides):
            a = math.tau * k / sides
            ca, sa = math.cos(a), math.sin(a)
            x = math.copysign(abs(ca) ** 0.62, ca) * widths[i]
            y = math.copysign(abs(sa) ** 0.62, sa) * thicks[i]
            ring.append(bm.verts.new(p + tan * x + nrm * y))
        rings.append(ring)
    for i in range(n - 1):
        for k in range(sides):
            j = (k + 1) % sides
            bm.faces.new((rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]))
    bm.faces.new(rings[0])
    bm.faces.new(list(reversed(rings[-1])))
    return _mesh_obj(bm, name)


def _load_scan():
    """Import the head scan, return its geometry as a bmesh in world space."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=HEAD_GLB)
    made = [o for o in bpy.data.objects if o not in before]
    src = None
    for o in made:
        if o.type == 'MESH':
            src = o
            break
    bm = bmesh.new()
    bm.from_mesh(src.data)
    bmesh.ops.transform(bm, matrix=src.matrix_world, verts=bm.verts)
    for o in made:
        bpy.data.objects.remove(o, do_unlink=True)
    return bm


def _seated_head(cx, cy, name="head"):
    """The scan, cut at the neck, scaled and set on the statue's shoulders."""
    bm = _load_scan()
    zs = [v.co.z for v in bm.verts]
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0.0, 0.0, -min(zs)))

    # the scan faces -Y; the statue looks up the square, +Y
    xf = Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Scale(SCALE, 4)
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)

    # centre the neck band on the statue's neck axis, crown at HEAD_CROWN
    cz = SCAN_CUT * SCALE
    band = [v.co for v in bm.verts if abs(v.co.z - cz) < 0.06]
    mx = (min(p.x for p in band) + max(p.x for p in band)) / 2.0
    my = (min(p.y for p in band) + max(p.y for p in band)) / 2.0
    bmesh.ops.translate(bm, verts=bm.verts,
                        vec=(cx - mx, (cy + 0.020) - my,
                             HEAD_CROWN - SCAN_CROWN * SCALE))

    # shoulders are not wanted: cut them off flat, just above the flare
    zcut = _hz(SCAN_CUT)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
                           dist=1e-5, plane_co=(0.0, 0.0, zcut),
                           plane_no=(0.0, 0.0, 1.0))
    low = [v for v in bm.verts if v.co.z < zcut - 1e-5]
    bmesh.ops.delete(bm, geom=low, context='VERTS')
    rim = [e for e in bm.edges if e.is_boundary]
    if rim:
        bmesh.ops.holes_fill(bm, edges=rim, sides=0)
    return _mesh_obj(bm, name)


def carved_head(cx, cy, z0):
    """Head, moustache and beard. Local frame: +Y is the face."""
    before = set(bpy.data.objects)
    head = _seated_head(cx, cy)

    axis = (cx, cy + 0.020)
    TH_MAX = 1.22                       # beard wraps 70 deg each side
    pts = [(v.co.x, v.co.y, v.co.z) for v in head.data.vertices]

    def surf(th, z, win=0.022, spread=0.085):
        """Skin radius at angle th and height z, read off the real surface.

        Measured as the furtherst vertex of the head within a thin band, not
        by ray casting: the cut neck is capped and a ray fired from inside the
        skull can stop on that cap before it reaches the face.
        """
        best = 0.0
        for px, py, pz in pts:
            if abs(pz - z) > win:
                continue
            dx, dy = px - axis[0], py - axis[1]
            r = math.hypot(dx, dy)
            if r < 0.055 or r > 0.28:
                continue
            da = abs((math.atan2(dx, dy) - th + math.pi) % math.tau - math.pi)
            if da < spread and r > best:
                best = r
        return best or 0.115

    def z_top(th):
        a = abs(th) / TH_MAX
        return BEARD_TOP + 0.070 * a ** 1.6 + 0.004 * math.cos(7.0 * th)

    def z_bot(th):
        a = abs(th) / TH_MAX
        ridge = _lock(11.0 * (th + 0.08 * math.sin(2.3)))
        return BEARD_TIP + 0.086 * a ** 1.5 - 0.024 * ridge

    # ------------------------------------------------------------ beard mass
    # a thin shell well behind the locks: it closes the gaps between them and
    # gives the beard a body, without ever covering a lock's crest
    cols = 41
    rows = []
    for r in range(13):
        u = r / 12.0
        row = []
        for k in range(cols):
            th = -TH_MAX + 2.0 * TH_MAX * k / (cols - 1)
            zt, zb = z_top(th), z_bot(th)
            z = zt + (zb - zt - 0.018) * u
            r0 = surf(th, zt + 0.006)
            flare = 0.030 * u ** 1.1 * (0.65 + 0.35 * math.cos(th))
            rr = r0 - 0.006 + 0.012 * u + 0.8 * flare
            row.append((axis[0] + rr * math.sin(th),
                        axis[1] + rr * math.cos(th), z))
        rows.append(row)
    _loft(rows, "beard mass", (axis[0], axis[1], LIP), closed=False,
          thickness=0.020)

    # --------------------------------------------------------------- locks
    # alternating depth and length so the surface breaks into separate locks
    nlock = 33
    for i in range(nlock):
        th = -TH_MAX + 2.0 * TH_MAX * i / (nlock - 1)
        th += 0.013 * math.sin(i * 2.7)
        zt = z_top(th) + 0.008
        zb = z_bot(th) - 0.006 - 0.026 * _lock(9.0 * th + 0.6)
        r0 = surf(th, zt)
        lean = 0.040 * math.sin(i * 1.9) + 0.022 * math.sin(i * 3.7)
        # width follows the arc between locks, so the sides of the beard do not
        # turn into planks where the head is narrower
        wid = min(0.0125, 0.80 * 2.0 * TH_MAX * r0 / (nlock - 1))
        n = 11
        path, widths, thicks = [], [], []
        for j in range(n):
            u = j / (n - 1.0)
            z = zt + (zb - zt) * u
            flare = 0.040 * u ** 1.1 * (0.65 + 0.35 * math.cos(th))
            # the lock starts inside the cheek and rises out of it: no cut end
            # the beard stands proudest at the chin and dies back toward the
            # ears, or it reads as a helmet strap rather than hair
            side = 0.55 + 0.45 * math.cos(th)
            rise = (0.014 * side + flare) * min(1.0, u / 0.16) ** 0.7
            rr = r0 - 0.014 + rise
            a = th * (1.0 - 0.10 * u) + lean * u
            path.append(Vector((axis[0] + rr * math.sin(a),
                                axis[1] + rr * math.cos(a), z)))
            # wide where it grips the jaw, chiselled to a point at the hem
            grip = 0.80 + 0.20 * min(1.0, u / 0.16)
            widths.append(wid * grip * (1.0 - 0.78 * u ** 2.2) + 0.0012)
            thicks.append(0.0085 * (wid / 0.0105) * (1.0 - 0.50 * u) + 0.0010)
        _strand(path, widths, thicks, axis)

    # ------------------------------------------------------------ moustache
    # one carved slab over the upper lip, thickest at the middle and feathered
    # to nothing at the edges so it grows out of the face rather than sitting
    # on it, with a groove or two along the sweep
    MTH = 0.43
    rows = []
    for r in range(9):
        v = -1.0 + 2.0 * r / 8.0
        row = []
        for k in range(31):
            s = k / 30.0
            th = -MTH + 2.0 * MTH * s
            a = abs(th) / MTH
            zc = LIP + 0.013 - 0.028 * a ** 1.7
            hh = 0.0135 * max(0.0, 1.0 - a ** 2.2) ** 0.55
            z = zc + v * hh
            prof = max(0.0, 1.0 - v * v) ** 0.55
            proud = 0.0062 * prof + 0.0018 * _lock(15.0 * th) * prof
            rr = surf(th, z) + proud
            row.append((axis[0] + rr * math.sin(th),
                        axis[1] + rr * math.cos(th), z))
        rows.append(row)
    _loft(rows, "moustache", (axis[0], axis[1], LIP), closed=False,
          thickness=0.004)

    # everything above was built around the statue's own base height, so the
    # head lands on the shoulders rather than at the foot of the plinth. The
    # lift goes into the mesh itself, like the body's, so the caller can scale
    # the whole monument about the plinth without leaving the head behind.
    up = Matrix.Translation((0.0, 0.0, z0))
    for ob in bpy.data.objects:
        if ob not in before and ob.type == 'MESH':
            ob.data.transform(up)
