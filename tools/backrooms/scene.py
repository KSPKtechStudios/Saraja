"""Rakentaa koko kohtauksen Blenderiin (bpy) ja tallentaa .blend-tiedoston.
   python scene.py ulos.blend"""
import math, os, sys, json
import numpy as np
import bpy
from mathutils import Matrix, Vector, Quaternion
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import textures, creature as CR, timeline as T
from level import Level, Extra, X0, X1, Y0, Y1, H, LINT, C

EX = 'extra' in sys.argv[2:]          # lisäotokset omaan .blendiin
OUT = os.path.abspath(sys.argv[1]); TEX = os.path.join(os.path.dirname(OUT), 'tex')
textures.make_all(TEX)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; COL = S.collection
rng = np.random.default_rng(12)


# ---------------------------------------------------------------- materiaalit
def img(name, color=True):
    i = bpy.data.images.load(os.path.join(TEX, name + '.png'), check_existing=True)
    if not color: i.colorspace_settings.name = 'Non-Color'
    return i


class Mat:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear()
        s.out = s.n('ShaderNodeOutputMaterial')

    def n(s, k, **kw):
        x = s.t.nodes.new(k)
        for a, b in kw.items(): setattr(x, a, b)
        return x

    def l(s, a, b): s.t.links.new(a, b)

    def tex(s, name, scale=1.0, color=True, uv=None, off=(0, 0, 0)):
        t = s.n('ShaderNodeTexImage', image=img(name, color)); m = s.n('ShaderNodeMapping')
        m.inputs['Scale'].default_value = (scale,) * 3; m.inputs['Location'].default_value = off
        s.l(uv or s.n('ShaderNodeTexCoord').outputs['UV'], m.inputs[0]); s.l(m.outputs[0], t.inputs[0]); return t

    def math(s, op, a, b=0.0, clamp=False):
        x = s.n('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: s.l(v, x.inputs[i])
        return x.outputs[0]

    def mul(s, col, fac):                       # väri * skalaari
        x = s.n('ShaderNodeVectorMath', operation='SCALE'); s.l(col, x.inputs[0]); s.l(fac, x.inputs['Scale']); return x.outputs[0]

    def done(s, sh): s.l(sh.outputs[0], s.out.inputs[0]); return s.m


def textured(name, tex, scale, gscale, lo, hi, stain, damp=False, bump=0.0, tint=(1, 1, 1)):
    M = Mat(name); t = M.tex(tex, scale); g = M.tex('grime', gscale, False)
    sp = M.n('ShaderNodeSeparateColor'); M.l(g.outputs[0], sp.inputs[0])
    f = M.math('MULTIPLY_ADD', sp.outputs[0], hi - lo); f.node.inputs[2].default_value = lo
    st = M.math('SUBTRACT', 1.0, M.math('MULTIPLY', sp.outputs[2], stain)); f = M.math('MULTIPLY', f, st)
    if damp:                                    # kosteusraja lattian rajassa ja katon varjo
        z = M.n('ShaderNodeSeparateXYZ'); M.l(M.n('ShaderNodeNewGeometry').outputs['Position'], z.inputs[0])
        zz = M.math('ADD', z.outputs[2], M.math('MULTIPLY', sp.outputs[1], -.55))
        r = M.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); M.l(zz, r.inputs[0])
        r.inputs[1].default_value = -.30; r.inputs[2].default_value = .38; r.inputs[3].default_value = .62; r.inputs[4].default_value = 1
        f = M.math('MULTIPLY', f, r.outputs[0])
    c = M.mul(t.outputs[0], f)
    if tint != (1, 1, 1):
        x = M.n('ShaderNodeVectorMath', operation='MULTIPLY'); M.l(c, x.inputs[0]); x.inputs[1].default_value = tint; c = x.outputs[0]
    b = M.n('ShaderNodeBsdfDiffuse'); M.l(c, b.inputs[0])
    if bump:
        k = M.n('ShaderNodeBump'); k.inputs['Strength'].default_value = bump; k.inputs['Distance'].default_value = .01
        M.l(t.outputs[0], k.inputs['Height']); M.l(k.outputs[0], b.inputs['Normal'])
    return M.done(b)


