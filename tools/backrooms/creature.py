"""Hahmo: ylipitkä, kosteista säikeistä punoutunut olento, jonka kasvot ovat tapettia."""
import math
import numpy as np

L_THIGH, L_SHIN, L_FOOT = .74, .74, .26
L_UARM, L_FARM, L_PALM = .66, .74, .15
L_TORSO, L_NECK = .62, .30
FING = (.15, .15)

V = lambda *a: np.array(a, float)


def norm(v):
    return v / (np.linalg.norm(v) + 1e-9)


def ik(a, b, l1, l2, pole):
    d = b - a; L = np.linalg.norm(d)
    if L > (l1 + l2) * .998:
        b = a + d / L * (l1 + l2) * .998; d = b - a; L = np.linalg.norm(d)
    u = d / L; p = norm(pole - u * np.dot(pole, u))
    c = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = math.sqrt(max(l1 * l1 - c * c, 0))
    return a + u * c + p * h, b


def pose(x, y, head_yaw, hip=1.36, pitch=8, lean=0, hands=None, feet=None, look=None,
         neck_pitch=20, tilt=0, spread=.35, curl=.35):
    """heading asteina (0=+y). hands/feet: maailmankoordinaatit {'L':..,'R':..}."""
    h = math.radians(head_yaw); f = V(-math.sin(h), math.cos(h), 0); r = V(math.cos(h), math.sin(h), 0); z = V(0, 0, 1)
    seg = {}
    pel = V(x, y, hip); p, l = math.radians(pitch), math.radians(lean)
    up = norm(z * math.cos(p) * math.cos(l) + f * math.sin(p) + r * math.sin(l))
    mid = pel + up * L_TORSO * .5 - f * .05
    p2 = p * 1.25
    up2 = norm(z * math.cos(p2) * math.cos(l) + f * math.sin(p2) + r * math.sin(l) * 1.2)
    chest = mid + up2 * L_TORSO * .5
    q = p2 + math.radians(neck_pitch)
    nd = norm(z * math.cos(q) + f * math.sin(q) + r * math.sin(l) * 1.5)
    hd = chest + nd * L_NECK
    seg['belly'] = (pel - up * .05, mid + up2 * .05); seg['chest'] = (mid - up * .05, chest + up2 * .04)
    seg['neck'] = (chest, hd)
    for s, sg in (('L', -1), ('R', 1)):
        hipj = pel + r * sg * .11
        ft = V(*feet[s]) if feet else V(x, y, .06) + r * sg * .16
        kn, an = ik(hipj, ft, L_THIGH, L_SHIN, f + r * sg * .25)
        seg['thigh' + s] = (hipj, kn); seg['shin' + s] = (kn, an)
        seg['foot' + s] = (an, an + norm(f + r * sg * .2 - z * .16) * L_FOOT)
        sh = chest + r * sg * .19 - up2 * .03
        ht = V(*hands[s]) if hands and s in hands else sh + V(0, 0, -1.22) + f * .22 + r * sg * .10
        el, wr = ik(sh, ht, L_UARM, L_FARM, -f * .9 + r * sg * .7 - z * .15)
        seg['uarm' + s] = (sh, el); seg['farm' + s] = (el, wr)
        d = norm(wr - el); sd = norm(np.cross(d, up2) + r * .2); pn = norm(np.cross(sd, d))
        pe = wr + d * L_PALM; seg['palm' + s] = (wr, pe)
        for k in range(4):
            a = (k - 1.5) * spread
            d1 = norm(d + sd * a); b0 = pe + sd * (k - 1.5) * .028 - d * .02
            b1 = b0 + d1 * FING[0]; d2 = norm(d1 - pn * curl * 1.6)
            seg[f'fa{s}{k}'] = (b0, b1); seg[f'fb{s}{k}'] = (b1, b1 + d2 * FING[1])
    face = norm(V(*look) - hd) if look is not None else norm(f * .95 - z * .15)
    return seg, (hd, face, tilt)


RADII = dict(belly=(.085, .10), chest=(.11, .135), neck=(.055, .042), thigh=(.066, .040), shin=(.044, .025),
             foot=(.034, .015), uarm=(.048, .031), farm=(.034, .020), palm=(.026, .034), fa=(.0115, .0095), fb=(.0095, .003))


