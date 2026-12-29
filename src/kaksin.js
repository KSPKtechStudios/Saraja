// Kahden käden taisteluiskut: kvartsikirves ja sarvihakku (ohjeet 332 ja 334). Sama tapa kuin louhinnassa (louhinta.js): vasen käsi pysyy
// varren tyvessä rinnan edessä ja oikea liukuu nostossa ylös kohti terää, joten kumpikaan käsi ei kulje kaulan läpi eikä irtoa varresta.
// Suunnat vartalon mukaan [eteen, oikealle, ylös] hartioiden keskeltä (axe.js guardArms). Aika on swingT (0-1,5, osuma 0,92).
import { curve } from './kilpi.js';
import { KANTO } from './kaivu.js';
const TYVI = { hiottukirves: -0.17, sarvikuokka: -0.15, kivikuokka: -0.44 };   // vasemman käden ote varressa (m)
// [vasen käsi 3, varren suunta terään 3, käsien väli, terän suunta 3, vartalon kierto, kumarrus]
const VALMIS = [0.32, 0.02, -0.36, 0.45, 0.3, 0.8, 0.2, 0.9, 0, -0.45, -0.05, 0.05];
const YLHAALTA = (n) => [[0.55, 0.3, 0.22, -0.05, -0.56, 0.26, 0.76, 0.33, 0.82, 0, 0.6, -0.48, -0.14], [0.74, 0.4, 0.07, 0.06, 0.05, 0.08, 1, 0.22, 1, 0, -0.05, -0.12, 0.02],
  [0.92, 0.42, 0, -0.26, 0.9, 0, 0.36, 0.12, 0.36, 0, -0.9, 0.08, 0.3 + 0.08 * n], [1.22, 0.33, -0.01, -0.44, 0.96, 0, -0.16, 0.11, -0.16, 0, -0.96, 0.12, 0.42 + 0.12 * n]];
const ISKUT = {
  hiottukirves: [
    // oikealta olalta viistosti vasemmalle alas
    [[0.5, 0.29, 0.18, -0.1, -0.6, 0.44, 0.6, 0.32, 0.65, 0, 0.65, -0.55, -0.08], [0.74, 0.4, 0.09, 0.0, 0.12, 0.4, 0.9, 0.22, 0.95, -0.25, 0, -0.12, 0.06],
      [0.92, 0.42, 0.01, -0.28, 0.9, -0.1, 0.32, 0.12, 0.3, -0.3, -0.88, 0.2, 0.25], [1.22, 0.36, -0.02, -0.44, 0.93, -0.28, -0.12, 0.11, -0.15, -0.12, -0.96, 0.46, 0.34],
      [1.36, 0.34, 0, -0.4, 0.897, 0.013, 0.442, 0.155, 0.261, 0.217, -0.804, 0.205, 0.195]],
    // vasemman olan yli oikealle alas
    [[0.5, 0.3, -0.16, -0.14, -0.45, -0.45, 0.75, 0.18, 0.8, 0.05, 0.5, 0.46, -0.02], [0.74, 0.4, -0.08, -0.08, 0.2, -0.28, 0.92, 0.16, 0.95, 0.2, -0.15, 0.14, 0.08],
      [0.92, 0.42, 0, -0.28, 0.92, 0.1, 0.26, 0.12, 0.2, 0.5, -0.84, -0.12, 0.24], [1.22, 0.31, 0.07, -0.46, 0.7, 0.6, -0.26, 0.12, -0.35, 0, -0.92, -0.36, 0.3]],
    YLHAALTA(1),
  ],
  sarvikuokka: [
    YLHAALTA(0),
    // vaakaan oikealta: piikki koukkaa sivusta
    [[0.5, 0.336, -0.078, -0.216, -0.525, 0.793, 0.306, 0.262, 0.785, 0.484, 0.044, -0.577, -0.009], [0.74, 0.438, -0.024, -0.36, 0.442, 0.858, 0.25, 0.27, 0.848, -0.443, 0.005, -0.199, 0.073],
      [0.92, 0.435, 0.07, -0.268, 0.962, 0.017, 0.124, 0.148, 0.047, -0.984, -0.02, 0.1, 0.149], [1.22, 0.35, -0.035, -0.205, 0.627, -0.758, 0.029, 0.161, -0.753, -0.61, 0.009, 0.538, 0.175],
      [1.36, 0.33, -0.007, -0.283, 0.51, -0.229, 0.415, 0.183, 0.25, -0.35, -0.9, 0.244, 0.112]],
  ],
  // lapio: oikea käsi pysyy poikkikapulassa ja vasen keskellä vartta kuten kannettaessa, terän syrjällä leveä huitaisu vasemmalta (ohje 581).
  // Paikka on oikean käden.
  kivilapio: [
    [[0.5, 0.26, 0.08, -0.3, 0.1, -0.95, 0.3, 0.425, 0.3, 0, 1, 0.5, 0], [0.74, 0.3, 0.12, -0.28, 0.6, -0.76, 0.22, 0.425, 0, 0.3, 1, 0.16, 0.08],
      [0.92, 0.3, 0.16, -0.28, 0.98, -0.1, 0.1, 0.425, 0, 0.45, 1, -0.2, 0.18], [1.22, 0.24, 0.16, -0.32, 0.86, 0.45, 0.02, 0.425, 0, 0.4, 1, -0.42, 0.2]],
  ],
  kivikuokka: [YLHAALTA(1)],
};
// lapio lähtee kanto-otteesta ja palaa siihen: [oikean käden paikka, varsi, käsien väli, etupinta, kierto, kumarrus]
const KANNOSTA = (() => { const h = KANTO.slice(3, 6), n = Math.hypot(...h), v = KANTO[10] - KANTO[9]; return [...[0, 1, 2].map((i) => KANTO[i] - h[i] / n * v / 2), ...h.map((a) => a / n), v, ...KANTO.slice(6, 9), 0, 0]; })();
// Kyynärpäiden suunta ja nyrkkien kierto varren ympäri jokaisessa avaimessa: [vasen 4, oikea 4] (axe.js guardArms, rata). Haettu laskemalla:
// kuvittain haettuna kyynärpää hyppäsi hakulla 15 cm. Järjestys on sama kuin iskuissa.
const YLH = [[0.54, -0.69, -0.48, -1.31, 0.03, 0.05, -1, 0.29],
    [-0.06, -0.8, -0.59, -1.7, -0.13, 0.39, -0.91, 0.89],
    [-0.53, -0.77, -0.36, -1.55, -0.78, 0.35, -0.52, 0.9],
    [-0.17, -0.57, -0.8, -1.01, -0.63, 0.23, -0.75, 0.58]];