def flat(name, rgb, rough=None, spec=.5):
    M = Mat(name)
    if rough is None:
        b = M.n('ShaderNodeBsdfDiffuse'); b.inputs[0].default_value = (*rgb, 1)
    else:
        b = M.n('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (*rgb, 1)
        b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = spec
    return M.done(b)


def emis(name, rgb, k, tex=None):
    """Näkyy kirkkaana kameralle; valaisu tulee erillisestä area-valosta."""
    M = Mat(name); e = M.n('ShaderNodeEmission'); e.inputs[0].default_value = (*rgb, 1)
    o = M.n('ShaderNodeObjectInfo'); s = M.n('ShaderNodeSeparateColor'); M.l(o.outputs['Color'], s.inputs[0])
    v = M.math('MULTIPLY', M.math('MULTIPLY', s.outputs[0], k), M.n('ShaderNodeLightPath').outputs['Is Camera Ray'])
    if tex:
        x = M.tex(tex, 1, False); q = M.n('ShaderNodeSeparateColor'); M.l(x.outputs[0], q.inputs[0]); v = M.math('MULTIPLY', v, q.outputs[0])
    M.l(v, e.inputs[1]); M.m.cycles.emission_sampling = 'NONE'; return M.done(e)


WALL = textured('Tapetti', 'wallpaper', 1 / 1.06, 1 / 6.5, .80, 1.08, .24, damp=True)
CARP = textured('Kokolattiamatto', 'carpet', 1 / .9, 1 / 5.3, .62, 1.18, .55, bump=.5)
CEIL = textured('Kattolevyt', 'ceiling', 1 / 2.4, 1 / 8.1, .82, 1.06, .42)
BASE = flat('Jalkalista', (.50, .42, .22))
LINTM = WALL
PAN = emis('Loisteputkipaneeli', (1.0, .97, .80), 9.0, 'panel')
BLK = flat('Musta', (.004, .004, .004)); PLA = flat('Muovi', (.62, .57, .43)); WOOD = flat('Puu', (.27, .145, .06), .45)
DOORM = flat('Ovi', (.52, .45, .30)); METAL = flat('Metalli', (.35, .33, .28), .4)
SKIN = flat('Säikeet', (.016, .011, .008), .58, .22)
MOUTH = flat('Suu', (.003, .002, .002), .25)
FACE = textured('Tapettikasvot', 'wallpaper', 1, 5, .30, .62, .8)


# ---------------------------------------------------------------- mesh-apurit
def mesh(name, vs, fs, mats, uvs=None, mi=None, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in vs], [], fs)
    for m in (mats if isinstance(mats, list) else [mats]): me.materials.append(m)
    if uvs is not None:
        u = me.uv_layers.new(name='UV'); u.data.foreach_set('uv', np.array(uvs, np.float32).ravel())
    if mi is not None: me.polygons.foreach_set('material_index', mi)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.update(); o = bpy.data.objects.new(name, me); COL.objects.link(o); return o


class Quads:
    def __init__(s): s.v, s.f, s.u = [], [], []

    def quad(s, p, uv):
        n = len(s.v); s.v += p; s.f.append((n, n + 1, n + 2, n + 3)); s.u += uv

    def box(s, x0, y0, z0, x1, y1, z1, faces='xXyYzZ'):
        if 'x' in faces: s.quad([(x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1)], [(-y1, z0), (-y0, z0), (-y0, z1), (-y1, z1)])
        if 'X' in faces: s.quad([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], [(y0, z0), (y1, z0), (y1, z1), (y0, z1)])
        if 'y' in faces: s.quad([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], [(x0, z0), (x1, z0), (x1, z1), (x0, z1)])
        if 'Y' in faces: s.quad([(x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1)], [(-x1, z0), (-x0, z0), (-x0, z1), (-x1, z1)])
        if 'z' in faces: s.quad([(x0, y1, z0), (x1, y1, z0), (x1, y0, z0), (x0, y0, z0)], [(x0, y1), (x1, y1), (x1, y0), (x0, y0)])
        if 'Z' in faces: s.quad([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], [(x0, y0), (x1, y0), (x1, y1), (x0, y1)])

    def make(s, name, mat): return mesh(name, s.v, s.f, mat, s.u)


