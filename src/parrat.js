// Parrat samoista kiehkuroista kuin tukat (hiukset.js). Kasvukohta annetaan kulmana nenästä (asteina) ja korkeutena.
import { sade, leuka, partaraja, Z0, mix, ss, hash, clamp } from './paa.js';
import { Kiehkurat, vapaa, vek, letti, catmull } from './hiukset.js';
const { add, nor } = vek, { sin, cos, min, max, PI } = Math, D = PI / 180;
const h1 = (i, k = 0) => hash(i, k, 11) - 0.5;

// ihon kohta ja pehmennetty normaali
function iho(A, y, irti = 0) {
  const th = A * D, r = sade(th, y), dy = 0.006, kal = clamp((sade(th, y + dy) - sade(th, y - dy)) / (2 * dy), -0.6, 1.2), n = nor([sin(th), -kal, cos(th)]);
  return { p: add([sin(th) * r, y, Z0 + cos(th) * r], n, irti / 1000), n };
}
const solmut = (T, m = 5) => { const S = []; for (let i = 0; i <= m; i++) { const [a, y, k] = catmull(T, i / m); S.push(iho(a, y, k)); } return S; };

// Viikset huulen yli: P = kärjen paikka [x, y, z eteen] suhteessa suupieleen
function viikset(K, karki, paksu = 1) {
  for (const s of [1, -1]) for (const [k, dy] of [[0, -0.0035], [1, 0.003]]) {
    const T = [iho(s * -1.2, 1.6550 + dy, 4).p, iho(s * 9, 1.6525 + dy, 8 * paksu).p, iho(s * 17, 1.6440 + dy * 1.2, 7.5 * paksu).p, add(iho(s * 22.5, 1.6335, 5).p, [s * karki[0] * 0.45, karki[1] * 0.45, karki[2]]), add(iho(s * 24, 1.6300, 4).p, [s * karki[0], karki[1] - k * 0.004, karki[2]])];
    K.suikale(vapaa(T, 6, (p) => nor([p[0] * 5, 0.35, 1])), 0.0165 * paksu, 0.0075 * paksu, { pohja: 0.7, alku: 0.62, alkuH: 0.7, karki: 0.12 });
  }
}
/** Poskilta ja leuasta kasvavat kiehkurat. pit(A) = kuinka paljon leukalinjan alle (m), irti = paksuus mm */
function lehto(K, { a0 = 2, a1 = 100, n = 11, pit, irti = 8, l = 0.032, h = 0.010, eteen = 0.25, kerros = 2, yla = 1 }) {
  for (let kr = 0; kr < kerros; kr++) for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const A = mix(a0, a1, (i + kr * 0.5) / n), yl = leuka(A * D), j = h1(i + kr * 30, s + 2), suu = A < 15 ? 1.6235 : A < 27 ? mix(1.634, 1.646, (A - 15) / 12) : 9, ya = min(partaraja(A) - 0.003, suu, yl + yla + 0.05 * ss(45, 75, A)) - (kr ? 0 : 0.012 * ss(20, 40, A)), L = pit(A) * (1 + j * 0.25) * (kr ? 1 : 1.12), et = ss(100, 60, A);
    const S = solmut([[s * A, ya, 0], [s * (A + 1), mix(ya, yl, 0.5), irti * 0.6 + kr * 1.5], [s * (A + 1), yl + 0.003, irti * mix(0.55, 1, et) + kr * 2]], 4), e = S[4].p, v = [sin(s * A * D), 0, cos(A * D)];
    const m = max(2, Math.round(L / 0.022));
    for (let k = 1; k <= m; k++) { const t = k / m, si = -0.34 * L * t * t; S.push({ p: [e[0] + v[0] * si + j * 0.006 * t, e[1] - L * t, e[2] + v[2] * si * 0.4 + eteen * L * 0.35 * sin(PI * 0.6 * t) * cos(A * D)], n: nor([v[0], -0.15 * t, v[2]]) }); }
    K.suikale(S, l, h, { pohja: 0.5, karki: 0.2, alku: 0.6, alkuH: 0.25 });
  }
}
// pulisonki korvan edessä
function pulisongit(K, y1 = 1.668, l = 0.026) { for (const s of [1, -1]) for (const [a, d] of [[67, 0], [75, 0.004]]) K.suikale(solmut([[s * a, 1.722 + d, 0], [s * a, 1.70, 3], [s * (a - 1), y1 + d, 4]], 4), l, 0.006, { karki: 0.4, alku: 0.8 }); }

const MALLIT = {
  viikset(K) { viikset(K, [0.012, -0.012, 0], 1.1); },
  pukinparta(K) {
    lehto(K, { a0: 1.5, a1: 17, n: 3, pit: (A) => 0.052 - A * 0.0011, irti: 6, l: 0.022, h: 0.009, eteen: 0.5 });
    viikset(K, [0.004, -0.018, 0]);
  },
  pulisongit(K) {
    pulisongit(K, 1.66, 0.03);
    lehto(K, { a0: 34, a1: 98, n: 7, pit: () => 0.012, irti: 9, l: 0.034, h: 0.011 });
    viikset(K, [0.024, -0.004, 0.0], 1.15);
  },
  // Riippuviikset
  riippu(K) { viikset(K, [0.005, -0.052, -0.006], 1.15); },
  // Leukaparta ilman viiksiä
  leuka(K) { pulisongit(K); lehto(K, { a0: 3, pit: (A) => mix(0.040, 0.012, ss(12, 95, A)), irti: 8, l: 0.034, h: 0.010, yla: 0.030 }); },
  // Kaksi lettiä
  letit(K) {
    pulisongit(K); lehto(K, { pit: (A) => mix(0.026, 0.014, ss(12, 95, A)), irti: 10, l: 0.036, h: 0.011 });
    for (const s of [1, -1]) letti(K, [[s * 0.022, 1.592, 0.122], [s * 0.026, 1.565, 0.127], [s * 0.030, 1.53, 0.131], [s * 0.033, 1.50, 0.133]], 0.014, 6, () => [0, 0.05, 1], { tupsu: 0.024 });
    viikset(K, [0.012, -0.020, 0], 1.1);
  },
  lyhyt(K) { pulisongit(K); lehto(K, { pit: (A) => 0.016 - 0.010 * ss(40, 95, A), irti: 6, h: 0.008 }); viikset(K, [0.006, -0.014, 0]); },
  taysi(K) { pulisongit(K); lehto(K, { pit: (A) => mix(0.052, 0.014, ss(12, 95, A)), irti: 10, l: 0.036, h: 0.011 }); viikset(K, [0.010, -0.018, 0], 1.1); },
  pitka(K) { pulisongit(K); lehto(K, { pit: (A) => mix(0.150, 0.020, ss(8, 88, A) ** 0.8), irti: 11, l: 0.038, h: 0.012, eteen: 0.55 }); viikset(K, [0.010, -0.030, 0.002], 1.15); },
  palmikko(K) {
    pulisongit(K); lehto(K, { pit: (A) => mix(0.034, 0.014, ss(12, 95, A)), irti: 10, l: 0.036, h: 0.011 });
    letti(K, [[0, 1.592, 0.128], [0, 1.565, 0.131], [0, 1.53, 0.134], [0, 1.495, 0.138], [0, 1.462, 0.142]], 0.018, 7, () => [0, 0.05, 1], { tupsu: 0.03 });
    viikset(K, [0.010, -0.024, 0], 1.1);
  },
};
export const teeParta = (nimi) => { if (!MALLIT[nimi]) return null; const K = new Kiehkurat(); K.lasku = 0.45; MALLIT[nimi](K); return K.valmis(); };
