# Kokoaa studion kerroksista valikon kuvat: python3 kokoa.py <raa'at> <nimi> <kohde>
# <nimi>.webp = maisema ilman hahmoja, <nimi>_t.webp = tulen valo, <nimi>_s.webp = syvyys (r), vesi (g) ja huojunta (b),
# <nimi>_p.webp = taivas ja pilvet, <nimi>_i.webp = salama, <nimi>_h.webp = hahmot (väri, peittävyys, tulen ja salaman valo), <nimi>.json = mitat
import json, math, os, sys
import numpy as np
from PIL import Image, ImageFilter
R, N, K = sys.argv[1:4]
auki = lambda k: Image.open(f'{R}/{N}_{k}.png').convert('RGB')
taulu = lambda im: np.asarray(im).astype(np.float32)
def talteen(im, paate, **o):
    p = f'{K}/{N}{paate}.webp'; im.save(p, method=6, **o); return f'{paate or "kuva"} {os.path.getsize(p) // 1024} kt'
kuva, pimea, syv = auki('kuva'), auki('pimea'), auki('syvyys')
W, H = kuva.size; out = []; maisema = taulu(kuva).copy()
J = json.load(open(f'{R}/{N}_tiedot.json'))

# hahmot: jokainen on taso, joka kulkee hahmon läpi (1 / etäisyys = a + b x + c y), ja sen kuva-alue arkilla
def tayta(c, m):   # reunan ulkopuoli saa lähimmän hahmon värin, ettei tausta vuoda pehmeään reunaan
    if m.all() or min(m.shape) < 2: return c
    h, w = m.shape; q = np.pad(m.astype(np.float32), ((0, h % 2), (0, w % 2))); C = np.pad(c * m[..., None], ((0, h % 2), (0, w % 2), (0, 0)))
    su = lambda a: a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]
    n = su(q); pieni = tayta(su(C) / np.maximum(n, 1)[..., None], n > 0)
    return np.where(m[..., None], c, pieni.repeat(2, 0).repeat(2, 1)[:h, :w])
suod = lambda b, f: np.asarray(Image.fromarray(b.astype(np.uint8) * 255).filter(f)).astype(np.float32) / 255
ty = math.tan(J['fov'] * math.pi / 360); tx = ty * 16 / 9; hahmot = []
for p, n in enumerate(J.pop('ryhmat', [])):
    vari, pim, peit, sy = taulu(auki(f'h{p}')), taulu(auki(f'h{p}p')), taulu(auki(f'h{p}m')) / 255, np.asarray(auki(f'h{p}s'))
    isku = taulu(auki(f'h{p}i')) if os.path.exists(f'{R}/{N}_h{p}i.png') else None
    for c in range(n):
        m = peit[..., c]; alla = (m > 0.99) & (sy[..., 1] > 127)   # veden alla oleva osa pois
        ylla = np.full(W, 999.0); juuri = np.zeros((H, W), np.float32)
        if alla.any():
            m = m * (1 - np.asarray(Image.fromarray(alla.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.BoxBlur(1))) / 255)
            for y in range(H - 1, -1, -1): ylla = np.where(alla[y], 0, ylla + 1); juuri[y] = np.clip((90 - ylla) / 45, 0, 1) * (m[y] > 0.4)
        Y, X = np.nonzero(m > 0.02)
        if len(X) < 50: continue
        x0, y0 = max(0, X.min() - 8) // 4 * 4, max(0, Y.min() - 8) // 4 * 4; x1, y1 = min(W, (X.max() + 12) // 4 * 4), min(H, (Y.max() + 12) // 4 * 4)
        Y, X = np.nonzero((m > 0.95) & (sy[..., 1] < 128) & (sy[..., 0] > 0)); d = (sy[Y, X, 0] / 255.0) ** 2 * J['dmax']
        M = np.stack([np.ones(len(X)), ((X + 0.5) / W * 2 - 1) * tx, (1 - (Y + 0.5) / H * 2) * ty], 1)
        for _ in range(3): k = np.linalg.lstsq(M, d, rcond=None)[0]; e = np.abs(M @ k - d); j = e <= max(2.5 * e.std(), 1e-4); M, d = M[j], d[j]
        al = [(x0 / W * 2 - 1) * tx, (1 - y1 / H * 2) * ty, (x1 / W * 2 - 1) * tx, (1 - y0 / H * 2) * ty]
        kulma = min(k[0] + k[1] * a + k[2] * b for a in (al[0], al[2]) for b in (al[1], al[3])); ka = d.mean()
        if kulma < 0.45 * ka: f = 0.55 * ka / (ka - kulma); kes = M.mean(0); k = np.array([ka - f * (k[1] * kes[1] + k[2] * kes[2]), f * k[1], f * k[2]])   # liian vino taso kääntyisi kameran taakse
        m = m[y0:y1, x0:x1]; e = suod(m >= 0.99, ImageFilter.MinFilter(3)) > 0.5; ok = e | ((m >= 0.6) & (suod(e, ImageFilter.MaxFilter(5)) < 0.5))
        A = vari[y0:y1, x0:x1]; v = juuri[y0:y1, x0:x1, None]; Q = maisema[y0:y1, x0:x1]; Q += (tayta(A, ok) - Q) * v   # aalto taittaa katseen jalan juureen, ei sen taakse
        puoli = lambda a: a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, 3).mean((1, 3))
        o = {'r': al, 'd': k.tolist(), 'osat': {'k': tayta(A, ok), 'a': np.repeat(m[..., None] * 255, 3, 2)}}
        t = np.clip(A - pim[y0:y1, x0:x1], 0, 255)
        if t.max() > 12: o['osat']['t'] = puoli(tayta(t, ok))
        if isku is not None: o['osat']['i'] = puoli(tayta(np.clip(isku[y0:y1, x0:x1] - A, 0, 255), ok))
        hahmot.append((1 / ka, o)); print(f'  hahmo {p}.{c}: {x1 - x0}x{y1 - y0}, {1 / ka:.2f} m, jäännös {np.abs(M @ k - d).mean() / ka * 100:.1f} %')
