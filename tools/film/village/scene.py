# The village: builds the whole place, its light over a day, the camera's one long move and what the villagers do.
# Run: blender -b -P tools/film/village/scene.py -- --still 12.0 --out /path/still.png [--res 1920x1350] [--samples 32]
#      blender -b -P tools/film/village/scene.py -- --frames 54-1335 --out /path/plates/  (frame = round(t * 30))
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402
import props as P  # noqa: E402
import world  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def opt(name, default=None):
    return args[args.index(name) + 1] if name in args else default


FPS = 30
res = [int(v) for v in opt('--res', '1920x1350').split('x')]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = FPS
lib.setup_render(scene, res[0], res[1], int(opt('--samples', '32')))
if opt('--rt') == '0':
    scene.eevee.use_raytracing = False
built = world.build(scene)
import show  # noqa: E402
show.direct(scene, built, FPS)
if opt('--fstop'):
    for fc_owner in (scene.camera.data,):
        fc_owner.animation_data_clear()
    scene.camera.data.dof.aperture_fstop = float(opt('--fstop'))
if opt('--unit'):
    scene.unit_settings.scale_length = float(opt('--unit'))

out = opt('--out', '/tmp/village')
if opt('--still') is not None:
    for i, t in enumerate(opt('--still').split(',')):
        scene.frame_set(round(float(t) * FPS))
        scene.render.filepath = out if out.endswith('.png') and ',' not in opt('--still') else os.path.join(out, f'still-{float(t):05.1f}.png')
        bpy.ops.render.render(write_still=True)
        print('wrote', scene.render.filepath)
elif opt('--frames') is not None:
    a, b = [int(v) for v in opt('--frames').split('-')]
    scene.frame_start, scene.frame_end = a, b
    scene.frame_step = int(opt('--step', '1'))
    scene.render.filepath = os.path.join(out, 'p')
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 96
    bpy.ops.render.render(animation=True)
if opt('--save'):
    bpy.ops.wm.save_as_mainfile(filepath=opt('--save'))
