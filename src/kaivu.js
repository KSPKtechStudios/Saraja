// Lapion ja kuokan työliikkeet (ohje 581). Muista iskuista poiketen terän paikka annetaan maan pinnasta, ei hartioista: lapa painuu
// oikeasti maahan ja kädet seuraavat vartta. Aika on player.js:n swingT (0-1,5), ja maa muuttuu kohdassa 0,92.
// Lapio on kahdessa kädessä myös levossa ja kävellessä (KANTO). Kuokkaan vasen käsi tarttuu työn ajaksi.
import * as THREE from 'three';
import { curve } from './kilpi.js';
import { bodyFrame } from './fight.js';
import { faceFrame } from './axe.js';
const cl = (x) => Math.min(1, Math.max(0, x)), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// [t, kärki eteen, oikealle, ylös maasta, varsi terään päin 3, terän etupinta 3, oikea ote, vasen ote (mallin y), vartalon kierto, kumarrus, polvien jousto, paino eteen]
const LAPIO0 = [0.92, -0.06, 0.16, 0.56, -0.16, -0.8, 0.8, 0, 0.56, -0.51, -0.29, 0, 0.43, 0.08, 0];
const KUOKKA0 = [0.86, -0.02, 0.3, 0.6, -0.2, -0.6, -0.6, 0, -0.6, -0.22, -0.46, 0, 0.62, 0.16, 0];
const LIIKE = {
  // lapa painetaan jalalla maahan, irrotetaan vääntämällä ja multa heitetään vasemmalle sivuun
  laske: { kesto: 1.5, K: [
    [0, ...LAPIO0],
    [0.24, 0.88, -0.01, 0.2, 0.48, -0.12, -0.87, 0.87, 0, 0.48, -0.51, -0.29, -0.08, 0.17, 0.08, -0.1],
    [0.44, 0.84, 0.02, 0, 0.4, -0.1, -0.91, 0.91, 0, 0.4, -0.51, -0.29, -0.12, 0.52, 0.14, 0.3],
    [0.72, 0.84, 0.02, -0.14, 0.43, -0.1, -0.89, 0.89, 0, 0.43, -0.51, -0.29, -0.12, 1.08, 0.16, 0.6],
    [0.92, 0.94, 0, -0.03, 0.62, -0.14, -0.77, 0.77, 0, 0.62, -0.51, -0.29, -0.12, 1.22, 0.18, 0.1],
    [1.08, 1.1, -0.04, 0.42, 0.86, -0.22, -0.36, 0.36, 0, 0.86, -0.51, -0.17, -0.04, 0.98, 0.22, 0],
    [1.22, 1, -0.44, 0.58, 0.74, -0.6, -0.26, 0.12, -0.45, 0.85, -0.51, -0.17, 0.36, 0.66, 0.16, 0],
    [1.5, ...LAPIO0]] },
  // multaa kauhaistaan oikealta, se kaadetaan eteen ja taputetaan lavalla tiiviiksi
  nosta: { kesto: 1.5, K: [
    [0, ...LAPIO0],
    [0.24, 0.86, 0.22, 0.02, 0.54, 0.02, -0.83, 0.83, 0, 0.54, -0.51, -0.2, -0.24, 1.48, 0.3, 0],
    [0.44, 0.98, 0.24, -0.05, 0.64, 0.02, -0.76, 0.76, 0, 0.64, -0.51, -0.2, -0.24, 1.58, 0.32, 0.3],
    [0.68, 1.12, 0.12, 0.42, 0.88, -0.06, -0.36, 0.36, 0, 0.88, -0.51, -0.17, -0.12, 1.03, 0.23, 0],
    [0.92, 1.18, -0.02, 0.4, 0.86, -0.14, -0.42, 0.34, -0.4, 0.66, -0.51, -0.17, 0.04, 0.78, 0.18, 0.3],
    [1.06, 1.1, -0.02, 0.32, 0.8, -0.16, -0.54, 0.54, -0.1, 0.8, -0.51, -0.29, 0.02, 0.62, 0.16, 0.1],
    [1.2, 1.08, -0.02, 0.03, 0.68, -0.14, -0.72, 0.72, 0, 0.68, -0.51, -0.29, 0.02, 1.06, 0.16, 0.4],
    [1.28, 1.08, -0.02, 0.03, 0.68, -0.14, -0.72, 0.72, 0, 0.68, -0.51, -0.29, 0.02, 1.06, 0.16, 0.35],
    [1.5, ...LAPIO0]] },
  // lapa loivassa kulmassa pintaa pitkin: työnnetään eteen ja vedetään takaisin
  polku: { kesto: 1.2, K: [
    [0, ...LAPIO0],
    [0.34, 0.86, 0.06, 0.02, 0.54, -0.1, -0.83, 0.83, 0, 0.54, -0.51, -0.29, -0.14, 0.92, 0.14, -0.1],
    [0.92, 1.16, -0.02, -0.02, 0.66, -0.12, -0.74, 0.74, 0, 0.66, -0.51, -0.29, 0.06, 1.1, 0.16, 0.7],
    [1.1, 1.12, -0.02, 0.12, 0.66, -0.14, -0.74, 0.74, 0, 0.66, -0.51, -0.29, 0.04, 0.8, 0.13, 0.4],
    [1.5, ...LAPIO0]] },
  // terä nousee oikean olan yli, iskeytyy multaan ja vetää sen itseä kohti
  pelto: { kesto: 1.4, K: [
    [0, ...KUOKKA0],
    [0.24, 0.98, 0.06, 0.95, 0.86, 0, 0.1, 0.1, 0, -0.95, -0.12, -0.44, -0.12, 0.1, 0.07, -0.2],
    [0.54, 0.45, 0.2, 1.75, 0.1, 0.12, 0.98, 0.98, 0, -0.1, 0, -0.4, -0.34, -0.05, 0.03, -0.4],
    [0.68, 0.86, 0.12, 1.5, 0.62, 0.04, 0.75, 0.75, 0, -0.62, -0.06, -0.42, -0.18, 0.1, 0.04, 0],
    [0.82, 0.98, 0, 0.03, 0.66, -0.12, -0.6, -0.6, 0, -0.66, -0.22, -0.46, 0.06, 1.14, 0.24, 0.7],
    [0.92, 0.95, 0, -0.06, 0.64, -0.12, -0.63, -0.63, 0, -0.64, -0.22, -0.46, 0.08, 1.26, 0.26, 0.6],
    [1.18, 0.72, 0.01, -0.03, 0.5, -0.14, -0.74, -0.7, 0, -0.5, -0.22, -0.46, 0, 1.11, 0.24, 0],
    [1.5, ...KUOKKA0]] },
  // terällä haravoidaan pintaa kevyesti kahteen kertaan
  ruoho: { kesto: 1.4, K: [
    [0, ...KUOKKA0],
    [0.26, 1, 0.08, 0.05, 0.68, -0.06, -0.6, -0.6, 0, -0.68, -0.22, -0.46, 0, 1.1, 0.24, 0.4],
    [0.58, 0.74, 0.08, 0, 0.52, -0.1, -0.76, -0.74, 0, -0.54, -0.22, -0.46, -0.08, 1.06, 0.23, -0.1],
    [0.74, 0.88, -0.02, 0.1, 0.6, -0.14, -0.68, -0.68, 0, -0.6, -0.22, -0.46, 0, 0.99, 0.22, 0.2],
    [0.92, 1, -0.08, 0.01, 0.68, -0.18, -0.6, -0.6, 0, -0.68, -0.22, -0.46, 0.08, 1.22, 0.26, 0.4],
    [1.24, 0.74, -0.05, 0, 0.52, -0.16, -0.76, -0.74, 0, -0.54, -0.22, -0.46, 0, 1.1, 0.24, -0.1],
    [1.5, ...KUOKKA0]] },
};
// torjunnassa lapa on kasvojen edessä kilpenä
const TORJU = [0.4, 0.02, -0.3, 0.1, -0.6, 0.79, 0.65, 0.3, 0.65, -0.505, 0];
const KARKI = { kivilapio: [0, 0.678], kivikuokka: [0.21, 0.31] };   // terän kärki mallissa (x, y)
// kannettaessa varsi on vinosti vyötärön edessä, lapa vasemmalla edessä: [keskikohta 3 hartioiden keskeltä, varsi 3, etupinta 3, otteet]
export const KANTO = [0.31, 0.03, -0.42, 0.5, -0.8, 0.12, 0.2, 0, 1, -0.505, -0.08];