# ---------------------------------------------------------------- takahuoneet
L = Extra() if EX else Level(); q = Quads(); bb = Quads()


def wallquad(q, p0, p1, z0, z1):
    # normaali osoittaa tyhjään tilaan
    u0 = p0[0] * 1.0 + p0[1]; ln = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
    q.quad([(*p1, z0), (*p0, z0), (*p0, z1), (*p1, z1)], [(u0, z0), (u0 + ln, z0), (u0 + ln, z1), (u0, z1)])


for p0, p1, n in L.faces(L.occ, 0, H):
    wallquad(q, p0, p1, 0, H)
    t = .013; ax = 1 if n[0] else 0
    a, b = sorted((p0[ax], p1[ax])); a -= t; b += t
    if n[0]:
        x = p0[0]; bb.box(min(x, x + n[0] * t), a, 0, max(x, x + n[0] * t), b, .085, 'xXyYZ')
    else:
        y = p0[1]; bb.box(a, min(y, y + n[1] * t), 0, b, max(y, y + n[1] * t), .085, 'xXyYZ')
for p0, p1, n in L.faces(L.lin, LINT, H, skip=L.occ): wallquad(q, p0, p1, LINT, H)
for i in range(L.lin.shape[0]):
    for a, b in L.runs(L.lin[i]):
        q.box(X0 + i * C, Y0 + a * C, LINT, X0 + (i + 1) * C, Y0 + b * C, H, 'z')
q.make('Seinät', WALL); bb.make('Jalkalistat', BASE)
f = Quads(); f.box(X0, Y0, -.1, X1, Y1, 0, 'Z'); f.make('Matto', CARP)
f = Quads(); f.quad([(X0, Y1, H), (X1, Y1, H), (X1, Y0, H), (X0, Y0, H)],
                    [(0, Y1 - Y0), (X1 - X0, Y1 - Y0), (X1 - X0, 0), (0, 0)]); f.make('Katto', CEIL)

# valaisimet
path = np.concatenate([c[0] for c in T.camera_extra()]) if EX else T.camera()[1][0]
spots = []
for i in range(1, 9 if not EX else 1): spots.append((12.6 + 2.4 * (i - 1), 17.1, 1))
for y in np.arange(-7.2, 9 if not EX else -9, 2.4): spots.append((-14.7, y, 0))
for x in (-9.6, -12.0) if not EX else (): spots.append((x, 9.9, 1))
for i in range(1, 29):
    for j in range(1, 21):
        x, y = X0 + .3 + 2.4 * i, Y0 + 2.4 * j
        if not EX and (11 < x < 31.8 and 15.6 < y < 18.8 or -16.5 < x < -13 and y < 11.4 or -16.5 < x < -8 and 8.2 < y < 11.4): continue
        if rng.random() < .13: continue
        spots.append((x, y, 0))
