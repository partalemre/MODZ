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

    def build(self, name, bevel=0.14, parent=None, loc=None):
        boxes = Boxes()
        s = self.cell
        near = ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))
        for (i, j, k), (color, fin) in self.cells.items():
            if all((i + a, j + b, k + c) in self.cells for a, b, c in near):
                continue
            boxes.add(i * s, j * s, k * s, s, s, s, color, fin, self.jitter)
        return boxes.build(name, bevel=bevel * s / 2 if bevel else 0, parent=parent, loc=loc)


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


def creature(name, sprite, bevel=0.13):
    """
    A villager as a small figure: root empty at its feet, facing -Y, with the parts `body`, `back`, `legA`, `legB`
    and `prop` as children (each its own object, so it can move as the sprite's groups do in the app).
    """
    cells = _grid(sprites()[sprite])
    root = empty(name)
    body_px = {p for p, stack in cells.items() if stack[-1][1] == 'bd'}
    dist = _edge_distance(body_px)
    parts = {'body': Boxes(), 'back': Boxes(), 'legA': Boxes(), 'legB': Boxes(), 'prop': Boxes()}
    J = 0.035

    for (px, py), stack in cells.items():
        color, cls = stack[-1]
        if color.startswith('rgba'):
            continue
        x, z = px - MID_X, GROUND_ROW - py - 1
        if cls == 'bd':
            half = min(HALF, 2.5 + 1.75 * (dist.get((px, py), 1) - 1))
            # A face detail (an eye, a glint) is a thin front plate over what lies under it.
            under = next((c for c, k in reversed(stack[:-1]) if k == 'bd' and c != color and not c.startswith('rgba')), None)
            is_detail = under is not None and (color == INK or (len(stack) > 2 and stack[-2][0] == INK))
            if is_detail:
                parts['body'].add(x, -half, z, 1, 2 * half, 1, under, 'toy', J)
                parts['body'].add(x, -half - 0.4, z, 1, 0.6, 1, color, 'gloss')
            else:
                parts['body'].add(x, -half, z, 1, 2 * half, 1, color, 'toy', J)
        elif cls == 'bk':
            parts['back'].add(x, -1.0, z, 1, 5.0, 1, color, 'toy', J)
        elif cls in ('la', 'lb'):
            key = 'legA' if cls == 'la' else 'legB'
            parts[key].add(x, -3.6, z, 1, 2, 1, color, 'toy', J)
            parts[key].add(x, 1.6, z, 1, 2, 1, color, 'toy', J)
        else:
            over_body = any(k == 'bd' for _, k in stack[:-1])
            if over_body:
                parts['prop'].add(x, -HALF - 2.0, z, 1, 2.0, 1, color, 'toy', J)
            else:
                parts['prop'].add(x, -1.6, z, 1, 3.2, 1, color, 'toy', J)
    built = {}
    for key, boxes in parts.items():
        built[key] = boxes.build(f'{name}.{key}', bevel=bevel, parent=root)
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
