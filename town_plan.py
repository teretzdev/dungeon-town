"""Straight-down ortho plan, lit flat so the ring layout stays readable."""
import bpy
import math
import os

scene = bpy.context.scene
out = bpy.path.abspath("//")

# the raking sun that lights the hero shots would throw everything into shadow
bpy.data.objects["sun"].data.energy = 0.0
plan_sun = bpy.data.lights.new("plan sun", 'SUN')
plan_sun.energy = 2.8
plan_sun.angle = math.radians(20)
plan_sun.color = (1.0, 0.94, 0.86)
ob = bpy.data.objects.new("plan sun", plan_sun)
bpy.context.collection.objects.link(ob)
ob.rotation_euler = (0.10, 0.30, 0.0)

# seen from directly above the water mirrors the sky and burns out white
for m in bpy.data.materials:
    if m.name.startswith("water") and m.use_nodes:
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                n.inputs['Roughness'].default_value = 0.26

scene.camera = bpy.data.objects["cam_plan"]
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 34
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.045
scene.cycles.use_denoising = True
scene.render.resolution_x = 1280
scene.render.resolution_y = 1280
scene.render.image_settings.file_format = 'PNG'
scene.view_settings.view_transform = 'Standard'
scene.view_settings.look = 'None'
scene.view_settings.exposure = 0.0
scene.render.filepath = os.path.join(out, "dungeon-town-plan.png")
bpy.ops.render.render(write_still=True)
print("PLAN_DONE")