const RADAT = {
  hiottukirves: [[[0.43, -0.84, -0.33, -1.08, 0.13, -0.14, -0.98, -0.05],
    [0.43, -0.78, -0.45, -1.72, -0.58, 0.1, -0.81, 0.62],
    [-0.05, -0.62, -0.78, -1.22, -0.74, 0.51, -0.42, 0.24],
    [0.2, -0.06, -0.98, -0.93, -0.81, 0.57, -0.15, 0.28],
    [0.24, -0.06, -0.97, -1.13, -0.699, 0.934, -1.62, 0.831]],
    [[-0.35, 0.04, -0.94, -1.71, 0.39, 0.79, -0.49, 1.37],
    [0.26, -0.32, -0.91, -1.73, 0.81, 0.05, -0.59, 1.19],
    [0.37, -0.38, -0.85, -1.13, 0.11, 0.07, -0.99, 1.06],
    [0.57, -0.33, -0.76, -0.64, -0.56, -0.25, -0.79, 0.46]], YLH],
  sarvikuokka: [YLH, [[0.1, -0.99, 0.09, -2.46, -0.93, 0.19, -0.32, 1.19],
    [-0.47, -0.84, 0.27, -0.96, -0.76, -0.3, -0.58, -0.22],
    [0.66, 0.04, -0.75, -1.11, 0.04, 0.05, -1, -0.95],
    [-0.2, -0.28, -0.94, -1.45, -0.11, 0.87, -0.47, -1.38],
    [-0.08, -0.26, -0.96, -1.56, 0.55, 0.07, -0.83, 0.34]]],
  kivikuokka: [YLH],
};
VALMIS.push(...[0.28, -0.06, -0.96, -1.33, -0.91, 0.34, 0.22, 0.65]);
for (const k in RADAT) RADAT[k].forEach((R, i) => R.forEach((q, j) => ISKUT[k][i][j].push(...q)));
export const isKaksin = (k) => !!ISKUT[k];
// Uusi isku alkaa siitä asennosta, johon edellinen jäi. sw = { id, n, t } tai null (iskujen välissä valmiina)
export function kaksinMotion(rp, k, sw) {
  const M = rp.kkM ||= { id: -1, x: VALMIS };
  const lapio = k === 'kivilapio', alku = lapio ? KANNOSTA : VALMIS;
  if (!(rp.kaksinP > 0.02) || M.k !== k) M.x = alku; M.k = k;
  if (sw) {
    if (M.id !== sw.id) { M.id = sw.id; M.from = M.x; }
    M.x = curve([[0, ...M.from], ...ISKUT[k][sw.n % ISKUT[k].length], [1.5, ...alku]], sw.t);
  }
  const [a, b, c, d, e, f, g, ...r] = M.x, q = g / 2 / Math.hypot(d, e, f), y = TYVI[k];
  if (lapio) return { G: null, K: [a + d * q, b + e * q, c + f * q, d, e, f, ...r.slice(0, 3), KANTO[9], KANTO[9] + g], tw: r[3], ln: r[4], w: 1 };   // kädet ohjaa kaivu.js
  return { G: { c: [a + d * q, b + e * q, c + f * q], dir: [d, e, f], e: r.slice(0, 3), gripR: y + g, gripL: y, thumb: 1, roll: 1.4, rata: [r.slice(5, 9), r.slice(9)] }, tw: r[3], ln: r[4], w: 1 };
}
