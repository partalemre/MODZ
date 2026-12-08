# Shared pieces of the village: colours, finishes, voxel meshes and the creatures built from the app's own sprites.
# Runs inside Blender (blender -b -P ...). One unit is one pixel of a creature's 30x28 grid.
import json
import math
import os
import random

import bmesh
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'out')

INK = '#1f1e1d'


def lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def rgb(hex_color):
    """A #rrggbb colour (or css rgba) as linear RGBA."""
    h = hex_color.strip().lower()
    if h.startswith('rgba'):
        r, g, b, a = [float(v) for v in h[5:-1].split(',')]
        return (lin(r), lin(g), lin(b), a)
    h = h.lstrip('#')
    if len(h) == 3:
        h = ''.join(ch * 2 for ch in h)
    return (lin(int(h[0:2], 16)), lin(int(h[2:4], 16)), lin(int(h[4:6], 16)), 1.0)


# A finish is how a surface takes the light; its colour comes from the mesh, voxel by voxel.
FINISH = {
    'matte': dict(rough=0.9, coat=0.0),
    'roof': dict(rough=0.72, coat=0.0),
    'soft': dict(rough=0.7, coat=0.0),
    'toy': dict(rough=0.42, coat=0.25),
    'shell': dict(rough=0.62, coat=0.0),  # a creature's painted plastic: no coat, so cube edges do not catch the sky
    'gloss': dict(rough=0.2, coat=0.5),
    'metal': dict(rough=0.35, coat=0.0, metallic=0.9),
    'glow': dict(rough=0.5, coat=0.0, emit=1.0),
    'water': dict(rough=0.08, coat=0.6, alpha=0.82),
    'glass': dict(rough=0.05, coat=0.5, alpha=0.3),
}
_mats = {}


def finish(name):
    """The one material of a finish (or `glow:<group>` for lights that are keyed together)."""
    if name in _mats:
        return _mats[name]
    base = name.split(':')[0]
    spec = FINISH[base]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get('Principled BSDF')
    attr = nt.nodes.new('ShaderNodeAttribute')
    attr.attribute_name = 'Col'
    nt.links.new(attr.outputs['Color'], bsdf.inputs['Base Color'])
    if base == 'roof':
        # A skin change sweeps along the road: left of the `sweep` value every roof wears its second colour.
        geo = nt.nodes.new('ShaderNodeNewGeometry')
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        sweep = nt.nodes.new('ShaderNodeValue')
        sweep.name = 'sweep'
        sweep.outputs[0].default_value = -100000
        sub = nt.nodes.new('ShaderNodeMath')
        sub.operation = 'SUBTRACT'
        ramp = nt.nodes.new('ShaderNodeMapRange')
        ramp.inputs['From Min'].default_value = -6
        ramp.inputs['From Max'].default_value = 6
        hsv = nt.nodes.new('ShaderNodeHueSaturation')
        hsv.inputs['Hue'].default_value = 0.5 + 0.36
        hsv.inputs['Saturation'].default_value = 1.05
        mix = nt.nodes.new('ShaderNodeMixRGB')
        nt.links.new(geo.outputs['Position'], sep.inputs[0])
        nt.links.new(sweep.outputs[0], sub.inputs[0])
        nt.links.new(sep.outputs['X'], sub.inputs[1])
        nt.links.new(sub.outputs[0], ramp.inputs['Value'])
        nt.links.new(attr.outputs['Color'], hsv.inputs['Color'])
        nt.links.new(ramp.outputs['Result'], mix.inputs['Fac'])
        nt.links.new(attr.outputs['Color'], mix.inputs['Color1'])
        nt.links.new(hsv.outputs['Color'], mix.inputs['Color2'])
        nt.links.new(mix.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = spec['rough']
    bsdf.inputs['Metallic'].default_value = spec.get('metallic', 0.0)
    for key in ('Coat Weight', 'Clearcoat'):
        if key in bsdf.inputs:
            bsdf.inputs[key].default_value = spec['coat']
            break
    if 'emit' in spec:
        nt.links.new(attr.outputs['Color'], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = spec['emit']
    if 'alpha' in spec:
        bsdf.inputs['Alpha'].default_value = spec['alpha']
        try:
            m.surface_render_method = 'BLENDED'
        except Exception:
            pass
    _mats[name] = m
    return m


def glow_strength(name):
    """The socket that sets how bright a glow finish shines, to key it over the day."""
    return finish(name).node_tree.nodes.get('Principled BSDF').inputs['Emission Strength']


_rng = random.Random(7)


def tint(color, jitter):
    """A colour as linear RGBA, moved a little lighter or darker so no two voxels are quite the same."""
    r, g, b, a = rgb(color) if isinstance(color, str) else color
    if jitter:
        k = 1 + _rng.uniform(-jitter, jitter)
        r, g, b = min(1, r * k), min(1, g * k), min(1, b * k)
    return (r, g, b, a)


class Boxes:
    """Boxes of colour gathered into one mesh: add(x, y, z, w, d, h, colour, finish) with x,y,z the low corner."""

    def __init__(self):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.float_color.new('Col')
        self.fin = []
        self.count = 0

    def add(self, x, y, z, w, d, h, color, fin='soft', jitter=0.0):
        if fin not in self.fin:
            self.fin.append(fin)
        idx = self.fin.index(fin)
        rgba = tint(color, jitter)
        v = [self.bm.verts.new((x + dx * w, y + dy * d, z + dz * h)) for dz in (0, 1) for dy in (0, 1) for dx in (0, 1)]
        for quad in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)):
            f = self.bm.faces.new([v[i] for i in quad])
            f.material_index = idx
            for loop in f.loops:
                loop[self.col] = rgba
        self.count += 1
        return self

    def build(self, name, bevel=0.0, parent=None, loc=None, segments=2):
        me = bpy.data.meshes.new(name)
        self.bm.normal_update()
        self.bm.to_mesh(me)
        self.bm.free()
        for f in self.fin:
            me.materials.append(finish(f))
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        if bevel > 0:
            mod = ob.modifiers.new('bevel', 'BEVEL')
            mod.width = bevel
            mod.segments = segments
            mod.limit_method = 'ANGLE'
            for p in me.polygons:
                p.use_smooth = True
        if parent is not None:
            ob.parent = parent
        if loc is not None:
            ob.location = loc
        return ob