LIGHTS = []
qv = [(-.3, .6), (.3, .6), (.3, -.6), (-.3, -.6)]
for idx, (x, y, rot) in enumerate(spots):
    r = (.6, .3) if rot else (.3, .6)
    a, b = L.ix(x - r[0], y - r[1], x + r[0], y + r[1])
    if L.occ[a, b].any() or L.lin[a, b].any(): continue
    d = np.hypot(path[::10, 0] - x, path[::10, 1] - y).min(); special = (abs(x - 17.7) < .5 and abs(y - 1.2) < .5 or x > 22.8) if EX else (11 < x < 31.8 and 15.6 < y < 18.8 or x < -13)
    if d > 17 and not special: continue
    vv = [((py, px, 0) if rot else (px, py, 0)) for px, py in qv]
    if rot: vv = vv[::-1]
    o = mesh(f'Paneeli{idx}', vv, [(0, 1, 2, 3)], PAN, [(0, 1), (1, 1), (1, 0), (0, 0)] if not rot else [(0, 0), (1, 0), (1, 1), (0, 1)])
    o.location = (x, y, H - .004); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False; lit = special or rng.random() > .09
    k = rng.uniform(.82, 1.08) if lit else .02
    o.color = (k, k, k, 1)
    la = None
    if lit and (d < 13 or special):
        ld = bpy.data.lights.new(f'Valo{idx}', 'AREA'); ld.shape = 'RECTANGLE'; ld.size, ld.size_y = (1.14, .54) if rot else (.54, 1.14)
        ld.energy = 34 * k; ld.color = (1, .945, .76); la = bpy.data.objects.new(f'Valo{idx}', ld); COL.objects.link(la)
        la.location = (x, y, H - .02); la.visible_camera = False
    LIGHTS.append((idx, x, y, k, o, la))
print('valaisimia', len(LIGHTS), 'joista valaisee', sum(1 for l in LIGHTS if l[5]))

# puuttuvat kattolevyt, ilmaventtiilit, pistorasiat
bk = Quads(); pl = Quads()
for x, y in [(2.1, 9.3), (-2.7, 12.9), (6.3, 15.9), (-.9, 1.5), (21.3, 17.7), (-15.3, 3.3)] if not EX else [(-1.5, -7.5), (1.5, 1.5), (-3.3, 13.5), (12.3, 2.7)]:
    x = X0 + round((x - X0) / .6 - .5) * .6 + .3; y = Y0 + round((y - Y0) / .6 - .5) * .6 + .3
    bk.box(x - .28, y - .28, H - .006, x + .28, y + .28, H, 'z')
for x, y in [(.9, 13.5), (-3.3, 9.9), (3.9, 1.5), (15.9, 16.5)] if not EX else [(.3, -9.3), (-2.7, 3.3), (2.1, 11.1)]:
    x = X0 + round((x - X0) / .6 - .5) * .6 + .3; y = Y0 + round((y - Y0) / .6 - .5) * .6 + .3
    pl.box(x - .27, y - .27, H - .02, x + .27, y + .27, H, 'zxXyY')
    for k in range(9): bk.box(x - .22, y - .23 + k * .052, H - .0215, x + .22, y - .205 + k * .052, H - .02, 'z')
for x, y, n in [(-2.1, 2.9, 'X'), (-5.1, 12.0, 'X'), (14.1, 18.3, 'y'), (.0, 5.1, 'y'), (-13.5, 1.6, 'x'), (-1.8, 7.8, 'x')] if not EX else [(-2.6, -4.5, 'y'), (2.0, 8.1, 'y'), (-5.6, 17.4, 'y')]:
    if n in 'xX':
        s = -1 if n == 'x' else 1; pl.box(min(x, x + s * .012), y - .042, .27, max(x, x + s * .012), y + .042, .39)
        for z in (.30, .35): bk.box(min(x, x + s * .014), y - .012, z, max(x, x + s * .014), y + .012, z + .012)
    else:
        pl.box(x - .042, y - .012, .27, x + .042, y, .39)
        for z in (.30, .35): bk.box(x - .012, y - .014, z, x + .012, y, z + .012)
bk.make('Mustat', BLK); pl.make('Muoviosat', PLA)

