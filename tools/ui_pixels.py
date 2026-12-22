"""Käyttöliittymän renderöinneistä pikselitaidetta: tools/blender/make_ui.py:n kuvat -> assets/ui/*.webp (häviötön).

Ajo:  python tools/ui_pixels.py <renderöintien kansio> [nimi ...]     (S = lähteen kuvapisteet / yksikkö, oletus 4)

Realistinen renderöinti on vain pohja (muoto ja valo). Tässä se saa pelin ilmeen:
  - karkea ruudukko: K = 2 taidepikseliä käyttöliittymän yksikköä kohden
  - rajattu paletti: joka aineella oma käsin valittu portaikko, ei rasterointia
  - yksinäiset pikselit siivotaan, jotta pinnat ovat selkeitä laikkuja
  - kova läpinäkyvyys, tumma ääriviiva ja porrastettu varjo
"""
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.environ.get('OUT', os.path.join(ROOT, 'assets', 'ui'))
S = float(os.environ.get('S', 4))
K = float(os.environ.get('K', 2))


def hexes(t):
    return np.array([[int(h[i:i + 2], 16) for i in (0, 2, 4)] for h in t.split()], float)


R = {   # portaikot tummasta vaaleaan (sRGB)
    'pronssi': hexes('1c0f0a 3a2114 5e3819 865423 ad7630 d19d4a efc974 fff0b8'),
    'villa': hexes('0d0a0b 120e0f 171213 1c1616 211a19 261e1c 2c2320 332824'),
    'puna': hexes('2a0d0c 4d1613 74241b 9a3a28'),
    'luu': hexes('6e5a42 a08a66 cdb88c efdfb4'),
    'patina': hexes('0b0908 14100e 1d1714 28201b 362b23 493a2d'),
    'puu': hexes('1a0d09 311a10 4d2a18 6e3f23 8f5930'),
    'paperi': hexes('3d2716 65452a 8a6640 a98456 c29e6c d3b381 dfc393 ead2a6 f3e0b8'),
    'tuohi': hexes('3f2616 6b4428 8f613a ab7c4d c19564 d1a977 dfbc8b'),
    'kivi': hexes('17171a 2a2a2c 414140 5c5b57 7a7871 9a978c bbb7a6'),
    'sammal': hexes('232c14 3a4a1f 56692c 758a40'),
    'punamulta': hexes('4a130b 7e2212 b03a1d d65c30'),
}
USE = {
    'valmistus': 'pronssi villa puna luu', 'nappi0': 'pronssi', 'nappi1': 'pronssi', 'nappi2': 'patina', 'lokero': 'patina pronssi',
    'solki': 'pronssi', 'risti': 'pronssi', 'niitti': 'pronssi', 'reika': 'patina', 'pikku0': 'patina', 'pikku1': 'patina pronssi',
    'kehys': 'pronssi', 'tuohi': 'tuohi pronssi', 'kartta': 'paperi', 'rulla': 'paperi puu pronssi', 'seidat': 'kivi sammal punamulta',
}
for q in ('reppu', 'iso', 'palat', 'tiedot', 'arkku', 'arkkureppu', 'merkki'):
    USE[q] = USE['valmistus']


def lin(c):
    c = c / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def oklab(rgb):
    r = lin(rgb)
    m = np.cbrt(r @ np.array([[0.4122214708, 0.2119034982, 0.0883024619], [0.5363325363, 0.6806995451, 0.2817188376], [0.0514459929, 0.1073969566, 0.6299787005]]))
    return m @ np.array([[0.2104542553, 1.9779984951, 0.0259040371], [0.7936177850, -2.4285922050, 0.7827717662], [-0.0040720468, 0.4505937099, -0.8086757660]])


def shift(a, dx, dy, fill=0):
    b = np.full_like(a, fill)
    h, w = a.shape[:2]
    b[max(dy, 0):h + min(dy, 0), max(dx, 0):w + min(dx, 0)] = a[max(-dy, 0):h + min(-dy, 0), max(-dx, 0):w + min(-dx, 0)]
    return b


# lautanauha suoraan pikseleinä: joka rivi on yksi kudontalauta, joka pisto 2 x 1 pikseliä
KUVIO = ['KKKKKKKKKKKK', 'LL..LL..LL..', '............', 'L..LLL..L...', '..LLKLL...L.', '.LLKKKLL.LLL', 'LLKKLKKLL.L.', 'LKKLLLKKL...',
         'LLKKLKKLL.L.', '.LLKKKLL.LLL', '..LLKLL...L.', 'L..LLL..L...', '............', 'LL..LL..LL..', 'KKKKKKKKKKKK']


def band(w, seed):
    h = len(KUVIO)
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w, 3))
    for y in range(h):
        for x in range(w):
            q = (x + (y & 1)) // 2
            c = KUVIO[y][q % 12]
            t = 0 if (x + (y & 1)) % 2 else 1                             # piston valoisa ja varjoisa pää
            t += (y > h - 4) * -1
            ramp = {'L': R['luu'], '.': R['puna'], 'K': R['villa'][[0, 2, 4, 5]]}[c]
            lv = 1 + t + (1 if hashv(q, y, seed) > 0.86 else 0)
            out[y, x] = ramp[int(np.clip(lv, 0, 3))]
    return out


