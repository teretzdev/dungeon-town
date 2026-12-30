"""Export the walker diorama for the web viewer.

glTF cannot carry procedural node trees, so every object gets a compact
Principled material keyed to its surface group before export. That keeps the
model light enough to orbit in a browser while the Cycles renders carry the
full detail.

    blender -b files/walker-diorama.blend -P walker_glb.py
"""
import bpy
import os

out = os.path.join(bpy.path.abspath("//"), "walker-diorama.glb")

# name: (red, green, blue, roughness, metallic)
PALETTE = {
    # walker hull and parts
    "hull armor": (0.110, 0.130, 0.110, 0.50, 0.55),
    "hull dark": (0.050, 0.058, 0.060, 0.55, 0.70),
    "hull light": (0.200, 0.220, 0.180, 0.45, 0.60),
    "weathered paint": (0.230, 0.115, 0.055, 0.72, 0.25),
    "leg metal": (0.081, 0.088, 0.098, 0.48, 0.85),
    "joint bronze": (0.128, 0.090, 0.038, 0.45, 0.88),
    "brass": (0.400, 0.270, 0.090, 0.35, 0.90),
    "rubber": (0.028, 0.028, 0.028, 0.90, 0.00),
    "track steel": (0.055, 0.055, 0.060, 0.78, 0.60),
    "warm window": (0.750, 0.415, 0.130, 0.35, 0.00),
    "flood lamp": (0.750, 0.815, 0.900, 0.20, 0.00),
    "dark glass": (0.040, 0.065, 0.090, 0.06, 0.00),
    "rust streak": (0.220, 0.105, 0.046, 0.90, 0.25),
    "tarpaulin": (0.180, 0.150, 0.100, 0.95, 0.00),
    "cargo paint": (0.165, 0.185, 0.120, 0.70, 0.30),
    # ground and shore
    "walker ground": (0.110, 0.105, 0.055, 0.94, 0.00),
    "track dirt": (0.180, 0.150, 0.110, 0.97, 0.00),
    "reeds": (0.147, 0.142, 0.052, 0.90, 0.00),
    "bark": (0.060, 0.045, 0.028, 0.90, 0.00),
    "foliage": (0.040, 0.070, 0.020, 0.80, 0.00),
    "foliage dark": (0.025, 0.045, 0.012, 0.80, 0.00),
    "timber": (0.100, 0.062, 0.032, 0.88, 0.00),
    "old timber": (0.055, 0.035, 0.020, 0.90, 0.00),
    "worn seat stone": (0.420, 0.380, 0.320, 0.85, 0.00),
    "iron": (0.050, 0.050, 0.050, 0.70, 0.50),
    "open water": (0.012, 0.038, 0.035, 0.12, 0.15),
}

GLOW = {
    "warm window": ((1.00, 0.62, 0.28), 4.5),
    "flood lamp": ((0.82, 0.92, 1.00), 9.0),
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