if not EX:
    # ovi väärässä paikassa (irti lattiasta, uppoaa kattoon)
    d = Quads(); d.box(-2.1, 3.1, .82, -2.075, 3.95, H); d.make('OviVäärässä', DOORM)
    d = Quads(); d.box(-2.1, 3.04, .76, -2.05, 3.10, H); d.box(-2.1, 3.95, .76, -2.05, 4.01, H); d.box(-2.1, 3.04, .76, -2.05, 4.01, .82); d.make('OviKarmi', BASE)
    d = Quads(); d.box(-2.075, 3.82, 1.78, -2.02, 3.85, 1.82); d.box(-2.03, 3.72, 1.785, -2.015, 3.85, 1.815); d.make('OviKahva', METAL)


def chair(loc, rot):
    c = Quads(); c.box(-.21, -.21, .43, .21, .21, .465)
    for x in (-.20, .165):
        c.box(x, .17, 0, x + .035, .205, .43); c.box(x, -.205, 0, x + .035, -.17, .92)
        c.box(x + .008, -.17, .2, x + .027, .17, .225)
    for z in (.62, .72, .84): c.box(-.18, -.198, z, .18, -.18, z + .055)
    o = c.make('Tuoli', WOOD); o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]; return o


if not EX:
    chair((-3.45, 13.05, -.24), (13, -9, 205))            # uponnut mattoon
    chair((28.0, 17.75, 0), (0, 0, 80))
    chair((-15.55, 7.6, 1.15), (0, 90, 0))                # törröttää seinästä

    # kirjoitus tapetissa
    M = Mat('Kirjoitus'); t = M.tex('scrawl', 1, False); s_ = M.n('ShaderNodeSeparateColor'); M.l(t.outputs[0], s_.inputs[0])
    a_ = M.n('ShaderNodeBsdfDiffuse'); a_.inputs[0].default_value = (.035, .016, .008, 1); tr = M.n('ShaderNodeBsdfTransparent')
    mx = M.n('ShaderNodeMixShader'); M.l(M.math('MULTIPLY', s_.outputs[0], .93), mx.inputs[0]); M.l(tr.outputs[0], mx.inputs[1]); M.l(a_.outputs[0], mx.inputs[2])
    xw = -5.1 + .003
    mesh('Kirjoitus', [(xw, 12.0, 1.0), (xw, 14.3, 1.0), (xw, 14.3, 2.15), (xw, 12.0, 2.15)], [(0, 1, 2, 3)], M.done(mx),
         [(0, 0), (1, 0), (1, 1), (0, 1)])
else:                                                  # tuolihuone: kaikki kohti ovea, yksi katossa
    for i in range(7):
        for j in range(4):
            if (i, j) == (3, 1): continue
            chair((-4.6 + 1.35 * i + rng.uniform(-.06, .06), 12.1 + 1.2 * j + rng.uniform(-.06, .06), 0), (0, 0, 180 + rng.uniform(-5, 5)))
    chair((-.55, 13.3, H), (180, 0, 0))

