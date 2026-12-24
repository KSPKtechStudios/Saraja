// Kivimuuri: luonnonkiviä kylmämuurina, välissä sammalta. Sama ladonta kuin kiveyksessä, mutta kivet ovat matalia ja limittäin
// riveissä, ja ne työntyvät esiin eri verran. Ydin jatkuu ohuempana yli ruudun ja täyttää nurkan.
import { flatGeo, hash } from './axe.js';
import { kartta, verkko } from './puutavara.js';
import { kiviKulmat, maalaaKivet, KIVI, MULTA, SAMMAL } from './kiveys.js';

const TW = 320, TH = 128;
const rivit = (n, kpl, s) => [9, 27, 43, 61, 77, 92].flatMap((y, r) => Array.from({ length: kpl + (r % 2) }, (_, i) => [((i + (r % 2 ? 0 : 0.5)) / kpl * n) * 0.94 + n * 0.03 + (hash(i + r * 7, s) - 0.5) * 7, y + (hash(i + r * 5, s + 1) - 0.5) * 5]));
const LADONTA = [{ ox: 0, oy: 0, n: 100, m: 100, k: 3.4, s: rivit(100, 3, 260) }, { ox: 100, oy: 0, n: 100, m: 100, k: 3.4, s: rivit(100, 3, 264) }, { ox: 200, oy: 0, n: 50, m: 100, k: 3.4, s: rivit(50, 2, 268) },
  // akkuna: kivet aukon ympärillä, aukko pikseleinä ylhäältä [x0, x1, y0, y1]
  { ox: 256, oy: 0, n: 50, m: 100, k: 3.4, aukko: [11, 39, 25, 55], s: [[13, 13], [39, 12], [5.5, 33], [5.5, 48], [44.5, 32], [44.5, 47], [9, 63], [35, 62], [22, 78], [47, 77], [3, 78], [11, 92], [37, 92]] }];
