"""Build the Royal Manor dungeon as a real Blender scene.

Headless:  blender -b -P blender_build.py
Outputs:   files/dungeon-manor-blender.png, files/dungeon-manor.blend, files/dungeon-manor.glb
"""
import bpy
import bmesh
import math
import random
import os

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


# ----------------------------------------------------------------- the manor
def build_manor():
    # hall: long nave, apse beyond the north wall, blue axis carpet
    slab(-2.7, -8, 13.2, 27)
    wall_x(-9.3, 3.9, -21.5, (-3.4, -0.2))
    wall_x(-9.3, 3.9, 5.5, (-1.8, 1.8))
    wall_y(-21.5, 5.5, -9.3, (-16.6, -14.2))
    wall_y(-21.5, 5.5, 3.9, (-6.6, -4.2))

    disc(-1.4, -20.3, 3.7)
    _apse_hero()
    steps_cyl(-1.4, -19.4, 2.7, 0.22, 3)

    cloth_strip(-2.2, 1.0, -20.0, 5.0)                            # woven axis runner
    for i in range(6):
        column(-7.0, -18 + i * 4.4)
        column(1.6, -18 + i * 4.4)
    medallion(0, -3.2, 1.9)

    # library tower
    lx, ly = -18.4, -15.4
    disc(lx, ly, 7.9)
    ring(lx, ly, 7.5, 44, [0.0], 0.2)
    for i in range(8):
        a = i / 8 * math.tau + 0.25
        cube(lx + math.cos(a) * 5.0, ly + math.sin(a) * 5.0, 0.0, 0.55, 3.2, 1.9, MAT_WOOD,
             bevel=0.03, rot=-a + math.pi / 2)
    for ox, oy in [(-2.4, -2.4), (2.4, -2.4), (-2.4, 2.4), (2.4, 2.4)]:
        cube(lx + ox, ly + oy, 0.0, 2.0, 1.4, 0.9, MAT_WOOD, bevel=0.04)
    torch(lx, ly, 3.0)
    room(-10.6, -15.4, 3.2, 4.4, "we")

    # royal chambers
    room(15.7, -17.3, 12, 9, "ws")
    bed(15.7, -19.4)
    room(15.3, -7, 9.7, 8.7, "wn")
    table_round(15.3, -7)
    room(23, -8, 5, 7.3, "w")
    cube(23, -8, 0.0, 1.6, 1.1, 0.9, MAT_WOOD, bevel=0.05)   # chest
    room(6.4, -8, 5, 20, "nsw")
    tower(28.2, -18.4, 2.4, 3.6, [math.pi])
    torch(6.4, -12)
    torch(15.3, -11.2)

    # chapel + hidden passage
    room(-20.4, 1.9, 9.7, 10, "e")
    cube(-20.4, -2.7, 0.0, 1.7, 0.3, 2.1, MAT_GOLD, bevel=0.02)
    path = [(-15.4, 3.6), (-10.6, 4.2), (-12.6, 8.0), (-15.6, 11.2), (-17.4, 14.4)]
    for i in range(len(path) - 1):
        x1, y1 = path[i]
        x2, y2 = path[i + 1]
        dx, dy = x2 - x1, y2 - y1
        L = math.hypot(dx, dy)
        nx, ny = -dy / L * 0.85, dx / L * 0.85
        wall(x1 + nx, y1 + ny, x2 + nx, y2 + ny, 1.3, 0.32)
        wall(x1 - nx, y1 - ny, x2 - nx, y2 - ny, 1.3, 0.32)
        cube((x1 + x2) / 2, (y1 + y2) / 2, -0.16, 1.9, L + 0.5, 0.16, MAT_FLOOR, bevel=0.0)
    room(-17.5, 16.8, 5, 5.2, "n")

    # gatehouse
    slab(0, 9, 9, 9)
    slab(0, 15.4, 10, 5.6)
    wall_x(-5, 5, 18.2, (-GAP, GAP))          # gate mouth, north
    hero_stone_wall((-5, 12.6), (-GAP, 12.6), name="gate south west")
    hero_stone_wall((GAP, 12.6), (5, 12.6), name="gate south east")
    wall_y(12.6, 18.2, -5)
    wall_y(12.6, 18.2, 5)
    tower(-6.2, 19.4, 3.1, 4.2, [math.pi / 2])
    tower(5.0, 19.4, 3.1, 4.2, [math.pi / 2])
    banner(0, 17.6, 4.4, 2.3, 2.35)                              # cloth over the gate
    stair(-0.6, 22.4, 7, 7)
    torch(0, 12.4)

    # garden court
    room(17, 14, 14.7, 19.7, "nws")
    for ox, oy in [(-4.1, -5.6), (4.1, -5.6), (-4.1, 5.6), (4.1, 5.6)]:
        mossbed(17 + ox, 14 + oy, 4.4, 4.6)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=2.0, depth=0.7, location=(17, 14, 0.35))
    bpy.context.object.data.materials.append(MAT_FLOOR)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=1.7, depth=0.12, location=(17, 14, 0.74))
    bpy.context.object.data.materials.append(MAT_WATER)
    torch(9.9, 14)

    # outer walls of the compound
    wall_x(-12.6, 25.5, -22.6, (-5.2, 2.4))
    wall_y(-22.6, 4.2, 25.5)
    wall_y(-22.6, 4.6, -12.6)

    # island rock
    bpy.ops.mesh.primitive_cylinder_add(vertices=72, radius=34, depth=1.4, location=(0, 0, -0.75))
    bpy.context.object.data.materials.append(MAT_GROUND)

    for i in range(70):
        a = i / 70 * math.tau + random.uniform(-0.05, 0.05)
        rr = 29.5 + random.uniform(0, 4.0)
        rock(math.cos(a) * rr, math.sin(a) * rr, random.uniform(1.4, 2.6))

    for i in range(90):
        a = random.random() * math.tau
        rr = random.uniform(2, 28)
        px, py = math.cos(a) * rr, math.sin(a) * rr
        if inside_building(px, py):
            continue
        if random.random() < 0.6:
            stalagmite(px, py, random.uniform(0.18, 0.42), random.uniform(0.5, 2.2))
        else:
            rock(px, py, random.uniform(0.22, 0.5))

    # rubble on the open rock only
    for i in range(90):
        px = random.uniform(-28, 32)
        py = random.uniform(-26, 30)
        if inside_building(px, py):
            continue
        rock(px, py, random.uniform(0.16, 0.38))


