"""CollabSkool rabbit. python tools/mascot/rabbit.py <pose> <out.png> <height px> <samples> [fur 0|1] [look yaw deg]
Viewer's left is -X, the rabbit faces -Y, Z is up."""
import os, sys, math, random
import bpy
from mathutils import Vector as V, Matrix, Euler, Quaternion

pose, out, H, S = sys.argv[1], os.path.abspath(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
FUR = len(sys.argv) < 6 or sys.argv[5] == "1"
LOOK = float(sys.argv[6]) if len(sys.argv) > 6 else 0
LOGO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/brand/logo-mark.png")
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


# ---------------------------------------------------------------- head
def head(mood="smile", brow=0):
    before = set(col.objects)
    z = 2.62
    fur(fuse([
        blob((0, .02, z), (.8, .7, .67), M["fur"]),
        blob((-.36, -.16, z - .22), (.42, .42, .36), M["fur"]), blob((.36, -.16, z - .22), (.42, .42, .36), M["fur"]),
        tube([(-.28, .04, z + .5), (-.38, .06, z + .95), (-.43, .08, z + 1.42), (-.4, .08, z + 1.72)], [.16, .235, .235, .1], M["fur"], flat=.5),
        tube([(.28, .04, z + .5), (.4, .06, z + .92), (.62, .02, z + 1.24), (.9, -.09, z + 1.13), (1.03, -.16, z + .84)], [.16, .235, .22, .215, .1], M["fur"], flat=.5),
    ], .028, 7, name="head"), .026, 3200)
    # inner ears, just proud of the fur
    tube([(-.31, -.085, z + .62), (-.385, -.088, z + .98), (-.43, -.07, z + 1.4), (-.405, -.03, z + 1.58)], [.06, .15, .145, .05], M["pink"], flat=.3)
    tube([(.31, -.085, z + .62), (.4, -.095, z + .9), (.55, -.12, z + 1.1)], [.06, .145, .11], M["pink"], flat=.3)
    fur(fuse([blob((-.15, -.62, z - .24), (.21, .17, .165), M["cream"]), blob((.15, -.62, z - .24), (.21, .17, .165), M["cream"]),
              blob((0, -.6, z - .36), (.17, .13, .12), M["cream"])], .02, 5, name="muzzle"), .014, 3600)
    fuse([blob((-.045, -.81, z - .12), (.065, .045, .05), M["nose"]), blob((.045, -.81, z - .12), (.065, .045, .05), M["nose"]),
          blob((0, -.81, z - .155), (.045, .04, .045), M["nose"])], .009, 5, name="nose")
    if mood == "sleep":
        tube([(-.07, -.8, z - .335), (0, -.82, z - .35), (.07, -.8, z - .335)], .014, M["dark"])
    else:
        tube([(-.2, -.755, z - .265), (-.12, -.79, z - .315), (0, -.8, z - .33), (.12, -.79, z - .315), (.2, -.755, z - .265)], .014, M["dark"])
        blob((0, -.752, z - .365), (.12, .05, .085), M["dark"])
        blob((0, -.785, z - .415), (.07, .03, .033), M["coral"])
        for x in (-.032, .032): box((x, -.803, z - .352), (.058, .028, .07), M["tooth"], bevel=.012)
    for s in (-1, 1):
        x = s * .31
        if mood in ("sleep", "happy"):
            k = -1 if mood == "sleep" else 1
            tube([(x + a * .15, -.725 + abs(a) ** 2 * .05, z + .06 + k * .085 * (1 - a * a)) for a in (-1, -.6, -.2, .2, .6, 1)], .024, M["dark"], n=6)
        else:
            blob((x, -.6, z + .075), (.195, .125, .225), M["eye"], rot=(0, 0, s * 20), name="eye")
            blob((x - .055, -.718, z + .16), (.056, .02, .064), M["white"], rot=(0, 0, s * 12)); blob((x + .065, -.72, z - .01), (.026, .012, .028), M["white"])
        tube([(x - .1, -.64, z + .395), (x - .035, -.655, z + .422), (x + .035, -.65, z + .422), (x + .1, -.61, z + .395)], .025, M["dark"])
        ring((x, -.755, z + .07), .27, .021, M["frame"], rot=(90, 0, s * 13), name="glasses")
        tube([(s * .57, -.69, z + .1), (s * .735, -.42, z + .13), (s * .8, -.05, z + .14)], .017, M["frame"])
        blob((s * .585, -.5, z - .19), (.12, .05, .075), M["pink"], rot=(0, 0, s * 44))
    tube([(-.05, -.785, z + .1), (0, -.8, z + .12), (.05, -.785, z + .1)], .018, M["frame"])
    return [o for o in col.objects if o not in before]


# ---------------------------------------------------------------- body
def torso():
    before = set(col.objects)
    body = fuse([blob((0, 0, 1.42), (.6, .47, .5), M["shirt"]), blob((0, 0, 1.75), (.46, .36, .33), M["shirt"]),
                 blob((0, 0, 1.16), (.58, .46, .27), M["shirt"])], .03, 8, noise=.05, name="shirt")
    for dz, m in ((0, "shirt"), (.045, "gold"), (.09, "shirt")): ring((0, 0, .99 + dz * 1.05), .505, .042, M[m], sq=(1, .8, 1))
    for dz, r, m in ((0, .4, "shirt"), (.045, .385, "gold"), (.09, .36, "shirt")): ring((0, -.01, 1.95 + dz), r, .042, M[m], rot=(6, 0, 0), sq=(1, .86, 1))
    # logo, wrapped onto the chest
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=40, y_segments=40, size=.29, calc_uvs=True)
    bm.loops.layers.uv.verify()
    uv = bm.loops.layers.uv.active
    for f in bm.faces:
        for lp in f.loops: lp[uv].uv = (lp.vert.co.x / .58 + .5, lp.vert.co.y / .58 + .5)
    bm.transform(Matrix.Translation((0, -1.2, 1.47)) @ Euler((math.pi / 2, 0, 0)).to_matrix().to_4x4())
    me = bpy.data.meshes.new("logo"); bm.to_mesh(me); bm.free()
    m = mat("logo", "#ffffff", .55); n, l = m.node_tree.nodes, m.node_tree.links
    t = n.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(LOGO); t.interpolation = "Cubic"
    b = n["Principled BSDF"]; l.new(t.outputs["Color"], b.inputs["Base Color"]); l.new(t.outputs["Alpha"], b.inputs["Alpha"])
    l.new(t.outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = .25
    o = add("logo", me, m)
    w = o.modifiers.new("w", "SHRINKWRAP"); w.target = body; w.wrap_method = "PROJECT"; w.use_project_z = False; w.use_project_y = True
    w.use_negative_direction = w.use_positive_direction = True; w.offset = .012; w.cull_face = "BACK"
    fur(fuse([blob((0, .56, 1.0), .2, M["cream"])], .03, 2, name="tail"), .09, 1600)
    return [o for o in col.objects if o not in before]


def hand(w, d, thumb, kind):
    """w wrist, d finger direction, thumb direction the thumb sticks out to."""
    w, d = V(w), V(d).normalized(); s = V(thumb); s = (s - d * s.dot(d)).normalized(); n = d.cross(s)
    R = Matrix((s, n, d)).transposed()
    P = lambda a, b, c: w + s * a + n * b + d * c
    palm = blob((0, 0, 0), (.155, .11, .16), M["fur"]); palm.data.transform(Matrix.Translation(P(0, 0, .13)) @ R.to_4x4())
    parts = [palm, tube([P(0, 0, -.08), P(0, 0, .1)], .1, M["fur"])]
    F = M["fur"]
    if kind == "open":
        for a, sp in ((.09, .07), (0, 0), (-.09, -.07)): parts.append(tube([P(a, 0, .2), P(a + sp, .0, .42)], [.062, .056], F))
        parts.append(tube([P(.1, 0, .1), P(.25, 0, .22)], [.06, .05], F))
    elif kind == "point":
        parts.append(tube([P(.075, 0, .2), P(.085, 0, .47)], [.062, .054], F))
        for a in (0, -.075): parts.append(tube([P(a, 0, .22), P(a, .1, .24), P(a, .13, .13)], .056, F))
        parts.append(tube([P(.1, .02, .08), P(.12, .11, .17)], .054, F))
    elif kind == "thumb":
        for a in (.08, 0, -.08): parts.append(tube([P(a, 0, .22), P(a, .11, .24), P(a, .13, .1)], .058, F))
        parts.append(tube([P(.1, .02, .1), P(.31, .0, .11)], [.066, .056], F))
    else:  # grip
        for a in (.085, 0, -.085): parts.append(tube([P(a, .0, .2), P(a, .1, .27), P(a, .17, .17)], .056, F))
        parts.append(tube([P(.1, .02, .1), P(.13, .15, .13)], .055, F))
    return fur(fuse(parts, .014, 4, name="hand"), .012, 4200)


def arm(side, elbow, wrist, d, thumb, kind):
    sh = V((side * .4, 0, 1.74)); e, w = V(elbow), V(wrist)
    fuse([tube([sh, sh * .35 + e * .65 + V((side * .05, 0, 0)), e, w], [.2, .2, .185, .15], M["sleeve"])], .022, 5, noise=.045, name="sleeve")
    dd = V(d).normalized() * .35 + (w - e).normalized() * .65; dd.normalize()
    for k, m in ((-.01, "shirt"), (.035, "gold"), (.08, "shirt")):
        q = V((0, 0, 1)).rotation_difference(dd).to_euler()
        ring(w + dd * k, .15, .036, M[m], rot=[math.degrees(a) for a in q])
    hand(w + dd * .1, d, thumb, kind)


def shoe(at, rot):
    before = set(col.objects)
    fuse([blob((0, -.12, .17), (.2, .27, .145), M["shoe"]), blob((0, .12, .2), (.165, .19, .175), M["shoe"])], .02, 5)
    fuse([blob((0, -.12, .055), (.225, .31, .065), M["sole"]), blob((0, .13, .055), (.185, .22, .065), M["sole"])], .02, 3)
    for k in range(3): tube([(-.085, -.13 - k * .065, .31 - k * .02), (0, -.14 - k * .065, .335 - k * .02), (.085, -.13 - k * .065, .31 - k * .02)], .016, M["gold"])
    ring((0, .12, .33), .135, .04, M["shoe"])
    X = Matrix.Translation(V(at)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()
    for o in [o for o in col.objects if o not in before]: o.data.transform(X)


def sock(pts):
    fur(tube(pts, .125, M["fur"], n=10), .015, 3000)


def legs_stand(cross=False):
    fuse([blob((0, 0, 1.0), (.52, .42, .25), M["shorts"])] +
         [tube([(s * .22, 0, .95), (s * .29, -.01, .55)], [.29, .265], M["shorts"]) for s in (-1, 1)], .025, 5, noise=.045, name="shorts")
    for s in (-1, 1):
        ring((s * .29, -.01, .47), .235, .035, M["shorts"])
        ring((s * .29, 0, .36), .115, .03, M["sleeve"]); ring((s * .29, 0, .31), .115, .03, M["gold"])
        sock([(s * .29, 0, .5), (s * .29, .02, .25)])
        shoe((s * .31, -.04, 0), (0, 0, s * 14))


def legs_sit(z=.0):
    """Seated on the floor, legs forward. The upper body is lowered by SIT."""
    b = 1.0 - SIT
    fuse([blob((0, .02, b), (.54, .46, .29), M["shorts"])] +
         [tube([(s * .24, -.05, b), (s * .4, -.62, b + .02)], [.28, .25], M["shorts"]) for s in (-1, 1)], .025, 5, noise=.045, name="shorts")
    for s in (-1, 1):
        ring((s * .415, -.7, b + .02), .22, .035, M["shorts"], rot=(90, 0, s * 15))
        sock([(s * .41, -.65, b), (s * .45, -.82, b - .04)])
        ring((s * .455, -.9, b - .05), .115, .03, M["gold"], rot=(90, 0, s * 10))
        shoe((s * .48, -.96, b - .06), (-82, 0, s * 12))


SIT = .68


def move(objs, dz):
    for o in objs:
        if o.parent is None: o.data.transform(Matrix.Translation((0, 0, dz)))


# ---------------------------------------------------------------- props
def phone(c, rot):
    b = box((0, 0, 0), (.34, .045, .66), M["dark"], bevel=.022); s = box((0, -.022, 0), (.3, .012, .6), M["screen"], bevel=.005)
    k = box((.09, .028, .2), (.12, .03, .15), M["frame"], bevel=.012); e = blob((.09, .045, .235), (.035, .012, .035), M["lens"])
    X = Matrix.Translation(V(c)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()
    for o in (b, s, k, e): o.data.transform(X)


def camera(c, rot):
    before = set(col.objects)
    box((0, 0, 0), (.62, .4, .46), M["dark"], bevel=.06); box((0, .0, .29), (.34, .2, .12), M["dark"], bevel=.04)
    o = tube([(0, -.15, 0), (0, -.5, 0)], .185, M["frame"], caps=False)
    ring((0, -.5, 0), .185, .03, M["gold"], rot=(90, 0, 0)); ring((0, -.32, 0), .19, .018, M["coral"], rot=(90, 0, 0))
    blob((0, -.45, 0), (.17, .08, .17), M["lens"]); blob((.23, -.205, .15), .028, M["coral"])
    X = Matrix.Translation(V(c)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()
    for o in [o for o in col.objects if o not in before]: o.data.transform(X)


def megaphone(c, d):
    before = set(col.objects)
    tube([(0, 0, 0), (0, 0, .28), (0, 0, .62), (0, 0, .8)], [.1, .13, .3, .42], M["coral"], caps=False)
    ring((0, 0, .8), .42, .03, M["sleeve"]); blob((0, 0, .72), (.36, .36, .05), M["dark"]); blob((0, 0, -.02), (.12, .12, .09), M["sleeve"])
    X = Matrix.Translation(V(c)) @ V((0, 0, 1)).rotation_difference(V(d).normalized()).to_matrix().to_4x4()
    for o in [o for o in col.objects if o not in before]: o.data.transform(X)


def laptop(c):
    x, y, z = c
    box((x, y, z), (1.02, .66, .045), M["metal"], bevel=.018)
    box((x, y - .47, z + .33), (1.02, .035, .68), M["metal"], rot=(17, 0, 0), bevel=.015)
    # lid faces the viewer: put the mark on it
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=.17)
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for lp in f.loops: lp[uv].uv = (lp.vert.co.x / .34 + .5, lp.vert.co.y / .34 + .5)
    bm.transform(Matrix.Translation((x, y - .4935, z + .335)) @ Euler((math.radians(90 + 17), 0, 0)).to_matrix().to_4x4())
    me = bpy.data.meshes.new("lid"); bm.to_mesh(me); bm.free(); add("lid", me, bpy.data.materials["logo"])


def envelope(c, rot):
    b = box((0, 0, 0), (.92, .05, .62), M["paper"], bevel=.02)
    a = tube([(-.43, -.034, .28), (0, -.04, -.04), (.43, -.034, .28)], .012, M["gold"], n=1)
    d = blob((0, -.04, -.03), (.075, .025, .075), M["coral"])
    X = Matrix.Translation(V(c)) @ Euler([math.radians(q) for q in rot]).to_matrix().to_4x4()
    for o in (b, a, d): o.data.transform(X)


# ---------------------------------------------------------------- poses
hd = dict(mood="smile", brow=0); turn, tilt, nod, yaw = 0, 0, 0, 0
seat = pose in ("laptop", "sleep"); peek = pose == "peek"
if pose == "sleep": hd["mood"] = "sleep"; tilt, nod = 9, 13
if pose == "thumbs": hd["mood"] = "happy"
H_ = head(**hd); T_ = torso()
A0 = set(col.objects)
rest = lambda s: arm(s, (s * .72, -.02, 1.36), (s * .62, -.2, 1.05), (-s * .25, -.25, -1), (-s * .5, -1, 0), "grip")
if pose == "wave":
    arm(-1, (-.84, -.08, 1.5), (-1.02, -.22, 1.98), (-.12, -.05, 1), (1, 0, 0), "open"); rest(1)
    tilt, yaw = -5, 8
elif pose == "point":  # to the viewer's left
    arm(-1, (-.82, -.18, 1.62), (-1.22, -.3, 1.68), (-1, -.12, .04), (0, 0, 1), "point"); rest(1)
    turn, tilt, yaw = -20, 4, -10
elif pose == "phone":
    arm(1, (.88, -.2, 1.52), (1.12, -.5, 1.94), (.05, -.2, 1), (-1, 0, 0), "grip"); rest(-1)
    phone((1.13, -.76, 2.42), (10, 6, 152)); turn, tilt, yaw = 24, -5, 4
elif pose == "camera":
    arm(-1, (-.76, -.42, 1.4), (-.42, -.86, 1.53), (.2, -.6, .8), (0, -1, 0), "grip"); arm(1, (.76, -.42, 1.4), (.42, -.86, 1.53), (-.2, -.6, .8), (0, -1, 0), "grip")
    camera((0, -1.0, 1.98), (4, 0, -14)); turn, yaw, nod = -10, -14, -4
elif pose == "megaphone":
    arm(-1, (-.8, -.26, 1.56), (-.74, -.66, 1.86), (-.1, -.25, 1), (0, -1, 0), "grip"); rest(1)
    megaphone((-.6, -.86, 2.18), (-.8, -.5, .22)); turn, tilt, yaw = -16, 6, -12
elif pose == "envelope":
    arm(-1, (-.74, -.34, 1.34), (-.5, -.78, 1.42), (.15, -.6, .8), (0, 0, 1), "grip"); arm(1, (.74, -.34, 1.34), (.5, -.78, 1.42), (-.15, -.6, .8), (0, 0, 1), "grip")
    envelope((0, -.96, 1.62), (-10, 0, 0)); tilt, yaw = -6, 10
elif pose == "thumbs":
    arm(1, (.82, -.22, 1.46), (.8, -.64, 1.66), (-.75, -.6, .1), (0, 0, 1), "thumb"); rest(-1); tilt, yaw = 5, -8
elif pose == "laptop":
    for s in (-1, 1): arm(s, (s * .74, -.24, 1.36), (s * .4, -.44, 1.3), (-s * .2, -1, -.05), (-s, 0, 0), "grip")
    laptop((0, -.84, 1.17)); nod, yaw = 7, 14
elif pose == "sleep":
    for s in (-1, 1): arm(s, (s * .7, -.2, 1.3), (s * .3, -.52, 1.16), (-s, -.35, -.1), (0, -.2, 1), "grip")
    yaw = 14
elif pose == "peek":
    for s in (-1, 1):
        fur(fuse([tube([(s * .62 + k * .14, -.8, 2.1), (s * .62 + k * .14, -1.0, 2.2), (s * .62 + k * .14, -1.12, 2.1), (s * .62 + k * .14, -1.12, 1.99)],
                       [.085, .088, .085, .075], M["fur"]) for k in (-1, 0, 1)], .014, 3, name="paw"), .012, 4200)
    # everything below the ledge, behind the paws, is cut out of the picture
    ledge = box((0, -.97, 1.15), (6, .02, 2), M["dark"], bevel=.001); ledge.is_holdout = True

upper = [o for o in col.objects]
if seat:
    move(upper, -SIT); legs_sit()
elif not peek:
    legs_stand()
else:
    for o in T_: bpy.data.objects.remove(o)

# head pivots at the neck
bpy.context.view_layer.update()
neck = empty((0, 0, 2.05 - (SIT if seat else 0)), "neck")
bpy.context.view_layer.update()
parent(H_, neck)
neck.rotation_euler = Euler([math.radians(a) for a in (nod, tilt, turn + LOOK)])
root = empty((0, 0, 0), "root"); bpy.context.view_layer.update()
parent([o for o in col.objects if o is not root], root)
root.rotation_euler.z = math.radians(yaw + LOOK * .25)

# ---------------------------------------------------------------- light, camera, render
def area(at, aim, size, power, color):
    l = bpy.data.lights.new("a", "AREA"); l.size = size; l.energy = power; l.color = rgb(color)[:3]
    o = bpy.data.objects.new("a", l); col.objects.link(o); o.location = at
    o.rotation_euler = (V(aim) - V(at)).to_track_quat("-Z", "Y").to_euler()


mid = (0, 0, 2)
area((-3.6, -5.2, 6), mid, 3.4, 620, "#fff4e4"); area((4.6, -4.6, 2.6), mid, 4, 210, "#d9fff7")
area((-3.4, 3.8, 4.4), mid, 1.8, 520, "#c9fff4"); area((3.6, 3.6, 4.2), mid, 1.8, 560, "#fff0d2")
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = rgb("#e6f5f1"); w.node_tree.nodes["Background"].inputs[1].default_value = .42

frames = dict(  # centre x, centre z, width, height of the picture in scene units
    wave=(-.1, 2.25, 3.2, 4.75), point=(-.32, 2.25, 3.5, 4.75), phone=(.3, 2.25, 3.0, 4.75), camera=(.1, 2.25, 2.9, 4.75),
    megaphone=(-.25, 2.25, 3.5, 4.75), envelope=(.1, 2.25, 2.9, 4.75), thumbs=(.15, 2.25, 3.0, 4.75),
    laptop=(.05, 1.86, 3.1, 4.35), sleep=(.05, 1.86, 3.1, 4.35), peek=(.05, 3.14, 2.4, 2.78))
cx, cz, fw, fh = frames[pose]
cam = bpy.data.cameras.new("c"); cam.lens = 85; cam.sensor_fit = "VERTICAL"; cam.sensor_height = 24
dist = fh * cam.lens / 24
co = bpy.data.objects.new("c", cam); col.objects.link(co); sc.camera = co
co.location = (cx, -dist, cz + .9); co.rotation_euler = (V((cx, 0, cz)) - co.location).to_track_quat("-Z", "Y").to_euler()

r = sc.render; r.engine = "CYCLES"; r.film_transparent = True
r.resolution_y = H; r.resolution_x = round(H * fw / fh); r.threads_mode = "FIXED"; r.threads = 10
c = sc.cycles; c.samples = S; c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.max_bounces = 6; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
sc.view_settings.view_transform = "Khronos PBR Neutral"; sc.view_settings.look = "None"
r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"; r.filepath = out
if FUR: sc.cycles_curves.shape = "RIBBONS"
bpy.ops.render.render(write_still=True)
print("DONE", pose, r.resolution_x, r.resolution_y)
