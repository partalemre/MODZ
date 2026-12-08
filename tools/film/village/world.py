# Where everything stands. The road runs along x at y = 0, the camera looks from -y. Stations, left to right:
# the arrival and the guild hall, the river and its bridge, the gate and the strongroom, the square with its bell
# tower, board and store, the painter's house and the mill, and the flag on the last rise under the village's name.
import math
import random

import bpy

import lib
import props as P
from lib import Boxes

R = random.Random(23)

X0, X1 = -300, 930
Y0, Y1 = -112, 380
GATE_X = 215
VAULT_X = 282
SQUARE_X = 420
PAINT_X = 560
FLAG_X = 720
BRIDGE_X = 92


def river(y):
    return BRIDGE_X + 16 * math.sin(y / 55.0)


def ground_z(x, y):
    """The height of the grass at a place, as terrain() lays it."""
    if y <= 150:
        return 0
    rise = min(5, int((y - 150) / 46) + (1 if math.sin(x * 0.011) + math.sin(x * 0.027 + 2) > 0.7 else 0))
    return rise * 4


def wall(loc, cells, along='y', high=9):
    v = lib.Vox(2, 0.05)
    for n in range(cells):
        for k in range(high):
            for t in range(2):
                c = P.STONE[(n + k) % 3]
                if along == 'y':
                    v.put(t, n, k, c)
                else:
                    v.put(n, t, k, c)
        if n % 3 != 2:
            for t in range(2):
                if along == 'y':
                    v.put(t, n, high, P.STONE[1])
                else:
                    v.put(n, t, high, P.STONE[1])
    return v.build('wall', loc=loc)


def bell(loc):
    b = Boxes()
    for (w, z, h) in ((3, 6, 2), (5, 3.4, 2.6), (7, 1.2, 2.2), (8.4, 0, 1.2)):
        b.add(-w / 2, -w / 2, z - 8, w, w, h, P.GOLD, 'metal')
    b.add(-0.8, -0.8, -9.4, 1.6, 1.6, 1.6, '#8a6000', 'metal')
    return b.build('bell', bevel=0.3, loc=loc)


def key(loc):
    b = Boxes()
    for (x, z, w, h) in ((0, 0, 2, 9), (2, 0, 2.5, 1.6), (2, 3, 2, 1.6), (-2, 9, 6, 1.6), (-2, 13.4, 6, 1.6), (-2, 9, 1.6, 6), (2.4, 9, 1.6, 6)):
        b.add(x, -0.8, z, w, 1.6, h, P.GOLD, 'metal')
    return b.build('key', bevel=0.25, loc=loc)


def lantern(loc, color='#ffb86b'):
    b = Boxes()
    b.add(-2.5, -2.5, 0, 5, 5, 6.5, color, 'glow:lantern')
    b.add(-3, -3, 6.5, 6, 6, 1.0, '#6e4421', 'soft')
    b.add(-3, -3, -1.0, 6, 6, 1.0, '#6e4421', 'soft')
    return b.build('lantern', bevel=0.3, loc=loc)


def point(loc, color, energy, radius=3.0):
    light = bpy.data.lights.new('lampLight', 'POINT')
    light.color = color
    light.energy = energy
    light.shadow_soft_size = radius
    light.use_shadow = False
    ob = bpy.data.objects.new('lampLight', light)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    return ob