def hashv(i, j, s):
    v = np.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453
    return v - np.floor(v)


PANELS = {   # sama taulukko kuin make_ui.py: (leveys, korkeus, nauhojen y)
    'valmistus': (120, 196, (104,)), 'reppu': (120, 196, (96,)), 'iso': (400, 190, ()), 'palat': (288, 196, (163,)),
    'tiedot': (142, 196, ()), 'arkku': (164, 80, ()), 'arkkureppu': (164, 104, ()), 'merkki': (124, 116, ()),
}
FLAT = {'nappi0': (5.4, 5.2, 0.22), 'nappi1': (5.4, 5.2, 0.2), 'nappi2': (5.4, 5.2, 0.25), 'pikku0': (4, 3.6, 0.2), 'pikku1': (4, 3.6, 0.2), 'lokero': (3.4, 3.4, -0.18)}   # marginaalit yksikköinä, liuku
CLEAN = {'nappi0': 5, 'nappi1': 5, 'nappi2': 5, 'lokero': 4, 'pikku0': 4, 'pikku1': 4, 'kartta': 3, 'rulla': 3, 'tuohi': 2, 'seidat': 2}


def cloth(C, name, solid):
    """Villa: renderöinnin poimut pehmennettynä valona, päällä toimikkaan vinot langat. Palauttaa värin ja maskin."""
    h, w = C.shape[:2]
    lum = C.max(-1)
    sat = lum - C.min(-1)
    W_, H_, bands = PANELS[name]
    x0, y0 = int(12 * K), int(14 * K)
    m = solid & (lum < 62) & (sat < 20)
    m[:y0 - 1] = False
    m[y0 + int(H_ * K) + 2:] = False
    g = np.where(m, lum, 0)
    n = m.astype(float)
    r = 7
    ker = np.exp(-(np.arange(-3 * r, 3 * r + 1) / r) ** 2 / 2)
    for ax in (0, 1, 0, 1):
        g = np.apply_along_axis(lambda v: np.convolve(v, ker, 'same'), ax, g)
        n = np.apply_along_axis(lambda v: np.convolve(v, ker, 'same'), ax, n)
    sm = g / np.maximum(n, 1e-3)
    lo, hi = np.percentile(sm[m], [2, 98])
    t = (sm - lo) / max(hi - lo, 1)
    # poimut: vaakasuuntainen vaihtelu erikseen, jotta pystyraidat näkyvät koko matkalta
    Y, X = np.mgrid[0:h, 0:w]
    row = np.where(m, sm, np.nan)
    with np.errstate(all='ignore'):
        import warnings
        warnings.simplefilter('ignore')
        fold = np.nan_to_num(sm - np.nanmean(row, 1, keepdims=True))
    fold = fold / (np.abs(fold[m]).max() + 1e-6)
    v = 2.2 + (1.5 if W_ > 200 else 2.0) * t + 0.9 * fold                    # isossa paneelissa rauhallisemmat poimut
    tw = (X + Y) % 4
    v = v + np.where(tw == 0, 0.34, np.where(tw == 2, -0.30, 0.0))
    e = np.minimum(np.minimum(X - x0, x0 + W_ * K - 1 - X), y0 + H_ * K - 1 - Y)   # reunat tummuvat
    v = v - 1.2 * np.exp(-np.maximum(e, 0) / 3.0)
    d = Y - y0
    v = v - 2.2 * np.exp(-np.maximum(d, 0) / 5.0)                          # tangon varjo
    for b in bands:
        q = Y - (y0 + b * K + 17)
        v = v - 2.0 * np.exp(-np.maximum(q, 0) / 1.6) * (q >= 0)
    return R['villa'][np.clip(np.round(v), 0, 7).astype(int)], m


N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))


