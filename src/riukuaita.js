// Riukuaita: vinot riu'ut seiväsparien välissä, sidottu vitsaksilla. Riukujen väli ja nousu on valittu niin, että samaan suuntaan
// käännetyt aidat jatkuvat riuku riu'ulta, myös 1 m:n versiot (nousu metrillä = yksi väli).
import { hash } from './axe.js';
import { puuaine, riuku, verkko } from './puutavara.js';
const VALI = 0.27, KORK = 1.09, _g = {};
function geo(L) {
  const T = [], E = L / 2, NOUSU = VALI;
  for (let k = -L; k <= 4; k++) {
    const y = (x) => VALI * (k + 0.35) + NOUSU * (x + E), h = (q) => hash(((k - 2 * E) % 12 + 24) * 5 + q, 250);
    let a = -E, b = E; if (y(a) < 0.04) a = -E + (0.04 - VALI * (k + 0.35)) / NOUSU; const katto = KORK + h(1) * 0.1; if (y(b) > katto) b = -E + (katto - VALI * (k + 0.35)) / NOUSU;
    if (b - a < 0.12) continue;
    const m = (a + b) / 2, r = 0.036 + h(2) * 0.005, z = (h(3) - 0.5) * 0.03;
    riuku(T, [[[a, y(a), 0], a > -E ? 0.027 : 0.036], [[m, y(m) + (h(4) - 0.5) * 0.02, z], r], [[b, y(b), 0], b < E ? 0.027 : 0.036]], 5, ['b0', 'b1', 'k1'][((k + L) * 2 + 1) % 3], (k + 5) * 9 % 40);
  }
  for (const x of L > 1 ? [-0.5, 0.5] : [0]) {
    for (const s of [-1, 1]) { const h = (q) => hash(x * 8 + s * 3 + q + 20, 251); riuku(T, [[[x + s * 0.012, -0.1, s * 0.075], 0.03], [[x + (h(1) - 0.5) * 0.03, 0.6, s * 0.068], 0.032], [[x + (h(2) - 0.5) * 0.06, 1.16 + h(3) * 0.1, s * 0.08], 0.026], [[x + (h(2) - 0.5) * 0.06, 1.24 + h(3) * 0.1, s * 0.082], 0.006]], 5, s > 0 ? 'b0' : 'k0', 12); }
    for (const [y, t] of [[0.46, 0.05], [1.0, -0.04]]) for (const s of [-1, 1]) {   // vitsas kiertää seiväsparin
      riuku(T, [[[x + s * 0.042, y - t * 0.5, -0.115], 0.012], [[x + s * 0.046, y, 0], 0.012], [[x + s * 0.042, y + t * 0.5, 0.115], 0.012]], 4, 'vitsas', 50);
      riuku(T, [[[x - 0.05, y + s * t * 0.5, s * 0.115], 0.012], [[x + 0.05, y + s * t * 0.5, s * 0.115], 0.012]], 4, 'vitsas', 56);
    }
  }
  return T;
}
export function makeAita(L = 2) {
  const E = L / 2, m = verkko(_g[L] || geo(L), puuaine('harmaa'), 'riukuaita', [...[0.2, 0.5, 0.8].map((y) => [-E, y, -0.03, E, y + 0.06, 0.03]), ...(L > 1 ? [-0.5, 0.5] : [0]).flatMap((x) => [-1, 1].map((s) => [x - 0.03, 0, s * 0.075 - 0.03, x + 0.03, 1.25, s * 0.075 + 0.03]))]);
  _g[L] = m.geometry; return [m];
}