build_manor()


def mirror_scene_x():
    """Plan X maps to Blender -X so the render reads like the reference plan:
    north up, the library tower at image left, the garden court at image right."""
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
sun.rotation_euler = (math.radians(48), 0, math.radians(34))

fill_data = bpy.data.lights.new("fill", 'AREA')
fill_data.energy = 2200
fill_data.size = 45
fill_data.color = (0.55, 0.68, 0.9)
fill = bpy.data.objects.new("fill", fill_data)
bpy.context.collection.objects.link(fill)
fill.location = (-30, 30, 26)
fill.rotation_euler = (math.radians(58), 0, math.radians(-135))

# ----------------------------------------------------------------- camera
cam_data = bpy.data.cameras.new("cam")
cam_data.lens = 40
cam = bpy.data.objects.new("cam", cam_data)
bpy.context.collection.objects.link(cam)
cam.location = (-3, 58, 74)

tgt = bpy.data.objects.new("target", None)
bpy.context.collection.objects.link(tgt)
tgt.location = (0, -1, 0.9)
con = cam.constraints.new('TRACK_TO')
con.target = tgt
con.track_axis = 'TRACK_NEGATIVE_Z'
con.up_axis = 'UP_Y'
scene.camera = cam

# close-up camera for the carved gatehouse walls
cam2_data = bpy.data.cameras.new("cam2")
cam2_data.lens = 52
cam2 = bpy.data.objects.new("cam2", cam2_data)
bpy.context.collection.objects.link(cam2)
cam2.location = (7.5, 31.0, 14.5)
tgt2 = bpy.data.objects.new("target2", None)
bpy.context.collection.objects.link(tgt2)
tgt2.location = (0.0, 16.0, 1.2)
con2 = cam2.constraints.new('TRACK_TO')
con2.target = tgt2
con2.track_axis = 'TRACK_NEGATIVE_Z'
con2.up_axis = 'UP_Y'


def low_camera(name, loc, aim, lens):
    """Eye-level camera for judging the stone up close."""
    cdat = bpy.data.cameras.new(name)
    cdat.lens = lens
    cob = bpy.data.objects.new(name, cdat)
    bpy.context.collection.objects.link(cob)
    cob.location = loc
    t = bpy.data.objects.new(name + " target", None)
    bpy.context.collection.objects.link(t)
    t.location = aim
    con = cob.constraints.new('TRACK_TO')
    con.target = t
    con.track_axis = 'TRACK_NEGATIVE_Z'
    con.up_axis = 'UP_Y'
    return cob


low_camera("cam_nave", (2.2, 1.2, 1.55), (1.4, -19.0, 2.6), 22.0)     # down the nave to the apse
low_camera("cam_garden", (-23.6, 6.4, 1.5), (-15.2, 17.0, 1.1), 20.0)  # into the garden court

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
scene.render.filepath = os.path.join(OUT, "dungeon-manor-blender.png")
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = 0.85

bpy.ops.render.render(write_still=True)

# ----------------------------------------------------------------- outputs
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "dungeon-manor.blend"))
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, "dungeon-manor.glb"),
    export_format='GLB',
    export_apply=True,
    export_yup=True,
    export_cameras=False,
    export_lights=False,
)
print("DONE build+render+export")
