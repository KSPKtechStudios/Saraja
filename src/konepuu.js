// Koneiden puu (ohje 449): yhdeksän puulajia yhdessä kartassa, joten kone voi käyttää niitä kaikkia yhdellä verkolla ja yhdellä piirrolla.
// Kukin arkki on puutavara.js:n puukuvio omassa sävyssään ja omalla pinnallaan: tuohi, sammal, jäkälä, terva tai kulunut punamulta.
import { kartta, maalaa, palkki as palkki0, riuku as riuku0 } from './puutavara.js';
import { hash } from './axe.js';

const TW = 128, TH = 256;
const TUOHI = [[196, 190, 178], [222, 217, 206], [238, 234, 225]], VIIRU = [[46, 40, 36], [92, 80, 70]], SAMMAL = [[52, 64, 30], [74, 88, 40], [98, 112, 52]], JAKALA = [[112, 118, 88], [130, 134, 102]];
const v = (c) => c[0] * 0.35 + c[1] * 0.5 + c[2] * 0.15;
const savy = (h, r, g, b) => (x, y, c) => { const q = v(c); return [(c[0] + (q - c[0]) * h) * r, (c[1] + (q - c[1]) * h) * g, (c[2] + (q - c[2]) * h) * b]; };
const paaty = (x, y) => y >= 148 && y < 164 && x < 48, kuori = (y) => y >= 116 && y < 148;
const vaalea = savy(0.15, 1.3, 1.24, 1.1), manty = savy(0, 1, 1, 1), honka = savy(0.12, 1.1, 0.93, 0.74), harmaa = savy(0.6, 0.98, 0.98, 0.94), terva = savy(0.35, 0.44, 0.38, 0.36), leppa = savy(0.25, 0.9, 0.68, 0.56), paju = savy(0.1, 1.22, 1.24, 0.86);
export const ARKIT = {
  honka, leppa, vaalea, paju,
  // harmaaksi ahavoitunut, jäkälää laikkuina
  harmaa: (x, y, c) => !paaty(x, y) && y < 148 && hash(x >> 2, 301 + (y >> 1)) > 0.93 ? JAKALA[(x + y) & 1] : harmaa(x, y, c),
  // tervattu: lähes musta, terva kiiltää muutamassa syyssä
  terva: (x, y, c) => paaty(x, y) ? savy(0.1, 0.8, 0.68, 0.58)(x, y, c) : (y % 5 === 2 && (x + Math.floor(hash(y, 303) * 128)) % 64 < 22) ? [92, 66, 46] : terva(x, y, c),
  // koivu: valkoinen tuohi riukukaistoilla, tummat viirut puun ympäri; muu osa vaaleaa puuta
  koivu: (x, y, c) => {
    if (y < 84 || y >= 148) return vaalea(x, y, c);
    const s = (x * 5 + 3) % 128, t = hash(x >> 1, 305 + ((y - 84) >> 3)), alku = Math.floor(hash(x >> 1, 306) * 8), pit = 2 + Math.floor(t * 5), r = ((y - 84) + 8 - alku) & 7;
    if (t > 0.72 && r < pit) return VIIRU[s % 3 ? 0 : 1];
    if (hash(x >> 3, 307 + ((y - 84) >> 2)) > 0.94) return VIIRU[1];
    const w = (y - 84) % 16; return TUOHI[w < 5 ? 2 : w > 11 ? 0 : 1];
  },
  // kuorellinen kuusi, yläpinta sammalessa
  sammal: (x, y, c) => { if (!kuori(y)) return manty(x, y, c); const w = (y - 116) % 16, k = hash(x >> 3, 309) * 4 + 3 + (hash(x, 310) > 0.5 ? 1 : 0); return Math.min(w, 16 - w) < k * 0.75 ? SAMMAL[w < 1 ? 2 : (x + w * 3) % 5 < 2 ? 0 : 1] : savy(0.1, 1.25, 1.12, 1)(x, y, c); },
  // punamulta: maali kulunut syiden mukaan
  puna: (x, y, c) => paaty(x, y) ? manty(x, y, c) : hash((x + (y % 3) * 11) >> 3, 311 + y) > 0.9 ? savy(0.2, 1.15, 0.95, 0.8)(x, y, c) : ((q) => [34 + q * 0.66, 17 + q * 0.27, 13 + q * 0.2])(v(c)),
};
const NIMET = Object.keys(ARKIT), N = NIMET.length;
let _m = null;
export const konepuu = () => (_m ||= kartta(TW, TH * N, (put) => { NIMET.forEach((n, i) => maalaa((x, y, c) => put(x, y + i * TH, ARKIT[n](x, y, c).map((a) => Math.max(0, Math.min(255, Math.round(a))))))); }));

let _osat = [];
export const aloita = () => (_osat = []);   // osien laatikot valikon mittapiirrokseen
// siirtää juuri lisätyt kolmiot oikealle arkille; vitsaksen pituus pysyy kierretyn oksan kohdalla (48-128 px)
const arkille = (T, n0, laji, vitsas) => {
  const s = NIMET.indexOf(laji);
  for (let i = n0; i < T.length; i++) {
    let du = 0; if (vitsas) { const u = T[i].map((q) => q.uv[0] * TW), a = Math.min(...u), b = Math.max(...u); if (b > 47.5) du = 48 + ((a - 48) % Math.max(1, 80 - (b - a)) + 80) % Math.max(1, 80 - (b - a)) - a; }
    T[i] = T[i].map((q) => ({ p: q.p, uv: [q.uv[0] + du / TW, 1 - (s + 1 - q.uv[1]) / N] }));
  }
};
export const palkki = (T, laji, a, b, L, kaista, u0 = 0, muoto = null) => { const n = T.length; _osat.push([...a, ...b]); palkki0(T, a, b, L, kaista, u0, muoto); arkille(T, n, laji, false); };
export const riuku = (T, laji, P, s, kaista, u0 = 0, paat = true, piirros = true) => {
  const n = T.length;
  if (piirros) { const q = [0, 1, 2].map((i) => P.map(([p]) => p[i])), d = q.map((w) => Math.max(...w) - Math.min(...w)), pit = d.indexOf(Math.max(...d)), r = Math.max(...P.map((p) => p[1])), k = (i) => i === pit ? 0 : r; _osat.push([...q.map((w, i) => Math.min(...w) - k(i)), ...q.map((w, i) => Math.max(...w) + k(i))]); }
  riuku0(T, P, s, kaista, kaista === 'vitsas' ? 48 + u0 % 60 : u0, paat); arkille(T, n, laji, kaista === 'vitsas');
};
// köysisidos puun ympärillä pisteestä a pisteeseen b: kierrokset näkyvät harjanteina
export const sidos = (T, a, b, r, n = 3, laji = 'paju') => { const P = []; for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2); P.push([a.map((w, j) => w + (b[j] - w) * t), r + (i % 2 ? 0.014 : 0)]); } riuku(T, laji, P, 7, 'vitsas', 0, true, false); };
