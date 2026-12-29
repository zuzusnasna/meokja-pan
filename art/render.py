"""
통조림과 종이 말을 같은 빛 아래 세워 두고 찍는다. prints.tsx가 만든 라벨을 두르고, 찍은 사진은 finish.ts가 다듬는다.

    pip install bpy
    python art/render.py [크기] [표본 수] [이름-모습 ...]     예) python art/render.py 480 96 tuna-open

모습은 넷이다. closed 닫힌 통, open 쪽지가 꽂힌 열린 통, down 넘어진 통, stand 세워 둔 종이 말.
길이 1은 통 반지름쯤이고, 앞은 -Y, 위는 +Z다.
"""
import json
import os
import random
import sys
from math import cos, pi, radians, sin

import bpy  # bmesh와 mathutils는 bpy를 부른 뒤에야 불러올 수 있다
import bmesh
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = f'{HERE}/out'
SHAPES = json.load(open(f'{HERE}/shapes.json'))
OUTLINES = json.load(open(f'{OUT}/outlines.json'))

SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 480
SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 96

AROUND = 192  # 둘레를 나누는 수
FRAME = 2.6  # 화면 한 변에 담는 길이
PITCH = radians(25)  # 내려다보는 각도
HEADROOM = 0.42  # 열린 통은 뚜껑이 서므로 위로 이만큼 더 담는다
SEAT = {'mandu': 'C3311E', 'pot': '2D69AB', 'egg': '317A4C', 'chili': 'EFB11D', 'gimbap': 'C3311E', 'bungeo': '2D69AB'}