def radii(n):
    for k in sorted(RADII, key=len, reverse=True):
        if n.startswith(k):
            return RADII[k]


def strand_mesh(r0, r1, length, seed, n=None):
    """Kierteiset säikeet akselin +Z ympärillä, pituus 1."""
    g = np.random.default_rng(seed)
    big = r0 > .02
    n = n or (15 if big else 4)
    rings, sides = (18, 5) if big else (7, 5)
    vs, fs = [], []
    for k in range(n):
        ph, tw = g.uniform(0, 6.28), g.uniform(-2.6, 2.6)
        off, rad = g.uniform(.45, .9), (g.uniform(.20, .42) if big else g.uniform(.36, .58))
        wob = g.uniform(0, 6.28, 3)
        base = len(vs)
        for i in range(rings):
            t = i / (rings - 1); R = r0 + (r1 - r0) * t
            R *= 1 + (.13 * math.sin(t * 9 + wob[0]) if big else 0)
            a = ph + tw * t
            loose = 1 + (.35 * max(0, math.sin(t * 7 + wob[1])) if big else 0)
            c = V(math.cos(a), math.sin(a), 0) * R * off * loose
            rr = R * rad * (1 + .25 * math.sin(t * 17 + wob[2]))
            for j in range(sides):
                b = j / sides * 6.2832
                vs.append((c[0] + math.cos(b) * rr, c[1] + math.sin(b) * rr, t))
        for i in range(rings - 1):
            for j in range(sides):
                a0 = base + i * sides + j; a1 = base + i * sides + (j + 1) % sides
                fs.append((a0, a1, a1 + sides, a0 + sides))
        fs.append(tuple(base + j for j in range(sides))[::-1])
        fs.append(tuple(base + (rings - 1) * sides + j for j in range(sides)))
    return vs, fs


def head_mesh():
    """Pitkänomainen pää; +Y = kasvot, +Z = ylös. Palauttaa materiaalit: 0 iho, 1 tapetti, 2 suu."""
    nu, nv = 48, 40
    vs, fs, ms, uv = [], [], [], []
    for i in range(nv + 1):
        th = math.pi * i / nv
        for j in range(nu):
            ph = 2 * math.pi * j / nu
            x, y, z = math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th)
            w = .098 * (1 - .22 * max(0, -z)); px, py, pz = x * w, y * .125, z * .20 - .02
            if y > 0:
                py *= .82
                m = (x / .27) ** 2 + ((z + .28) / .46) ** 2              # avoin suu
                if m < 1: py -= .11 * (1 - m) ** .5 * min(1, y * 1.6)
                for sx in (-1, 1):                                        # silmäkuopat tapetin alla
                    e = ((x - sx * .40) / .20) ** 2 + ((z - .30) / .15) ** 2
                    if e < 1: py -= .028 * (1 - e)
            py += .004 * math.sin(z * 40 + x * 9) + .003 * math.sin(x * 55)
            vs.append((px, py, pz)); uv.append((px / 1.06 * 1.3, pz / 1.06 * 1.3))
    for i in range(nv):
        for j in range(nu):
            a, b = i * nu + j, i * nu + (j + 1) % nu
            fs.append((a, b, b + nu, a + nu))
            th = math.pi * (i + .5) / nv; ph = 2 * math.pi * (j + .5) / nu
            x, y, z = math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th)
            m = (x / .27) ** 2 + ((z + .28) / .46) ** 2
            ragged = .30 + .10 * math.sin(z * 14) + .07 * math.sin(z * 31 + 1)
            ms.append(2 if (y > 0 and m < .9) else 1 if y > ragged else 0)
    return vs, fs, ms, uv


# --- animaatio: aika takahuoneiden sekunteina -> (segmentit, pää) tai None ---
def smooth(a, b, t):
    t = min(max((t - a) / (b - a), 0), 1); return t * t * (3 - 2 * t)