if not EX:
    # ---------------------------------------------------------------- kellari
    Y = T.CY
    K1 = textured('Betonilattia', 'concrete', 1 / 2.2, 1 / 4, .5, 1.0, .5)
    K2 = textured('MaalattuYlä', 'concrete', 1 / 3.1, 1 / 3, .95, 1.6, .5, tint=(1.0, .97, .86))
    K3 = textured('MaalattuAla', 'concrete', 1 / 3.1, 1 / 3, .9, 1.4, .6, tint=(.40, .56, .47))
    K4 = textured('Rimat', 'wood', 1 / .8, 1 / 1.7, .75, 1.15, .3)
    KP = flat('Putki', (.55, .52, .45), .5); KB = flat('Pahvi', (.32, .21, .11)); KG = emis('Hehkulamppu', (1, .74, .42), 22)
    a = Quads(); a.box(-2.6, Y - 8.2, -.1, 1.0, Y + 7, 0, 'Z'); a.make('KLattia', K1)
    a = Quads(); a.quad([(-2.6, Y + 7, 2.3), (1.0, Y + 7, 2.3), (1.0, Y - 8.2, 2.3), (-2.6, Y - 8.2, 2.3)], [(0, 15), (3.6, 15), (3.6, 0), (0, 0)])
    a.box(1.0, Y - 8.2, 1.22, 1.2, Y + 7, 2.3, 'x'); a.box(-2.8, Y + 7, 1.22, 1, Y + 7.2, 2.3, 'y'); a.box(-2.8, Y - 8.4, 0, 1, Y - 8.2, 2.3, 'Y')
    a.box(-2.8, Y - 8.2, 0, -2.6, Y + 7, 2.3, 'X')
    for k in range(5): a.box(-2.6, Y - 8.2 + 3.04 * k + 2.9, 0, -1.02, Y - 8.2 + 3.04 * k + 2.96, 2.3, 'yY')
    a.make('KSeinät', K2)
    a = Quads(); a.box(1.0, Y - 8.2, 0, 1.2, Y + 7, 1.22, 'x'); a.box(-2.8, Y + 7, 0, 1, Y + 7.2, 1.22, 'y'); a.make('KAla', K3)
    a = Quads(); y = Y - 8.2; k = 0
    while y < Y + 7:
        m = len(a.u); a.box(-.975, y, .04, -.95, y + .086, 2.06); du = rng.random(2) * .8; a.u[m:] = [(p + du[0], w_ + du[1]) for p, w_ in a.u[m:]]; y += .124; k += 1
    for z in (.25, 1.15, 1.9): a.box(-1.02, Y - 8.2, z, -.975, Y + 7, z + .09)
    a.box(-1.0, Y - 8.2, 2.04, -.93, Y + 7, 2.13)
    for k in range(10): a.box(-1.0, Y - 8.2 + 1.52 * k, 0, -.925, Y - 8.14 + 1.52 * k, 2.3)
    a.make('KRimat', K4)
    a = Quads(); b = Quads()
    for k in range(10):
        yy = Y - 7.6 + 1.52 * k; a.box(-.95, yy, 1.62, -.946, yy + .16, 1.71); b.box(-.945, yy + .75, 1.02, -.92, yy + .80, 1.08)
    b.box(-.45, Y + 6.96, 0, .5, Y + 7, 2.05); a.make('KNumerolaput', PLA); b.make('KLukot', METAL)
    a = Quads()
    for k in range(26):
        x, yy, w, h = -2.4 + rng.random() * .9, Y - 8 + rng.random() * 14.2, .25 + rng.random() * .3, .25 + rng.random() * .5
        z = rng.choice([0, 0, .5]); a.box(x, yy, 0, x + w, yy + w, z + h)
    a.make('KLaatikot', KB)


    def cyl(name, x, z, r, y0, y1, mat):
        vs, fs = [], []; n = 12
        for yy in (y0, y1):
            for i in range(n): vs.append((x + r * math.cos(i / n * 6.2832), yy, z + r * math.sin(i / n * 6.2832)))
        for i in range(n): fs.append((i, (i + 1) % n, n + (i + 1) % n, n + i))
        mesh(name, vs, fs, mat, smooth=True)


    cyl('Putki1', .84, 2.12, .055, Y - 8, Y + 7, KP); cyl('Putki2', .70, 2.17, .025, Y - 8, Y + 7, METAL); cyl('Putki3', -.80, 2.20, .035, Y - 8, Y + 7, METAL)
    for k in range(8): cyl('Panta', .84, 2.12, .062, Y - 7 + 1.9 * k, Y - 6.95 + 1.9 * k, METAL)
    for x, l_ in ((.93, 1.95), (.90, 1.9)):                # sukset seinää vasten
        s2 = Quads(); s2.box(-.035, -.006, 0, .035, .006, l_); o = s2.make('Suksi', flat('Suksi', (.45, .08, .05), .3))
        o.location = (x - .22, Y + 2.2 + (x - .9) * 3, 0); o.rotation_euler = (0, math.radians(6.5), math.radians(80))
    KL = []
    for k, yy in enumerate((Y - 5.2, Y - .4, Y + 4.4)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=.055, location=(0, yy, 2.2)); o = bpy.context.object; o.data.materials.append(KG); o.color = (1, 1, 1, 1)
        ld = bpy.data.lights.new('KValo', 'POINT'); ld.energy = 26; ld.color = (1, .70, .40); ld.shadow_soft_size = .05
        la = bpy.data.objects.new('KValo', ld); COL.objects.link(la); la.location = (0, yy, 2.12); la.visible_camera = False; KL.append((o, la))

