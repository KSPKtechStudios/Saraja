// Pyövelin malli (ohje 659): iso mies, jolla on säkistä ommeltu huppu, nahkainen hartiasuojus ja esiliina sekä pitkävartinen mestauskirves.
// Varressa on pykälä jokaisesta työstä. Malli, luuranko ja pikselitekstuuri lasketaan tässä, joten omaa mallitiedostoa ei ole.
// Suunnat: +Y ylös, +Z eteen, +X hahmon vasen. Mitat metreinä, kun olennon koko on 1. Liikkeet: pyoveliliike.js.
import * as THREE from 'three';
import { canvasTex } from './textures.js';

const { sin, cos, PI, abs, min, max, sign, pow, floor, round } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k, sat = (x) => min(1, max(0, x)), ss = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (a, b = 0) => { const h = sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453; return h - floor(h); };

// ---------- Luut: [vanhempi, x, y, z] ----------
export const MITAT = { olka: 0.33, kyynar: 0.3, reisi: 0.44, saari: 0.43, varsi: 1.5, ote: [0.088, 0.034] };   // ote = varren keskikohta ranteesta (käden suuntaan, kämmenen puolelle)
const K = Math.SQRT1_2;
export const KASI_D = { L: V(K, -K, 0), R: V(-K, -K, 0) };   // käsivarren suunta sidonta-asennossa
const kp = (m, t) => [m * (0.285 + K * t), 1.59 - K * t, -0.01];
export const LUUT = {
  lantio: [null, 0, 1.0, 0], selka: ['lantio', 0, 1.17, 0], rinta: ['selka', 0, 1.42, -0.01], kaula: ['rinta', 0, 1.66, 0], paa: ['kaula', 0, 1.755, 0.015], ase: [null, 0, 0, 0],
};
for (const [s, m] of [['L', 1], ['R', -1]]) Object.assign(LUUT, {
  ['olka' + s]: ['rinta', m * 0.07, 1.6, 0], ['kasi' + s]: ['olka' + s, ...kp(m, 0)], ['kyynar' + s]: ['kasi' + s, ...kp(m, 0.33)], ['ranne' + s]: ['kyynar' + s, ...kp(m, 0.63)],
  ['sormi1' + s]: ['ranne' + s, ...kp(m, 0.728)], ['sormi2' + s]: ['sormi1' + s, ...kp(m, 0.77)], ['sormi3' + s]: ['sormi2' + s, ...kp(m, 0.804)], ['peukalo' + s]: ['ranne' + s, ...kp(m, 0.66).map((v, i) => v + [0, 0, 0.036][i])],
  ['reisi' + s]: ['lantio', m * 0.115, 0.96, 0], ['polvi' + s]: ['reisi' + s, m * 0.125, 0.52, 0.01], ['nilkka' + s]: ['polvi' + s, m * 0.13, 0.095, -0.015], ['varvas' + s]: ['nilkka' + s, m * 0.135, 0.035, 0.125],
  ['esi1' + s]: ['lantio', m * 0.1, 0.98, 0.2], ['esi2' + s]: ['esi1' + s, m * 0.1, 0.68, 0.215],
});
export const NIMET = Object.keys(LUUT), NRO = Object.fromEntries(NIMET.map((n, i) => [n, i]));
export const KOHTA = Object.fromEntries(NIMET.map((n) => [n, V(...LUUT[n].slice(1))]));

// ---------- Pikselipinnat: jokainen pala maalataan omaan kohtaansa samaan kuvaan ----------
const KOKO = 256, KORK = 320, hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], P = (...h) => h.map(hex);
const VARI = {   // tummasta vaaleaan
  huppu: P('#1d1815', '#2f2823', '#423831', '#564a40', '#6c5e51'), nahka: P('#1b120d', '#2a1b13', '#3a261a', '#4b3222', '#5f412c'), esi: P('#21150f', '#33221a', '#463025', '#593f31', '#6e5142'),
  pella: P('#3b372f', '#524d41', '#696253', '#807865', '#989079'), iho: P('#5a4034', '#775547', '#93705d', '#ab8872', '#c3a28a'), housu: P('#17181a', '#202225', '#2a2d31', '#35393e', '#41464c'),
  side: P('#37312a', '#4b4438', '#605747', '#766b57', '#8b7f68'), koysi: P('#3d2f1b', '#5b4729', '#7a6139', '#99804f', '#b59d69'), puu: P('#33210f', '#4a3119', '#614223', '#78552f', '#91693c'),
  rauta: P('#1d2023', '#2c3034', '#3f454a', '#565d63', '#737b81'), tera: P('#5a6268', '#858e94', '#aab3b8', '#c9d0d3', '#e2e7e8'), veri: P('#1a0c09', '#24110d', '#301812'),
};
const ALUEET = []; let hx = 0, hy = 0, hr = 0;
// Varaa w x h -alueen ja palauttaa sen; maalaa(x, y) antaa värin. Maalarin muistamat erikoispikselit (silmät, tikit) tulevat pelkästä kaavasta.
function alue(w, h, maalaa) { w = round(w); h = round(h); if (hx + w > KOKO) { hx = 0; hy += hr; hr = 0; } const A = { x: hx, y: hy, w, h, maalaa }; hx += w; hr = max(hr, h); ALUEET.push(A); if (hy + h > KORK) console.warn('pyövelin pinta ei mahdu', hy + h); return A; }
const savy = (R, k) => R[max(0, min(R.length - 1, round(k)))];
// Isot rauhalliset laikut: kangas ja nahka elävät ruutuina, eivät kohinana
const laikku = (x, y, lx, ly, s) => hash(floor((x + (floor(y / ly) & 1) * (lx >> 1)) / lx) + s * 17, floor(y / ly)) < 0.28 ? -1 : 0;

