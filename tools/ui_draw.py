"""Käyttöliittymän kuvat low poly -pikselitaiteena: piirtää assets/ui/*.webp suoraan taidepikseleinä (ei Blenderiä).

Ajo:  python tools/ui_draw.py [nimi ...]        (OUT = kohdekansio, oletus assets/ui)

Periaate: muodot ovat karkeita särmikkäitä kappaleita, joiden jokainen tahko on yksi tasainen väri. Valo tulee ylävasemmalta.
Ei kiiltoja, kohinaa eikä liukuja. K = 2 taidepikseliä käyttöliittymän yksikköä kohden. Edellinen, Blenderissä mallinnettu
ulkoasu on tallessa kansiossa arkisto/ui-093.
"""
import math
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.environ.get('OUT', os.path.join(ROOT, 'assets', 'ui'))
OLD = os.path.join(ROOT, 'arkisto', 'ui-093', 'assets-ui')                    # repaleisten reunojen muoto (kartta, tuohi)


def hexes(t):
    return np.array([[int(h[i:i + 2], 16) for i in (0, 2, 4)] for h in t.split()], np.uint8)


BR = hexes('2b170d 55321a 83521f b57c32 dcab58 f7dc96')          # pronssi
VI = hexes('0e0b0c 141011 191415 1e1818 231c1b 2a2220')          # musta villa
VF = hexes('191416 1c1717 1c1717 1f1918')                         # villan poimut: pienet sävyerot, jotta teksti lukeutuu
PU = hexes('3a1210 641c18 8f3124')                               # punainen nyöri
LU = hexes('6e5a42 a08a66 cdb88c efdfb4')                        # luunvaalea lanka
PA = hexes('171213 211a19 2c2320 3a2f27 4b3c30')                 # tummunut metalli
WO = hexes('24120b 45250f 683a1c 8c542b')                        # puu
PP = hexes('6b4a2c 93703f b28c58 c5a26d cdab78 d3b381 d9bb8b e6cc9f')   # paperi
TU = hexes('7d5f3d a88a60 cbb58c dccfae e4d8bc eadfc6')          # vaalea tuohi: mittapiirrosten pohja (sävy vanhasta valikosta)
KI = hexes('29292c 414144 5a5a5a 757470 918f87 aeaba0 c9c5b8')   # kivi
SA = hexes('2f3f1b 475c26 637a31')                               # sammal
MU = hexes('7e2212 ad3a1e cf5a32')                               # punamulta
INK = (12, 7, 6)
LIGHT = np.array([-0.44, -0.74, 0.52]) / np.linalg.norm([-0.44, -0.74, 0.52])   # y alaspäin, z katsojaan


def h2(i, j, s=0):
    v = math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453
    return v - math.floor(v)


NAULA = ['.kkkk.', 'kabbck', 'kbbcck', 'kbccdk', 'kccddk', '.kkkk.']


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


# ---------- paneeli ----------
KUVIO = ['KKKKKKKKKKKK', 'LL..LL..LL..', '............', 'L..LLL..L...', '..LLKLL...L.', '.LLKKKLL.LLL', 'LLKKLKKLL.L.', 'LKKLLLKKL...',
         'LLKKLKKLL.L.', '.LLKKKLL.LLL', '..LLKLL...L.', 'L..LLL..L...', '............', 'LL..LL..LL..', 'KKKKKKKKKKKK']


def band(A, x0, y0, w):   # lautanauha: joka pisto on 2 x 1 pikseliä
    ramps = {'L': LU[1:], '.': PU, 'K': VI[[1, 3, 5]]}
    for j, r in enumerate(KUVIO):
        for x in range(w):
            q = (x + (j & 1)) // 2
            A.px(x0 + x, y0 + j, ramps[r[q % 12]][1 if (x + (j & 1)) % 2 else 2] if j < 13 else ramps[r[q % 12]][1])


KIEHKURA = [   # tangon pää: särmikäs kiehkura, a = vaalein tahko ... e = tummin
    '.....kkkkkk.....', '...kkaaaaabkk...', '..kaaaaaaabbbk..', '.kaaabbbbbbbbck.', '.kaabkkkkkkcbck.', 'kaabkkbbckkkcbck', 'kaabkbbcddkkcbck', 'kaabkbcdkkkkcbck',
    'kbbbkccdkkkcccdk', 'kbbbckcddcccccdk', '.kbbbckddddddck.', '.kbbbbckkkkkkk..', '..kbcccccccccccc', '...kccccccccdddd', '....kkddddddeeee', '......kkkkkkkkkk']
