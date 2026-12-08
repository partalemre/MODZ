# What happens in the village, second by second: the day's light, the camera's one long move and the villagers.
# Times are film seconds (see ../timeline.json for the beats the edit shares); frame = round(t * fps).
import json
import math
import os

import bpy

import lib
import world as W
from lib import Boxes

HERE = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(HERE, '..', 'timeline.json')) as fh:
    TL = json.load(fh)
T = TL['beats']
FPS = 30


def interp(kind):
    bpy.context.preferences.edit.keyframe_new_interpolation_type = kind


def key(target, path, t, value=None, index=-1):
    if value is not None:
        if index >= 0:
            getattr(target, path)[index] = value
        else:
            setattr(target, path, value)
    target.keyframe_insert(data_path=path, frame=t * FPS, index=index)


def lerp(a, b, k):
    return a + (b - a) * k


def piecewise(points, t):
    """A value along a list of (time, value) points, straight between them."""
    if t <= points[0][0]:
        return points[0][1]
    for (t0, v0), (t1, v1) in zip(points, points[1:]):
        if t <= t1:
            return lerp(v0, v1, (t - t0) / (t1 - t0)) if t1 > t0 else v1
    return points[-1][1]


# ---------------------------------------------------------------- the day

# Each look is lit as a whole: a warm key and cool sky in the shadows. The lowest stop shows at the horizon's edge, so it stays sky.
NIGHT = dict(zenith='#0f1946', horizon='#34489c', ground='#27336c', strength=1.0, sun='#bccbff', sun_e=2.6, elev=52, az=-28,
             fill='#7f90e6', fill_e=1.1, win=7.0, lamp=9.0, light=1.0, star=7.0)
DAWN = dict(zenith='#5a7fc8', horizon='#ffc29a', ground='#eab59a', strength=0.85, sun='#ffb174', sun_e=3.2, elev=14, az=62,
            fill='#93a6e6', fill_e=0.6, win=2.0, lamp=1.5, light=0.3, star=0.0)
DAY = dict(zenith='#4a8fe0', horizon='#bfe2fb', ground='#b4d8f0', strength=0.9, sun='#ffe9c8', sun_e=5.0, elev=44, az=-34,
           fill='#a7c4f4', fill_e=0.75, win=0.25, lamp=0.0, light=0.0, star=0.0)
DUSK = dict(zenith='#3f4797', horizon='#ff9f6c', ground='#d98a78', strength=1.05, sun='#ffa868', sun_e=4.8, elev=16, az=-66,
            fill='#8f95e8', fill_e=1.4, win=3.0, lamp=4.0, light=0.5, star=0.6)
NIGHT2 = dict(NIGHT, strength=1.1, sun_e=3.0, fill_e=1.3, light=0.6)
DAYLIGHT = [(0.0, NIGHT), (T['hit'] - 1.5, NIGHT), (T['hit'] + 0.9, DAWN), (T['scene1'] + 4.4, DAY), (T['scene4'] - 0.6, DAY),
            (T['scene4'] + 3.4, DUSK), (T['finale'] - 0.4, NIGHT2), (60, NIGHT2)]
LAMP_WATTS = 260000.0


def light_the_day(made):
    interp('BEZIER')
    sky = made['sky']
    sun, fill = made['sun'], made['fill']
    glows = {name: lib.glow_strength(name) for name in ('glow:win', 'glow:lamp', 'glow:star')}
    for t, look in DAYLIGHT:
        for name in ('zenith', 'horizon', 'ground'):
            key(sky[name], 'default_value', t, lib.rgb(look[name]))
        key(sky['strength'], 'default_value', t, look['strength'])
        key(sun.data, 'color', t, lib.rgb(look['sun'])[:3])
        key(sun.data, 'energy', t, look['sun_e'])
        key(sun, 'rotation_euler', t, (math.radians(90 - look['elev']), 0, math.radians(look['az'])))
        key(fill.data, 'color', t, lib.rgb(look['fill'])[:3])
        key(fill.data, 'energy', t, look['fill_e'])
        key(glows['glow:win'], 'default_value', t, look['win'])
        key(glows['glow:lamp'], 'default_value', t, look['lamp'])
        key(glows['glow:star'], 'default_value', t, look['star'])
        for lamp in made['lamp_lights']:
            key(lamp.data, 'energy', t, LAMP_WATTS * look['light'])
    interp('CONSTANT')
    stars = made['stars']
    for t, is_hidden in ((0, False), (T['hit'] + 0.6, True), (T['finale'] - 1.2, False)):
        stars.hide_render = is_hidden
        stars.keyframe_insert('hide_render', frame=t * FPS)
    interp('BEZIER')