export function pyovelinPinta() {
  return canvasTex(KOKO, KORK, (g) => {
    const I = g.createImageData(KOKO, KORK);
    for (const A of ALUEET) for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) { const c = A.maalaa(x, y, A.w, A.h), i = ((A.y + y) * KOKO + A.x + x) * 4; I.data[i] = c[0]; I.data[i + 1] = c[1]; I.data[i + 2] = c[2]; I.data[i + 3] = 255; }
    g.putImageData(I, 0, 0);
  }, { mip: false });
}

// ---------- Verkon rakentaja ----------
class Verkko {
  constructor() { this.p = []; this.u = []; this.i = []; this.w = []; }
  // kärki: { p: Vector3, u, v (pikseleinä), s: [[luu, paino], ...] }
  kolmio(a, b, c) {
    for (const k of [a, b, c]) {
      this.p.push(k.p.x, k.p.y, k.p.z); this.u.push(k.u / KOKO, 1 - k.v / KORK);
      const s = k.s.filter((q) => q[1] > 0.01).sort((q, r) => r[1] - q[1]).slice(0, 4), S = s.reduce((n, q) => n + q[1], 0);
      for (let j = 0; j < 4; j++) { this.i.push(s[j] ? NRO[s[j][0]] : 0); this.w.push(s[j] ? s[j][1] / S : 0); }
    }
  }
  nelio(a, b, c, d) { this.kolmio(a, b, c); this.kolmio(a, c, d); }
  // Renkaista kudottu kappale. Rengas: { p: [Vector3...], s: painot tai (i, n, p) => painot, v: osuus pituudesta 0..1 }. Pinta kääntyy itse ulospäin.
  loft(R, A, { paat = [0, 0] } = {}) {
    const n = R[0].p.length, T = [], kohta = (r, i) => ({ p: R[r].p[i % n], s: typeof R[r].s === 'function' ? R[r].s(i % n, n, R[r].p[i % n]) : R[r].s, u: A.x + 0.02 + (A.w - 0.04) * i / n, v: A.y + 0.02 + (A.h - 0.04) * R[r].v });
    for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < n; i++) { const a = kohta(r, i), b = kohta(r, i + 1), c = kohta(r + 1, i + 1), d = kohta(r + 1, i); T.push([a, b, c], [a, c, d]); }
    const e1 = V(0, 0, 0), e2 = V(0, 0, 0), m = V(0, 0, 0); let ulos = 0; const kes = R.map((r) => r.p.reduce((q, p) => q.add(p), V(0, 0, 0)).multiplyScalar(1 / n));
    for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < n; i++) { const [a, b, c] = T[(r * n + i) * 2]; e1.subVectors(b.p, a.p); e2.subVectors(c.p, a.p); ulos += e1.cross(e2).dot(m.copy(a.p).sub(kes[r])); }
    for (const [r, on] of [[0, paat[0]], [R.length - 1, paat[1]]]) if (on) { const k = { p: kes[r].clone(), s: kohta(r, 0).s, u: A.x + A.w / 2, v: A.y + A.h * (r ? 0.97 : 0.03) }; for (let i = 0; i < n; i++) { const a = kohta(r, i), b = kohta(r, i + 1); T.push(r ? [a, b, k] : [b, a, k]); } }
    for (const [a, b, c] of T) if (ulos >= 0) this.kolmio(a, b, c); else this.kolmio(a, c, b);
  }
  // Levy: ruudukko pisteitä (rivit alaspäin), paksuus taakse n-suuntaan. Molemmat pinnat ja reunat.
  levy(G, A, paksu) {
    const R = G.length, C = G[0].length, ta = G.map((r, j) => r.map((k, i) => {
      const a = G[max(0, j - 1)][i].p, b = G[min(R - 1, j + 1)][i].p, c = r[max(0, i - 1)].p, d = r[min(C - 1, i + 1)].p, n = V(0, 0, 0).subVectors(b, a).cross(V(0, 0, 0).subVectors(d, c)).normalize(); if (n.dot(V(k.p.x, 0, k.p.z + 0.001)) > 0) n.negate();
      return { ...k, p: k.p.clone().addScaledVector(n, paksu) }; }));
    const uv = (T) => T.map((r, j) => r.map((k, i) => ({ ...k, u: A.x + 0.02 + (A.w - 0.04) * i / (C - 1), v: A.y + 0.02 + (A.h - 0.04) * j / (R - 1) }))), E = uv(G), B = uv(ta);
    for (let j = 0; j < R - 1; j++) for (let i = 0; i < C - 1; i++) { this.nelio(E[j][i], E[j + 1][i], E[j + 1][i + 1], E[j][i + 1]); this.nelio(B[j][i], B[j][i + 1], B[j + 1][i + 1], B[j + 1][i]); }
    for (let j = 0; j < R - 1; j++) { this.nelio(E[j][0], B[j][0], B[j + 1][0], E[j + 1][0]); this.nelio(E[j][C - 1], E[j + 1][C - 1], B[j + 1][C - 1], B[j][C - 1]); }
    for (let i = 0; i < C - 1; i++) { this.nelio(E[R - 1][i], B[R - 1][i], B[R - 1][i + 1], E[R - 1][i + 1]); this.nelio(E[0][i], E[0][i + 1], B[0][i + 1], B[0][i]); }
  }
  geometria() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.i, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.w, 4)); g.computeVertexNormals(); return g;
  }
}
// Rengas vaakatasossa: kulma 0 = selkä, puolivälissä etu. kulmikas > 2 tekee neliömäisen. muoto(i, p, th) saa siirtää pistettä.
function vaaka(y, rx, rz, z, n, kulmikas = 2, muoto = null) {
  const e = 2 / kulmikas, L = [];
  for (let i = 0; i < n; i++) { const t = i / n * 2 * PI, s = sin(t), c = -cos(t), p = V(sign(s) * pow(abs(s), e) * rx, y, z + sign(c) * pow(abs(c), e) * rz); muoto?.(p, t, i); L.push(p); }
  return L;
}
// Rengas käsivarren ympäri kohdassa t (m olkapäästä): kulma 0 = ylös/ulos. ry = paksuus kämmenen suuntaan, rz = eteen
function varsi(m, t, ry, rz, n, dz = 0, dn = 0) {
  const c = V(...kp(m, t)), N = V(-m * K, -K, 0), L = [];   // N = sisään ja alas, kämmenen puoli
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; L.push(c.clone().addScaledVector(N, -cos(a) * ry + dn).add(V(0, 0, sin(a) * rz + dz))); }
  return L;
}
const puoli = (x) => (x > 0 ? 'L' : 'R');

