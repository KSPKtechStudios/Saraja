"""Koko äänimaailma syntetisoituna (numpy/scipy), ajastettu samasta aikajanasta kuin kuva.
   python audio.py ulos.wav"""
import sys, math
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
import edit as E, timeline as T

SR = 48000; N = int(E.T_BASE * SR); tt = np.arange(N) / SR
rng = np.random.default_rng(1996)
nz = lambda n: rng.standard_normal(int(n))
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def env(n, a, d): t = np.arange(int(n)) / SR; return np.clip(t / a, 0, 1) * np.exp(-np.maximum(t - a, 0) / d)
dry, wet = np.zeros(N), np.zeros(N)                   # wet menee huonekaikuun


def put(buf, x, t, g=1.0):
    i = int(t * SR); a = max(0, -i); m = min(len(x), N - i)
    if m > a: buf[i + a:i + m] += x[a:m] * g


def curve(pts, t=None): t = tt if t is None else t; p = np.array(pts, float); return np.interp(t, p[:, 0], p[:, 1])


C, G, B, Z = E.T_CELL, E.T_GAP, E.T_BACK, E.T_END
cam_c, cam_b = T.camera()

# --- nauhurin mekaniikka ja nauhan kohina
def clunk(f=1.0):
    n = SR // 4; return (bp(nz(n), 180 * f, 900 * f) * env(n, .001, .02) + bp(nz(n), 1500, 5000) * env(n, .001, .006) * .6 + np.sin(6.283 * 85 * f * np.arange(n) / SR) * env(n, .002, .05) * 2)
vcr = np.zeros(N)
for t, g, f in ((.30, .5, 1), (.52, .35, 1.3), (2.30, .3, .8), (Z + .40, .6, .9), (Z + .55, .35, 1.2), (Z + 3.05, .4, .6)): put(vcr, clunk(f), t, g)
mot = bp(nz(N), 220, 700) * .015 + np.sin(6.283 * 118 * tt) * .006
vcr += mot * curve([(.3, 0), (.6, 1), (2.3, 1), (3.2, .2), (Z, .2), (Z + .4, 1), (Z + .8, 0)])
hiss = hp(nz(N), 2500, 1) * .012 * curve([(2.3, 0), (2.4, 1.6), (3.2, 1), (Z, 1), (Z + .42, 1), (Z + .44, 0)])
stat = bp(nz(N), 400, 9000, 1) * .16
hiss += stat * curve([(.0, 0), (.32, 0), (.33, .3), (.5, .3), (.51, 0), (2.34, 0), (2.35, .8), (2.7, .7), (3.1, .05), (3.6, 0),
                      (G - .7, 0), (G - .25, .5), (G, 1.0), (G + .16, 1), (G + .18, .08), (G + .5, .08), (G + .52, 1), (G + .60, 1), (G + .62, .05), (B - .1, .1), (B - .09, 1), (B, .8), (B + .2, 0),
                      (Z - .02, 0), (Z, 1.3), (Z + .42, 1.1), (Z + .43, 0)])
for a, b, k in [(40.2, 41.7, .3), (43.2, 44.9, .35), (53.1, 54.3, .5), (58.8, 59.05, .7), (60.75, 61.05, .8), (62.65, 62.95, .8), (63.9, 64.7, .6)]:
    hiss += stat * k * curve([(B + a - .05, 0), (B + a, 1), (B + b, 1), (B + b + .08, 0)]) * (.5 + .5 * np.sign(lp(nz(N), 14) + .0005))

# --- loisteputkien hurina (100 Hz + yläsävelet), voimakkuus kameran lähivaloista
def tube(f0):
    p = 6.28318 * f0 * tt + .15 * np.sin(6.283 * .23 * tt)
    s = sum(a * np.sin(p * k + k) for k, a in ((1, .28), (2, .8), (3, .30), (4, .6), (6, .5), (8, .34), (12, .26), (18, .15), (24, .08)))
    return s + bp(nz(N), 3000, 7000, 1) * (.5 + .5 * np.sin(p * 2)) ** 3 * .8
