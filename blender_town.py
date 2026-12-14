"""Build the town-square variant: a paved plaza with a well, houses and ruins
ringing it, and the outer ring wall with four gates.

Headless:  blender -b -P blender_build.py
Outputs:   files/dungeon-town.blend (+ renders via /tmp/town_shots.py)
"""
import bpy
import bmesh
import math
import random
import os
from mathutils import Matrix, Vector
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import statue_body  # noqa: E402
import statue_face  # noqa: E402  (the path above has to come first)

random.seed(11)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "files")
os.makedirs(OUT, exist_ok=True)

H = 3.6      # wall height
T = 0.42     # wall thickness
GAP = 1.15   # half door width

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'

# ----------------------------------------------------------------- materials
def new_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    return m, nt, out


def vertical_uv(nt, tc):
    """Brick-pattern coordinates that also work on vertical faces.

    Blender's brick texture only reads a vector's x and y, so feeding it raw
    world Position drew every mortar line vertically on any wall that runs
    along Y - whole walls came out looking like sawn timber planks. For walls
    the run along the face must be u and the height must be v; upward-facing
    coping falls back to the ground plane so it still shows stones.
    """
    sp = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Position'], sp.inputs['Vector'])
    sn = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Normal'], sn.inputs['Vector'])

    def m(op, a, b=None):
        n = nt.nodes.new('ShaderNodeMath')
        n.operation = op
        for i, s in enumerate((a, b)):
            if s is None:
                continue
            if isinstance(s, (int, float)):
                n.inputs[i].default_value = s
            else:
                nt.links.new(s, n.inputs[i])
        return n.outputs[0]

    ax = m('ABSOLUTE', sn.outputs['X'])
    ay = m('ABSOLUTE', sn.outputs['Y'])
    az = m('MAXIMUM', sn.outputs['Z'], 0.0)
    horiz = m('ADD', ax, ay)
    tot = m('ADD', m('ADD', horiz, az), 1e-4)
    u = m('DIVIDE',
          m('ADD', m('MULTIPLY', sp.outputs['X'], m('ADD', ax, az)),
            m('MULTIPLY', sp.outputs['Y'], ay)),
          tot)
    v = m('DIVIDE',
          m('ADD', m('MULTIPLY', sp.outputs['Z'], horiz),
            m('MULTIPLY', sp.outputs['Y'], az)),
          tot)
    comb = nt.nodes.new('ShaderNodeCombineXYZ')
    nt.links.new(u, comb.inputs['X'])
    nt.links.new(v, comb.inputs['Y'])
    return comb.outputs['Vector']


def stone_mat(name, c1, c2, moss=1.0, wall=True, rough=0.86, brick_scale=1.0, bricks=True,
              polar=False, up=False):
    """Weathered limestone: brick courses, pitted surface, moss mask."""
    m, nt, out = new_mat(name)
    tc = nt.nodes.new('ShaderNodeNewGeometry')

    brick = nt.nodes.new('ShaderNodeTexBrick')
    brick.offset = 0.47
    brick.offset_frequency = 2
    brick.inputs['Scale'].default_value = brick_scale
    brick.inputs['Mortar Size'].default_value = 0.014
    brick.inputs['Mortar Smooth'].default_value = 0.4
    brick.inputs['Brick Width'].default_value = 0.62
    brick.inputs['Row Height'].default_value = 0.24
    brick.inputs['Color1'].default_value = c1
    brick.inputs['Color2'].default_value = c2
    brick.inputs['Mortar'].default_value = (0.018, 0.016, 0.014, 1)
    if polar:
        # round walls: courses must wrap the drum. Projecting the planar brick
        # pattern onto a curve turns every mortar line into a vertical stave,
        # which is what made the towers look like timber. Map (angle*radius, z).
        sp = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['Position'], sp.inputs['Vector'])
        ang = nt.nodes.new('ShaderNodeMath')
        ang.operation = 'ARCTAN2'
        nt.links.new(sp.outputs['Y'], ang.inputs[0])
        nt.links.new(sp.outputs['X'], ang.inputs[1])
        sq = nt.nodes.new('ShaderNodeMath')
        sq.operation = 'ADD'
        for k, s in ((0, 'X'), (1, 'X')):
            mm = nt.nodes.new('ShaderNodeMath')
            mm.operation = 'MULTIPLY'
            nt.links.new(sp.outputs[s], mm.inputs[0])
            nt.links.new(sp.outputs[s], mm.inputs[1])
            nt.links.new(mm.outputs['Value'], sq.inputs[k])
        rad = nt.nodes.new('ShaderNodeMath')
        rad.operation = 'SQRT'
        nt.links.new(sq.outputs['Value'], rad.inputs[0])
        arc = nt.nodes.new('ShaderNodeMath')
        arc.operation = 'MULTIPLY'
        nt.links.new(ang.outputs['Value'], arc.inputs[0])
        nt.links.new(rad.outputs['Value'], arc.inputs[1])
        comb = nt.nodes.new('ShaderNodeCombineXYZ')
        nt.links.new(arc.outputs['Value'], comb.inputs['X'])
        nt.links.new(sp.outputs['Z'], comb.inputs['Y'])
        nt.links.new(comb.outputs['Vector'], brick.inputs['Vector'])
    elif up:
        # paving: the courses lie in the XY plane, so Position is already right
        nt.links.new(tc.outputs['Position'], brick.inputs['Vector'])
    else:
        nt.links.new(vertical_uv(nt, tc), brick.inputs['Vector'])

    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = 0.0
    if bricks:
        nt.links.new(brick.outputs['Color'], bsdf.inputs['Base Color'])
    else:
        # carved stones carry their own joints: no painted courses on top
        mottle = nt.nodes.new('ShaderNodeMixRGB')
        mottle.blend_type = 'MIX'
        mottle.inputs['Color1'].default_value = c1
        mottle.inputs['Color2'].default_value = c2
        mtex = nt.nodes.new('ShaderNodeTexNoise')
        mtex.inputs['Scale'].default_value = 3.2
        mtex.inputs['Detail'].default_value = 8.0
        mtex.inputs['Roughness'].default_value = 0.7
        nt.links.new(tc.outputs['Position'], mtex.inputs['Vector'])
        nt.links.new(mtex.outputs['Fac'], mottle.inputs['Fac'])
        nt.links.new(mottle.outputs['Color'], bsdf.inputs['Base Color'])

    # pitting + grain
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 22.0
    noise.inputs['Detail'].default_value = 8.0
    noise.inputs['Roughness'].default_value = 0.65
    nt.links.new(tc.outputs['Position'], noise.inputs['Vector'])

    voro = nt.nodes.new('ShaderNodeTexVoronoi')
    voro.inputs['Scale'].default_value = 34.0
    nt.links.new(tc.outputs['Position'], voro.inputs['Vector'])

    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.7
    bump.inputs['Distance'].default_value = 0.06
    nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])

    # moss shader
    moss_bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    moss_bsdf.inputs['Base Color'].default_value = (0.048, 0.082, 0.028, 1)
    moss_bsdf.inputs['Roughness'].default_value = 1.0
    moss_bsdf.inputs['Normal'].default_value = (0, 0, 1)

    n2 = nt.nodes.new('ShaderNodeTexNoise')
    n2.inputs['Scale'].default_value = 1.35
    n2.inputs['Detail'].default_value = 7.0
    n2.inputs['Roughness'].default_value = 0.7
    nt.links.new(tc.outputs['Position'], n2.inputs['Vector'])

    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.46
    ramp.color_ramp.elements[1].position = 0.62
    nt.links.new(n2.outputs['Fac'], ramp.inputs['Fac'])

    factor = ramp.outputs['Color']

    if wall:
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['Position'], sep.inputs['Vector'])
        mr = nt.nodes.new('ShaderNodeMapRange')
        mr.inputs['From Min'].default_value = 0.0
        mr.inputs['From Max'].default_value = 2.0
        mr.inputs['To Min'].default_value = 1.0
        mr.inputs['To Max'].default_value = 0.0
        nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
        mul = nt.nodes.new('ShaderNodeMath')
        mul.operation = 'MULTIPLY'
        nt.links.new(factor, mul.inputs[0])
        nt.links.new(mr.outputs['Result'], mul.inputs[1])
        factor = mul.outputs[0]

    if moss <= 0.01:
        amt = None
    else:
        amt = nt.nodes.new('ShaderNodeMath')
        amt.operation = 'MULTIPLY'
        nt.links.new(factor, amt.inputs[0])
        amt.inputs[1].default_value = moss

    mix = nt.nodes.new('ShaderNodeMixShader')
    if amt is None:
        mix.inputs[0].default_value = 0.0
    else:
        nt.links.new(amt.outputs[0], mix.inputs[0])
    nt.links.new(bsdf.outputs['BSDF'], mix.inputs[1])
    nt.links.new(moss_bsdf.outputs['BSDF'], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])
    return m


