// Tukat: jokainen malli kootaan kiehkuroista. Kiehkura on kapeneva, harjallinen suikale, joka seuraa kallon pintaa (paa.js) ja jatkuu
// tarvittaessa vapaana (poninhäntä, pitkä tukka). Hiusten alla on maalattu hiuspohja, joten raoista ei näy ihoa.
import { suunta, sade, hiusraja, Z0, geometria, luut, clamp, mix, ss, hash } from './paa.js';

export const HW = 64, HH = 64, HPX = 0.0025;
const { sin, cos, PI, min, max, abs, hypot } = Math, D = PI / 180;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const ris = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nor = (a) => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const vek = { sub, add, ris, nor, lerp3 };

// pinnan normaali suunnassa (az, el)
export function pintaN(az, el) { const p = suunta(az, el), a = suunta(az + 3 / max(0.15, cos(el * D)), el), b = suunta(az, el + 3); let n = nor(ris(sub(a, p), sub(b, p))); if (n[0] * p[0] + n[1] * (p[1] - 1.752) + n[2] * (p[2] - Z0) < 0) n = [-n[0], -n[1], -n[2]]; return [p, n]; }

export class Kiehkurat {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.J = []; this.W = []; this.F = []; this.n = 0; }
  // Paino: kallolla pää, alempana kaula ja hartiat, jotta pitkä tukka ja parta eivät uppoa rintaan pään kääntyessä
  paino(p) { const a = ss(1.60, 1.50, p[1]) * this.lasku, b = a * ss(1.53, 1.44, p[1]) * 0.6; return [[luut.head, luut.neck, luut.spine, 0], [1 - a, a - b, b, 0]]; }
  lasku = 0.75;
  v(p, u, w, c) { const [j, k] = this.paino(p); this.P.push(...p); this.U.push(u / HW, w / HH); this.C.push(c, c, c); this.J.push(...j); this.W.push(...k); return this.P.length / 3 - 1; }
  /** @param S solmut [{p, n}] tyvestä kärkeen, l leveys (m), h harjan korkeus. Reunat painuvat pinnan alle, jolloin vierekkäiset kiehkurat limittyvät. */
  suikale(S, l, h, o = {}) {
    const m = S.length, s0 = this.n++, u0 = Math.floor(hash(s0, 3.3) * HW), v0 = Math.floor(hash(s0, 7.1) * HH), R = [], savy = (o.savy ?? 1) * (0.93 + 0.14 * hash(s0, 9.2));
    const lev = typeof l === 'function' ? l : (t) => l * mix(o.alku ?? 0.72, 1, min(1, t * 4)) * (t > 0.6 ? mix(1, o.karki ?? 0.16, ((t - 0.6) / 0.4) ** 1.5) : 1);
    const kor = typeof h === 'function' ? h : (t) => h * mix(o.alkuH ?? 0.35, 1, min(1, t * 3.5)) * (t > 0.55 ? mix(1, o.karkiH ?? 0.3, (t - 0.55) / 0.45) : 1);
    const hr = o.harja ?? 0.3 * (hash(s0, 1) - 0.5), up = o.uppo ?? 0.0035;
    let v = v0;
    for (let i = 0; i < m; i++) {
      const a = S[max(0, i - 1)].p, b = S[min(m - 1, i + 1)].p, t = nor(sub(b, a)); let n = S[i].n; const d = n[0] * t[0] + n[1] * t[1] + n[2] * t[2]; n = nor([n[0] - t[0] * d, n[1] - t[1] * d, n[2] - t[2] * d]);
      const s = ris(t, n), q = i / (m - 1), w = lev(q) / 2, k = kor(q), p = S[i].p, px = w * 2 / HPX;
      if (i) v += hypot(...sub(p, S[i - 1].p)) / HPX;
      const c = savy * mix(0.82, 1.06, q), y0 = o.pohja ? 0 : -up, A = (x, y, u, f) => this.v(add(add(p, s, x), n, y), u0 + u * px, v, c * f);
      R.push([A(-w, y0, -0.5, 0.62), A(-w * 0.42 + hr * w, k * 0.86, -0.21, 0.96), A(w * 0.42 + hr * w, k, 0.21, 1.04), A(w, y0, 0.5, 0.62), o.pohja ? A(0, -k * (o.pohja === 1 ? 0.6 : o.pohja), 0, 0.6) : -1]);
    }
    const q4 = (a, b, c, d) => this.F.push(a, b, c, a, c, d);
    for (let i = 0; i + 1 < m; i++) { const a = R[i], b = R[i + 1]; for (let c = 0; c < 3; c++) q4(a[c], a[c + 1], b[c + 1], b[c]); if (o.pohja) { q4(a[3], a[4], b[4], b[3]); q4(a[4], a[0], b[0], b[4]); } }
    const a = R[0], b = R[m - 1]; this.F.push(a[0], a[2], a[1], a[0], a[3], a[2], b[0], b[1], b[2], b[0], b[2], b[3]);
    if (o.pohja) this.F.push(a[0], a[4], a[3], b[0], b[3], b[4]);
  }
  // Kiehkura pintaa pitkin: reitti [[az, el, irti mm], ..]; väli pehmennetään
  pinnalla(T, l, h, o = {}) {
    const m = o.osia || 6, S = [];
    for (let i = 0; i <= m; i++) { const [az, el, ir] = catmull(T, i / m), [p, n] = pintaN(az, el); S.push({ p: add(p, n, (ir || 0) / 1000), n }); }
    if (o.jatko) for (const q of o.jatko(S[m])) S.push(q);
    this.suikale(S, l, h, o);
  }
  valmis(taso = true) { return this.P.length ? geometria(this, { taso, sauma: !taso }) : null; }
}
export function catmull(T, t) {
  const n = T.length - 1, x = clamp(t, 0, 1) * n, i = min(n - 1, Math.floor(x)), f = x - i, a = T[max(0, i - 1)], b = T[i], c = T[i + 1], d = T[min(n, i + 2)];
  return b.map((_, k) => { const p = a[k] ?? 0, q = b[k] ?? 0, r = c[k] ?? 0, s = d[k] ?? 0; return n === 1 ? mix(q, r, f) : 0.5 * (2 * q + (r - p) * f + (2 * p - 5 * q + 4 * r - s) * f * f + (3 * q - p - 3 * r + s) * f * f * f); });
}
// Vapaa käyrä avaruudessa: pisteet ja ulospäin osoittava normaali
export const vapaa = (T, m, ulos) => { const S = []; for (let i = 0; i <= m; i++) { const p = catmull(T, i / m); S.push({ p, n: ulos(p, i / m) }); } return S; };