// kivi katkaistaan aukon reunaan sillä puolella, jolla se on
function aukkoon(D, i) {
  const R = kiviKulmat(D, i); if (!D.aukko) return R;
  const [x0, x1, y0, y1] = D.aukko, [cx, cy] = D.s[i], [j, s, d] = cy < y0 ? [1, 1, y0] : cy > y1 ? [1, -1, y1] : cx < x0 ? [0, 1, x0] : [0, -1, x1], U = [], e = (p) => s * (p[j] - d / 50);
  R.forEach((p, k) => { const q = R[(k + 1) % R.length], a = e(p), b = e(q); if (a <= 0) U.push(p); if (a < 0 !== b < 0 && a !== b) { const t = a / (a - b); U.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } });
  return U;
}
const KULMAT = LADONTA.map((D) => D.s.map((_, i) => aukkoon(D, i)));
function maalaa(put) {
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) put(x, y, KIVI[1]);
  LADONTA.forEach((D, v) => maalaaKivet(put, D, KULMAT[v], v + 5));
  for (let y = 100; y < 114; y++) for (let x = 0; x < 128; x++) {   // päät ja päällinen: pitkittäin kulkevat kivet
    const L = [0, 17, 41, 58, 84, 101, 128], k = L.findIndex((a) => a > x) - 1, a = x - L[k], b = L[k + 1] - x, j = y - 100, t = 3 + (hash(k, 270) > 0.5 ? 1 : 0);
    put(x, y, a === 0 ? MULTA[0] : KIVI[a === 1 || j === 0 ? t + 2 : b === 1 || j === 13 ? t - 2 : hash(x >> 2, 271 + (j >> 1)) > 0.7 ? t - 1 : t]);
  }
  for (let y = 114; y < TH; y++) for (let x = 0; x < TW; x++) { const p = hash(x >> 1, 272 + (y >> 1)); put(x, y, y < 117 ? KIVI[y === 114 ? 5 : 2] : p > 0.75 ? SAMMAL[1] : p > 0.55 ? SAMMAL[0] : MULTA[p > 0.3 ? 0 : 1]); }   // kivien kyljet ja raot
}
const P = (p, u, w) => ({ p, uv: [u / TW, 1 - w / TH] });
const YDIN = 0.112;
function geo(L, v, aukko = false) {
  const T = [], E = L / 2, nelio = (a, b, c, d) => T.push([a, b, c], [a, c, d]);
  for (const s of [1, -1]) {
    const q = aukko ? 3 : L < 2 ? 2 : (v + (s < 0 ? 1 : 0)) % 2, D = LADONTA[q], K = (x, y, z) => [s * (x - E), 2 - y, s * z];
    KULMAT[q].forEach((R, i) => {
      const cx = D.s[i][0] / 50, cy = D.s[i][1] / 50, h = (k) => hash(i * 5 + k, 273 + q), z0 = 0.134 + h(1) * 0.018, kx = (h(2) - 0.5) * 0.05, ky = (h(3) - 0.5) * 0.06, raja = (p) => p[0] < 0.001 || p[0] > L - 0.001 || p[1] < 0.001 || p[1] > 1.999;
      const Z = (p) => raja(p) ? 0.138 : Math.max(0.126, Math.min(0.158, z0 + (p[0] - cx) * kx + (p[1] - cy) * ky)), px = (m, n) => Math.max(0.4, Math.min(n - 0.6, m * 50));
      const sis = (p) => { const l = Math.hypot(p[0] - cx, p[1] - cy), g = [L, 2]; return [0, 1].map((j) => p[j] < 0.001 || p[j] > g[j] - 0.001 ? p[j] : p[j] - (p[j] - (j ? cy : cx)) / l * 0.02); };
      const Q = R.map((p) => { const r = sis(p); return P(K(r[0], r[1], Z(p)), D.ox + px(r[0], D.n), px(r[1], 100)); });
      const c = P(K(cx, cy, Math.min(0.165, z0 + 0.012)), D.ox + px(cx, D.n), px(cy, 100));   // keskeltä hieman pullea
      Q.forEach((a, k) => { const n = (k + 1) % Q.length, l = Math.hypot(R[n][0] - R[k][0], R[n][1] - R[k][1]) * 50, u = 4 + h(k) * 100, y = (p, x) => P(p.p, x, 114.4), al = (p, x) => P(K(p[0], p[1], YDIN - 0.002), x, 116.6); T.push([c, Q[n], a]); nelio(y(a, u), y(Q[n], u + l), al(R[n], u + l), al(R[k], u)); });
    });
    for (const [x0, x1, y0, y1] of aukko ? [[0, L, 0, 0.5], [0, L, 1.1, 2], [0, 0.22, 0.5, 1.1], [0.78, 1, 0.5, 1.1]] : [[0, L, 0, 2]]) nelio(...[[x0, y1], [x1, y1], [x1, y0], [x0, y0]].map(([x, y]) => P(K(x, y, YDIN), 2 + x * 50, 126.5 - (2 - y) * 4)));
  }
  for (const [y, s] of [[2, 1], [0, -1]]) { const f = [[-E, 0.138], [E, 0.138], [E, -0.138], [-E, -0.138]].map(([x, z]) => P([x, y, z], 4 + (x + E) * 50, 107 + z * 48)); if (s > 0) nelio(...f); else nelio(f[0], f[3], f[2], f[1]); }
  for (const s of [-1, 1]) {   // päät ja nurkan täyte
    const X = (x) => s * x, pinta = (x, z, y0, y1) => { const f = [[z, y0], [-z, y0], [-z, y1], [z, y1]].map(([c, y]) => P([X(x), y, s * c], 6 + (2 - y) * 50, 107 + c * 46)); nelio(...f); };
    pinta(E, 0.138, 0, 2); pinta(E + 0.13, 0.118, 0, 1.99);
    for (const c of [-1, 1]) { const f = [[E, 0], [E + 0.13, 0], [E + 0.13, 1.99], [E, 1.99]].map(([x, y]) => P([X(x), y, c * 0.118], 6 + (2 - y) * 50, 101 + (x - E) * 50)); if (s * c > 0) nelio(...f); else nelio(f[0], f[3], f[2], f[1]); }
    const f = [[E, 0.118], [E + 0.13, 0.118], [E + 0.13, -0.118], [E, -0.118]].map(([x, z]) => P([X(x), 1.99, z], 20 + (x - E) * 50, 107 + z * 48)); if (s > 0) nelio(...f); else nelio(f[0], f[3], f[2], f[1]);
  }
  return flatGeo(T);
}
let _g = null, _m = null;
export function makeMuuri(L = 2, aukko = false) {
  _g ||= { 2: [geo(2, 0), geo(2, 1)], 1: [geo(1, 0)], a: [geo(1, 0, true)] }; _m ||= kartta(TW, TH, maalaa);
  const m = verkko(_g[aukko ? 'a' : L][0], _m, 'kivimuuri', aukko ? [[-0.5, 0, -0.15, 0.5, 0.9, 0.15], [-0.5, 1.5, -0.15, 0.5, 2, 0.15], [-0.5, 0.9, -0.15, -0.28, 1.5, 0.15], [0.28, 0.9, -0.15, 0.5, 1.5, 0.15]] : [[-L / 2, 0, -0.15, L / 2, 2, 0.15]]); m.userData.muodot = _g[aukko ? 'a' : L]; return m;
}
export function asetaMuuri(o, x, y, z) {
  const m = o.getObjectByName('kivimuuri'), h = (i) => hash(Math.round(x * 4) + i * 131, Math.round(z * 4) + Math.round(y) * 57) > 0.5; m.geometry = m.userData.muodot[h(6) && m.userData.muodot[1] ? 1 : 0]; m.rotation.y = h(7) ? Math.PI : 0;
}
