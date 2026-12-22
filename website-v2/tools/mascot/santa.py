"""Santa's sleigh and the reindeer for the Christmas theme. They fly to the viewer's right (+X).
python tools/mascot/santa.py sleigh <out.png> <height px> <samples>
python tools/mascot/santa.py deer|rudolph <out.png> <height px> <samples> <gallop phase 0..1>"""
import kit
from kit import *

what, out, H, S = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
PH = float(sys.argv[5]) if len(sys.argv) > 5 else 0
sin, cos, tau, rad = math.sin, math.cos, math.tau, math.radians
M.update(
    skin=mat("skin", "#f6b998", .55, sheen=.2, sss=.2), beard=mat("beard", "#ffffff", .85, sheen=.6),
    sleigh=mat("sleigh", "#c2182b", .3, coat=.7), gilt=mat("gilt", "#ffc23d", .28, metal=.55, coat=.4),
    sack=mat("sack", "#0e7a5f", .85, sheen=.4, bump=.4, scale=60), mitt=mat("mitt", "#0d4a43", .85, sheen=.4),
    mint=mat("mint", "#6fe6d6", .4, coat=.3), blue=mat("blue", "#3d7ff0", .4, coat=.3),
    hide=mat("hide", "#a9683c", .8, sheen=.5, bump=.2, scale=70), belly=mat("belly", "#f0d2ab", .8, sheen=.4),
    antler=mat("antler", "#e9cfa0", .6), hoof=mat("hoof", "#43281a", .4, coat=.3), glow=mat("glow", "#ff2b2b", .2, coat=1, emit=.45),
)


def place(before, X):
    for o in [o for o in col.objects if o not in before]: o.data.transform(X)


def gift(c, s, m, ribbon, rot):
    before = set(col.objects)
    box((0, 0, 0), s, M[m], bevel=.03)
    box((0, 0, 0), (s[0] * 1.03, s[1] * .2, s[2] * 1.03), M[ribbon], bevel=.01); box((0, 0, 0), (s[0] * .2, s[1] * 1.03, s[2] * 1.03), M[ribbon], bevel=.01)
    for k in (-1, 1): ring((k * .08, 0, s[2] / 2 + .06), .07, .025, M[ribbon], rot=(90, 0, 0), sq=(1.2, .8, 1))
    place(before, Matrix.Translation(V(c)) @ Euler([rad(a) for a in rot]).to_matrix().to_4x4())


def sleigh():
    import bmesh
    rim = [(-1.75, 2.12), (-1.62, 2.02), (-1.42, 1.62), (-1.0, 1.3), (-.3, 1.16), (.45, 1.12), (.95, 1.22), (1.3, 1.52), (1.62, 1.72), (1.86, 1.58), (1.84, 1.34), (1.66, 1.32)]
    hull = [(1.66, 1.32), (1.6, 1.16), (1.42, .86), (1.1, .56), (.6, .42), (-.6, .42), (-1.15, .56), (-1.5, .98), (-1.72, 1.6), (-1.75, 2.12)]
    top, low = catmull([V((x, 0, z)) for x, z in rim], 8), catmull([V((x, 0, z)) for x, z in hull], 8)
    W = .62
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new(p + V((0, -W, 0))) for p in top[:-1] + low[:-1]])
    g = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, verts=[v for v in g["geom"] if isinstance(v, bmesh.types.BMVert)], vec=(0, 2 * W, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("hull"); bm.to_mesh(me); bm.free()
    o = add("hull", me, M["sleigh"]); me.polygons.foreach_set("use_smooth", [False] * len(me.polygons))
    b = o.modifiers.new("b", "BEVEL"); b.width = .05; b.segments = 3; b.limit_method = "ANGLE"
    for y in (-W, W):
        tube([p + V((0, y, 0)) for p in top[::4]], .055, M["gilt"])
        tube([(x, y * 1.03, z) for x, z in ((-1.45, 1.3), (-1.05, .78), (-.5, .58), (.3, .55), (.95, .72), (1.4, 1.14))], .028, M["gilt"])
        tube([(-1.75, y, .1), (-1.2, y, .02), (0, y, 0), (1.3, y, .02), (1.95, y, .16), (2.24, y, .5), (2.12, y, .84), (1.84, y, .8), (1.84, y, .62)], .06, M["gilt"])
        for x in (-1.0, 0, 1.0): tube([(x, y, .46), (x + .12, y, .22), (x, y, .02)], .042, M["gilt"])
    # brand mark on the side
    m = mat("logo", "#ffffff", .5); n, l = m.node_tree.nodes, m.node_tree.links
    t = n.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(LOGO % "light"); t.interpolation = "Cubic"; q = n["Principled BSDF"]
    l.new(t.outputs["Alpha"], q.inputs["Alpha"]); q.inputs["Base Color"].default_value = rgb("#fff3d6")
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=.3); uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for lp in f.loops: lp[uv].uv = (lp.vert.co.x / .6 + .5, lp.vert.co.y / .6 + .5)
    bm.transform(Matrix.Translation((0, -W - .012, .83)) @ Euler((rad(90), 0, 0)).to_matrix().to_4x4())
    me = bpy.data.meshes.new("mark"); bm.to_mesh(me); bm.free(); add("mark", me, m)
    # sack and presents behind Santa
    fuse([blob((-.95, 0, 1.58), (.6, .56, .56), M["sack"]), blob((-1.02, 0, 2.02), (.36, .36, .28), M["sack"])], .03, 6, noise=.09, name="sack")
    ring((-1.05, 0, 2.18), .3, .045, M["gilt"], rot=(0, -10, 0)); ring((-1.06, 0, 2.26), .33, .06, M["sack"], rot=(0, -10, 0))
    gift((-1.28, -.05, 2.42), (.4, .4, .4), "mint", "red", (8, -16, 24)); gift((-.84, .02, 2.42), (.34, .34, .44), "gilt", "mitt", (-6, 14, -18))
    gift((-1.04, -.12, 2.78), (.28, .28, .26), "blue", "trim", (0, 8, 35))
    gift((1.12, -.1, 1.42), (.36, .36, .34), "mint", "gilt", (0, 14, 20))


