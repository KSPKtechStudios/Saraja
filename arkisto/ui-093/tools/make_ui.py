"""Käyttöliittymän esineet: reppu, rakennusvalikko, arkku ja kartta mallinnetaan oikeina esineinä ja renderöidään
Cyclesillä (CPU). Tulos: kansio OUT.

Ajo:  python tools/blender/make_ui.py [osan nimi ...]     (ilman nimiä kaikki)
      Muuttujat: OUT=kansio, S=kuvapistettä yksikköä kohden (oletus 4), SPP=näytteet.

Kuvat ovat vain pohja: tools/ui_pixels.py muuntaa ne pikselitaiteeksi kansioon assets/ui.

Aihe: rautakauden suomalainen puku. Paneeli on musta villavaate, joka roikkuu pronssitangosta renkaiden varassa.
Tangon päät on rullattu kuin hevosenkenkäsoljessa, helmassa on pronssikierukkaa ja kulmissa hanhenjalkariipukset.
Yksikkö on käyttöliittymän yksikkö (ruutu 480 x 270). x oikealle, y ylös, z katsojaa kohti; valo ylhäältä vasemmalta.
"""
import math
import os
import sys

import bpy
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.environ.get('OUT', os.path.join(ROOT, 'ui-render'))
S = float(os.environ.get('S', 4))
SPP = int(os.environ.get('SPP', 96))
rng = np.random.default_rng(7)


# ---------- kohina (numpy) ----------
def _h(i, j, s):
    v = np.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453
    return v - np.floor(v)


def vnoise(x, y, s=0):
    i, j = np.floor(x), np.floor(y)
    u, v = x - i, y - j
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    return (_h(i, j, s) * (1 - u) + _h(i + 1, j, s) * u) * (1 - v) + (_h(i, j + 1, s) * (1 - u) + _h(i + 1, j + 1, s) * u) * v


def fbm(x, y, s=0, o=4):
    r, a, t = 0, 0.5, 0
    for k in range(o):
        r = r + a * vnoise(x * 2 ** k, y * 2 ** k, s + k * 9)
        t += a
        a *= 0.5
    return r / t


