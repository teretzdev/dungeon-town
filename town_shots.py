"""Render the town's aerial and eye-level shots from the saved .blend."""
import bpy
import os

scene = bpy.context.scene
out = bpy.path.abspath("//")
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.045
scene.cycles.use_denoising = True
scene.render.image_settings.file_format = 'PNG'
scene.view_settings.exposure = 0.85


def shot(cam, w, h, samples, name):
    scene.camera = bpy.data.objects[cam]
    scene.render.resolution_x = w
    scene.render.resolution_y = h
    scene.cycles.samples = samples
    scene.render.filepath = os.path.join(out, name)
    bpy.ops.render.render(write_still=True)
    print("SHOT", name)


shot("cam", 860, 1120, 26, "dungeon-town-blender.png")
shot("cam_square", 1180, 760, 30, "dungeon-town-square.png")
print("SHOTS_DONE")
