"""Fast body preview: build the statue alone and look at it from three sides."""
import bpy
import math
import os
import sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
src = open(os.path.join(HERE, "blender_town.py")).read()
head_src = src.split("\nbuild_town()\n")[0]
exec(compile(head_src, "blender_town.py", "exec"), globals())

cube(0, 0, -0.6, 8, 8, 0.6, MAT_FLOOR)
founder_statue(0, 0, 0.0, scale=2.0)
print("OBJECTS", len(bpy.data.objects))
_h = bpy.data.objects["head"]
for _z in (1.78, 1.80, 1.82):
    band = [_v.co for _v in _h.data.vertices
            if abs(_v.co.z - (0.0 + _z * 2.0)) < 0.006]
    if band:
        print("NECK_BAND", _z, round(max(((_p.x) ** 2 + (_p.y - 0.04) ** 2) ** 0.5
                                        for _p in band) * 2.0, 4))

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
fill_d.energy = 900
fill_d.size = 8
fill_d.color = (0.55, 0.68, 0.9)
fill = bpy.data.objects.new("f", fill_d)
bpy.context.collection.objects.link(fill)
fill.location = (-5.0, 7.0, 10.0)
fill.rotation_euler = (math.radians(52), 0, math.radians(-145))

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 20
scene.cycles.use_denoising = True
scene.render.image_settings.file_format = 'PNG'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = 0.85
scene.render.resolution_x = 620
scene.render.resolution_y = 800


def shot(name, loc, aim, lens):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    ob = bpy.data.objects.new(name, cd)
    bpy.context.collection.objects.link(ob)
    ob.location = Vector(loc)
    ob.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    scene.camera = ob
    scene.render.filepath = "/tmp/%s.png" % name
    bpy.ops.render.render(write_still=True)
    print("BODY_SHOT", name)


scene.render.resolution_x = 944
scene.render.resolution_y = 608
shot("body_square", (0.0, 10.6, -0.17), (0.0, -27.0, 0.03), 21)
scene.render.resolution_x = 700
scene.render.resolution_y = 820
shot("body_34", (11.0, 12.6, 5.0), (0.0, 0.0, 3.1), 58)
shot("body_side", (-14.0, 1.6, 4.4), (0.0, 0.0, 3.1), 58)
shot("body_torso", (5.0, 8.6, 4.8), (0.0, 0.0, 3.6), 72)
print("BODY_DONE")
