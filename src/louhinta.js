// Louhinta hakulla (ohje 332): hidas isku olan takaa. Nostossa oikea käsi on varren yläpäässä terän lähellä ja vasen tyvessä rinnan
// edessä, joten hakku painuu oikean olan yli selän taakse eikä vasen käsi kulje kaulan yli. Iskussa oikea käsi liukuu alas vasemman luo.
// Suunnat vartalon mukaan [eteen, oikealle, ylös] hartioiden keskeltä (axe.js guardArms). Aika on swingT (0-1,5, osuma 0,92);
// vauhti vaihtuu kohdissa 0,66 ja 1,2 (player.js), joissa hakku on paikallaan.
import { curve } from './kilpi.js';
const cl = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { const t = cl(x); return t * t * (3 - 2 * t); };
const TYVI_H = -0.15;   // vasemman käden ote varressa (m)
// [t, vasen käsi 3, varren suunta terään 3, käsien väli, sormien suunta 3, vartalon kierto, kumarrus]
const LOUHI = [
  [0, 0.3, 0.02, -0.38, 0.45, 0.35, 0.8, 0.2, 0.9, 0, -0.45, -0.1, 0.06],
  [0.3, 0.33, 0.1, -0.24, 0.1, 0.2, 0.97, 0.32, 1, 0, 0, -0.3, 0],
  [0.66, 0.27, 0.2, -0.06, -0.68, 0.3, 0.66, 0.34, 0.72, 0.1, 0.68, -0.52, -0.2],
  [0.8, 0.4, 0.08, 0.06, 0.0, 0.08, 1, 0.24, 1, 0, 0, -0.16, 0.04],
  [0.92, 0.42, 0.0, -0.24, 0.86, 0, 0.42, 0.12, 0.42, 0, -0.86, 0.1, 0.36],
  [1.06, 0.36, -0.02, -0.4, 0.98, 0.02, -0.08, 0.11, -0.08, 0, -0.98, 0.16, 0.52],
  [1.2, 0.36, -0.02, -0.4, 0.98, 0.02, -0.1, 0.11, -0.1, 0, -0.98, 0.16, 0.52],
  [1.5, 0.32, 0.02, -0.4, 0.8, 0.25, 0.1, 0.14, 0.1, 0, -0.95, 0, 0.12],
];
// Kuokinta (ohje 349): sama rytmi, mutta varsi on pitkä ja terä painuu maahan jalkojen eteen ja vetää multaa itseä kohti
const TYVI_K = -0.45, KUOKKA = [
  [0, 0.26, 0.04, -0.4, 0.62, 0.3, 0.6, 0.36, 0.7, 0, -0.7, -0.1, 0.06],
  [0.3, 0.32, 0.1, -0.3, 0.3, 0.2, 0.92, 0.44, 0.95, 0, -0.3, -0.26, 0],
  [0.62, 0.32, 0.14, -0.16, -0.42, 0.3, 0.86, 0.5, 0.9, 0.1, 0.4, -0.42, -0.1],
  [0.78, 0.42, 0.08, -0.1, 0.35, 0.1, 0.92, 0.42, 0.9, 0, -0.3, -0.14, 0.12],
  [0.92, 0.34, -0.08, -0.42, 0.7, 0.12, -0.68, 0.34, -0.7, 0, -0.74, 0.08, 0.6],
  [1.04, 0.31, -0.1, -0.45, 0.66, 0.12, -0.74, 0.32, -0.7, 0, -0.7, 0.1, 0.68],
  [1.24, 0.24, -0.1, -0.44, 0.66, 0.14, -0.72, 0.32, -0.72, 0, -0.68, 0.02, 0.58],
  [1.5, 0.24, 0, -0.42, 0.8, 0.2, -0.1, 0.35, 0.1, 0, -0.95, 0, 0.12],
];
// jatko = jatkuuko louhinta (0-1): hakku nousee kivestä suoraan alkuasentoon ja ote pysyy; w0 = paino iskun alkaessa
export const hoeMotion = (t, jatko, w0) => mineMotion(t, jatko, w0, KUOKKA, TYVI_K);
export function mineMotion(t, jatko = 0, w0 = 0, K = LOUHI, TYVI = TYVI_H) {
  const n = K.length - 1, KK = jatko > 0 ? [...K.slice(0, n), K[n].map((v, i) => i ? v + (K[0][i] - v) * jatko : v)] : K;
  const [a, b, c, d, e, f, g, ...r] = curve(KK, t), q = g / 2 / Math.hypot(d, e, f);
  return { G: { c: [a + d * q, b + e * q, c + f * q], dir: [d, e, f], e: r.slice(0, 3), gripR: TYVI + g, gripL: TYVI, thumb: 1, roll: 1.4 }, tw: r[3], ln: r[4], w: Math.max(w0, ease(t / 0.26)) * (1 - ease((t - 1.2) / 0.3) * (1 - jatko)) };
}
// Jalat: paino taakse nostossa, polvet joustavat iskussa
export function mineLegs(t, jatko = 0, w0 = 0) {
  const back = ease(t / 0.6), go = ease((t - 0.68) / 0.24), off = ease((t - 1.15) / 0.35);
  return [Math.max(w0, ease(t / 0.3)) * (1 - off * (1 - jatko)), (-0.45 * back + 1.5 * go) * (1 - off), (0.02 * back + 0.09 * go) * (1 - off)];
}