lamps = [(12.6 + 2.4 * i, 17.1) for i in range(8)] + [(-14.7, y) for y in np.arange(-7.2, 9, 2.4)] + [(x, y) for x in np.arange(-7, 11, 3.) for y in np.arange(-3, 22, 3.)]
lv = []
for i in range(0, T.NB):
    p = cam_b[0][i]; w = np.array([1 / (1.5 + (p[0] - x) ** 2 + (p[1] - y) ** 2) for x, y in lamps])
    lv.append(sum(q * T.lamp_level(x, y, i / T.FPS, k) for k, (q, (x, y)) in enumerate(zip(w, lamps))) / w.sum())
lv = np.interp(tt, B + np.arange(T.NB) / T.FPS, lv, left=0, right=0) * (tt < Z)
lv = lp(lv, 25, 1); beat = 1 + .16 * np.sin(6.283 * .31 * tt) + .1 * np.sin(6.283 * .83 * tt + 1)
hum = (tube(100.0) + .5 * tube(100.35)) * lv * beat * .030
hum += lp(nz(N), 160) * .16 * curve([(B - .01, 0), (B + .1, .8), (Z, .8), (Z + .01, 0)])       # ilmanvaihdon jylinä
cel = lp(nz(N), 220) * .10 + np.sin(6.283 * 50 * tt) * .008 + bp(nz(N), 500, 1300) * .006
hum += cel * curve([(C - .3, 0), (C, 1), (G - .3, 1), (G - .1, 0)])
r7 = np.random.default_rng(3)
for t in np.arange(C + 5.2, C + 8.3, .16):                                                         # nykivä lamppu
    if r7.random() < .6: n = int(.05 * SR); put(dry, bp(nz(n), 1500, 6000) * env(n, .001, .012), t, .05)
put(wet, np.concatenate([np.sin(6.283 * np.cumsum(np.linspace(1900, 900, 1500)) / SR) * env(1500, .001, .01)]), C + 1.7, .12)      # vesitippa
put(wet, np.sin(6.283 * np.cumsum(np.linspace(1700, 800, 1500)) / SR) * env(1500, .001, .01), C + 4.9, .10)

# --- askeleet
def step(run, hard):
    n = int(.34 * SR); t = np.arange(n) / SR; q = rng.uniform(.85, 1.15)
    th = np.sin(6.283 * np.cumsum(np.linspace(105, 52, n)) * q / SR) * env(n, .004, .035 + .02 * run)
    if hard: x = th * .5 + bp(nz(n), 700 * q, 3200) * env(n, .001, .018) * .8 + np.roll(bp(nz(n), 500, 2500) * env(n, .003, .03), int(.075 * SR)) * .45
    else: x = th + bp(nz(n), 130 * q, 800) * env(n, .008, .045) * 1.1 + np.roll(bp(nz(n), 1500, 5000) * env(n, .02, .05), int(.05 * SR)) * .13
    return x
for t, r in cam_c[3]:
    if t < 8.5: s = step(0, True); put(dry, s, C + t, .13); put(wet, s, C + t, .13)
for t, r in cam_b[3]:
    s = step(r, False); g = rng.uniform(.85, 1.1) * (.16 + .30 * r); put(dry, s, B + t, g); put(wet, s, B + t, g * .35)

# --- vaatteiden kahina
def motion(tr):
    a = np.abs(np.gradient(tr[1], axis=0)).sum(1) * T.FPS / 90 + np.linalg.norm(np.gradient(tr[0], axis=0), axis=1) * T.FPS / 3; return np.clip(a, 0, 2.2)
mv = np.interp(tt, C + np.arange(T.NC) / T.FPS, motion(cam_c), left=0, right=0) + np.interp(tt, B + np.arange(T.NB) / T.FPS, motion(cam_b), left=0, right=0)
dry += bp(nz(N), 900, 4200, 1) * lp(mv, 6, 1) * (.4 + np.abs(lp(nz(N), 9)) * 18) * .016