// ---------- Kokoaminen ----------
function rakenna() {
  const M = new Verkko(), D = 72;   // D = pikseliä metrillä
  // paita: harmaa pellava, kankaan laskokset pystyssä
  const paita = alue(92, 60, (x, y, w, h) => savy(VARI.pella, 2.2 + laikku(x, y, 5, 9, 1) + (x % 11 === 4 ? -1 : x % 11 === 5 ? 0.8 : 0) - y / h * 1.1));
  const rs = (y, rx, rz, z, s, muoto) => ({ p: vaaka(y, rx * lerp(1.08, 1.16, ss(1, 1.4, y)), rz * 1.06, z, 14, 2.3, muoto), s, v: sat((1.66 - y) / 0.8) });
  M.loft([
    rs(0.86, 0.2, 0.16, 0, [['lantio', 1]]), rs(0.98, 0.213, 0.178, 0.008, [['lantio', 1]]), rs(1.07, 0.212, 0.186, 0.02, [['lantio', 0.6], ['selka', 0.4]]), rs(1.17, 0.222, 0.196, 0.032, [['selka', 1]]),
    rs(1.29, 0.235, 0.19, 0.022, [['selka', 0.55], ['rinta', 0.45]]), rs(1.41, 0.252, 0.178, 0.004, [['rinta', 1]]), rs(1.53, 0.25, 0.16, -0.008, [['rinta', 1]]), rs(1.62, 0.17, 0.118, -0.006, [['rinta', 1]]), rs(1.69, 0.088, 0.088, 0.004, [['kaula', 0.7], ['rinta', 0.3]]),
  ], paita, { paat: [1, 1] });
  // paidan helma vyön alla
  const helma = alue(92, 19, (x, y, w, h) => savy(VARI.pella, 1.7 + laikku(x, y, 5, 6, 2) + (x % 9 === 2 ? -1 : 0) - y / h * 1.2 + (y > h - 3 && hash(floor(x / 3), 5) < 0.5 ? -1 : 0)));
  const hl = (y, rx, rz, k) => ({ p: vaaka(y, rx * 1.08, rz * 1.06, 0.004, 14, 2.3, (p, t, i) => { if (k > 0.5) p.y += 0.018 * (i % 3) - 0.01; if (p.z > 0) p.z *= 1 - 0.28 * k; }), s: (i, n, p) => [['lantio', 1 - k * 0.6], ['reisi' + puoli(p.x), k * 0.6 * sat(abs(p.x) / 0.06)]], v: k });
  M.loft([hl(1.04, 0.222, 0.19, 0), hl(0.9, 0.242, 0.205, 0.45), hl(0.77, 0.258, 0.222, 1)], helma);

  // jalat: tumma villa, polvesta alas pellavasiteet, nahkakengät
  const housu = alue(36, 34, (x, y, w, h) => savy(VARI.housu, 2.3 + laikku(x, y, 5, 8, 3) + (x % 9 === 6 ? -1 : 0) - y / h * 0.6 + (y > h - 5 ? -0.8 : 0)));
  const saari = alue(36, 30, (x, y) => { const k = (y + floor(x * 0.22)) % 6; return savy(VARI.side, k === 0 ? 0 : k === 1 ? 3.3 : 2.3 - (k > 4 ? 0.7 : 0) + laikku(x, y, 7, 6, 4) * 0.6); });
  const kenka = alue(34, 24, (x, y, w, h) => savy(VARI.nahka, 2.5 + laikku(x, y, 6, 5, 5) + (y % 8 === 7 ? -1 : 0)));
  const pohja = alue(4, 4, () => VARI.nahka[0]);
  for (const s of ['L', 'R']) {
    const m = s === 'L' ? 1 : -1, r = (y, rr, z, sk, v, k = 1) => ({ p: vaaka(y, rr, rr * k, z, 9, 2.2).map((p) => p.add(V(m * lerp(0.13, 0.112, sat((y - 0.1) / 0.85)), 0, 0))), s: sk, v });
    const a = 'reisi' + s, b = 'polvi' + s, c = 'nilkka' + s;
    M.loft([r(0.97, 0.112, 0, [['lantio', 0.55], [a, 0.45]], 0), r(0.86, 0.12, 0.004, [[a, 1]], 0.22), r(0.7, 0.108, 0.008, [[a, 1]], 0.55), r(0.58, 0.094, 0.012, [[a, 0.85], [b, 0.15]], 0.8), r(0.52, 0.09, 0.014, [[a, 0.5], [b, 0.5]], 0.9), r(0.455, 0.092, 0.004, [[b, 1]], 1)], housu);
    M.loft([r(0.475, 0.083, 0.004, [[b, 1]], 0), r(0.38, 0.089, -0.008, [[b, 1]], 0.25), r(0.25, 0.076, -0.01, [[b, 1]], 0.6), r(0.13, 0.062, -0.012, [[b, 1]], 1)], saari);
    // kenkä: varsi ja terä
    M.loft([r(0.185, 0.072, -0.012, [[b, 1]], 0), r(0.13, 0.068, -0.013, [[b, 0.6], [c, 0.4]], 0.25), r(0.085, 0.07, -0.012, [[c, 1]], 0.5)], kenka);
    const tera = (z, w, h, y0, sk, v) => ({ p: [[-1, 0], [-1, 0.55], [-0.55, 1], [0.55, 1], [1, 0.55], [1, 0]].map(([q, k]) => V(m * (0.13 + z * 0.12) + q * w, y0 + k * h, z)), s: sk, v });
    M.loft([tera(-0.098, 0.04, 0.07, 0.008, [[c, 1]], 0), tera(-0.075, 0.058, 0.125, 0, [[c, 1]], 0.1), tera(0.03, 0.061, 0.125, 0, [[c, 1]], 0.45), tera(0.11, 0.067, 0.088, 0, [[c, 0.6], ['varvas' + s, 0.4]], 0.7), tera(0.19, 0.058, 0.066, 0, [['varvas' + s, 1]], 0.9), tera(0.226, 0.034, 0.045, 0.008, [['varvas' + s, 1]], 1)], kenka, { paat: [1, 1] });
  }

  // käsivarret: kääritty hiha, paljas kyynärvarsi, nahkainen rannesuoja ja koura
  const hiha = alue(38, 22, (x, y, w, h) => savy(VARI.pella, 2.3 + laikku(x, y, 5, 7, 6) + (x % 10 === 3 ? -1 : 0) - y / h * 0.8));
  const kaare = alue(40, 7, (x, y, w, h) => savy(VARI.pella, y === 0 ? 3.4 : y > h - 2 ? 0.6 : 2.6 + (x % 7 === 0 ? -1 : 0)));
  const iho = alue(30, 20, (x, y, w, h) => { const arpi = (abs(x - 8 - y * 0.5) < 0.6 && y > 4 && y < 12) || (abs(x - 20 + y * 0.3) < 0.6 && y > 8 && y < 15); return savy(VARI.iho, arpi ? 3.6 : 2.1 + laikku(x, y, 8, 6, 7) * 0.8 - (x > w * 0.35 && x < w * 0.7 ? 1 : 0)); });
  const suoja = alue(28, 11, (x, y, w, h) => (y === 1 || y === h - 2) && x % 3 === 1 ? VARI.koysi[3] : (x - w * 0.5) ** 2 < 2 && y > 1 && y < h - 2 ? savy(VARI.koysi, (y & 1) ? 3 : 1) : savy(VARI.nahka, 2.6 + laikku(x, y, 6, 5, 8) - (y === h - 1 || y === 0 ? 1.4 : 0)));
  const koura = alue(24, 14, (x, y, w, h) => savy(VARI.iho, 2 - (y > h - 4 ? 0.8 : 0) + laikku(x, y, 6, 5, 9) * 0.8 - (x > w * 0.3 && x < w * 0.7 ? 0.8 : 0)));
  const sormi = alue(8, 10, (x, y) => savy(VARI.iho, y % 5 === 4 ? 1 : 2.3 - (x > 3 ? 0.9 : 0)));
  for (const s of ['L', 'R']) {
    const m = s === 'L' ? 1 : -1, a = 'kasi' + s, b = 'kyynar' + s, c = 'ranne' + s, r = (t, ry, rz, sk, v, dz = 0, dn = 0) => ({ p: varsi(m, t, ry, rz, 9, dz, dn), s: sk, v });
    M.loft([r(-0.08, 0.03, 0.06, [['rinta', 0.6], ['olka' + s, 0.4]], 0), r(0.0, 0.08, 0.1, [[a, 0.6], ['olka' + s, 0.4]], 0.25), r(0.1, 0.102, 0.108, [[a, 1]], 0.5), r(0.18, 0.1, 0.106, [[a, 1]], 0.8), r(0.25, 0.096, 0.1, [[a, 1]], 1)], hiha);
    M.loft([r(0.205, 0.098, 0.102, [[a, 1]], 0), r(0.21, 0.116, 0.119, [[a, 1]], 0.15), r(0.28, 0.114, 0.116, [[a, 1]], 0.85), r(0.285, 0.076, 0.076, [[a, 1]], 1)], kaare);
    M.loft([r(0.24, 0.081, 0.084, [[a, 1]], 0), r(0.305, 0.077, 0.078, [[a, 0.75], [b, 0.25]], 0.2), r(0.345, 0.075, 0.079, [[a, 0.4], [b, 0.6]], 0.35), r(0.4, 0.082, 0.087, [[b, 1]], 0.55), r(0.47, 0.074, 0.078, [[b, 1]], 0.8), r(0.54, 0.058, 0.062, [[b, 1]], 1)], iho);
    M.loft([r(0.5, 0.06, 0.064, [[b, 1]], 0), r(0.505, 0.077, 0.08, [[b, 1]], 0.06), r(0.6, 0.06, 0.064, [[b, 1]], 0.9), r(0.625, 0.053, 0.057, [[b, 1]], 1), r(0.622, 0.03, 0.03, [[b, 1]], 1)], suoja);
    const km = (t, ry, rz, v, dz = 0, dn = 0) => r(t, ry, rz, [[c, 1]], v, dz, dn);
    M.loft([km(0.6, 0.032, 0.038, 0), km(0.64, 0.031, 0.041, 0.25), km(0.685, 0.03, 0.051, 0.65, 0.002), km(0.732, 0.022, 0.05, 1, 0, 0.002)], koura, { paat: [1, 1] });
    for (let f = 0; f < 4; f++) {   // sormet: kolme niveltä, neljä kylkeä
      const z = -0.037 + f * 0.0245, l = [0.9, 1, 1, 0.92][f], fr = (t, q, sk, v) => ({ p: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => V(...kp(m, 0.728 + (t - 0.728) * l)).add(V(-m * K * j * q * 0.95, -K * j * q * 0.95, z + i * q))), s: sk, v });
      M.loft([fr(0.715, 0.0115, [[c, 1]], 0), fr(0.728, 0.0125, [[c, 0.5], ['sormi1' + s, 0.5]], 0.1), fr(0.77, 0.012, [['sormi1' + s, 0.5], ['sormi2' + s, 0.5]], 0.45), fr(0.804, 0.0115, [['sormi2' + s, 0.5], ['sormi3' + s, 0.5]], 0.75), fr(0.832, 0.008, [['sormi3' + s, 1]], 1)], sormi, { paat: [1, 1] });
    }
    const pk = (t, q, z, n, sk, v) => ({ p: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => V(...kp(m, t)).add(V(-m * K * (n + j * q), -K * (n + j * q), z + i * q))), s: sk, v });
    M.loft([pk(0.635, 0.015, 0.026, 0.006, [[c, 1]], 0), pk(0.665, 0.0155, 0.043, 0.012, [[c, 0.5], ['peukalo' + s, 0.5]], 0.3), pk(0.705, 0.0135, 0.052, 0.02, [['peukalo' + s, 1]], 0.7), pk(0.738, 0.009, 0.053, 0.027, [['peukalo' + s, 1]], 1)], sormi, { paat: [1, 1] });
  }

  // esiliina: rintalappu, vyötärö ja kaksi liepeen puoliskoa. Rinnassa pykälärivit, helmassa vanhat tahrat.
  const tahra = (x, y, w, h) => { const q = [[0.6, 0.64, 7, 10], [0.34, 0.8, 5, 8], [0.72, 0.88, 7, 5]]; for (const [a, b, rx, ry] of q) { const dx = (x - a * w) / rx, dy = (y - b * h) / ry, k = dx * dx + dy * dy + (hash(floor(x / 2), floor(y / 3)) - 0.5) * 0.35; if (k < 1) return k < 0.45 ? 1 : 2; } return 0; };
  const esi = alue(56, 84, (x, y, w, h) => {
    if (x === 0 || x === w - 1 || y === 0 || y > h - 2) return VARI.esi[0];
    if ((x === 2 || x === w - 3 || y === 2) && (x + y) % 3 === 0) return VARI.koysi[3];   // reunan tikit
    const u = x - 17, v = y - 9; if (u >= 0 && u < 23 && v >= 0 && v < 15 && floor(v / 8) < 2 && v % 8 < 5) { const k = u % 12, r = floor(v / 8), vii = k < 8 && k % 2 === 0 && !(r === 1 && u > 17), poikki = k < 9 && abs(4.4 - k * 0.5 - v % 8) < 0.5 && !(r === 1 && u > 11); if (vii || poikki) return VARI.esi[0]; }
    const T = tahra(x, y, w, h); if (T) return VARI.veri[T];
    return savy(VARI.esi, 2.7 + laikku(x, y, 8, 11, 10) - (y > h * 0.9 ? 1 : 0) + (x < w * 0.25 ? 0.5 : x > w * 0.8 ? -0.8 : 0) - (y > h * 0.5 && (x === 20 || x === 37) ? 1 : 0));
  });
  const rivit = [[1.52, 0.2, 0.165, -0.006, 0.66], [1.42, 0.255, 0.186, 0.004, 0.62], [1.3, 0.24, 0.197, 0.02, 0.86], [1.18, 0.228, 0.204, 0.032, 1.12], [1.07, 0.22, 0.196, 0.022, 1.28], [0.98, 0.225, 0.196, 0.012, 1.3], [0.84, 0.25, 0.215, 0.006, 1.22], [0.69, 0.262, 0.226, 0.004, 1.16], [0.55, 0.268, 0.23, 0.002, 1.14], [0.42, 0.272, 0.23, 0, 1.12]];
  M.levy(rivit.map(([y, rx, rz, z, a], j) => Array.from({ length: 11 }, (_, i) => {
    const t = (i / 10 - 0.5) * 2 * a, e = 2 / 2.3, sx = sin(t), c = cos(t), x = sign(sx) * pow(abs(sx), e) * (rx * lerp(1.08, 1.16, ss(1, 1.4, y)) + 0.018), L = ss(-0.07, 0.07, x), yy = y + (j === 9 ? [0.02, -0.01, 0.005, -0.02, 0.0, -0.03, 0.01, -0.015, 0.012, -0.008, 0.02][i] : 0);
    const s = y > 1.35 ? [['rinta', 1]] : y > 1.24 ? [['rinta', 0.45], ['selka', 0.55]] : y > 1.1 ? [['selka', 1]] : y > 1.0 ? [['selka', 0.4], ['lantio', 0.6]] : y > 0.9 ? [['lantio', 1]] : y > 0.75 ? [['esi1L', L], ['esi1R', 1 - L]] : y > 0.6 ? [['esi1L', L * 0.5], ['esi1R', (1 - L) * 0.5], ['esi2L', L * 0.5], ['esi2R', (1 - L) * 0.5]] : [['esi2L', L], ['esi2R', 1 - L]];
    return { p: V(x, yy, z + pow(abs(c), e) * (rz * 1.06 + 0.018)), s };
  })), esi, 0.013);

  // vyö, solki, köysivyyhti ja avainrengas
  const vyo = alue(96, 6, (x, y, w, h) => savy(VARI.nahka, y === 0 ? 3.6 : y === h - 1 ? 0 : 1.8 + (x % 13 === 6 ? -1 : 0)));
  const vr = (y, q, v) => ({ p: vaaka(y, 0.256 + q, 0.23 + q, 0.016, 14, 2.3, (p) => { if (p.z < 0.02) { p.z = 0.016 + (p.z - 0.016) * 0.865; p.x *= 0.935; } }), s: [['lantio', 0.75], ['selka', 0.25]], v });
  M.loft([vr(1.0, 0, 0), vr(1.003, 0.014, 0.1), vr(1.072, 0.014, 0.9), vr(1.075, 0, 1)], vyo);
  const rauta = alue(16, 16, (x, y) => savy(VARI.rauta, (x + y) % 9 < 3 ? 3.2 : 2));
  const rengasPala = (c, r, q, kierto, A, s, n = 8, litteys = 1) => { const R = []; for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, u = V(cos(a), sin(a) * litteys, 0).applyEuler(kierto), nn = V(0, 0, 1).applyEuler(kierto), k = c.clone().addScaledVector(u, r); R.push({ p: [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([e, f]) => k.clone().addScaledVector(u, e * q).addScaledVector(nn, f * q)), s, v: i / n }); } M.loft(R, A); };
  rengasPala(V(0, 1.037, 0.27), 0.04, 0.009, new THREE.Euler(0, 0, PI / 8), rauta, [['lantio', 0.75], ['selka', 0.25]], 8, 0.9);
  const koysi = alue(12, 40, (x, y) => savy(VARI.koysi, [3.4, 2.4, 1, 2][(x + y) % 4]));
  for (let i = 0; i < 3; i++) rengasPala(V(0.289 + 0.016 * (i - 1), 0.935 - 0.006 * i, 0.03 + 0.012 * (i - 1)), 0.088 - 0.006 * i, 0.0135, new THREE.Euler(0.08 * (i - 1), PI / 2 + 0.16 * (i - 1), 0), koysi, [['lantio', 0.8], ['reisiL', 0.2]], 9, 1.18);

  // hartiasuojus: yhdestä nahasta leikattu, reuna repaleinen, kaksi saumaa
  const suojus = alue(100, 26, (x, y, w, h) => {
    if (y > h - 2) return VARI.nahka[0];
    const q = (x + 6) % 25; if (q === 0) return VARI.nahka[0]; if ((q === 23 || q === 2) && y % 3 === 1) return VARI.koysi[2];
    return savy(VARI.nahka, 2.9 + laikku(x, y, 7, 6, 11) - y / h * 1.2 + (y < 3 ? -1 : 0));
  });
  const hs = (ry, yE, zE, yT, zT, xS, yS, zS, w, v, repale = 0) => ({   // etu-, taka- ja sivupiste; väli kaartuu
    p: Array.from({ length: 16 }, (_, i) => { const t = i / 16 * 2 * PI, s = sin(t), c = -cos(t), k = pow(abs(s), 1.6), p = V(sign(s) * pow(abs(s), 0.85) * (xS + 0.035 * sat(xS * 4 - 0.5)), lerp(c > 0 ? yE : yT, yS, k), lerp(0, c > 0 ? zE : -zT, pow(abs(c), 0.8)) + zS * k); if (repale) p.y -= [0, 0.05, 0.012, 0.035, 0.0, 0.045, 0.02, 0.055][(i * 3) % 8] * repale; return p; }),
    s: (i, n, p) => { const k = pow(sat(abs(p.x) / 0.36), 1.5) * w, e = puoli(p.x); return [['rinta', 1 - k], ['olka' + e, k * 0.45], ['kasi' + e, k * 0.55]]; }, v });
  M.loft([hs(0, 1.685, 0.112, 1.69, 0.112, 0.112, 1.69, 0, 0, 0), hs(0, 1.655, 0.155, 1.665, 0.15, 0.21, 1.683, 0, 0.3, 0.2), hs(0, 1.56, 0.222, 1.57, 0.212, 0.378, 1.69, -0.01, 0.9, 0.58), hs(0, 1.455, 0.238, 1.44, 0.228, 0.476, 1.582, -0.01, 1, 1, 1), hs(0, 1.462, 0.221, 1.447, 0.211, 0.452, 1.565, -0.01, 1, 1, 1), hs(0, 1.56, 0.19, 1.57, 0.18, 0.345, 1.64, -0.01, 0.9, 0.9)], suojus);

  // huppu: litteäkulmainen säkki, sauma, paikka ja kaksi eri kokoista silmäreikää
  const huppu = alue(72, 34, (x, y, w, h) => {
    const f = x - w / 2, sl = x - 29, sr = x - 41;   // kuvan vasen = hahmon oikea
    if (y >= 13 && y <= 15 && sl >= -1 && sl < 4 && !(sl === -1 && y === 13)) return [4, 3, 3];
    if (y >= 12 && y <= 15 && sr >= -1 && sr < 3 && !(sr === -1 && y === 12)) return [4, 3, 3];
    if (((y === 12 || y === 16) && sl >= -1 && sl < 4) || ((y === 11 || y === 16) && sr >= -1 && sr < 3)) return VARI.huppu[y === 16 ? 4 : 0];   // repeämän reunat
    if (f === 1 && y < 27) return VARI.huppu[0]; if ((f === 0 || f === 2) && y < 27 && y % 4 === 1 && !(y > 10 && y < 18)) return VARI.koysi[2];   // keskisauma
    if (x >= 43 && x < 51 && y >= 19 && y < 26) { const r = x === 43 || x === 50 || y === 19 || y === 25; return r ? ((x + y) & 1 ? VARI.koysi[1] : VARI.huppu[1]) : savy(VARI.housu, 3 + ((x + y) % 4 === 0 ? -1 : 0)); }   // paikka poskessa
    return savy(VARI.huppu, 2.5 + laikku(x, y, 6, 7, 12) + (y < 6 ? 0.8 : 0) - y / h * 0.9 + ((x + floor(y * 0.6)) % 13 === 0 ? -1 : 0) + ((x * 2 + y) % 7 === 0 ? -0.35 : 0) - (abs(f) > 26 ? 0.5 : 0));
  });
  const hp = (y, rx, rz, z, k, v, muoto) => ({ p: vaaka(y, rx, rz, z, 16, k, muoto), s: y > 1.76 ? [['paa', 1]] : y > 1.72 ? [['paa', 0.7], ['kaula', 0.3]] : [['kaula', 0.8], ['paa', 0.2]], v });
  const kasvo = (q) => (p, t) => { const e = max(0, -cos(t)); p.z += q * pow(e, 24); };   // nenä ja leuka kankaan alla
  M.loft([
    hp(1.685, 0.1, 0.1, 0.008, 2, 1), hp(1.74, 0.113, 0.122, 0.018, 2.1, 0.86, kasvo(0.008)), hp(1.8, 0.124, 0.142, 0.02, 2.2, 0.7, kasvo(0.004)), hp(1.855, 0.13, 0.148, 0.018, 2.3, 0.55, kasvo(0.022)), hp(1.905, 0.131, 0.147, 0.012, 2.4, 0.41, kasvo(0.004)),
    hp(1.97, 0.128, 0.132, 0.004, 2.8, 0.24), hp(2.03, 0.13, 0.082, -0.008, 3.2, 0.08, (p) => { p.y -= 0.022 * pow(abs(p.x) / 0.13, 2); }), hp(2.056, 0.124, 0.016, -0.014, 3.2, 0, (p) => { const k = pow(abs(p.x) / 0.124, 2); p.y -= k * (p.x > 0 ? 0.062 : 0.04); p.x *= 1 + 0.16 * k; }),
  ], huppu, { paat: [0, 1] });
  // köysi kaulassa, solmu ja poikki leikattu pää, jonka alta hupun helma levenee suojuksen päälle
  const lieve = alue(64, 10, (x, y, w, h) => savy(VARI.huppu, 2.2 + laikku(x, y, 5, 5, 13) - (x % 6 === 2 ? 1 : 0) - (y > h - 3 ? 0.8 : 0)));
  const lv = (y, r, rz, v, rp) => ({ p: vaaka(y, r, rz, 0.006, 16, 2, (p, t, i) => { if (rp) p.y -= [0.0, 0.03, 0.008, 0.04, 0.015, 0.028][(i * 5) % 6]; }), s: rp ? [['rinta', 0.8], ['kaula', 0.2]] : [['kaula', 1]], v });
  M.loft([lv(1.72, 0.108, 0.112, 0), lv(1.69, 0.135, 0.136, 0.4), lv(1.668, 0.178, 0.17, 1, 1), lv(1.664, 0.165, 0.158, 1, 1)], lieve);
  const kierre = (y, r, rz) => { const R = [], n = 12; for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, k = V(sin(a) * r, y + 0.006 * sin(a * 2), 0.01 - cos(a) * rz), u = V(sin(a), 0, -cos(a)); R.push({ p: [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([e, f]) => k.clone().addScaledVector(u, e * 0.013).add(V(0, f * 0.013, 0))), s: [['kaula', 1]], v: i / n }); } M.loft(R, koysi); };
  kierre(1.718, 0.108, 0.114); kierre(1.741, 0.11, 0.118);
  const pala = (L, q, s, A) => M.loft(L.map((c, i) => ({ p: [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([e, f]) => V(c[0] + e * q, c[1] + (c[3] || 0) * f * q, c[2] + f * q)), s: s[min(i, s.length - 1)], v: i / (L.length - 1) })), A, { paat: [1, 1] });
  pala([[0.045, 1.755, 0.125], [0.05, 1.745, 0.137], [0.052, 1.712, 0.138], [0.05, 1.7, 0.13]], 0.021, [[['kaula', 1]]], koysi);
  pala([[0.052, 1.715, 0.142], [0.062, 1.65, 0.19], [0.068, 1.57, 0.218], [0.066, 1.5, 0.224]], 0.0125, [[['kaula', 1]], [['rinta', 0.7], ['kaula', 0.3]], [['rinta', 1]]], koysi);

  // ---------- Mestauskirves: origo varren tyvessä, varsi +Y, terä +Z ----------
  const a1 = [['ase', 1]], varsiA = alue(10, 110, (x, y, w, h) => {   // tyvi alhaalla (y = h)
    const u = 1 - y / h; if (u < 0.03) return savy(VARI.rauta, 2 + (x & 1));
    if ((u > 0.05 && u < 0.2) || (u > 0.5 && u < 0.64)) return savy(VARI.nahka, (y + x) % 5 === 0 ? 0.5 : 2.6 + (x < 4 ? 0.8 : 0));   // nahkakääreet otteissa
    if (u > 0.68 && u < 0.86 && x > 2 && x < 7 && y % 3 === 0) return VARI.puu[0];   // pykälät
    return savy(VARI.puu, 2.4 + (x === 2 || x === 7 ? -1 : 0) + (x === 4 && y % 17 < 11 ? 0.9 : 0) + laikku(x, y, 5, 19, 14) * 0.7);
  });
  const sv = (y, r, z, v) => ({ p: Array.from({ length: 6 }, (_, i) => { const a = (i + 0.5) / 6 * 2 * PI; return V(sin(a) * r * 0.82, y, z - cos(a) * r); }), s: a1, v });
  M.loft([sv(0, 0.019, -0.006, 1), sv(0.02, 0.027, -0.004, 0.98), sv(0.07, 0.022, 0, 0.95), sv(0.5, 0.02, 0.005, 0.66), sv(0.95, 0.021, 0, 0.36), sv(1.3, 0.024, 0, 0.1), sv(1.5, 0.023, 0, 0)], varsiA, { paat: [1, 1] });
  // terä: hamara, silmä ja leveä, alas venyvä parta; suu hiottu kirkkaaksi, kaksi lovea
  const teraA = alue(40, 40, (x, y, w, h) => {   // x: hamarasta suuhun, y: ylhäältä alas
    const u = x / w, v = y / h; if (u > 0.93) return savy(VARI.tera, (abs(v - 0.3) < 0.03 || abs(v - 0.62) < 0.035) ? 0 : 3.4); if (u > 0.86) return savy(VARI.tera, 1.8 + ((y + 2) % 9 === 0 ? -1 : 0));
    if (u > 0.62 && hash(floor(y / 5), 3) > u - 0.1 && v > 0.45) return VARI.veri[1];
    if (abs(u - 0.5) < 0.02 && v > 0.1 && v < 0.5) return VARI.rauta[1];   // taottu harjanne
    return savy(VARI.rauta, 2.6 + laikku(x, y, 7, 6, 15) + (v < 0.12 ? 1 : 0) - (v > 0.8 ? 0.8 : 0) - (u < 0.2 ? 0.5 : 0));
  });
  const T = [[-0.062, 1.3, 1.395, 0.026], [-0.03, 1.295, 1.405, 0.034], [0.03, 1.29, 1.41, 0.034], [0.07, 1.292, 1.418, 0.02], [0.15, 1.262, 1.44, 0.014], [0.25, 1.17, 1.47, 0.01], [0.315, 1.085, 1.49, 0.006], [0.338, 1.07, 1.5, 0.001]];
  const KA = [0, 0.12, 0.45, 0.85, 1];   // pystysuunnan jako
  const tp = (k, j, e) => { const [z, y0, y1, q] = T[k], s = KA[j], kaari = k > 5 ? 0.03 * (1 - pow(2 * s - 1, 2)) - 0.012 : 0; return { p: V(e * q * (j === 0 || j === 4 ? 0.55 : 1), lerp(y1, y0, s), z + kaari), s: a1, u: teraA.x + 0.05 + (teraA.w - 0.1) * k / 7, v: teraA.y + 0.05 + (teraA.h - 0.1) * s }; };
  for (const e of [-1, 1]) for (let k = 0; k < 7; k++) for (let j = 0; j < 4; j++) { const q = [tp(k, j, e), tp(k + 1, j, e), tp(k + 1, j + 1, e), tp(k, j + 1, e)]; if (e > 0) q.reverse(); M.nelio(...q); }
  for (let k = 0; k < 7; k++) for (const j of [0, 4]) { const q = [tp(k, j, -1), tp(k, j, 1), tp(k + 1, j, 1), tp(k + 1, j, -1)]; if (j) q.reverse(); M.nelio(...q); }
  for (let j = 0; j < 4; j++) M.nelio(tp(0, j, 1), tp(0, j, -1), tp(0, j + 1, -1), tp(0, j + 1, 1));
  return M.geometria();
}

