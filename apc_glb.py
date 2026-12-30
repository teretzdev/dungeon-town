"""Export the APC diorama for the web viewer.

glTF cannot carry procedural node trees, so every object gets a compact
Principled material keyed to its surface group before export. That keeps the
model light enough to orbit in a browser while the Cycles renders carry the
full detail.

    blender -b files/apc-diorama.blend -P apc_glb.py
"""
import bpy
import os

out = os.path.join(bpy.path.abspath("//"), "apc-diorama.glb")

# name: (red, green, blue, roughness, metallic)
PALETTE = {
    # APC hull and parts
    "apc camo olive": (0.055, 0.060, 0.028, 0.52, 0.30),
    "apc camo dark": (0.037, 0.043, 0.022, 0.52, 0.30),
    "apc plate": (0.100, 0.110, 0.066, 0.50, 0.35),
    "apc steel": (0.075, 0.072, 0.068, 0.45, 0.85),
    "apc steel dark": (0.035, 0.034, 0.033, 0.52, 0.80),
    "apc rubber": (0.028, 0.028, 0.027, 0.90, 0.00),
    "apc glass": (0.031, 0.050, 0.064, 0.05, 0.30),
    "apc rust": (0.220, 0.105, 0.042, 0.92, 0.15),
    "apc lamp warm": (0.950, 0.820, 0.550, 0.15, 0.00),
    "apc lamp red": (0.750, 0.075, 0.030, 0.20, 0.00),
    "apc canvas": (0.080, 0.082, 0.048, 0.95, 0.00),
    "apc brass": (0.400, 0.280, 0.110, 0.35, 0.90),
    "apc dirt": (0.105, 0.082, 0.055, 0.95, 0.00),
    # ground and plants
    "meadow ground": (0.110, 0.095, 0.055, 0.94, 0.00),
    "track dirt": (0.180, 0.150, 0.110, 0.97, 0.00),
    "bark": (0.060, 0.045, 0.028, 0.90, 0.00),
    "foliage": (0.040, 0.070, 0.020, 0.80, 0.00),
    "foliage dark": (0.025, 0.045, 0.012, 0.80, 0.00),
    "timber": (0.100, 0.062, 0.032, 0.88, 0.00),
    "old timber": (0.055, 0.035, 0.020, 0.90, 0.00),
    "worn seat stone": (0.420, 0.380, 0.320, 0.85, 0.00),
    "open water": (0.012, 0.038, 0.035, 0.12, 0.15),
}

GLOW = {
    "apc lamp warm": ((1.00, 0.80, 0.50), 28.0),
    "apc lamp red": ((1.00, 0.10, 0.03), 9.0),
}

cache = {}


def flat(name):
    if name in cache:
        return cache[name]
    col = PALETTE.get(name, (0.4, 0.4, 0.4, 0.85, 0.0))
    m = bpy.data.materials.new("web_" + name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs['Base Color'].default_value = (col[0], col[1], col[2], 1)
    b.inputs['Roughness'].default_value = col[3]
    b.inputs['Metallic'].default_value = col[4]
    if name in GLOW:
        gcol, gstr = GLOW[name]
        b.inputs['Emission Color'].default_value = (*gcol, 1)
        b.inputs['Emission Strength'].default_value = gstr
    cache[name] = m
    return m


for ob in bpy.data.objects:
    if ob.type != 'MESH':
        continue
    mats = []
    for slot in ob.material_slots:
        src = slot.material
        if not src:
            continue
        mats.append(flat(src.name))
    for i, m in enumerate(mats):
        if i < len(ob.material_slots):
            ob.material_slots[i].material = m

bpy.ops.export_scene.gltf(
    filepath=out,
    export_format='GLB',
    export_apply=False,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6,
    export_cameras=False,
    export_lights=False,
    export_yup=True,
)
print("GLB_DONE", os.path.getsize(out))