def simple_mat(name, color, rough=0.9, metal=0.0, emit=None, emit_strength=0.0):
    m, nt, out = new_mat(name)
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value = color
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = emit
        b.inputs['Emission Strength'].default_value = emit_strength
    nt.links.new(b.outputs['BSDF'], out.inputs['Surface'])
    return m


def textured_mat(name, c1, c2, scale=2.4, rough=0.92, metal=0.0, bump=0.3,
                 bump_scale=26.0, bump_dist=0.03, stretch=None, sheen=0.0):
    """Prop material with real surface variation.

    Every rug, moss bed, pool, bronze inlay and plank used to be a Principled
    node with one flat base colour. Under a key light that shades like moulded
    plastic, which is exactly how they read. Give each one mottled colour, a
    bump map and (for cloth) sheen instead.
    """
    m, nt, out = new_mat(name)
    tc = nt.nodes.new('ShaderNodeNewGeometry')
    pos = tc.outputs['Position']

    coord = pos
    if stretch:
        mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = stretch
        nt.links.new(pos, mp.inputs['Vector'])
        coord = mp.outputs['Vector']

    cn = nt.nodes.new('ShaderNodeTexNoise')
    cn.inputs['Scale'].default_value = scale
    cn.inputs['Detail'].default_value = 9.0
    cn.inputs['Roughness'].default_value = 0.65
    nt.links.new(coord, cn.inputs['Vector'])

    mix = nt.nodes.new('ShaderNodeMixRGB')
    mix.blend_type = 'MIX'
    mix.inputs['Color1'].default_value = c1
    mix.inputs['Color2'].default_value = c2
    nt.links.new(cn.outputs['Fac'], mix.inputs['Fac'])

    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    nt.links.new(mix.outputs['Color'], bsdf.inputs['Base Color'])
    if sheen > 0:
        if 'Sheen Weight' in bsdf.inputs:
            bsdf.inputs['Sheen Weight'].default_value = sheen
        if 'Sheen Roughness' in bsdf.inputs:
            bsdf.inputs['Sheen Roughness'].default_value = 0.55
        if 'Sheen Tint' in bsdf.inputs:
            bsdf.inputs['Sheen Tint'].default_value = (0.7, 0.75, 0.8, 1)

    if bump > 0:
        bn = nt.nodes.new('ShaderNodeTexNoise')
        bn.inputs['Scale'].default_value = bump_scale
        bn.inputs['Detail'].default_value = 6.0
        bn.inputs['Roughness'].default_value = 0.6
        nt.links.new(coord, bn.inputs['Vector'])
        bmp = nt.nodes.new('ShaderNodeBump')
        bmp.inputs['Strength'].default_value = bump
        bmp.inputs['Distance'].default_value = bump_dist
        nt.links.new(bn.outputs['Fac'], bmp.inputs['Height'])
        nt.links.new(bmp.outputs['Normal'], bsdf.inputs['Normal'])

    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return m


def rock_mat():
    """Cracked granite with moss creeping over the upward faces."""
    m, nt, out = new_mat("rock")
    tc = nt.nodes.new('ShaderNodeNewGeometry')
    pos = tc.outputs['Position']

    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 1.1
    n.inputs['Detail'].default_value = 10.0
    n.inputs['Roughness'].default_value = 0.7
    nt.links.new(pos, n.inputs['Vector'])

    mix = nt.nodes.new('ShaderNodeMixRGB')
    mix.inputs['Color1'].default_value = (0.044, 0.042, 0.039, 1)
    mix.inputs['Color2'].default_value = (0.132, 0.128, 0.119, 1)
    nt.links.new(n.outputs['Fac'], mix.inputs['Fac'])

    vor = nt.nodes.new('ShaderNodeTexVoronoi')
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs['Scale'].default_value = 2.2
    nt.links.new(pos, vor.inputs['Vector'])

    crack = nt.nodes.new('ShaderNodeMapRange')
    crack.inputs['From Min'].default_value = 0.0
    crack.inputs['From Max'].default_value = 0.05
    crack.inputs['To Min'].default_value = 0.4
    crack.inputs['To Max'].default_value = 1.0
    nt.links.new(vor.outputs['Distance'], crack.inputs['Value'])

    shade = nt.nodes.new('ShaderNodeMixRGB')
    shade.blend_type = 'MULTIPLY'
    shade.inputs['Fac'].default_value = 1.0
    nt.links.new(mix.outputs['Color'], shade.inputs['Color1'])
    nt.links.new(crack.outputs['Result'], shade.inputs['Color2'])

    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = 0.88
    nt.links.new(shade.outputs['Color'], bsdf.inputs['Base Color'])

    bn = nt.nodes.new('ShaderNodeTexNoise')
    bn.inputs['Scale'].default_value = 6.5
    bn.inputs['Detail'].default_value = 12.0
    bn.inputs['Roughness'].default_value = 0.75
    nt.links.new(pos, bn.inputs['Vector'])
    bmp = nt.nodes.new('ShaderNodeBump')
    bmp.inputs['Strength'].default_value = 0.9
    bmp.inputs['Distance'].default_value = 0.12
    nt.links.new(bn.outputs['Fac'], bmp.inputs['Height'])
    nt.links.new(bmp.outputs['Normal'], bsdf.inputs['Normal'])

    sn = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Normal'], sn.inputs['Vector'])
    upf = nt.nodes.new('ShaderNodeMapRange')
    upf.inputs['From Min'].default_value = 0.35
    upf.inputs['From Max'].default_value = 0.85
    upf.inputs['To Min'].default_value = 0.0
    upf.inputs['To Max'].default_value = 1.0
    nt.links.new(sn.outputs['Z'], upf.inputs['Value'])

    clump = nt.nodes.new('ShaderNodeTexNoise')
    clump.inputs['Scale'].default_value = 1.9
    clump.inputs['Detail'].default_value = 7.0
    nt.links.new(pos, clump.inputs['Vector'])
    cmr = nt.nodes.new('ShaderNodeMapRange')
    cmr.inputs['From Min'].default_value = 0.42
    cmr.inputs['From Max'].default_value = 0.66
    nt.links.new(clump.outputs['Fac'], cmr.inputs['Value'])

    fac = nt.nodes.new('ShaderNodeMath')
    fac.operation = 'MULTIPLY'
    nt.links.new(upf.outputs['Result'], fac.inputs[0])
    nt.links.new(cmr.outputs['Result'], fac.inputs[1])

    moss_bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    moss_bsdf.inputs['Base Color'].default_value = (0.040, 0.070, 0.026, 1)
    moss_bsdf.inputs['Roughness'].default_value = 1.0

    mixs = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(fac.outputs[0], mixs.inputs[0])
    nt.links.new(bsdf.outputs['BSDF'], mixs.inputs[1])
    nt.links.new(moss_bsdf.outputs['BSDF'], mixs.inputs[2])
    nt.links.new(mixs.outputs[0], out.inputs['Surface'])
    return m