# ---------------------------------------------------------------- hahmo
cam_tracks = T.camera_extra() if EX else T.camera()
BASE_F = (T.NTOT, T.NTOT + T.N1) if EX else (0, T.NC); F0, F1 = (T.NTOT, T.NTOT + T.NX) if EX else (0, T.NTOT)
SEG = {}; seg0, _ = CR.pose(0, 0, 0)
for i, n in enumerate(seg0):
    r0, r1 = CR.radii(n); vs, fs = CR.strand_mesh(r0, r1, 1, 100 + i)
    o = mesh('Olento_' + n, vs, fs, SKIN, smooth=True); o.rotation_mode = 'QUATERNION'; SEG[n] = o
vs, fs, ms, uv = CR.head_mesh()
HEAD = mesh('Olento_pää', vs, fs, [SKIN, FACE, MOUTH], [uv[i] for f in fs for i in f], ms, True); HEAD.rotation_mode = 'QUATERNION'
ALL = list(SEG.values()) + [HEAD]


def key_const(o, path, f):
    o.keyframe_insert(path, frame=f)


def fcurves(id_):
    a = id_.animation_data.action
    for ly in a.layers:
        for st in ly.strips:
            for cb in st.channelbags: yield from cb.fcurves


def set_interp(id_, mode):
    for fc in fcurves(id_):
        for k in fc.keyframe_points: k.interpolation = mode


prev = {}; vis = None
for f in range(F0, F1):
    i = f - BASE_F[1]; t = i / T.FPS; r = None
    if i >= 0:
        cp = cam_tracks[1][0][i]; r = (CR.at_extra if EX else CR.at)(t, tuple(cp))
    if (r is not None) != vis:
        vis = r is not None
        for o in ALL: o.hide_render = not vis; o.keyframe_insert('hide_render', frame=f)
    if r is None: continue
    sg, (hd, face, tilt) = r
    for n, (p, e) in sg.items():
        o = SEG[n]; d = Vector(e - p); qn = d.to_track_quat('Z', 'Y')
        if n in prev and prev[n].dot(qn) < 0: qn.negate()
        prev[n] = qn; o.location = p; o.rotation_quaternion = qn; o.scale = (1, 1, d.length)
        for c in ('location', 'rotation_quaternion', 'scale'): o.keyframe_insert(c, frame=f)
    qn = Vector(face).to_track_quat('Y', 'Z') @ Quaternion((0, 1, 0), math.radians(tilt))
    if 'h' in prev and prev['h'].dot(qn) < 0: qn.negate()
    prev['h'] = qn; HEAD.location = Vector(hd) + Vector((0, 0, .06)); HEAD.rotation_quaternion = qn
    for c in ('location', 'rotation_quaternion'): HEAD.keyframe_insert(c, frame=f)
for o in ALL:
    for fc in fcurves(o):
        if fc.data_path != 'hide_render':
            for k in fc.keyframe_points: k.interpolation = 'LINEAR'

# ---------------------------------------------------------------- valojen avaimet
for idx, x, y, k, o, la in LIGHTS:
    last = None
    for i in range(0, T.NX if EX else T.NB):
        v = float(T.lamp_extra(x, y, i, idx) if EX else T.lamp_level(x, y, i / T.FPS, idx))
        if v != last:
            c = k * max(v, .004); o.color = (c, c, c, 1); o.keyframe_insert('color', frame=i + (T.NTOT if EX else T.NC))
            if la: la.data.energy = 34 * k * v; la.data.keyframe_insert('energy', frame=i + (T.NTOT if EX else T.NC))
            last = v
    set_interp(o, 'CONSTANT')
    if la: set_interp(la.data, 'CONSTANT')