class Vox:
    """
    A voxel model: cells of one size, each with its colour and finish. Only cells that show are built, each its
    own little block, so a bevel gives every voxel a soft edge.
    """

    def __init__(self, cell=2.0, jitter=0.05):
        self.cell = cell
        self.jitter = jitter
        self.cells = {}

    def box(self, x, y, z, w, d, h, color, fin='soft'):
        for i in range(int(x), int(x + w)):
            for j in range(int(y), int(y + d)):
                for k in range(int(z), int(z + h)):
                    self.cells[(i, j, k)] = (color, fin)
        return self

    def put(self, i, j, k, color, fin='soft'):
        self.cells[(int(i), int(j), int(k))] = (color, fin)
        return self

    def carve(self, x, y, z, w, d, h):
        for i in range(int(x), int(x + w)):
            for j in range(int(y), int(y + d)):
                for k in range(int(z), int(z + h)):
                    self.cells.pop((i, j, k), None)
        return self

    def rows(self, x, y, z, rows, colors, fin='soft', axis='xz', depth=1):
        """Paint a picture, top row first: each letter a colour of `colors`, '.' nothing. `axis` xz faces the front."""
        for r, row in enumerate(rows):
            for c, ch in enumerate(row):
                if ch in colors:
                    f = fin if not isinstance(colors[ch], tuple) else colors[ch][1]
                    col = colors[ch] if not isinstance(colors[ch], tuple) else colors[ch][0]
                    for t in range(depth):
                        if axis == 'xz':
                            self.put(x + c, y + t, z + len(rows) - 1 - r, col, f)
                        else:
                            self.put(x + t, y + c, z + len(rows) - 1 - r, col, f)
        return self

    def build(self, name, bevel=0.14, parent=None, loc=None, segments=2):
        boxes = Boxes()
        s = self.cell
        near = ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))
        for (i, j, k), (color, fin) in self.cells.items():
            if all((i + a, j + b, k + c) in self.cells for a, b, c in near):
                continue
            boxes.add(i * s, j * s, k * s, s, s, s, color, fin, self.jitter)
        return boxes.build(name, bevel=bevel * s / 2 if bevel else 0, parent=parent, loc=loc, segments=segments)


def empty(name, parent=None, loc=(0, 0, 0)):
    ob = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    if parent is not None:
        ob.parent = parent
    return ob


_sprites = None


def sprites():
    global _sprites
    if _sprites is None:
        with open(os.path.join(OUT, 'creatures.json')) as fh:
            _sprites = json.load(fh)
    return _sprites


