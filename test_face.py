"""Fast face preview: build only the statue and look closely at the head.

Runs the definitions half of blender_town.py (everything before the town is
built) so the sculpt being tested is exactly the one the town uses.
"""
import bpy
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
src = open(os.path.join(HERE, "blender_town.py")).read()
head_src = src.split("\nbuild_town()\n")[0]
exec(compile(head_src, "blender_town.py", "exec"), globals())

cube(0, 0, -0.6, 5, 5, 0.6, MAT_FLOOR)
founder_statue(0, 0, 0.0, scale=2.0)

world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.022, 0.030, 0.042, 1)
bg.inputs[1].default_value = 0.7

sun_d = bpy.data.lights.new("s", 'SUN')
sun_d.energy = 4.2
sun_d.angle = math.radians(9)
sun_d.color = (1.0, 0.92, 0.8)
sun = bpy.data.objects.new("s", sun_d)
bpy.context.collection.objects.link(sun)
sun.rotation_euler = (math.radians(52), 0, math.radians(-30))

fill_d = bpy.data.lights.new("f", 'AREA')
fill_d.energy = 220
fill_d.size = 4
fill_d.color = (0.55, 0.68, 0.9)
fill = bpy.data.objects.new("f", fill_d)
bpy.context.collection.objects.link(fill)
fill.location = (-2.4, 3.4, 5.2)
fill.rotation_euler = (math.radians(52), 0, math.radians(-145))

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 22
scene.cycles.use_denoising = True
scene.render.image_settings.file_format = 'PNG'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = 0.8
scene.render.resolution_x = 560
scene.render.resolution_y = 640


def cam(name, loc, aim, lens):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    ob = bpy.data.objects.new(name, cd)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    t = bpy.data.objects.new(name + "t", None)
    bpy.context.collection.objects.link(t)
    t.location = aim
    c = ob.constraints.new('TRACK_TO')
    c.target = t
    c.track_axis = 'TRACK_NEGATIVE_Z'
    c.up_axis = 'UP_Y'
    return ob


HEAD = (0.0, 0.02, 4.00)
for name, loc, lens in (("face_front", (0.22, 2.05, 4.10), 85),
                        ("face_34", (1.35, 1.50, 4.22), 90),
                        ("face_profile", (-2.30, 0.45, 4.05), 105),
                        ("statue_wide", (0.0, 11.5, 4.6), 55)):
    camob = cam(name, loc, HEAD, lens)
    scene.camera = camob
    scene.render.filepath = "/tmp/%s.png" % name
    bpy.ops.render.render(write_still=True)
    print("FACE_SHOT", name)
print("FACE_DONE")