SOLMU = ['..kkkk...', '.kaabbk..', 'kaakkbbk.', 'kabkakck.', 'kbbkkkck.', '.kbbkcckk', '..kbcccdd', '...kkkkkk']


def curl(A, x, y, side, rows):
    """Kiehkura niin, että tangon jatke on oikealla (side -1) tai vasemmalla (side 1); valo pysyy ylävasemmalla."""
    k = {'k': INK, 'a': BR[5], 'b': BR[4], 'c': BR[3], 'd': BR[2], 'e': BR[1]}
    if side > 0:
        k = {**k, 'a': BR[4], 'b': BR[3], 'c': BR[3], 'd': BR[2]}
        rows = [r[::-1] for r in rows]
    A.sprite(x, y, rows, k)


def rod(A, x0, x1, y):
    """Kierretty tanko: leveät vinot tahkot, kolme sävyä riviä kohden."""
    prof = [4, 4, 3, 3, 2, 1, 1]
    for j, k in enumerate(prof):
        for x in range(x0, x1):
            q = (x + j) % 12
            A.px(x, y - 3 + j, BR[max(0, min(5, k + (1 if q in (1, 2, 3) and j < 4 else 0) - (1 if q >= 10 else 0)))])


def cloth(A, x0, y0, w, h, seed):
    """Villa karkeina poimuina: isot kolmiot, joiden sävyerot ovat pieniä (teksti lukeutuu päältä)."""
    nx, ny = max(3, round(w / 46)), max(2, round(h / 104))
    V = {}
    for j in range(ny + 1):
        for i in range(nx + 1):
            jx = 0 if i in (0, nx) else (h2(i, j, seed) - 0.5) * 18
            jy = 0 if j in (0, ny) else (h2(i, j, seed + 5) - 0.5) * 34
            V[i, j] = (x0 + i * w / nx + jx, y0 + j * h / ny + jy, (1 if i % 2 else -1) * (7 - 3 * j / ny) + (h2(i, j, seed + 9) - 0.5) * 9)
    for j in range(ny):
        for i in range(nx):
            a, b, c, d = V[i, j], V[i + 1, j], V[i + 1, j + 1], V[i, j + 1]
            q = [(a, b, c), (a, c, d)] if h2(i, j, seed + 3) > 0.5 else [(a, b, d), (b, c, d)]
            for t in q:
                P = np.array([(p[0], p[1], p[2] - 50) for p in t])
                n = np.cross(P[1] - P[0], P[2] - P[0])
                n = n / np.linalg.norm(n) * (1 if n[2] > 0 else -1)
                A.tri(*P, VF, bias=(float(n @ LIGHT) - 0.52) * 1.5)
    A.on[y0:y0 + h, x0:x0 + w] = True
    A.c[y0:y0 + 5, x0:x0 + w] = VI[0]                                          # tangon varjo kahtena portaana
    A.c[y0 + 5:y0 + 9, x0:x0 + w] = VI[1]
    A.c[y0:y0 + h, x0 + w - 2:x0 + w] = VI[0]
    A.c[y0:y0 + h, x0:x0 + 1] = VI[5]
    for y in range(y0 + 12, y0 + h - 14):                                      # reunan harsinpistot
        if (y - y0) % 7 < 4:
            A.c[y, x0 + 5:x0 + 6] = A.c[y, x0 + w - 7:x0 + w - 6] = (70, 54, 40)


def cord(A, x, y):   # nyöri tangon ympäri ja pronssirengas vaatteessa
    A.sprite(x - 2, y - 5, ['..aab', '..aab', '.aabb', '.aab.', '.aab.', '.aab.', '.aab.', 'aabb.', 'aab..', 'aab..', 'aab..', 'aab..'], {'a': PU[2], 'b': PU[0]})
    A.sprite(x - 3, y + 6, ['.kkkk.', 'kbccdk', 'kbkkek', 'kckkek', 'kdeeek', '.kkkk.'], {'k': INK, 'b': BR[5], 'c': BR[4], 'd': BR[3], 'e': BR[2]})


def tassel(A, x, y):   # kolmioriipus: kaksi tahkoa ja kolme varvasta
    A.sprite(x - 6, y, ['.....kk.....', '....kabk....', '....kbck....', '.....kk.....', '....kack....', '....kack....', '...kabcdk...', '...kabcdk...', '..kabbcddk..', '..kabbcddk..',
                        '.kabbbcdddk.', '.kabbbcdddk.', 'kkkkkkkkkkkk', 'kabkkbckkcdk', 'kabk.bck.cdk', '.kk..kk..kk.'], {'k': INK, 'a': BR[4], 'b': BR[3], 'c': BR[2], 'd': BR[1]})