# --- hengitys: [alku, loppu, jakso s, voimakkuus]
def breath(d, inn, g, rough=0.0):
    n = int(d * SR); e = np.sin(np.linspace(0, math.pi, n)) ** (1.0 if inn else .7)
    x = nz(n); f = (1500, 2700) if inn else (520, 1150)
    y = bp(x, *f, 1) + .55 * bp(x, 2600, 4200, 1) * (1.2 if inn else .4)
    if rough: y += rough * bp(np.sign(np.sin(6.283 * np.cumsum(np.linspace(170, 120, n)) / SR)), 300, 1100, 1) * .7
    return y * e * g
def breathe(a, b, per, g, rough=0.0):
    t = a
    while t < b:
        p = per * rng.uniform(.9, 1.12); put(dry, breath(p * .38, True, g * .8), t); put(dry, breath(p * .46, False, g, rough), t + p * .45); t += p
breathe(C + .4, C + 8.0, 3.1, .030)
put(dry, breath(.28, True, .16, .3), C + 8.2)                                                      # säikähdys
breathe(B + 2.1, B + 5.0, 2.3, .07, .12); breathe(B + 5.0, B + 13, 2.0, .055); breathe(B + 13, B + 27, 2.7, .040)
put(dry, breath(.3, True, .13), B + 27.35); breathe(B + 28.2, B + 37.6, 1.8, .055)
put(dry, breath(.35, True, .12), B + 38.9)                                                         # pidättää hengitystä
breathe(B + 41.9, B + 44, .95, .075); breathe(B + 44.5, B + 55.0, .62, .17, .16)
put(dry, breath(.35, False, .32, .6), B + 55.55); breathe(B + 56.7, B + 58.4, .85, .12, .1); breathe(B + 59.4, B + 63.0, .7, .055)
put(dry, breath(.22, True, .10), B + 63.3)

# --- putoaminen
n = int(1.1 * SR); w = bp(nz(n), 150, 1400, 1) * np.linspace(0, 1, n) ** 2.2; put(dry, w, G - 1.0, .5)
n = int(.9 * SR); put(dry, np.sin(6.283 * np.cumsum(np.linspace(300, 28, n)) / SR) * env(n, .01, .4), G - .85, .32)
def thud(k=1.0):
    n = int(.8 * SR); return np.sin(6.283 * np.cumsum(np.linspace(95, 38, n)) / SR) * env(n, .003, .11) * 1.2 + bp(nz(n), 90, 700) * env(n, .002, .05) * 1.6 + bp(nz(n), 1200, 4200) * env(n, .001, .025) * .5 * k
def clatter(t0, m=5):
    d = 0
    for i in range(m):
        q = 1 / (i + 1) ** 1.1; n = int(.12 * SR); f = rng.uniform(700, 1900)
        put(dry, bp(nz(n), f, f * 2.4) * env(n, .001, .012) + np.sin(6.283 * f * 1.7 * np.arange(n) / SR) * env(n, .001, .015) * .3, t0 + d, .5 * q); d += rng.uniform(.05, .13)
put(dry, thud(), B + .36, .75); put(wet, thud(), B + .36, .3); clatter(B + .37)
put(dry, thud(), B + 55.60, .8); clatter(B + 55.82, 7); put(dry, thud(.4), B + 56.02, .35)

# --- zoomimoottori
for tr, off in ((cam_b, B),):
    fv = np.abs(np.gradient(tr[2])) * T.FPS; z = np.interp(tt, off + np.arange(T.NB) / T.FPS, np.clip(fv / 12, 0, 1), left=0, right=0) * (tt < B + 44)
    z = lp(z, 12, 1); dry += (np.sin(6.283 * 410 * tt + 2 * np.sin(6.283 * 33 * tt)) * .6 + bp(nz(N), 1800, 3500, 1) * .25) * z * .020