def ground_mat():
    """Open island rock: mottled stone with moss, no paving courses."""
    m, nt, out = new_mat("ground")
    tc = nt.nodes.new('ShaderNodeNewGeometry')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 0.32
    n.inputs['Detail'].default_value = 9.0
    n.inputs['Roughness'].default_value = 0.65
    nt.links.new(tc.outputs['Position'], n.inputs['Vector'])

    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.34
    ramp.color_ramp.elements[1].position = 0.72
    ramp.color_ramp.elements[0].color = (0.085, 0.082, 0.075, 1)
    ramp.color_ramp.elements[1].color = (0.20, 0.195, 0.18, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])

    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = 0.97
    nt.links.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])

    vor = nt.nodes.new('ShaderNodeTexVoronoi')
    vor.inputs['Scale'].default_value = 2.2
    nt.links.new(tc.outputs['Position'], vor.inputs['Vector'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.5
    bump.inputs['Distance'].default_value = 0.15
    nt.links.new(vor.outputs['Distance'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])

    moss_bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    moss_bsdf.inputs['Base Color'].default_value = (0.042, 0.075, 0.025, 1)
    moss_bsdf.inputs['Roughness'].default_value = 1.0

    n2 = nt.nodes.new('ShaderNodeTexNoise')
    n2.inputs['Scale'].default_value = 0.75
    n2.inputs['Detail'].default_value = 8.0
    nt.links.new(tc.outputs['Position'], n2.inputs['Vector'])
    ramp2 = nt.nodes.new('ShaderNodeValToRGB')
    ramp2.color_ramp.elements[0].position = 0.5
    ramp2.color_ramp.elements[1].position = 0.66
    nt.links.new(n2.outputs['Fac'], ramp2.inputs['Fac'])

    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(ramp2.outputs['Color'], mix.inputs[0])
    nt.links.new(bsdf.outputs['BSDF'], mix.inputs[1])
    nt.links.new(moss_bsdf.outputs['BSDF'], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])
    return m


# once the mortar lines stopped hiding the stone, these had to come down: at
# the old values the walls rendered as chalk-white plaster in daylight
MAT_WALL = stone_mat("limestone", (0.148, 0.133, 0.112, 1), (0.080, 0.071, 0.060, 1), moss=1.0, wall=True)
MAT_HERO = stone_mat("hero stone", (0.172, 0.155, 0.132, 1), (0.086, 0.077, 0.065, 1),
                     moss=0.8, wall=True, bricks=False)
MAT_TOWER = stone_mat("tower stone", (0.160, 0.143, 0.120, 1), (0.086, 0.077, 0.065, 1),
                     moss=1.0, wall=True, polar=True)
MAT_FLOOR = stone_mat("floor", (0.126, 0.115, 0.097, 1), (0.094, 0.086, 0.074, 1),
                      moss=0.65, wall=False, brick_scale=1.6, up=True)
# the statue is carved from a paler block than the walls so the monument reads
# against the dark square, but it weathers like everything else
MAT_STATUE = stone_mat("statue stone", (0.250, 0.236, 0.212, 1), (0.132, 0.123, 0.107, 1),
                       moss=0.3, wall=False, bricks=False, rough=0.72)
# a carved figure is dressed smoother than the walls it stands among: the wall
# pitting reads as coarse granite at arm's length and softens the features
for _n in MAT_STATUE.node_tree.nodes:
    if _n.type == 'BUMP':
        _n.inputs['Strength'].default_value = 0.26
        _n.inputs['Distance'].default_value = 0.022
# rooftops: wet slate slabs laid in courses, cooler than the limestone so the
# houses read against the paving. The same moss shader creeps up the pitches.
MAT_ROOF = stone_mat("roof slate", (0.066, 0.072, 0.080, 1), (0.033, 0.036, 0.042, 1),
                     moss=0.45, wall=False, brick_scale=1.8, rough=0.74)
MAT_ROCK = rock_mat()
MAT_GROUND = ground_mat()
# turf, wool, water, bronze and timber: textured, never one flat colour
MAT_MOSS = textured_mat("mossbed", (0.020, 0.038, 0.011, 1), (0.112, 0.148, 0.050, 1),
                        scale=4.5, rough=1.0, bump=1.0, bump_scale=22.0, bump_dist=0.09,
                        sheen=0.5)
MAT_WATER = textured_mat("water", (0.008, 0.024, 0.026, 1), (0.018, 0.046, 0.042, 1),
                         scale=3.0, rough=0.045, bump=0.35, bump_scale=4.5, bump_dist=0.06)
MAT_CARPET = textured_mat("carpet", (0.010, 0.017, 0.042, 1), (0.026, 0.038, 0.072, 1),
                          scale=0.8, rough=0.97, bump=0.55, bump_scale=16.0, bump_dist=0.045,
                          sheen=0.5)
MAT_GOLD = textured_mat("bronze", (0.24, 0.155, 0.055, 1), (0.085, 0.052, 0.018, 1),
                        scale=2.6, rough=0.68, metal=0.6, bump=0.8, bump_scale=14.0,
                        bump_dist=0.04)
MAT_WOOD = textured_mat("wood", (0.022, 0.013, 0.007, 1), (0.135, 0.082, 0.042, 1),
                        scale=1.3, rough=0.82, bump=0.45, bump_scale=12.0,
                        bump_dist=0.02, stretch=(0.7, 3.5, 3.5))
MAT_DARK = simple_mat("iron", (0.03, 0.03, 0.032, 1), 0.5, 0.8)
MAT_FLAME = simple_mat("flame", (1.0, 0.5, 0.12, 1), 0.5, 0.0,
                       emit=(1.0, 0.42, 0.08, 1), emit_strength=13.0)

# displacement fields shared by every wall: broad erosion + pitting
TEX_ERODE = bpy.data.textures.new("erode", 'CLOUDS')
TEX_ERODE.noise_scale = 2.6
TEX_ERODE.noise_depth = 2
TEX_ERODE.noise_basis = 'BLENDER_ORIGINAL'

TEX_CHIPS = bpy.data.textures.new("chips", 'VORONOI')
TEX_CHIPS.noise_scale = 0.22
TEX_CHIPS.distance_metric = 'DISTANCE'
TEX_CHIPS.noise_intensity = 1.0

TEX_ROCK = bpy.data.textures.new("boulders", 'CLOUDS')
TEX_ROCK.noise_scale = 0.85
TEX_ROCK.noise_depth = 4

# ----------------------------------------------------------------- geometry
def sub_levels(sx, sy, sz):
    """Subdivision density: roughly one vertex every 0.6 m, capped for memory."""
    big = max(sx, sy, sz)
    return max(1, min(5, int(round(math.log2(max(big, 0.45) / 0.45)))))


def cube(x, y, z0, sx, sy, sz, mat, bevel=0.035, rot=0.0, name="part", disp=1.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z0 + sz / 2))
    ob = bpy.context.object
    ob.name = name
    ob.scale = (sx, sy, sz)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(mat)
    if rot:
        ob.rotation_euler = (0, 0, rot)
    if bevel:
        md = ob.modifiers.new("bevel", 'BEVEL')
        md.width = bevel
        md.segments = 2
        md.limit_method = 'ANGLE'
        md.angle_limit = math.radians(35)

    # real displaced stone: subdivide, then push vertices with two noise fields.
    # GLOBAL coordinates keep the erosion continuous across neighbouring blocks.
    if disp > 0:
        sub = ob.modifiers.new("subd", 'SUBSURF')
        sub.subdivision_type = 'SIMPLE'
        lv = sub_levels(sx, sy, sz)
        sub.levels = lv
        sub.render_levels = lv

        d1 = ob.modifiers.new("erode", 'DISPLACE')
        d1.texture = TEX_ERODE
        d1.texture_coords = 'GLOBAL'
        d1.direction = 'NORMAL'
        d1.strength = 0.065 * disp
        d1.mid_level = 0.5

        d2 = ob.modifiers.new("chips", 'DISPLACE')
        d2.texture = TEX_CHIPS
        d2.texture_coords = 'GLOBAL'
        d2.direction = 'NORMAL'
        d2.strength = -0.045 * disp
        d2.mid_level = 0.52
    return ob


def slab(cx, cy, w, d, mat=None):
    return cube(cx, cy, -0.16, w, d, 0.16, mat or MAT_FLOOR, bevel=0.02, disp=0.35)


def wall(x1, y1, x2, y2, h=H, t=T, mat=None):
    dx, dy = x2 - x1, y2 - y1
    L = math.hypot(dx, dy)
    if L < 0.05:
        return None
    return cube((x1 + x2) / 2, (y1 + y2) / 2, 0, L, t, h,
                mat or MAT_WALL, bevel=0.028, rot=math.atan2(dy, dx))


def wall_x(x1, x2, y, gap=None, h=H):
    if not gap:
        return wall(x1, y, x2, y, h)
    wall(x1, y, gap[0], y, h)
    wall(gap[1], y, x2, y, h)


def wall_y(y1, y2, x, gap=None, h=H):
    if not gap:
        return wall(x, y1, x, y2, h)
    wall(x, y1, x, gap[0], h)
    wall(x, gap[1], x, y2, h)


def room(cx, cy, w, d, doors="", h=H):
    slab(cx, cy, w, d)
    x1, x2 = cx - w / 2, cx + w / 2
    y1, y2 = cy - d / 2, cy + d / 2
    wall_x(x1, x2, y1, (cx - GAP, cx + GAP) if 'n' in doors else None, h)
    wall_x(x1, x2, y2, (cx - GAP, cx + GAP) if 's' in doors else None, h)
    wall_y(y1, y2, x1, (cy - GAP, cy + GAP) if 'w' in doors else None, h)
    wall_y(y1, y2, x2, (cy - GAP, cy + GAP) if 'e' in doors else None, h)


def disc(cx, cy, r, mat=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=0.2, location=(cx, cy, -0.1))
    ob = bpy.context.object
    ob.data.materials.append(mat or MAT_FLOOR)
    return ob


