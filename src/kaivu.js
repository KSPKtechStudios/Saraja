// Lapion ja kuokan työliikkeet (ohje 581). Muista iskuista poiketen terän paikka annetaan maan pinnasta, ei hartioista: lapa painuu
// oikeasti maahan ja kädet seuraavat vartta. Aika on player.js:n swingT (0-1,5), ja maa muuttuu kohdassa 0,92.
// Lapio on kahdessa kädessä myös levossa ja kävellessä (KANTO). Kuokkaan vasen käsi tarttuu työn ajaksi.
import * as THREE from 'three';
import { curve } from './kilpi.js';
import { bodyFrame } from './fight.js';
import { faceFrame } from './axe.js';

// [t, kärki eteen, oikealle, ylös maasta, varsi terään päin 3, terän etupinta 3, oikea ote, vasen ote (mallin y), vartalon kierto, kumarrus, polvien jousto, paino eteen]
const LAPIO0 = [1.36, -0.08, 0.46, 0.84, -0.1, -0.53, 0.53, 0, 0.84, -0.505, -0.29, -0.1, 0.4, 0.078, 0];
const KUOKKA0 = [0.88, -0.02, 0.4, 0.68, -0.16, -0.45, -0.45, 0, -0.68, -0.29, -0.47, 0, 0.31, 0.103, 0];
const LIIKE = {
  // lapiolla tehdään nopeita huitaisuja, jotta maata voi muokata reippaasti (ohje 584): lapa iskeytyy maahan ja multa lentää vasemmalle
  laske: { kesto: 0.6, K: [
    [0, ...LAPIO0],
    [0.38, 1.4, 0.04, 0.62, 0.9, -0.02, -0.4, 0.4, 0, 0.9, -0.505, -0.29, -0.18, 0.35, 0.072, -0.1],
    [0.78, 1.14, -0.04, -0.08, 0.6, -0.1, -0.79, 0.79, 0, 0.6, -0.505, -0.34, -0.16, 0.7, 0.169, 0.4],
    [0.92, 1.2, -0.06, -0.05, 0.63, -0.12, -0.76, 0.76, 0, 0.63, -0.505, -0.34, -0.12, 0.68, 0.166, 0.3],
    [1.14, 1.42, -0.22, 0.66, 0.9, -0.24, -0.34, 0.34, -0.06, 0.92, -0.505, -0.29, -0.02, 0.42, 0.08, 0.05],
    [1.5, ...LAPIO0]] },
  // multa heitetään oikealta eteen ja läimäistään lavalla
  nosta: { kesto: 0.6, K: [
    [0, ...LAPIO0],
    [0.38, 1.4, 0.1, 0.66, 0.92, 0.02, -0.36, 0.36, 0, 0.92, -0.505, -0.26, -0.2, 0.4, 0.078, 0],
    [0.78, 1.16, -0.04, 0.12, 0.66, -0.1, -0.74, 0.74, 0, 0.66, -0.505, -0.34, -0.1, 0.45, 0.127, 0.3],
    [0.92, 1.2, -0.06, 0, 0.62, -0.12, -0.78, 0.78, 0, 0.62, -0.505, -0.34, -0.1, 0.64, 0.159, 0.4],
    [1.02, 1.2, -0.06, 0.03, 0.62, -0.12, -0.78, 0.78, 0, 0.62, -0.505, -0.34, -0.1, 0.62, 0.155, 0.3],
    [1.5, ...LAPIO0]] },
  // lapa loivassa kulmassa pintaa pitkin: työnnetään eteen ja vedetään takaisin
  polku: { kesto: 0.55, K: [
    [0, ...LAPIO0],
    [0.4, 1.3, -0.02, 0.34, 0.78, -0.08, -0.61, 0.61, 0, 0.78, -0.505, -0.34, -0.16, 0.4, 0.078, -0.1],
    [0.92, 1.18, -0.06, -0.02, 0.64, -0.12, -0.76, 0.76, 0, 0.64, -0.505, -0.34, -0.06, 0.66, 0.162, 0.5],
    [1.1, 1.14, -0.06, 0.1, 0.62, -0.12, -0.78, 0.78, 0, 0.62, -0.505, -0.34, -0.08, 0.45, 0.127, 0.3],
    [1.5, ...LAPIO0]] },
  // terä nousee oikean olan yli, iskeytyy multaan ja vetää sen itseä kohti
  pelto: { kesto: 0.7, K: [
    [0, ...KUOKKA0],
    [0.44, 0.92, 0.12, 1.62, 0.45, 0.05, 0.89, 0.89, 0, -0.45, -0.2, -0.47, -0.16, 0.12, 0.07, -0.2],
    [0.64, 1.1, 0.06, 1, 0.84, -0.02, 0.3, 0.3, 0, -0.84, -0.25, -0.47, -0.06, 0.15, 0.076, 0.2],
    [0.82, 0.98, 0, 0.02, 0.64, -0.12, -0.64, -0.64, 0, -0.64, -0.29, -0.47, 0.06, 1.03, 0.225, 0.5],
    [0.92, 0.93, 0, -0.06, 0.6, -0.12, -0.68, -0.68, 0, -0.6, -0.29, -0.47, 0.08, 1.08, 0.234, 0.4],
    [1.14, 0.76, -0.01, 0.02, 0.54, -0.14, -0.68, -0.68, 0, -0.54, -0.29, -0.47, 0.03, 0.9, 0.203, -0.1],
    [1.5, ...KUOKKA0]] },
  // terällä haravoidaan pintaa kevyesti kahteen kertaan
  ruoho: { kesto: 0.55, K: [
    [0, ...KUOKKA0],
    [0.4, 1.04, 0.04, 0.2, 0.72, -0.1, -0.48, -0.52, 0, -0.72, -0.29, -0.47, -0.03, 0.81, 0.188, 0.3],
    [0.7, 1.02, 0.02, 0, 0.7, -0.12, -0.56, -0.56, 0, -0.7, -0.29, -0.47, 0.02, 1.1, 0.237, 0.3],
    [0.92, 0.86, 0, -0.01, 0.62, -0.14, -0.63, -0.63, 0, -0.62, -0.29, -0.47, 0.03, 1, 0.22, 0],
    [1.12, 0.76, -0.03, 0.05, 0.56, -0.16, -0.66, -0.66, 0, -0.56, -0.29, -0.47, 0.02, 0.86, 0.196, -0.1],
    [1.5, ...KUOKKA0]] },
};
// torjunnassa lapa on kasvojen edessä kilpenä
const TORJU = [0.4, 0.02, -0.3, 0.1, -0.6, 0.79, 0.7, 0.5, 0.4, -0.505, 0];
const KARKI = { kivilapio: [0, 0.678], kivikuokka: [0.21, 0.31] };   // terän kärki mallissa (x, y)
// kannettaessa oikea käsi on lantiolla ja varsi nousee vinosti vartalon poikki, lapa vasemmalla edessä: [keskikohta 3 hartioiden keskeltä, varsi 3, etupinta 3, otteet]
export const KANTO = [0.15, 0.16, -0.33, 0.5, -0.7, 0.6, 0.6, 0.6, 0.4, -0.505, -0.08];

// Käsien otteet: kyynärpäiden suunnat [eteen, oikealle, ylös] työssä ja kannettaessa, käden vinous varressa (rad) [vasen, oikea], vasemman peukalo terään päin.
// Arvot on haettu mittaamalla kaikki liikkeet: ranteet taipuvat ja kiertyvät näillä vähiten eikä mikään nivel hyppää.
const OTE = {
  kivilapio: { napa: [[-0.6, 0.3, 0.6], [0, 1, 0]], kanto: [[-0.5, -0.6, -0.7], [-0.5, 0.4, -1]], vino: [0.6, 0], peukalo: 1 },
  kivikuokka: { napa: [[0.3, -1, 0.3], [-0.8, 0.25, -0.7]], vino: [0.4, 0.75], peukalo: 0 },
};
export const tyokesto = (tapa) => LIIKE[tapa]?.kesto || 1.4;
export const lapaTaysi = (tapa, t) => tapa === 'laske' ? t > 0.86 && t < 1.18 : tapa === 'nosta' && t < 0.82 && t > 0.1;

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