PANELS = {   # nimi: (leveys, korkeus, nauhat, siemen, riipukset)
    'valmistus': (120, 196, (104,), 1, True), 'reppu': (120, 196, (96,), 4, True), 'iso': (400, 190, (), 6, True), 'palat': (288, 196, (163,), 8, True),
    'tiedot': (142, 196, (), 11, True), 'arkku': (164, 80, (), 13, False), 'arkkureppu': (164, 104, (), 15, True), 'merkki': (124, 116, (), 17, False),
}


def panel(name):
    W, H, bands, seed, pend = PANELS[name]
    A = Art((W + 24) * 2, (H + 30) * 2)
    x0, y0, w, h = 24, 28, W * 2, H * 2
    cloth(A, x0, y0, w, h, seed)
    for b in bands:
        y = y0 + b * 2
        A.rect(x0, y, x0 + w, y + 17, INK)
        band(A, x0, y + 1, w)
        A.c[y + 17:y + 19, x0:x0 + w] = VI[0]
    # helma: pronssikierukat leveinä paloina
    y = y0 + h - 9
    A.rect(x0, y - 1, x0 + w, y + 6, INK)
    for x in range(x0 + 1, x0 + w - 1):
        q = (x - x0 - 1) % 6
        if q == 5:
            continue
        for j, k in enumerate((4, 4, 3, 2, 1)):
            A.c[y + j, x] = BR[max(0, k + (1 if q == 0 and j < 2 else 0) - (1 if q >= 3 else 0))]
    if pend:
        for x in (x0 + 10, x0 + 25, x0 + w - 25, x0 + w - 10):
            tassel(A, x, y0 + h - (1 if x in (x0 + 10, x0 + w - 10) else 4))
    A.outline()
    # tanko, nyörit ja rullatut päät vaatteen päälle
    top = Art(A.w, A.h)
    rod(top, x0 + 2, x0 + w - 2, 21)
    n = max(5, round(w / 26))
    top.outline()
    curl(top, x0 - 12, 10, -1, KIEHKURA)
    curl(top, x0 + w - 4, 10, 1, KIEHKURA)
    A.c[top.on] = top.c[top.on]
    A.on |= top.on
    for i in range(n):
        cord(A, round(x0 + 14 + i * (w - 28) / (n - 1)), 20)
    A.save(name)


# ---------- painikkeet ja lokerot ----------
def plate(A, x0, y0, x1, y1, ramp, bevel, tones, cut=2):
    """Viistetty laatta: ylä- ja vasen viiste vaaleat, ala- ja oikea tummat, kulmat jiiriin. tones = (ylä, vasen, oikea, ala, pohja ylh., pohja alh.)"""
    for y in range(y0, y1):
        for x in range(x0, x1):
            l, r, t, b = x - x0, x1 - 1 - x, y - y0, y1 - 1 - y
            if min(l, r) + min(t, b) < cut:
                continue
            m = min(l, r, t, b)
            if m >= bevel:
                k = tones[4] if y < (y0 + y1) / 2 - 1 else tones[5]
            else:
                k = tones[0] if m == t else tones[1] if m == l else tones[3] if m == b else tones[2]
            A.px(x, y, ramp[k])


def button(name, ramp, outer, inner):
    A = Art(240, 40)
    plate(A, 2, 1, 235, 35, ramp, 5, outer, 3)
    A.rect(7, 6, 230, 30, INK)
    plate(A, 8, 7, 229, 29, ramp, 1, inner, 0)
    for x in (4, 231):
        for y in (3, 31):
            A.px(x, y, ramp[-1])
            A.px(x + 1, y, ramp[-2])
            A.px(x, y + 1, ramp[-2])
            A.px(x + 1, y + 1, ramp[0])
    A.outline()
    A.save(name, (2, 3), 120)


def buttons():
    button('nappi0', BR, (3, 3, 1, 1, 2, 2), (3, 2, 1, 1, 2, 1))
    button('nappi1', BR, (4, 4, 2, 2, 3, 3), (5, 4, 2, 2, 3, 2))
    button('nappi2', PA, (3, 3, 1, 1, 2, 2), (3, 2, 1, 1, 2, 1))


