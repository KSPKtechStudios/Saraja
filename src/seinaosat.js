// Puuseinästä tehdyt palat: akkunaseinä ja lankkuovi sekä katon päätykolmiot. Sama laudoitus ja tekstuuri kuin puuseinässä.
import { flatGeo } from './axe.js';
import { ulos } from './tyopoyta.js';
import { laudat, lautaAine, X0, VALI, POIKKI, SEINA_TW, SEINA_TH } from './puuseina.js';
import { puuaine, palkki, riuku, verkko } from './puutavara.js';
import { KALTEVUUS } from './katto.js';
import { makeSeina } from './hirsiseina.js';
import { makeMuuri } from './kivimuuri.js';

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
  for (const [x0, x1, z0, z1, rivi, R] of laudat(1, v)) {
    const L = (a, b, y0, y1) => { if (b - a > 0.012 && y1 - y0 > 0.01) lauta(T, [a, b], y0, [y1, y1], z0, z1, [x0, x1], rivi, R, v); };
    if (x1 <= ax || x0 >= bx) { L(x0, x1, 0, 2); continue; }
    L(x0, x1, 0, ay); L(x0, x1, by, 2); L(x0, Math.min(x1, ax), ay, by); L(Math.max(x0, bx), x1, ay, by);
  }
  return flatGeo(T);
}
const _g = {}, kerran = (k, f) => (_g[k] ||= f());

// ---------- akkuna: 1 m leveä, seinä laudasta, hirrestä tai kivestä. Aukko on tyhjä, koska lasia ei vielä ole. ----------
const HX = 0.28;   // aukon puolikas leveys
// D = seinän puolikas paksuus, aukko korkeudella y0-y1
function akkunanPuut(y0, y1, D, poikki) {
  const T = [];
  if (poikki) for (const y of POIKKI) palkki(T, [-0.5, y, -0.1], [0.5, y + 0.14, -0.04], 0, 'p4', 0);
  for (const s of [-1, 1]) palkki(T, [s > 0 ? HX - 0.01 : -HX - 0.065, y0 - 0.02, -D], [s > 0 ? HX + 0.065 : -HX + 0.01, y1 + 0.02, D], 1, s > 0 ? 'p0' : 'p3', 10);
  palkki(T, [-HX - 0.1, y0 - 0.075, -D - 0.01], [HX + 0.1, y0 + 0.005, D + 0.04], 0, 'p2', 4); palkki(T, [-HX - 0.09, y1 - 0.005, -D - 0.005], [HX + 0.09, y1 + 0.08, D + 0.012], 0, 'p5', 20);   // ikkunalauta ja otsalauta
  // luukku on saranoitu yläreunasta ja nostettu kepin varaan
  const H = y1 - y0 + 0.05, A = 1.38, py = y1 + 0.03, pz = D + 0.014, k = ([x, y, z]) => [x, py - y * Math.cos(A) + z * Math.sin(A), pz + y * Math.sin(A) + z * Math.cos(A)];
  const osa = (a, b, L, kaista, u) => palkki(T, [a[0], -b[1], a[2]], [b[0], -a[1], b[2]], L, kaista, u, ([x, y, z]) => k([x, -y, z]));
  osa([-HX - 0.03, 0, 0], [-0.004, H, 0.024], 1, 'p1', 40); osa([0.004, 0.008, 0], [HX + 0.03, H - 0.01, 0.026], 1, 'p4', 12);
  for (const y of [0.09, H - 0.17]) osa([-HX, y, 0.024], [HX, y + 0.07, 0.044], 0, 'p2', y * 30);
  riuku(T, [[[0.2, y0, D + 0.02], 0.015], [k([0.2, H * 0.8, -0.006]), 0.013]], 5, 'k0', 20);
  return flatGeo(T);
}
const karmi = (k, ...a) => verkko(kerran('akkuna' + k, () => akkunanPuut(...a)), puuaine('koivu'), 'karmi');
export const makeAkkuna = () => [verkko(kerran('akkunaL', () => aukollinen(0, [-HX, HX, 0.9, 1.5])), lautaAine(), 'laudat', [[-0.5, 0, -0.1, 0.5, 0.9, 0.03], [-0.5, 1.5, -0.1, 0.5, 2, 0.03], [-0.5, 0.9, -0.1, -HX, 1.5, 0.03], [HX, 0.9, -0.1, 0.5, 1.5, 0.03]]), karmi('lauta', 0.9, 1.5, 0.075, true)];
export const makeHirsiakkuna = () => [makeSeina(1, true), karmi('hirsi', 1, 1.67, 0.175)];
export const makeKiviakkuna = () => [makeMuuri(1, true), karmi('kivi', 0.9, 1.5, 0.17)];

