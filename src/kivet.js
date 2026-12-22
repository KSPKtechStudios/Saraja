// Kivien ja kalliolohkareiden oikea muoto törmäyksiin (ohje 308). Jokainen kivi on kupera kappale: mallin kupera kuori
// muutetaan tasoiksi (n · p <= d), ja tasot siirretään kiven omalla matriisilla maailmaan. Näin osuma-alue on sama kuin näkyvä
// kivi myös silloin, kun kivi on venytetty, kallistettu tai yli kymmenen metriä leveä.
import * as THREE from 'three';
import { ConvexHull } from 'three/examples/jsm/math/ConvexHull.js';

const _n = new THREE.Vector3(), _v = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion();
const cache = new WeakMap();

// Mallin kuori: { N: [nx, ny, nz, d]..., V: kärjet }. Lähes samansuuntaiset tahkot yhdistetään.
function hullOf(geo) {
  let H = cache.get(geo);
  if (H) return H;
  const P = geo.attributes.position, pts = [], seen = new Set();
  for (let i = 0; i < P.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(P, i), k = `${Math.round(v.x * 500)},${Math.round(v.y * 500)},${Math.round(v.z * 500)}`;
    if (!seen.has(k)) { seen.add(k); pts.push(v); }
  }
  const hull = new ConvexHull().setFromPoints(pts), N = [];
  for (const f of hull.faces) if (f.area > 1e-6 && !N.some((m) => m.dot(f.normal) > 0.99)) N.push(f.normal.clone());
  H = { N: N.map((n) => { let d = -Infinity; for (const v of pts) d = Math.max(d, v.dot(n)); return [n.x, n.y, n.z, d]; }), V: hull.vertices.map((v) => v.point.clone()) };
  cache.set(geo, H);
  return H;
}

// Kiinteä kappale maailmassa: P = tasot, x/z/rad = ympyrä jonka sisällä kappale on, top/bot = korkeudet, r = leveyden keskiarvo
export function makeSolid(geo, m) {
  const H = hullOf(geo), P = new Float64Array(H.N.length * 4);
  m.decompose(_p, _q, _s);
  H.N.forEach(([a, b, c, d], i) => {
    _n.set(a / _s.x, b / _s.y, c / _s.z);
    const l = _n.length(); _n.divideScalar(l).applyQuaternion(_q);
    P[i * 4] = _n.x; P[i * 4 + 1] = _n.y; P[i * 4 + 2] = _n.z; P[i * 4 + 3] = d / l + _n.dot(_p);
  });
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, top = -Infinity, bot = Infinity;
  const W = H.V.map((v) => _v.copy(v).applyMatrix4(m).toArray());
  for (const [x, y, z] of W) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); top = Math.max(top, y); bot = Math.min(bot, y); }
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
  return { P, x, z, top, bot, r: (x1 - x0 + z1 - z0) / 4, rad: Math.max(...W.map((w) => Math.hypot(w[0] - x, w[2] - z))) };
}

// Pystysuora leikkaus kohdassa (x, z): { h: yläpinta, b: alapinta, slope } tai null. foot = armo vaakasuunnassa jyrkille kyljille.
const _c = { h: 0, b: 0, slope: 0 };
export function column(S, x, z, foot = 0) {
  const dx = x - S.x, dz = z - S.z, R = S.rad + foot;
  if (dx * dx + dz * dz > R * R) return null;
  const P = S.P; let h = Infinity, b = -Infinity, sl = 0;
  for (let i = 0; i < P.length; i += 4) {
    const a = P[i], ny = P[i + 1], c = P[i + 2], nh = Math.hypot(a, c), e = P[i + 3] - a * x - c * z + (ny < 0.55 ? foot * nh : 0);
    if (ny > 0.02) { const y = e / ny; if (y < h) { h = y; sl = nh / ny; } }
    else if (ny < -0.02) { const y = e / ny; if (y > b) b = y; }
    else if (e < 0) return null;
  }
  if (h <= b) return null;
  _c.h = h; _c.b = b; _c.slope = sl;
  return _c;
}

// Lyhin vaakasuora tie ulos kappaleesta, kun pallon (säde r) keskipiste on (x, y, z). null = ei kosketusta.
const _e = { nx: 0, nz: 0, k: 0 };
export function pushOut(S, x, y, z, r) {
  const dx = x - S.x, dz = z - S.z, R = S.rad + r;
  if (dx * dx + dz * dz > R * R || y > S.top + r || y < S.bot - r) return null;
  const P = S.P; let best = Infinity;
  for (let i = 0; i < P.length; i += 4) {
    const a = P[i], c = P[i + 2], g = P[i + 3] - a * x - P[i + 1] * y - c * z + r;
    if (g <= 0) return null;
    const nh = Math.hypot(a, c);
    if (nh < 0.3) continue;
    const k = g / nh;
    if (k < best) { best = k; _e.nx = a / nh; _e.nz = c / nh; }
  }
  if (best === Infinity) return null;
  _e.k = best;
  return _e;
}

export function inside(S, x, y, z) {
  if (y > S.top || y < S.bot || (x - S.x) ** 2 + (z - S.z) ** 2 > S.rad * S.rad) return false;
  for (let P = S.P, i = 0; i < P.length; i += 4) if (P[i] * x + P[i + 1] * y + P[i + 2] * z > P[i + 3]) return false;
  return true;
}