def bits():
    for name, ramp, t in (('pikku0', PA, (3, 2, 1, 1, 1, 0)), ('pikku1', BR, (4, 3, 1, 1, 2, 1))):
        A = Art(86, 28)
        plate(A, 2, 1, 81, 24, ramp, 2, t, 2)
        A.outline()
        A.save(name, (2, 2), 120)
    A = Art(76, 18)                                                            # välilehden solki
    for j, k in enumerate((4, 3, 2, 1)):
        A.rect(10, 7 + j, 64, 8 + j, BR[k])
    A.outline()
    curl(A, 3, 4, -1, SOLMU)
    curl(A, 62, 4, 1, SOLMU)
    A.save('solki', (2, 3), 120)
    A = Art(34, 34)                                                            # sulje: kaksi särmikästä tankoa ristissä
    A.tube([(25, 5, 0), (5, 25, 0)], 2.7, BR, 4, 0, 1)
    A.outline()
    B = Art(34, 34)
    B.tube([(5, 5, 0), (25, 25, 0)], 2.7, BR, 4, 0, 1)
    B.outline()
    A.c[B.on] = B.c[B.on]
    A.on |= B.on
    A.save('risti', (2, 3), 120)
    A = Art(8, 8)
    A.sprite(1, 1, ['.aab..', 'aabbbc', 'abbbcc', 'bbbccd', 'bbccdd', '.ccdd.'], {'a': BR[5], 'b': BR[4], 'c': BR[3], 'd': BR[2]})
    A.outline()
    A.save('niitti', None)
    A = Art(8, 8)
    A.sprite(1, 1, ['.aaaa.', 'aaaabb', 'aabbbb', 'aabbbc', 'abbbcc', '.bbcc.'], {'a': VI[0], 'b': PA[1], 'c': PA[3]})
    A.outline()
    A.save('reika', None)


def slots():
    A = Art(252, 36)
    for i in range(7):
        x, on = i * 36, i == 6
        plate(A, x + 1, 1, x + 34, 34, BR, 3, (3, 3, 2, 2, 1, 1) if on else (2, 2, 1, 1, 1, 1), 2)
        for q in range(2 if not on else 0):                                    # muutama kolhu kehyksessä
            a, s = int(5 + h2(i, q, 3) * 22), int(h2(i, q, 8) * 4)
            cx, cy = [(a, 2), (32, a), (a, 32), (2, a)][s]
            L = (1, 0) if s in (0, 2) else (0, 1)
            for e in range(3):
                A.px(x + cx + L[0] * e, cy + L[1] * e, BR[1 if s in (0, 3) else 0])
        fl = hexes('3d2313 4f2e18 66401f') if on else PA[:3]
        A.rect(x + 4, 4, x + 31, 31, fl[0])
        k = int(6 + h2(i, 1, 2) * 10)
        for yy in range(6, 31):                                                # pohja: kaksi tahkoa vinolla saumalla
            for xx in range(6, 31):
                A.px(x + xx, yy, fl[2] if yy - 5 > k + (30 - xx) * 0.62 else fl[1])
        A.rect(x + 30, 5, x + 31, 31, fl[2])
        A.rect(x + 5, 30, x + 31, 31, fl[2])
        for q in range(4, 31):
            A.px(x + q, 4, INK)
            A.px(x + 4, q, INK)
    A.outline()
    A.save('lokero', None)


def frame():
    w, h = 364, 412
    A = Art(w, h)
    # suorat listat: viiste kolmella sävyllä, ei helmikuviota
    for j, (kt, kb) in enumerate(((4, 2), (3, 2), (1, 1))):
        A.rect(26, 5 + j, w - 26, 6 + j, BR[kt])
        A.rect(26, h - 8 + j, w - 26, h - 7 + j, BR[kb + (1 if j == 0 else 0)])
        A.rect(5 + j, 26, 6 + j, h - 26, BR[kt])
        A.rect(w - 8 + j, 26, w - 7 + j, h - 26, BR[kb + (1 if j == 0 else 0)])
    A.nosh[:] = False
    for sx, sy in ((0, 0), (1, 0), (0, 1), (1, 1)):                             # kulmarauta: kaksi viistopäistä haaraa ja nasta
        B = Art(w, h)
        for y in range(26):
            for x in range(26):
                for u, v in ((x, y), (y, x)):
                    if 3 <= v < 11 and 3 <= u < 25 - abs(v - 6.5) * 1.2:
                        B.px(w - 1 - x if sx else x, h - 1 - y if sy else y, BR[3])
        o = B.on
        up, dn = o & ~np.roll(o, 1, 0), o & ~np.roll(o, -1, 0)
        lf, rt = o & ~np.roll(o, 1, 1), o & ~np.roll(o, -1, 1)
        for m, k in ((dn, 1), (rt, 1), (up, 5), (lf, 4)):
            B.c[m] = BR[k]
        for m, k, d in ((dn, 2, (-1, 0)), (rt, 2, (0, -1)), (up, 4, (1, 0)), (lf, 4, (0, 1))):
            q = np.roll(m, d, (0, 1)) & o & ~(up | dn | lf | rt)
            B.c[q] = BR[k]
        B.outline()
        B.sprite((w - 11) if sx else 5, (h - 11) if sy else 5, NAULA, {'k': BR[0], 'a': BR[5], 'b': BR[5], 'c': BR[3], 'd': BR[2]})
        A.c[B.on] = B.c[B.on]
        A.on |= B.on
    A.outline()
    A.save('kehys', (2, 2), 90)


