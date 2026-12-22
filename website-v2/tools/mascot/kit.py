"""Shared modelling and render helpers for the CollabSkool 3D artwork (rabbit.py, santa.py).
Viewer's left is -X, characters face -Y, Z is up."""
import os, sys, math, random
import bpy
from mathutils import Vector as V, Matrix, Euler, Quaternion, noise
from mathutils.bvhtree import BVHTree

FUR = True
LOGO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "logo-%s.png")  # light: on dark surfaces, green: on pale ones
random.seed(4)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
col = sc.collection


def rgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)


def mat(name, color, rough=.6, sheen=0, coat=0, sss=0, bump=0, scale=60, metal=0, emit=0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgb(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Sheen Weight"].default_value = sheen
    b.inputs["Sheen Roughness"].default_value = .4
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Subsurface Weight"].default_value = sss
    b.inputs["Subsurface Radius"].default_value = (.08, .05, .04)
    if emit:
        b.inputs["Emission Color"].default_value = rgb(color); b.inputs["Emission Strength"].default_value = emit
    if bump:
        t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = scale; t.inputs["Detail"].default_value = 6
        k = n.new("ShaderNodeBump"); k.inputs["Strength"].default_value = bump; k.inputs["Distance"].default_value = .02
        c = n.new("ShaderNodeTexCoord")
        l.new(c.outputs["Object"], t.inputs["Vector"]); l.new(t.outputs["Fac"], k.inputs["Height"]); l.new(k.outputs["Normal"], b.inputs["Normal"])
    return m


M = dict(
    fur=mat("fur", "#6fe6d6", .8, sheen=.5),
    cream=mat("cream", "#fffaf0", .75, sheen=.3),
    pink=mat("pink", "#ffab95", .6, sheen=.3, sss=.2),
    nose=mat("nose", "#ff7d66", .3, coat=.5),
    shirt=mat("shirt", "#0d4a43", .85, sheen=.5, bump=.35, scale=130),
    sleeve=mat("sleeve", "#fff0d6", .85, sheen=.4, bump=.35, scale=130),
    gold=mat("gold", "#ffb52e", .8, sheen=.3, bump=.25, scale=120),
    shorts=mat("shorts", "#ffb52e", .85, sheen=.4, bump=.3, scale=110),
    shoe=mat("shoe", "#fffaf0", .45, coat=.2),
    sole=mat("sole", "#ff8a6b", .5),
    eye=mat("eye", "#0a1413", .08, coat=1),
    white=mat("white", "#ffffff", .3, emit=.9),
    tooth=mat("tooth", "#ffffff", .3),
    dark=mat("dark", "#10211f", .35, coat=.4),
    frame=mat("frame", "#12302c", .25, coat=.8),
    metal=mat("metal", "#dcebe7", .35, coat=.3),
    coral=mat("coral", "#ff7d61", .4, coat=.3),
    screen=mat("screen", "#8ff3e4", .4, emit=1.4),
    paper=mat("paper", "#fffdf6", .7),
    lens=mat("lens", "#12343a", .03, coat=1),
    snow=mat("snow", "#eef8ff", .7, sheen=.3, sss=.25, bump=.25, scale=40),
    red=mat("red", "#d8232f", .8, sheen=.5, bump=.25, scale=120),
    trim=mat("trim", "#ffffff", .85, sheen=.6),
)


def iris(m):
    """Black at the top of the eye, brand teal light towards the bottom."""
    n, l = m.node_tree.nodes, m.node_tree.links
    c, x, r = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeValToRGB")
    e = r.color_ramp.elements
    e[0].position = .02; e[0].color = rgb("#1a9a89"); e[1].position = .36; e[1].color = rgb("#071211")
    b = n["Principled BSDF"]
    l.new(c.outputs["Generated"], x.inputs[0]); l.new(x.outputs["Z"], r.inputs[0]); l.new(r.outputs[0], b.inputs["Base Color"])
    l.new(r.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = .35


iris(M["eye"])


def add(name, me, m):
    o = bpy.data.objects.new(name, me); col.objects.link(o)
    me.materials.clear(); me.materials.append(m)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    return o


def blob(c, r, m, rot=(0, 0, 0), name="blob", seg=48):
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1)
    r = (r, r, r) if isinstance(r, (int, float)) else r
    bm.transform(Matrix.Translation(V(c)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((*r, 1)))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return add(name, me, m)


def catmull(p, n):
    p = [V(x) if not isinstance(x, (int, float)) else x for x in p]
    if len(p) == 2: return [p[0] + (p[1] - p[0]) * (i / n) for i in range(n + 1)]
    e = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]
    res = []
    for i in range(1, len(e) - 2):
        a, b, c, d = e[i - 1:i + 3]
        for k in range(n):
            t = k / n
            res.append((b * 2 + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t * t + (b * 3 - a - c * 3 + d) * t ** 3) * .5)
    return res + [p[-1]]


def tube(pts, radii, m, name="tube", n=14, seg=28, flat=1, caps=True, side=None):
    """Round-ended sweep. flat<1 squashes it along its second axis."""
    if isinstance(radii, (int, float)): radii = [radii] * len(pts)
    c, r = catmull(pts, n), catmull([float(x) for x in radii], n)
    rows = list(zip(c, r))
    if caps:
        t0, t1 = (c[0] - c[1]).normalized(), (c[-1] - c[-2]).normalized()
        a = [math.radians(x) for x in (15, 30, 45, 60, 75, 88)]
        rows = [(c[0] + t0 * r[0] * math.sin(x), r[0] * math.cos(x)) for x in reversed(a)] + rows + \
               [(c[-1] + t1 * r[-1] * math.sin(x), r[-1] * math.cos(x)) for x in a]
    d0 = (c[1] - c[0]).normalized()
    u = (V(side) if side else (V((0, 1, 0)) if abs(d0.y) < .8 else V((1, 0, 0))))
    vs, fs = [], []
    for i, (p, rad) in enumerate(rows):
        d = (rows[min(i + 1, len(rows) - 1)][0] - rows[max(i - 1, 0)][0]).normalized()
        u = (u - d * u.dot(d)).normalized(); w = d.cross(u)
        for k in range(seg):
            g = 2 * math.pi * k / seg
            vs.append(p + u * math.cos(g) * rad * flat + w * math.sin(g) * rad)
    for i in range(len(rows) - 1):
        for k in range(seg):
            q = (k + 1) % seg
            fs.append((i * seg + k, i * seg + q, (i + 1) * seg + q, (i + 1) * seg + k))
    fs += [tuple(range(seg))[::-1], tuple((len(rows) - 1) * seg + k for k in range(seg))]
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.update()
    return add(name, me, m)


def ring(c, R, r, m, rot=(0, 0, 0), sq=(1, 1, 1), name="ring"):
    pts = [V((math.cos(a) * R * sq[0], math.sin(a) * R * sq[1], 0)) for a in [2 * math.pi * i / 72 for i in range(73)]]
    X = Matrix.Translation(V(c)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()
    o = tube([X @ p for p in pts], r, m, name, n=1, seg=20, caps=False)
    return o


def box(c, s, m, rot=(0, 0, 0), bevel=.04, name="box"):
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bm.transform(Matrix.Diagonal((*s, 1)))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=5, affect="EDGES", profile=.5)
    bm.transform(Matrix.Translation(V(c)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4())
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return add(name, me, m)


def fuse(objs, voxel=.03, smooth=8, m=None, name="fused", noise=0):
    m = m or objs[0].data.materials[0]
    import bmesh
    bm = bmesh.new()
    for o in objs: bm.from_mesh(o.data); bpy.data.objects.remove(o)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = add(name, me, m)
    r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = voxel
    s = o.modifiers.new("s", "SMOOTH"); s.iterations = smooth; s.factor = .6
    if noise:
        t = bpy.data.textures.new("folds", "CLOUDS"); t.noise_scale = .28
        d = o.modifiers.new("d", "DISPLACE"); d.texture = t; d.strength = noise; d.mid_level = .5
    dg = bpy.context.evaluated_depsgraph_get()
    new = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    return add(name, new, m)


def fur(o, length=.05, density=1500):
    if not FUR: return o
    area = sum(p.area for p in o.data.polygons)
    o.modifiers.new("fur", "PARTICLE_SYSTEM")
    s = o.particle_systems[0].settings
    s.type = "HAIR"; s.count = int(area * density); s.hair_length = length; s.use_advanced_hair = True
    s.child_type = "INTERPOLATED"; s.rendered_child_count = 26; s.child_percent = 2
    s.hair_step = 3; s.render_step = 3; s.display_step = 2
    s.root_radius = .55; s.tip_radius = .12; s.radius_scale = .0075
    s.roughness_1 = .003; s.roughness_2 = .012; s.child_length = .95; s.factor_random = length * .12
    s.clump_factor = .05
    return o


def empty(at, name="e"):
    e = bpy.data.objects.new(name, None); e.location = at; col.objects.link(e); return e


def parent(objs, e):
    bpy.context.view_layer.update()
    for o in objs:
        if o.parent is None and o is not e:
            o.parent = e; o.matrix_parent_inverse = e.matrix_world.inverted()


def santa_hat(at, rot, s=1):
    """Red hat with a white brim; the tip flops to the viewer's right."""
    before = set(col.objects)
    fuse([tube([(0, 0, 0), (0, 0, .2), (.06, 0, .46), (.24, -.02, .66), (.46, -.05, .64)], [.37, .34, .24, .14, .07], M["red"])], .02, 4, name="hat")
    fur(ring((0, 0, .02), .37, .1, M["trim"], name="brim"), .035, 2600)
    fur(blob((.53, -.06, .6), .125, M["trim"], name="pom"), .04, 3000)
    X = Matrix.Translation(V(at)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4() @ Matrix.Scale(s, 4)
    for o in [o for o in col.objects if o not in before]: o.data.transform(X)


def snow(skip=(), r=.095, up=.62, cell=.05, voxel=.017, clear=.6):
    """Settled snow on every surface that faces the sky with nothing right above it."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    vs, fs, faces = [], [], []
    for o in list(col.objects):
        if o.type != "MESH" or o.is_holdout: continue
        e = o.evaluated_get(dg); me = e.to_mesh(); X = o.matrix_world; k = len(vs)
        vs += [X @ v.co for v in me.vertices]
        ok = o.data.materials[0].name not in skip
        for p in me.polygons:
            f = [k + i for i in p.vertices]; fs.append(f)
            if ok: faces.append(f)
        e.to_mesh_clear()
    tree = BVHTree.FromPolygons(vs, fs)
    seen, drops = set(), []
    for f in faces:
        p = [vs[i] for i in f]; n = sum(((p[i] - p[0]).cross(p[i + 1] - p[0]) for i in range(1, len(p) - 1)), V())
        size = n.length / 2; n.normalize()
        if n.z < up: continue
        mid = sum(p, V()) / len(p); spots = [mid]
        if size > cell * cell:  # flat parts are one big face: spread the snow over it
            for i in range(1, len(p) - 1):
                for _ in range(int((p[i] - p[0]).cross(p[i + 1] - p[0]).length / 2 / cell ** 2 * 2)):
                    g, h = random.random(), random.random()
                    if g + h > 1: g, h = 1 - g, 1 - h
                    spots.append(p[0] + (p[i] - p[0]) * g + (p[i + 1] - p[0]) * h)
        edge = min(1, (n.z - up) / (1 - up) * 2.4)
        for c in spots:
            key = tuple(int(x // cell) for x in c)
            if key in seen or tree.ray_cast(c + V((0, 0, .03)), V((0, 0, 1)), clear)[0]: continue
            seen.add(key); drops.append((c, r * (.42 + .58 * edge) * (1 + .5 * noise.noise(c * 3.2))))
    if not drops: return
    return fuse([blob(c, (q, q, q * .85), M["snow"], seg=12) for c, q in drops], voxel, 5, name="snow")


# ---------------------------------------------------------------- light, camera, render
def area(at, aim, size, power, color):
    l = bpy.data.lights.new("a", "AREA"); l.size = size; l.energy = power; l.color = rgb(color)[:3]
    o = bpy.data.objects.new("a", l); col.objects.link(o); o.location = at
    o.rotation_euler = (V(aim) - V(at)).to_track_quat("-Z", "Y").to_euler()


def render(out, frame, H, S, rise=.9):
    """frame: centre x, centre z, width, height of the picture in scene units."""
    out = os.path.abspath(out); cx, cz, fw, fh = frame
    mid = (0, 0, 2)
    area((-3.6, -5.2, 6), mid, 3.4, 620, "#fff4e4"); area((4.6, -4.6, 2.6), mid, 4, 210, "#d9fff7")
    area((-3.4, 3.8, 4.4), mid, 1.8, 520, "#c9fff4"); area((3.6, 3.6, 4.2), mid, 1.8, 560, "#fff0d2")
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = rgb("#e6f5f1"); w.node_tree.nodes["Background"].inputs[1].default_value = .42
    cam = bpy.data.cameras.new("c"); cam.lens = 85; cam.sensor_fit = "VERTICAL"; cam.sensor_height = 24
    dist = fh * cam.lens / 24
    co = bpy.data.objects.new("c", cam); col.objects.link(co); sc.camera = co
    co.location = (cx, -dist, cz + rise); co.rotation_euler = (V((cx, 0, cz)) - co.location).to_track_quat("-Z", "Y").to_euler()

    r = sc.render; r.engine = "CYCLES"; r.film_transparent = True
    r.resolution_y = H; r.resolution_x = round(H * fw / fh); r.threads_mode = "FIXED"; r.threads = 10
    c = sc.cycles; c.samples = S; c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.max_bounces = 6; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    sc.view_settings.view_transform = "Khronos PBR Neutral"; sc.view_settings.look = "None"
    r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"; r.filepath = out
    if FUR: sc.cycles_curves.shape = "RIBBONS"
    bpy.ops.render.render(write_still=True)