def ring_wall(cx, cy, r, openings, gap_a, h=H, t=T, mat=None, nseg=120, name="round wall"):
    """One continuous curved wall mesh.

    Building a round wall out of straight blocks leaves flat staves that read
    as timber; a single curved strip shades as masonry should.
    """
    import bmesh

    def covered(a):
        return any(abs(math.atan2(math.sin(a - o), math.cos(a - o))) < gap_a for o in openings)

    angs = [(i / nseg) * math.tau for i in range(nseg + 1)]
    runs, cur = [], []
    for i in range(nseg):
        if covered((angs[i] + angs[i + 1]) / 2):
            if cur:
                runs.append(cur)
                cur = []
        else:
            cur.append(i)
    if cur:
        runs.append(cur)

    ro, ri = r + t / 2, r - t / 2
    for run in runs:
        bm = bmesh.new()
        vo0, vi0, vo1, vi1 = [], [], [], []
        for i in range(run[0], run[-1] + 2):
            a = angs[i]
            ca, sa = math.cos(a), math.sin(a)
            vo0.append(bm.verts.new((cx + ca * ro, cy + sa * ro, 0)))
            vi0.append(bm.verts.new((cx + ca * ri, cy + sa * ri, 0)))
            vo1.append(bm.verts.new((cx + ca * ro, cy + sa * ro, h)))
            vi1.append(bm.verts.new((cx + ca * ri, cy + sa * ri, h)))
        for k in range(len(vo0) - 1):
            bm.faces.new((vo0[k], vo0[k + 1], vo1[k + 1], vo1[k]))
            bm.faces.new((vi0[k + 1], vi0[k], vi1[k], vi1[k + 1]))
            bm.faces.new((vo1[k], vo1[k + 1], vi1[k + 1], vi1[k]))
            bm.faces.new((vi0[k], vi0[k + 1], vo0[k + 1], vo0[k]))
        bm.faces.new((vo0[0], vi0[0], vi1[0], vo1[0]))
        bm.faces.new((vi0[-1], vo0[-1], vo1[-1], vi1[-1]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        for p in me.polygons:
            p.use_smooth = True
        me.materials.append(mat or MAT_WALL)
        ob = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(ob)
        sub = ob.modifiers.new("subd", 'SUBSURF')
        sub.subdivision_type = 'SIMPLE'
        sub.levels = 1
        sub.render_levels = 1
        d1 = ob.modifiers.new("erode", 'DISPLACE')
        d1.texture = TEX_ERODE
        d1.texture_coords = 'GLOBAL'
        d1.direction = 'NORMAL'
        d1.strength = 0.075
        d2 = ob.modifiers.new("chips", 'DISPLACE')
        d2.texture = TEX_CHIPS
        d2.texture_coords = 'GLOBAL'
        d2.direction = 'NORMAL'
        d2.strength = -0.035
        d2.mid_level = 0.52
        es = ob.modifiers.new("keep edges", 'EDGE_SPLIT')
        es.split_angle = math.radians(40)


def ring(cx, cy, r, n, openings, gap_a, h=H, t=T, mat=MAT_TOWER):
    return ring_wall(cx, cy, r, openings, gap_a, h, t, mat=mat, nseg=max(80, n * 3))


# --------------------------------------------- carved hero masonry (by hand)
# The four hero walls are not noise-displaced: they are laid stone by stone,
# each block cut, tilted, pushed proud or recessed, with stones knocked out of
# the crown, so the chips have real sharp edges instead of soft noise.
def _stone(bm, c, rot, size):
    from mathutils import Matrix
    M = (Matrix.Translation(c) @ rot @
         Matrix.Diagonal((size[0], size[1], size[2], 1.0)))
    bmesh.ops.create_cube(bm, size=1.0, matrix=M)


def _finish_stones(bm, name, mat):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    # chamfer every stone edge: the chips catch light instead of reading flat
    bev = ob.modifiers.new("chip edge", 'BEVEL')
    bev.width = 0.018
    bev.segments = 1
    bev.limit_method = 'ANGLE'
    bev.angle_limit = math.radians(25)
    bev.use_clamp_overlap = True
    return ob


def hero_stone_wall(p0, p1, h=H, t=T, mat=None, name="hero wall", rubble=0.2):
    from mathutils import Matrix, Vector
    mat = mat or MAT_HERO
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    L = math.hypot(dx, dy)
    if L < 0.2:
        return None
    d = Vector((dx / L, dy / L, 0.0))
    n = Vector((-d.y, d.x, 0.0))
    base = Vector((p0[0], p0[1], 0.0))
    ang = math.atan2(dy, dx)

    # recessed core: the missing stones show rubble behind them, never daylight
    cube(base.x + dx / 2, base.y + dy / 2, 0.0, L, t * 0.6, h - 0.06, mat,
         bevel=0.03, rot=ang, name=name + " core", disp=0.45)

    bm = bmesh.new()
    z = 0.02
    while z < h - 0.22:
        bh = min(random.uniform(0.20, 0.46), h - z)
        u = -random.uniform(0.0, 0.34)
        while u < L:
            bl = random.uniform(0.42, 1.05)
            u0, u1 = max(u, 0.0), min(u + bl, L)
            if u1 - u0 > 0.17:
                top = z + bh > h - 0.30
                missing = random.random() < (rubble if z > h * 0.42 else rubble * 0.2)
                if not missing:
                    sh = bh * random.uniform(0.88, 1.02)
                    if top:
                        sh *= random.uniform(0.5, 1.0)       # jagged crest
                    off = random.uniform(-0.09, 0.11)
                    c = base + d * ((u0 + u1) / 2) + n * off
                    c.z = z + sh / 2
                    rot = (Matrix.Rotation(ang + random.uniform(-0.04, 0.04), 4, 'Z') @
                           Matrix.Rotation(random.uniform(-0.035, 0.035), 4, 'X'))
                    _stone(bm, c, rot, ((u1 - u0) - 0.028,
                                        t * random.uniform(0.88, 1.22), sh))
            u += bl
        z += bh
    return _finish_stones(bm, name, mat)


def hero_stone_arc(cx, cy, r, a0, a1, h=H, t=T, mat=None, name="hero arc", rubble=0.2):
    from mathutils import Matrix, Vector
    mat = mat or MAT_HERO
    span = a1 - a0

    # core ring, then voussoir-like blocks around it
    segs = max(3, int(abs(span) * r / 0.85))
    for i in range(segs):
        t0 = a0 + span * i / segs
        t1 = a0 + span * (i + 1) / segs
        wall(cx + math.cos(t0) * r, cy + math.sin(t0) * r,
             cx + math.cos(t1) * r, cy + math.sin(t1) * r, h - 0.06, t * 0.6, mat)

    bm = bmesh.new()
    z = 0.02
    while z < h - 0.22:
        bh = min(random.uniform(0.20, 0.46), h - z)
        count = max(3, int(abs(span) * r / 0.60))
        for i in range(count):
            tm = a0 + span * (i + 0.5) / count
            dl = abs(span) / count * r
            top = z + bh > h - 0.30
            missing = random.random() < (rubble if z > h * 0.42 else rubble * 0.2)
            if missing:
                continue
            sh = bh * random.uniform(0.88, 1.02)
            if top:
                sh *= random.uniform(0.5, 1.0)
            rr = r + random.uniform(-0.09, 0.11)
            c = Vector((cx + math.cos(tm) * rr, cy + math.sin(tm) * rr, z + sh / 2))
            rot = (Matrix.Rotation(tm + math.pi / 2 + random.uniform(-0.035, 0.035), 4, 'Z') @
                   Matrix.Rotation(random.uniform(-0.035, 0.035), 4, 'X'))
            _stone(bm, c, rot, (dl * random.uniform(0.85, 0.97),
                                t * random.uniform(0.88, 1.2), sh))
        z += bh
    return _finish_stones(bm, name, mat)


def _apse_hero():
    cx, cy, r = -1.4, -20.3, 3.5
    gap = 0.30
    start = math.pi / 2 + gap
    span = math.tau - 2 * gap
    hero_stone_arc(cx, cy, r, start, start + span / 2, name="apse west arc")
    hero_stone_arc(cx, cy, r, start + span / 2, start + span, name="apse east arc")


def tower(cx, cy, r, h, openings=(), gap_a=0.26):
    disc(cx, cy, r)
    ring(cx, cy, r, max(40, int(r * 8)), openings, gap_a, h, 0.5, MAT_TOWER)


def column(x, y, h=H):
    """Column built from stacked drums: one smooth tube reads as a plastic post."""
    cube(x, y, 0.0, 1.24, 1.24, 0.30, MAT_FLOOR, bevel=0.03)
    z0, z1 = 0.30, h - 0.28
    n = 6
    dh = (z1 - z0) / n
    for i in range(n):
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=28, radius=0.34 + random.uniform(-0.012, 0.012),
            depth=dh * 0.94, location=(x, y, z0 + dh * (i + 0.5)))
        shaft = bpy.context.object
        shaft.rotation_euler = (0, 0, random.random() * 3)
        # polar coursing: the wall shader maps a curved drum to one flat colour
        shaft.data.materials.append(MAT_TOWER)
        for p in shaft.data.polygons:
            p.use_smooth = True
        es = shaft.modifiers.new("keep edges", 'EDGE_SPLIT')
        es.split_angle = math.radians(40)
    cube(x, y, h - 0.28, 1.24, 1.24, 0.28, MAT_FLOOR, bevel=0.03)
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.62, depth=0.28, location=(x, y, h - 0.14))
    bpy.context.object.data.materials.append(MAT_FLOOR)