# ---------------------------------------------------------------- who walks where

# The lead's place along the road over the film.
LEAD_X = [(0, -40), (T['scene1'] + 0.8, -40), (T['scene2'], W.GATE_X - 12), (T['scene2'] + 1.1, W.GATE_X + 30),
          (T['vault'] + 0.9, W.GATE_X + 30), (T['scene3'], W.VAULT_X - 6), (T['scene3'] + 4.2, W.SQUARE_X - 20),
          (T['bell'] + 0.8, W.SQUARE_X - 20), (T['finale'], W.FLAG_X - 76), (T['finale'] + 2.6, W.FLAG_X - 8), (60, W.FLAG_X - 8)]


def lead_x(t):
    return piecewise(LEAD_X, t)


def time_at(x):
    """When the lead first stands at x."""
    for (t0, x0), (t1, x1) in zip(LEAD_X, LEAD_X[1:]):
        if x1 > x0 and x0 <= x <= x1:
            return lerp(t0, t1, (x - x0) / (x1 - x0))
    return None


class Actor:
    """A villager with a place for every moment: `xs` (time, x) points, `y`, and when it acts or cheers."""

    def __init__(self, parts, xs, y=0.0, act=(), cheer=(), worry=(), yaw=0.0, drop=None, ys=None):
        self.parts, self.xs, self.y, self.act, self.cheer, self.worry, self.yaw, self.drop = parts, xs, y, act, cheer, worry, yaw, drop
        self.ys = ys

    def within(self, spans, t):
        return any(a <= t < b for a, b in spans)

    def pose(self, t):
        x = piecewise(self.xs, t)
        speed = (piecewise(self.xs, t + 0.05) - piecewise(self.xs, t - 0.05)) / 0.1
        walking = abs(speed) > 2
        z = 0.0
        if walking:
            z = 1.6 * abs(math.sin(t * math.pi / 0.3))
        if self.within(self.cheer, t):
            z = 5.0 * abs(math.sin((t + self.y * 0.013) * math.pi / 0.42))
        if self.drop and t < self.drop[1]:
            a, b, height = self.drop
            k = max(0.0, min(1.0, (t - a) / (b - a)))
            z = height * (1 - k) ** 1.6 if t >= a else height
            x += 9 * math.sin(t * 2.4 + self.y) * (1 - k)
        return x, z, walking, speed

    def animate(self, t0, t1):
        root = self.parts['root']
        step = 1.0 / FPS
        n = int((t1 - t0) / step)
        was_cheer = None
        for f in range(n + 1):
            t = t0 + f * step
            x, z, walking, speed = self.pose(t)
            interp('LINEAR')
            key(root, 'location', t, (x, piecewise(self.ys, t) if self.ys else self.y, z))
            lean = max(-0.2, min(0.2, speed / 180.0))
            key(root, 'rotation_euler', t, (0, lean * 0.5, self.yaw + lean))
            phase = int(t / 0.25) % 2
            interp('CONSTANT')
            for leg, on in (('legA', 0), ('legB', 1)):
                key(self.parts[leg], 'location', t, (0, 0, 1.0 if walking and phase == on else 0.0))
            acting = self.within(self.act, t)
            interp('LINEAR')
            swing = math.sin(t * math.pi * 2) if acting else 0.0
            key(self.parts['prop'], 'location', t, (0, 0, 1.0 * max(0, swing)))
            key(self.parts['prop'], 'rotation_euler', t, (0, 0.12 * swing, 0))
            mood = 'happy' if self.within(self.cheer, t) else 'worried' if self.within(self.worry, t) else 'body'
            if mood != was_cheer:
                interp('CONSTANT')
                for name in ('body', 'happy', 'worried'):
                    ob = self.parts[name]
                    ob.hide_render = name != mood
                    ob.keyframe_insert('hide_render', frame=t * FPS)
                was_cheer = mood


