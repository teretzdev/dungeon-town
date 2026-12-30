"""Export the crawler diorama for the web viewer.

glTF cannot carry procedural node trees, so every object gets a compact
Principled material keyed to its surface group before export. That keeps the
model light enough to orbit in a browser while the Cycles renders carry the
full detail.

    blender -b files/crawler-diorama.blend -P crawler_glb.py
"""
import bpy
import os

out = os.path.join(bpy.path.abspath("//"), "crawler-diorama.glb")

# name: (red, green, blue, roughness, metallic)
PALETTE = {
    # crawler hull and parts
    "crawler steel": (0.110, 0.128, 0.148, 0.50, 0.72),
    "crawler light steel": (0.160, 0.178, 0.198, 0.42, 0.78),
    "crawler dark steel": (0.054, 0.058, 0.065, 0.58, 0.70),
    "ochre armor": (0.255, 0.180, 0.065, 0.62, 0.35),
    "oxide red armor": (0.250, 0.074, 0.036, 0.66, 0.30),
    "faded blue armor": (0.070, 0.120, 0.150, 0.58, 0.42),
    "olive armor": (0.110, 0.140, 0.060, 0.60, 0.35),
    "piston chrome": (0.500, 0.520, 0.540, 0.16, 1.00),
    "rust streak": (0.205, 0.090, 0.035, 0.92, 0.25),
    "rubber tread": (0.033, 0.033, 0.036, 0.88, 0.00),
    "brass fittings": (0.380, 0.245, 0.080, 0.32, 0.90),
    "hazard paint": (0.510, 0.315, 0.050, 0.60, 0.20),
    "canvas tarp": (0.170, 0.145, 0.105, 0.95, 0.00),
    "lit window": (0.240, 0.120, 0.040, 0.25, 0.00),
    "cool lamp": (0.180, 0.230, 0.280, 0.20, 0.00),
    "red beacon": (0.550, 0.075, 0.045, 0.30, 0.00),
    "dark glass": (0.020, 0.038, 0.056, 0.06, 0.00),
    # ground and plants
    "wasteland ground": (0.190, 0.150, 0.090, 0.94, 0.00),
    "wasteland boulder": (0.150, 0.130, 0.106, 0.93, 0.00),
    "dry scrub": (0.115, 0.100, 0.041, 0.95, 0.00),
    "track dirt": (0.180, 0.150, 0.110, 0.97, 0.00),
    "bark": (0.060, 0.045, 0.028, 0.90, 0.00),
    "foliage": (0.040, 0.070, 0.020, 0.80, 0.00),
    "foliage dark": (0.025, 0.045, 0.012, 0.80, 0.00),
    "timber": (0.100, 0.062, 0.032, 0.88, 0.00),
    "old timber": (0.055, 0.035, 0.020, 0.90, 0.00),
    "iron": (0.050, 0.050, 0.050, 0.70, 0.50),
    "open water": (0.012, 0.038, 0.035, 0.12, 0.15),
}

GLOW = {
    "lit window": ((1.00, 0.56, 0.22), 4.2),
    "cool lamp": ((0.62, 0.82, 1.00), 6.0),
    "red beacon": ((1.00, 0.10, 0.04), 9.0),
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