// ---------- lankkuovi: 1 m leveä, karmi ja lehti ilman seinää ympärillä ----------
// Karmi on yhtä syvä kuin viereinen seinä. Pariovessa keskeltä puuttuu karmi ja lehti on vähän leveämpi.
export const KARMI = { ohut: 0.085, syva: 0.17 };
export const karmiGeo = (syv, pari) => kerran('ovikarmi' + syv + pari, () => {
  const T = [], D = KARMI[syv];
  palkki(T, [-0.5, 0, -D], [-0.42, 1.925, D], 1, 'p0', 6); if (!pari) palkki(T, [0.42, 0, -D], [0.5, 1.925, D], 1, 'p3', 14);
  palkki(T, [-0.5, 1.92, -D - 0.004], [0.5, 2, D + 0.004], 0, 'p2', 14); palkki(T, [-0.42, -0.02, -D * 0.8], [pari ? 0.5 : 0.42, 0.024, D * 0.8], 0, 'p4', 30);
  return flatGeo(T);
});
// sarana x = 0, lehti 0-W
export const lehtiGeo = (pari) => kerran('lehti' + pari, () => {
  const T = [], W = pari ? 0.912 : 0.832, x = [0.004, 0.27, 0.49, 0.76, 1].map((k) => k * W);
  for (let i = 0; i < 4; i++) palkki(T, [x[i] + 0.002, 0.034 + (i % 2) * 0.005, -0.022], [x[i + 1] - 0.002, 1.912 - (i % 3) * 0.004, 0.02 + (i * 3 % 4) * 0.003], 1, ['p3', 'p1', 'p5', 'p2'][i], 3 + i * 9);
  for (const [y, k] of [[0.2, 'p4'], [1.58, 'p0']]) palkki(T, [0.04, y, -0.056], [W - 0.04, y + 0.13, -0.02], 0, k, y * 20);   // pienat sisäpuolella
  palkki(T, [0.07, 0.335, -0.05], [W - 0.07, 0.455, -0.02], 0, 'p5', 20, (p) => [p[0], p[1] + (p[0] - 0.07) * 1.12 / (W - 0.14), p[2]]);   // vinotuki saranan puolelta ylös
  for (const y of [0.225, 1.6]) { palkki(T, [-0.012, y, 0.028], [0.44, y + 0.085, 0.046], 0, 'b0', 8 + y * 12, (p) => p[0] > 0.4 ? [p[0], y + 0.0425 + (p[1] - y - 0.0425) * 0.45, p[2]] : p); riuku(T, [[[0, y - 0.03, 0.028], 0.028], [[0, y + 0.115, 0.028], 0.028]], 6, 'k0', 10); }   // puiset saranat
  for (const s of [1, -1]) riuku(T, [[[W - 0.1, 0.84, s * 0.018], 0.015], [[W - 0.095, 0.9, s * 0.075], 0.019], [[W - 0.095, 1.08, s * 0.078], 0.019], [[W - 0.1, 1.14, s * 0.018], 0.015]], 5, 'b1', 60);   // oksanhaarasta vedin
  return flatGeo(T);
});
export const makeKarmi = () => verkko(karmiGeo('ohut', false), puuaine('tumma'), 'ovikarmi', [[-0.5, 0, -0.085, -0.42, 1.92, 0.085], [0.42, 0, -0.085, 0.5, 1.92, 0.085], [-0.5, 1.92, -0.085, 0.5, 2, 0.085]]);
export const makeOvilehti = () => verkko(lehtiGeo(false), puuaine('leppa'), 'ovilehti', [...[0, 1, 2, 3].map((i) => [-0.42 + i * 0.21, 0.03, 0, -0.21 + i * 0.21, 1.91, 0.06]), [-0.38, 0.2, 0, 0.38, 0.33, 0.07], [-0.38, 1.58, 0, 0.38, 1.71, 0.07]]);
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