# ---------- paperi, tuohi, rullat ----------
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


def sheet():
    on = old_mask('kartta')
    h, w = on.shape
    A = Art(w, h)
    A.on = on.copy()
    f = facets(w, h, 74, 21, 0.7)
    k = np.full((h, w), 5)
    k[f > 0.05] = 6
    k[f < -0.05] = 4
    d = edge_dist(on) + facets(w, h, 34, 5) * 14                               # tummunut reuna kulmikkaina portaina
    k[d < 15] = 3
    k[d < 8] = 2
    k[d < 3] = 1
    A.c[:] = np.where((k >= 4)[..., None], hexes('6b4a2c 6b4a2c 6b4a2c 6b4a2c cfae7c d3b381 d7b887')[k], PP[k])   # arkin tahkot erottuvat vain vähän
    for x in (round(w * 0.25), round(w * 0.5), round(w * 0.75)):              # taitteet
        A.c[:, x][on[:, x] & (d[:, x] > 8)] = PP[3]
        A.c[:, x + 1][on[:, x + 1] & (d[:, x + 1] > 8)] = PP[7]
    for i in range(210):                                                       # harvat syyt
        x, y, L = int(h2(i, 1, 4) * (w - 40)) + 14, int(h2(i, 2, 4) * (h - 40)) + 20, 3 + int(h2(i, 3, 4) * 6)
        if on[y, x:x + L].all() and d[y, x] > 15:
            A.c[y, x:x + L] = PP[np.maximum(k[y, x:x + L] - 1, 0)]
    A.save('kartta', None)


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
    for x in (10, 253):
        for y in (8, 115):
            A.sprite(x, y, NAULA, {'k': INK, 'a': BR[5], 'b': BR[4], 'c': BR[3], 'd': BR[1]})
    A.save('tuohi')


def roll():
    w, h = 40, 512
    A = Art(w, h)
    y0, y1 = 32, h - 32
    for end in (0, 1):                                                         # särmikkäät puunupit
        prof = [(0, 9), (5, 9), (6, 5), (10, 5), (12, 11), (17, 11), (22, 6), (26, 1.5)]
        P = [(20, (y0 - a) if end == 0 else (y1 + a), 0) for a, _ in prof]
        A.tube(P, [r for _, r in prof], WO, 6, 0)
    A.outline()
    # kahdeksankulmainen paperirulla: pystyt tahkot tasaisina väreinä, reunassa muutama painauma
    B = Art(w, h)
    nx = [3, 7, 14, 22, 28, 33, 37]
    tone = [4, 7, 6, 4, 3, 2]
    for i in range(6):
        B.rect(nx[i], y0, nx[i + 1], y1, PP[tone[i]])
    for q in range(16):                                                        # tahkojen taitteet elävät kolmioina
        i = 1 + int(h2(q, 1, 3) * 4)
        cy, L = y0 + 12 + int(h2(q, 2, 3) * (y1 - y0 - 40)), 8 + int(h2(q, 3, 3) * 12)
        for e in range(-L, L):
            ww = round((1 - abs(e) / L) * 3)
            B.c[cy + e, nx[i]:nx[i] + ww] = PP[tone[i - 1] if h2(q, 4, 3) > 0.4 else max(0, tone[i] - 1)]
    x = 21                                                                     # paperin irtoreuna
    for y in range(y0, y1):
        if y % 23 == 0:
            x = 20 + int(h2(y, 1, 7) * 4)
        B.c[y, x] = PP[1]
        B.c[y, x - 1] = PP[7]
    B.c[y0:y0 + 2, 3:37] = PP[2]
    B.c[y1 - 2:y1, 3:37] = PP[1]
    B.outline()
    A.c[B.on] = B.c[B.on]
    A.on |= B.on
    A.save('rulla', None)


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


# ---------- rakennuspalat piirroksina (valikon 3D-näkymä pois päältä) ----------
PUU = hexes('4a250e 6b3a16 8d5421 ab6d2c c48a42 dcab66')
HONKA = hexes('2a120a 43200f 5c2f18 754022 8c5330 a86f48')
RAUTA = hexes('1d1a19 332f2c 4c4742 6b655d 8d867b')
TURVE = hexes('2f3f1b 41561f 577026 708a34 8fa64a')
OLKI = hexes('7a5a22 a37c32 c69c46 dfbd68')
VILLA = hexes('8d8468 b3aa8b d2cbb0 e9e4cf')
LIEKKI = hexes('8e2410 cf4a14 f0882a ffc852 fff0b0')
S2 = 72                                                                        # ruudun koko taidepikseleinä