def build(scene):
    made = {'lamp_lights': [], 'stones': [], 'clouds': [], 'lanterns': [], 'happy': {}}

    P.terrain(X0, X1, Y0, Y1, 4, river)
    P.bridge((BRIDGE_X, 0, -0.5))

    # The road of steps, each with a cap that lights when the plan has walked over it.
    for i, x in enumerate(range(-150, 800, 18)):
        if abs(x - BRIDGE_X) < 26:
            continue
        b = Boxes()
        w, d = R.uniform(10.5, 12.5), R.uniform(8.5, 10.0)
        dy = R.uniform(-1.6, 1.6)
        b.add(x - w / 2, dy - d / 2, -0.3, w, d, 1.1, R.choice(['#dcc8a0', '#d2bc93', '#c6ae87']), 'soft', 0.03)
        b.build('stone', bevel=0.45, segments=3)
        cap = Boxes()
        cap.add(-w / 2 + 1.2, -d / 2 + 1.2, 0, w - 2.4, d - 2.4, 0.5, '#d6ffb0', 'glow:step')
        cap_ob = cap.build('cap', bevel=0.2, loc=(x, dy, 0.75))
        made['stones'].append((x, cap_ob))

    # Station: arrival, the guild hall where agents get their jobs.
    P.house((-112, 44, 0), w=32, d=18, h=12, roof=P.CLAY, roof_d=P.CLAY_D, door_x=13)
    P.house((-200, 96, 0), w=20, d=14, h=10, roof=P.SLATE, roof_d=P.SLATE_D)
    P.round_tree((-142, 36, 0), 1.15)
    P.round_tree((-10, 70, 0), 0.95)
    P.pine((-176, 30, 0), 1.0)
    P.fence((-40, 26, 0), 6)
    P.crate((-36, 34, 0))
    P.crate((-28, 36, 0), P.WOOD_D, 5)
    P.lamp((-66, 20, 0))
    P.lamp((60, 22, 0))
    made['lamp_lights'] += [point((-61, 18, 19), (1.0, 0.78, 0.45), 1.0), point((65, 20, 19), (1.0, 0.78, 0.45), 1.0)]
    P.house((20, 104, 0), w=22, d=14, h=10, roof=P.TEAL, roof_d=P.TEAL_D)
    P.round_tree((70, 62, 0), 1.05)
    P.bush((84, 24, 0), 1.0, '#f2727f')
    P.round_tree((158, 84, 0), 1.2)
    P.house((150, 120, 0), w=20, d=14, h=10, roof=P.PLUM, roof_d=P.PLUM_D)

    # Station: the gate, its wall and the strongroom.
    P.gate((GATE_X, 0, 0), span=18, h=34)
    made['portcullis'] = P.portcullis((GATE_X, 0, 30), span=17, h=30)
    wall((GATE_X - 2, 28, 0), 60, 'y')
    wall((GATE_X - 2, Y0, 0), 42, 'y', high=3)
    P.vault((VAULT_X, 34, 0))
    made['key'] = key((VAULT_X + 18, -4, -30))
    made['vault_x'] = VAULT_X + 18
    P.lamp((GATE_X + 38, 22, 0))
    made['lamp_lights'].append(point((GATE_X + 43, 20, 19), (1.0, 0.78, 0.45), 1.0))
    made['cart'] = P.cart((GATE_X - 80, -18, 0.6))
    P.pine((GATE_X - 30, 60, 0), 1.1)
    P.pine((GATE_X + 100, 96, 0), 1.2)
    P.round_tree((VAULT_X + 70, 60, 0), 1.0)

    # Station: the square.
    sq = Boxes()
    for i in range(-11, 12):
        for j in range(-2, 9):
            if abs(i) + max(0, j - 5) * 2 < 13 and not (-1 <= j <= 0):
                sq.add(SQUARE_X + i * 9 - 4.2, j * 9 + 6, -0.25, 8.4, 8.4, 0.9, R.choice(['#e0d2ba', '#d6c6ac', '#cab99f']), 'soft', 0.03)
    sq.build('plaza', bevel=0.3)
    P.tower((SQUARE_X - 11, 62, 0), w=11, h=34, clock=True, open_top=True)
    made['bell'] = bell((SQUARE_X, 73, 86))
    hands = Boxes()
    hands.add(-0.7, -0.6, 0, 1.4, 1.2, 6.4, P.INK, 'soft')
    made['hand_m'] = hands.build('hand_m', loc=(SQUARE_X, 59.2, 58))
    hand2 = Boxes()
    hand2.add(-0.8, -0.6, 0, 1.6, 1.2, 4.4, '#e0503f', 'soft')
    made['hand_h'] = hand2.build('hand_h', loc=(SQUARE_X, 59.0, 58))
    P.notice_board((SQUARE_X - 96, 30, 0))
    P.meter_silo((SQUARE_X + 92, 52, 0))
    gauge = Boxes()
    gauge.add(-2.6, -0.5, 0, 5.2, 1.0, 28, '#f2c14e', 'glow:gauge')
    made['gauge'] = gauge.build('gauge', loc=(SQUARE_X + 92, 37.4, 6))
    P.house((SQUARE_X - 150, 100, 0), w=22, d=14, h=11, roof=P.SLATE, roof_d=P.SLATE_D)
    P.house((SQUARE_X + 40, 112, 0), w=24, d=14, h=11, roof=P.CLAY, roof_d=P.CLAY_D)
    P.lamp((SQUARE_X - 50, 24, 0))
    P.lamp((SQUARE_X + 52, 24, 0))
    made['lamp_lights'] += [point((SQUARE_X - 45, 22, 19), (1.0, 0.78, 0.45), 1.0), point((SQUARE_X + 57, 22, 19), (1.0, 0.78, 0.45), 1.0)]
    P.round_tree((SQUARE_X - 128, 58, 0), 1.0)
    P.round_tree((SQUARE_X + 140, 70, 0), 1.1)
    made['flags'] = []
    for n in range(3):
        f = Boxes()
        f.add(-0.8, -0.8, 0, 1.6, 1.6, 18, P.WHITE, 'toy')
        f.add(0.8, -0.5, 9, 12, 1.0, 8.5, '#58c27a', 'toy')
        f.add(3.4, -0.8, 11.6, 1.6, 0.4, 1.6, P.WHITE, 'toy')
        f.add(5.0, -0.8, 10.0, 1.6, 0.4, 1.6, P.WHITE, 'toy')
        f.add(6.6, -0.8, 11.6, 1.6, 0.4, 1.6, P.WHITE, 'toy')
        f.add(8.2, -0.8, 13.2, 1.6, 0.4, 1.6, P.WHITE, 'toy')
        f.add(9.8, -0.8, 14.8, 1.6, 0.4, 1.6, P.WHITE, 'toy')
        made['flags'].append(f.build('check_flag', bevel=0.15, loc=(SQUARE_X - 92 + n * 16, 31, 33)))

    # Station: the painter and the mill.
    P.house((PAINT_X - 30, 44, 0), w=26, d=16, h=11, roof=P.TEAL, roof_d=P.TEAL_D, door_x=4)
    for n, c in enumerate(['#f2727f', '#f2c14e', '#7fb6e8']):
        pot = Boxes()
        pot.add(0, 0, 0, 4, 4, 4.4, P.STONE[0], 'soft')
        pot.add(0.5, 0.5, 4.4, 3, 3, 0.6, c, 'toy')
        pot.build('pot', bevel=0.3, loc=(PAINT_X + 32 + n * 6, 32 - n * 2, 0))
    P.windmill((PAINT_X + 46, 96, 0))
    made['blades'] = P.windmill_blades((PAINT_X + 46, 80.5, 40))
    P.house((PAINT_X + 30, 112, 0), w=20, d=14, h=10, roof=P.PLUM, roof_d=P.PLUM_D)
    P.house((FLAG_X + 118, 66, 0), w=20, d=14, h=10, roof=P.CLAY, roof_d=P.CLAY_D)
    P.round_tree((PAINT_X - 60, 66, 0), 1.1)
    P.lamp((PAINT_X + 70, 22, 0))
    made['lamp_lights'].append(point((PAINT_X + 75, 20, 19), (1.0, 0.78, 0.45), 1.0))

    # Station: the flag and the village's name.
    made['flag'] = P.flag((FLAG_X + 14, 6, 0))
    made['sign'] = P.word_sign((FLAG_X - 56, 176, 46), 'MODZ', cell=6)
    posts = Boxes()
    for px in (FLAG_X - 50, FLAG_X + 28, FLAG_X + 106):
        posts.add(px, 180, 0, 4, 4, 47, P.WOOD_D, 'soft', 0.05)
    posts.add(FLAG_X - 58, 179, 43, 172, 5, 3, P.WOOD_DD, 'soft', 0.05)
    posts.build('sign_posts', bevel=0.3)
    P.round_tree((FLAG_X - 90, 70, 0), 1.2)
    P.round_tree((FLAG_X + 96, 40, 0), 0.9)
    P.pine((FLAG_X + 60, 110, 0), 1.3)
    P.pine((FLAG_X - 110, 120, 0), 1.2)
    for n in range(22):
        lx = FLAG_X - 190 + n * 16 + R.uniform(-5, 5)
        made['lanterns'].append(lantern((lx, R.uniform(18, 110), -14)))
    for lx in (-150, 150, 350, 620, 700, 800):
        P.lamp((lx, 21, 0))
        made['lamp_lights'].append(point((lx + 5, 19, 19), (1.0, 0.78, 0.45), 1.0))

    # The woods behind and the small things in front.
    x = X0 + 20
    while x < X1 - 20:
        y = R.uniform(160, 350)
        if abs(x - river(y)) > 26:
            (P.pine if R.random() < 0.72 else P.round_tree)((x, y, ground_z(x, y)), R.uniform(0.9, 1.5))
        x += R.uniform(16, 34)
    x = X0 + 30
    while x < X1 - 30:
        y = R.uniform(-62, -22)
        if abs(x - river(y)) > 24 and abs(x - GATE_X) > 14:
            kind = R.random()
            if kind < 0.3:
                P.bush((x, y, 0), R.uniform(0.7, 1.1), R.choice([None, '#f2727f', '#f2c14e']))
            elif kind < 0.55:
                P.flowers((x, y, 0), R.randint(4, 7))
            elif kind < 0.75:
                P.tufts((x, y, 0))
            elif kind < 0.86:
                P.rock((x, y, 0), R.uniform(0.7, 1.0))
            else:
                P.mushroom((x, y, 0))
        x += R.uniform(14, 30)
    x = X0 + 40
    while x < X1 - 40:
        y = R.uniform(14, 30)
        if abs(x - river(y)) > 24 and abs(x - GATE_X) > 20 and abs(x - SQUARE_X) > 110:
            (P.flowers if R.random() < 0.5 else P.tufts)((x, y, 0), R.randint(3, 6))
        x += R.uniform(26, 60)

    for n in range(9):
        c = P.cloud((X0 + n * 190 + R.uniform(-40, 40), 520 + R.uniform(-40, 60), 150 + R.uniform(0, 90)), R.uniform(0.8, 1.3))
        made['clouds'].append(c)

    # Stars: far, small, lit only at night.
    stars = Boxes()
    for _ in range(150):
        s = R.uniform(4.0, 8.5)
        stars.add(R.uniform(X0 - 500, X1 + 500), 900, R.uniform(120, 760), s, s, s, '#fff6dc', 'glow:star')
    made['stars'] = stars.build('stars')
    made['sparks'] = []
    for n in range(8):
        sp = Boxes()
        sp.add(-1.6, -1.6, -1.6, 3.2, 3.2, 3.2, P.GOLD, 'glow:lantern')
        made['sparks'].append(sp.build('spark', bevel=0.3, loc=(SQUARE_X, 62, 82)))

    # The villagers: each built twice, as it works and as it cheers.
    for who in ('lead', 'tester', 'reviewer', 'writer', 'guard', 'runner', 'designer', 'builder', 'reader', 'scout'):
        root, parts = lib.creature(who, who)
        happy = lib.creature(f'{who}.happy', f'{who}-happy')[1]['body']
        happy.parent = root
        happy.hide_render = True
        worried = lib.creature(f'{who}.worried', f'{who}-worried')[1]['body']
        worried.parent = root
        worried.hide_render = True
        for extra in bpy.data.objects:
            if extra.name.startswith((f'{who}.happy.', f'{who}.worried.')) and extra not in (happy, worried):
                extra.hide_render = True
        made[who] = {'root': root, 'happy': happy, 'worried': worried, **parts}
        root.location = (0, 0, -200)

    sun = bpy.data.lights.new('sun', 'SUN')
    sun.angle = math.radians(5)
    sun_ob = bpy.data.objects.new('sun', sun)
    scene.collection.objects.link(sun_ob)
    made['sun'] = sun_ob
    fill = bpy.data.lights.new('fill', 'SUN')
    fill.angle = math.radians(40)
    fill.use_shadow = False
    fill_ob = bpy.data.objects.new('fill', fill)
    scene.collection.objects.link(fill_ob)
    fill_ob.rotation_euler = (math.radians(62), 0, math.radians(150))
    made['fill'] = fill_ob
    made['sky'] = lib.world_gradient(scene)

    cam = bpy.data.cameras.new('cam')
    cam.sensor_width = 36
    cam.dof.use_dof = True
    cam_ob = bpy.data.objects.new('cam', cam)
    scene.collection.objects.link(cam_ob)
    scene.camera = cam_ob
    made['cam'] = cam_ob
    made['aim'] = lib.empty('aim')
    track = cam_ob.constraints.new('TRACK_TO')
    track.target = made['aim']
    track.track_axis = 'TRACK_NEGATIVE_Z'
    track.up_axis = 'UP_Y'
    cam.dof.focus_object = made['aim']
    return made