# ---------- näyttämö ----------
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = SPP
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 5
    s.render.film_transparent = True
    s.view_settings.view_transform = 'Standard'
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w')
    s.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes['Background']
    # ympäristö, joka heijastuu pronssista: tumma huone, jossa valoisia aukkoja ylhäällä vasemmalla
    tc = nt.nodes.new('ShaderNodeTexCoord')
    no = nt.nodes.new('ShaderNodeTexNoise')
    no.inputs['Scale'].default_value = 2.2
    no.inputs['Detail'].default_value = 2
    cr = nt.nodes.new('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].position = 0.42
    cr.color_ramp.elements[0].color = (0.018, 0.014, 0.012, 1)
    cr.color_ramp.elements[1].position = 0.72
    cr.color_ramp.elements[1].color = (0.75, 0.62, 0.46, 1)
    nt.links.new(tc.outputs['Generated'], no.inputs['Vector'])
    nt.links.new(no.outputs['Fac'], cr.inputs['Fac'])
    nt.links.new(cr.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 0.5
    return s


def light(kind, loc, energy, size, color):
    d = bpy.data.lights.new(kind, kind)
    d.energy = energy
    d.color = color
    if kind == 'AREA':
        d.size = size
    if kind == 'SUN':
        d.angle = size
    o = bpy.data.objects.new(kind, d)
    o.location = loc
    from mathutils import Vector
    o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.collection.objects.link(o)
    return o


def lights(cx, cy, r, key=3.4):
    from mathutils import Vector
    a = light('SUN', (-1.0, 1.25, 1.35), key, 0.16, (1.0, 0.93, 0.82))
    b = light('SUN', (1.3, -0.9, 0.9), 0.55, 0.5, (1.0, 0.55, 0.28))     # tulen kajo oikealta alhaalta
    for o in (a, b):
        o.location = o.location + Vector((cx, cy, 0))


def shoot(name, x0, y0, x1, y1, scale=None, parts=None):
    """Kuvaa alueen ylhäältä. parts = {nimi: (x0, ylä, x1, ala)} leikkaa kuvan omiin tiedostoihinsa."""
    s = bpy.context.scene
    k = scale or S
    cam = bpy.data.cameras.new('c')
    cam.type = 'ORTHO'
    cam.clip_end = 2000
    cam.ortho_scale = max(x1 - x0, y1 - y0)
    o = bpy.data.objects.new('c', cam)
    o.location = ((x0 + x1) / 2, (y0 + y1) / 2, 300)
    bpy.context.collection.objects.link(o)
    s.camera = o
    s.render.resolution_x = round((x1 - x0) * k)
    s.render.resolution_y = round((y1 - y0) * k)
    os.makedirs(OUT, exist_ok=True)
    s.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    from PIL import Image
    im = Image.open(s.render.filepath)
    im.load()
    os.remove(s.render.filepath)
    for nm, (a, t, b, u) in (parts or {name: (x0, y1, x1, y0)}).items():
        q = im.crop((round((a - x0) * k), round((y1 - t) * k), round((b - x0) * k), round((y1 - u) * k)))
        f = os.path.join(OUT, nm + '.webp')
        q.save(f, quality=86, alpha_quality=88, method=6)
        print('OK', nm, q.size, os.path.getsize(f) // 1024, 'kB', flush=True)


# ---------- materiaalit ----------
class Mat:
    def __init__(self, name):
        self.m = bpy.data.materials.new(name)
        self.m.use_nodes = True
        self.nt = self.m.node_tree
        self.p = self.nt.nodes['Principled BSDF']

    def n(self, t, **kw):
        q = self.nt.nodes.new('ShaderNode' + t)
        for k, v in kw.items():
            if k in q.inputs:
                q.inputs[k].default_value = v
            else:
                setattr(q, k, v)
        return q

    def l(self, a, b):
        self.nt.links.new(a, b)

    def ramp(self, src, stops):
        r = self.n('ValToRGB')
        e = r.color_ramp.elements
        while len(e) < len(stops):
            e.new(0.5)
        for q, (p, c) in zip(e, stops):
            q.position = p
            q.color = (*c, 1) if len(c) == 3 else c
        self.l(src, r.inputs['Fac'])
        return r

    def bump(self, src, strength, dist, prev=None):
        b = self.n('Bump', Strength=strength, Distance=dist)
        self.l(src, b.inputs['Height'])
        if prev:
            self.l(prev.outputs['Normal'], b.inputs['Normal'])
        return b


def bronze(name='pronssi', lo=(0.045, 0.024, 0.012), hi=(0.62, 0.36, 0.145), rough=0.34, ao=1.6, wear=1.0, dent=0.25, blot=0.9):
    """Valettu pronssi: kuluneet harjat kiiltävät, syvennyksissä tumma patina."""
    M = Mat(name)
    tc = M.n('TexCoord')
    n1 = M.n('TexNoise', Scale=0.35, Detail=6)
    n2 = M.n('TexNoise', Scale=2.4, Detail=4)
    for n in (n1, n2):
        M.l(tc.outputs['Object'], n.inputs['Vector'])
    A = M.n('AmbientOcclusion', Distance=ao)
    A.samples = 12
    mix = M.n('Math', operation='MULTIPLY_ADD')
    M.l(A.outputs['AO'], mix.inputs[0])
    mix.inputs[1].default_value = 1.35 * wear
    ad = M.n('Math', operation='MULTIPLY_ADD')
    M.l(n1.outputs['Fac'], ad.inputs[0])
    ad.inputs[1].default_value = blot
    ad.inputs[2].default_value = -0.5 - blot / 2
    M.l(ad.outputs[0], mix.inputs[2])
    r = M.ramp(mix.outputs[0], [(0.12, lo), (0.45, tuple(0.45 * a + 0.4 * b for a, b in zip(lo, hi))), (0.85, hi)])
    M.l(r.outputs['Color'], M.p.inputs['Base Color'])
    M.p.inputs['Metallic'].default_value = 1
    rr = M.ramp(n2.outputs['Fac'], [(0.3, (rough - 0.09,) * 3), (0.75, (rough + 0.16,) * 3)])
    M.l(rr.outputs['Color'], M.p.inputs['Roughness'])
    b = M.bump(n2.outputs['Fac'], dent, 0.12)
    M.l(b.outputs['Normal'], M.p.inputs['Normal'])
    return M.m


def wool(name='villa', a=(0.0066, 0.0054, 0.0050), b=(0.0200, 0.0165, 0.0148)):
    """Musta toimikasvilla: vinot langat, lankojen epätasaisuus ja nukka (sheen)."""
    M = Mat(name)
    g = M.n('NewGeometry')
    w = M.n('TexWave', Scale=0.42, Distortion=0.7, Detail=1)
    w.bands_direction = 'DIAGONAL'
    w.inputs['Detail Scale'].default_value = 1.5
    M.l(g.outputs['Position'], w.inputs['Vector'])
    f = M.n('TexNoise', Scale=1.5, Detail=5)
    big = M.n('TexNoise', Scale=0.03, Detail=5)
    mp = M.n('Mapping')
    M.l(g.outputs['Position'], mp.inputs['Vector'])
    M.l(mp.outputs['Vector'], f.inputs['Vector'])
    M.l(mp.outputs['Vector'], big.inputs['Vector'])
    m = M.n('Math', operation='MULTIPLY_ADD')
    M.l(w.outputs['Fac'], m.inputs[0])
    m.inputs[1].default_value = 0.28
    k = M.n('Math', operation='MULTIPLY_ADD')
    M.l(big.outputs['Fac'], k.inputs[0])
    k.inputs[1].default_value = 1.1
    M.l(f.outputs['Fac'], k.inputs[2])
    M.l(k.outputs[0], m.inputs[2])
    r = M.ramp(m.outputs[0], [(0.75, a), (1.0, tuple((x + y) / 2 for x, y in zip(a, b)))])
    r.color_ramp.elements[1].position = 1.0
    sc = M.n('Math', operation='MULTIPLY')
    M.l(m.outputs[0], sc.inputs[0])
    sc.inputs[1].default_value = 0.72
    M.l(sc.outputs[0], r.inputs['Fac'])
    r.color_ramp.elements[0].position = 0.5
    r.color_ramp.elements[1].color = (*b, 1)
    M.l(r.outputs['Color'], M.p.inputs['Base Color'])
    M.p.inputs['Roughness'].default_value = 0.92
    M.p.inputs['Specular IOR Level'].default_value = 0.18
    M.p.inputs['Sheen Weight'].default_value = 0.10
    M.p.inputs['Sheen Tint'].default_value = (0.8, 0.6, 0.46, 1)
    b1 = M.bump(w.outputs['Fac'], 0.55, 0.22)
    b2 = M.bump(f.outputs['Fac'], 0.35, 0.3, b1)
    M.l(b2.outputs['Normal'], M.p.inputs['Normal'])
    return M.m


# ---------- muodot ----------
def mesh(name, v, f, mat, smooth=True, uv=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(q) for q in v], [], [tuple(q) for q in f])
    if uv is not None:
        l = me.uv_layers.new()
        idx = np.empty(len(me.loops), int)
        me.loops.foreach_get('vertex_index', idx)
        l.data.foreach_set('uv', np.asarray(uv)[idx].ravel())
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def grid(xs, ys, zf, mat, name='pinta'):
    X, Y = np.meshgrid(xs, ys)
    P = zf(X, Y)
    nx, ny = len(xs), len(ys)
    i = np.arange((ny - 1) * (nx - 1)).reshape(ny - 1, nx - 1)
    a = (np.arange(ny - 1)[:, None] * nx + np.arange(nx - 1)[None]).ravel()
    F = np.stack([a, a + 1, a + nx + 1, a + nx], 1)
    U = np.stack([(X - xs[0]) / (xs[-1] - xs[0]), (Y - ys[0]) / (ys[-1] - ys[0])], -1).reshape(-1, 2)
    return mesh(name, P.reshape(-1, 3), F.tolist(), mat, uv=U)


def tube(pts, r, mat, n=10, closed=False, name='putki', prof=None):
    """Putki pistejonoa pitkin; r luku tai lista. prof(a) kertoo säteen kulman funktiona (esim. litteä lanka)."""
    P = np.asarray(pts, float)
    m = len(P)
    R = np.broadcast_to(np.asarray(r, float), (m,))
    T = np.roll(P, -1, 0) - np.roll(P, 1, 0) if closed else np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
    ref = np.array([0, 0, 1.0])
    N = np.cross(T, ref)
    bad = np.linalg.norm(N, axis=1) < 1e-3
    N[bad] = np.cross(T[bad], [1.0, 0, 0])
    N /= np.linalg.norm(N, axis=1, keepdims=True)
    B = np.cross(N, T)
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    k = np.array([prof(q) for q in a]) if prof else np.ones(n)
    V = P[:, None] + R[:, None, None] * k[None, :, None] * (np.cos(a)[None, :, None] * N[:, None] + np.sin(a)[None, :, None] * B[:, None])
    F = []
    for i in range(m if closed else m - 1):
        j = (i + 1) % m
        for q in range(n):
            w = (q + 1) % n
            F.append((i * n + q, i * n + w, j * n + w, j * n + q))
    if not closed:
        F += [tuple(range(n))[::-1], tuple((m - 1) * n + q for q in range(n))]
    return mesh(name, V.reshape(-1, 3), F, mat)


def coil(p0, p1, R, wire, mat, zf=None, pitch=None):
    """Pronssikierukka: oikea kierteinen lanka pisteestä toiseen (alustan z seuraa zf:ää)."""
    p0, p1 = np.array(p0, float), np.array(p1, float)
    L = np.linalg.norm(p1 - p0)
    d = (p1 - p0) / L
    s = np.array([-d[1], d[0]])
    pitch = pitch or wire * 2.12
    turns = L / pitch
    t = np.linspace(0, 1, int(turns * 14) + 1)
    a = t * turns * 2 * np.pi
    c = p0[None] + d[None] * (t * L)[:, None]
    x = c[:, 0] + s[0] * np.cos(a) * R
    y = c[:, 1] + s[1] * np.cos(a) * R
    z = np.sin(a) * R + R + (zf(c[:, 0], c[:, 1]) if zf else 0)
    return tube(np.stack([x, y, z], 1), wire, mat, 6, name='kierukka')


def twist(p0, p1, R, mat, strands=3, pitch=6.0, z=0.0, k=0.62, nseg=None):
    """Kierretty tanko: säikeet kiertyvät toistensa ympäri (kuin kaularenkaassa)."""
    p0, p1 = np.array(p0, float), np.array(p1, float)
    L = np.linalg.norm(p1 - p0)
    d = (p1 - p0) / L
    s = np.array([-d[1], d[0]])
    t = np.linspace(0, 1, nseg or int(L / pitch * 18) + 2)
    for q in range(strands):
        a = t * L / pitch * 2 * np.pi + q * 2 * np.pi / strands
        c = p0[None] + d[None] * (t * L)[:, None]
        o = np.cos(a) * R * 0.5
        tube(np.stack([c[:, 0] + s[0] * o, c[:, 1] + s[1] * o, z + np.sin(a) * R * 0.5], 1), R * k, mat, 9, name='saie')


def ball(x, y, z, r, mat, sq=1.0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=r, location=(x, y, z))
    o = bpy.context.object
    o.scale.z = sq
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    return o


def ring(x, y, z, R, r, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=36, minor_segments=10, location=(x, y, z), rotation=rot)
    o = bpy.context.object
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    return o


def spiral_end(x, y, z, r, side, mat, R0=3.7, turns=1.6):
    """Rullattu pää: tanko ohenee ja kiertyy kerälle (rullapäinen hevosenkenkäsolki)."""
    t = np.linspace(0, 1, 90)
    a = t * turns * 2 * np.pi
    rad = R0 * (1 - 0.78 * t)
    cx, cy = x, y + R0
    px = cx + side * np.sin(a) * rad
    py = cy - np.cos(a) * rad
    pz = z + 0.5 * t
    tube(np.stack([px, py, pz], 1), r * (1 - 0.55 * t), mat, 12, name='rulla')
    ball(px[-1], py[-1], z + 0.7, r * 0.8, mat)


def goosefoot(x, y, z, k, mat, rot=0.0):
    """Hanhenjalkariipus: kolmio, jonka varpaissa on harjat, ja ripustussilmä."""
    c, s = math.cos(rot), math.sin(rot)

    def T(px, py):
        return x + (px * c - py * s) * k, y + (px * s + py * c) * k
    ring(*T(0, -0.9), z, 0.9 * k, 0.3 * k, mat)
    out = [(-0.75, -1.7), (0.75, -1.7), (3.1, -7.2), (2.2, -8.1), (1.15, -7.3), (0, -8.6), (-1.15, -7.3), (-2.2, -8.1), (-3.1, -7.2)]
    v, f = [], []
    n = len(out)
    for zz, ins in ((-0.25, 1.0), (0.18, 1.0), (0.42, 0.82)):
        for px, py in out:
            v.append((*T(px * ins, (py + 5) * ins - 5), z + zz * k))
    v.append((*T(0, -5), z + 0.46 * k))
    for b in (0, n):
        for i in range(n):
            j = (i + 1) % n
            f.append((b + i, b + j, b + n + j, b + n + i))
    for i in range(n):
        f.append((2 * n + i, 2 * n + (i + 1) % n, 3 * n))
    mesh('jalka', v, f, mat, smooth=False)
    for px in (-2.35, 0, 2.35):
        a, b = T(px * 0.12, -2.2), T(px, -7.1 if px else -7.7)
        tube([(a[0], a[1], z + 0.45 * k), (b[0], b[1], z + 0.45 * k)], 0.36 * k, mat, 8)


def chain(x, y, z, n, k, mat):
    for i in range(n):
        ring(x, y - i * 1.55 * k, z, 0.95 * k, 0.28 * k, mat, rot=(0, 0 if i % 2 == 0 else 1.15, 0))
    return y - (n - 1) * 1.55 * k


# ---------- lautanauha ----------
KUVIO = ['L..LLL..L...', '..LLKLL...L.', '.LLKKKLL.LLL', 'LLKKLKKLL.L.', 'LKKLLLKKL...', 'LLKKLKKLL.L.', '.LLKKKLL.LLL', '..LLKLL...L.', 'L..LLL..L...']   # vinoneliö ja koukut (L luu, K musta)


def band_images(length, rows=15, ppu=10, seed=1):
    """Lautanauhan väri- ja korkeuskuva: jokainen kudontalauta tekee yhden vinoista pistoista kiertyvän nyörin."""
    st = 1.0            # piston pituus (yksikköä)
    rh = 0.56           # nyörin paksuus
    W, H = int(length * ppu), int(rows * rh * ppu)
    X, Y = np.meshgrid((np.arange(W) + 0.5) / ppu, (np.arange(H) + 0.5) / ppu)
    r = np.clip((Y / rh).astype(int), 0, rows - 1)
    v = Y / rh - r - 0.5
    sgn = np.where(r % 2 == 0, 1, -1)
    u = X / st + sgn * v * 0.75
    c = np.floor(u).astype(int)
    q = u - c - 0.5
    hgt = np.sqrt(np.clip(1 - (v * 2) ** 2, 0, 1)) * (0.55 + 0.45 * np.sqrt(np.clip(1 - (q * 2) ** 2, 0, 1)))
    per = 12
    kind = np.zeros_like(r)                          # 0 punainen, 1 luu, 2 musta
    rr = r - 3
    cc = c % per
    pat = np.array([['.LK'.index(ch) for ch in row] for row in KUVIO])
    ins = (rr >= 0) & (rr < 9)
    kind[ins] = pat[rr[ins], cc[ins]]
    kind[(r == 0) | (r == rows - 1)] = 2
    kind[((r == 1) | (r == rows - 2)) & (c % 4 < 2)] = 1
    pal = np.array([[0.105, 0.014, 0.010], [0.46, 0.36, 0.22], [0.012, 0.009, 0.009]])
    tone = 0.72 + 0.5 * _h(c * 1.0, r * 1.0, seed) * 0.8 + 0.25 * (fbm(X * 0.12, Y * 0.3, seed) - 0.5)
    col = pal[kind] * tone[..., None] * (0.35 + 0.65 * hgt[..., None])
    fib = fbm(X * 6, Y * 14 + X * 3 * sgn, seed + 5, 2)
    return col, hgt * 0.85 + fib * 0.15, rows * rh


def np_image(name, arr, color=True):
    h, w = arr.shape[:2]
    im = bpy.data.images.new(name, w, h, alpha=False, float_buffer=True)
    im.colorspace_settings.name = 'Linear Rec.709' if color else 'Non-Color'
    a = np.ones((h, w, 4), np.float32)
    a[..., :3] = arr if arr.ndim == 3 else arr[..., None]
    im.pixels.foreach_set(a[::-1].ravel())
    im.pack()
    return im


def band_mat(length, seed=1, rows=15):
    col, hgt, H = band_images(length, rows, seed=seed)
    M = Mat('nauha')
    ic = M.n('TexImage')
    ic.image = np_image('nv', col)
    ih = M.n('TexImage')
    ih.image = np_image('nh', hgt, False)
    M.l(ic.outputs['Color'], M.p.inputs['Base Color'])
    b = M.bump(ih.outputs['Color'], 1.0, 0.34)
    M.l(b.outputs['Normal'], M.p.inputs['Normal'])
    M.p.inputs['Roughness'].default_value = 0.85
    M.p.inputs['Specular IOR Level'].default_value = 0.2
    M.p.inputs['Sheen Weight'].default_value = 0.12
    return M.m, H


# ---------- paneeli: villavaate pronssitangossa ----------
def panel(name, W, H, bands=(), seed=1, pend=True, rings=None):
    # marginaalit kuvassa: vasen ja oikea 12, ylhäällä 14, alhaalla 16 (ks. uiskin.js)
    """W x H on vaatteen koko. Vaatteen vasen yläkulma on (0, 0); y alaspäin negatiivinen. bands: nauhojen y (ylhäältä)."""
    scene()
    lights(W / 2, -H / 2, max(W, H), 3.1)
    light('AREA', (W * 0.18, 26, 85), 26000, 60, (1.0, 0.86, 0.66))      # läheinen valo: yläosa vaaleampi kuin helma
    br = bronze()
    wo = wool()
    nr = rings or max(4, round(W / 19))
    gap = (W - 8) / (nr - 1)
    rx = np.array([4 + i * gap for i in range(nr)])

    def zf(x, y):
        d = -y                                                   # etäisyys yläreunasta
        a = 0.85 * np.exp(-d / 26) + 0.42 + 0.4 * np.clip((d - H + 40) / 40, 0, 1)
        ph = 2 * np.pi * (x - 4) / gap
        w = np.cos(ph + 1.4 * (fbm(x * 0.02, y * 0.012, seed, 2) - 0.5) * np.clip(d / 40, 0, 1.6))
        lo = (fbm(x * 0.028 + 3, y * 0.012 + seed, seed + 2, 3) - 0.5) * 5.0 * np.clip(d / 30, 0.15, 1)
        return a * w + lo

    def cloth(X, Y):
        d = -Y
        sag = (1 - np.cos(2 * np.pi * (X - 4) / gap)) * 0.5
        y2 = Y - 0.7 * sag * np.exp(-d / 5) - 1.2 * (fbm(X * 0.05, X * 0 + 3, seed, 2) - 0.5) * (d / H)
        x2 = X + (fbm(Y * 0.03 + 7, X * 0 + 1, seed, 3) - 0.5) * 1.6 * np.where(X < W / 2, 1, -1) * np.abs(X / W - 0.5) * 2
        e = np.minimum(np.minimum(X, W - X), np.minimum(d + 0.4, H - d))
        z = zf(X, Y) - 0.9 * np.exp(-e * 1.6)
        return np.stack([x2, y2, z], -1)
    grid(np.linspace(0, W, int(W * 2.2)), np.linspace(-H, 0, int(H * 2.2)), cloth, wo, 'vaate')
    # päärme: tikattu kaksinkertainen reuna
    for ex in (2.0, W - 2.0):
        yy = np.arange(-H + 4, -3, 1.9)
        for q in yy:
            z = float(zf(np.array(ex), np.array(q))) + 0.12
            tube([(ex, q, z), (ex, q + 1.05, z)], 0.17, STITCH(), 6)
    # tanko, renkaat ja rullatut päät
    ty = 3.4
    twist((3, ty), (W - 3, ty), 1.55, br, 3, 5.2, 1.6)
    for sd, ex in ((-1, 0), (1, W)):
        tube([(ex - sd * 4.2, ty, 1.6), (ex - sd * 2, ty, 1.6), (ex + sd * 0.4, ty, 1.6)], [1.75, 2.0, 1.55], br, 16)
        ring(ex - sd * 3.4, ty, 1.6, 1.65, 0.55, br, rot=(0, math.pi / 2, 0))
        spiral_end(ex + sd * 0.4, ty, 1.6, 1.5, sd, br)
    # nyöritys: villalanka kiertää tangon ja kulkee vaatteen pronssisilmukoiden läpi
    cord = Mat('nyori')
    cord.p.inputs['Base Color'].default_value = (0.13, 0.024, 0.014, 1)
    cord.p.inputs['Roughness'].default_value = 0.88
    cn = cord.n('TexNoise', Scale=3.0, Detail=3)
    cord.l(cord.bump(cn.outputs['Fac'], 0.5, 0.2).outputs['Normal'], cord.p.inputs['Normal'])
    n = max(6, round((W - 14) / 7.4))
    st = (W - 14) / n
    for q in range(n + 1):
        x = 7 + q * st
        ring(x, -1.9, float(zf(np.array(x), np.array(-1.9))) + 0.15, 0.95, 0.3, br)
        a = np.linspace(-0.15, 1.05, 22) * math.pi
        tube(np.stack([x + (a / math.pi) * st * 0.34 - 0.2, ty - 0.6 - np.cos(a - 0.3) * 0 + (-1.9 - ty + 0.6) * np.clip(1 - a / 1.6, 0, 1) + 2.5 * np.clip((a - 1.2) / 1.6, 0, 1), 1.0 + 3.0 * np.sin(np.clip(a, 0, math.pi)) ** 0.7 * np.clip(0.35 + a / 1.8, 0, 1)], 1), 0.5, cord.m, 8)
    # nauhat
    for by in bands:
        bm, bh = band_mat(W, seed)
        grid(np.linspace(0.2, W - 0.2, int(W * 1.5)), np.linspace(-by - bh, -by, 14),
             lambda X, Y: np.stack([X, Y, zf(X, Y) + 0.55 - 0.45 * (np.abs((Y + by + bh / 2) / (bh / 2)) > 0.9)], -1), bm, 'nauha')
    # helma: kaksi riviä kierukkaa ja niiden välissä nyöri
    for i, dy in enumerate((2.2,)):
        n = max(3, round(W / 21))
        L = (W - 3) / n
        for q in range(n):
            coil((1.5 + q * L + 0.35, -H + dy), (1.5 + (q + 1) * L - 0.35, -H + dy), 1.3, 0.62, br, zf, 1.5)
            if q:
                ball(1.5 + q * L, -H + dy, float(zf(np.array(1.5 + q * L), np.array(-H + dy))) + 1.4, 1.5, br)
    if pend:
        for x, dr in ((5, 0.05), (12, -0.04), (W - 12, 0.03), (W - 5, -0.05)):
            y = chain(x, -H + 0.6, 0.8, 3 if x in (5, W - 5) else 2, 0.95, br)
            goosefoot(x, y - 0.4, 0.8, 0.98, br, dr)
    # varjo taustalle
    bpy.ops.mesh.primitive_plane_add(size=1, location=(W / 2, -H / 2, -4))
    p = bpy.context.object
    p.scale = (W * 3, H * 3, 1)
    p.is_shadow_catcher = True
    shoot(name, -12, -H - 16, W + 12, 14)


_st = {}


def STITCH():
    if 'm' not in _st or _st['m'].name not in bpy.data.materials:
        M = Mat('lanka')
        M.p.inputs['Base Color'].default_value = (0.16, 0.045, 0.025, 1)
        M.p.inputs['Roughness'].default_value = 0.9
        _st['m'] = M.m
    return _st['m']


# ---------- litteät esineet korkeuskentästä ----------
def rbox(x, y, w, h, r):
    """Pyöristetyn suorakaiteen etäisyys reunasta (sisällä positiivinen); keskipiste (0, 0)."""
    qx, qy = np.abs(x) - (w / 2 - r), np.abs(y) - (h / 2 - r)
    return -(np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r)


def hammer(x, y, cell, seed):
    """Vasaran jäljet: matalat kuopat (Voronoi)."""
    i, j = np.floor(x / cell), np.floor(y / cell)
    d = np.full(x.shape, 9.0)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            px = (i + a + 0.15 + 0.7 * _h(i + a, j + b, seed)) * cell
            py = (j + b + 0.15 + 0.7 * _h(i + a, j + b, seed + 4)) * cell
            d = np.minimum(d, np.hypot(x - px, y - py) / cell)
    return np.clip(d, 0, 1) ** 2


def bump01(d, w):
    """Pyöreä harja, jonka leveys on w ja keskikohta d = 0."""
    return np.sqrt(np.clip(1 - (d / (w / 2)) ** 2, 0, 1))


def slab(cx, cy, w, h, rad, zf, mat, res=6, name='levy'):
    """Levy: neliöverkko taivutetaan pyöristetyn suorakaiteen muotoon, joten reuna on sileä ja läpinäkyvyys tarkka."""
    nx, ny = int(w * res), int(h * res)
    u, v = np.linspace(-1, 1, nx), np.linspace(-1, 1, ny)
    X, Y = np.meshgrid(u * w / 2, v * h / 2)
    qx, qy = np.abs(X) - (w / 2 - rad), np.abs(Y) - (h / 2 - rad)
    k = (qx > 0) & (qy > 0)
    m = np.maximum(qx, qy) / (np.hypot(qx, qy) + 1e-9)
    X = np.where(k, np.sign(X) * (w / 2 - rad + qx * m), X)
    Y = np.where(k, np.sign(Y) * (h / 2 - rad + qy * m), Y)
    Z = zf(X, Y)
    e = rbox(X, Y, w, h, rad)
    Z = np.where(e < 0.02, -1.0, Z)
    P = np.stack([X + cx, Y + cy, Z], -1).reshape(-1, 3)
    a = (np.arange(ny - 1)[:, None] * nx + np.arange(nx - 1)[None]).ravel()
    return mesh(name, P, np.stack([a, a + 1, a + nx + 1, a + nx], 1).tolist(), mat)


def catcher(x, y, z=-1.0, r=400):
    bpy.ops.mesh.primitive_plane_add(size=r, location=(x, y, z))
    bpy.context.object.is_shadow_catcher = True


SLOT = 18.0


def slots():
    """Lokerot: takorautainen matala vati, jonka reuna on kulunut pronssille. 6 tavallista ja yksi valittu."""
    scene()
    lights(70, 0, 80)
    dark = bronze('tumma', (0.006, 0.005, 0.0045), (0.05, 0.035, 0.024), 0.5, 2.2, 0.9, 0.08, 0.35)
    rim = bronze('reuna', (0.02, 0.012, 0.007), (0.30, 0.175, 0.075), 0.40, 0.7, 0.92, 0.5)
    hot = bronze('kirkas', (0.10, 0.05, 0.02), (0.95, 0.58, 0.22), 0.26, 0.7, 1.15, 0.3)
    warm = bronze('lammin', (0.02, 0.012, 0.006), (0.17, 0.10, 0.045), 0.46, 2.2, 1.0, 0.08, 0.35)
    w = SLOT - 0.7
    for i in range(7):
        sel = i == 6
        cx = i * SLOT

        def zf(X, Y, i=i):
            e = rbox(X, Y, w, w, 1.7)
            dish = -1.5 * np.clip((e - 1.3) / 2.2, 0, 1) ** 0.7
            return dish - 0.32 * hammer(X + i * 40, Y, 4.2, 3 + i) * (e > 1.6) + 0.12 * (fbm(X * 0.3 + i * 9, Y * 0.3, 2) - 0.5)
        slab(cx, 0, w, w, 1.7, zf, warm if sel else dark)
        q = np.linspace(0, 2 * np.pi, 240, endpoint=False)
        hw = w / 2 - 0.75
        c, s_ = np.cos(q), np.sin(q)
        t = 1 / (np.abs(c) ** 9 + np.abs(s_) ** 9) ** (1 / 9)
        wob = 1 + 0.006 * (fbm(q * 5 + i * 3, q * 0, i) - 0.5)
        tube(np.stack([cx + c * t * hw * wob, s_ * t * hw * wob, np.full_like(q, 0.12)], 1), 0.78 if sel else 0.62, hot if sel else rim, 10, True)
    shoot('lokero', -SLOT / 2, -SLOT / 2, SLOT * 6.5, SLOT / 2)


def buttons():
    """Painikkeet: valettu pronssilevy, kierretty reunalanka ja niitit. Tavallinen, osoitettu ja pois käytöstä."""
    W, H, G = 116, 17, 20
    scene()
    lights(W / 2, -G, 90)
    sets = [bronze('n1', (0.035, 0.016, 0.007), (0.50, 0.265, 0.095), 0.33, 1.4, 0.98, 0.04, 0.35),
            bronze('n2', (0.06, 0.028, 0.011), (0.76, 0.42, 0.155), 0.30, 1.4, 1.06, 0.04, 0.35),
            bronze('n3', (0.010, 0.008, 0.006), (0.075, 0.052, 0.034), 0.52, 1.2, 0.9, 0.08, 0.35)]
    for i, m in enumerate(sets):
        y = -i * G

        def zf(X, Y):
            e = rbox(X, Y, W, H, 2.2)
            z = 1.1 * np.clip(e / 0.9, 0, 1) ** 0.5 - 0.75 * np.clip((e - 2.5) / 0.7, 0, 1)
            z = z + 0.75 * np.clip((e - 3.6) / 1.3, 0, 1) ** 0.6
            return z - 0.34 * hammer(X * 0.7 + 3 * fbm(X * 0.1, Y * 0.1, 3), Y + 4 * fbm(X * 0.13, Y * 0.1, 6), 6.5, 8) * (e > 4.2) + 0.1 * (fbm(X * 0.2, Y * 0.2, 5) - 0.5)
        slab(W / 2, y, W, H, 2.2, zf, m)
        ew = 3.05
        # kierretty lanka uurteessa
        path = [(ew + 1, H / 2 - ew), (W - ew - 1, H / 2 - ew)]
        for sy in (1, -1):
            twist((ew + 0.4, y + sy * (H / 2 - ew)), (W - ew - 0.4, y + sy * (H / 2 - ew)), 0.62, m, 2, 1.7, 0.75)
        for sx in (ew, W - ew):
            twist((sx, y - H / 2 + ew + 0.4), (sx, y + H / 2 - ew - 0.4), 0.62, m, 2, 1.7, 0.75)
            for sy in (1, -1):
                ball(sx, y + sy * (H / 2 - ew), 0.75, 1.25, m, 0.8)
    catcher(W / 2, -G, -0.9)
    shoot('nappi', -2, -G * 2 - H / 2 - 3, W + 4, H / 2 + 2, parts={f'nappi{i}': (-1, -i * G + H / 2 + 1, W + 3, -i * G - H / 2 - 2) for i in range(3)})


def bits():
    """Pikkuesineet samaan kuvaan: välilehden solki, sulkuristi, täysi ja tyhjä niitti, pikkupainike (2 tilaa)."""
    scene()
    lights(60, 0, 80)
    br = bronze()
    hot = bronze('kirkas', (0.10, 0.05, 0.02), (0.92, 0.57, 0.23), 0.28, 0.8, 1.1, 0.3)
    dk = bronze('tumma', (0.007, 0.006, 0.005), (0.055, 0.038, 0.026), 0.5, 1.4, 0.9, 0.08, 0.35)
    mid = bronze('keski', (0.03, 0.017, 0.009), (0.34, 0.195, 0.08), 0.42, 1.2, 1.0, 0.08, 0.35)
    # 0..40: välilehden solki
    twist((6, 0), (34, 0), 0.95, hot, 3, 3.4, 1.0)
    for sd, ex in ((-1, 6), (1, 34)):
        spiral_end(ex, 0, 1.0, 0.95, sd, hot, 2.0, 1.35)
        ring(ex - sd * 1.2, 0, 1.0, 1.0, 0.36, hot, rot=(0, math.pi / 2, 0))
    # 44..60: risti
    for sg in (1, -1):
        t = np.linspace(-1, 1, 40)
        tube(np.stack([52 + t * 5.2, sg * t * 5.2, 1 + (0.7 if sg > 0 else 0) * np.exp(-(t * 4) ** 2)], 1), 0.75 + 0.55 * np.abs(t) ** 3, hot, 6)
    # 64..70 niitti, 72..78 tyhjä kolo
    ball(66, 0, 0, 1.45, hot, 0.7)
    slab(74, 0, 3.0, 3.0, 1.49, lambda X, Y: 0.35 * np.clip(rbox(X, Y, 3.0, 3.0, 1.49) / 0.4, 0, 1) - 1.5 * np.clip((rbox(X, Y, 3.0, 3.0, 1.49) - 0.5) / 0.7, 0, 1) ** 0.6, dk, 10)
    # 84..124 pikkupainike, 128..168 sama valittuna
    for x, m in ((104, dk), (148, mid)):
        def zf(X, Y):
            e = rbox(X, Y, 40, 11, 1.6)
            return 0.8 * np.clip(e / 0.7, 0, 1) ** 0.5 - 0.5 * np.clip((e - 1.1) / 0.5, 0, 1) + 0.25 * np.clip((e - 1.8) / 0.6, 0, 1) - 0.2 * hammer(X, Y, 3, 5) * (e > 2.2)
        slab(x, 0, 40, 11, 1.6, zf, m)
    catcher(80, 0, -0.9)
    shoot('pikku', 0, -9, 172, 9, parts={'solki': (1, 5, 39, -4), 'risti': (44, 8, 61, -9), 'niitti': (64, 2, 68, -2), 'reika': (72, 2, 76, -2), 'pikku0': (83, 6.5, 126, -7.5), 'pikku1': (127, 6.5, 170, -7.5)})


def frame():
    """Hahmon kehys: ohut kierretty pronssilanka kuin kaularengas, kulmissa pienet rullat sisäänpäin."""
    W, H = 176, 200
    scene()
    lights(W / 2, -H / 2, 200)
    br = bronze('kehys', (0.03, 0.017, 0.009), (0.46, 0.27, 0.11), 0.36, 0.8, 1.0, 0.3)
    for a, b in (((7, 0), (W - 7, 0)), ((7, -H), (W - 7, -H)), ((0, -7), (0, 7 - H)), ((W, -7), (W, 7 - H))):
        twist(a, b, 0.8, br, 2, 3.2, 0.8)
    t = np.linspace(0, 1, 60)
    for cx, sx in ((0, 1), (W, -1)):
        for cy, sy in ((0, -1), (-H, 1)):
            for fl in (0, 1):                                          # kaksi rullaa kulmaan, peilattuina lävistäjän yli
                a = t * 1.35 * 2 * np.pi
                R = 2.9 * (1 - 0.75 * t)
                u, v = 7 - np.sin(a) * R, 2.9 - np.cos(a) * R
                if fl:
                    u, v = v, u
                tube(np.stack([cx + sx * u, cy + sy * v, 0.8 + 0.3 * t], 1), 0.72 * (1 - 0.5 * t), br, 10)
            ball(cx + sx * 1.4, cy + sy * 1.4, 0.8, 1.15, br, 0.8)
    shoot('kehys', -3, -H - 3, W + 3, 3)


def bark():
    """Mittapiirroksen pohja: tuohilevy, sisäpinta päällä kuten tuohikirjeissä. Reunat käpristyvät, naulat kulmissa."""
    W, H = 130, 62
    scene()
    lights(W / 2, -H / 2, 130, 3.0)
    ppu = 8
    X, Y = np.meshgrid(np.arange(W * ppu) / ppu, np.arange(H * ppu) / ppu)
    n = fbm(X * 0.02, Y * 0.35, 3, 5)
    big = fbm(X * 0.025 + 5, Y * 0.04, 9, 4)
    col = np.array([0.56, 0.385, 0.215]) * (0.78 + 0.34 * n + 0.32 * (big - 0.5))[..., None]
    lent = np.zeros_like(X)                                             # korkkihuokoset: lyhyet vaakaviirut
    q = np.random.default_rng(4)
    for _ in range(170):
        cx, cy, l, w = q.uniform(0, W), q.uniform(0, H), q.uniform(1.0, 5.5), q.uniform(0.16, 0.4)
        lent = np.maximum(lent, np.exp(-((X - cx) / l) ** 4 - ((Y - cy) / w) ** 2) * q.uniform(0.25, 0.85))
    e = np.minimum(np.minimum(X, W - X), np.minimum(Y, H - Y))
    col = col * (1 - 0.42 * lent[..., None] * np.array([0.7, 0.9, 1.0]))
    col = col * (1 - 0.5 * np.exp(-e / 2.2) * (0.6 + 0.8 * fbm(X * 0.2, Y * 0.2, 2)))[..., None]
    M = Mat('tuohi')
    ic = M.n('TexImage')
    ic.image = np_image('tc', col)
    ih = M.n('TexImage')
    ih.image = np_image('th', 0.5 + 0.5 * n - 0.4 * lent, False)
    M.l(ic.outputs['Color'], M.p.inputs['Base Color'])
    M.l(M.bump(ih.outputs['Color'], 0.6, 0.35).outputs['Normal'], M.p.inputs['Normal'])
    M.p.inputs['Roughness'].default_value = 0.6
    M.p.inputs['Specular IOR Level'].default_value = 0.25

    def zf(A, B):
        d = -B
        jag = lambda t, s: (fbm(t * 0.09, t * 0 + s, s, 4) - 0.5) * 3.2
        x = A + jag(d, 3) * np.clip(1 - A / 12, 0, 1) + jag(d, 8) * np.clip(1 - (W - A) / 12, 0, 1)
        y = B + 0.5 * jag(A, 5) * np.clip(1 - d / 10, 0, 1) + 0.5 * jag(A, 11) * np.clip(1 - (H - d) / 10, 0, 1)
        z = 2.6 * np.exp(-np.minimum(A, W - A) / 4.5) * (0.3 + 1.1 * fbm(d * 0.05, A * 0.01, 4)) + 0.9 * np.exp(-np.minimum(d, H - d) / 3) + 0.9 * fbm(A * 0.03, d * 0.05, 6) + 0.6
        for nx in (5, W - 5):
            for ny in (5, H - 5):
                z = z * (1 - 0.8 * np.exp(-((A - nx) ** 2 + (d - ny) ** 2) / 22))
        return np.stack([x, y, z], -1)
    # kuvan rivi 0 on ylhäällä; grid kulkee alhaalta ylös, joten v osuu oikein
    grid(np.linspace(0, W, W * 3), np.linspace(-H, 0, H * 3), zf, M.m, 'tuohi')
    br = bronze()
    for nx in (5, W - 5):
        for ny in (5, H - 5):
            ball(nx, -ny, 0.7, 1.5, br, 0.6)
    catcher(W / 2, -H / 2, -0.2)
    shoot('tuohi', -3, -H - 4, W + 4, 3)


def paper_mat(W, H, seed, ppu=6, tone=1.0):
    X, Y = np.meshgrid((np.arange(int(W * ppu)) + 0.5) / ppu, (np.arange(int(H * ppu)) + 0.5) / ppu)
    big = fbm(X * 0.012 + 3, Y * 0.014, seed, 5)
    mid = fbm(X * 0.06, Y * 0.06, seed + 2, 4)
    fine = fbm(X * 0.8, Y * 0.8, seed + 4, 3)
    fib = fbm(X * 0.5 + 2 * mid, Y * 3.2, seed + 6, 2)
    col = np.array([0.80, 0.655, 0.43]) * tone * (0.80 + 0.30 * big + 0.14 * mid + 0.10 * fine + 0.05 * fib)[..., None]
    warm = np.clip((big - 0.55) * 3.2, 0, 1)[..., None]                  # kellastuneet alueet
    col = col * (1 - warm * np.array([0.06, 0.13, 0.25]))
    # kosteuden rajat: ohut tummempi viiva kohinan tasa-arvokäyrällä, vain muutamassa kohdassa
    t = fbm(X * 0.018 + 9, Y * 0.02 + 4, seed + 8, 4)
    line = np.exp(-((t - 0.63) / 0.0045) ** 2) * np.clip((fbm(X * 0.02, Y * 0.02, seed + 11, 2) - 0.45) * 5, 0, 1)
    col = col * (1 - 0.13 * line - 0.05 * (t > 0.63))[..., None]
    e = np.minimum(Y, H - Y)
    edge = np.exp(-e / 5.5) * (0.35 + 1.0 * fbm(X * 0.07, Y * 0.07, seed + 5, 3)) + 0.55 * np.exp(-e / 0.9)
    col = col * (1 - np.clip(edge, 0, 0.92)[..., None] * np.array([0.42, 0.55, 0.68]))
    M = Mat('paperi')
    ic = M.n('TexImage')
    ic.image = np_image('pc%d' % seed, col)
    ih = M.n('TexImage')
    ih.image = np_image('ph%d' % seed, 0.4 * fine + 0.35 * fib + 0.25 * mid, False)
    M.l(ic.outputs['Color'], M.p.inputs['Base Color'])
    M.l(M.bump(ih.outputs['Color'], 0.55, 0.5).outputs['Normal'], M.p.inputs['Normal'])
    M.p.inputs['Roughness'].default_value = 0.8
    M.p.inputs['Specular IOR Level'].default_value = 0.2
    return M.m


def tornedge(x, s):
    a = (fbm(x * 0.03, x * 0 + s, s, 5) - 0.5) * 5
    nick = np.clip(fbm(x * 0.09, x * 0 + s + 3, s + 4, 3) - 0.62, 0, 1) * 26      # muutama syvempi repeämä
    return a + nick


def sheet():
    """Karttalehti: vanha pergamentti rullien välissä, reunat repeytyneet, pinta aaltoilee ja päissä kaartuu ylös rullille."""
    W, H = 440, 226
    scene()
    lights(W / 2, -H / 2, 400, 2.35)
    m = paper_mat(W, H, 5)

    def zf(A, B):
        d = -B
        y = B - np.clip(1 - d / 16, 0, 1) * (2 + tornedge(A, 3)) + np.clip(1 - (H - d) / 16, 0, 1) * (2 + tornedge(A, 14))
        z = 2.2 * fbm(A * 0.018, d * 0.004, 2, 3) + 0.9 * fbm(A * 0.05, d * 0.03, 7, 3)
        for cx, k in ((96, 0.5), (171, 0.8), (262, 0.6), (347, 0.75)):     # taitteet, joista lehti on joskus litistynyt
            q = A - cx - 3 * (fbm(d * 0.02, d * 0 + cx, 3, 2) - 0.5)
            z = z - k * np.exp(-np.abs(q) / 1.6)
        end = np.minimum(A, W - A)
        z = z + 9 * np.clip(1 - end / 20, 0, 1) ** 2.2
        e = np.minimum(d, H - d)
        z = z + 1.3 * np.exp(-e / 4) * (fbm(A * 0.04, d * 0 + 2, 9, 3) * 2 - 0.4)
        return np.stack([A, y, z], -1)
    grid(np.linspace(0, W, int(W * 2.6)), np.linspace(-H, 0, int(H * 2.6)), zf, m, 'lehti')
    shoot('kartta', 0, -H, W, 0, min(S, 4))


def lathe(cx, y0, prof, mat, n=36, name='sorvi'):
    """Sorvattu kappale y-akselin ympäri: prof = [(y, säde)]."""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    V, F = [], []
    for y, r_ in prof:
        for q in a:
            V.append((cx + math.cos(q) * r_, y0 + y, math.sin(q) * r_))
    m = len(prof)
    for i in range(m - 1):
        for q in range(n):
            w = (q + 1) % n
            F.append((i * n + q, i * n + w, (i + 1) * n + w, (i + 1) * n + q))
    F += [tuple(range(n))[::-1], tuple((m - 1) * n + q for q in range(n))]
    return mesh(name, V, F, mat)


def roll():
    """Rulla: tervattu puukeppi, jonka ympärille pergamentti on kiertynyt; kerrokset näkyvät päissä porrastuneina."""
    H = 226
    scene()
    lights(0, -H / 2, 200, 2.0)
    light('AREA', (-60, -H / 2, 70), 60000, 60, (1.0, 0.9, 0.75))
    W = Mat('puu')
    tc = W.n('TexCoord')
    mp = W.n('Mapping')
    mp.inputs['Scale'].default_value = (1.6, 0.10, 1.6)
    W.l(tc.outputs['Object'], mp.inputs['Vector'])
    no = W.n('TexNoise', Scale=1.0, Detail=6)
    W.l(mp.outputs['Vector'], no.inputs['Vector'])
    rr = W.ramp(no.outputs['Fac'], [(0.3, (0.030, 0.013, 0.006)), (0.7, (0.17, 0.075, 0.03))])
    W.l(rr.outputs['Color'], W.p.inputs['Base Color'])
    W.p.inputs['Roughness'].default_value = 0.42
    W.l(W.bump(no.outputs['Fac'], 0.3, 0.3).outputs['Normal'], W.p.inputs['Normal'])
    br = bronze()
    m = paper_mat(40, H, 21, 6, 0.86)
    q = np.random.default_rng(3)
    for i, rad in enumerate((8.2, 7.4, 6.6, 5.8, 5.0)):                    # kerrokset sisäänpäin, päät eri pituisia
        top, bot = 0.4 + i * 0.75 + q.uniform(-0.3, 0.3), 0.4 + i * 0.7 + q.uniform(-0.3, 0.3)
        a = np.linspace(-0.3, math.pi + 0.3, 60)
        ys = np.linspace(-H + bot, -top, 420 if i == 0 else 60)
        A, Y = np.meshgrid(a, ys)
        k = 1 + 0.03 * (fbm(A * 1.2, Y * 0.02, 3 + i, 3) - 0.5)
        tr = np.where(Y > -H / 2, -1, 1) * np.clip(1 - np.minimum(-Y, H + Y) / 12, 0, 1) * (fbm(A * 1.6 + i, Y * 0 + (Y > -H / 2), 5 + i, 4) - 0.3) * 1.6
        P = np.stack([-np.cos(A) * rad * k, Y + tr, np.sin(A) * rad * k], -1)
        nx, ny = len(a), len(ys)
        b = (np.arange(ny - 1)[:, None] * nx + np.arange(nx - 1)[None]).ravel()
        U = np.stack([(A + 0.3) / (math.pi + 0.6), (Y + H) / H], -1).reshape(-1, 2)
        mesh('kerros', P.reshape(-1, 3), np.stack([b, b + 1, b + nx + 1, b + nx], 1).tolist(), m, uv=U)
    # irtoreuna: lehden pää kaartuu rullan päällä
    ys = np.linspace(-H + 1.5, -1.5, 420)
    e = -1.6 + 2.4 * fbm(ys * 0.04, ys * 0, 8, 4)
    A, Y = np.meshgrid(np.linspace(0, 1, 16), ys)
    xx = -8.1 + (e[:, None] + 8.1) * A
    zz = np.sqrt(np.clip(8.5 ** 2 - xx ** 2, 0, None)) + 0.6 * A ** 5
    P = np.stack([xx, Y, zz], -1)
    b = (np.arange(len(ys) - 1)[:, None] * 16 + np.arange(15)[None]).ravel()
    mesh('irto', P.reshape(-1, 3), np.stack([b, b + 1, b + 17, b + 16], 1).tolist(), m, uv=np.stack([0.2 + A * 0.5, (Y + H) / H], -1).reshape(-1, 2))
    prof = [(0, 2.9), (1.2, 2.9), (1.8, 3.4), (3.0, 3.4), (3.4, 2.2), (4.6, 1.7), (5.8, 2.0), (6.6, 3.2), (7.8, 4.1), (9.2, 4.4), (10.6, 4.1), (11.8, 3.2), (12.4, 2.0), (13.0, 1.7), (13.6, 1.0), (13.9, 0.2)]
    for sg, y0 in ((1, -1), (-1, -H + 1)):
        lathe(0, y0, [(sg * y, r_) for y, r_ in prof[3:]], W.m)
        lathe(0, y0, [(sg * y, r_ + 0.35) for y, r_ in prof[:4]], br)
        lathe(0, y0, [(sg * y, r_) for y, r_ in ((4.3, 1.9), (4.6, 2.35), (5.2, 2.35), (5.5, 1.9))], br)
    shoot('rulla', -10, -H - 15, 10, 15, min(S, 4))


def symbol_mask(kind, n=256):
    """Punamullalla maalattu merkki kalliomaalausten tapaan."""
    from PIL import Image, ImageDraw, ImageFilter
    im = Image.new('L', (n, n), 0)
    g = ImageDraw.Draw(im)
    w = 17

    def L(*p, w=w):
        q = [(a * n, b * n) for a, b in p]
        g.line(q, fill=255, width=w, joint='curve')
        for a, b in q:
            g.ellipse((a - w / 2, b - w / 2, a + w / 2, b + w / 2), fill=255)
    if kind == 0:                                                         # Ukko: vasara ja salama
        L((0.5, 0.2), (0.5, 0.62)); L((0.3, 0.24), (0.7, 0.24), w=34); L((0.62, 0.6), (0.44, 0.74), (0.58, 0.76), (0.42, 0.92), w=12)
    elif kind == 1:                                                       # Tapio: hirvi
        L((0.28, 0.5), (0.66, 0.46), w=36); L((0.3, 0.52), (0.26, 0.82), w=13); L((0.38, 0.54), (0.38, 0.82), w=13); L((0.6, 0.52), (0.58, 0.82), w=13); L((0.67, 0.5), (0.7, 0.82), w=13)
        L((0.66, 0.44), (0.76, 0.32), (0.86, 0.37), w=20); L((0.76, 0.3), (0.7, 0.14), w=9); L((0.74, 0.24), (0.62, 0.18), w=9); L((0.78, 0.3), (0.84, 0.14), w=9); L((0.81, 0.23), (0.92, 0.18), w=9)
    elif kind == 2:                                                       # Ahti: vene ja soutajat aalloilla
        L((0.16, 0.5), (0.26, 0.62), (0.72, 0.62), (0.86, 0.46), w=20)
        for x in (0.3, 0.42, 0.54, 0.66):
            L((x, 0.58), (x, 0.4), w=12)
        L((0.12, 0.8), (0.24, 0.74), (0.36, 0.82), (0.5, 0.74), (0.62, 0.82), (0.76, 0.74), (0.88, 0.8), w=11)
    elif kind == 3:                                                       # Mielikki: oksa ja marjat
        L((0.5, 0.9), (0.5, 0.2), w=13)
        for y, s_ in ((0.36, 1), (0.48, -1), (0.6, 1), (0.72, -1)):
            L((0.5, y), (0.5 + 0.2 * s_, y - 0.1), w=11)
            g.ellipse([(0.5 + 0.24 * s_) * n - 17, (y - 0.13) * n - 17, (0.5 + 0.24 * s_) * n + 17, (y - 0.13) * n + 17], fill=255)
        g.ellipse([0.5 * n - 19, 0.15 * n - 19, 0.5 * n + 19, 0.15 * n + 19], fill=255)
    else:                                                                 # Väinämöinen: mies ja kantele
        g.ellipse([0.5 * n - 22, 0.2 * n - 22, 0.5 * n + 22, 0.2 * n + 22], fill=255)
        L((0.5, 0.28), (0.5, 0.6), w=20); L((0.5, 0.6), (0.36, 0.88), w=14); L((0.5, 0.6), (0.64, 0.88), w=14); L((0.5, 0.36), (0.32, 0.5), w=13); L((0.5, 0.36), (0.68, 0.46), w=13)
        L((0.24, 0.56), (0.74, 0.44), w=9); L((0.26, 0.64), (0.76, 0.52), w=9)
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(3)), float) / 255
    X, Y = np.meshgrid(np.arange(n), np.arange(n))
    wear = fbm(X * 0.09, Y * 0.09, kind + 3, 4)
    return np.clip((a - 0.35) * 4, 0, 1) * np.clip((wear - 0.30) * 5, 0.12, 1)