# --- kaukaiset äänet
def boom(f=48, d=.7):
    n = int(2.2 * SR); return np.sin(6.283 * np.cumsum(np.linspace(f * 1.5, f, n)) / SR) * env(n, .008, d) + lp(nz(n), 240) * env(n, .004, .16) * 3.5
put(wet, boom(), B + 27.05, .42); put(wet, boom(60, .4), B + 27.38, .22); put(wet, boom(40, .9), B + 16.6, .20)
def groan(d, f0, f1, seed):
    n = int(d * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR
    f = np.linspace(f0, f1, n) * (1 + .05 * lp(r.standard_normal(n), 3) / .012 * .3)
    p = np.cumsum(f) / SR * 6.283; s = sum(np.sin(p * k * (1 + .003 * k * k)) / k for k in (1, 2.02, 2.97, 4.1, 5.4)); return s * np.sin(np.linspace(0, math.pi, n)) ** 1.5
put(wet, groan(3.6, 210, 150, 1), B + 20.0, .035); put(wet, groan(4.2, 128, 171, 2), B + 34.6, .06)

# --- olento
def croak(d, r0, r1, seed, bright=1.0):
    """Epäsäännöllinen narina: pulssijono kurkunpään formanttien läpi."""
    r = np.random.default_rng(seed); n = int(d * SR); x = np.zeros(n); t = 0.0
    while t < d:
        i = int(t * SR); x[i:i + 60] += np.hanning(60)[:n - i] * r.uniform(.4, 1); t += 1 / (r0 + (r1 - r0) * t / d) * r.uniform(.6, 1.5)
    y = bp(x, 260, 520) * 3 + bp(x, 900, 1300) * 2.4 + bp(x, 2300, 3100) * 1.2 * bright; return y / (np.abs(y).max() + 1e-9) * np.clip(np.minimum(np.arange(n), n - np.arange(n)) / (.08 * SR), 0, 1)
def growl(d, f0, f1, seed):
    r = np.random.default_rng(seed); n = int(d * SR); f = np.linspace(f0, f1, n) * (1 + .5 * lp(r.standard_normal(n), 18))
    p = np.cumsum(f) / SR; s = sum((p * k % 1) * 2 - 1 for k in (1, 1.013, 1.498, 2.03)); s = np.tanh((s + 1.5 * lp(r.standard_normal(n), 900)) * 1.2)
    a = 1 + .8 * np.sin(6.283 * np.cumsum(np.linspace(23, 31, n)) / SR); y = bp(s * a, 180, 620) * 1.4 + bp(s * a, 1000, 1700) * .9 + bp(s * a, 2600, 3600) * .5; return y / np.abs(y).max()
put(wet, croak(2.2, 9, 17, 5), B + 39.2, .22); put(wet, croak(.5, 30, 60, 6), B + 41.2, .30)
for i in range(8):                                                                                 # valot sammuvat kohti kuvaajaa
    t = B + T.DEATH0 + i * T.DEATH_DT + .02; put(wet, boom(70, .12), t, .10 + .07 * i); put(dry, clunk(1.4), t, .015 + .02 * i)
put(wet, growl(1.9, 62, 118, 7) * np.linspace(.2, 1, int(1.9 * SR)), B + 43.0, .42)
n = int(5.5 * SR); t = np.arange(n) / SR                                                           # matala paine paon alla
put(dry, (np.sin(6.283 * 41 * t) + .6 * np.sin(6.283 * 43.5 * t)) * np.clip(t / 2, 0, 1) * np.clip((5.5 - t) / 1.5, 0, 1), B + 44.4, .10)
for i, t in enumerate(np.arange(45.6, 55.3, .152)):                                                # neljän raajan rummutus
    near = np.interp(t, [45.6, 50, 53.4, 55.2], [.05, .16, .55, .30]); s = step(1, False); put(wet, s, B + t + rng.uniform(-.02, .02), near); put(dry, s, B + t, near * .35)
put(wet, growl(1.5, 80, 150, 8), B + 53.0, .40); put(wet, croak(1.1, 40, 22, 9), B + 54.6, .25)
put(wet, croak(.8, 7, 10, 10), B + 59.5, .10); put(wet, croak(.75, 10, 14, 11), B + 61.5, .22)
for t, g in ((60.62, .18), (60.8, .2), (61.0, .24), (62.42, .4), (62.58, .45), (62.76, .5), (62.95, .5)): put(wet, step(1, False), B + t, g * .7); put(dry, step(1, False), B + t, g * .6)
cr = croak(1.9, 13, 27, 12); put(dry, cr, B + 62.9, .34); put(wet, cr, B + 62.9, .2)
g1 = growl(.85, 70, 210, 13) * np.linspace(.15, 1, int(.85 * SR)) ** 1.5; put(dry, g1, B + 63.95, .75)
n = int(.7 * SR); put(dry, bp(nz(n), 1200, 6000) * np.linspace(0, 1, n) ** 2 * np.abs(lp(nz(n), 40)) * 14, B + 64.0, .22)      # sormet mikrofonilla
# korvien soiminen putoamisen jälkeen
dry += np.sin(6.283 * 3150 * tt) * .012 * curve([(B + 56, 0), (B + 56.3, 1), (B + 59.5, 0)])

# --- kaiku, kameran mikrofoni ja nauha
n = int(1.9 * SR); ir = nz(n) * np.exp(-np.arange(n) / SR / .36); ir = lp(ir, 2600, 1); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum())
def master(dry, hum, wet, gain, hiss, vcr):
    m = len(dry); t = np.arange(m) / SR
    x = dry + hum + wet * .35 + fftconvolve(wet, ir)[:m] * .8
    x = hp(lp(x, 7200, 2), 65, 2); lev = np.sqrt(lp(x ** 2, 2.2, 1).clip(1e-9)); x *= np.clip((.085 / (lev + .012)) ** .5, .45, 1.7)
    x = np.tanh(x * 2.3) / 1.5 * gain + hiss
    x = np.interp(np.arange(m) + (.0011 * np.sin(6.283 * .7 * t) + .00035 * np.sin(6.283 * 6.1 * t)) * SR * .25, np.arange(m), x) + vcr * .45
    pk = np.sqrt(lp(x ** 2, 8, 1).clip(1e-9)); x *= 2.6 * np.clip(.20 / (pk * 2.6 + 1e-6), 0, 1) ** .55
    return np.tanh(x * 1.1) * .92