def pixels(name):
    im = Image.open(os.path.join(SRC, name + '.webp')).convert('RGBA')
    src = S if name not in ('kartta', 'rulla') else min(S, 4)
    w, h = round(im.width * K / src), round(im.height * K / src)
    a = np.asarray(im, float)
    al = a[..., 3:] / 255
    pre = np.concatenate([a[..., :3] * al, al * 255], -1)                # pienennys esikerrotuilla väreillä
    pre = np.stack([np.asarray(Image.fromarray(pre[..., c].astype(np.float32)).resize((w, h), Image.BOX)) for c in range(4)], -1)
    A = pre[..., 3] / 255
    C = pre[..., :3] / np.maximum(A, 1e-3)[..., None]
    lum = C.max(-1)
    # varjo = lähes musta ja osittain läpinäkyvä
    solid = (A > 0.5) & ~((lum < 7) & (A < 0.985))
    if name == 'rulla':                                                   # rullan kylki suoraksi: reunasarake joko on tai ei ole
        body = slice(34, h - 34)
        solid[body] = solid[body].mean(0) > 0.5
    if name == 'seidat':                                                  # naapuriruudun varjo ei saa näkyä kiven ruudussa
        A = np.where(solid, A, 0)
        for dx, dy, v in ((2, 2, 0.4), (3, 4, 0.4), (1, 1, 0.7), (2, 3, 0.7)):
            A = np.maximum(A, np.where(~solid & shift(solid, dx, dy, False), v, 0))
    shadow = ~solid
    # tasaiset pinnat (painikkeen ja lokeron pohja): kohina pois, valo ylhäältä alas kolmena portaana
    if name in FLAT:
        mx, my, amp = FLAT[name]
        cells = 7 if name == 'lokero' else 1
        for c in range(cells):
            cw = w / cells
            a0, a1, b0, b1 = round(c * cw + mx * K), round((c + 1) * cw - mx * K), round(my * K), h - round((my + (0.6 if cells == 1 else 0)) * K)
            q = C[b0:b1, a0:a1]
            sm = np.pad(q, ((3, 3), (3, 3), (0, 0)), 'edge')
            sm = sum(sm[3 + dy:3 + dy + q.shape[0], 3 + dx:3 + dx + q.shape[1]] for dy in range(-3, 4) for dx in range(-3, 4)) / 49
            t = np.linspace(1, -1, q.shape[0])[:, None, None]
            med = np.median(sm, (0, 1))
            C[b0:b1, a0:a1] = (med + (sm - med) * 0.9) * (1 + amp * t)
    # terävöitys: yksityiskohdat eivät saa puuroutua
    P = np.pad(C * solid[..., None], ((1, 1), (1, 1), (0, 0)), 'edge')
    W_ = np.pad(solid.astype(float), 1, 'edge')
    blur = sum(P[1 + dy:h + 1 + dy, 1 + dx:w + 1 + dx] for dx, dy in N4) / np.maximum(sum(W_[1 + dy:h + 1 + dy, 1 + dx:w + 1 + dx] for dx, dy in N4), 1)[..., None]
    k = np.where(lum > 48, 0.55, 0.0)[..., None]                          # tummaa villaa ei terävöitetä kohinaksi
    C = np.clip(C + (C - blur) * k, 0, 255)
    ramps = USE[name].split()
    pal = np.concatenate([R[r] for r in ramps])
    lab = oklab(C.reshape(-1, 3))
    pl = oklab(pal)
    wt = np.array([1.0, 2.2, 2.2])                                       # sävy ratkaisee aineen, kirkkaus portaan
    d = (((lab[:, None] - pl[None]) * wt) ** 2).sum(-1)
    idx = d.argmin(1).reshape(h, w)
    # siivous: pikseli, jolla ei ole yhtään samanväristä naapuria, ottaa naapurien yleisimmän värin (vain pienet erot)
    for it in range(CLEAN.get(name, 2)):
        nb = np.stack([shift(idx, dx, dy, -1) for dx, dy in N4 + ((1, 1), (-1, 1), (1, -1), (-1, -1))], 0)
        same = (nb == idx).sum(0)
        cnt = np.stack([(nb == nb[i]).sum(0) * (nb[i] >= 0) for i in range(8)], 0)
        best = np.take_along_axis(nb, cnt.argmax(0)[None], 0)[0]
        near = np.abs(pal[idx] - pal[np.maximum(best, 0)]).sum(-1) < 46
        idx = np.where((same <= (1 if it < 2 else 3)) & near & (best >= 0), best, idx)
    out = np.zeros((h, w, 4), np.uint8)
    out[..., :3] = pal[idx]
    if name in PANELS:
        cc, cm = cloth(C, name, solid)
        out[cm, :3] = cc[cm]
        W_, H_, bands = PANELS[name]
        for b in bands:
            y, x = int(round((14 + b) * K)), int(12 * K)
            bb = band(int(W_ * K), len(name))
            out[y + 1:y + 16, x:x + bb.shape[1], :3] = bb
            solid[y + 1:y + 16, x:x + bb.shape[1]] = True
            shadow = ~solid
    out[..., 3] = 255
    out[~solid] = 0
    sa = np.where(shadow, A, 0)
    lv = np.where(sa > 0.62, 150, np.where(sa > 0.34, 92, np.where(sa > 0.14, 40, 0)))
    out[shadow, 3] = lv[shadow]
    out[shadow, :3] = (8, 5, 5)
    # ääriviiva: läpinäkyvä pikseli kiinteän vieressä tummuu
    if name not in ('kartta',):
        edge = np.zeros_like(solid)
        for dx, dy in N4:
            edge |= shift(solid, dx, dy, False)
        out[edge & ~solid] = (12, 7, 6, 255)
    f = os.path.join(OUT, name + '.webp')
    Image.fromarray(out).save(f, lossless=True, quality=100, method=6)
    print(name, (w, h), len(np.unique(idx[solid])), 'väriä', os.path.getsize(f), 'tavua')


if __name__ == '__main__':
    SRC = sys.argv[1]
    os.makedirs(OUT, exist_ok=True)
    for f in sys.argv[2:] or sorted(q[:-5] for q in os.listdir(SRC) if q.endswith('.webp')):
        pixels(f)