GROUND_ROW = 26  # the grid row the feet stand on
MID_X = 15
HALF = 6.0  # half the body's depth at its thickest
CORE = (7, 10, 23, 22)  # the middle every outfit is cut for, as the app draws it: x0, y0, x1, y1 (ends excluded)
CREATURE_JITTER = 0.03  # a toy's paint, not noise: neighbouring voxels differ only just
# How thick a piece outside the middle may grow (cells each side of its centre), by the group it is drawn in;
# flat things (a flag, a page, a shield) stay slabs, claws and a hermit's shell get some heft.
CAP = {'bk': 3, 'bd': 2, 'it': 2, 'pan': 2}
CAP_FLAT = 1


def _rgb255(c):
    """A sprite colour as (r, g, b) 0-255 and its alpha."""
    h = c.strip().lower()
    if h.startswith('rgba'):
        r, g, b, a = [float(v) for v in h[5:-1].split(',')]
        return (r, g, b), a
    h = h.lstrip('#')
    if len(h) == 3:
        h = ''.join(ch * 2 for ch in h)
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)), 1.0


def _paint(stack, keep):
    """The colour of the topmost entry `keep` accepts, laid over what lies under it when it is see-through."""
    entries = [c for c, cls in stack if keep(cls)]
    if not entries:
        return None
    rgb, a = _rgb255(entries[-1])
    for under in reversed(entries[:-1]):
        if a >= 1:
            break
        u, ua = _rgb255(under)
        rgb = tuple(a * x + (1 - a) * y for x, y in zip(rgb, u))
        a = a + (1 - a) * ua
    if a < 1:
        rgb = tuple(a * x + (1 - a) * 255 for x in rgb)
    return '#%02x%02x%02x' % tuple(int(round(v)) for v in rgb)


def _shade(color, k):
    r, g, b, a = rgb(color)
    return (min(1, r * k), min(1, g * k), min(1, b * k), a)


def _segments(pixels):
    """Each pixel's row run: (start, width) of the unbroken stretch of `pixels` it lies in."""
    runs = {}
    for px, py in pixels:
        if (px - 1, py) in pixels:
            continue
        w = 1
        while (px + w, py) in pixels:
            w += 1
        for i in range(w):
            runs[(px + i, py)] = (px, w)
    return runs


def _parts_of(pixels):
    """The 4-connected pieces of a set of pixels."""
    left, pieces = set(pixels), []
    while left:
        todo, piece = [left.pop()], set()
        while todo:
            p = todo.pop()
            piece.add(p)
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (p[0] + dx, p[1] + dy)
                if q in left:
                    left.remove(q)
                    todo.append(q)
        pieces.append(piece)
    return pieces


def _core_half(px, py):
    """The middle's depth at a pixel: a rounded box, full in the face, easing off toward every edge."""
    u = (px + 0.5 - (CORE[0] + CORE[2]) / 2) / ((CORE[2] - CORE[0]) / 2)
    v = (py + 0.5 - (CORE[1] + CORE[3]) / 2) / ((CORE[3] - CORE[1]) / 2)
    return max(3, round(HALF * ((1 - abs(u) ** 4) * (1 - abs(v) ** 4)) ** 0.25))


def _grid(rects):
    """The sprite as cells: for every pixel the colours painted there, in order, with their groups."""
    cells = {}
    for x, y, w, h, c, cls in rects:
        for px in range(int(x), int(x + w)):
            for py in range(int(y), int(y + h)):
                cells.setdefault((px, py), []).append((c.lower(), cls))
    return cells