def linear(hexa):
    parts = [int(hexa[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in parts), 1)


# 재질 ------------------------------------------------------------------------


def material(name, **inputs):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    for key, value in inputs.items():
        m.node_tree.nodes['Principled BSDF'].inputs[key.replace('_', ' ')].default_value = value
    return m


def tin():
    return material('tin', Base_Color=(0.80, 0.77, 0.71, 1), Metallic=1.0, Roughness=0.27)


def printed(image, gloss=0.3):
    """그림을 찍은 종이. 인쇄 잉크가 빛에 떠 보이지 않게 조금 어둡게 찍는다."""
    m = material('print', Roughness=0.45, Coat_Weight=gloss, Coat_Roughness=0.2)
    nodes, links = m.node_tree.nodes, m.node_tree.links
    picture, ink = nodes.new('ShaderNodeTexImage'), nodes.new('ShaderNodeHueSaturation')
    picture.image = bpy.data.images.load(f'{OUT}/{image}.png')
    picture.interpolation = 'Cubic'
    ink.inputs['Saturation'].default_value = 1.06
    ink.inputs['Value'].default_value = 0.86
    links.new(picture.outputs['Color'], ink.inputs['Color'])
    links.new(ink.outputs['Color'], nodes['Principled BSDF'].inputs['Base Color'])
    return m


# 모양 ------------------------------------------------------------------------


def section(s, inset):
    """통을 가로로 자른 둘레의 점들. 뒤 가운데에서 왼쪽으로 돌아, 절반을 돌면 앞 가운데다."""
    if not s['box']:
        r = s['half'] - inset
        return [(-r * sin(2 * pi * i / AROUND), r * cos(2 * pi * i / AROUND)) for i in range(AROUND)]
    w, d = s['half'] - inset, s['depth'] - inset
    k = min(max(s['corner'] - inset, 0.03), w, d)
    x, y, arc = w - k, d - k, pi / 2 * k
    sides = [
        (x, lambda t: (-t, d)),
        (arc, lambda t: (-x - k * sin(t / k), y + k * cos(t / k))),
        (2 * y, lambda t: (-w, y - t)),
        (arc, lambda t: (-x - k * cos(t / k), -y - k * sin(t / k))),
        (2 * x, lambda t: (-x + t, -d)),
        (arc, lambda t: (x + k * sin(t / k), -y - k * cos(t / k))),
        (2 * y, lambda t: (w, -y + t)),
        (arc, lambda t: (x + k * cos(t / k), y + k * sin(t / k))),
        (x, lambda t: (x - t, d)),
    ]
    total, points = sum(length for length, _ in sides), []
    for i in range(AROUND):
        t = total * i / AROUND
        for length, at in sides:
            if t <= length:
                points.append(at(t))
                break
            t -= length
    return points


def rounded(profile, radius=0.014, steps=5):
    """꺾이는 자리를 둥글린다."""
    points = [profile[0]]
    for a, b, c in zip(profile, profile[1:], profile[2:]):
        a, b, c = Vector(a), Vector(b), Vector(c)
        r = min(radius, (a - b).length * 0.45, (c - b).length * 0.45)
        p, q = b + (a - b).normalized() * r, b + (c - b).normalized() * r
        points += [tuple(p * (1 - t) ** 2 + b * 2 * t * (1 - t) + q * t ** 2) for t in (i / steps for i in range(steps + 1))]
    return points + [profile[-1]]


def place(name, mesh, mat):
    data = bpy.data.meshes.new(name)
    mesh.to_mesh(data)
    data.materials.append(mat)
    thing = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(thing)
    return thing


def loft(name, loops, mat, cap=False, wrap=False):
    """둘레를 층층이 이어 겉면을 만든다. wrap이면 그림을 한 바퀴 두른다."""
    mesh = bmesh.new()
    uv = mesh.loops.layers.uv.new() if wrap else None
    rows = [[mesh.verts.new(p) for p in loop] for loop in loops]
    for k, (low, high) in enumerate(zip(rows, rows[1:])):
        for i in range(AROUND):
            j = (i + 1) % AROUND
            face = mesh.faces.new((low[i], low[j], high[j], high[i]))
            face.smooth = True
            if uv:
                v, up = k / (len(rows) - 1), (k + 1) / (len(rows) - 1)
                for corner, st in zip(face.loops, ((i, v), (i + 1, v), (i + 1, up), (i, up))):
                    corner[uv].uv = (st[0] / AROUND, st[1])
    if cap:
        mesh.faces.new(rows[-1]).smooth = True
    return place(name, mesh, mat)


def tab(z, mat):
    """따개"""
    path = bpy.data.curves.new('ring', 'CURVE')
    path.dimensions, path.bevel_depth, path.bevel_resolution = '3D', 0.028, 6
    line = path.splines.new('NURBS')
    line.points.add(23)
    for i, p in enumerate(line.points):
        p.co = (0.16 + 0.17 * cos(2 * pi * i / 24), 0.12 * sin(2 * pi * i / 24) - 0.02, z + 0.045, 1)
    line.use_cyclic_u = True
    path.materials.append(mat)
    ring = bpy.data.objects.new('ring', path)
    bpy.context.collection.objects.link(ring)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.075, location=(-0.06, -0.02, z + 0.035))
    rivet = bpy.context.object
    rivet.scale = (1.5, 1.0, 0.42)
    bpy.ops.object.shade_smooth()
    rivet.data.materials.append(mat)
    bpy.context.view_layer.update()
    return [ring, rivet]


def rolled_lid(s, z, mat):
    """앞에서 뒤로 말아 연 뚜껑"""
    back = s['depth'] - 0.045
    roll = back * 2 / 3.5

    def bend(x, y, lift):
        turn = (back - y) / roll
        return (x, back - (roll - lift) * sin(turn), z + roll - (roll - lift) * cos(turn))

    rings = [(0.045, 0), (0.075, -0.018), (0.10, 0.01), (0.165, 0.01), (0.185, -0.012), (0.24, -0.012), (0.262, 0.01)]
    rings += [(0.262 + (back - 0.30) * t, 0) for t in (0.2, 0.4, 0.6, 0.8, 0.97)]
    lid = loft('lid', [[bend(x, y, lift) for x, y in section(s, inset)] for inset, lift in rings], mat, cap=True)
    lid.modifiers.new('thick', 'SOLIDIFY').thickness = 0.012


