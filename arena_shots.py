"""Render the ring-court shots from the saved blend.

    blender -b files/arena-diorama.blend -P arena_shots.py -- [quick|full|hero2k] [shot...]

quick   560 px previews to preview-<name>.png, 14 samples
full    final stills to arena-<name>.png at the sizes below
hero2k  one 2048 px hero to arena-hero-2k.png, 112 samples
        (ARENA_RES / ARENA_SAMPLES override size and samples, for smoke tests)

Shot names: hero bowl gate west plan.
"""
import bpy
import os
import sys

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
mode = argv[0] if argv else "quick"
wanted = set(argv[1:])
out = bpy.path.abspath("//")
scene = bpy.context.scene

# name -> camera, width, height, samples at full quality
SHOTS = {
    "hero": ("cam_hero", 1200, 1200, 44),
    "bowl": ("cam_bowl", 1100, 785, 38),
    "gate": ("cam_gate", 1100, 785, 38),
    "west": ("cam_west", 1400, 1000, 110),
    "plan": ("cam_plan", 1100, 1100, 34),
}

scene.cycles.device = 'CPU'
scene.cycles.use_adaptive_sampling = True
scene.cycles.use_denoising = True
scene.cycles.denoiser = 'OPENIMAGEDENOISE'


def render(name, cam, width, height, samples, filename, threshold=None):
    scene.camera = bpy.data.objects[cam]
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.cycles.samples = samples
    if threshold is not None:
        scene.cycles.adaptive_threshold = threshold
    if name == "plan":
        scene.view_settings.view_transform = 'Standard'
        scene.view_settings.look = 'None'
        scene.view_settings.exposure = 0.0
    else:
        scene.view_settings.view_transform = 'AgX'
        scene.view_settings.look = 'AgX - Medium High Contrast'
        scene.view_settings.exposure = 0.55
    scene.render.filepath = os.path.join(out, filename)
    bpy.ops.render.render(write_still=True)
    print("SHOT", name, filename)


if mode == "hero2k":
    size = int(os.environ.get("ARENA_RES", "2048"))
    samples = int(os.environ.get("ARENA_SAMPLES", "112"))
    render("hero", "cam_hero", size, size, samples, "arena-hero-2k.png", 0.02)
else:
    quick = mode == "quick"
    for name, (cam, width, height, samples) in SHOTS.items():
        if wanted and name not in wanted:
            continue
        if quick:
            preview_width = 560
            render(name, cam, preview_width, round(preview_width * height / width), 14,
                   "preview-%s.png" % name, 0.07)
        else:
            render(name, cam, width, height, samples, "arena-%s.png" % name)

print("SHOTS_DONE")
