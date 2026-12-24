"""Käyttöliittymän kuvat yksinkertaisena pikselitaiteena: piirtää assets/ui/*.webp suoraan taidepikseleinä.

Ajo:  python tools/ui_draw.py [nimi ...]        (OUT = kohdekansio, oletus assets/ui)

Periaate: valikoissa ei ole paneeleita eikä kehyksiä, joten kuvina ovat vain itse esineet. Kivet, tuohi ja rakennuspalat
ovat karkeita särmikkäitä muotoja, joiden jokainen tahko on yksi tasainen väri (valo ylävasemmalta). K = 2 taidepikseliä käyttöliittymän yksikköä kohden.
Kartan paperi ja puukepit (kartta.webp, rulla.webp) ovat Blender-malleista: arkisto/ui-093/tools.
Aiemmat ulkoasut: arkisto/ui-vanha, arkisto/ui-093 ja arkisto/ui-102 (paneelien ja koristeiden piirto).
"""
import math
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.environ.get('OUT', os.path.join(ROOT, 'assets', 'ui'))
OLD = os.path.join(ROOT, 'arkisto', 'ui-093', 'assets-ui')                    # repaleisten reunan muoto (tuohi)


def hexes(t):
    return np.array([[int(h[i:i + 2], 16) for i in (0, 2, 4)] for h in t.split()], np.uint8)


BR = hexes('2b170d 55321a 83521f b57c32 dcab58 f7dc96')          # pronssi
LU = hexes('6e5a42 a08a66 cdb88c efdfb4')                        # luunvaalea lanka
TU = hexes('7d5f3d a88a60 cbb58c dccfae e4d8bc eadfc6')          # vaalea tuohi: mittapiirrosten pohja (sävy vanhasta valikosta)
KI = hexes('29292c 414144 5a5a5a 757470 918f87 aeaba0 c9c5b8')   # kivi
SA = hexes('2f3f1b 475c26 637a31')                               # sammal
MU = hexes('7e2212 ad3a1e cf5a32')                               # punamulta
INK = (12, 7, 6)
LIGHT = np.array([-0.44, -0.74, 0.52]) / np.linalg.norm([-0.44, -0.74, 0.52])   # y alaspäin, z katsojaan


def h2(i, j, s=0):
    v = math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453
    return v - math.floor(v)