// Käsien otteet: kyynärpäiden suunnat [eteen, oikealle, ylös] työssä ja kannettaessa, käden vinous varressa (rad) [vasen, oikea], vasemman peukalo terään päin.
// Arvot on haettu mittaamalla kaikki liikkeet: ranteet taipuvat ja kiertyvät näillä vähiten eikä mikään nivel hyppää.
const OTE = {
  kivilapio: { napa: [[-0.6, 0.3, 0.6], [0, 1, 0]], kanto: [[-1, 0.2, 0.3], [0, 1, 0]], vino: [0.6, 0], peukalo: 1 },
  kivikuokka: { napa: [[0.3, -1, 0.3], [-0.8, 0.25, -0.7]], vino: [0.4, 0.75], peukalo: 0 },
};
export const tyokesto = (tapa) => LIIKE[tapa]?.kesto || 1.4;
// Jalka lavan olalla: [paino, kuinka syvällä lapa on]
export const poljenta = (tapa, t) => tapa === 'laske' ? ss(0.26, 0.46, t) * (1 - ss(0.76, 0.96, t)) : 0;
export const lapaTaysi = (tapa, t) => tapa === 'laske' ? t > 0.86 && t < 1.2 : tapa === 'nosta' && t > 0.42 && t < 0.88;

