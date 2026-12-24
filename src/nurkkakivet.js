// Nurkkakivet: rinteessä lattian kulmat ja pylväät lepäävät ladotuilla luonnonkivillä (builds.js kivijalat).
import { flatGeo, hash } from './axe.js';
import { kartta, verkko } from './puutavara.js';
import { KIVI, SAMMAL } from './kiveys.js';

const T = 32;
let aine = null;
const maalaa = (put) => { for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const p = hash(x >> 2, 611 + (y >> 1)), r = hash(x >> 1, 640 + (y >> 2)); put(x, y, y > 27 && r > 0.45 ? SAMMAL[r > 0.75 ? 1 : 0] : KIVI[y < 2 ? 5 : p > 0.8 ? 4 : p < 0.18 ? 2 : 3]); } };
// pinot: [[x, z, väli maahan]], y = 0 on palan pohja
export function makeNurkkakivet(pinot, siemen = 0) {
  const tris = [], P = (x, y, z, u, v) => ({ p: [x, y, z], uv: [u / T, 1 - v / T] });
  pinot.forEach(([cx, cz, vali], i) => {
    const h = (k) => hash(Math.round(siemen) + i * 37 + k, 677), koko = vali + 0.22, n = Math.max(1, Math.round(koko / 0.24)), kork = koko / n;
    for (let j = 0; j < n; j++) {   // ylimmästä alaspäin, alimmat leveimpiä
      const y1 = -j * kork + 0.005, y0 = y1 - kork - 0.01, R = 0.17 + 0.035 * j / n + h(j * 9) * 0.03, a0 = h(j * 9 + 1) * 6.28, dx = (h(j * 9 + 2) - 0.5) * 0.05, dz = (h(j * 9 + 3) - 0.5) * 0.05, N = 7;
      const K = Array.from({ length: N }, (_, k) => { const a = a0 + k / N * Math.PI * 2, r = R * (0.88 + 0.24 * h(j * 9 + 4 + k)); return [cx + dx + Math.cos(a) * r, cz + dz + Math.sin(a) * r]; });
      const pisto = (p, s) => [cx + dx + (p[0] - cx - dx) * s, cz + dz + (p[1] - cz - dz) * s], y2 = y1 - kork * 0.22, y3 = y0 + kork * 0.18;
      for (let k = 0; k < N; k++) {
        const a = K[k], b = K[(k + 1) % N], at = pisto(a, 0.86), bt = pisto(b, 0.86), u = (k * 9 + j * 5) % 20, w = 9;
        const nelio = (p, q, r, s) => tris.push([p, r, q], [p, s, r]);
        nelio(P(at[0], y1, at[1], u, 1), P(bt[0], y1, bt[1], u + w, 1), P(b[0], y2, b[1], u + w, 5), P(a[0], y2, a[1], u, 5));
        nelio(P(a[0], y2, a[1], u, 5), P(b[0], y2, b[1], u + w, 5), P(b[0], y3, b[1], u + w, 24), P(a[0], y3, a[1], u, 24));
        nelio(P(a[0], y3, a[1], u, 24), P(b[0], y3, b[1], u + w, 24), P(bt[0], y0, bt[1], u + w, 27), P(at[0], y0, at[1], u, 27));
        tris.push([P(cx + dx, y1, cz + dz, u + 4, 8), P(bt[0], y1, bt[1], u + w, 1), P(at[0], y1, at[1], u, 1)]);
      }
    }
  });
  return verkko(flatGeo(tris), aine ||= kartta(T, T, maalaa), 'nurkkakivet');
}
