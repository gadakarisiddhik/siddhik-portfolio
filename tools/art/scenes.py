"""
Renders every illustration on the site with Blender (Cycles).

    pip install bpy pandas
    python scenes.py <output folder> <scene> [scene ...]      add --draft for a quick look

Each scene draws something the project really contains: the ten training rows of the marks
model, the correlation table of the Titanic data, and so on. Notes sit beside each one.
"""
import math, os, random, sys
import bpy
from mathutils import Vector

args = [a for a in sys.argv[1:] if not a.startswith('--')]
OUT, NAMES, DRAFT = args[0], args[1:], '--draft' in sys.argv
HERE = os.path.dirname(os.path.abspath(__file__))
FOREST, PALE, GOLD, ROSE, INK, LEAF = '#143C32', '#E6ECE7', '#FFA60A', '#E9477F', '#0A1D17', '#8FB8A2'

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c) + (1,)

cache = {}
def mat(color, rough=.42, metal=0., coat=0., glow=0.):
    key = (color, rough, metal, coat, glow)
    if key in cache: return cache[key]
    m = bpy.data.materials.new(str(key)); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = lin(color); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12
    if glow: b.inputs['Emission Color'].default_value = lin(color); b.inputs['Emission Strength'].default_value = glow
    cache[key] = m; return m

def done(o, m, bevel=0., smooth=True, seg=4):
    o.data.materials.clear(); o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
        o.modifiers.new('w', 'WEIGHTED_NORMAL')
    return o