class Art:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.c = np.zeros((h, w, 3), np.uint8)
        self.on = np.zeros((h, w), bool)
        self.z = np.full((h, w), -1e9)
        self.nosh = np.zeros((h, w), bool)

    def px(self, x, y, col, z=None):
        x, y = int(x), int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            self.c[y, x] = col
            self.on[y, x] = True

    def rect(self, x0, y0, x1, y1, col):
        self.c[max(y0, 0):y1, max(x0, 0):x1] = col
        self.on[max(y0, 0):y1, max(x0, 0):x1] = True

    def sprite(self, x, y, rows, cols):
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch in cols:
                    self.px(x + i, y + j, cols[ch])

    def tri(self, a, b, c, ramp, lo=0, hi=None, bias=0.0):
        """Yksi tahko = yksi väri."""
        a, b, c = (np.asarray(q, float) for q in (a, b, c))
        n = np.cross(b - a, c - a)
        ln = np.linalg.norm(n)
        if ln < 1e-6 or abs(n[2]) < 1e-6:
            return
        n = n / ln
        if n[2] < 0:
            n = -n
        hi = len(ramp) - 1 if hi is None else hi
        t = (float(n @ LIGHT) + 0.25) / 1.25 + bias
        col = ramp[int(np.clip(round(lo + t * (hi - lo)), lo, hi))]
        x0, x1 = int(max(0, math.floor(min(a[0], b[0], c[0])))), int(min(self.w, math.ceil(max(a[0], b[0], c[0])) + 1))
        y0, y1 = int(max(0, math.floor(min(a[1], b[1], c[1])))), int(min(self.h, math.ceil(max(a[1], b[1], c[1])) + 1))
        if x0 >= x1 or y0 >= y1:
            return
        X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        u = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d
        v = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d
        z = u * a[2] + v * b[2] + (1 - u - v) * c[2]
        e = -1e-6
        sl = (slice(y0, y1), slice(x0, x1))
        m = (u >= e) & (v >= e) & (1 - u - v >= e) & (z > self.z[sl])
        self.z[sl][m] = z[m]
        self.c[sl][m] = col
        self.on[sl][m] = True

    def tube(self, pts, r, ramp, n=4, rot=0.0, lo=0, hi=None):
        """Särmikäs tanko murtoviivaa pitkin (n-kulmainen poikkileikkaus)."""
        P = [np.array([*p, 0.0]) if len(p) == 2 else np.array(p, float) for p in pts]
        R = r if hasattr(r, '__len__') else [r] * len(P)
        rings = []
        for i, p in enumerate(P):
            t = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]
            t = t / (np.linalg.norm(t) + 1e-9)
            s = np.array([-t[1], t[0], 0.0])
            f = np.array([0.0, 0.0, 1.0])
            rings.append([p + R[i] * (math.cos(rot + 2 * math.pi * k / n) * s + math.sin(rot + 2 * math.pi * k / n) * f) for k in range(n)])
        for A, B in zip(rings, rings[1:]):
            for k in range(n):
                a, b, c, d = A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]
                self.tri(a, b, c, ramp, lo, hi)
                self.tri(a, c, d, ramp, lo, hi)
        for e in (rings[0], rings[-1]):
            for k in range(1, n - 1):
                self.tri(e[0], e[k], e[k + 1], ramp, lo, hi)

    def outline(self, col=INK):
        o = self.on
        e = np.zeros_like(o)
        e[1:] |= o[:-1]
        e[:-1] |= o[1:]
        e[:, 1:] |= o[:, :-1]
        e[:, :-1] |= o[:, 1:]
        m = e & ~o
        self.c[m] = col
        self.on |= m

    def save(self, name, shadow=(3, 4), alpha=105):
        out = np.zeros((self.h, self.w, 4), np.uint8)
        if shadow:
            dx, dy = shadow
            s = np.zeros_like(self.on)
            src = self.on & ~self.nosh
            s[dy:, dx:] = src[:self.h - dy, :self.w - dx]
            out[s] = (8, 5, 5, alpha)
        out[self.on, :3] = self.c[self.on]
        out[self.on, 3] = 255
        f = os.path.join(OUT, name + '.webp')
        Image.fromarray(out).save(f, lossless=True, quality=100, method=6)
        n = len(np.unique(self.c[self.on].reshape(-1, 3), axis=0)) if self.on.any() else 0
        print(name, (self.w, self.h), n, 'väriä', os.path.getsize(f), 'tavua')


# ---------- tuohi ----------
def edge_dist(on):
    d = np.zeros(on.shape, int)
    cur = on.copy()
    for i in range(1, 30):
        q = cur.copy()
        q[1:] &= cur[:-1]
        q[:-1] &= cur[1:]
        q[:, 1:] &= cur[:, :-1]
        q[:, :-1] &= cur[:, 1:]
        q[0] = q[-1] = False
        q[:, 0] = q[:, -1] = False
        d[cur] = i
        cur = q
    return d


def facets(w, h, cell, seed, amp=1.0):
    """Karkea kolmioverkko: palauttaa tahkon valon -1..1 (rypistynyt pinta)."""
    out = np.zeros((h, w))
    nx, ny = round(w / cell), round(h / cell)
    V = {(i, j): (i * w / nx + (h2(i, j, seed) - 0.5) * cell * 0.7 * (0 < i < nx), j * h / ny + (h2(i, j, seed + 1) - 0.5) * cell * 0.7 * (0 < j < ny), (h2(i, j, seed + 2) - 0.5) * cell * 0.5 * amp)
         for i in range(nx + 1) for j in range(ny + 1)}
    Y, X = np.mgrid[0:h, 0:w] + 0.5
    for j in range(ny):
        for i in range(nx):
            a, b, c, d = (np.array(V[q]) for q in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)))
            for t in ([(a, b, c), (a, c, d)] if h2(i, j, seed + 3) > 0.5 else [(a, b, d), (b, c, d)]):
                n = np.cross(t[1] - t[0], t[2] - t[0])
                n = n / np.linalg.norm(n) * (1 if n[2] > 0 else -1)
                m = np.ones((h, w), bool)
                for e in range(3):
                    p, q, r = t[e], t[(e + 1) % 3], t[(e + 2) % 3]
                    s = lambda x, y: (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])
                    m &= s(X, Y) * np.sign(s(r[0], r[1])) >= 0
                out[m] = float(n @ LIGHT) - LIGHT[2]
    return out


