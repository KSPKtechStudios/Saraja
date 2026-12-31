"""Proseduraaliset tekstuurit (numpy + PIL). Kaikki toistuvat saumatta, paitsi kirjoitus."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

rng = np.random.default_rng(7)


def fnoise(n, beta=1.8, seed=0, lo=1, hi=None):
    """Saumaton 1/f-kohina 0..1."""
    r = np.random.default_rng(seed)
    f = np.fft.fft2(r.standard_normal((n, n)))
    k = np.hypot(np.fft.fftfreq(n)[:, None] * n, np.fft.fftfreq(n)[None] * n)
    k[0, 0] = 1
    a = k ** (-beta)
    a[k < lo] = 0
    if hi:
        a[k > hi] = 0
    x = np.fft.ifft2(f * a).real
    x = (x - x.mean()) / x.std()
    return np.clip(0.5 + x * 0.2, 0, 1)


def save(path, a):
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(path)


def wallpaper(n=1024):
    # 1.06 m x 1.06 m: kaksi 53 cm vuotaa
    y, x = np.mgrid[0:n, 0:n] / n
    col = np.ones((n, n, 3)) * np.array([0.80, 0.70, 0.385])
    s = (x * 8) % 1.0                       # 8 raitaa
    stripe = ((s > 0.44) & (s < 0.56)).astype(float)
    edge = (np.abs(s - 0.40) < 0.012) | (np.abs(s - 0.60) < 0.012)
    # salmiakkikuvio raitojen välissä, joka toinen sarake limittäin
    c = np.floor(x * 8 + 0.5)
    u = ((x * 8 + 0.5) % 1.0) - 0.5
    v = ((y * 10 + 0.5 * (c % 2)) % 1.0) - 0.5
    d = np.abs(u) * 1.9 + np.abs(v) * 1.35
    dia = ((d < 0.40) & (d > 0.27)).astype(float) + (d < 0.11)
    m = 1 - 0.13 * dia - 0.16 * edge + 0.05 * stripe
    fib = fnoise(n, 0.5, 3, 20)
    m *= 0.95 + 0.10 * fib
    seam = np.exp(-((((x * 2) % 1.0) - 0.004) / 0.004) ** 2)
    m *= 1 - 0.28 * seam
    col = col * m[..., None]
    col[..., 2] -= 0.05 * dia
    return col


def carpet(n=1024):
    a = fnoise(n, 0.25, 11, 30)
    b = fnoise(n, 1.4, 12, 2)
    base = np.array([0.57, 0.49, 0.29])
    m = 0.50 + 0.75 * a + 0.28 * (b - 0.5)
    return base * m[..., None]


def ceiling(n=1024):
    # 2.4 m = 4x4 levyä
    y, x = np.mgrid[0:n, 0:n] / n
    fx, fy = (x * 4) % 1, (y * 4) % 1
    e = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy))
    m = np.ones((n, n)) * 0.80
    spots = fnoise(n, 0.35, 21, 40)
    m -= 0.35 * (spots > 0.735)
    tone = np.random.default_rng(5).uniform(-0.05, 0.04, (4, 4))
    m += tone[(y * 4).astype(int), (x * 4).astype(int)]
    m = np.where(e < 0.032, 0.40, m)
    m = np.where(e < 0.020, 0.88, m)
    return m[..., None] * np.array([1.0, 0.965, 0.84])


def panel(w=128, h=256):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    x /= w; y /= h
    t = sum(np.exp(-((x - c) / 0.10) ** 2) for c in (0.27, 0.73))
    t *= np.clip(np.minimum(y, 1 - y) / 0.05, 0.45, 1)
    v = 0.62 + 0.5 * t
    v *= 0.94 + 0.06 * np.sin(x * w * 1.6) * np.sin(y * h * 1.6)
    e = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y) * 2)
    v = np.where(e < 0.035, 0.18, v)
    return np.repeat((v / 1.15)[..., None], 3, 2)


def concrete(n=1024):
    a = fnoise(n, 1.3, 31, 1); b = fnoise(n, 0.4, 32, 40)
    return (0.36 + 0.13 * a + 0.20 * (b - .5))[..., None] * np.array([1, .97, .92])


def wood(n=512):
    # pystysyyt: kohina venytetty y-suunnassa
    g = fnoise(n, .9, 51, 6)
    a = g[np.linspace(0, n / 16, n, endpoint=False).astype(int) % n]
    a = (a + np.roll(a, 1, 1)) / 2
    return (0.40 + 0.45 * a)[..., None] * np.array([1, .72, .43])


def grime(n=1024):
    a = fnoise(n, 1.7, 41, 1); b = fnoise(n, 1.35, 42, 2)
    spots = np.clip((fnoise(n, 1.9, 43, 2) - 0.66) * 7, 0, 1)
    rim = np.exp(-((fnoise(n, 1.9, 43, 2) - 0.68) / 0.018) ** 2)
    return np.stack([a, b, np.clip(spots * 0.6 + rim * 0.55, 0, 1)], -1)


GLYPH = {  # käsin piirretyt viivat, 0..1
    'A': [[(0, 0), (.45, 1), (.95, 0)], [(.2, .38), (.8, .42)]],
    'L': [[(.05, 1), (.0, 0), (.8, .04)]],
    'P': [[(.05, 0), (.05, 1), (.6, .95), (.75, .72), (.55, .5), (.05, .46)]],
    'Y': [[(0, 1), (.42, .5)], [(.9, 1), (.42, .5), (.35, 0)]],
    'S': [[(.8, .9), (.4, 1), (.05, .78), (.35, .53), (.75, .32), (.5, .02), (0, .1)]],
    'H': [[(.05, 1), (.0, 0)], [(.8, 1), (.78, 0)], [(0, .5), (.8, .46)]],
    'D': [[(.05, 0), (.08, 1), (.6, .8), (.8, .45), (.5, .06), (.0, 0)]],
}


def scrawl(w=1024, h=512):
    im = Image.new('L', (w, h), 0); d = ImageDraw.Draw(im)
    r = np.random.default_rng(4)
    for row, word in enumerate(['ÄLÄ', 'PYSÄHDY']):
        cw = 118; adv = 0.0; x0 = 60 + row * 25; y0 = 215 + row * 220
        for i, ch in enumerate(word):
            g = {'Ä': 'A'}.get(ch, ch)
            ox = x0 + adv * cw * 1.08 + r.uniform(-8, 8); adv += .80 if ch == 'L' else 1.0; oy = y0 + r.uniform(-14, 14)
            sc = r.uniform(.9, 1.12)
            for st in GLYPH[g]:
                for rep in range(3):
                    p = [(ox + px * cw * .78 * sc + r.uniform(-5, 5), oy - py * 150 * sc + r.uniform(-5, 5)) for px, py in st]
                    d.line(p, fill=int(r.uniform(150, 235)), width=int(r.integers(5, 10)), joint='curve')
            if ch == 'Ä':
                for k in (.25, .68):
                    cx, cy = ox + k * cw * .8, oy - 178
                    d.line([(cx, cy - 9), (cx + 4, cy + 10)], fill=230, width=11)
    # valumia
    a = np.asarray(im).astype(float) / 255
    for _ in range(9):
        ys, xs = np.nonzero(a > .7); k = r.integers(len(ys)); L = int(r.integers(30, 110))
        yy, xx = ys[k], xs[k]
        a[yy:yy + L, xx:xx + 3] = np.maximum(a[yy:yy + L, xx:xx + 3], np.linspace(.8, .2, len(a[yy:yy + L]))[:, None])
    im = Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.3))
    a = np.asarray(im) / 255 * (0.65 + 0.5 * fnoise(1024, .6, 9, 10)[:h, :w])
    return np.clip(a, 0, 1)


def make_all(d):
    os.makedirs(d, exist_ok=True)
    for name in ('wallpaper', 'carpet', 'ceiling', 'panel', 'concrete', 'wood', 'grime', 'scrawl'):
        p = os.path.join(d, name + '.png')
        save(p, globals()[name]())
