# What the village is made of: ground, plants, houses and the special places each group of mods lives in.
# Every piece is a voxel model (lib.Vox); sizes are in cells unless a name says units.
import math
import random

import lib
from lib import Boxes, Vox

R = random.Random(11)

GRASS = ['#7fbd50', '#77b44a', '#87c357', '#71ab46']
DIRT = ['#9a6b45', '#8a5d3b', '#7d5536']
STONE = ['#c9c3b6', '#b9b4a8', '#a9a497']
WOOD = '#b07a45'
WOOD_D = '#8a5a30'
WOOD_DD = '#6e4421'
CREAM = '#f2e3c7'
CREAM_D = '#dfcaa6'
CLAY = '#d97757'
CLAY_D = '#b85a3e'
SLATE = '#5d7fc0'
SLATE_D = '#4c6a9c'
TEAL = '#44ad98'
TEAL_D = '#36907e'
PLUM = '#a878c0'
PLUM_D = '#8559a0'
GOLD = '#f2c14e'
GLOW = '#ffd98a'
WHITE = '#f4f3ee'
INK = '#2a2733'
LEAF = ['#63b05f', '#58a356', '#72bd67', '#4f964f']
PINE = ['#327f57', '#2b714f', '#246345']


def terrain(x0, x1, y0, y1, cell=4, river=None):
    """The ground: grass that rises in low steps toward the back, a cut edge of soil at the front, a river bed."""
    g = Vox(cell, 0.06)
    for i in range(int(x0 / cell), int(x1 / cell)):
        for j in range(int(y0 / cell), int(y1 / cell)):
            x, y = i * cell, j * cell
            rise = 0
            if y > 150:
                rise = min(5, int((y - 150) / 46) + (1 if math.sin(x * 0.011) + math.sin(x * 0.027 + 2) > 0.7 else 0))
            if river and abs(x - river(y)) < 13:
                g.put(i, j, -2, '#45afd3', 'water')
                g.put(i, j, -3, DIRT[1], 'matte')
                continue
            if river and abs(x - river(y)) < 18:
                g.put(i, j, -1, '#e0caa0', 'matte')
                continue
            for k in range(-1, rise):
                g.put(i, j, k, DIRT[(i + j + k) % 3] if k < rise - 1 else R.choice(GRASS), 'matte')
            if j == int(y0 / cell):
                for k in range(-7, -1):
                    g.put(i, j, k, DIRT[min(2, (-k) // 3)] if k < -2 else DIRT[0], 'matte')
    return g.build('terrain', bevel=0)


def stepping_stones(x0, x1, y=0, gap=18):
    """The plan's path: flat stones along the road, one a step."""
    b = Boxes()
    n = int((x1 - x0) / gap)
    for i in range(n + 1):
        x = x0 + i * gap + R.uniform(-1.5, 1.5)
        w = R.uniform(10, 12.5)
        d = R.uniform(8.5, 10.5)
        b.add(x - w / 2, y - d / 2 + R.uniform(-1.5, 1.5), -0.2, w, d, 1.0, R.choice(['#e8dab8', '#decfa9', '#d3c29c']), 'soft', 0.03)
    return b.build('stones', bevel=0.5, segments=3)


def round_tree(loc, size=1.0, leaf=None):
    v = Vox(2, 0.07)
    leaf = leaf or LEAF
    h = int(7 * size)
    v.box(-1, -1, 0, 2, 2, h, WOOD_D, 'matte')
    r = 5.2 * size
    cz = h + r - 1
    for i in range(-7, 8):
        for j in range(-7, 8):
            for k in range(-7, 8):
                d = math.sqrt(i * i + j * j + (k * 1.15) ** 2)
                if d <= r + R.uniform(-0.6, 0.3):
                    v.put(i, j, int(cz + k), leaf[(i + j + k) % len(leaf)] if k < 2 else leaf[2], 'soft')
    return v.build('tree', loc=loc)


def pine(loc, size=1.0, tones=None):
    v = Vox(2, 0.06)
    tones = tones or PINE
    v.box(-1, -1, 0, 2, 2, 4, '#7a5230', 'matte')
    z = 3
    for tier, half in enumerate([6, 5, 4, 3, 2, 1]):
        half = max(1, int(half * size))
        for k in range(2):
            hw = half - k
            if hw < 1:
                continue
            v.box(-hw, -hw, z, hw * 2, hw * 2, 1, tones[(tier + k) % len(tones)], 'soft')
            z += 1
    v.box(-1, -1, z, 2, 2, 1, tones[0], 'soft')
    return v.build('pine', loc=loc)


def bush(loc, size=1.0, berry=None):
    v = Vox(2, 0.07)
    r = 2.6 * size
    for i in range(-4, 5):
        for j in range(-4, 5):
            for k in range(0, 4):
                if math.sqrt(i * i + j * j + (k * 1.5) ** 2) <= r + R.uniform(-0.5, 0.2):
                    v.put(i, j, k, R.choice(LEAF), 'soft')
    if berry:
        for _ in range(4):
            v.put(R.randint(-2, 2), -int(r), R.randint(0, 2), berry, 'toy')
    return v.build('bush', loc=loc)


def flowers(loc, n=5, spread=10):
    b = Boxes()
    for _ in range(n):
        x, y = R.uniform(-spread, spread), R.uniform(-spread / 2, spread / 2)
        hgt = R.uniform(2, 4)
        b.add(x, y, 0, 0.7, 0.7, hgt, '#679c45', 'matte')
        c = R.choice(['#f2727f', '#f2c14e', '#f4f3ee', '#e07bc0', '#b19cf3'])
        b.add(x - 0.8, y - 0.4, hgt, 2.3, 1.5, 1.6, c, 'toy')
    return b.build('flowers', bevel=0.12, loc=loc)


def tufts(loc, n=6, spread=12):
    b = Boxes()
    for _ in range(n):
        x, y = R.uniform(-spread, spread), R.uniform(-spread / 2, spread / 2)
        for s in range(3):
            b.add(x + s * 0.9, y, 0, 0.7, 0.7, R.uniform(1.5, 3.5), R.choice(['#679c45', '#9cc766']), 'matte')
    return b.build('tufts', loc=loc)


def rock(loc, size=1.0):
    v = Vox(2, 0.06)
    for i in range(-2, 3):
        for j in range(-2, 2):
            for k in range(0, 3):
                if abs(i) + abs(j) * 1.2 + k * 1.4 <= 3.4 * size + R.uniform(-0.5, 0.3):
                    v.put(i, j, k, R.choice(STONE), 'soft')
    return v.build('rock', loc=loc)


def mushroom(loc):
    b = Boxes()
    b.add(-0.8, -0.8, 0, 1.6, 1.6, 2.4, WHITE, 'toy')
    b.add(-2.4, -2.4, 2.4, 4.8, 4.8, 1.6, '#f2727f', 'toy')
    b.add(-1.4, -1.4, 4.0, 2.8, 2.8, 1.0, '#f2727f', 'toy')
    b.add(-1.6, -2.6, 2.9, 1.0, 0.4, 0.8, WHITE, 'toy')
    b.add(0.8, -2.6, 3.2, 0.8, 0.4, 0.6, WHITE, 'toy')
    return b.build('mushroom', bevel=0.25, loc=loc)


def lamp(loc, group='lamp'):
    """A lamp post; its lantern glows with its group (keyed for the night)."""
    b = Boxes()
    b.add(-0.9, -0.9, 0, 1.8, 1.8, 22, '#4a4658', 'soft')
    b.add(-2.4, -2.4, 0, 4.8, 4.8, 1.6, '#4a4658', 'soft')
    b.add(-0.9, -0.9, 22, 7, 1.8, 1.4, '#4a4658', 'soft')
    b.add(3.2, -1.7, 16.5, 3.4, 3.4, 5, GLOW, f'glow:{group}')
    b.add(2.6, -2.3, 21.5, 4.6, 4.6, 1.0, '#4a4658', 'soft')
    b.add(2.6, -2.3, 15.6, 4.6, 4.6, 0.9, '#4a4658', 'soft')
    return b.build('lamp', bevel=0.2, loc=loc)


def fence(loc, n=6, along='x'):
    b = Boxes()
    for i in range(n):
        p = i * 7
        if along == 'x':
            b.add(p, 0, 0, 1.6, 1.6, 8, WOOD, 'soft', 0.05)
        else:
            b.add(0, p, 0, 1.6, 1.6, 8, WOOD, 'soft', 0.05)
    length = (n - 1) * 7 + 1.6
    for z in (2.6, 5.6):
        if along == 'x':
            b.add(0, 0.3, z, length, 1.0, 1.3, WOOD_D, 'soft', 0.05)
        else:
            b.add(0.3, 0, z, 1.0, length, 1.3, WOOD_D, 'soft', 0.05)
    return b.build('fence', bevel=0.15, loc=loc)


def _gable(v, x, y, z, w, d, roof, roof_d, over=1):
    """A roof with its ridge along x: each layer steps in from the front and the back."""
    layers = (d + 2 * over + 1) // 2
    for t in range(layers):
        y0 = y - over + t
        dd = d + 2 * over - 2 * t
        if dd <= 0:
            break
        for i in range(x - over, x + w + over):
            for j in range(y0, y0 + dd):
                edge = j in (y0, y0 + dd - 1)
                if edge or t == layers - 1:
                    v.put(i, j, z + t, roof_d if (i + t) % 4 == 0 else roof, 'roof')
                elif i in (x - over, x + w + over - 1):
                    v.put(i, j, z + t, CREAM_D, 'soft')


def _window(v, x, y, z, w=3, h=3, group='win', frame=WOOD_D):
    v.box(x - 1, y, z - 1, w + 2, 1, h + 2, frame, 'soft')
    v.box(x, y, z, w, 1, h, GLOW, f'glow:{group}')
    v.box(x + w // 2, y, z, 1, 1, h, frame, 'soft') if w >= 3 else None


def _door(v, x, y, z, w=4, h=7, color=WOOD_D):
    v.box(x - 1, y, z, w + 2, 1, h + 1, WOOD_DD, 'soft')
    v.box(x, y, z, w, 1, h, color, 'soft')
    v.put(x + w - 1, y - 1, z + 3, GOLD, 'metal')


def house(loc, w=24, d=16, h=11, wall=CREAM, roof=CLAY, roof_d=CLAY_D, chimney=True, group='win', sign=None, door_x=None):
    """A village house facing the road: door, lit windows, a stepped roof, a chimney."""
    v = Vox(2, 0.05)
    v.box(0, 0, 0, w, d, 2, STONE[1], 'soft')
    v.box(0, 0, 2, w, d, h - 2, wall, 'soft')
    v.carve(1, 1, 1, w - 2, d - 2, h)
    for i in (0, w - 1):
        v.box(i, 0, 0, 1, 1, h, WOOD_D, 'soft')
    v.box(0, 0, h - 1, w, 1, 1, WOOD_D, 'soft')
    dx = door_x if door_x is not None else w // 2 - 2
    _door(v, dx, 0, 1)
    for wx in range(3, w - 5, 6):
        if abs(wx - dx) > 4 and abs(wx + 3 - dx) > 1:
            _window(v, wx, 0, 5, group=group)
    _gable(v, 0, 0, h, w, d, roof, roof_d)
    if chimney:
        v.box(w - 6, d // 2, h + 3, 3, 3, 7, STONE[2], 'soft')
        v.box(w - 7, d // 2 - 1, h + 9, 5, 5, 1, STONE[0], 'soft')
    if sign:
        v.rows(dx - 1, -1, 9, sign['rows'], sign['colors'])
    return v.build('house', loc=loc)


def tower(loc, w=10, h=30, wall=STONE[0], roof=SLATE, roof_d=SLATE_D, group='win', clock=False, open_top=False):
    """A square tower with a pointed roof; `clock` puts a face on the front, `open_top` an arched bell room."""
    v = Vox(2, 0.05)
    v.box(0, 0, 0, w, w, h, wall, 'soft')
    v.carve(1, 1, 1, w - 2, w - 2, h)
    v.box(-1, -1, 0, w + 2, w + 2, 2, STONE[2], 'soft')
    for z in range(6, h - 8, 8):
        _window(v, w // 2 - 1, 0, z, 2, 3, group)
    v.box(-1, -1, h, w + 2, w + 2, 1, STONE[2], 'soft')
    top = h + 1
    if open_top:
        for (i, j) in ((0, 0), (w - 1, 0), (0, w - 1), (w - 1, w - 1)):
            v.box(i, j, top, 1, 1, 7, wall, 'soft')
        v.box(-1, -1, top + 7, w + 2, w + 2, 1, STONE[2], 'soft')
        top += 8
    for t in range((w + 2) // 2 + 1):
        s = w + 2 - 2 * t
        if s <= 0:
            break
        for i in range(-1 + t, -1 + t + s):
            for j in range(-1 + t, -1 + t + s):
                if i in (-1 + t, -2 + t + s) or j in (-1 + t, -2 + t + s) or s <= 2:
                    for k in range(2):
                        v.put(i, j, top + t * 2 + k, roof_d if (i + j + t) % 3 == 0 else roof, 'roof')
    v.put(w // 2, w // 2, top + ((w + 2) // 2) * 2 + 1, GOLD, 'metal')
    v.put(w // 2 - 1, w // 2, top + ((w + 2) // 2) * 2 + 1, GOLD, 'metal')
    if clock:
        cz = h - 9
        face = ['..wwww..', '.wwwwww.', 'wwwwwwww', 'wwwwwwww', 'wwwwwwww', 'wwwwwwww', '.wwwwww.', '..wwww..']
        v.rows(w // 2 - 4, -1, cz, face, {'w': WHITE})
        for (i, k) in ((3, 7), (4, 7), (0, 3), (0, 4), (7, 3), (7, 4), (3, 0), (4, 0)):
            v.put(w // 2 - 4 + i, -1, cz + k, INK, 'soft')
    return v.build('tower', loc=loc)


def gate(loc, span=18, h=34):
    """A tall arch over the road with a walk on top; the bars that drop are a separate object (see portcullis)."""
    v = Vox(2, 0.05)
    half = span // 2
    for j in (-half - 5, half):
        v.box(-4, j, 0, 8, 5, h, STONE[0], 'soft')
        v.box(-5, j - 1, 0, 10, 7, 2, STONE[2], 'soft')
        v.box(-5, j - 1, h, 10, 7, 1, STONE[2], 'soft')
        for i in range(-5, 5, 2):
            v.box(i, j - 1, h + 1, 1, 7, 2, STONE[1], 'soft')
        front = j if j < 0 else j + 4
        for z in (8, h - 9):
            _window(v, -1, front, z, 2, 3, 'win')
    v.box(-3, -half, h - 6, 6, span, 6, STONE[1], 'soft')
    v.box(-4, -half, h, 8, span, 1, STONE[2], 'soft')
    for j in range(-half, half, 2):
        v.box(-4, j, h + 1, 1, 1, 2, STONE[1], 'soft')
        v.box(3, j, h + 1, 1, 1, 2, STONE[1], 'soft')
    shield = ['.rrrrrr.', 'rrrwwrrr', 'rrrwwrrr', 'rwwwwwwr', 'rwwwwwwr', 'rrrwwrrr', '.rrwwrr.', '..rrrr..']
    v.rows(-4, -4, h - 9, shield, {'r': '#e0503f', 'w': WHITE}, axis='yz')
    return v.build('gate', loc=loc)


def portcullis(loc, span=17, h=30):
    """The bars of the gate, built hanging in the arch; the object is moved down to shut the road."""
    b = Boxes()
    for j in range(-span + 1, span, 5):
        b.add(-1.2, j, 0, 2.4, 2.0, h, '#4a4658', 'metal')
        b.add(-1.2, j - 0.4, -2.4, 2.4, 2.8, 2.6, '#4a4658', 'metal')
    for z in (5, 14, 23):
        b.add(-1.4, -span, z, 2.8, span * 2, 2.0, '#5c586c', 'metal')
    return b.build('portcullis', bevel=0.25, loc=loc)


def vault(loc):
    """The strongroom where secrets stay: thick stone, a round steel door with a gold key."""
    v = Vox(2, 0.05)
    w, d, h = 18, 14, 13
    v.box(0, 0, 0, w, d, h, STONE[1], 'soft')
    v.carve(1, 1, 1, w - 2, d - 2, h - 2)
    v.box(-1, -1, 0, w + 2, d + 2, 2, STONE[2], 'soft')
    v.box(-1, -1, h, w + 2, d + 2, 2, STONE[2], 'soft')
    for i in range(0, w, 3):
        v.box(i, -1, h + 2, 2, 1, 1, STONE[0], 'soft')
    door = ['..ssssss..', '.sdddddds.', 'sdddddddds', 'sdddggddds', 'sddggggdds', 'sddggggdds', 'sdddggddds', 'sdddddddds', '.sdddddds.', '..ssssss..']
    v.rows(w // 2 - 5, -1, 1, door, {'s': ('#8d94a0', 'metal'), 'd': ('#5c6470', 'metal'), 'g': (GOLD, 'metal')})
    emblem = ['.gg......', 'g..gggggg', 'g..g..g.g', '.gg......']
    v.rows(w // 2 - 4, -2, h + 3, emblem, {'g': (GOLD, 'metal')})
    v.box(w // 2 - 6, -1, h + 2, 12, 1, 6, STONE[2], 'soft')
    return v.build('vault', loc=loc)


def notice_board(loc):
    """The square's board: sheets of every project and check, pinned in rows."""
    v = Vox(1, 0.04)
    v.box(0, 0, 0, 2, 2, 30, WOOD_D, 'soft')
    v.box(42, 0, 0, 2, 2, 30, WOOD_D, 'soft')
    v.box(-2, 0, 9, 48, 2, 20, WOOD, 'soft')
    v.box(-3, -1, 29, 50, 4, 2, CLAY, 'soft')
    v.box(-2, -2, 31, 48, 6, 2, CLAY_D, 'soft')
    sheets = [(1, 19, 9, 8, WHITE), (12, 20, 8, 7, '#fdf0c4'), (22, 18, 9, 9, WHITE), (33, 20, 9, 7, '#d9ecff'),
              (2, 10, 8, 7, '#fdf0c4'), (12, 11, 9, 7, WHITE), (23, 10, 8, 6, '#e3f5dc'), (33, 11, 9, 7, WHITE)]
    for x, z, w, h, c in sheets:
        v.box(x, -1, z, w, 1, h, c, 'soft')
        v.box(x + 1, -2, z + h - 2, 2, 1, 1, R.choice(['#6fc593', '#f2727f', '#7fb6e8', '#e9b949']), 'toy')
        for r in range(1, h - 2, 2):
            v.box(x + 1, -2, z + r, R.randint(3, w - 2), 1, 1, '#b4b2a6', 'matte')
    return v.build('board', bevel=0.1, loc=loc)


def meter_silo(loc):
    """The store with its gauge: how much of the day's budget is left. The level bar is a separate object."""
    v = Vox(2, 0.05)
    for k in range(0, 20):
        for i in range(-5, 6):
            for j in range(-5, 6):
                d = math.sqrt(i * i + j * j)
                if 4.3 <= d <= 5.4:
                    v.put(i, j, k, CREAM if k % 5 else WOOD_D, 'soft')
    for t in range(6):
        r = 6 - t
        for i in range(-r, r + 1):
            for j in range(-r, r + 1):
                if math.sqrt(i * i + j * j) <= r + 0.3:
                    v.put(i, j, 20 + t, TEAL_D if (i + j) % 3 == 0 else TEAL, 'roof')
    v.box(-2, -7, 2, 4, 2, 16, INK, 'soft')
    return v.build('silo', loc=loc)


def windmill(loc):
    v = Vox(2, 0.05)
    for k in range(0, 24):
        r = 6 - k * 0.11
        for i in range(-7, 8):
            for j in range(-7, 8):
                d = math.sqrt(i * i + j * j)
                if r - 1.1 <= d <= r:
                    v.put(i, j, k, CREAM if k > 2 else STONE[1], 'soft')
    for t in range(5):
        r = 5 - t
        for i in range(-r, r + 1):
            for j in range(-r, r + 1):
                if math.sqrt(i * i + j * j) <= r + 0.3:
                    v.put(i, j, 24 + t, PLUM_D if (i + j) % 3 == 0 else PLUM, 'roof')
    _door(v, -2, -6, 0, 4, 6)
    _window(v, -1, -6, 12, 2, 3)
    return v.build('windmill', loc=loc)


def windmill_blades(loc):
    """Four sails on a hub, turning about the y axis."""
    b = Boxes()
    b.add(-2, -1.5, -2, 4, 3, 4, WOOD_DD, 'soft')
    root = b.build('hub', bevel=0.2, loc=loc)
    for a in range(4):
        s = Boxes()
        s.add(-1, -1, 2, 2, 1.4, 30, WOOD_D, 'soft')
        for z in range(8, 30, 4):
            s.add(1, -0.6, z, 8, 0.8, 3, WHITE, 'soft', 0.04)
        sail = s.build('sail', bevel=0.12, parent=root)
        sail.rotation_euler = (0, a * math.pi / 2, 0)
    return root


def cloud(loc, size=1.0):
    v = Vox(6, 0.02)
    for (cx, w, hgt) in ((0, 7, 3), (-4, 4, 2), (5, 4, 2)):
        for i in range(int(-w * size), int(w * size) + 1):
            for j in range(-2, 3):
                for k in range(hgt):
                    if (i / (w * size)) ** 2 + (j / 2.5) ** 2 + (k / hgt) ** 2 * 0.6 <= 1:
                        v.put(cx + i, j, k, WHITE, 'matte')
    return v.build('cloud', bevel=0.3, loc=loc)


def flag(loc, color='#b19cf3'):
    """The flag at the road's end: where the plan arrives."""
    b = Boxes()
    b.add(-0.8, -0.8, 0, 1.6, 1.6, 34, WHITE, 'toy')
    b.add(-2, -2, 0, 4, 4, 1.4, STONE[1], 'soft')
    pole = b.build('flagpole', bevel=0.2, loc=loc)
    c = Boxes()
    for i in range(7):
        c.add(0.8 + i * 2, -0.5, 24 + (1 if i % 2 else 0), 2, 1, 9 - (i // 3), color, 'toy', 0.03)
    c.build('flagcloth', bevel=0.15, parent=pole)
    return pole


def crate(loc, color=WOOD, s=6):
    b = Boxes()
    b.add(0, 0, 0, s, s, s, color, 'soft', 0.05)
    for z in (0, s - 1):
        b.add(-0.3, -0.3, z, s + 0.6, s + 0.6, 1, WOOD_D, 'soft')
    return b.build('crate', bevel=0.2, loc=loc)


def cart(loc, load='#e0503f'):
    """A hand cart with a risky load: red boxes with a white band."""
    b = Boxes()
    b.add(-9, -6, 4, 18, 12, 1.6, WOOD, 'soft', 0.04)
    for (x, y, w, d) in ((-9, -6, 18, 1.2), (-9, 4.8, 18, 1.2), (-9, -6, 1.2, 12), (7.8, -6, 1.2, 12)):
        b.add(x, y, 5.6, w, d, 4, WOOD_D, 'soft', 0.04)
    for y in (-7.6, 6.2):
        for (dx, dz, w, h) in ((-2, 0, 4, 8), (-4, 2, 8, 4)):
            b.add(dx, y, dz, w, 1.4, h, INK, 'soft')
    b.add(9, -1, 6, 8, 2, 1.4, WOOD_D, 'soft')
    for (x, y, z) in ((-7, -4, 5.6), (-1, -4, 5.6), (-7, 0.5, 5.6), (-1, 0.5, 5.6), (-4, -2, 10.6)):
        b.add(x, y, z, 5.4, 4, 5, load, 'toy', 0.04)
        b.add(x - 0.1, y - 0.1, z + 1.8, 5.6, 4.2, 1.2, WHITE, 'toy')
    return b.build('cart', bevel=0.2, loc=loc)


def bridge(loc, length=44):
    b = Boxes()
    for i in range(int(length / 3)):
        x = -length / 2 + i * 3
        z = 2.2 * math.sin(math.pi * (i + 0.5) / (length / 3))
        b.add(x, -9, z, 2.6, 18, 1.4, WOOD if i % 2 else WOOD_D, 'soft', 0.05)
    for y in (-9.5, 8.3):
        for i in range(0, int(length / 3), 3):
            x = -length / 2 + i * 3
            z = 2.2 * math.sin(math.pi * (i + 0.5) / (length / 3))
            b.add(x, y, z, 1.4, 1.4, 8, WOOD_DD, 'soft')
        b.add(-length / 2, y + 0.2, 8, length, 1.0, 1.2, WOOD_DD, 'soft')
    return b.build('bridge', bevel=0.15, loc=loc)


LETTERS = {
    'M': ['X...X', 'XX.XX', 'X.X.X', 'X.X.X', 'X...X', 'X...X', 'X...X'],
    'O': ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
    'D': ['XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'XXXX.'],
    'Z': ['XXXXX', '....X', '...X.', '..X..', '.X...', 'X....', 'XXXXX'],
}


def word_sign(loc, word='MODZ', cell=5, color=WHITE, group='sign'):
    """The village's name in big voxel letters that light up at night."""
    v = Vox(cell, 0.02)
    x = 0
    for ch in word:
        v.rows(x, 0, 0, LETTERS[ch], {'X': (color, f'glow:{group}')}, depth=2)
        x += 7
    return v.build('sign', bevel=0.2, loc=loc)