def slips(s):
    """통에 꽂힌 쪽지 여덟 장"""
    pick, paper = random.Random(7), printed('slip', gloss=0)
    wide = 0.42 if s['box'] else 0.36
    tall = min(s['height'] - 0.1, 0.95) + 0.05
    for sx, sy in [(-0.42, 0.42), (0.10, 0.52), (0.50, 0.30), (-0.62, 0.02), (0.02, 0.10), (0.62, -0.10), (-0.30, -0.30), (0.26, -0.40)]:
        up, bow = pick.uniform(0.12, 0.30) + (sy + 0.5) * 0.10, pick.uniform(-0.05, 0.05)
        mesh = bmesh.new()
        uv = mesh.loops.layers.uv.new()
        rows = [[mesh.verts.new((side * wide / 2, bow * sin(pi * t), s['height'] - tall + up + tall * t)) for side in (-1, 1)] for t in (i / 10 for i in range(11))]
        for i, (low, high) in enumerate(zip(rows, rows[1:])):
            face = mesh.faces.new((low[0], low[1], high[1], high[0]))
            face.smooth = True
            for corner, st in zip(face.loops, ((0, i), (1, i), (1, i + 1), (0, i + 1))):
                corner[uv].uv = (st[0], st[1] / 10)
        slip = place('slip', mesh, paper)
        slip.location = (sx * (s['half'] - 0.16), sy * (s['depth'] - 0.14), 0)
        slip.rotation_euler = (pick.uniform(-0.05, 0.10), pick.uniform(-0.12, 0.12) - sx * 0.05, pick.uniform(-0.5, 0.5))
        slip.modifiers.new('thick', 'SOLIDIFY').thickness = 0.006


def can(kind, state):
    s, metal = SHAPES[kind], tin()
    h, (low, high) = s['height'], s['label']
    rings = lambda profile: [[(x, y, z) for x, y in section(s, inset)] for inset, z in profile]
    wall = [(0.08, 0), (0, 0), (-0.028, 0.012), (-0.028, 0.055), (0.004, 0.075), (0.004, h - 0.075)]
    wall += [(-0.028, h - 0.055), (-0.028, h - 0.004), (0.022, h - 0.004)]
    parts = [loft('label', rings([(-0.004, low + (high - low) * i / 8) for i in range(9)]), printed(f'label-{kind}'), wrap=True)]
    if state == 'open':
        inside = [(0.030, h - 0.13), (0.012, h - 0.17), (0.012, 0.06), (0.10, 0.04)]
        loft('can', rings(rounded(wall + inside)), metal, cap=True)
        rolled_lid(s, h - 0.11, metal)
        return slips(s)
    top = h - 0.10
    lid = [(0.034, h - 0.11), (0.075, h - 0.128), (0.10, top), (0.165, top), (0.185, top - 0.022), (0.24, top - 0.022), (0.262, top)]
    # 가운데로 갈수록 살짝 오목해야 뚜껑에 빛이 번진다
    lid += [(0.262 + (s['depth'] - 0.30) * t, top - 0.03 * t * (2 - t)) for t in (0.25, 0.5, 0.75, 1)]
    parts += [loft('can', rings(rounded(wall + lid)), metal, cap=True), *tab(top - 0.02, metal)]
    if state == 'down':
        # 오른쪽으로 넘어져 뚜껑이 조금 보이게 돌아누웠다
        lie = Matrix.Translation((0, -0.42, s['half'] + 0.028)) @ Matrix.Rotation(radians(90), 4, 'Y') @ Matrix.Translation((0, 0, -h / 2))
        for part in parts:
            part.matrix_world = Matrix.Rotation(radians(-24), 4, 'Z') @ lie @ part.matrix_world