gain = curve([(2.3, 0), (2.6, 1), (B + 38, 1), (B + 43, 1.15), (B + 45, 1.5), (B + 55.5, 1.6), (B + 57, 1.1), (B + 62.6, 1.2), (B + 63.3, 1.9), (B + 64.0, 2.4), (Z, 3.2), (Z + .02, 0)])
base = master(dry, hum, wet, gain, hiss, vcr)

# --- lisäotokset: samat soittimet, oma aikajana (0 = ensimmäisen lisäotoksen alku)
D1, D2 = E.T_X1, E.T_X2; N = int(round((D1 + D2) * SR)); tt = np.arange(N) / SR; dry, wet = np.zeros(N), np.zeros(N)
ex = T.camera_extra(); X = D1
lx = np.interp(tt, [0, 7, 9, 12, 16, D1, D1 + .01, D1 + 4, D1 + 9.1, D1 + 9.2, D1 + 14.3, D1 + 16, D1 + D2], [.9, 1, .9, 1, .8, .8, .55, .22, .20, .07, .07, .9, 1])
hum = (tube(100.0) + .5 * tube(100.35)) * lp(lx, 25, 1) * (1 + .16 * np.sin(6.283 * .31 * tt)) * .030 + lp(nz(N), 160) * .13
for off, c, m in ((0, ex[0], D1), (X, ex[1], D2)):
    for t, r in c[3]:
        if t < m: s = step(r, False); g = rng.uniform(.85, 1.1) * (.16 + .30 * r); put(dry, s, off + t, g); put(wet, s, off + t, g * .35)
    k = int(m * T.FPS); mv = np.interp(tt, off + np.arange(k) / T.FPS, motion(c)[:k], left=0, right=0)
    dry += bp(nz(N), 900, 4200, 1) * lp(mv, 6, 1) * (.4 + np.abs(lp(nz(N), 9)) * 18) * .016
    z = lp(np.interp(tt, off + np.arange(k) / T.FPS, np.clip(np.abs(np.gradient(c[2])) * T.FPS / 12, 0, 1)[:k], left=0, right=0), 12, 1) * (tt < X + 13.4)
    dry += (np.sin(6.283 * 410 * tt + 2 * np.sin(6.283 * 33 * tt)) * .6 + bp(nz(N), 1800, 3500, 1) * .25) * z * .020