def log(A, x0, y0, x1, y1, ramp, up=False, ends=True, seed=0):
    """Hirsi: kuusi tasaista kaistaa valosta varjoon, pari syytä ja vaaleat päät."""
    n = (x1 - x0) if up else (y1 - y0)
    L = (y1 - y0) if up else (x1 - x0)
    for i in range(n):
        t = i / max(1, n - 1)
        k = [3, 4, 4, 3, 2, 2, 1, 0][min(7, int(t * 8))]
        if up:
            A.rect(x0 + i, y0, x0 + i + 1, y1, ramp[k])
        else:
            A.rect(x0, y0 + i, x1, y0 + i + 1, ramp[k])
        for q in range(2):                                                     # syyt
            if h2(i, q, seed) > 0.62 and 0 < i < n - 1:
                a = int(h2(i, q, seed + 1) * L * 0.7) + 3
                b = min(L - 3, a + 5 + int(h2(i, q, seed + 2) * L * 0.25))
                c = ramp[max(0, k - 1)]
                A.rect(*((x0 + i, y0 + a, x0 + i + 1, y0 + b) if up else (x0 + a, y0 + i, x0 + b, y0 + i + 1)), c)
    if ends and up:
        A.rect(x0, y0, x1, y0 + 3, ramp[5])
        A.rect(x0, y0 + 3, x1, y0 + 4, ramp[1])
    elif ends:
        A.rect(x1 - 4, y0, x1, y1, ramp[5])
        A.rect(x1 - 5, y0, x1 - 4, y1, ramp[1])
        A.rect(x1 - 3, y0 + 2, x1 - 1, y1 - 2, ramp[4])


def board(A, x0, y0, x1, y1, ramp, up=False, k=3, seed=0):
    """Lankku: tasainen pinta, vaalea yläsärmä, tumma alasärmä ja muutama syy."""
    A.rect(x0, y0, x1, y1, ramp[k])
    for q in range(3):
        if up:
            x, y, n = x0 + 2 + int(h2(q, 1, seed) * max(1, x1 - x0 - 4)), y0 + 2 + int(h2(q, 2, seed) * (y1 - y0) * 0.6), 5 + int(h2(q, 3, seed) * (y1 - y0) * 0.3)
            A.rect(x, y, x + 1, min(y + n, y1 - 2), ramp[k - 1])
        else:
            x, y, n = x0 + 2 + int(h2(q, 1, seed) * (x1 - x0) * 0.6), y0 + 2 + int(h2(q, 2, seed) * max(1, y1 - y0 - 4)), 5 + int(h2(q, 3, seed) * (x1 - x0) * 0.3)
            A.rect(x, y, min(x + n, x1 - 2), y + 1, ramp[k - 1])
    A.rect(x0, y0, x1, y0 + 1, ramp[min(k + 1, 5)])
    A.rect(x0, y0, x0 + 1, y1, ramp[min(k + 1, 5)])
    A.rect(x0, y1 - 1, x1, y1, ramp[k - 2])
    A.rect(x1 - 1, y0, x1, y1, ramp[k - 2])


def stone2(A, x0, y0, x1, y1, seed):
    """Ladottu kivi: viistetyt kulmat ja kolme tahkoa."""
    k = 3 + int(h2(x0, y0, seed) * 2.2)
    for y in range(y0, y1):
        for x in range(x0, x1):
            l, r, t, b = x - x0, x1 - 1 - x, y - y0, y1 - 1 - y
            if min(l, r) + min(t, b) < 1:
                continue
            A.px(x, y, KI[min(6, k + 1) if t < 2 or l < 1 else k - 2 if b < 2 or r < 1 else k - (1 if (x - x0) * 0.9 + (y - y0) > (x1 - x0) * 0.95 else 0)])


def wall(A, x0, y0, x1, y1, rows, cols, seed):
    A.rect(x0, y0, x1, y1, KI[0])
    hh = (y1 - y0) / rows
    for j in range(rows):
        e = [x0] + [round(x0 + (i + (0.5 if j % 2 else 0)) * (x1 - x0) / cols + (h2(i, j, seed) - 0.5) * 4) for i in range(1 - j % 2, cols)] + [x1]
        for i in range(len(e) - 1):
            stone2(A, e[i], round(y0 + j * hh), e[i + 1] - (1 if i < len(e) - 2 else 0), round(y0 + (j + 1) * hh) - (1 if j < rows - 1 else 0), seed)