def piece(kind):
    """두꺼운 종이에 찍어 오린 말과 받침"""
    outline = OUTLINES[kind]
    unit, floor = 1.72 / 80, max(y for _, y in outline)
    at = [((x - 40) * unit, (floor - y) * unit + 0.10) for x, y in outline]
    board = bmesh.new()
    front, back = ([board.verts.new((x, side, z)) for x, z in at] for side in (-0.035, 0.035))
    for i in range(len(at)):
        j = (i + 1) % len(at)
        board.faces.new((front[i], front[j], back[j], back[i])).smooth = True
    board.faces.new(back)
    bmesh.ops.recalc_face_normals(board, faces=board.faces)
    face = bmesh.new()
    uv = face.loops.layers.uv.new()
    corners = {face.verts.new((x, -0.0352, z)): p for (x, z), p in zip(at, outline)}
    art = face.faces.new(corners)
    face.normal_update()
    if art.normal.y > 0:
        art.normal_flip()
    for corner in art.loops:
        x, y = corners[corner.vert]
        corner[uv].uv = (x / 80, 1 - y / 80)
    parts = [place('board', board, material('board', Base_Color=(0.90, 0.83, 0.68, 1), Roughness=0.8)), place('art', face, printed(f'food-{kind}', gloss=0.15))]
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=0.46, depth=0.17, location=(0, 0, 0.085))
    foot = bpy.context.object
    foot.scale = (1, 0.62, 1)
    bpy.ops.object.transform_apply(scale=True)
    edge = foot.modifiers.new('edge', 'BEVEL')
    edge.width, edge.segments = 0.035, 5
    bpy.ops.object.shade_smooth()
    foot.data.materials.append(material('foot', Base_Color=linear(SEAT[kind]), Roughness=0.34, Coat_Weight=0.4))
    for part in [*parts, foot]:
        part.rotation_euler = (0, 0, radians(-9))


# 찍기 ------------------------------------------------------------------------


def studio(headroom):
    """왼쪽 위에서 비추는 넓은 빛 하나와 오른쪽에서 받쳐 주는 약한 빛 하나"""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples, scene.cycles.use_denoising = SAMPLES, True
    scene.render.resolution_x, scene.render.resolution_y = SIZE, round(SIZE * (1 + headroom))
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Standard'

    world = scene.world = bpy.data.worlds.new('room')
    world.use_nodes = True
    nodes, links = world.node_tree.nodes, world.node_tree.links
    where, split, ramp = nodes.new('ShaderNodeTexCoord'), nodes.new('ShaderNodeSeparateXYZ'), nodes.new('ShaderNodeValToRGB')
    height = nodes.new('ShaderNodeMapRange')
    height.inputs['From Min'].default_value = -1
    stops = ramp.color_ramp.elements
    stops[0].position, stops[0].color = 0.40, (0.10, 0.075, 0.05, 1)
    stops[1].position, stops[1].color = 0.95, (1, 0.98, 0.94, 1)
    stops.new(0.52).color = (0.62, 0.57, 0.48, 1)
    links.new(where.outputs['Generated'], split.inputs[0])
    links.new(split.outputs['Z'], height.inputs[0])
    links.new(height.outputs[0], ramp.inputs[0])
    links.new(ramp.outputs[0], nodes['Background'].inputs[0])
    nodes['Background'].inputs[1].default_value = 0.46

    for at, wide, power, colour in [((-2.2, -2.7, 6.2), 2.4, 420, (1, 0.965, 0.90)), ((4.2, -2.6, 2.4), 2.4, 46, (0.93, 0.97, 1))]:
        lamp = bpy.data.lights.new('lamp', 'AREA')
        lamp.size, lamp.energy, lamp.color = wide, power, colour
        thing = bpy.data.objects.new('lamp', lamp)
        thing.location = at
        thing.rotation_euler = (Vector((0, 0, 0.5)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
        bpy.context.collection.objects.link(thing)

    bpy.ops.mesh.primitive_plane_add(size=40)
    bpy.context.object.is_shadow_catcher = True

    lens = bpy.data.cameras.new('camera')
    lens.type, lens.sensor_fit, lens.ortho_scale, lens.shift_y = 'ORTHO', 'HORIZONTAL', FRAME, headroom / 2
    camera = scene.camera = bpy.data.objects.new('camera', lens)
    aim = Vector((0.06, 0, 0.62))
    camera.location = aim + Vector((0, -cos(PITCH), sin(PITCH))) * 12
    camera.rotation_euler = (aim - camera.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.collection.objects.link(camera)
    return scene


everything = [f'{k}-{state}' for state in ('closed', 'open', 'down') for k in SHAPES] + [f'{k}-stand' for k in OUTLINES]
for name in sys.argv[3:] or everything:
    kind, state = name.split('-')
    scene = studio(HEADROOM if state == 'open' else 0)
    piece(kind) if state == 'stand' else can(kind, state)
    scene.render.filepath = f'{OUT}/{name}.png'
    bpy.ops.render.render(write_still=True)
    print('그림', name, flush=True)