def santa():
    """Built facing -Y, then turned to look along the flight with the face towards the viewer."""
    before = set(col.objects)
    fuse([blob((0, 0, .5), (.64, .54, .54), M["red"]), blob((0, .02, .95), (.5, .4, .34), M["red"])], .03, 8, noise=.04, name="coat")
    ring((0, 0, .42), .625, .062, M["dark"], sq=(1, .86, 1)); box((0, -.57, .42), (.2, .06, .17), M["gilt"], bevel=.02)
    tube([(0, -.55, .55), (0, -.53, .75), (0, -.42, 1.0)], .06, M["trim"])
    z = 1.5
    blob((0, 0, z), (.4, .37, .38), M["skin"])
    for s in (-1, 1): blob((s * .24, -.29, z - .06), (.11, .07, .085), M["pink"])
    blob((0, -.4, z - .02), (.1, .1, .09), M["nose"])
    kit.FUR = True
    fur(fuse([blob((0, -.16, z - .36), (.38, .27, .32), M["beard"]), blob((0, -.22, z - .62), (.25, .2, .22), M["beard"]),
              blob((-.33, -.02, z - .12), (.13, .2, .26), M["beard"]), blob((.33, -.02, z - .12), (.13, .2, .26), M["beard"])], .022, 5, name="beard"), .03, 1800)
    for s in (-1, 1):
        tube([(s * .02, -.43, z - .13), (s * .15, -.42, z - .17), (s * .29, -.33, z - .12)], [.075, .07, .03], M["beard"])
        blob((s * .14, -.345, z + .09), (.055, .035, .075), M["eye"]); blob((s * .14 - .02, -.378, z + .12), .016, M["white"])
        tube([(s * .06, -.375, z + .215), (s * .14, -.37, z + .24), (s * .23, -.32, z + .21)], .034, M["beard"])
    blob((0, -.4, z - .225), (.07, .035, .035), M["coral"])
    santa_hat((0, .06, z + .27), (-14, 4, 0), 1.04)
    # left hand holds the reins, right hand waves to the viewer
    for s, e, w, k in ((1, (.6, -.32, .72), (.36, -.78, .8), .16), (-1, (-.84, .06, .96), (-1.02, .1, 1.42), .16)):
        fuse([tube([(s * .4, 0, 1.0), e, w], [.18, .175, .14], M["red"])], .025, 5, name="arm")
        d = (V(w) - V(e)).normalized(); q = [math.degrees(a) for a in V((0, 0, 1)).rotation_difference(d).to_euler()]
        fur(ring(V(w) + d * .02, .13, .06, M["trim"], rot=q), .025, 2400)
        fuse([blob(V(w) + d * .19, (.12, .12, .15), M["mitt"]), blob(V(w) + d * .15 + V((s * -.13, 0, .04)), .055, M["mitt"])], .015, 4, name="mitt")
    place(before, Matrix.Translation((.22, -.04, .74)) @ Matrix.Rotation(rad(42), 4, "Z") @ Matrix.Scale(1.04, 4))