if hahmot:   # palat hyllyille korkeimmasta alkaen
    palat = sorted(((v.shape[0], v.shape[1], o, n, v) for _, o in hahmot for n, v in o['osat'].items()), key=lambda q: -q[0]); L = max(1536, max(q[1] for q in palat)); x = y = kork = 0; paikat = []
    for h, w, o, n, v in palat:
        if x + w > L: x, y, kork = 0, y + kork, 0
        paikat.append((x, y, h, w, o, n, v)); x += w; kork = max(kork, h)
    Hk = y + kork; ark = np.zeros((Hk, L, 3), np.float32)
    for x, y, h, w, o, n, v in paikat: ark[y:y + h, x:x + w] = v; o[n] = [x / L, 1 - (y + h) / Hk, (x + w) / L, 1 - y / Hk]
    for _, o in hahmot: del o['osat']
    out.append(talteen(Image.fromarray(np.clip(ark + 0.5, 0, 255).astype(np.uint8)), '_h', quality=90) + f' {L}x{Hk}')
    J['hahmot'] = [{a: [round(q, 5) for q in b] for a, b in o.items()} for _, o in sorted(hahmot, key=lambda q: -q[0])]   # kauimmaisesta lähimpään
out.append(talteen(Image.fromarray(np.clip(maisema + 0.5, 0, 255).astype(np.uint8)), '', quality=88))
tuli = np.clip(taulu(kuva) - taulu(pimea), 0, 255)
if tuli.max() > 12: out.append(talteen(Image.fromarray(tuli.astype(np.uint8)).resize((W // 2, H // 2), Image.BOX), '_t', quality=80))
if os.path.exists(f'{R}/{N}_salama.png'):
    s = np.clip(taulu(auki('salama')) - taulu(kuva), 0, 255); ydin = Image.fromarray((s * (s.min(2, keepdims=True) > 120)).astype(np.uint8)).resize((W // 4, H // 4), Image.BOX)
    for sade, voima in ((3, 0.5), (14, 0.8), (70, 1.6)):   # salaman kajo ilmassa ja pilvissä
        s += taulu(ydin.filter(ImageFilter.GaussianBlur(sade)).resize((W, H), Image.BICUBIC)) * voima * np.array([0.72, 0.8, 1.0], np.float32)
    out.append(talteen(Image.fromarray(np.clip(s, 0, 255).astype(np.uint8)).resize((W * 3 // 4, H * 3 // 4), Image.LANCZOS), '_i', quality=86))
# huojunta kuvapisteinä: kuvan muutos tuulessa jaettuna kuvan jyrkkyydellä (normaalivirtaus), pehmeänä kenttänä
T = [taulu(auki(f'tuuli{i}').convert('L')) for i in range(6)]
w, h = T[0].shape[1], T[0].shape[0]; ero = jyrk = 0
for a, b in zip(T, T[1:]):
    gy, gx = np.gradient((a + b) / 2); ero = ero + np.minimum(np.abs(a - b), 60); jyrk = jyrk + np.hypot(gx, gy)
def sum_(a, r):   # neljän kuvapisteen keskiarvo ja Gaussin sumennus
    a = a[:h // 4 * 4, :w // 4 * 4].reshape(h // 4, 4, w // 4, 4).mean((1, 3)); x = np.arange(-3 * r, 3 * r + 1); k = np.exp(-x * x / (2 * r * r)); k /= k.sum()
    for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3 * r, 'edge'), k, 'valid'), ax, a)
    return a
liike = sum_(ero, 5) / (sum_(jyrk, 5) + 1.5)
liike = np.clip((liike - 0.12) / 0.9, 0, 1)
hu = Image.fromarray((liike * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
s = np.asarray(syv).copy(); d = s[..., 0]; s[..., 0] = np.where((d > 0) & (d < 40), np.maximum(d // 4 * 4, 4), d)   # kaukana karkeampi porras riittää, ja tiedosto pienenee
s[..., 1] = np.asarray(syv.getchannel(1).filter(ImageFilter.MinFilter(5)))   # vesi ei yllä etualan reunaan, joten aallot eivät tartu siihen
s[..., 2] = (np.asarray(hu) // 8) * 8
out.append(talteen(Image.fromarray(s), '_s', lossless=True, quality=100))
# taivas vierekkäin: vasemmalla taivas ilman tähtiä ja kuuta, oikealla pilvien ja revontulten osuus siitä (0,5 = ei muutosta)
C, B = (taulu(auki(k).resize((W // 4, H // 4), Image.BOX)) for k in ('taivas', 'pohja'))
out.append(talteen(Image.fromarray(np.clip(np.concatenate([C, 127.5 + (C - B)], 1) + 0.5, 0, 255).astype(np.uint8)), '_p', quality=94))
json.dump(J, open(f'{K}/{N}.json', 'w'), separators=(',', ':'))
print(N, ', '.join(out))