def p_seina(A, ramp, hole=None):
    for j in range(7):
        y = 9 + j * 8
        log(A, 7, y, 65, y + 8, ramp, seed=j * 7, ends=False)
        A.rect(7, y + 7, 65, y + 8, INK)
        for x in (12, 56):                                                     # ristinurkkien päät
            if j % 2 == 0:
                A.rect(x - 4, y, x + 4, y + 7, ramp[5])
                A.rect(x - 4, y + 6, x + 4, y + 7, ramp[2])
                A.rect(x - 2, y + 2, x + 2, y + 5, ramp[4])
                A.rect(x - 5, y, x - 4, y + 7, INK)
                A.rect(x + 4, y, x + 5, y + 7, INK)
    if hole:
        x0, y0, x1, y1 = hole
        A.rect(x0 - 4, y0 - 4, x1 + 4, y1 + 4, INK)
        for q in ((x0 - 3, y0 - 3, x1 + 3, y0), (x0 - 3, y1, x1 + 3, y1 + 3), (x0 - 3, y0, x0, y1), (x1, y0, x1 + 3, y1)):
            A.rect(*q, ramp[5] if q[1] < y0 or q[0] < x0 else ramp[3])
        A.rect(x0, y0, x1, y1, hexes('0f1418')[0])
        A.rect((x0 + x1) // 2 - 1, y0, (x0 + x1) // 2 + 1, y1, ramp[4])
        A.rect(x0, (y0 + y1) // 2 - 1, x1, (y0 + y1) // 2 + 1, ramp[4])


def piece2(name, A):
    if name == 'lattia':
        for j in range(4):
            y = 14 + j * 11
            cut = (27, 43, 21, 48)[j]
            board(A, 6, y, 6 + cut, y + 11, PUU, k=3 + (j == 2), seed=j)
            board(A, 6 + cut, y, 66, y + 11, PUU, k=3 + (j == 1), seed=j + 9)
    elif name == 'kivilattia':
        wall(A, 6, 14, 66, 58, 4, 4, 3)
    elif name == 'portaat':
        for i in range(4):
            x, y = 7 + i * 14, 48 - i * 12
            board(A, x, y + 5, x + 16 - 2 * (i == 3), 60, PUU, True, 2, i)
            board(A, x - 2 * (i > 0), y, 65 if i == 3 else x + 16, y + 6, PUU, k=4, seed=i + 5)
    elif name in ('pylvas', 'honkapylvas'):
        log(A, 27, 6, 45, 66, PUU if name == 'pylvas' else HONKA, True, seed=4)
    elif name in ('palkki', 'honkaorsi'):
        log(A, 5, 27, 67, 45, PUU if name == 'palkki' else HONKA, seed=5)
    elif name in ('seina', 'honkaseina'):
        p_seina(A, PUU if name == 'seina' else HONKA)
    elif name == 'ikkuna':
        p_seina(A, PUU, (26, 24, 46, 44))
    elif name == 'ovi':
        for i in range(4):
            board(A, 18 + i * 9, 7, 27 + i * 9, 65, PUU, True, 3 + (i % 2), i)
        for y in (15, 51):
            board(A, 18, y, 54, y + 7, PUU, k=2, seed=y)
            for x in (22, 31, 40, 49):
                A.px(x, y + 3, RAUTA[4])
        A.rect(46, 34, 50, 40, RAUTA[1])
        A.rect(46, 34, 49, 36, RAUTA[4])
    elif name == 'kiviseina':
        wall(A, 8, 8, 64, 64, 6, 3, 8)
    elif name in ('katto', 'harja'):
        top = (lambda x: 58 - (x - 6) * 0.72) if name == 'katto' else (lambda x: 18 + abs(x - 35.5) * 0.92)
        for x in range(5, 67):
            t = round(top(x))
            for y in range(t, 60):
                d = y - t
                A.px(x, y, TURVE[4 if d < 2 else 3 if d < 5 else 2 if d < 8 + h2(x // 3, 1, 2) * 3 else 0] if d < 12 else PUU[(3, 2)[(d // 8) % 2]] if (d % 8) else PUU[0])
        if name == 'harja':
            log(A, 30, 12, 42, 24, PUU, True, False)
            A.rect(32, 14, 40, 22, PUU[5])
            A.rect(34, 16, 38, 20, PUU[4])
    elif name == 'tyopenkki':
        for x in (13, 51):
            board(A, x, 32, x + 8, 62, PUU, True, 2, x)
        board(A, 13, 46, 59, 51, PUU, k=2, seed=3)
        board(A, 5, 24, 67, 33, PUU, k=4, seed=2)
        board(A, 32, 16, 52, 24, HONKA, k=4, seed=6)                           # höylä
        A.rect(40, 10, 44, 18, RAUTA[4])
        A.rect(44, 11, 45, 18, RAUTA[2])
    elif name == 'arkku':
        for j in range(3):
            board(A, 9, 30 + j * 10, 63, 40 + j * 10, PUU, k=3, seed=j)
        board(A, 7, 17, 65, 30, PUU, k=4, seed=7)
        for x in (15, 51):
            A.rect(x, 17, x + 6, 60, RAUTA[2])
            A.rect(x, 17, x + 1, 60, RAUTA[4])
            A.rect(x + 5, 17, x + 6, 60, RAUTA[0])
            for y in (22, 35, 54):
                A.rect(x + 2, y, x + 4, y + 2, RAUTA[4])
        A.rect(7, 29, 65, 31, INK)
        A.rect(31, 26, 41, 38, INK)
        A.rect(32, 27, 40, 37, BR[3])
        A.rect(32, 27, 40, 28, BR[5])
        A.rect(35, 31, 37, 35, BR[0])
    elif name == 'vuode':
        for x in (6, 59):
            board(A, x, 24 if x == 6 else 32, x + 7, 60, PUU, True, 3, x)
        board(A, 12, 44, 60, 54, PUU, k=3, seed=1)
        for j, k in enumerate((3, 3, 2, 2, 2, 2, 1, 1, 0)):
            A.rect(13, 35 + j, 59, 36 + j, OLKI[k])
        for q in range(16):
            x, y = 14 + int(h2(q, 1, 3) * 38), 36 + int(h2(q, 2, 3) * 7)
            A.rect(x, y, x + 4, y + 1, OLKI[1 if q % 2 else 3])
        for j, k in enumerate((3, 3, 3, 2, 2, 2, 1, 0)):
            A.rect(14 + (j == 0), 28 + j, 31 - (j == 0), 29 + j, VILLA[k])
    elif name == 'nuotio':
        for j, r in enumerate((2, 3, 4, 6, 7, 9, 10, 11, 12, 12, 13, 13, 13, 12, 12, 11, 10)):
            y = 10 + j * 2
            o = (0, 1, 1, 0, -1, -1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0)[j]
            for m, k in ((1, 0), (0.78, 1), (0.52, 2), (0.3, 3), (0.12, 4)):
                if m == 1 or j > (0, 3, 6, 9, 12)[k]:
                    A.rect(round(36 + o - r * m), y, round(36 + o + r * m), y + 2, LIEKKI[k])
        log(A, 17, 41, 55, 47, HONKA, seed=2)
        for x, y, a, b in ((8, 47, 12, 10), (19, 50, 13, 11), (31, 51, 13, 12), (43, 50, 12, 11), (54, 47, 11, 10)):
            A.rect(x - 1, y - 1, x + a + 1, y + b + 1, INK)
            stone2(A, x, y, x + a, y + b, x)
            for cx, cy in ((x - 1, y - 1), (x + a, y - 1), (x - 1, y + b), (x + a, y + b)):
                A.on[cy, cx] = False
    elif name == 'aita':
        for y in (27, 43):
            log(A, 4, y, 68, y + 6, PUU, seed=y, ends=False)
        A.outline()
        for x in (11, 33, 55):
            B = Art(A.w, A.h)
            log(B, x, 13, x + 7, 63, PUU, True, seed=x)
            B.on[13, x] = B.on[13, x + 6] = False
            B.outline()
            A.c[B.on] = B.c[B.on]
            A.on |= B.on


PALAT = ['lattia', 'kivilattia', 'portaat', 'pylvas', 'palkki', 'honkapylvas', 'honkaorsi', 'seina', 'honkaseina', 'ikkuna', 'ovi', 'kiviseina',
         'katto', 'harja', 'tyopenkki', 'arkku', 'vuode', 'nuotio', 'aita']    # sama järjestys kuin buildui.js:n KUVAT


def pieces2d():
    S = Art(S2 * len(PALAT), S2)
    for i, n in enumerate(PALAT):
        A = Art(S2, S2)
        piece2(n, A)
        A.outline()
        S.c[:, i * S2:(i + 1) * S2] = A.c
        S.on[:, i * S2:(i + 1) * S2] = A.on
    S.save('palat2d', (2, 3), 110)


JOBS = {k: (lambda k=k: panel(k)) for k in PANELS}
JOBS.update(nappi=buttons, pikku=bits, lokero=slots, kehys=frame, kartta=sheet, tuohi=bark, rulla=roll, seidat=stones, palat2d=pieces2d)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for f in sys.argv[1:] or JOBS:
        JOBS[f]()
