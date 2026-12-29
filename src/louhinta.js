// Louhinta hakulla (ohje 332): hidas isku olan takaa. Nostossa oikea käsi on varren yläpäässä terän lähellä ja vasen tyvessä rinnan
// edessä, joten hakku painuu oikean olan yli selän taakse eikä vasen käsi kulje kaulan yli. Iskussa oikea käsi liukuu alas vasemman luo.
// Suunnat vartalon mukaan [eteen, oikealle, ylös] hartioiden keskeltä (axe.js guardArms). Aika on swingT (0-1,5, osuma 0,92);
// vauhti vaihtuu kohdissa 0,66 ja 1,2 (player.js), joissa hakku on paikallaan.
import { curve } from './kilpi.js';
const cl = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { const t = cl(x); return t * t * (3 - 2 * t); };
const TYVI = -0.15;   // vasemman käden ote varressa (m)
// [t, vasen käsi 3, varren suunta terään 3, käsien väli, sormien suunta 3, vartalon kierto, kumarrus]
const LOUHI = [
  [0, 0.3, 0.02, -0.38, 0.45, 0.35, 0.8, 0.2, 0.9, 0, -0.45, -0.1, 0.06],
  [0.3, 0.347, 0.03, -0.25, 0, 0.24, 0.965, 0.22, 1, 0, 0, -0.32, 0],
  [0.66, 0.282, 0.188, -0.006, -0.921, 0.303, 0.214, 0.241, 0.255, 0.072, 0.924, -0.609, -0.231],
  [0.8, 0.5, 0.066, 0.119, -0.109, 0.106, 1.004, 0.25, 1.014, 0, 0.11, -0.19, 0.043],
  [0.92, 0.405, -0.023, -0.38, 0.863, 0.006, 0.425, 0.117, 0.419, 0, -0.853, 0.071, 0.351],
  [1.06, 0.36, -0.02, -0.4, 0.98, 0.02, -0.08, 0.11, -0.08, 0, -0.98, 0.16, 0.52],
  [1.2, 0.36, -0.02, -0.4, 0.98, 0.02, -0.1, 0.11, -0.1, 0, -0.98, 0.16, 0.52],
  [1.5, 0.32, 0.02, -0.4, 0.8, 0.25, 0.1, 0.14, 0.1, 0, -0.95, 0, 0.12],
];
// kyynärpäiden suunta ja nyrkkien kierto varren ympäri avaimittain, [vasen 4, oikea 4]: valmiina, jotta kyynärpää ei hyppää nostossa (ennen 15 cm)
const RATA = [[-0.31, -0.7, -0.65, -1.35, 0.29, 0.03, -0.96, 0.63],
  [0.03, -0.43, -0.9, -1.41, -0.41, 0.34, -0.85, 0.63],
  [0.79, -0.53, -0.29, -2.1, 0.16, 0.24, -0.96, 0.85],
  [0.15, -0.61, -0.78, -0.72, 0.55, 0.37, -0.75, 0.3],
  [0.13, -0.43, -0.89, -0.89, 0.15, 0.2, -0.97, 0.39],
  [0.28, -0.16, -0.94, -1.24, -0.51, 0.09, -0.86, 0.69],
  [-0.72, -0.65, 0.25, -1.22, 0.45, -0.26, -0.85, 0.72],
  [-0.31, -0.7, -0.65, -1.35, 0.29, 0.03, -0.96, 0.63]];
RATA.forEach((q, i) => LOUHI[i].push(...q));
// jatko = jatkuuko louhinta (0-1): hakku nousee kivestä suoraan alkuasentoon ja ote pysyy; w0 = paino iskun alkaessa
export function mineMotion(t, jatko = 0, w0 = 0) {
  const K = LOUHI, n = K.length - 1, KK = jatko > 0 ? [...K.slice(0, n), K[n].map((v, i) => i ? v + (K[0][i] - v) * jatko : v)] : K;
  const [a, b, c, d, e, f, g, ...r] = curve(KK, t), q = g / 2 / Math.hypot(d, e, f);
  return { G: { c: [a + d * q, b + e * q, c + f * q], dir: [d, e, f], e: r.slice(0, 3), gripR: TYVI + g, gripL: TYVI, thumb: 1, roll: 1.4, rata: [r.slice(5, 9), r.slice(9)] }, tw: r[3], ln: r[4], w: Math.max(w0, ease(t / 0.26)) * (1 - ease((t - 1.2) / 0.3) * (1 - jatko)) };
}
// Jalat: paino taakse nostossa, polvet joustavat iskussa
export function mineLegs(t, jatko = 0, w0 = 0) {
  const back = ease(t / 0.6), go = ease((t - 0.68) / 0.24), off = ease((t - 1.15) / 0.35);
  return [Math.max(w0, ease(t / 0.3)) * (1 - off * (1 - jatko)), (-0.45 * back + 1.5 * go) * (1 - off), (0.02 * back + 0.09 * go) * (1 - off)];
}