def box(x, y, z, w, d, h, m, bevel=.04, rot=(0, 0, 0)):
    """z is the underside."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), rotation=rot); o = bpy.context.object; o.scale = (w, d, h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return done(o, m, bevel)
def cyl(x, y, z, r, h, m, bevel=.03, rot=(0, 0, 0), v=72, r2=None):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=v, location=(x, y, z + h / 2), rotation=rot)
    else: bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=h, vertices=v, location=(x, y, z + h / 2), rotation=rot)
    return done(bpy.context.object, m, bevel, smooth=v > 12)
def ball(x, y, z, r, m, s=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=48, ring_count=24, location=(x, y, z)); o = bpy.context.object; o.scale = s; return done(o, m)
def ring(x, y, z, R, r, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=96, minor_segments=20, location=(x, y, z), rotation=rot); return done(bpy.context.object, m)
def tube(pts, r, m, taper=None, smooth=True):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 8; c.resolution_u = 16; c.use_fill_caps = True
    s = c.splines.new('BEZIER' if smooth else 'POLY'); P = s.bezier_points if smooth else s.points; P.add(len(pts) - 1)
    for i, p in enumerate(pts):
        if smooth: P[i].co = p; P[i].handle_left_type = P[i].handle_right_type = 'AUTO'
        else: P[i].co = (*p, 1)
        P[i].radius = taper(i / (len(pts) - 1)) if taper else 1
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); c.materials.append(m); return o
def capsule(a, b, r, m1, m2):
    """A two-colour medicine capsule from a to b."""
    a, b = Vector(a), Vector(b); d = b - a; q = d.to_track_quat('Z', 'Y').to_euler()
    for p0, t, mm in ((a, 0, m1), (b, 1, m2)):
        mid = a + d * (.25 if t == 0 else .75)
        bpy.ops.mesh.primitive_cylinder_add(radius=r * (1 if t == 0 else 1.035), depth=d.length / 2, vertices=72, location=mid, rotation=q); done(bpy.context.object, mm, .008)
        ball(*p0, r * (1 if t == 0 else 1.035), mm)

def sheet(f, n=80, size=6., m=None, thick=.07, lines=0, lm=None):
    """A surface z = f(x, y) over a square."""
    v, fc = [], []
    for j in range(n + 1):
        for i in range(n + 1): x, y = (i / n - .5) * size, (j / n - .5) * size; v.append((x, y, f(x, y)))
    for j in range(n):
        for i in range(n): a = j * (n + 1) + i; fc.append((a, a + 1, a + n + 2, a + n + 1))
    me = bpy.data.meshes.new('s'); me.from_pydata(v, [], fc); o = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = thick; s.offset = 0
    for k in range(1, lines):
        u = (k / lines - .5) * size
        for flip in (0, 1):
            pts = [((t / 40 - .5) * size, u) if flip else (u, (t / 40 - .5) * size) for t in range(41)]
            tube([(x, y, f(x, y) + thick / 2) for x, y in pts], .016, lm, smooth=False)
    return o

def studio(floor, cam, look, lens=70, size=(1120, 1400), sun=(38, 0, -52), power=4.2, fill=.75, soft=5, shift=(0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=4000); done(bpy.context.object, mat(floor, .75), smooth=False)
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = lin('#FFFFFF'); bg.inputs[1].default_value = fill * .72
    # The camera sees the floor colour past the horizon; the light stays white.
    n = w.node_tree.nodes; b2 = n.new('ShaderNodeBackground'); b2.inputs[0].default_value = lin(floor); b2.inputs[1].default_value = .92; lp = n.new('ShaderNodeLightPath'); mx = n.new('ShaderNodeMixShader')
    L = w.node_tree.links.new; L(lp.outputs['Is Camera Ray'], mx.inputs[0]); L(bg.outputs[0], mx.inputs[1]); L(b2.outputs[0], mx.inputs[2]); L(mx.outputs[0], next(k for k in n if k.type == 'OUTPUT_WORLD').inputs[0])
    s = bpy.data.lights.new('sun', 'SUN'); s.energy = power * .74; s.angle = math.radians(soft); s.color = (1, .96, .9)
    o = bpy.data.objects.new('sun', s); o.rotation_euler = [math.radians(a) for a in sun]; bpy.context.collection.objects.link(o)
    c = bpy.data.cameras.new('c'); c.lens = lens; c.sensor_width = 36; c.clip_end = 500; c.shift_x, c.shift_y = shift
    o = bpy.data.objects.new('c', c); o.location = cam; o.rotation_euler = (Vector(look) - Vector(cam)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o)
    sc = bpy.context.scene; sc.camera = o; sc.render.resolution_x, sc.render.resolution_y = size

# ---------------------------------------------------------------- the nine projects

def marks():
    # The training table in marks_prediction.py: ten students, 1 to 10 hours, and their marks. Pencil height is the mark.
    y = [25, 35, 45, 55, 65, 75, 85, 95, 100, 100]
    mx, my = 5.5, sum(y) / 10; k = sum((i + 1 - mx) * (v - my) for i, v in enumerate(y)) / sum((i + 1 - mx) ** 2 for i in range(10))
    H = lambda v: v * .078
    for i, v in enumerate(y):
        x, h = (i - 4.5) * .92, H(v); body = mat(GOLD, .3, coat=.6)
        cyl(x, 0, 0, .36, h - .72, body, .02, v=6); cyl(x, 0, h - .72, .345, .5, mat('#F2D3A6', .7), 0, v=48, r2=.12); cyl(x, 0, h - .22, .12, .22, mat(INK, .4), 0, v=32, r2=.015)
    line = lambda i: H(my + k * (i + 1 - mx))
    tube([((-5.35), -.62, line(-.8)), (5.35, -.62, line(10.3))], .075, mat(FOREST, .3, coat=.5), smooth=False)
    studio(ROSE, (-8.5, -24, 13), (.05, 0, 3.55), 62, sun=(48, 0, -38), power=3.6)

def houses():
    # Rows from house_price_data.csv, the table the Streamlit app learns from. Footprint is area, height is price.
    import csv
    rows = list(csv.DictReader(open(os.path.join(HERE, 'house_rows.csv'))))
    for i, r in enumerate(rows):
        c, q = i % 5, i // 5; x, y = (c - 2) * 2.15, (q - 2.5) * 2.15
        w = .75 + float(r['Area_sqft']) / 5000 * .75; h = .35 + float(r['Price_INR']) / 4.2e7 * 3.4; on = i == 12
        a, b = (mat(ROSE, .4, coat=.3), mat(INK, .5)) if on else (mat(PALE, .55), mat(FOREST, .5))
        box(x, y, 0, w, w, h, a, .02)
        bpy.ops.mesh.primitive_cylinder_add(vertices=3, radius=1, depth=1, rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; bpy.ops.object.transform_apply(rotation=True)
        o.scale = (w * .66, w * 1.08, w * .42); o.location = (x, y, h + w * .2); done(o, b, .02, smooth=False)
        box(x, y - w / 2, 0, w * .24, .05, min(.5, h * .6), b, .01)
    studio(GOLD, (-13, -20, 19), (-.1, .1, .7), 66, sun=(46, 0, 40), power=3.4)

def airguard():
    # The parts in air_quality_monitor.ino: an MQ-2 gas sensor, an ESP32 board, a small OLED and a buzzer.
    board = mat(FOREST, .35, coat=.4); steel = mat('#C9CFCC', .28, 1.)
    box(0, 0, .25, 6.4, 8.2, .22, board, .1)
    for sx in (-2.9, 2.9):
        for sy in (-3.8, 3.8): cyl(sx, sy, 0, .2, .55, mat(GOLD, .3, .9))
        for i in range(15): cyl(sx * .93, -2.9 + i * .42, .46, .075, .1, mat(GOLD, .3, .9), .01, v=24)
    cyl(0, 1.75, .47, 1.95, .3, mat(PALE, .4)); cyl(0, 1.75, .77, 1.62, 1.35, mat(GOLD, .35, coat=.5), .08); ring(0, 1.75, 2.12, 1.45, .12, steel)
    ball(0, 1.75, 1.95, 1.36, mat('#7A817D', .4, .8), (1, 1, .42))
    for a in range(12):
        for q in range(1, 5): t = a / 12 * math.tau; rr = q * .28; cyl(math.cos(t) * rr, 1.75 + math.sin(t) * rr, 1.95 + .56 * math.sqrt(max(0, 1 - (rr / 1.36) ** 2)) - .02, .055, .05, mat(INK, .8), 0, v=16)
    box(.55, -2.15, .47, 3.2, 1.9, .3, mat(INK, .2, coat=1.), .06)
    for i, (w, c) in enumerate(((1.9, ROSE), (1.3, GOLD), (2.3, PALE))): box(-.8 + w / 2, -1.62 - i * .5, .775, w, .22, .02, mat(c, .4, glow=1.2), .005)
    cyl(-2, -2.2, .47, .62, .55, mat(INK, .35, coat=.4)); cyl(-2, -2.2, 1.0, .13, .04, mat('#000000', .9), 0)
    random.seed(4)
    for i in range(46):
        t = i / 46; a = random.random() * math.tau; rr = .3 + t * 2.4 * random.random(); ball(math.cos(a) * rr + t * .6, 1.75 + math.sin(a) * rr + t * 1.2, 2.9 + t * 3.4, .07 + .17 * random.random(), mat(ROSE if i % 5 == 0 else '#FFFFFF', .3, coat=.4))
    studio('#C9DACF', (-7, -17, 17.5), (.15, .55, 1.6), 62, sun=(40, 0, -48), power=3.3)

def health():
    # The inputs named in the repository description: patient data, documents, PDFs and images, read together.
    random.seed(9)
    for i in range(26):
        c = PALE if i % 7 else (GOLD if i % 2 else ROSE); box(random.uniform(-.14, .14), random.uniform(-.14, .14), i * .092, 5, 6.6, .075, mat(c, .7), .01, (0, 0, random.uniform(-.055, .055)))
    top = 26 * .092
    box(-.9, 2.2, top, 2.3, .32, .03, mat(FOREST, .6), .005)
    for i in range(3): box(-.45 - (i % 2) * .3, 1.5 - i * .42, top, 3.2 - (i % 2) * .6, .14, .025, mat(LEAF, .6), .005)
    pts = [(-3.4, -1.3), (-1.7, -1.3), (-1.3, -.75), (-.85, -1.3), (-.5, -1.3), (-.15, -2.0), (.45, 1.1), (1.0, -2.5), (1.35, -1.3), (1.8, -1.3), (2.15, -.85), (2.5, -1.3), (3.6, -1.3)]
    tube([(x, y, top + .2) for x, y in pts], .15, mat(ROSE, .25, coat=.8), smooth=False)
    for x, y in pts[1:-1]: ball(x, y, top + .2, .15, mat(ROSE, .25, coat=.8))
    for x in (-3.4, 3.6): ball(x, -1.3, top + .2, .34, mat(GOLD, .25, coat=.8))
    studio(FOREST, (-6.5, -14.5, 17), (.05, -.1, 1.1), 66, sun=(42, 0, -44), power=4.6, fill=.9)

def jarvis():
    # A voice assistant: a ring of voice levels around one listener.
    n = 44
    for i in range(n):
        a = i / n * math.tau; v = abs(math.sin(a * 3 + .5) * .6 + math.sin(a * 7 + 1.2) * .3 + math.sin(a * 2) * .35); h = .5 + v * 2.9; x, y = math.cos(a) * 3.35, math.sin(a) * 3.35
        m = mat(GOLD if v > .82 else PALE, .32, coat=.5); cyl(x, y, .17, .17, h, m, 0); ball(x, y, h + .17, .17, m); ball(x, y, .17, .17, m)
    cyl(0, 0, 0, 1.9, .3, mat(INK, .4, coat=.4), .1); ball(0, 0, 1.55, 1.35, mat(FOREST, .12, coat=1.)); ring(0, 0, .42, 1.55, .09, mat(GOLD, .3, coat=.5))
    studio(ROSE, (-7, -14, 16.5), (0, .1, .95), 66, sun=(45, 0, -40), power=3.5)

def titanic():
    # The correlation table main.py plots, computed from train.csv. Height and colour are the strength of each pair.
    import json
    M = json.load(open(os.path.join(HERE, 'titanic_corr.json')))['matrix']
    for i in range(7):
        for j in range(7):
            v = M[i][j]; h = .3 + abs(v) * (1.5 if i == j else 2.6); c = GOLD if i == j else ('#2C7A67' if v > .15 else (ROSE if v < -.25 else (LEAF if abs(v) > .07 else PALE)))
            box((j - 3) * 1.1, (3 - i) * 1.1, 0, 1.02, 1.02, h, mat(c, .38, coat=.35), .07)
    studio('#0F4A46', (11, -15, 19), (0, .1, .35), 66, sun=(48, 0, -30), power=4.4, fill=.9)

def mr360():
    # Medical representatives and their reports.
    box(0, 0, 0, 5.4, 7.4, .3, mat(INK, .4, coat=.4), .16); box(0, -.2, .3, 4.7, 6.3, .08, mat('#FFFFFF', .7), .02)
    box(0, 3.2, .3, 2.1, .62, .34, mat('#C9CFCC', .25, 1.), .1); cyl(0, 3.55, .3, .42, .3, mat('#C9CFCC', .25, 1.))
    for i in range(5):
        y = 1.75 - i * 1.02; on = i < 3
        box(-1.65, y, .38, .56, .56, .07, mat(GOLD if on else '#D5DED8', .4), .03)
        if on: tube([(-1.8, y + .02, .53), (-1.69, y - .12, .53), (-1.47, y + .17, .53)], .05, mat(INK, .4), smooth=False)
        box(.35 - (i % 2) * .22, y + .14, .38, 2.7 - (i % 2) * .45, .17, .03, mat(FOREST, .6), .005); box(-.15, y - .16, .38, 1.7, .12, .03, mat(LEAF, .6), .005)
    P, W, G = mat(ROSE, .22, coat=1.), mat('#FFFFFF', .22, coat=1.), mat(FOREST, .22, coat=1.)
    capsule((1.15, -3.0, .95), (3.5, -1.55, .72), .58, P, W); capsule((-3.6, -3.35, .5), (-2.55, -4.6, .5), .42, G, W); capsule((-3.9, 2.0, .4), (-3.35, 3.35, .4), .36, W, P)
    cyl(3.5, 2.6, 0, .72, .34, W, .1); cyl(3.0, 4.0, 0, .52, .3, P, .09); cyl(2.6, -4.6, 0, .6, .32, G, .1)
    studio(GOLD, (-5.5, -13, 18.5), (0, -.25, .2), 64, sun=(40, 0, -46), power=3.3)

def gym():
    # A gym and the business around it.
    rot = (0, math.pi / 2, 0)
    def dumb(x, y, z, a, s, c1, c2):
        parts = []
        parts.append(cyl(0, 0, 0, .2, 4.2, mat('#C9CFCC', .22, 1.), .02, rot))
        for k in (-1, 1):
            for r, t, dx, c in ((1.25, .5, 1.25, c1), (1.05, .42, 1.76, c2), (.8, .34, 2.18, c1)): o = cyl(0, 0, 0, r, t, mat(c, .32, coat=.5), .09, rot); o.location = (k * dx, 0, 0); parts.append(o)
        parts[0].location = (0, 0, 0)
        e = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(e)
        for p in parts: p.parent = e
        e.location = (x, y, z); e.rotation_euler = a; e.scale = (s, s, s)
    dumb(0, -.55, 1.38, (0, 0, .5), 1.1, GOLD, INK); dumb(-1.2, 2.6, .85, (0, 0, -.35), .68, ROSE, PALE)
    for i, (r, c) in enumerate(((1.3, PALE), (1.3, ROSE), (1.05, PALE), (.8, GOLD))): cyl(2.75, 2.75, i * .34, r, .32, mat(c, .35, coat=.4), .09)
    cyl(2.75, 2.75, 1.36, .22, .04, mat(INK, .5), 0)
    ring(-2.6, -3.1, .13, .8, .13, mat('#C9CFCC', .25, 1.)); ball(2.4, -3.2, .55, .55, mat(PALE, .3, coat=.4)); ring(2.4, -3.2, 1.2, .42, .13, mat(PALE, .3, coat=.4), (math.pi / 2, 0, .5))
    studio('#1A5243', (-5.5, -13.5, 15), (.1, 0, .75), 68, sun=(45, 0, -46), power=4.6, fill=.95)

def chili(a, b, bend, r, m, stem):
    a, b, n = Vector(a), Vector(b), Vector(bend); q = [a, a.lerp(b, .3) + n * .8, a.lerp(b, .65) + n, b]
    tube(q, r, m, lambda t: (1, .98, .66, .06)[round(t * 3)]); d = (a - q[1]).normalized(); tube([a - d * r * .25, a + d * r * .45, a + d * r * 1.7 + Vector((0, 0, r * .5))], r * .3, stem, lambda t: (2.6, 1.1, .8)[round(t * 2)])
    ball(*a, r * .98, m)

def pos():
    # A restaurant where guests order from a QR code at the table. The code is a drawing: it does not scan.
    cyl(0, 0, 0, 4.1, .34, mat(PALE, .35, coat=.4), .1); cyl(0, 0, .34, 3.4, .03, mat('#FFFFFF', .35), .01)
    e = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(e)
    P = [box(0, 0, 0, 3.3, .16, 4.3, mat(GOLD, .32, coat=.5), .07), box(0, -.1, 1.15, 2.7, .05, 2.75, mat('#FFFFFF', .5), .02)]
    random.seed(21); n = 13; u = 2.4 / n; ink = mat(INK, .5)
    def cell(i, j, w=1, m=ink, d=0): P.append(box((i + w / 2 - n / 2) * u, -.15 - d, 1.32 + (n - j - w) * u, u * w * .985, .05, u * w * .985, m, .004))
    for i in range(n):
        for j in range(n):
            if (i < 5 and j < 5) or (i > 7 and j < 5) or (i < 5 and j > 7): continue
            if random.random() < .47: cell(i, j)
    for ci, cj in ((0, 0), (9, 0), (0, 9)): cell(ci, cj, 4); cell(ci + .6, cj + .6, 2.8, mat('#FFFFFF', .5), .012); cell(ci + 1.2, cj + 1.2, 1.6, ink, .024)
    for i, w in enumerate((1.7, 1.1)): P.append(box(0, -.1, .72 - i * .3, w, .05, .15, mat(FOREST, .5), .02))
    P.append(box(0, .05, -.05, 3.7, .8, .22, mat(FOREST, .4, coat=.3), .06))
    for p in P: p.parent = e
    e.location = (-.1, .7, .42); e.rotation_euler = (-.16, 0, -.3)
    red, green, st = mat('#D81E3A', .16, coat=1.), mat('#2C7A3F', .2, coat=1.), mat('#2F6B35', .4)
    chili((2.9, -1.35, .72), (-.25, -2.75, .62), (.35, -.75, .1), .34, red, st); chili((-2.95, -1.0, .66), (-1.0, -2.55, .56), (-.35, -.5, 0), .27, green, st); chili((3.5, 1.7, .62), (2.3, -.4, .55), (.35, .1, 0), .24, red, st)
    studio(ROSE, (-3.4, -16, 11), (0, -.15, 1.9), 64, sun=(46, 0, -40), power=3.5)

# ---------------------------------------------------------------- the working method: one surface, five states

F = lambda x, y: 1.75 + .62 * math.sin(x * .75 + .5) + .5 * math.cos(y * .7) + .16 * x * .8
def points(n=46, gap=.42):
    random.seed(12); r = []
    while len(r) < n:
        p = (random.uniform(-2.8, 2.8), random.uniform(-2.8, 2.8))
        if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > gap for q in r): r.append(p)
    return r
STEP = dict(cam=(-8.5, -12.5, 11), look=(0, 0, 1.35), lens=62, size=(1500, 1125), sun=(44, 0, -44))
def step1(): ball(0, 0, .95, .95, mat(GOLD, .22, coat=1.)); studio(FOREST, **STEP, power=4.6)
def step2():
    random.seed(3)
    for i, (x, y) in enumerate(points(70, .2)): r = .16 + .2 * random.random(); ball(x * 1.25, y * 1.25, r, r, mat(GOLD if i % 9 == 0 else (ROSE if i % 4 == 0 else '#FFFFFF'), .28, coat=.7))
    studio('#BFD3C7', **STEP, power=3.3)
def step3():
    for i, (x, y) in enumerate(points()): h = F(x, y); cyl(x, y, 0, .045, h, mat(INK, .4), 0, v=20); ball(x, y, h, .17, mat(FOREST if i % 4 else ROSE, .28, coat=.7))
    for k in range(7): u = (k - 3) * .98; tube([(-3, u, .02), (3, u, .02)], .022, mat(INK, .5), smooth=False); tube([(u, -3, .02), (u, 3, .02)], .022, mat(INK, .5), smooth=False)
    studio(GOLD, **STEP, power=3.3)
def step4():
    for i in range(9):
        for j in range(9): x, y = (i - 4) * .68, (j - 4) * .68; box(x, y, 0, .64, .64, F(x, y), mat(GOLD if (i + j) % 5 == 0 else PALE, .4, coat=.3), .05)
    studio(ROSE, **STEP, power=3.4)
def step5():
    sheet(F, 90, 6.2, mat(GOLD, .24, coat=.8), .08, 12, mat(INK, .4))
    for i, (x, y) in enumerate(points()): h = F(x, y) + .2; ball(x, y, h, .17, mat('#FFFFFF' if i % 4 else ROSE, .28, coat=.7))
    studio(FOREST, **STEP, power=4.6)

def table():
    # The wide picture for ValQ Studio: one object from each of the three products on the same counter.
    red, st = mat('#D81E3A', .16, coat=1.), mat('#2F6B35', .4); steel = mat('#C9CFCC', .22, 1.)
    box(0, 0, 0, 15, 5.2, .5, mat(FOREST, .4, coat=.3), .12)
    box(-4.6, .4, .5, 3.2, 3.2, 1.5, mat(PALE, .45), .1); capsule((-5.55, .3, 2.6), (-3.65, .45, 2.6), .6, mat(ROSE, .2, coat=1.), mat('#FFFFFF', .2, coat=1.)); capsule((-6.6, -1.5, .95), (-6.1, -.2, .95), .42, mat(FOREST, .2, coat=1.), mat('#FFFFFF', .2, coat=1.))
    e = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(e); rot = (0, math.pi / 2, 0); c = cyl(0, 0, 0, .2, 3.6, steel, .02, rot); c.location = (0, 0, 0); c.parent = e
    for k in (-1, 1):
        for r, t, dx, col in ((1.2, .5, 1.05, ROSE), (1., .4, 1.54, INK), (.75, .32, 1.94, ROSE)): o = cyl(0, 0, 0, r, t, mat(col, .3, coat=.5), .09, rot); o.location = (k * dx, 0, 0); o.parent = e
    e.location = (.1, -.2, 1.7); e.rotation_euler = (0, 0, .35)
    b = box(4.4, .5, .5, 2.5, .2, 3.4, mat(PALE, .4, coat=.4), .08, (-.12, 0, -.28)); random.seed(21)
    g = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(g); g.location = (4.4, .5, 2.2); g.rotation_euler = (-.12, 0, -.28); n = 11; u = 1.95 / n
    def cell(i, j, w=1, col=INK, d=0): o = box(0, 0, 0, u * w * .985, .05, u * w * .985, mat(col, .5), .004); o.location = ((i + w / 2 - n / 2) * u, -.12 - d, .25 + (n / 2 - j - w / 2) * u); o.parent = g
    for i in range(n):
        for j in range(n):
            if not ((i < 4 and j < 4) or (i > 6 and j < 4) or (i < 4 and j > 6)) and random.random() < .48: cell(i, j)
    for a, q in ((0, 0), (8, 0), (0, 8)): cell(a, q, 3); cell(a + .5, q + .5, 2, PALE, .012); cell(a + 1, q + 1, 1, INK, .024)
    chili((6.9, -.6, .85), (3.9, -1.75, .78), (.3, -.45, .05), .32, red, st)
    studio(GOLD, (-4, -24, 9.5), (0, .3, .75), 50, (2000, 1125), (50, 0, -36), 3.3)

def desk():
    # A desk for someone who studies and ships: textbooks, a graduation cap and a laptop that is running something.
    y = 0
    for i, (c, w, r) in enumerate(((ROSE, 4.6, .06), (PALE, 4.3, -.05), (GOLD, 4.4, .1))):
        box(-1.0, 1.5, y, w, 3.1, .62, mat(c, .45, coat=.2), .06, (0, 0, r)); box(-1.0 + .06, 1.5 - .08, y + .09, w - .05, 3.06, .44, mat('#FFFFFF', .8), .01, (0, 0, r)); y += .64
    cap = mat(INK, .55); cyl(-1.0, 1.5, y, 1.02, .55, cap, .05); box(-1.0, 1.5, y + .55, 3.1, 3.1, .1, cap, .03, (0, 0, .5)); cyl(-1.0, 1.5, y + .65, .13, .07, mat(GOLD, .4), .02)
    tube([(-1.0, 1.5, y + .73), (.1, .75, y + .74), (.62, .32, y + .6), (.7, .22, y - .35)], .045, mat(GOLD, .4)); cyl(.7, .22, y - 1.0, .1, .7, mat(GOLD, .5), .02, r2=.06)
    e = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(e); shell = mat('#C9CFCC', .3, .9)
    P = [box(0, 0, 0, 4.6, 3.1, .16, shell, .07), box(0, .35, .155, 4.1, 1.5, .02, mat(INK, .5), .01), box(0, -.95, .155, 1.5, .8, .015, mat('#AEB6B2', .4, .6), .01)]
    s = bpy.data.objects.new('s', None); bpy.context.collection.objects.link(s); s.parent = e; s.location = (0, 1.5, .16); s.rotation_euler = (-.3, 0, 0)
    for i, (a, w, c) in enumerate(((0, 1.2, ROSE), (.35, 1.9, PALE), (.35, 1.4, GOLD), (.7, 1.7, PALE), (.7, .9, LEAF), (.35, 1.5, PALE), (0, .8, ROSE))): o = box(-1.85 + a + w / 2, -.1, 2.45 - i * .33, w, .02, .13, mat(c, .4, glow=.9), .004); o.parent = s
    for o in (box(0, 0, 0, 4.6, .12, 3.1, shell, .06), box(0, -.062, .14, 4.3, .02, 2.8, mat(FOREST, .25, coat=.6), .01)): o.parent = s
    for p in P: p.parent = e
    e.location = (1.0, -2.6, 0); e.rotation_euler = (0, 0, -.22)
    mug = mat(ROSE, .25, coat=.8); cyl(-3.2, -2.5, 0, .62, 1.2, mug, .06); cyl(-3.2, -2.5, 1.17, .52, .04, mat('#3B2116', .15, coat=1.), 0); ring(-3.92, -2.62, .62, .34, .1, mug, (math.pi / 2, 0, .16))
    studio('#C9DACF', (-7, -17, 13.5), (-.35, -.35, 1.35), 62, (1200, 1400), (44, 0, -42), 3.4)

random.seed(1)
for name in NAMES:
    bpy.ops.wm.read_factory_settings(use_empty=True); cache.clear()
    globals()[name]()
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 12 if DRAFT else 40; sc.cycles.use_denoising = True
    sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .05; sc.cycles.max_bounces = 6
    sc.view_settings.view_transform = 'Standard'; sc.render.resolution_percentage = 34 if DRAFT else 100
    sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)
