"""Lintulajien tekstuurit harakan mallista (assets/models/harakka.glb).

Malli on yhteinen, joten jokaiselle tekselille haetaan UV-kolmioista paikka lepoasennossa (siivet levällään), hallitseva
luu ja pinnan suunta. Laji maalataan niiden mukaan, ja sulkien piirto (vaaleusvaihtelu) otetaan alkuperäisestä kuvasta.
Aja: python3 tools/linnut_tekstuurit.py   (numpy ja Pillow)
"""
import io, json, os, struct
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'assets', 'textures', 'linnut')
d = open(os.path.join(ROOT, 'assets', 'models', 'harakka.glb'), 'rb').read()
n = struct.unpack('<I', d[12:16])[0]
j = json.loads(d[20:20 + n]); bo = 28 + n

def acc(i):
    a = j['accessors'][i]; b = j['bufferViews'][a['bufferView']]
    t = {5126: 'f4', 5123: 'u2', 5121: 'u1', 5125: 'u4'}[a['componentType']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    return np.frombuffer(d, t, a['count'] * c, bo + b.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)

p = j['meshes'][0]['primitives'][0]; A = p['attributes']
P, N, UV, J, W = (acc(A[k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'))
I = acc(p['indices']).reshape(-1, 3)
bones = [j['nodes'][k]['name'].split('.')[0] for k in j['skins'][0]['joints']]
names = sorted(set(bones)); bi = np.array([names.index(b) for b in bones])
dom = bi[J[np.arange(len(P)), W.argmax(1)]]
b = j['bufferViews'][j['images'][0]['bufferView']]
src = Image.open(io.BytesIO(d[bo + b.get('byteOffset', 0):][:b['byteLength']])).convert('RGB')
S = src.width; O = np.asarray(src).astype(float) / 255

# UV-kolmiot -> tekselien paikka, luu ja normaali
pos = np.zeros((S, S, 3)); nor = np.zeros((S, S, 3)); bone = -np.ones((S, S), int)
for t in I:
    uv = UV[t] * S; x0, y0 = np.floor(uv.min(0) - 1).astype(int); x1, y1 = np.ceil(uv.max(0) + 1).astype(int)
    a, b_, c = uv; det = (b_[1] - c[1]) * (a[0] - c[0]) + (c[0] - b_[0]) * (a[1] - c[1])
    if abs(det) < 1e-9: continue
    for y in range(max(0, y0), min(S, y1 + 1)):
        for x in range(max(0, x0), min(S, x1 + 1)):
            q = (x + .5, y + .5)
            l0 = ((b_[1] - c[1]) * (q[0] - c[0]) + (c[0] - b_[0]) * (q[1] - c[1])) / det
            l1 = ((c[1] - a[1]) * (q[0] - c[0]) + (a[0] - c[0]) * (q[1] - c[1])) / det
            l = np.array([l0, l1, 1 - l0 - l1]); m = l.min()
            if m < -0.35 or (m < -1e-6 and bone[y, x] >= 0): continue   # reunan yli hieman (saumat)
            pos[y, x] = l @ P[t]; nor[y, x] = l @ N[t]; bone[y, x] = dom[t[l.argmax()]]

L = O.mean(2)
white = (L > .5); green = (O[..., 1] > O[..., 0] * 1.35) & (O[..., 1] > O[..., 2] * 1.05) & ~white
blue = (O[..., 2] > O[..., 0] * 1.35) & ~white & ~green
dark = ~(white | green | blue)
# sulkien piirto: tekseli suhteessa saman väriluokan lähiympäristöön
det = np.ones((S, S))
for m, k in ((white, 1.2), (green, .9), (blue, .9), (dark, .8)):
    f = lambda a: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).filter(ImageFilter.BoxBlur(4))).astype(float) / 255
    mean = f(np.where(m, L, 0)) / np.maximum(f(m.astype(float)), .02)
    det = np.where(m, 1 + (L / np.maximum(mean, .02) - 1) * k, det)
det = np.clip(det, .62, 1.4)

B = lambda *w: np.isin(bone, [names.index(x) for x in w])
x, y, z = np.abs(pos[..., 0]), pos[..., 1], pos[..., 2]
head = B('head', 'jaw'); beak = B('jaw') | (head & (z > .114)); neck = B('neck'); body = B('body'); tail = B('tail', 'tail1', 'tail2')
leg = B('shin', 'foot', 'toe', 'hind'); thigh = B('thigh')
arm = B('upper_arm', 'forearm', 'hand'); sec = B('secondary1', 'secondary2', 'secondary3', 'tertial'); prim = B(*[f'primary{i}' for i in range(1, 7)])
wing = arm | sec | prim
# silmä: alkuperäisen kuvan kirkkaat pikselit pään sivussa
eye = head & (y > .147) & (y < .1575) & (z > .096) & (z < .1095) & ((L > .6) | (O[..., 0] > O[..., 2] * 1.25))
hexc = lambda h: np.array([h >> 16 & 255, h >> 8 & 255, h & 255]) / 255

def paint(rules, detail=1.0):
    c = np.zeros((S, S, 3)) + hexc(0x202020)
    for m, h in rules: c = np.where(m[..., None], hexc(h), c)
    c = c * (1 + (det - 1) * detail)[..., None]
    c = np.where(eye[..., None], O, c)
    return np.clip(c, 0, 1)

every = bone >= -1
belly = body & (y < .105); back = body & (y >= .105)
bars = np.sin(z * 520) > .1
feather = white & (sec | prim | arm)      # harakan valkoiset siipilaikut
K = {
    'varis': paint([(every, 0x1b1d22), (body | thigh, 0x8f8f8c), (belly, 0x9a9995), (neck & (z < .066), 0x8f8f8c), (body & (z > .055) & (y < .12), 0x1d1f24), (blue & wing, 0x23262e), (leg, 0x17171a), (beak, 0x1c1c1f)]),
    'korppi': paint([(every, 0x14151a), (blue | green, 0x1a1c24), (white, 0x17191f), (leg, 0x111113), (beak, 0x18181b)], 1.1),
    'kuukkeli': paint([(every, 0x85796c), (head, 0x4a3d33), (neck, 0x7a6d60), (belly | thigh, 0xa0876c), (belly & (z < -.02), 0xb4713f), (wing, 0x6d6259), (prim, 0x564c45), (arm & (x < .15), 0xa85e2e), (feather & sec, 0x94613c), (tail, 0xb4622c), (B('tail'), 0x75685c), (head & (z > .1) & (y > .145), 0x9a8c78), (leg, 0x2a2622), (beak, 0x231f1c)]),
    'teeri': paint([(every, 0x191a20), (neck | (body & (z > .02)), 0x1a1f2c), (wing, 0x2c2523), (prim, 0x3a302a), (sec & (z > -.02) & (z < .004), 0xd9d5c8), (arm & (x < .03), 0xd9d5c8), (body & (z < -.045) & (y < .12), 0xe4e0d4), (tail, 0x17181d), (thigh, 0x57504a), (leg, 0x4a443e), (head & ~beak & (y > .156) & (y < .166) & (z > .088) & (z < .112) & (x > .007), 0xc2281c), (beak, 0x2a2826)]),
    'rastas': paint([(every, 0x6b4530), (head | neck, 0x7d868c), (body & (z < -.02) & (y >= .105), 0x7d868c), (belly, 0xddcfae), (body & (z > .03) & (y < .115), 0xc89a58), (belly & (np.sin(z * 480) * np.cos(x * 420) > .45), 0x4c3a2c), (thigh, 0xc9bfa6), (prim, 0x3d2f27), (tail, 0x25221f), (leg, 0x4a3a2c), (beak, 0xd09a34)], .8),
}
if os.environ.get('SILMA'):
    for q in np.argwhere(eye): print(q, pos[q[0], q[1]].round(3), O[q[0], q[1]].round(2))
os.makedirs(OUT, exist_ok=True)
for k, c in K.items():
    im = Image.fromarray((c * 255).round().astype('u1')).quantize(64, dither=0)
    im.save(os.path.join(OUT, k + '.webp'), lossless=True, quality=100); print(k, os.path.getsize(os.path.join(OUT, k + '.webp')))
