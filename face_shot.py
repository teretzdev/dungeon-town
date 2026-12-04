"""Close-up of the founder's head in the finished square, for review."""
import bpy
import math
import os
from mathutils import Vector

scene = bpy.context.scene
out = bpy.path.abspath("//")
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 28
scene.cycles.use_denoising = True
scene.render.resolution_x = 900
scene.render.resolution_y = 1000
scene.render.image_settings.file_format = 'PNG'
scene.view_settings.exposure = 0.85

# frame the head from its actual bounds: the peak is the crown, so sit the
# camera a little below it and aim at the face, not the top of the skull
head = bpy.data.objects["head"]
bb = [head.matrix_world @ Vector(c) for c in head.bound_box]
lo = Vector((min(p.x for p in bb), min(p.y for p in bb), min(p.z for p in bb)))
hi = Vector((max(p.x for p in bb), max(p.y for p in bb), max(p.z for p in bb)))
ctr = (lo + hi) / 2.0
print("HEAD_BOUNDS", tuple(round(v, 3) for v in lo), tuple(round(v, 3) for v in hi))

aim = Vector((ctr.x, ctr.y, ctr.z - 0.30))
loc = Vector((ctr.x + 0.55, ctr.y + 3.30, ctr.z + 0.42))

cd = bpy.data.cameras.new("face cam")
cd.lens = 95
cam = bpy.data.objects.new("face cam", cd)
scene.collection.objects.link(cam)
cam.location = loc
cam.rotation_euler = (aim - loc).to_track_quat('-Z', 'Y').to_euler()

scene.camera = cam
scene.render.filepath = os.path.join(out, "dungeon-town-statue.png")
bpy.ops.render.render(write_still=True)
print("FACE_SHOT_DONE")