let yhteinen = null;
export function pyovelinOsat() {
  if (yhteinen) return yhteinen;
  const geo = rakenna(), map = pyovelinPinta(), kaanteiset = NIMET.map((n) => new THREE.Matrix4().makeTranslation(-KOHTA[n].x, -KOHTA[n].y, -KOHTA[n].z));
  return yhteinen = { geo, kaanteiset, mat: new THREE.MeshLambertMaterial({ map }) };
}
// Uusi hahmo: luut sidonta-asennossa, oma materiaali osuman välähdystä varten
export function teePyovelinMalli() {
  const O = pyovelinOsat(), luut = {}, juuri = new THREE.Group();
  for (const n of NIMET) { const b = luut[n] = new THREE.Bone(), v = LUUT[n][0]; b.name = n; b.position.copy(KOHTA[n]); if (v) { b.position.sub(KOHTA[v]); luut[v].add(b); } else juuri.add(b); }
  const mat = O.mat.clone(), m = new THREE.SkinnedMesh(O.geo, mat); m.bind(new THREE.Skeleton(NIMET.map((n) => luut[n]), O.kaanteiset), new THREE.Matrix4());
  m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(V(0, 1, 0), 3.2); juuri.add(m);
  return { juuri, luut, mat, verkko: m };
}