def old_mask(name):
    a = np.asarray(Image.open(os.path.join(OLD, name + '.webp')).convert('RGBA'))
    return (a[..., 3] == 255) & (a[..., :3].max(-1) > 40)


def bark():
    on = old_mask('tuohi')
    h, w = on.shape
    A = Art(w, h)
    A.on = on.copy()
    f = facets(w, h, 60, 8, 0.6)
    k = np.full((h, w), 4)
    k[f > 0.06] = 5
    k[f < -0.06] = 3
    d = edge_dist(on) + facets(w, h, 24, 2) * 8
    k[d < 7] = 2
    k[d < 2.5] = 1
    A.c[:] = TU[k]
    for i in range(46):                                                        # tuohen tummat juovat
        x, y, L = int(h2(i, 5, 6) * (w - 40)) + 8, int(h2(i, 6, 6) * (h - 26)) + 8, 5 + int(h2(i, 7, 6) * 16)
        if on[y, x:min(x + L, w)].all() and d[y, x] > 5:
            A.c[y, x:x + L] = TU[2]
            if L > 13:
                A.c[y + 1, x + 3:x + L - 4] = TU[2]
    A.outline()
    A.save('tuohi')


# ---------- seidat ----------
FIG = [   # punamultamaalaukset: Ukko (vasara ja salama), Tapio (hirvi), Ahti (vene), Mielikki (kukkiva puu), Väinämöinen (kantele)
    ['.#########..', '###########.', '.#########..', '....##......', '....##......', '....##......', '....####....', '......##....', '.....##.....', '....##......', '....####....', '......##....', '.....##.....', '....##......', '....#.......'],
    ['...............#..#.#', '...............#.##.#', '................###..', '................#....', '...............####..', '..............######.', '.............###.....', '#............###.....', '.###############.....',
     '..##############.....', '..#############......', '..############.......', '..###.....###........', '..#.#.....#.#........', '..#.#.....#.#........', '..#.#.....#.#........', '.##.#....##.#........'],
    ['.....#....#....#....', '....###..###..###...', '.....#....#....#....', '##...#....#....#...#', '.##..#....#....#..##', '.##################.', '..################..', '....##########......', '....................', '.##...##...##...##..', '#..#.#..#.#..#.#..#.', '....#....#....#.....'],
    ['......##......', '.....####.....', '......##......', '.##...##...##.', '####..#...####', '.##.#.#..#.##.', '.....####.....', '......##......', '.##...#...##..', '####..#..####.', '.##.#.#.#.##..', '.....###......', '......##......', '......##......', '.....####.....'],
    ['......###......', '......###......', '.......#.......', '...#########...', '..##..###..##..', '.##...###...##.', '.############..', '..#.#.#.#.###..', '..###########..', '......###......', '......####.....', '.....##.##.....', '.....##..##....', '....##...##....', '....##...###...'],
]
ROCK = [(28, 34, 11, (0, -2)), (37, 27, 23, (0, 0)), (32, 28, 35, (0, 0)), (30, 28, 41, (0, 0)), (28, 31, 57, (0, 0))]   # puolileveys, puolikorkeus, siemen


def epx(rows):
    """Kaksinkertainen koko pehmentäen vinot reunat (Scale2x)."""
    at = lambda x, y: rows[y][x] if 0 <= y < len(rows) and 0 <= x < len(rows[y]) else '.'
    out = []
    for y in range(len(rows)):
        a, b = '', ''
        for x in range(len(rows[y])):
            p, u, r, l, d = at(x, y), at(x, y - 1), at(x + 1, y), at(x - 1, y), at(x, y + 1)
            a += (u if l == u and l != d and u != r else p) + (r if u == r and u != l and r != d else p)
            b += (l if d == l and d != r and l != u else p) + (d if r == d and r != u and d != l else p)
        out += [a, b]
    return out