def steps_cyl(cx, cy, r, sh, n):
    for i in range(n):
        rr = r - i * 0.55
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=rr, depth=sh,
                                            location=(cx, cy, sh / 2 + i * sh))
        bpy.context.object.data.materials.append(MAT_FLOOR)


def stair(cx, cy0, width, n, dz=0.28, depth=1.05):
    for i in range(n):
        cube(cx, cy0 + i * depth, -0.35 - i * dz, width, depth, 0.7 - i * dz * 0.15, MAT_FLOOR, bevel=0.02)


def rock(x, y, s):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=s, location=(x, y, s * 0.18))
    ob = bpy.context.object
    ob.scale = (1.0 + random.uniform(-0.3, 0.4), 1.0 + random.uniform(-0.3, 0.4),
                0.72 + random.uniform(-0.22, 0.32))
    ob.rotation_euler = (random.random(), random.random(), random.random() * 3)
    ob.data.materials.append(MAT_ROCK)
    # break the silhouette: an undisplaced sphere reads as a lump of clay
    d1 = ob.modifiers.new("erode", 'DISPLACE')
    d1.texture = TEX_ROCK
    d1.texture_coords = 'GLOBAL'
    d1.direction = 'NORMAL'
    d1.strength = 0.40 * s
    d2 = ob.modifiers.new("chips", 'DISPLACE')
    d2.texture = TEX_CHIPS
    d2.texture_coords = 'GLOBAL'
    d2.direction = 'NORMAL'
    d2.strength = -0.24 * s
    for p in ob.data.polygons:
        p.use_smooth = False


def stalagmite(x, y, r, h):
    bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=r, radius2=0.02, depth=h, location=(x, y, h / 2))
    ob = bpy.context.object
    ob.rotation_euler = (random.uniform(-0.06, 0.06), random.uniform(-0.06, 0.06), random.random() * 3)
    ob.data.materials.append(MAT_ROCK)


def inside_building(x, y):
    if -13.4 <= x <= 26.3 and -23.4 <= y <= 5.4:
        return True
    if 8.8 <= x <= 25.2 and 3.3 <= y <= 24.7:
        return True
    if -6.2 <= x <= 7.2 and 11.8 <= y <= 19.2:
        return True
    if -5.5 <= x <= 7.5 and 21.0 <= y <= 30.0:
        return True
    if (x + 18.4) ** 2 + (y + 15.4) ** 2 < 8.6 ** 2:
        return True
    if (x + 20.4) ** 2 + (y - 1.9) ** 2 < 8.0 ** 2:
        return True
    if (x + 17.5) ** 2 + (y - 16.8) ** 2 < 6.0 ** 2:
        return True
    return False


def torch(x, y, z=3.05):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.17, location=(x, y, z))
    bpy.context.object.data.materials.append(MAT_FLAME)
    lp = bpy.data.lights.new("torch", 'POINT')
    lp.energy = 42.0
    lp.color = (1.0, 0.55, 0.22)
    lp.shadow_soft_size = 0.3
    lo = bpy.data.objects.new("torch", lp)
    bpy.context.collection.objects.link(lo)
    lo.location = (x, y, z)


def bed(x, y, w=4.2, d=3.2):
    cube(x, y, 0.0, w, d, 0.55, MAT_WOOD, bevel=0.05)
    cube(x, y, 0.55, w - 0.4, d - 0.4, 0.42, MAT_CARPET, bevel=0.08)
    cube(x, y - d / 2 + 0.22, 0.55, w - 0.4, 0.4, 0.65, MAT_WOOD, bevel=0.05)