// S = { tapa, t, paino (0 kanto - 1 työ) }. Asento talletetaan, jotta paluu lähtee siitä, mihin liike jäi.
export function kaivuAsento(rp, esine, S) {
  const M = rp.kaivu ||= {};
  if (S.t >= 0 && LIIKE[S.tapa]) M.x = curve(LIIKE[S.tapa].K, S.t); else if (S.paino < 0.01 || M.esine !== esine) M.x = esine === 'kivilapio' ? LAPIO0 : KUOKKA0;
  M.esine = esine; return M.x;
}
export function kaivuJalat(rp, esine, S) { const x = kaivuAsento(rp, esine, S); return [S.paino, x[14] * 1.0, x[13]]; }

const v3 = () => new THREE.Vector3();
// Otteiden keskikohta, varsi ja terän suunta maailmassa guardArmsille. jalka = pelaajan paikka, maa = pinnan korkeus terän kohdalla
// T = lapion muu asento { K = taisteluiskun asento (kaksin.js), iskuP = sen paino, torju, osuma }: kaikki yhdistetään yhdeksi otteeksi, jotta kädet eivät saa kahta ohjetta
export function kaivuOte(rp, esine, x, w, jalka, facing, maa, keinu, T = {}) {
  const O = OTE[esine], D = faceFrame(facing, 0), TK = KARKI[esine], suunta = (F, a) => v3().addScaledVector(F.FB, a[0]).addScaledVector(F.side, a[1]).addScaledVector(F.U, a[2]);
  let H = suunta(D, x.slice(3, 6)).normalize(), E = suunta(D, x.slice(6, 9)), gR = x[9], gL = x[10]; E.addScaledVector(H, -E.dot(H)).normalize();
  const C = suunta(D, x).add(jalka); C.y = maa + x[2]; C.addScaledVector(E, -TK[0]).addScaledVector(H, (gR + gL) / 2 - TK[1]);
  if (esine === 'kivilapio' && w < 1) {
    const F = bodyFrame(rp, facing), t = T.torju || 0, h = T.osuma || 0, y = (1 - (T.iskuP || 0)) * (1 - t), K = (T.K || KANTO).map((v, i) => v + (TORJU[i] - (i === 0 ? 0.09 * h : i === 2 ? 0.05 * h : 0) - v) * t), q = 1 - w, C2 = suunta(F, K).add(F.M), H2 = suunta(F, K.slice(3, 6)).normalize(), E2 = suunta(F, K.slice(6, 9)), c = (v, m) => Math.max(-m, Math.min(m, v || 0)), Y = rp.carry || {};
    C2.addScaledVector(F.FB, -0.07 * y * c(Y.f, 0.5)); C2.y += 0.05 * y * c(Y.u, 0.5) + keinu; H2.addScaledVector(F.U, 0.05 * y * c(Y.vf, 3)).normalize();   // kädet elävät askelten mukana
    C.lerp(C2, q); H.lerp(H2, q).normalize(); E.lerp(E2, q).addScaledVector(H, -E.dot(H)).normalize(); gR += (K[9] - gR) * q; gL += (K[10] - gL) * q;
  }
  return { maailma: [C, H, E], gripR: gR, gripL: gL, thumb: O.peukalo, roll: 3, vino: O.vino, napa: O.kanto ? O.napa.map((a, i) => a.map((v, j) => v * w + O.kanto[i][j] * (1 - w))) : O.napa, kahva: esine === 'kivilapio' };   // lapiossa oikea nyrkki on poikkikahvan päällä
}
