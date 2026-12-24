# Kokoaa studion kerroksista valikon kuvat: python3 kokoa.py <raa'at> <nimi> <kohde>
# <nimi>.webp = kuva, <nimi>_t.webp = tulen valo, <nimi>_s.webp = syvyys (r), vesi (g) ja huojunta (b), <nimi>_p.webp = taivas ja pilvet, <nimi>_i.webp = salama
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
R, N, K = sys.argv[1:4]
auki = lambda k: Image.open(f'{R}/{N}_{k}.png').convert('RGB')
taulu = lambda im: np.asarray(im).astype(np.float32)
def talteen(im, paate, **o):
    p = f'{K}/{N}{paate}.webp'; im.save(p, method=6, **o); return f'{paate or "kuva"} {os.path.getsize(p) // 1024} kt'
kuva, pimea, syv = auki('kuva'), auki('pimea'), auki('syvyys')
W, H = kuva.size; out = []
out.append(talteen(kuva, '', quality=88))
tuli = np.clip(taulu(kuva) - taulu(pimea), 0, 255)
if tuli.max() > 12: out.append(talteen(Image.fromarray(tuli.astype(np.uint8)).resize((W // 2, H // 2), Image.BOX), '_t', quality=80))
if os.path.exists(f'{R}/{N}_salama.png'):
    s = np.clip(taulu(auki('salama')) - taulu(kuva), 0, 255); out.append(talteen(Image.fromarray(s.astype(np.uint8)).resize((W * 3 // 4, H * 3 // 4), Image.LANCZOS), '_i', quality=86))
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
hu = Image.fromarray((liike * 255).astype(np.uint8)).resize((W // 2, H // 2), Image.BICUBIC)
# syvyys puolella tarkkuudella: etualan reuna levitetään yhdellä pisteellä, jotta reunan sekoittuneet värit kulkevat sen mukana
lev = np.asarray(syv.getchannel(0).filter(ImageFilter.MaxFilter(3))); s = np.asarray(syv)[1::2, 1::2].copy(); s[..., 0] = lev[1::2, 1::2]
s[..., 1] = np.asarray(syv.getchannel(1).filter(ImageFilter.MinFilter(5)))[1::2, 1::2]   # vesi ei yllä etualan reunaan, joten aallot eivät tartu hahmoon
s[..., 2] = (np.asarray(hu) // 8) * 8
out.append(talteen(Image.fromarray(s), '_s', lossless=True, quality=100))
# taivas vierekkäin: vasemmalla taivas ilman tähtiä ja kuuta, oikealla pilvien ja revontulten osuus siitä (0,5 = ei muutosta)
C, B = (taulu(auki(k).resize((W // 4, H // 4), Image.BOX)) for k in ('taivas', 'pohja'))
out.append(talteen(Image.fromarray(np.clip(np.concatenate([C, 127.5 + (C - B)], 1) + 0.5, 0, 255).astype(np.uint8)), '_p', quality=94))
json.dump(json.load(open(f'{R}/{N}_tiedot.json')), open(f'{K}/{N}.json', 'w'), separators=(',', ':'))
print(N, ', '.join(out))
