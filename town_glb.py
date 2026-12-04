"""Export the town scene for the web gallery."""
import bpy
import os

out = os.path.join(bpy.path.abspath("//"), "dungeon-town.glb")
bpy.ops.export_scene.gltf(
    filepath=out,
    export_format='GLB',
    export_apply=True,                       # bake displacement + subsurf
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6,
    export_cameras=False,
    export_lights=False,
)
print("GLB_DONE", os.path.getsize(out))