def stones():
    """Seidat: viisi kiveä kahtena rivinä, ylhäällä herätetyt (punamultamaalaus) ja alhaalla nukkuvat (sammal, himmeä)."""
    C = 40
    scene()
    lights(C * 2, -20, 200, 3.0)
    light('AREA', (C * 2 - 90, 60, 160), 90000, 140, (1.0, 0.92, 0.8))
    for i in range(5):
        for row in range(2):
            cx, cy = i * C, -row * C
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=7, radius=1, location=(0, 0, 0))
            o = bpy.context.object
            me = o.data
            v = np.empty(len(me.vertices) * 3)
            me.vertices.foreach_get('co', v)
            v = v.reshape(-1, 3)
            sd = i * 7 + 2
            lo = sum(vnoise(v[:, a] * 1.25 + sd, v[:, b] * 1.25 + a * 3, sd + a) - 0.5 for a, b in ((0, 1), (1, 2), (2, 0)))
            md = sum(fbm(v[:, a] * 3.4 + sd, v[:, b] * 3.4 + a, sd + a + 5, 5) - 0.5 for a, b in ((0, 1), (1, 2), (2, 0)))
            k = 1 + 0.26 * lo + 0.17 * md
            # lohkopinnat: tasot leikkaavat kiveä, jolloin siitä tulee särmikäs lohkare eikä pallo
            g = np.random.default_rng(sd)
            P = v * k[:, None]
            for _ in range(9):
                d = g.normal(size=3)
                d[2] = abs(d[2]) * 0.8
                d /= np.linalg.norm(d)
                lim = g.uniform(0.72, 0.9)
                ex = np.clip(P @ d - lim, 0, None)
                P = P - ex[:, None] * d * 0.86
            sc_ = np.array([(12.5, 14.5, 9), (15, 11.5, 9), (14.5, 12.5, 9), (12.5, 13.5, 9), (13, 15, 9)][i])
            P = P * sc_ * 1.2 + np.array([cx, cy, 4])
            me.vertices.foreach_set('co', P.ravel())
            me.update()
            bpy.ops.object.shade_smooth()
            M = Mat('kivi')
            tc = M.n('NewGeometry')
            sp = M.n('TexNoise', Scale=0.8, Detail=8)
            bg = M.n('TexNoise', Scale=0.16, Detail=5)
            for q in (sp, bg):
                M.l(tc.outputs['Position'], q.inputs['Vector'])
            base = M.ramp(sp.outputs['Fac'], [(0.30, (0.085, 0.080, 0.076)), (0.5, (0.17, 0.16, 0.148)), (0.72, (0.29, 0.27, 0.245))])
            li = M.ramp(bg.outputs['Fac'], [(0.52, (0, 0, 0)), (0.60, (1, 1, 1))])
            mx = M.n('Mix', data_type='RGBA')
            M.l(li.outputs['Color'], mx.inputs[0])
            M.l(base.outputs['Color'], mx.inputs[6])
            mx.inputs[7].default_value = (0.10, 0.125, 0.045, 1) if row else (0.27, 0.28, 0.19, 1)
            out = mx.outputs[2]
            im = M.n('TexImage')
            im.image = np_image('m%d%d' % (i, row), symbol_mask(i), False)
            im.extension = 'CLIP'
            mp = M.n('Mapping')
            mp.inputs['Location'].default_value = (0.5 - cx / 25, 0.5 - (cy + 0.5) / 25, 0)
            mp.inputs['Scale'].default_value = (1 / 25, 1 / 25, 1)
            M.l(tc.outputs['Position'], mp.inputs['Vector'])
            M.l(mp.outputs['Vector'], im.inputs['Vector'])
            m2 = M.n('Mix', data_type='RGBA')
            ml = M.n('Math', operation='MULTIPLY')
            M.l(im.outputs['Color'], ml.inputs[0])
            ml.inputs[1].default_value = 0.16 if row else 0.94
            M.l(ml.outputs[0], m2.inputs[0])
            M.l(out, m2.inputs[6])
            m2.inputs[7].default_value = (0.03, 0.02, 0.018, 1) if row else (0.42, 0.04, 0.012, 1)
            M.l(m2.outputs[2], M.p.inputs['Base Color'])
            M.p.inputs['Roughness'].default_value = 0.86
            M.p.inputs['Specular IOR Level'].default_value = 0.25
            M.l(M.bump(sp.outputs['Fac'], 0.7, 0.5).outputs['Normal'], M.p.inputs['Normal'])
            o.data.materials.append(M.m)
    catcher(C * 2, -20, -1.0)
    shoot('seidat', -20, -60, C * 4 + 20, 20)


PANELS = {   # nimi: (leveys, korkeus, nauhat, siemen, riipukset)
    'valmistus': (120, 196, (104,), 1, True),
    'reppu': (120, 196, (96,), 4, True),
    'iso': (400, 190, (), 6, True),
    'palat': (288, 196, (163,), 8, True),
    'tiedot': (142, 196, (), 11, True),
    'arkku': (164, 80, (), 13, False),
    'arkkureppu': (164, 104, (), 15, True),
    'merkki': (124, 116, (), 17, False),
}
JOBS = {k: (lambda k=k, v=v: panel(k, *v)) for k, v in PANELS.items()}
JOBS.update(lokero=slots, nappi=buttons, pikku=bits, kehys=frame, tuohi=bark, kartta=sheet, rulla=roll, seidat=stones)

if __name__ == '__main__':
    for k in (sys.argv[1:] or JOBS):
        _st.clear()
        JOBS[k]()
