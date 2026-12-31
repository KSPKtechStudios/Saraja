"""Lineaariset EXR-ruudut -> 1990-luvun videokamera + kulunut VHS-nauha (PAL).
   python vhs.py ruudut_kansio aani.wav ulos.mp4 [alku loppu]     tai  ... --still n ulos.png"""
import os, sys, subprocess, math
import numpy as np, cv2, OpenEXR
from multiprocessing import Pool
import edit as E, timeline as T
cv2.setNumThreads(1)
W, H = 720, 576
FR = sys.argv[1]
gauss = lambda a, sx, sy=0: cv2.GaussianBlur(a, (0, 0), sigmaX=max(sx, .01), sigmaY=max(sy, .01), borderType=cv2.BORDER_REPLICATE)


def load(i):
    d = 0
    while True:                                     # esikatselussa lähin valmis ruutu
        p = f'{FR}/{i - d:05d}.exr'
        if os.path.exists(p): break
        d += 1
        if d > int(os.environ.get('GAPMAX', 60)): return np.zeros((420, 560, 3), np.float32)
    return np.nan_to_num(np.ascontiguousarray(OpenEXR.File(p).channels()['RGB'].pixels, np.float32))


def meter(i):
    a = cv2.resize(load(i), (56, 42), interpolation=cv2.INTER_AREA).max(2)
    return float(np.mean(np.minimum(a[8:], .6)))


# ---- kuvaruututekstit, 5x7 pikselifontti
F = {'0': '0E11131519110E', '1': '040C040404040E', '2': '0E11010204081F', '3': '1F02040201110E', '4': '02060A121F0202', '5': '1F101E0101110E',
     '6': '0608101E11110E', '7': '1F010204080808', '8': '0E11110E11110E', '9': '0E11110F01020C', ':': '000C0C000C0C00', '.': '00000000000C0C',
     '-': '0000001F000000', ' ': '00000000000000', 'P': '1E11111E101010', 'L': '1010101010101F', 'A': '0E11111F111111', 'Y': '1111110A040404',
     'S': '0F10100E01011E', 'T': '1F040404040404', 'O': '0E11111111110E', '>': '10181C1E1C1810', '#': '1F1F1F1F1F1F1F'}


def text(s, sx=3, sy=4):
    a = np.concatenate([np.pad(np.array([[int(F[c][2 * r:2 * r + 2], 16) >> (4 - k) & 1 for k in range(5)] for r in range(7)], np.float32), ((1, 1), (0, 1))) for c in s], 1)
    return np.kron(np.pad(a, ((0, 0), (1, 0))), np.ones((sy, sx), np.float32))


def osd(img, s, x, y, col=(.93, .93, .88), sx=3, sy=4):
    m = text(s, sx, sy); h, w = m.shape
    if x < 0: x += W - w
    if y < 0: y += H - h
    sh = cv2.dilate(m, np.ones((3, 5), np.uint8)); r = img[y:y + h, x:x + w]
    r *= 1 - .75 * sh[..., None]; r += m[..., None] * (np.array(col, np.float32) - r * m[..., None]) * .95


def pulse(t, a, b, r=.15):                          # 0..1 pehmeillä reunoilla
    return float(np.clip(min((t - a) / r, (b - t) / r), 0, 1))


# (alku, loppu, voimakkuus) takahuoneiden ajassa: nauha häiriintyy, kun olento on lähellä
TRACK = [(.0, .7, .9), (8.9, 9.25, .25), (19.6, 20.1, .3), (27.15, 27.6, .5), (40.2, 41.7, .45), (43.2, 44.9, .5), (48.0, 48.4, .5),
         (53.1, 54.3, .8), (55.5, 56.3, .8), (58.8, 59.05, .9), (60.75, 61.05, 1.), (62.65, 62.95, 1.), (63.15, 63.35, .6), (63.9, 65, .75)]