const h1 = (i, k = 0) => hash(i, k, 5) - 0.5;
// hiusrajan korkeuskulma kallon keskeltä katsottuna
const kulma180 = (az) => { const a = ((az % 360) + 360) % 360; return a > 180 ? 360 - a : a; };
export const ylaraja = (az) => { const A = kulma180(az), y = hiusraja(A), r = sade(A * D, y); return Math.atan2(y - 1.752, r) / D; };
// kohta tukassa: 0 = hiusraja, 1 = päälaki
const kohta = (az, f) => { const r = ylaraja(az); return mix(r, 88, f); };

// ---------- Mallit ----------
const MALLIT = {
  // Lyhyt: kolme limittäistä kerrosta alhaalta ylös ja otsalle kaatuvat kiehkurat
  lyhyt(K) {
    kerros(K, 40, 172, 9, 0.50, 0.02, 0.040, 0.008, { osia: 4 });
    kerros(K, 36, 176, 9, 0.80, 0.30, 0.044, 0.010, { osia: 4, vaihe: 0.5 });
    kerros(K, 60, 180, 7, 0.98, 0.56, 0.046, 0.011, { osia: 4 });
    for (let i = 0; i < 8; i++) { const u = (i - 3.5) / 3.5; K.pinnalla([[u * 100, 76], [u * 66, 66], [u * 46 + 2, 48], [u * 38 + 5 + h1(i) * 4, 31 + abs(u) * 3 + h1(i, 3) * 5, 3]], 0.040, 0.013, { osia: 5, karki: 0.3 }); }
  },
  // Sivujakaus: päältä kiehkurat jakauksesta sivulle, reunat lyhyet
  jakaus(K) {
    kerros(K, 42, 172, 9, 0.52, 0.02, 0.040, 0.008, { osia: 4 });
    kerros(K, 60, 180, 7, 0.86, 0.34, 0.046, 0.010, { osia: 4, vaihe: 0.3 });
    for (let i = 0; i < 9; i++) {   // jakaus on hahmon vasemmalla
      const f = mix(30, 122, i / 8) * D, x0 = 0.50, q = Math.sqrt(1 - x0 * x0), d0 = [x0, sin(f) * q, cos(f) * q], S = [], d1 = [-0.93, 0.16 + 0.2 * i / 8, mix(0.62, -0.42, i / 8)], d2 = [-0.1, 0.9, mix(0.75, -0.45, i / 8)];
      for (let k = 0; k <= 7; k++) { const t = k / 7, d = nor(add(lerp3(d0, d1, t), d2, 1.1 * sin(PI * t))), [p, m] = pintaN(Math.atan2(d[0], d[2]) / D, Math.asin(d[1]) / D); S.push({ p: add(p, m, 0.006 * sin(PI * Math.sqrt(t))), n: m }); }
      K.suikale(S, 0.046, 0.013, { karki: 0.35, alku: 0.6, alkuH: 0.4 });
    }
    for (let i = 0; i < 4; i++) K.pinnalla([[mix(40, 140, i / 3), 46 - abs(i - 1.5) * 3], [mix(52, 134, i / 3), 32], [mix(58, 130, i / 3), 14]], 0.044, 0.009, { osia: 4 });
  },
  // Taakse kammattu: pitkät kiehkurat otsalta päälaen yli niskaan
  kammattu(K) {
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) sivulta(K, s, i, 158, -14);
    paalta(K, (x) => -30 + abs(x) * 0.12, 3);
  },
  // Pottatukka: suorat kiehkurat päälaelta, tasainen leikkuureuna otsalla ja korvilla
  potta(K) {
    kerros(K, 112, 172, 6, 0.34, 0.0, 0.040, 0.008, { osia: 4 });
    for (let i = 0; i < 26; i++) {
      const az = -180 + (i + 0.5) * 360 / 26, A = abs(az), al = A < 60 ? mix(8, 6, A / 60) : A < 100 ? mix(6, 3, (A - 60) / 40) : mix(3, -13, ss(100, 135, A));
      K.pinnalla([[az, 82, 2], [az, 52, 7], [az, 26, 9], [az + h1(i) * 2, al + h1(i, 2) * 2, 7]], 0.054, 0.010, { osia: 6, karki: 0.78, karkiH: 0.8, alku: 0.4 });
    }
  },
  // Puolipitkä: jakaus keskellä, sivut korvien päältä leukaan ja niska hartioille
  puolipitka(K) { roikkuva(K, (A) => mix(1.592, 1.525, ss(75, 150, A)), 1); },
  // Pitkä tukka hartioiden yli selkään
  pitka(K) { roikkuva(K, (A) => mix(1.515, 1.395, ss(85, 150, A)), 1); },
  // Poninhäntä: tukka kammattu taakse ja sidottu nahkanauhalla
  ponnari(K) {
    for (const s of [1, -1]) for (let i = 0; i < 8; i++) koottu(K, s, i, 6);
    paalta(K, () => 8, 2);
    const c = [0, 1.767, -0.094]; side(K, [c[0], c[1], c[2] - 0.006], [0, -0.35, -1], 0.017);
    for (let i = 0; i < 7; i++) { const u = i < 6 ? (i - 2.5) / 2.5 : 0, z = i < 6 ? 0 : -0.012, L = 0.20 + 0.035 * hash(i, 8);
      K.suikale(vapaa([[u * 0.010, c[1], c[2] + 0.004 + z * 0.4], [u * 0.017, c[1] - 0.006, c[2] - 0.024 + z], [u * 0.026, c[1] - 0.055, c[2] - 0.040 + z], [u * 0.028 + h1(i) * 0.01, c[1] - 0.13, c[2] - 0.034 + z], [u * 0.018 + h1(i, 2) * 0.012, c[1] - L, c[2] - 0.026]], 9, (p) => nor([p[0] * 6, 0.35 * ss(1.75, 1.79, p[1]), -0.5 - (p[1] > 1.76 ? -0.3 : 0)])), 0.034, 0.014, { pohja: 1, karki: 0.2, alku: 0.5 }); }
  },
  // Nuttura takaraivolla
  nuttura(K) {
    for (const s of [1, -1]) for (let i = 0; i < 8; i++) koottu(K, s, i, 26);
    paalta(K, () => 34, 2);
    const [c] = pintaN(180, 32), ax = nor([0, 0.55, -0.85]), e1 = [1, 0, 0], e2 = ris(ax, e1);
    side(K, add(c, ax, 0.004), ax, 0.019);
    for (let i = 0; i < 9; i++) { const f = i / 9 * 2 * PI, T = [];
      for (let k = 0; k <= 7; k++) { const t = k / 7, a = f + t * 1.5, r = 0.012 + 0.020 * sin(PI * mix(0.12, 0.94, t)), h = 0.004 + 0.044 * (1 - cos(PI * t)) / 2; T.push({ p: add(add(add(c, ax, h), e1, cos(a) * r), e2, sin(a) * r), n: nor(add(add(sub([0, 0, 0], [0, 0, 0]), e1, cos(a)), add([0, 0, 0], ax, (t - 0.4) * 2.2), 1).map((v, q) => v + e2[q] * sin(a))) }); }
      K.suikale(T, 0.024, 0.008, { karki: 0.5, uppo: 0.004 }); }
  },
  // Palmikko niskasta selkään
  palmikko(K) {
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) sivulta(K, s, i, 172, -34);
    paalta(K, (x) => -38 + abs(x) * 0.05, 3);
    letti(K, [[0, 1.705, -0.086], [0, 1.660, -0.084], [0, 1.60, -0.080], [0, 1.53, -0.104], [0, 1.45, -0.123], [0, 1.385, -0.129]], 0.030, 12, (p) => [0, 0.05, -1]);
  },
  // Sivut ajeltu, päältä letitetty (muualla on siili)
  ajeltu(K) {
    for (const x of [-46, 46, -31, 31, -16, 16, 0]) K.pinnalla(kaari(x, 29.5 + abs(x) * 0.01, 4, 4), 0.034, 0.013, { osia: 10, alku: 0.75, alkuH: 0.7, karki: 0.5 });
    letti(K, [[0, 1.782, -0.088], [0, 1.735, -0.098], [0, 1.68, -0.090], [0, 1.61, -0.080], [0, 1.54, -0.101], [0, 1.46, -0.122]], 0.027, 13, () => [0, 0.05, -1]);
  },
};
// päältä taakse kulkevat kiehkurat; e1 = korkeuskulma, johon ne päättyvät takana
function paalta(K, e1, irti) { for (const x of [-68, 68, -52, 52, -36, 36, -19, 19, 0]) K.pinnalla(kaari(x, 29.5 + abs(x) * 0.01, e1(x), irti), 0.040, 0.012 + 0.004 * hash(x, 2), { osia: 11, alku: 0.75, alkuH: 0.4, karki: 0.35 }); }
// sivuhiukset vedettynä taakse sidontakohtaan (korkeuskulma e)
function koottu(K, s, i, e) { const q = 28 - i * 9.5, a0 = i < 3 ? 47 + i * 5 : 62 + (i - 3) * 1.5;
  K.pinnalla(i < 4 ? [[s * a0, q], [s * 92, mix(q, e, 0.25) + 5, 2], [s * 128, mix(q, e, 0.6) + 2, 2], [s * 168, e, 3]] : [[s * (110 + (i - 4) * 19), ylaraja(110 + (i - 4) * 19) + 1], [s * (124 + (i - 4) * 16), mix(ylaraja(124 + (i - 4) * 16), e, 0.45), 1], [s * (148 + (i - 4) * 9), mix(-30, e, 0.8), 2], [s * 173, e, 3]], 0.036, 0.010, { osia: 7, karki: 0.5 }); }