def medallion(x, y, r):
    """Bronze round set into the hall floor, with a raised setting."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=0.10, location=(x, y, 0.07))
    bpy.context.object.data.materials.append(MAT_GOLD)
    bpy.ops.mesh.primitive_torus_add(major_radius=r * 0.985, minor_radius=0.075,
                                     major_segments=64, minor_segments=8,
                                     location=(x, y, 0.12))
    bpy.context.object.data.materials.append(MAT_GOLD)


def mossbed(x, y, w, d, h=0.42):
    """Coursed stone kerb filled with turf.

    A bare green slab reads as painted sheet plastic however it is shaded, so
    edge the bed in stone and let the moss inside sit lower and lumpier.
    """
    t = 0.24
    cube(x, y - d / 2 + t / 2, 0.0, w, t, h, MAT_WALL, bevel=0.03)
    cube(x, y + d / 2 - t / 2, 0.0, w, t, h, MAT_WALL, bevel=0.03)
    cube(x - w / 2 + t / 2, y, 0.0, t, d - 2 * t, h, MAT_WALL, bevel=0.03)
    cube(x + w / 2 - t / 2, y, 0.0, t, d - 2 * t, h, MAT_WALL, bevel=0.03)
    cube(x, y, 0.0, w - 2 * t + 0.06, d - 2 * t + 0.06, h * 0.70, MAT_MOSS,
         bevel=0.10, disp=3.4)


def cloth_strip(x0, x1, y0, y1, z=0.035, mat=None, amp=0.022, wl=1.5):
    """Woven runner lying on the floor: gentle ripples, not a vinyl ribbon."""
    mat = mat or MAT_CARPET
    bm = bmesh.new()
    nx = max(3, int((x1 - x0) / 0.12))
    ny = max(3, int((y1 - y0) / 0.12))
    rows = []
    for j in range(ny + 1):
        yy = y0 + (y1 - y0) * j / ny
        row = []
        for i in range(nx + 1):
            xx = x0 + (x1 - x0) * i / nx
            zz = z + amp * (math.sin(xx / wl * 2.2 + yy * 0.35) +
                            math.sin(yy / wl * 1.7 - xx * 0.5))
            row.append(bm.verts.new((xx, yy, zz)))
        rows.append(row)
    for j in range(ny):
        for i in range(nx):
            bm.faces.new((rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("runner")
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new("runner", me)
    bpy.context.collection.objects.link(ob)
    sol = ob.modifiers.new("cloth thick", 'SOLIDIFY')
    sol.thickness = 0.02


def table_round(x, y, r=1.9):
    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=r, depth=0.16, location=(x, y, 0.95))
    bpy.context.object.data.materials.append(MAT_WOOD)
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.22, depth=0.95, location=(x, y, 0.47))
    bpy.context.object.data.materials.append(MAT_WOOD)


def banner(cx, cy, w, h, z0, folds=7):
    """Hanging cloth with real folds, not a flat painted board."""
    bm = bmesh.new()
    nx, nz = 30, 16
    rows = []
    for j in range(nz + 1):
        v = j / nz
        row = []
        for i in range(nx + 1):
            u = i / nx
            x = cx + (u - 0.5) * w
            z = z0 + h - v * h
            amp = 0.09 + 0.17 * v                       # folds open towards the hem
            y = cy + math.sin(u * math.pi * folds) * amp
            y += math.sin(v * math.pi) * 0.04
            z -= math.sin(u * math.pi) * 0.10           # the hem sags
            row.append(bm.verts.new((x, y, z)))
        rows.append(row)
    for j in range(nz):
        for i in range(nx):
            bm.faces.new((rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("banner")
    bm.to_mesh(me)
    bm.free()
    me.materials.append(MAT_CARPET)
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new("banner", me)
    bpy.context.collection.objects.link(ob)
    sol = ob.modifiers.new("cloth thick", 'SOLIDIFY')
    sol.thickness = 0.035
    cube(cx, cy, z0 + h - 0.04, w + 0.34, 0.09, 0.08, MAT_DARK, bevel=0.008, disp=0.0)
    cube(cx, cy, z0 - 0.02, w + 0.34, 0.09, 0.08, MAT_DARK, bevel=0.008, disp=0.0)


# --------------------------------------------------------------- the town square
PLAZA_R = 10.9          # paved square
STREET_R = 13.8         # ring street in front of the houses
RING_R = 27.0           # outer wall of the town
NB = 9                  # plots around the square


def paved(cx, cy, r0, r1, z=0.0, thick=0.16, name="paving"):
    """Concentric rings of wedge-cut flagstones, laid as one mesh.

    A plain disc under the brick shader reads as poured concrete from any low
    angle; real flagstones have joints, jitter and slightly different heights.
    """
    from mathutils import Matrix, Vector
    bm = bmesh.new()
    r = r0
    while r < r1 - 0.25:
        band = min(random.uniform(0.85, 1.06), r1 - r)
        rc = r + band / 2
        n = max(7, int(math.tau * rc / random.uniform(0.6, 0.85)))
        a0 = random.uniform(0, math.tau)
        for i in range(n):
            a = a0 + i * math.tau / n
            w_rad = band - 0.04
            w_tan = rc * math.tau / n - 0.04
            if w_tan < 0.15:
                continue
            c = Vector((cx + math.cos(a) * rc + random.uniform(-0.015, 0.015),
                        cy + math.sin(a) * rc + random.uniform(-0.015, 0.015),
                        z + thick / 2))
            _stone(bm, c, Matrix.Rotation(a, 4, 'Z'),
                   (w_rad, w_tan, thick * random.uniform(0.92, 1.04)))
        r += band
    return _finish_stones(bm, name, MAT_FLOOR)


# ------------------------------------------------------------- the fountain
# The well stood on the centre mark with an iron bar across its mouth. The
# square is a monument now: a wide basin you can walk round, a bearded founder
# standing in it, and a bronze plaque on a pier rising from the water.
def _limb(p0, p1, r0, r1, mat=None, verts=18):
    """Tapered stone segment between two points: legs, arms, neck, nose."""
    from mathutils import Vector
    a, b = Vector(p0), Vector(p1)
    d = b - a
    L = max(d.length, 0.02)
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r0, radius2=r1,
                                    depth=L, end_fill_type='NGON',
                                    location=(a + b) / 2)
    ob = bpy.context.object
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = d.to_track_quat('Z', 'Y')
    ob.data.materials.append(mat or MAT_STATUE)
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


def _mass(c, r, scale=(1.0, 1.0, 1.0), mat=None, name="mass"):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=r,
                                        location=c)
    ob = bpy.context.object
    ob.name = name
    ob.scale = scale
    ob.data.materials.append(mat or MAT_STATUE)
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


statue_face.setup(_mass, _limb, MAT_STATUE)
statue_body.setup(MAT_STATUE)


def founder_statue(cx, cy, z0, scale=1.0):
    """A bearded founder carved mid-stride, one fist raised, cloak to the plinth.

    Modelled at roughly human size and scaled about the plinth top afterwards,
    so one number changes the monument without touching the sculpting.
    """
    before = set(bpy.data.objects)

    def P(x, y, z):
        return (cx + x, cy + y, z0 + z)

    # the body: trunk, striding legs and feet, arms and both fists. Lofted
    # anatomy in statue_body rather than cones and spheres, so the figure
    # below the scanned head reads as the same carving.
    statue_body.figure(cx, cy, z0, scale)

    # the carved head: an imported portrait head, bearded here
    statue_face.carved_head(cx, cy, z0)


    if scale != 1.0:
        pivot = Vector((cx, cy, z0))
        grow = (Matrix.Translation(pivot) @ Matrix.Scale(scale, 4)
                @ Matrix.Translation(-pivot))
        made = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
        for ob in made:
            ob.matrix_world = grow @ ob.matrix_world
        bpy.ops.object.select_all(action='DESELECT')
        for ob in made:
            ob.select_set(True)
        bpy.context.view_layer.objects.active = made[0]
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def pool(cx, cy, r, z):
    """Water surface with shallow rings of ripple, not a flat painted disc."""
    bm = bmesh.new()
    segs, rings = 96, 18
    centre = bm.verts.new((cx, cy, z))
    rows = []
    for i in range(1, rings + 1):
        rr = r * i / rings
        row = []
        for j in range(segs):
            a = j * math.tau / segs
            w = (0.010 * math.sin(rr * 6.4 - a * 2.0) +
                 0.006 * math.sin(rr * 13.0 + a * 3.0))
            row.append(bm.verts.new((cx + math.cos(a) * rr,
                                     cy + math.sin(a) * rr, z + w)))
        rows.append(row)
    for j in range(segs):
        bm.faces.new((centre, rows[0][j], rows[0][(j + 1) % segs]))
    for i in range(rings - 1):
        for j in range(segs):
            k = (j + 1) % segs
            bm.faces.new((rows[i][j], rows[i][k], rows[i + 1][k], rows[i + 1][j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("pool")
    bm.to_mesh(me)
    bm.free()
    me.materials.append(MAT_WATER)
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new("pool", me)
    bpy.context.collection.objects.link(ob)
    sol = ob.modifiers.new("water thick", 'SOLIDIFY')
    sol.thickness = 0.03
    return ob


def fountain(cx, cy):
    """Wide basin on the square's centre mark, with statue and plaque in it."""
    # apron: two worn steps round the basin
    for rr, zz in ((5.30, 0.0), (5.00, 0.15)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=110, radius=rr, depth=0.15,
                                            location=(cx, cy, zz + 0.075))
        bpy.context.object.data.materials.append(MAT_FLOOR)

    # basin floor, then a rim laid stone by stone so the chips stay sharp
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=4.32, depth=0.26,
                                        location=(cx, cy, 0.28))
    bpy.context.object.data.materials.append(MAT_FLOOR)
    hero_stone_arc(cx, cy, 4.58, 0.0, math.tau, h=0.82, t=0.66,
                   name="fountain rim", rubble=0.10)

    pool(cx, cy, 4.24, 0.62)

    # pedestal: stepped drums, cornice, die, cap. The plinth grew with the
    # figure, so the monument still reads as one carved block. ps scales the
    # original human-sized plinth about its own footing.
    ps = 1.40
    ped_top = 0.34
    for rr, a0, a1, mat in ((1.66, 0.34, 0.62, MAT_TOWER),
                            (1.46, 0.62, 0.94, MAT_TOWER),
                            (1.58, 0.94, 1.06, MAT_TOWER),
                            (1.22, 1.06, 1.56, MAT_HERO),
                            (1.36, 1.56, 1.68, MAT_HERO)):
        zb = 0.34 + (a0 - 0.34) * ps
        zt = 0.34 + (a1 - 0.34) * ps
        bpy.ops.mesh.primitive_cylinder_add(vertices=72, radius=rr * ps,
                                            depth=zt - zb,
                                            location=(cx, cy, (zb + zt) / 2))
        bpy.context.object.data.materials.append(mat)
        ped_top = zt

    founder_statue(cx, cy, ped_top, scale=2.0)

    # plaque: a bronze tablet on a stone pier standing in the water, set off
    # the axis at a reading angle so it never hides the figure
    px, py, pa = cx + 2.20, cy + 2.55, 0.24
    cube(px, py, 0.30, 0.32, 0.32, 0.60, MAT_HERO, bevel=0.03, disp=0.25,
         rot=pa, name="plaque pier")
    frame = cube(px, py - 0.02, 0.86, 0.94, 0.13, 0.62, MAT_HERO,
                 bevel=0.025, disp=0.2, rot=pa, name="plaque frame")
    plate = cube(px, py + 0.035, 0.895, 0.78, 0.10, 0.48, MAT_GOLD,
                 bevel=0.010, disp=0.0, rot=pa, name="plaque plate")
    for ob in (frame, plate):
        ob.rotation_euler = (0.22, 0, pa)


def lamp(x, y):
    """Iron torch post: an open square cannot have flames floating in mid-air."""
    cube(x, y, 0.0, 0.48, 0.48, 0.32, MAT_FLOOR, bevel=0.03)
    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.10, depth=1.95,
                                        location=(x, y, 0.32 + 0.975))
    bpy.context.object.data.materials.append(MAT_DARK)
    cube(x, y, 2.18, 0.40, 0.40, 0.12, MAT_DARK, bevel=0.01, disp=0.0)
    torch(x, y, 2.44)


def brazier(x, y):
    """Iron fire bowl on a stout post: the monument's own light after dark."""
    cube(x, y, 0.0, 0.46, 0.46, 1.02, MAT_HERO, bevel=0.03, disp=0.4,
         name="brazier post")
    bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=0.17, radius2=0.48,
                                    depth=0.30, location=(x, y, 1.16))
    bpy.context.object.data.materials.append(MAT_DARK)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.19, location=(x, y, 1.32))
    bpy.context.object.data.materials.append(MAT_FLAME)
    lp = bpy.data.lights.new("brazier", 'POINT')
    lp.energy = 120.0
    lp.color = (1.0, 0.52, 0.20)
    lp.shadow_soft_size = 0.35
    lo = bpy.data.objects.new("brazier", lp)
    bpy.context.collection.objects.link(lo)
    lo.location = (x, y, 1.44)


def barrel(x, y):
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.33, depth=0.78,
                                        location=(x, y, 0.39))
    ob = bpy.context.object
    ob.data.materials.append(MAT_WOOD)
    for p in ob.data.polygons:
        p.use_smooth = True
    for zz in (0.13, 0.65):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.345, minor_radius=0.032,
                                         major_segments=20, minor_segments=6,
                                         location=(x, y, zz))
        bpy.context.object.data.materials.append(MAT_DARK)