FOCUS = [(35.9, 38.75, 2.6), (24.1, 25.3, 1.6), (56.1, 57.6, 2.4), (63.2, 64.9, 1.5), (6.0, 7.3, 1.5)]
_r = np.random.default_rng(77)
WOB = cv2.GaussianBlur(_r.standard_normal((E.TOTAL + 8, H)).astype(np.float32), (0, 0), sigmaX=38, sigmaY=1.1); WOB /= WOB.std()

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
u, v = (xx + .5) / W * 2 - 1, (yy + .5) / H * 2 - 1
r2 = u * u + v * v * .56
kd = 1 + .055 * r2 - .055
MX, MY = u * kd, v * kd
VIG = (1 - .20 * np.clip(r2, 0, 2) ** 1.3)[..., None]


def camera(i, gain, blur, rng, gn):
    a = load(i); h, w = a.shape[:2]
    a = cv2.remap(a, (MX + 1) / 2 * w - .5, (MY + 1) / 2 * h - .5, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    a = np.maximum(a, 0) * gain * VIG
    if blur > .1: a = gauss(a, blur * 1.2, blur)
    hi = np.maximum(a - .9, 0); hi = np.minimum(hi, 5)
    s = cv2.resize(hi, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    a = a + cv2.resize(gauss(s, 3.2, 3.2) * .10 + gauss(s, 13, 13) * .06, (W, H)) + s.mean(0, keepdims=True).repeat(W // 180, 1)[:, :W] * .012
    a *= np.array([1.02, 1.0, .93], np.float32)      # valkotasapaino hieman pielessä
    a = 1 - np.exp(-1.25 * a)                        # CCD:n polvi
    a = np.clip(a, 0, 1) ** (1 / 2.15)
    a = np.clip(a * 1.10 - .035, 0, 1)
    return a + gauss(rng.standard_normal((H, W, 1)).astype(np.float32), .8, .5)[..., None] * (.010 + .030 * gn)


def snow(rng, k=1.0):
    a = gauss(rng.random((H, W)).astype(np.float32), 1.6, .01); a = (a - a.mean()) / a.std() * .24 + .36
    return np.repeat(np.clip(a * k, 0, 1)[..., None], 3, 2)


def tape(rgb, n, rng, tr, noise=1.0):
    """VHS-signaali: Y ~3 MHz, C ~0,5 MHz, aikapohjan huojunta, päänvaihto, dropoutit, tracking."""
    y = rgb @ np.array([.299, .587, .114], np.float32); cb = (rgb[..., 2] - y) * .564; cr = (rgb[..., 0] - y) * .713
    y = gauss(y, 1.25); y = y + .85 * (y - gauss(y, 2.6)); y += .10 * (np.roll(y, 5, 1) - np.roll(gauss(y, 3), 5, 1)) * -1
    cb, cr = (np.roll(gauss(c, 6.5, 1.6), (3, 5), (0, 1)) for c in (cb, cr))
    g = lambda sx, sy: (lambda q: q / q.std())(gauss(rng.standard_normal((H, W)).astype(np.float32), sx, sy))
    y += g(1.1, .35) * .021 * noise; cb += g(16, .8) * .013 * noise; cr += g(16, .8) * .015 * noise
    ln = np.arange(H, dtype=np.float32)
    sh = WOB[n] * (.75 + 2.2 * tr) + rng.standard_normal(H).astype(np.float32) * (.22 + .8 * tr)
    sh += 9 * np.exp(-ln / 9) * math.sin(n * .37) * (.35 + tr)            # yläreunan taipuma
    hs = H - 11 + int(rng.integers(-1, 2)); k = np.clip(ln - hs, 0, None)  # päänvaihtokohta
    sh += np.where(ln >= hs, 26 + k * 3.5 + rng.standard_normal(H) * 5, 0)
    sn = np.where(ln >= hs, .30, 0).astype(np.float32)
    if tr > .01:                                                         # tracking-palkit
        for j in range(1 + int(tr * 2.4)):
            c = (n * (9.7 + 4 * j) + 210 * j + 90 * math.sin(n * .21)) % (H + 160) - 80; w = 14 + 44 * tr * rng.random()
            b = np.exp(-((ln - c) / w) ** 2); sh += b * (34 * tr * np.sin(ln * .23 + n) + rng.standard_normal(H) * 13 * tr); sn = np.maximum(sn, b * (.25 + .7 * tr))
    mx = xx - sh[:, None].astype(np.float32); f = lambda c: cv2.remap(c, mx, yy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    y, cb, cr = f(y), f(cb), f(cr)
    q = gauss(rng.random((H, W)).astype(np.float32), 2.2, .01); q = (q - q.mean()) / q.std() * .3 + .45
    m = (sn[:, None] * (rng.random((H, 1)) * .8 + .4) * (gauss(rng.random((H, W)).astype(np.float32), 26, .01) > .5 - .06 * tr)).clip(0, 1)
    y = y * (1 - m) + q * m; cb *= 1 - m; cr *= 1 - m
    for _ in range(rng.poisson(.55 + 7 * tr)):                           # dropoutit: valkoinen viiru + häntä
        r, x0, l_ = int(rng.integers(8, H - 14)), int(rng.integers(0, W - 40)), int(rng.exponential(55) + 8)
        for d in range(int(rng.integers(1, 3))):
            s = y[r + d, x0:x0 + l_]; s += np.linspace(.75, .0, len(s)) * rng.uniform(.4, 1)
    y = .045 + y * .93
    out = np.stack([y + 1.402 * cr * .92, y - .344 * cb * .92 - .714 * cr * .92, y + 1.772 * cb * .92], -1)
    return out


GAIN = None


def frame(n):
    rng = np.random.default_rng(1000 + n); part, t, src = E.source(n); tr = 0.0; noise = 1.0
    if src is not None:
        blur = 0.0
        if part == 'back':
            for a, b, k in FOCUS:
                if a < t < b: q = (t - a) / (b - a); blur = max(blur, k * abs(math.sin(q * math.pi * 2.5)) * (1 - q) ** .7 * 1.7)
            tr = max([k * pulse(t, a, b) for a, b, k in TRACK] + [0])
            tr = max(tr, float(np.clip(1 - abs(t - E.SPLIT) / .22, 0, 1)))       # nauhan katkos lisäotosten molemmin puolin
        elif part in ('ex1', 'ex2'):
            le = E.T_X1 if part == 'ex1' else E.T_X2; tr = max(float(np.clip(1 - min(t, le - t) / .28, 0, 1)), 0)
            if part == 'ex1': fo = [(18.7, 20.9, 2.2), (0, 1.0, 1.5)]
            else: fo = [(9.3, 10.9, 2.4)]; tr = max(tr, .75 * pulse(t, 10.8, 11.75))
            for a, b, k in fo:
                if a < t < b: q = (t - a) / (b - a); blur = max(blur, k * abs(math.sin(q * math.pi * 2.5)) * (1 - q) ** .7 * 1.7)
        else: tr = max(.55 * (1 - t / 1.1), .15 * pulse(t, 5.1, 5.6), .9 * float(np.clip((t - 8.45) / .6, 0, 1)), 0)
        g, gn = GAIN[src]; im = camera(src, g, blur, rng, gn); noise = 1 + 1.3 * gn
        if part == 'cellar': d = f'13.10.1996 23:47:{11 + int(t):02d}'
        elif part == 'ex1': d = f'14.10.1996 02:31:{8 + int(t):02d}'
        elif part == 'ex2': d = f'14.10.1996 05:58:{40 + int(t):02d}'
        else:                                        # kello seisoo, sitten käy taaksepäin
            s = 20 if t < 13 else 20 - int((t - 13) * (1 if t < 44 else 3) ) % 60
            d = f'13.10.1996 23:47:{s % 60:02d}' if t < 44 else f'--.--.---- {(23 - int((t - 44) * 2.3)) % 24:02d}:{int(rng.integers(0, 60)) if t > 55 else (47 - int((t - 44) * 7)) % 60:02d}:{s % 60:02d}'
            if .0 <= t < 1.0: d = None
        if d and not (part == 'cellar' and t > 8.95): osd(im, d, -52, -46)
        if part == 'cellar' and t < 2.2: osd(im, 'PLAY >', 52, 40, sx=4, sy=5); osd(im, 'SP', -52, 40, sx=4, sy=5)
        if part == 'cellar' and t > 9.0 and rng.random() < .5: im = im * .4 + snow(rng, .7) * .6
    elif part in ('pre', 'post'):
        im = np.ones((H, W, 3), np.float32) * np.array([.05, .09, .62], np.float32); noise = .55
        if part == 'pre':
            if t < .5: im = np.zeros_like(im) if t < .32 else snow(rng, .6)
            elif t > 2.35: im = snow(rng, 1) if t < 2.7 or rng.random() < .3 else camera(0, GAIN[0][0], 2, rng, .3); tr = .95
            if .75 < t < 9: osd(im, 'PLAY >', 52, 40, sx=4, sy=5)
            if 1.2 < t < 9: osd(im, 'SP', -52, 40, sx=4, sy=5)
        else:
            if t < .42: im = snow(rng, 1); tr = 1
            elif t > 3.05: im = np.zeros_like(im)
            else: osd(im, 'STOP #', 52, 40, sx=4, sy=5)
    else:                                            # putoamisen katko
        im = np.zeros((H, W, 3), np.float32); tr = .9 if t < .3 else .35
        if t < .16 or .52 < t < .60 or t > 1.1: im = snow(rng, .9)
        if .60 <= t < .66: im = camera(T.NC + 60, 1.0, 5, rng, .3)[::-1].copy()
    a = tape(im, n, rng, tr, noise)
    a = cv2.resize(a, (1440, 1080), interpolation=cv2.INTER_CUBIC)
    a = (np.clip(a, 0, 1) * 255 + np.random.default_rng(n).random((1080, 1440, 1), np.float32)).clip(0, 255).astype(np.uint8)
    if part == 'post' and t > 3.05:                  # televisio sammuu
        k = (t - 3.05) / .2; a[:] = 0; w = int(1300 * max(0, 1 - k)); a[538:542, 720 - w // 2:720 + w // 2] = 235
    return a


def exposure(pool):
    L = np.array(pool.map(meter, range(T.NTOT + T.NX), chunksize=32)); out = []
    for a, b in ((0, T.NC), (T.NC, T.NTOT), (T.NTOT, T.NTOT + T.N1), (T.NTOT + T.N1, T.NTOT + T.NX)):
        ref = max(np.median(L[a:b]) if a <= T.NTOT else np.median(L[T.NC:T.NTOT]), .02); g = None
        for l in L[a:b]:                             # automaattivalotus: hidas, rajallinen vahvistus
            want = np.clip((.36 / max(l, 1e-3)) ** .75 * (.36 / ref) ** .25, .25 * .36 / ref, 2.6 * .36 / ref)
            g = want if g is None else g + (want - g) * (.05 if want > g else .14); out.append((float(g), float(np.clip((g * ref / .36 - 1) / 1.6, 0, 1))))
    return out


def init(g):
    global GAIN; GAIN = g


if __name__ == '__main__':
    with Pool(4) as p: g = exposure(p)
    with Pool(4, init, (g,)) as p:
        if '--still' in sys.argv:
            k = sys.argv.index('--still'); ns = [int(x) for x in sys.argv[k + 1].split(',')]
            ims = [cv2.resize(a, (720, 540), interpolation=cv2.INTER_AREA)[..., ::-1] for a in p.map(frame, ns)]; c = 3
            while len(ims) % c: ims.append(ims[0] * 0)
            cv2.imwrite(sys.argv[k + 2], np.vstack([np.hstack(ims[i:i + c]) for i in range(0, len(ims), c)])); sys.exit()
        wav, out = sys.argv[2:4]; a, b = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (0, E.TOTAL)
        ST = int(os.environ.get('STEP', 1))         # esikatseluun joka n:s ruutu
        ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1440x1080', '-r', str(T.FPS / ST), '-i', '-',
                               '-ss', str(a / T.FPS), '-i', wav, '-c:v', 'libx264', '-preset', 'medium', '-crf', os.environ.get('CRF', '22'), '-pix_fmt', 'yuv420p',
                               '-maxrate', os.environ.get('RATE', '5500k'), '-bufsize', '11M',
                               '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
        for im in p.imap(frame, range(a, b, ST), chunksize=4): ff.stdin.write(im.tobytes())
        ff.stdin.close(); ff.wait(); print(out, os.path.getsize(out) // 1024, 'kt')