// Roikkuva tukka jakauksesta: loppu(kulma) = kärjen korkeus. Alempi kerros ensin, päällimmäinen peittää sen.
function roikkuva(K, loppu, tih) {
  const suunt = (az, el) => [sin(az * D) * cos(el * D), sin(el * D), cos(az * D) * cos(el * D)];
  for (const [kr, n, ir, l] of [[0, 8, 0, 0.060], [1, 11, 6, 0.050]]) for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const u = i / (n - 1), A = mix(kr ? 57 : 64, 176, u), j = h1(i + kr * 20, s), et = ss(100, 60, A), r = max(4, ylaraja(A));
    const y1 = loppu(A) + j * 0.03 + kr * 0.012, R = (y) => { const kr0 = sade(A * D, 1.70) * 1000 + 13 + ir, ha = mix(84, 126, ss(80, 165, A)); return mix(mix(kr0, kr0 - 8, ss(1.70, 1.60, y)), max(kr0 - 8, ha + ir * 0.6), ss(1.60, 1.50, y)) / 1000; };
    // tyvi jakauksessa: otsalta päälaelle
    const f = mix(kr ? 29 : 40, 128, u ** 0.8) * D, d0 = nor([s * 0.03, sin(f), cos(f)]), d1 = suunt(s * A, r), S = [];
    for (let k = 0; k <= 6; k++) { const t = k / 6, d = nor(add(lerp3(d0, d1, t), suunt(s * A * 0.8, 50), 0.35 * sin(PI * t))), [p, m] = pintaN(Math.atan2(d[0], d[2]) / D, Math.asin(d[1]) / D); S.push({ p: add(p, m, (3 + ir * 0.8 + 9 * ss(0.4, 1, t)) / 1000), n: m }); }
    const y0 = S[6].p[1], th = s * A * D, m = Math.max(3, Math.round((y0 - y1) / 0.036));
    for (let k = 1; k <= m; k++) { const t = k / m, y = mix(y0, y1, t), a = th + (j * 0.10 - s * et * 0.10 * t) * t, rr = R(y) + (hash(i, k, s) - 0.5) * 0.004; S.push({ p: [sin(a) * rr, y, Z0 + cos(a) * rr], n: nor([sin(a), 0.1, cos(a)]) }); }
    K.suikale(S, l * tih, 0.011, { karki: 0.3, alku: 0.6, pohja: 0.35 });
  }
}
// nahkanauha sidontakohdan ympärillä (sama tekstuuri, tummennettu)
function side(K, c, ax, r) {
  ax = nor(ax); const e1 = nor(ris(ax, [0, 1, 0.01])), e2 = ris(ax, e1), S = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * 2 * PI, d = nor(add(add([0, 0, 0], e1, cos(a)), e2, sin(a))); S.push({ p: add(c, d, r), n: d }); }
  K.suikale(S, () => 0.012, () => 0.004, { savy: 0.45, harja: 0 });
}
/** Kolmisäikeinen letti pitkin käyrää T, puolileveys w, n solmua */
export function letti(K, T, w, n, ulos, o = {}) {
  const lev = (t) => w * mix(1, 0.55, t) * (t < 0.08 ? 0.8 : 1);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 0.2), s = i % 2 ? 1 : -1, S = [], L = 2.3 / n;
    for (let k = 0; k <= 4; k++) { const q = k / 4, tt = min(1, t * 0.93 + q * L), p = catmull(T, tt), b = catmull(T, min(1, tt + 0.02)), a = catmull(T, max(0, tt - 0.02)), u = nor(ulos(p)), d = nor(sub(b, a)), v = ris(d, u), x = s * mix(0.72, -0.45, ss(0, 1, q)) * lev(t); S.push({ p: add(add(p, v, x), u, 0.004 + 0.005 * sin(PI * mix(0.2, 1, q))), n: nor(add(u, v, s * mix(0.8, -0.35, q))) }); }
    K.suikale(S, (q) => lev(t) * 1.15 * mix(0.6, 1.25, sin(PI * mix(0.18, 0.92, q))), () => lev(t) * 0.5, { pohja: 0.9, harja: 0 });
  }
  const p = catmull(T, 0.955), q = catmull(T, 1), u = ulos(p), d = nor(sub(q, p));
  side(K, add(p, u, 0.004), d, lev(1) * 0.62);
  for (const x of [-0.5, 0.5, 0]) K.suikale([0, 0.4, 1].map((t) => ({ p: add(add(p, d, t * (o.tupsu || 0.045)), ris(d, u), x * 0.010 * (1 + t)).map((c, i) => c + u[i] * 0.004), n: u })), lev(1) * 1.1, 0.007, { pohja: 1, karki: 0.15, alku: 0.8 });
}
// rengas kiehkuroita: alkavat kohdasta f0 ja laskeutuvat kohtaan f1, atsimuutit a0..a1 molemmin puolin
function kerros(K, a0, a1, n, f0, f1, l, h, o = {}) {
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const az = mix(a0, a1, (i + (o.vaihe || 0)) / (n - 1 + (o.vaihe || 0))), k = h1(i * 2 + (s > 0 ? 1 : 0), f0 * 10), w = (o.taakse ?? 5) * ss(180, 150, az);
    if (az > 178 && s < 0) continue;
    K.pinnalla([[s * az, kohta(az, f0)], [s * (az + w * 0.5), kohta(az + w * 0.5, mix(f0, f1, 0.5)), (o.irti || 0) * 0.7], [s * (az + w) + k * 5, kohta(az + w, f1 + k * 0.05), o.irti || 0]], l, h * (0.9 + 0.3 * hash(i, f1)), { osia: 4, ...o });
  }
}
// sivuhiukset ohimolta korvan yli taakse
function sivulta(K, s, i, loppu, el1) {
  const e = 30 - i * 9.5, a0 = i < 3 ? 47 + i * 5 : 62 + (i - 3) * 1.5;
  K.pinnalla(i < 5 ? [[s * a0, e], [s * 92, e + 4 + i * 1.6, 2], [s * 126, e - 1, 2], [s * loppu, mix(e, el1, 0.75), 0]] : [[s * 108, 0], [s * 124, -12], [s * 146, -26], [s * 162, -36]], 0.036, 0.010, { osia: 7, karki: 0.4 });
}
// kaari otsalta pään yli taakse: x mm sivussa, korkeuskulmasta e0 edessä korkeuskulmaan e1 takana
function kaari(x, e0, e1, irti = 0, n = 8) {
  const T = []; for (let i = 0; i <= n; i++) {
    const t = i / n, f = mix(e0, 180 - e1, t) * D, sx = x / 100 * mix(0.95, 0.8, t), q = Math.sqrt(1 - sx * sx), d = [sx, sin(f) * q, cos(f) * q];
    T.push([Math.atan2(d[0], d[2]) / D, Math.asin(d[1]) / D, irti * sin(PI * t)]);
  }
  for (let i = 1; i < T.length; i++) { while (T[i][0] - T[i - 1][0] > 180) T[i][0] -= 360; while (T[i][0] - T[i - 1][0] < -180) T[i][0] += 360; }
  return T;
}
export const teeTukka = (nimi) => { if (!MALLIT[nimi]) return null; const K = new Kiehkurat(); MALLIT[nimi](K); return K.valmis(); };

// Kiehkuratekstuuri: pitkittäiset suortuvat viidellä sävyllä. Reunojen varjo ja kärkien valo tulevat verteksiväreistä.
export function maalaaHius(P, d = new Uint8ClampedArray(HW * HH * 4)) {
  for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
    const nippu = (x + (hash(x >> 2) > 0.5 ? 1 : 0)) >> 1, pit = 12 + Math.floor(hash(nippu, 1) * 3) * 4, seg = Math.floor(((y + hash(nippu, 2) * HH) % HH) / pit), h = hash(nippu, seg, 3), ohut = hash(x, Math.floor(((y + hash(x, 5) * HH) % HH) / 8), 6);
    let s = h < 0.24 ? 1 : h < 0.8 ? 2 : 3; if (ohut < 0.16) s--; else if (ohut > 0.93 && s > 1) s++;
    const c = P[clamp(s, 0, 4)], i = (y * HW + x) * 4; d[i] = c[0] * 255; d[i + 1] = c[1] * 255; d[i + 2] = c[2] * 255; d[i + 3] = 255;
  }
  return d;
}
