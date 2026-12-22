# Pakkaa käyttäjän susimallin pelikäyttöön: assets/models/susi.glb -> assets/models/susi_peli.glb
# Sama verkko, samat luut ja sama tekstuuri. Tarkkuutta pienennetään vain siellä, missä sitä ei näe (KHR_mesh_quantization),
# ja juuriliikkeen animaatiot (Walk_Root, Trot_Root) jätetään pois, koska peli siirtää sutta itse.
import json, struct, os
import numpy as np
D = os.path.join(os.path.dirname(__file__), '..', 'assets', 'models')
b = open(os.path.join(D, 'susi.glb'), 'rb').read()
n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin0 = b[28 + n:]
CT = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def read(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; assert 'byteStride' not in v or v['byteStride'] == NC[a['type']] * CT[a['componentType']]().nbytes
    return np.frombuffer(bin0, CT[a['componentType']], a['count'] * NC[a['type']], v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], -1)
out, views, accs = bytearray(), [], []
def view(data, stride=None, target=None):
    while len(out) % 4: out.append(0)
    v = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(data)}
    if stride: v['byteStride'] = stride
    if target: v['target'] = target
    out.extend(data); views.append(v); return len(views) - 1
def add(arr, ct, typ, norm=False, target=None, mm=False, stride=None):
    arr = np.ascontiguousarray(arr); a = {'bufferView': view(arr.tobytes(), stride, target), 'componentType': ct, 'count': len(arr), 'type': typ}
    if norm: a['normalized'] = True
    if mm: a['min'], a['max'] = [float(x) for x in arr.min(0)], [float(x) for x in arr.max(0)]
    accs.append(a); return len(accs) - 1
p = j['meshes'][0]['primitives'][0]; A = p['attributes']; N = {}
N['POSITION'] = add(read(A['POSITION']), 5126, 'VEC3', mm=True, target=34962)
nr = read(A['NORMAL']); q = np.zeros((len(nr), 4), np.int8); q[:, :3] = np.round(nr * 127); N['NORMAL'] = add(q, 5120, 'VEC3', True, 34962, stride=4)
N['JOINTS_0'] = add(read(A['JOINTS_0']), 5121, 'VEC4', target=34962)
w = read(A['WEIGHTS_0']); w = w / w.sum(1, keepdims=True); W = np.floor(w * 255).astype(int); W[np.arange(len(W)), w.argmax(1)] += 255 - W.sum(1); N['WEIGHTS_0'] = add(W.astype(np.uint8), 5121, 'VEC4', True, 34962)
uv = read(A['TEXCOORD_0']); assert uv.min() >= 0 and uv.max() <= 1; N['TEXCOORD_0'] = add(np.round(uv * 65535).astype(np.uint16), 5123, 'VEC2', True, 34962)
c = read(A['COLOR_0']); print('värit', c.min(), c.max()); N['COLOR_0'] = add(np.round(np.clip(c, 0, 1) * 255).astype(np.uint8), 5121, 'VEC4', True, 34962)
p['attributes'] = N; ix = read(p['indices']); p['indices'] = add(ix.astype(np.uint16), 5123, 'SCALAR', target=34963)
s = j['skins'][0]; s['inverseBindMatrices'] = add(read(s['inverseBindMatrices']), 5126, 'MAT4')
j['animations'] = [a for a in j['animations'] if not a['name'].endswith('_Root')]
memo = {}
for a in j['animations']:
    for sm in a['samplers']:
        for k in ('input', 'output'):
            i = sm[k]
            if i not in memo: memo[i] = add(read(i), 5126, j['accessors'][i]['type'], mm=k == 'input')
            sm[k] = memo[i]
im = j['images'][0]; v = j['bufferViews'][im['bufferView']]; im['bufferView'] = view(bin0[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])
while len(out) % 4: out.append(0)
j.update(accessors=accs, bufferViews=views, buffers=[{'byteLength': len(out)}]); j['extensionsUsed'] = j['extensionsRequired'] = ['KHR_mesh_quantization']
js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
open(os.path.join(D, 'susi_peli.glb'), 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + bytes(out))
print('susi_peli.glb', (28 + len(js) + len(out)) // 1024, 'KB')