def stall(x, y, a):
    """Market counter: timber top on stone piers."""
    cube(x, y, 0.0, 0.90, 2.00, 0.72, MAT_WOOD, bevel=0.03, rot=a)
    for s in (-1, 1):
        px = x + math.cos(a + math.pi / 2) * s * 0.86
        py = y + math.sin(a + math.pi / 2) * s * 0.86
        cube(px, py, 0.0, 0.34, 0.34, 0.90, MAT_FLOOR, bevel=0.03)
    cube(x + math.cos(a) * 0.55, y + math.sin(a) * 0.55, 0.72, 0.46, 0.52, 0.34,
         MAT_WOOD, bevel=0.02, rot=a + 0.3)


def bench(x, y, a):
    cube(x, y, 0.0, 0.58, 1.86, 0.20, MAT_FLOOR, bevel=0.03, rot=a)
    for s in (-1, 1):
        px = x - math.sin(a) * s * 0.72
        py = y + math.cos(a) * s * 0.72
        cube(px, py, 0.20, 0.50, 0.34, 0.26, MAT_FLOOR, bevel=0.03, rot=a)


def stump(x, y, h=0.85):
    cube(x, y, 0.0, 1.10, 1.10, 0.22, MAT_FLOOR, bevel=0.03)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.33, depth=h - 0.22,
                                        location=(x, y, 0.22 + (h - 0.22) / 2))
    ob = bpy.context.object
    ob.data.materials.append(MAT_TOWER)
    for p in ob.data.polygons:
        p.use_smooth = True
    ob.modifiers.new("keep edges", 'EDGE_SPLIT').split_angle = math.radians(40)


def fallen_column(x, y, a):
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.35, depth=2.4,
                                        location=(x, y, 0.36),
                                        rotation=(math.pi / 2, 0, a))
    ob = bpy.context.object
    ob.data.materials.append(MAT_TOWER)
    for p in ob.data.polygons:
        p.use_smooth = True
    ob.modifiers.new("keep edges", 'EDGE_SPLIT').split_angle = math.radians(40)