def gait(x, y, yaw, dist, look):
    """Nelinkontin ryntäävä juoksu."""
    ph = dist / 1.9 * 2 * math.pi
    h = math.radians(yaw); f = V(-math.sin(h), math.cos(h), 0); r = V(math.cos(h), math.sin(h), 0); o = V(x, y, 0)
    ft, hn = {}, {}
    for s, sg, q in (('L', -1, 0), ('R', 1, math.pi)):
        a = ph + q
        ft[s] = o + r * sg * .17 + f * (.62 * math.cos(a) - .1) + V(0, 0, .07 + .34 * max(0, -math.sin(a)))
        b = ph + q + math.pi + .5
        hn[s] = o + r * sg * .34 + f * (.95 + .62 * math.cos(b)) + V(0, 0, .16 + .55 * max(0, -math.sin(b)))
    return pose(x, y, yaw, hip=1.10 + .07 * math.sin(2 * ph), pitch=52 + 6 * math.sin(2 * ph + 1), lean=5 * math.sin(ph),
                hands=hn, feet=ft, look=look, neck_pitch=-12, tilt=14 * math.sin(ph * .5), spread=.55, curl=.2)


def at(t, cam):
    if 37.0 <= t < 44.9:                               # käytävän pää: kurkistus, sitten askel esiin
        a = smooth(38.7, 40.2, t) - .92 * smooth(41.35, 41.6, t)
        b = smooth(43.1, 44.3, t)
        x = 25.75 - .2 * b; y = 19.45 - .85 * a - 1.75 * b
        yaw = 90 * 1 + 40 * (1 - b)
        g1, g2 = smooth(38.2, 38.9, t) * (1 - smooth(41.6, 41.8, t) * (1 - b)), b
        hn = {'L': V(24.62, 18.75 - .42 * g1 + 0 * g2, 1.62 + .1 * g1), 'R': V(25.5, 19.6 - .9 * b, .75)}
        if b > .02: hn['L'] = hn['L'] * (1 - b) + V(24.95, 17.0, .72) * b
        tw = 9 * math.sin(t * 2.1) + (6 * math.sin(t * 31) if 40.6 < t < 41.3 else 0)
        return pose(x, y, yaw, hip=1.34, pitch=10, lean=-40 * a * (1 - b), hands=hn, look=cam, neck_pitch=10,
                    tilt=-24 * a + tw, spread=.6, curl=.3)
    if 52.2 <= t < 54.4:                               # takaa-ajo: mutkan takaa esiin
        d = (t - 52.2) * 6.3
        if d < 4.6: x, y, yaw = -9.6 - d, 9.9, 90
        else:
            e = d - 4.6; k = min(e / 1.2, 1); x = -14.2 - .45 * k; y = 9.9 - e; yaw = 90 + 90 * k
        return gait(x, y, yaw, d, cam)
    if 58.9 <= t < 60.9:                               # ilmestyy pimeässä: kaukana, liikkumatta
        return pose(-14.62, 6.4, 180, hip=1.40, pitch=5, look=cam, neck_pitch=16, tilt=3 * math.sin(t * 1.3), spread=.4)
    if 60.9 <= t < 62.8:                               # toinen: puolimatkassa, pää kallellaan
        x, y = -14.75, .6
        return pose(x, y, 180, hip=1.30, pitch=20, look=cam, neck_pitch=26, tilt=38 + (4 * math.sin(t * 40) if t > 61.8 else 0),
                    hands={'L': V(x + .45, y - .5, .62), 'R': V(x - .42, y - .45, .55)}, spread=.55)
    if 62.8 <= t:                                      # kolmas: kyykyssä linssin edessä
        x, y = -14.72, -3.25
        k = smooth(63.5, 64.75, t); j = smooth(63.2, 64.9, t)
        c = V(*cam)
        hr = V(x - .30, y - .75, .12) * (1 - k) + (c + V(.03, .36, .10)) * k + V(0, 0, .20) * math.sin(k * math.pi)
        return pose(x, y - .08 * j, 180, hip=.60, pitch=74 + 4 * j, look=cam, neck_pitch=6 + 6 * j, tilt=20 + 16 * j + 1.5 * math.sin(t * 23),
                    hands={'L': V(x + .52, y - .85, .10), 'R': hr},
                    feet={'L': V(x + .34, y + .25, .06), 'R': V(x - .34, y + .2, .06)}, spread=.6, curl=.12)
    return None


def at_extra(t, cam):
    """Toinen lisäotos: juoksee käytävää pitkin oviaukon ohi."""
    from timeline import CROSS
    d = (t - CROSS + .9) * 6.0
    return gait(24.7, 7.4 - d, 180, d, None) if 0 <= d < 14 else None