if not EX:
    r7 = np.random.default_rng(2)                           # kellarin keskilamppu nykii
    for f in range(0, T.NC):
        t = f / T.FPS; v = 1.0 if t < 5.2 else float(r7.choice([1, 1, .75, .25, .05]) if t < 8.4 else .12)
        o, la = KL[1]; o.color = (v, v, v, 1); o.keyframe_insert('color', frame=f); la.data.energy = 26 * v; la.data.keyframe_insert('energy', frame=f)
    set_interp(KL[1][0], 'CONSTANT'); set_interp(KL[1][1].data, 'CONSTANT')

# ---------------------------------------------------------------- kamera
cd = bpy.data.cameras.new('Videokamera'); cam = bpy.data.objects.new('Videokamera', cd); COL.objects.link(cam); S.camera = cam
cd.sensor_width = 36; cd.clip_start = .02; cd.clip_end = 200; cam.rotation_mode = 'QUATERNION'; pq = None
for base, (pos, ang, fov, _) in zip(BASE_F, cam_tracks):
    for i in range(len(pos)):
        yw, pt, rl = np.radians(ang[i])
        qn = (Matrix.Rotation(yw, 4, 'Z') @ Matrix.Rotation(math.pi / 2 + pt, 4, 'X') @ Matrix.Rotation(rl, 4, 'Z')).to_quaternion()
        if pq and pq.dot(qn) < 0: qn.negate()
        pq = qn; cam.location = pos[i]; cam.rotation_quaternion = qn; cd.lens = 18 / math.tan(math.radians(fov[i]) / 2); fr = base + i
        cam.keyframe_insert('location', frame=fr); cam.keyframe_insert('rotation_quaternion', frame=fr); cd.keyframe_insert('lens', frame=fr)
set_interp(cam, 'LINEAR'); set_interp(cd, 'LINEAR')
for fc in fcurves(cam):                                 # leikkaus kellari -> takahuoneet
    fc.keyframe_points[BASE_F[1] - BASE_F[0] - 1].interpolation = 'CONSTANT'

# ---------------------------------------------------------------- renderöinti
w = bpy.data.worlds.new('Tyhjyys'); S.world = w; w.use_nodes = True
for n in w.node_tree.nodes:
    if n.type == 'BACKGROUND': n.inputs[0].default_value = (0, 0, 0, 1); n.inputs[1].default_value = 0
R = S.render; R.engine = 'CYCLES'; cy = S.cycles; cy.device = 'CPU'
R.resolution_x, R.resolution_y, R.resolution_percentage = 560, 420, 100
R.fps = T.FPS; S.frame_start, S.frame_end = F0, F1 - 1
cy.samples = 4; cy.use_adaptive_sampling = False; cy.light_sampling_threshold = .05
cy.use_light_tree = True; cy.max_bounces = 3; cy.diffuse_bounces = 3; cy.glossy_bounces = 1; cy.transmission_bounces = 0; cy.transparent_max_bounces = 3
cy.sample_clamp_indirect = 4; cy.caustics_reflective = cy.caustics_refractive = False; cy.blur_glossy = 1
cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; cy.denoising_prefilter = 'FAST'
cy.use_animated_seed = True
R.use_motion_blur = True; R.motion_blur_shutter = .5; R.motion_blur_position = 'START'; R.use_persistent_data = True
R.image_settings.file_format = 'OPEN_EXR'; R.image_settings.color_depth = '16'; R.image_settings.color_mode = 'RGB'; R.image_settings.exr_codec = 'DWAA'
S.view_settings.view_transform = 'Standard'
bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
print('tallennettu', OUT, os.path.getsize(OUT) // 1024, 'kt')