def deer(red):
    """Gallop: front and back pairs swing in opposition, the body rocks half a beat behind."""
    a = PH * tau; rock = .05 * sin(a + .6)
    B = lambda x, z: (x, 0, z + rock * x)
    parts = [tube([B(-.62, 1.32), B(-.2, 1.28), B(.3, 1.3), B(.62, 1.42)], [.27, .29, .31, .27], M["hide"], seg=36),
             tube([B(.55, 1.45), B(.84, 1.75), B(.98, 2.1)], [.25, .19, .17], M["hide"])]
    for hip, ph, y in ((-.62, 0, -.16), (-.62, .12, .16), (.52, .55, -.16), (.52, .67, .16)):
        t = (PH + ph) * tau; back = hip < 0
        th = rad(8 if back else -4) + rad(46) * sin(t); kn = rad(24 + 40 * max(0, cos(t))) * (1 if back else -1.0)
        h = V((hip, y, 1.24 + rock * hip)); k = h + V((sin(th), 0, -cos(th))) * .44; e = k + V((sin(th - kn), 0, -cos(th - kn))) * .46
        if not back: e = k + V((sin(th + kn), 0, -cos(th + kn))) * .46
        parts.append(tube([h, k, e], [.17, .095, .07], M["hide"]))
        d = (e - k).normalized(); tube([e, e + d * .1], [.082, .09], M["hoof"]); 
    fuse(parts, .022, 6, name="deer")
    blob(B(0, 1.13), (.5, .235, .18), M["belly"])
    fur(blob((-.9, 0, 1.5 - rock * .9), (.12, .1, .17), M["belly"], rot=(0, -35, 0)), .04, 1500)
    before = set(col.objects)  # head, built around its own centre
    fuse([blob((0, 0, 0), (.3, .27, .27), M["hide"]), tube([(.1, 0, -.05), (.38, 0, -.13)], [.2, .15], M["hide"])], .02, 5, name="face")
    blob((.4, 0, -.15), (.15, .165, .13), M["belly"]); blob((.54, 0, -.09), .095 if red else .07, M["glow" if red else "dark"])
    for s in (-1, 1):
        blob((.17, s * .215, .06), (.075, .055, .095), M["eye"]); blob((.2, s * .262, .1), .022, M["white"])
        tube([(-.08, s * .2, .14), (-.18, s * .42, .2), (-.24, s * .56, .16)], [.06, .1, .03], M["hide"], flat=.5)
        tube([(-.04, s * .1, .22), (-.12, s * .22, .5), (-.02, s * .34, .78), (.08, s * .36, .96)], [.045, .042, .036, .02], M["antler"])
        tube([(-.11, s * .2, .46), (.1, s * .24, .62), (.16, s * .25, .74)], [.036, .032, .018], M["antler"])
        tube([(-.05, s * .3, .7), (-.24, s * .36, .86)], [.034, .018], M["antler"])
    ring((.24, 0, -.08), .2, .024, M["red"], rot=(0, 80, 0))
    place(before, Matrix.Translation((1.06, 0, 2.24 + rock)) @ Matrix.Rotation(rad(-22), 4, "Z") @ Matrix.Rotation(rad(6), 4, "Y"))
    # harness with bells
    ring(B(.66, 1.56), .27, .05, M["red"], rot=(0, 42, 0)); ring(B(.1, 1.29), .315, .042, M["red"], rot=(0, 90, 0))
    tube([(.72, -.26, 1.5), (.1, -.32, 1.36), (-.7, -.29, 1.36)], .03, M["red"])
    for x, y, zz in ((.8, -.2, 1.38), (.7, -.29, 1.52), (.1, -.35, 1.2)): blob((x, y, zz + rock * x), .058, M["gilt"])


if what == "sleigh":
    sleigh(); santa()
    snow(skip=("skin", "beard", "eye", "white", "nose", "pink", "coral", "trim", "mark", "logo", "mitt", "dark"), r=.085, up=.7)
    render(out, (.2, 1.7, 4.7, 3.86), H, S, rise=.7)
else:
    deer(what == "rudolph")
    render(out, (.1, 1.72, 3.7, 3.5), H, S, rise=.7)
print("DONE", what)