def noise(w, h, cell, seed):
    G = np.array([[h2(i, j, seed) for i in range(w // cell + 3)] for j in range(h // cell + 3)])
    Y, X = np.mgrid[0:h, 0:w] / cell
    i, j = X.astype(int), Y.astype(int)
    u, v = X - i, Y - j
    return (G[j, i] * (1 - u) + G[j, i + 1] * u) * (1 - v) + (G[j + 1, i] * (1 - u) + G[j + 1, i + 1] * u) * v


def stones():
    A = Art(400, 160)
    for i, (a, b, seed, (ox, oy)) in enumerate(ROCK):
        # kuperan lohkareen tahkot: tasoja kuulan suunnissa, etäisyys vaihtelee
        N, d = [], []
        for k in range(44):
            z = 1 - 2 * (k + 0.5) / 44
            ph = k * 2.399963 + (h2(k, 1, seed) - 0.5) * 1.1
            r = math.sqrt(1 - z * z)
            n = np.array([math.cos(ph) * r, math.sin(ph) * r, z + (h2(k, 2, seed) - 0.5) * 0.25])
            n /= np.linalg.norm(n)
            N.append(n)
            d.append(math.sqrt((n[0] * a) ** 2 + (n[1] * b) ** 2 + (n[2] * 24) ** 2) * (0.86 + 0.15 * h2(k, 3, seed)))
        N, d = np.array(N), np.array(d)
        Y, X = np.mgrid[0:80, 0:80]
        X, Y = X + 0.5 - 38 - ox, Y + 0.5 - 39 - oy
        fr, bk = N[:, 2] > 0.03, N[:, 2] < -0.03
        zf = np.stack([(d[q] - N[q, 0] * X - N[q, 1] * Y) / N[q, 2] for q in np.where(fr)[0]])
        zb = np.stack([(d[q] - N[q, 0] * X - N[q, 1] * Y) / N[q, 2] for q in np.where(bk)[0]])
        idx, top = zf.argmin(0), zf.min(0)
        on = top > zb.max(0)
        nf = N[fr]
        lit = nf @ LIGHT
        for row in range(2):
            t = np.clip(np.round(1.0 + (lit + 0.15) / 1.1 * 4.6), 1, 6).astype(int)
            if row:
                t = np.maximum(t - 1, 0)
            k = t[idx]
            # valon puoleinen särmä vaalenee yhden pykälän
            e = np.zeros_like(on)
            e[1:, 1:] = (idx[1:, 1:] != idx[:-1, 1:]) & (k[1:, 1:] >= k[:-1, 1:])
            k = np.where(e & on, np.minimum(k + 1, 6), k)
            col = KI[k]
            for q in range(60):                                                # harvat hiput kiven pinnassa
                x, y = int(h2(q, 1, seed + row) * 76), int(h2(q, 2, seed + row) * 76)
                s = 1 if h2(q, 3, seed) > 0.5 else -1
                col[y, x:x + 2] = KI[np.clip(k[y, x:x + 2] + s, 0, 6)]
            if row:                                                            # nukkuva: sammalta ylätahkoilla laikkuina
                m = noise(80, 80, 9, seed) * 0.7 + noise(80, 80, 4, seed + 3) * 0.3
                up = (-nf[:, 1])[idx]
                moss = on & (m < np.clip(up * 0.62 + 0.12, 0, 0.8))
                sh = np.clip(k - 2, 0, 2)
                col[moss] = SA[sh[moss]]
            else:
                F = epx(FIG[i])
                fx, fy = 38 + ox - len(F[0]) // 2 - 1, 38 + oy - len(F) // 2
                for y, r in enumerate(F):
                    for x, ch in enumerate(r):
                        if ch == '#' and on[fy + y, fx + x] and h2(x // 2, y, 5) > 0.05:
                            col[fy + y, fx + x] = MU[0 if k[fy + y, fx + x] <= 2 else 1 if k[fy + y, fx + x] <= 4 else 2]
            sl = (slice(row * 80, row * 80 + 80), slice(i * 80, i * 80 + 80))
            A.c[sl][on] = col[on]
            A.on[sl] |= on
    A.outline()
    A.save('seidat')



JOBS = dict(tuohi=bark, seidat=stones)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for f in sys.argv[1:] or JOBS:
        JOBS[f]()