breathe(.4, 14.6, 2.6, .045); put(dry, breath(.35, True, .10), 15.0); breathe(16.6, D1 - .4, 2.0, .05)
put(wet, groan(4.0, 150, 118, 21), 6.4, .035); put(wet, groan(3.0, 190, 230, 22), 17.4, .045)
def scrape(d, seed):                                                                               # tuoli raahautuu jossain
    r = np.random.default_rng(seed); n = int(d * SR); f = 620 * (1 + .25 * lp(r.standard_normal(n), 5) / .015 * .3); p = np.cumsum(f) / SR
    y = bp(((p % 1) * 2 - 1) + .8 * ((p * 1.51 % 1) * 2 - 1), 500, 3200, 1) * (.4 + np.abs(lp(r.standard_normal(n), 14)) * 20); return y / np.abs(y).max() * np.sin(np.linspace(0, math.pi, n)) ** .6
put(wet, scrape(1.1, 5), 20.7, .16)
breathe(X + .3, X + 8.6, 2.2, .055); put(wet, boom(52, .5), X + 9.15, .34); put(dry, clunk(1.4), X + 9.15, .06); put(dry, breath(.3, True, .13), X + 9.35)
for i, t in enumerate(np.arange(10.2, 13.2, .158)):                                                # ohi juokseva
    near = float(np.exp(-((t - T.CROSS - .1) / .75) ** 2)); s = step(1, False); put(wet, s, X + t, .06 + .62 * near); put(dry, s, X + t, .22 * near)
put(wet, croak(1.3, 26, 15, 23), X + 10.6, .26); put(dry, breath(.32, True, .2, .3), X + 11.65); breathe(X + 12.4, X + 14.2, .85, .08); breathe(X + 14.4, X + D2, .62, .17, .16)
hiss = hp(nz(N), 2500, 1) * .012 + bp(nz(N), 400, 9000, 1) * .16 * curve([(0, 1), (.10, .9), (.3, 0), (X - .2, 0), (X - .06, .9), (X + .08, .9), (X + .28, 0), (X + 10.8, 0), (X + 10.85, .3), (X + 11.7, .3), (X + 11.75, 0), (X + D2 - .2, 0), (X + D2 - .06, 1), (X + D2, 1)], tt)
xtra = master(dry, hum, wet, curve([(0, 1), (X + 10, 1.05), (X + 11, 1.4), (X + 13, 1.05), (X + 14.4, 1.4), (X + D2, 1.5)], tt), hiss, np.zeros(N))
k = int(round(E.T_SPLIT * SR)); f = int(.2 * SR); burst = bp(nz(2 * f), 400, 9000, 1) * .3 * np.hanning(2 * f)
base[k - f:k + f] += burst; mix = np.concatenate([base[:k], xtra, base[k:]])
for j in (k, k + len(xtra)): mix[j - 60:j + 60] *= 1 - np.hanning(120)
wavfile.write(sys.argv[1], SR, (np.clip(mix, -.98, .98) * 32767).astype(np.int16)); print('ääni', round(len(mix) / SR, 2), 's; kuva', E.T_TOTAL, 's')
