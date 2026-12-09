"""Export the ring court for the web viewer.

glTF cannot carry procedural node trees, so every object gets a compact
Principled material keyed to its surface group before export. That keeps the
model light enough to orbit in a browser while the Cycles renders carry the
full detail.

    blender -b files/arena-diorama.blend -P arena_glb.py
"""
import bpy
import os

out = os.path.join(bpy.path.abspath("//"), "arena-diorama.glb")

PALETTE = {
    "wall": (0.42, 0.38, 0.31, 1),
    "wall limestone": (0.42, 0.38, 0.31, 1),
    "ring ashlar": (0.46, 0.41, 0.34, 1),
    "cellar stone": (0.30, 0.27, 0.22, 1),
    "coping": (0.50, 0.45, 0.37, 1),
    "carved stone": (0.55, 0.50, 0.41, 1),
    "worn seat stone": (0.50, 0.46, 0.38, 1),
    "arena paving": (0.44, 0.41, 0.35, 1),
    "court paving": (0.42, 0.39, 0.33, 1),
    "timber": (0.24, 0.15, 0.08, 1),
    "old timber": (0.16, 0.10, 0.06, 1),
    "iron": (0.10, 0.10, 0.10, 1),
    "water": (0.05, 0.16, 0.15, 1),
    "puddle water": (0.04, 0.07, 0.06, 1),
    "foliage": (0.12, 0.22, 0.05, 1),
    "foliage dark": (0.07, 0.14, 0.03, 1),
    "grass": (0.14, 0.20, 0.06, 1),
    "bark": (0.14, 0.10, 0.06, 1),
    "soil": (0.10, 0.07, 0.04, 1),
    "sand": (0.52, 0.47, 0.37, 1),
    "packed earth": (0.28, 0.24, 0.17, 1),
    "banner cloth": (0.40, 0.10, 0.07, 1),
}

cache = {}


def flat(name, rough):
    key = (name, round(rough, 2))
    if key in cache:
        return cache[key]
    m = bpy.data.materials.new("web_" + name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs['Base Color'].default_value = PALETTE.get(name, (0.4, 0.4, 0.4, 1))
    b.inputs['Roughness'].default_value = rough
    if name in ("water", "puddle water"):
        b.inputs['Metallic'].default_value = 0.15
        b.inputs['Roughness'].default_value = 0.12
    cache[key] = m
    return m


for ob in bpy.data.objects:
    if ob.type != 'MESH':
        continue
    mats = []
    for slot in ob.material_slots:
        src = slot.material
        if not src:
            continue
        rough = 0.85
        if src.name in ("water", "puddle water"):
            rough = 0.12
        elif src.name.startswith("foliage") or src.name == "grass":
            rough = 0.8
        elif src.name in ("timber", "old timber"):
            rough = 0.9
        mats.append(flat(src.name, rough))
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
