// Puuseinästä tehdyt palat: akkunaseinä ja lankkuovi sekä katon päätykolmiot. Sama laudoitus ja tekstuuri kuin puuseinässä.
import { flatGeo } from './axe.js';
import { ulos } from './tyopoyta.js';
import { laudat, lautaAine, X0, VALI, POIKKI, SEINA_TW, SEINA_TH } from './puuseina.js';
import { puuaine, palkki, riuku, verkko } from './puutavara.js';
import { KALTEVUUS } from './katto.js';

const TAHKOT = [[0, 1, 3, 2], [5, 4, 6, 7], [2, 3, 7, 6], [1, 0, 4, 5], [4, 0, 2, 6], [1, 5, 7, 3]];
// pystylaudan pala: X = laudan koko leveys (tekstuuriin), yläreuna voi olla vino [y vasen, y oikea]
function lauta(T, [x0, x1], y0, [ya, yb], z0, z1, X, rivi, R, v, nosto = 0) {
  const c = Array.from({ length: 8 }, (_, i) => [i & 1 ? x1 : x0, i & 2 ? (i & 1 ? yb : ya) : y0, i & 4 ? z1 : z0]), w = v * VALI + rivi + 0.2, O = [];
  TAHKOT.forEach((f, t) => {
    const q = f.map((i) => { const p = c[i], u = X0 + nosto + p[1] * 50, s = (p[0] - X[0]) / (X[1] - X[0]) * (R - 0.4), d = (p[2] - z0) / (z1 - z0); return { p, uv: [(t === 2 || t === 3 ? 60 + d * 2 : u) / SEINA_TW, 1 - (w + (t === 4 ? 1 + d * 1.6 : t === 5 ? R - 1.4 - d * 1.6 : s)) / SEINA_TH] }; });
    O.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]);
  });
  T.push(...ulos(O));
}
// laudoitus, jossa on aukko [x0, x1, y0, y1]
function aukollinen(v, [ax, bx, ay, by]) {
  const T = [];
  for (const [x0, x1, z0, z1, rivi, R] of laudat(2, v)) {
    const L = (a, b, y0, y1) => { if (b - a > 0.012 && y1 - y0 > 0.01) lauta(T, [a, b], y0, [y1, y1], z0, z1, [x0, x1], rivi, R, v); };
    if (x1 <= ax || x0 >= bx) { L(x0, x1, 0, 2); continue; }
    L(x0, x1, 0, ay); L(x0, x1, by, 2); L(x0, Math.min(x1, ax), ay, by); L(Math.max(x0, bx), x1, ay, by);
  }
  return flatGeo(T);
}
const osatAukko = ([ax, bx, ay, by]) => [[-1, 0, -0.1, ax, 2, 0.03], [bx, 0, -0.1, 1, 2, 0.03], [ax, by, -0.1, bx, 2, 0.03], ...(ay > 0 ? [[ax, 0, -0.1, bx, ay, 0.03]] : [])];
const poikkipuut = (T) => { for (const y of POIKKI) palkki(T, [-1, y, -0.1], [1, y + 0.14, -0.04], 0, 'p4', 0); };
const _g = {}, kerran = (k, f) => (_g[k] ||= f());