def _edge_distance(pixels):
    """How many cells each pixel sits inside its own shape (1 at the rim)."""
    dist = {}
    frontier = [p for p in pixels if any((p[0] + dx, p[1] + dy) not in pixels for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for p in frontier:
        dist[p] = 1
    while frontier:
        nxt = []
        for x, y in frontier:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (x + dx, y + dy)
                if q in pixels and q not in dist:
                    dist[q] = dist[(x, y)] + 1
                    nxt.append(q)
        frontier = nxt
    return dist


def _is(cls):
    return lambda k: k == cls


def _xz(px, py):
    return px - MID_X, GROUND_ROW - py - 1


def _sculpt_core(v, cells, core, tones):
    """
    The middle as a rounded block of cubes: the sprite on its face, each row's edge colour wrapped round the sides
    and back (so a shirt goes all the way round), eyes and what it wears standing one cube proud.
    """
    front = {}
    runs = _segments(core)
    top, foot = CORE[1], CORE[3] - 1
    for (px, py) in core:
        stack = cells[(px, py)]
        color = _paint(stack, _is('bd'))
        start, w = runs[(px, py)]
        rim = _paint(cells[(start if px < MID_X else start + w - 1, py)], _is('bd'))
        side = _shade(rim, 0.86 + 0.14 * (foot - py) / (foot - top))
        drawn = [c.lower() for c, k in stack if k == 'bd']
        is_eye = color == INK or (len(drawn) > 1 and drawn[-2] == INK)
        h = _core_half(px, py)
        x, z = _xz(px, py)
        for j in range(-h + 1, h):
            v.put(x, j, z, side, 'shell')
        v.put(x, -h, z, color, 'shell')
        front[(px, py)] = -h
        if is_eye or color not in tones:
            v.put(x, -h - 1, z, color, 'gloss' if is_eye else 'shell')
            front[(px, py)] = -h - 1
    return front


def _sculpt_hat(v, cells, hat):
    """What sits on the head: round in plan, each row as deep as it is wide (a brim a disc, a crown a drum)."""
    front = {}
    runs = _segments(hat)
    for (px, py) in hat:
        start, w = runs[(px, py)]
        deep = min(w / 2, HALF + 1)
        t = (px + 0.5 - start - w / 2) / (w / 2)
        h = max(1, round(deep * math.sqrt(max(0.0, 1 - t * t))))
        rim = _paint(cells[(start if px < MID_X else start + w - 1, py)], _is('bd'))
        x, z = _xz(px, py)
        for j in range(-h + 1, h):
            v.put(x, j, z, _shade(rim, 0.95), 'shell')
        v.put(x, -h, z, _paint(cells[(px, py)], _is('bd')), 'shell')
        front[(px, py)] = -h
    return front


def _sculpt_piece(v, colors, piece, cap, shift=0):
    """A claw, a tail, a tool: thick in its middle, thinner at its edge, at most `cap` cubes each side of its centre."""
    dist = _edge_distance(piece)
    front = {}
    for p in piece:
        h = min(cap, dist[p])
        x, z = _xz(*p)
        for j in range(-h + shift, h + shift):
            v.put(x, j, z, colors[p] if j == -h + shift else _shade(colors[p], 0.92), 'shell')
        front[p] = -h + shift
    return front


BODY_CLASSES = ('bd', 'bk', 'la', 'lb')


def creature(name, sprite, bevel=0.0):
    """
    A villager as a small voxel figure: root empty at its feet, facing -Y, with the parts `body`, `back`, `legA`,
    `legB` and `prop` as children (each its own object, so it can move as the sprite's groups do in the app). The
    front shows the app's sprite pixel for pixel; the depth is sculpted: a rounded middle, a round hat, claws and
    tools with heft of their own, and the legs in pairs, front and back.
    """
    rects = sprites()[sprite]
    cells = _grid(rects)
    root = empty(name)
    tones = {r[4].lower() for r in rects if r[:4] in ([7, 11, 16, 10], [8, 10, 14, 1], [8, 21, 14, 1])}
    v = {k: Vox(1, CREATURE_JITTER) for k in ('body', 'back', 'legA', 'legB', 'prop')}

    body_px = {p for p, s in cells.items() if any(k == 'bd' for _, k in s)}
    core = {p for p in body_px if CORE[0] <= p[0] < CORE[2] and CORE[1] <= p[1] < CORE[3]}
    front = _sculpt_core(v['body'], cells, core, tones)
    front.update(_sculpt_hat(v['body'], cells, {p for p in body_px - core if p[1] < CORE[1]}))
    beside = {p for p in body_px - core if p[1] >= CORE[1]}
    for piece in _parts_of(beside):
        front.update(_sculpt_piece(v['body'], {p: _paint(cells[p], _is('bd')) for p in piece}, piece, CAP['bd']))

    back = {p for p, s in cells.items() if any(k == 'bk' for _, k in s)}
    for piece in _parts_of(back):
        _sculpt_piece(v['back'], {p: _paint(cells[p], _is('bk')) for p in piece}, piece, CAP['bk'], shift=1)

    for cls, part in (('la', 'legA'), ('lb', 'legB')):
        for p, s in cells.items():
            if any(k == cls for _, k in s):
                x, z = _xz(*p)
                color = _paint(s, _is(cls))
                for j in (-4, -3, 2, 3):
                    v[part].put(x, j, z, color if j in (-4, 2) else _shade(color, 0.9), 'shell')

    # What it carries: a piece that crosses the body is held in front of it, any other stands free beside it.
    is_prop = lambda k: k not in BODY_CLASSES  # noqa: E731
    held = {p for p, s in cells.items() if any(is_prop(k) for _, k in s)}
    for piece in _parts_of(held):
        colors = {p: _paint(cells[p], is_prop) for p in piece}
        over = [front[p] for p in piece if p in front]
        if over:
            for p in piece:
                x, z = _xz(*p)
                v['prop'].put(x, min(over) - 2, z, colors[p], 'shell')
                v['prop'].put(x, min(over) - 1, z, _shade(colors[p], 0.92), 'shell')
            continue
        groups = {k for p in piece for _, k in cells[p] if is_prop(k)}
        _sculpt_piece(v['prop'], colors, piece, max(CAP.get(k, CAP_FLAT) for k in groups))

    built = {key: vox.build(f'{name}.{key}', bevel=bevel, parent=root, segments=1) for key, vox in v.items()}
    for ob in built.values():
        # Each cube edge shades as the face it belongs to: a soft edge in silhouette, no bright seam across a body at night.
        if 'bevel' in ob.modifiers:
            ob.modifiers['bevel'].harden_normals = True
    print(f'creature {name}: {sum(len(ob.data.polygons) for ob in built.values()) // 6} cubes')
    return root, built


def look_at(ob, target):
    """Turn an object (a camera, a light) so it faces a point."""
    from mathutils import Vector
    direction = Vector(target) - ob.location
    ob.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def setup_render(scene, w=1280, h=720, samples=48):
    scene.render.resolution_x = w
    scene.render.resolution_y = h
    scene.render.resolution_percentage = 100
    for engine in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try:
            scene.render.engine = engine
            break
        except TypeError:
            continue
    ee = scene.eevee
    for attr, value in (('taa_render_samples', samples), ('use_raytracing', True), ('use_shadows', True),
                        ('shadow_ray_count', 2), ('shadow_step_count', 6), ('use_volumetric_shadows', True),
                        ('volumetric_tile_size', '4'), ('volumetric_samples', 64), ('volumetric_end', 2500.0),
                        ('volumetric_start', 1.0)):
        try:
            setattr(ee, attr, value)
        except Exception as error:
            print('eevee setting skipped:', attr, error)
    try:
        scene.view_settings.view_transform = 'Standard'
        scene.view_settings.look = 'None'
    except Exception as error:
        print('view transform skipped:', error)
    scene.render.image_settings.file_format = 'PNG'
    scene.render.film_transparent = False


def world_gradient(scene):
    """A sky that is a plain gradient from the horizon up; returns the nodes whose colours are keyed over the day."""
    world = bpy.data.worlds.new('sky')
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputWorld')
    bg = nt.nodes.new('ShaderNodeBackground')
    coord = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(coord.outputs['Generated'], sep.inputs[0])
    stops = {}
    for name in ('ground', 'horizon', 'zenith'):
        stops[name] = nt.nodes.new('ShaderNodeRGB')
    low = nt.nodes.new('ShaderNodeMapRange')
    low.inputs['From Min'].default_value = -0.10
    low.inputs['From Max'].default_value = 0.0
    high = nt.nodes.new('ShaderNodeMapRange')
    high.inputs['From Min'].default_value = 0.0
    high.inputs['From Max'].default_value = 0.3
    high.interpolation_type = 'SMOOTHSTEP'
    mix1 = nt.nodes.new('ShaderNodeMixRGB')
    mix2 = nt.nodes.new('ShaderNodeMixRGB')
    nt.links.new(sep.outputs['Z'], low.inputs['Value'])
    nt.links.new(sep.outputs['Z'], high.inputs['Value'])
    nt.links.new(low.outputs['Result'], mix1.inputs['Fac'])
    nt.links.new(stops['ground'].outputs[0], mix1.inputs['Color1'])
    nt.links.new(stops['horizon'].outputs[0], mix1.inputs['Color2'])
    nt.links.new(high.outputs['Result'], mix2.inputs['Fac'])
    nt.links.new(mix1.outputs['Color'], mix2.inputs['Color1'])
    nt.links.new(stops['zenith'].outputs[0], mix2.inputs['Color2'])
    nt.links.new(mix2.outputs['Color'], bg.inputs['Color'])
    nt.links.new(bg.outputs[0], out.inputs['Surface'])
    return {'ground': stops['ground'].outputs[0], 'horizon': stops['horizon'].outputs[0], 'zenith': stops['zenith'].outputs[0], 'strength': bg.inputs['Strength']}