def dead_tree(x, y, h=2.7):
    """Bare trunk with a few angled branches: a dead town needs dead trees."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.15, depth=h,
                                        location=(x, y, h / 2))
    ob = bpy.context.object
    ob.data.materials.append(MAT_WOOD)
    ob.rotation_euler = (random.uniform(-0.07, 0.07), random.uniform(-0.07, 0.07),
                         random.random() * 3)
    for i in range(4):
        a = i * 1.7 + random.uniform(-0.35, 0.35)
        ln = random.uniform(0.65, 1.25)
        bz = random.uniform(0.5, 0.88) * h
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=7, radius=0.06, depth=ln,
            location=(x + math.cos(a) * ln * 0.42, y + math.sin(a) * ln * 0.42,
                      bz + ln * 0.32),
            rotation=(math.radians(46), 0, a))
        bpy.context.object.data.materials.append(MAT_WOOD)


def _plot_pos(cx, cy, a, u, v, z=0.0):
    """Plot frame -> world: u runs radially outward, v runs tangentially."""
    ca, sa = math.cos(a), math.sin(a)
    return (cx + ca * u - sa * v, cy + sa * u + ca * v, z)


def hip_roof(cx, cy, a, w, d, z_eave, rise, over=0.30):
    """Hipped slab roof over a house, built in world space on the four walls.

    The ridge runs radially, so from the square you meet a hip end and the
    aerial sees all four pitches. Two eave courses and a ridge cap in dressed
    stone hide the slab edges, and a chimney goes through about half of them.
    """
    hw, hd = w / 2 + over, d / 2 + over
    rw = max(0.30, hw - hd)                     # half length of the ridge
    zr = z_eave + rise

    verts = [_plot_pos(cx, cy, a, -hw, -hd, z_eave),   # 0
             _plot_pos(cx, cy, a, hw, -hd, z_eave),    # 1
             _plot_pos(cx, cy, a, hw, hd, z_eave),     # 2
             _plot_pos(cx, cy, a, -hw, hd, z_eave),    # 3
             _plot_pos(cx, cy, a, -rw, 0.0, zr),       # 4
             _plot_pos(cx, cy, a, rw, 0.0, zr)]        # 5
    faces = [(3, 2, 1, 0),        # soffit, so the overhang is not see-through
             (0, 1, 5, 4),        # pitch over one eave
             (2, 3, 4, 5),        # pitch over the other
             (1, 2, 5),           # hip end
             (3, 0, 4)]           # hip end
    me = bpy.data.meshes.new("roof")
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new("roof", me)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(MAT_ROOF)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.update()

    # slab courses sag and erode a little, like every other stone surface here
    sub = ob.modifiers.new("subd", 'SUBSURF')
    sub.subdivision_type = 'SIMPLE'
    sub.levels = sub.render_levels = 3
    d1 = ob.modifiers.new("sag", 'DISPLACE')
    d1.texture = TEX_ERODE
    d1.texture_coords = 'GLOBAL'
    d1.direction = 'NORMAL'
    d1.strength = 0.075
    d1.mid_level = 0.5

    # dressed stone along both eaves and along the ridge
    for s in (-1, 1):
        fx, fy, _ = _plot_pos(cx, cy, a, 0.0, s * (d / 2 + over - 0.08))
        cube(fx, fy, z_eave - 0.26, w + 2 * over + 0.08, 0.17, 0.28,
             MAT_HERO, bevel=0.02, rot=a)
        # the hip ends get one too, so no slab is left with a knife edge
        gx, gy, _ = _plot_pos(cx, cy, a, s * (w / 2 + over - 0.08), 0.0)
        cube(gx, gy, z_eave - 0.26, d + 2 * over + 0.08, 0.17, 0.28,
             MAT_HERO, bevel=0.02, rot=a + math.pi / 2)
    cube(cx, cy, zr - 0.14, 2 * rw + 0.18, 0.25, 0.16, MAT_HERO, bevel=0.02, rot=a)

    if random.random() < 0.6:
        u = random.uniform(-hw + 0.9, hw - 0.9)
        v = random.choice((-1, 1)) * d * 0.20
        bx, by, _ = _plot_pos(cx, cy, a, u, v)
        top = zr + random.uniform(0.30, 0.70)
        cube(bx, by, z_eave + 0.10, 0.60, 0.60, top - z_eave - 0.10, MAT_WALL,
             bevel=0.02, rot=a, name="chimney")
        cube(bx, by, top, 0.78, 0.78, 0.15, MAT_FLOOR, bevel=0.02, rot=a,
             name="chimney cap")


def house(a, r, w, d, h=2.9, ruin=0.0):
    """Stone house on a radial plot: four walls, doorway facing the square.

    ruin > 0 builds it as hand-laid hero masonry with broken, jagged crowns and
    walls missing, so the ring reads as a town half fallen down.
    """
    ca, sa = math.cos(a), math.sin(a)
    cx, cy = ca * r, sa * r
    cube(cx, cy, -0.16, d, w, 0.16, MAT_FLOOR, bevel=0.02, rot=a)

    def P(v, u):
        return (cx - sa * v + ca * u, cy + ca * v + sa * u)

    hw, hd = w / 2, d / 2
    sides = [
        ((-hw, -hd), (hw, -hd)),     # faces the square
        ((hw, -hd), (hw, hd)),
        ((hw, hd), (-hw, hd)),
        ((-hw, hd), (-hw, -hd)),
    ]

    if ruin <= 0:
        for i, (p0, p1) in enumerate(sides):
            if i == 0:
                wall(*P(p0[0], p0[1]), *P(-0.72, -hd), h)
                wall(*P(0.72, -hd), *P(p1[0], p1[1]), h)
                cube((cx + ca * -hd) - sa * 0, (cy + sa * -hd), h - 0.62,
                     0.46, 1.80, 0.30, MAT_HERO, bevel=0.02, rot=a)   # lintel
            else:
                wall(*P(p0[0], p0[1]), *P(p1[0], p1[1]), h)
        # coping course, slightly proud of the wall face
        for p0, p1 in sides:
            x0, y0 = P(p0[0], p0[1])
            x1, y1 = P(p1[0], p1[1])
            cube((x0 + x1) / 2, (y0 + y1) / 2, h, math.hypot(x1 - x0, y1 - y0) + 0.10,
                 0.52, 0.14, MAT_FLOOR, bevel=0.02, rot=math.atan2(y1 - y0, x1 - x0))
        # a roof over every occupied house; the ruins keep their broken crowns
        hip_roof(cx, cy, a, w, d, h + 0.17, rise=d * random.uniform(0.30, 0.42))
        if random.random() < 0.7:
            barrel(*P(hw - 0.55, -hd + 0.55))
        if random.random() < 0.5:
            cube(*P(-hw + 0.60, hd - 0.62), 0.0, 0.62, 0.62, 0.62, MAT_WOOD, bevel=0.03, rot=a)
        if random.random() < 0.35:
            table_round(*P(0.0, 0.1), 1.05)
    else:
        live = [False, True, True, True]
        random.shuffle(live)
        live[0] = random.random() < 0.6
        for i, (p0, p1) in enumerate(sides):
            if not live[i]:
                continue
            hh = h * random.uniform(0.35, 0.92)
            hero_stone_wall(P(p0[0], p0[1]), P(p1[0], p1[1]), h=hh,
                            rubble=0.42, name="ruin wall")
        for i in range(3):
            rock(*P(random.uniform(-hw + 0.4, hw - 0.4),
                     random.uniform(-hd + 0.4, hd - 0.4)), random.uniform(0.22, 0.48))
        if random.random() < 0.6:
            fallen_column(*P(random.uniform(-1.0, 1.0), random.uniform(-1.0, 1.0)),
                          a + random.uniform(-0.4, 0.4))


def build_town():
    # the island the whole town stands on
    bpy.ops.mesh.primitive_cylinder_add(vertices=72, radius=34, depth=1.4,
                                        location=(0, 0, -0.75))
    bpy.context.object.data.materials.append(MAT_GROUND)

    # square: one slab under everything, then two rings of cut flagstones
    disc(0, 0, 26.6)
    paved(0, 0, 5.45, PLAZA_R, name="plaza paving")
    paved(0, 0, 11.6, STREET_R - 0.1, name="ring street paving")
    ring_wall(0, 0, 11.25, [], 0.0, 0.34, 0.50, MAT_HERO, nseg=170, name="plaza kerb")

    fountain(0, 0)
    for i in range(4):
        ang = math.pi / 4 + i * math.pi / 2
        brazier(math.cos(ang) * 5.95, math.sin(ang) * 5.95)
    for i in range(8):
        ang = i * math.tau / 8 + 0.16 + math.tau / 16
        lamp(math.cos(ang) * 11.95, math.sin(ang) * 11.95)
    for i in range(4):
        ang = i * math.tau / 4 + 0.5
        bench(math.cos(ang) * 6.3, math.sin(ang) * 6.3, ang + math.pi / 2)
    for i in range(3):
        ang = 0.55 + i * 2.1
        stall(math.cos(ang) * 9.2, math.sin(ang) * 9.2, ang + math.pi / 2)
    for i in range(5):
        ang = 0.9 + i * 1.15
        barrel(math.cos(ang) * 10.2 + random.uniform(-0.2, 0.2),
               math.sin(ang) * 10.2 + random.uniform(-0.2, 0.2))

    # houses and ruins ringing the square
    ruins = {2: 0.45, 4: 0.30, 7: 0.55}
    for k in range(NB):
        a = k * math.tau / NB + 0.16
        w = 5.2 + (k % 3) * 0.55
        d = 4.4 + (k % 2) * 0.55
        hh = 3.05 + 0.30 * ((k * 7) % 3)
        house(a, 16.9, w, d, h=hh, ruin=ruins.get(k, 0.0))

    # outer ring wall of the town, four gates, flanking towers
    gates = [0.0, math.pi / 2, math.pi, 3 * math.pi / 2]
    ring_wall(0, 0, RING_R, gates, 0.125, 3.75, 0.66, MAT_TOWER, nseg=240,
              name="outer ring")
    for a in gates:
        for s in (-1, 1):
            ang = a + s * 0.178
            tower(math.cos(ang) * (RING_R + 0.9), math.sin(ang) * (RING_R + 0.9),
                  1.9, 4.5, [ang + math.pi], 0.55)
    for i in range(4):
        ang = math.pi / 4 + i * math.pi / 2
        cube(math.cos(ang) * (RING_R + 0.5), math.sin(ang) * (RING_R + 0.5), 0.0,
             3.6, 3.0, 3.3, MAT_WALL, bevel=0.05, rot=ang)

    # the ring street behind the houses: rubble, broken walls, fallen drums
    for i in range(4):
        ang = 0.7 + i * 1.55
        rr = 22.6
        x, y = math.cos(ang) * rr, math.sin(ang) * rr
        hero_stone_wall((x - 1.5, y - 1.7), (x + 1.3, y - 0.4), h=1.45,
                        rubble=0.55, name="fallen wall")
        fallen_column(x + 2.0, y + 1.6, ang + 0.6)
        stump(x - 1.9, y + 2.0, 0.95)
        rock(x + 0.4, y + 2.6, 0.55)
        if i % 2 == 0:
            dead_tree(x + 3.1, y - 1.2, 2.5 + random.uniform(-0.3, 0.5))

    for i in range(3):
        ang = 1.15 + i * 2.05
        dead_tree(math.cos(ang) * 24.4, math.sin(ang) * 24.4,
                  2.3 + random.uniform(0.0, 0.8))

    # the outer street inside the town wall, and lamps at each gate
    paved(0, 0, 20.6, 26.2, name="outer street paving")
    for a in gates:
        lamp(math.cos(a + 0.10) * 24.6, math.sin(a + 0.10) * 24.6)

    # scattered rock and stalagmites: only where they belong
    for i in range(64):
        a = i / 64 * math.tau + random.uniform(-0.04, 0.04)
        rr = 29.4 + random.uniform(0, 4.0)
        rock(math.cos(a) * rr, math.sin(a) * rr, random.uniform(1.3, 2.5))

    for i in range(80):
        a = random.random() * math.tau
        rr = random.uniform(21.4, 26.0)
        px, py = math.cos(a) * rr, math.sin(a) * rr
        if random.random() < 0.5:
            stalagmite(px, py, random.uniform(0.16, 0.36), random.uniform(0.4, 1.9))
        else:
            rock(px, py, random.uniform(0.18, 0.42))

    for i in range(70):
        a = random.random() * math.tau
        rr = random.uniform(28.6, 33.0)
        rock(math.cos(a) * rr, math.sin(a) * rr, random.uniform(0.18, 0.45))


build_town()


def mirror_scene_x():
    """Plan X maps to Blender -X so the render reads like the reference plan."""
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for o in meshes:
        me = o.data
        for v in me.vertices:
            v.co.x = -v.co.x
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        me.update()
    for o in bpy.data.objects:
        if o.type == 'LIGHT':
            o.location.x = -o.location.x


mirror_scene_x()

# ----------------------------------------------------------------- lighting
world = bpy.data.worlds.new("world")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.018, 0.026, 0.038, 1)
bg.inputs[1].default_value = 0.6

sun_data = bpy.data.lights.new("sun", 'SUN')
sun_data.energy = 4.6
sun_data.angle = math.radians(9)
sun_data.color = (1.0, 0.92, 0.8)
sun = bpy.data.objects.new("sun", sun_data)
bpy.context.collection.objects.link(sun)
sun.location = (-24, -30, 46)
sun.rotation_euler = (math.radians(46), 0, math.radians(-118))

fill_data = bpy.data.lights.new("fill", 'AREA')
fill_data.energy = 2200
fill_data.size = 45
fill_data.color = (0.55, 0.68, 0.9)
fill = bpy.data.objects.new("fill", fill_data)
bpy.context.collection.objects.link(fill)
fill.location = (-30, 30, 26)
fill.rotation_euler = (math.radians(58), 0, math.radians(-135))


# ----------------------------------------------------------------- cameras
def cam_obj(name, loc, aim, lens):
    cdat = bpy.data.cameras.new(name)
    cdat.lens = lens
    ob = bpy.data.objects.new(name, cdat)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    t = bpy.data.objects.new(name + " target", None)
    bpy.context.collection.objects.link(t)
    t.location = aim
    con = ob.constraints.new('TRACK_TO')
    con.target = t
    con.track_axis = 'TRACK_NEGATIVE_Z'
    con.up_axis = 'UP_Y'
    return ob


scene.camera = cam_obj("cam", (-8.0, 54.0, 52.0), (0.0, 0.0, 0.6), 42.0)
cam_obj("cam_square", (0.0, 10.6, 2.05), (0.0, -27.0, 2.25), 21.0)
# plan camera: straight down, orthographic, for comparing the ring against the map
plan_cam = cam_obj("cam_plan", (0.0, 0.0, 92.0), (0.0, 0.0, 0.0), 50.0)
plan_cam.data.type = 'ORTHO'
plan_cam.data.ortho_scale = 74.0

# ----------------------------------------------------------------- render
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 26
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.045
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 2
scene.cycles.glossy_bounces = 2
scene.cycles.transmission_bounces = 2
scene.render.resolution_x = 860
scene.render.resolution_y = 1120
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.filepath = os.path.join(OUT, "dungeon-town-blender.png")
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = 0.85

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "dungeon-town.blend"))
print("DONE town build: %d objects" % len(bpy.data.objects))