const AKKUNA = [-0.4, 0.4, 0.9, 1.5];
export function makeAkkuna() {
  const puu = kerran('akkuna', () => {
    const T = []; poikkipuut(T);
    for (const s of [-1, 1]) palkki(T, [s > 0 ? 0.395 : -0.465, 0.88, -0.085], [s > 0 ? 0.465 : -0.395, 1.52, 0.05], 1, s > 0 ? 'p0' : 'p3', 10);
    palkki(T, [-0.51, 0.83, -0.09], [0.51, 0.9, 0.085], 0, 'p2', 4); palkki(T, [-0.5, 1.495, -0.09], [0.5, 1.575, 0.06], 0, 'p5', 20);   // ikkunalauta ja otsalauta
    // aukko on tyhjä: lasia ei vielä ole, joten ei myöskään ristipuita
    // luukku auki seinää vasten
    palkki(T, [-0.9, 0.905, 0.036], [-0.7, 1.5, 0.06], 1, 'p1', 40); palkki(T, [-0.694, 0.89, 0.036], [-0.49, 1.49, 0.062], 1, 'p4', 12);
    for (const y of [0.98, 1.34]) palkki(T, [-0.88, y, 0.06], [-0.44, y + 0.07, 0.082], 0, 'p2', y * 30); return flatGeo(T);
  });
  return [verkko(kerran('akkunaL', () => aukollinen(0, AKKUNA)), lautaAine(), 'laudat', osatAukko(AKKUNA)), verkko(puu, puuaine('koivu'), 'karmi')];
}
// Lankkuovi: koko 2 x 2 m:n pala on ovea. Sarana x = 0, lehti 0-2 m.
export function makeOvilehti() {
  return verkko(kerran('lehti', () => {
    const T = [], x = [0.008, 0.262, 0.488, 0.77, 1.012, 1.246, 1.53, 1.752, 1.992];
    for (let i = 0; i < 8; i++) palkki(T, [x[i] + 0.002, 0.03 + (i * 3 % 4) * 0.004, -0.024], [x[i + 1] - 0.002, 1.994 - (i * 5 % 3) * 0.004, 0.022 + (i * 3 % 4) * 0.003], 1, ['p3', 'p1', 'p5', 'p2', 'p0', 'p4', 'p1', 'p3'][i], 3 + i * 7 % 25);
    for (const [y, k] of [[0.2, 'p4'], [0.94, 'p0'], [1.66, 'p2']]) palkki(T, [0.05, y, -0.066], [1.95, y + 0.14, -0.022], 0, k, y * 9);   // pienat sisäpuolella
    for (const [y, u] of [[0.34, 4], [1.08, 20]]) palkki(T, [0.1, y, -0.058], [1.86, y + 0.12, -0.022], 0, 'p5', u, (p) => [p[0], p[1] + (p[0] - 0.1) * 0.267, p[2]]);   // vinotuet saranan puolelta ylös
    for (const y of [0.225, 0.965, 1.685]) { palkki(T, [-0.02, y, 0.03], [0.74, y + 0.09, 0.05], 0, 'b0', 8 + y * 12, (p) => p[0] > 0.7 ? [p[0], y + 0.045 + (p[1] - y - 0.045) * 0.45, p[2]] : p); riuku(T, [[[0, y - 0.03, 0.03], 0.034], [[0, y + 0.12, 0.03], 0.034]], 6, 'k0', 10); }   // puiset saranat
    for (const s of [1, -1]) riuku(T, [[[1.84, 0.86, s * 0.02], 0.017], [[1.85, 0.93, s * 0.085], 0.021], [[1.85, 1.15, s * 0.088], 0.021], [[1.84, 1.22, s * 0.02], 0.017]], 5, 'b1', 60);   // oksanhaarasta vedin
    return flatGeo(T);
  }), puuaine('leppa'), 'ovilehti', [...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => [-1 + i / 4, 0.03, -0.024, -0.75 + i / 4, 2, 0.03]), ...[0.2, 0.94, 1.66].map((y) => [-0.95, y, -0.066, 0.95, y + 0.14, -0.024])]);
}
// Matala seinä (1,1 m) täyttää kolmioiden välin leveän talon päädyssä.
// Päätykolmio (nousee +x:ään kuten turvekaton lape) ja harjakolmio. Molemmat puolet näyttävät samalta, joten kolmion voi kääntää kummin päin vain.
export function makePaaty(id) {
  const H = id === 'matala' ? () => 1.1 : id === 'paaty' ? (x) => KALTEVUUS * (x + 1) + 0.035 : (x) => KALTEVUUS * (1 - Math.abs(x)) + 0.035;
  return [verkko(kerran(id, () => {
    const T = [], v = id === 'paaty' ? 0 : 1, V = laudat(2, v);
    const L = (x0, x1, z0, z1, X, rivi, R) => { for (const [a, b] of id !== 'harjapaaty' || x0 >= 0 || x1 <= 0 ? [[x0, x1]] : [[x0, 0], [0, x1]]) lauta(T, [a, b], 0, [H(a), H(b)], z0, z1, X, rivi, R, v, 38); };   // nosto: laudan tumma alapää jää pois
    for (const [x0, x1, , z1, rivi, R] of V) if (R > 10) L(x0, x1, -0.018, 0.018, [x0, x1], rivi, R); else { L(x0, x1, 0.017, 0.045 + z1 * 0.1, [x0, x1], rivi, R); L(x0, x1, -0.045, -0.017, [x0, x1], rivi, R); }
    return flatGeo(T);
  }), lautaAine(), 'paaty', [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [-1 + i / 4, 0, -0.045, -0.75 + i / 4, H(-0.875 + i / 4), 0.045]))];
}
