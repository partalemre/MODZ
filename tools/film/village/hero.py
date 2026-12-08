# A look test: a few villagers on a patch of ground, to judge the figure's treatment before the village is built.
# Run: blender -b -P tools/film/village/hero.py -- <out.png> [pillow|slab]
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
out = args[0] if args else '/tmp/hero.png'
style = args[1] if len(args) > 1 else 'pillow'

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
lib.setup_render(scene, 1600, 900, 64)
lib.world_gradient(scene, '#7fb4e6', '#f6d9b8', '#6b8a5a', 1.0)

ground = lib.Boxes()
ground.add(-200, -200, -4, 400, 400, 4, lib.mat('#7dbb6a', 0.9))
ground.build('ground')
path = lib.Boxes()
for i in range(-6, 7):
    path.add(i * 14 - 5, -16 + (i % 2) * 3, 0, 10, 8, 0.8, lib.mat('#d9c7a3', 0.85))
path.build('stones', bevel=0.3)

cast = ['reviewer', 'lead', 'tester', 'writer', 'guard']
for i, who in enumerate(cast):
    root, parts = lib.creature(who, who, style=style)
    root.location = ((i - 2) * 36, (abs(i - 2)) * -6, 0)
    root.rotation_euler = (0, 0, math.radians((i - 2) * -9))

sun = bpy.data.lights.new('sun', 'SUN')
sun.energy = 4.0
sun.color = (1.0, 0.93, 0.82)
sun.angle = math.radians(6)
sun_ob = bpy.data.objects.new('sun', sun)
scene.collection.objects.link(sun_ob)
sun_ob.rotation_euler = (math.radians(52), math.radians(8), math.radians(-38))

cam = bpy.data.cameras.new('cam')
cam.lens = 70
cam.dof.use_dof = True
cam.dof.aperture_fstop = 2.0
cam_ob = bpy.data.objects.new('cam', cam)
scene.collection.objects.link(cam_ob)
cam_ob.location = (38, -190, 46)
lib.look_at(cam_ob, (0, 0, 13))
cam.dof.focus_distance = 195
scene.camera = cam_ob

scene.render.filepath = out
bpy.ops.render.render(write_still=True)
print('wrote', out)