def parachute(made, who, color, t_land):
    """A canopy over a helper as it comes down; it folds away when the helper lands."""
    b = Boxes()
    for i in range(-9, 10):
        for j in range(-5, 6):
            d = (i / 9.5) ** 2 + (j / 5.5) ** 2
            if d <= 1:
                h = 7 * math.sqrt(1 - d)
                b.add(i * 2, j * 2, 44 + h, 2, 2, 1.6, color if (i // 3) % 2 else '#f4f3ee', 'toy', 0.03)
    for (x, y) in ((-17, 0), (17, 0), (-9, -8), (9, 8)):
        b.add(x, y, 26, 0.5, 0.5, 20, '#f4f3ee', 'matte')
    ob = b.build(f'{who}.chute', bevel=0.2, parent=made[who]['root'])
    interp('BEZIER')
    key(ob, 'scale', t_land - 0.1, (1, 1, 1))
    key(ob, 'scale', t_land + 0.35, (0.01, 0.01, 0.01))
    key(ob, 'location', t_land - 0.1, (0, 0, 0))
    key(ob, 'location', t_land + 0.35, (0, 0, 30))


def direct_cast(made):
    hit, s1, s2, s3, s4, fin = T['hit'], T['scene1'], T['scene2'], T['scene3'], T['scene4'], T['finale']
    party = (fin + 2.8, 60)
    end = TL['plate_end']
    cast = {
        'lead': Actor(made['lead'], LEAD_X, 0, cheer=[party], worry=[(T['slam'] - 0.6, T['undo'])]),
        # The three helpers that drop in: one follows to the square and runs the tests, one checks the bridge,
        # one stays to write at the hall. All come running for the flag at the end.
        'tester': Actor(made['tester'], [(0, -6), (s1 + 3.3, -6), (s2 + 1.3, W.GATE_X - 12), (s2 + 2.2, W.GATE_X + 50), (s3 - 2.0, W.GATE_X + 50),
                                         (s3 + 1.2, W.SQUARE_X - 74), (fin - 1.6, W.SQUARE_X - 74), (fin + 2.4, W.FLAG_X - 46), (60, W.FLAG_X - 46)],
                        -3, act=[(s3 + 1.2, fin - 1.6)], cheer=[party, (T['bell'], T['bell'] + 1.6)], drop=(1.4, 2.9, 120)),
        'reviewer': Actor(made['reviewer'], [(0, 24), (s1 + 2.0, 24), (s1 + 3.4, W.BRIDGE_X - 34), (fin - 4.6, W.BRIDGE_X - 34), (fin + 2.5, W.FLAG_X - 112), (60, W.FLAG_X - 112)],
                          9, act=[(s1 + 3.4, fin - 4.6)], cheer=[party], drop=(1.75, 3.25, 130)),
        'writer': Actor(made['writer'], [(0, -78), (fin - 5.6, -78), (fin + 2.6, W.FLAG_X - 146), (60, W.FLAG_X - 146)],
                        -2, act=[(hit + 0.6, fin - 5.6)], cheer=[party], drop=(2.1, 3.6, 140)),
        'guard': Actor(made['guard'], [(0, W.GATE_X - 24), (fin - 3.2, W.GATE_X - 24), (fin + 2.5, W.FLAG_X + 40), (60, W.FLAG_X + 40)], -40,
                       act=[(T['slam'] - 0.2, T['slam'] + 1.6)], cheer=[party], yaw=0.45,
                       ys=[(0, -40), (fin - 3.2, -40), (fin + 2.5, 14), (60, 14)]),
        'runner': Actor(made['runner'], [(0, W.GATE_X - 104), (T['rush'], W.GATE_X - 104), (T['slam'], W.GATE_X - 38), (T['undo'], W.GATE_X - 38),
                                         (T['undo'] + 1.0, W.GATE_X - 104), (fin - 3.0, W.GATE_X - 104), (fin + 2.7, W.FLAG_X - 178), (60, W.FLAG_X - 178)],
                        -18, worry=[(T['slam'], T['undo'])], cheer=[party, (T['undo'] + 1.0, T['undo'] + 2.4)],
                        ys=[(0, -18), (T['rush'], -18), (T['slam'], 1), (T['undo'], 1), (T['undo'] + 1.0, -18), (fin - 3.0, -18), (fin + 2.7, 3), (60, 3)]),
        'designer': Actor(made['designer'], [(0, W.PAINT_X + 20), (fin - 1.0, W.PAINT_X + 20), (fin + 2.6, W.FLAG_X + 74), (60, W.FLAG_X + 74)], 24,
                          act=[(s4 - 1.0, fin - 1.0)], cheer=[party]),
        'builder': Actor(made['builder'], [(0, -128), (60, -128)], 26, act=[(0, 60)], yaw=0.35),
        'reader': Actor(made['reader'], [(0, W.SQUARE_X + 44), (fin - 0.6, W.SQUARE_X + 44), (fin + 2.7, W.FLAG_X + 104), (60, W.FLAG_X + 104)], 30,
                        act=[(0, fin - 0.6)], cheer=[party, (T['bell'], T['bell'] + 1.6)]),
        'scout': Actor(made['scout'], [(0, W.PAINT_X + 138), (60, W.PAINT_X + 138)], 34, act=[(0, 60)], cheer=[party], yaw=-0.3),
    }
    for actor in cast.values():
        actor.animate(TL['plate_start'], end)
    for who, color in (('tester', '#4fa3c7'), ('reviewer', '#6bb26f'), ('writer', '#b07cc6')):
        parachute(made, who, color, cast[who].drop[1])
    return cast


# ---------------------------------------------------------------- what the places do


def direct_places(made):
    interp('BEZIER')
    # The road's steps light as the lead walks over them.
    for x, cap in made['stones']:
        t = time_at(x)
        if t is None:
            lit = x < LEAD_X[0][1]
            cap.scale = (1, 1, 1) if lit else (0.01, 0.01, 0.01)
            continue
        key(cap, 'scale', t - 0.05, (0.01, 0.01, 0.01))
        key(cap, 'scale', t + 0.12, (1.25, 1.25, 3.0))
        key(cap, 'scale', t + 0.3, (1, 1, 1))
    key(lib.glow_strength('glow:step'), 'default_value', 0, 1.2)

    # The gate: bars up, slammed down in front of the cart, lifted again after the undo.
    bars = made['portcullis']
    key(bars, 'location', T['slam'] - 0.16, (W.GATE_X, 0, 30))
    key(bars, 'location', T['slam'], (W.GATE_X, 0, 1.5))
    key(bars, 'location', T['slam'] + 0.1, (W.GATE_X, 0, 4.4))
    key(bars, 'location', T['slam'] + 0.2, (W.GATE_X, 0, 1.5))
    key(bars, 'location', T['vault'] + 0.6, (W.GATE_X, 0, 1.5))
    key(bars, 'location', T['vault'] + 1.8, (W.GATE_X, 0, 30))

    # The cart: rushed at the gate, stopped short, rolled back where it was.
    cart = made['cart']
    interp('LINEAR')
    key(cart, 'location', T['rush'], (W.GATE_X - 80, -18, 0.6))
    interp('BEZIER')
    key(cart, 'location', T['slam'], (W.GATE_X - 14, 0, 0.6))
    key(cart, 'rotation_euler', T['slam'] - 0.1, (0, 0, 0))
    key(cart, 'rotation_euler', T['slam'] + 0.12, (0, -0.22, 0))
    key(cart, 'rotation_euler', T['slam'] + 0.4, (0, 0, 0))
    key(cart, 'location', T['undo'], (W.GATE_X - 14, 0, 0.6))
    key(cart, 'location', T['undo'] + 1.0, (W.GATE_X - 80, -18, 0.6))

    # The key hops off the road into the strongroom's door.
    k = made['key']
    vx = made['vault_x']
    key(k, 'location', T['vault'] + 0.4, (vx - 34, -6, -30))
    key(k, 'location', T['vault'] + 0.65, (vx - 34, -6, 14))
    key(k, 'location', T['vault'] + 1.2, (vx - 12, 10, 32))
    key(k, 'location', T['vault'] + 1.75, (vx, 30, 9))
    key(k, 'scale', T['vault'] + 1.55, (1, 1, 1))
    key(k, 'scale', T['vault'] + 1.85, (0.01, 0.01, 0.01))
    key(k, 'rotation_euler', T['vault'] + 0.5, (0, 0, 0))
    key(k, 'rotation_euler', T['vault'] + 1.75, (0, math.radians(360), 0))

    # The square: the checks' flags pop up, the gauge fills, the bell rings, the clock runs back at the undo.
    for n, flag in enumerate(made['flags']):
        t = T['flags'] + n * 0.4
        key(flag, 'scale', t - 0.02, (0.01, 0.01, 0.01))
        key(flag, 'scale', t + 0.16, (1.2, 1.2, 1.35))
        key(flag, 'scale', t + 0.34, (1, 1, 1))
    gauge = made['gauge']
    key(gauge, 'scale', T['gauge'], (1, 1, 0.12))
    key(gauge, 'scale', T['gauge'] + 1.5, (1, 1, 0.74))
    key(lib.glow_strength('glow:gauge'), 'default_value', 0, 2.2)
    bell = made['bell']
    for n, swing in enumerate((0, 0.5, -0.42, 0.32, -0.24, 0.16, -0.08, 0)):
        key(bell, 'rotation_euler', T['bell'] - 0.12 + n * 0.22, (0, swing, 0))
    for n, spark in enumerate(made['sparks']):
        ang = n * math.pi / 4
        x, y, z = spark.location
        key(spark, 'scale', T['bell'] - 0.05, (0.01, 0.01, 0.01))
        key(spark, 'location', T['bell'] - 0.05, (x, y, z))
        key(spark, 'scale', T['bell'] + 0.25, (1.5, 1.5, 1.5))
        key(spark, 'location', T['bell'] + 0.7, (x + 34 * math.cos(ang), y - 6, z + 26 * math.sin(ang) + 6))
        key(spark, 'scale', T['bell'] + 0.9, (0.01, 0.01, 0.01))
    for hand, turns in ((made['hand_m'], 1.0), (made['hand_h'], 0.12)):
        key(hand, 'rotation_euler', 0, (0, 0.6, 0))
        key(hand, 'rotation_euler', T['undo'], (0, 0.6 + 0.9 * turns, 0))
        key(hand, 'rotation_euler', T['undo'] + 1.0, (0, 0.6 + 0.9 * turns - 6.28 * turns * 2, 0))

    # The mill turns all day.
    interp('LINEAR')
    blades = made['blades']
    key(blades, 'rotation_euler', 0, (0, 0, 0))
    key(blades, 'rotation_euler', 60, (0, 60 * 1.1, 0))

    # Clouds drift.
    for n, cloud in enumerate(made['clouds']):
        x, y, z = cloud.location
        key(cloud, 'location', 0, (x, y, z))
        key(cloud, 'location', 60, (x + 130 + n * 9, y, z))

    # A change of skin sweeps over the roofs, left to right along the road.
    interp('BEZIER')
    sweep = lib.finish('roof').node_tree.nodes['sweep'].outputs[0]
    interp('CONSTANT')
    key(sweep, 'default_value', 0, -100000)
    interp('BEZIER')
    key(sweep, 'default_value', T['sweep'], W.SQUARE_X - 220)
    key(sweep, 'default_value', T['sweep'] + 2.6, W.X1 + 60)

    # Night at the flag: the name lights letter by letter, lanterns rise.
    sign = lib.glow_strength('glow:sign')
    key(sign, 'default_value', T['sign'] - 0.1, 0.0)
    key(sign, 'default_value', T['sign'] + 0.5, 9.0)
    key(lib.glow_strength('glow:lantern'), 'default_value', 0, 9.0)
    for n, lantern in enumerate(made['lanterns']):
        x, y, _ = lantern.location
        t0 = T['sign'] - 0.6 + (n % 7) * 0.22
        key(lantern, 'location', t0, (x, y, -12))
        key(lantern, 'location', t0 + 0.5, (x, y, 16))
        key(lantern, 'location', t0 + 6.5, (x + 14, y + 20, 150 + n * 6))
    flag = made['flag']
    key(flag, 'scale', T['finale'] + 2.5, (1, 1, 1))
    key(flag, 'scale', T['finale'] + 2.75, (1.12, 1.12, 1.2))
    key(flag, 'scale', T['finale'] + 3.0, (1, 1, 1))


# ---------------------------------------------------------------- the camera


def direct_camera(made, scene):
    cam, aim = made['cam'], made['aim']
    scene.unit_settings.scale_length = 0.0005
    cam.data.clip_end = 6000
    L = lead_x
    shots = [
        # t, camera place, where it looks, lens, f-stop
        (TL['plate_start'], (-28, -250, 15), (-28, 0, 14), 70, 3.2),
        (T['hit'] - 1.4, (-28, -250, 15), (-28, 0, 14), 70, 3.2),
        (T['hit'] + 0.2, (-30, -330, 96), (-6, 40, 30), 40, 4.0),
        (T['scene1'] + 2.4, (L(T['scene1'] + 2.4) + 4, -300, 66), (L(T['scene1'] + 2.4) + 22, 12, 26), 48, 3.4),
        (T['scene1'] + 6.4, (L(T['scene1'] + 6.4) + 6, -280, 58), (L(T['scene1'] + 6.4) + 20, 10, 25), 50, 3.4),
        (T['scene2'] + 0.8, (W.GATE_X - 170, -218, 60), (W.GATE_X - 20, 0, 22), 50, 3.4),
        (T['slam'] - 0.3, (W.GATE_X - 142, -172, 42), (W.GATE_X - 18, 0, 19), 56, 3.0),
        (T['undo'] + 0.9, (W.GATE_X - 96, -204, 50), (W.GATE_X - 12, 0, 19), 54, 3.2),
        (T['vault'] + 0.2, (W.GATE_X + 6, -300, 84), (W.GATE_X + 34, 8, 22), 44, 3.6),
        (T['vault'] + 1.7, (W.VAULT_X + 30, -222, 54), (W.VAULT_X + 14, 22, 20), 52, 3.2),
        (T['scene3'] + 2.6, (W.SQUARE_X - 86, -300, 72), (W.SQUARE_X - 30, 30, 34), 42, 3.6),
        (T['bell'] + 0.4, (W.SQUARE_X + 24, -292, 66), (W.SQUARE_X + 6, 34, 40), 42, 3.6),
        (T['scene4'] + 2.6, (L(T['scene4'] + 2.6) + 10, -348, 112), (L(T['scene4'] + 2.6) + 44, 60, 28), 38, 4.2),
        (T['finale'] - 0.2, (W.PAINT_X + 60, -350, 112), (W.PAINT_X + 100, 60, 30), 38, 4.4),
        (T['finale'] + 3.4, (W.FLAG_X - 80, -390, 150), (W.FLAG_X - 34, 74, 34), 38, 5.0),
        (T['dive'] + 0.2, (W.FLAG_X - 86, -384, 142), (W.FLAG_X - 34, 66, 30), 39, 5.0),
        (T['dive'] + 2.0, (W.FLAG_X - 15, -250, 34), (W.FLAG_X - 15, 0, 25), 46, 3.4),
        (TL['plate_end'], (W.FLAG_X - 15, -262, 36), (W.FLAG_X - 15, 0, 26), 46, 3.4),
    ]
    interp('BEZIER')
    for t, place, look, lens, fstop in shots:
        key(cam, 'location', t, place)
        key(aim, 'location', t, look)
        key(cam.data, 'lens', t, lens)
        key(cam.data.dof, 'aperture_fstop', t, fstop * 0.62)
    return shots


def direct(scene, made, fps):
    global FPS
    FPS = fps
    light_the_day(made)
    cast = direct_cast(made)
    direct_places(made)
    direct_camera(made, scene)
    interp('BEZIER')
    return cast
