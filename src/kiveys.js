// Kiveys: litteitä liuskekiviä sovitettuna toistensa lomaan, välissä multaa ja sammalta. Low poly, 50 px / m.
//
// Kivet ovat pisteiden (SIEMENET) ympärille rajautuvia monikulmioita. Sekä malli että tekstuuri lasketaan samoista pisteistä, joten
// maalatut reunat osuvat särmiin. Kaksi eri ladontaa ja peilaukset paikan mukaan, kuten lankkulattiassa.
import * as THREE from 'three';
import { flatGeo, hash } from './axe.js';
import { canvasTex } from './textures.js';

const TW = 256, TH = 192, RAKO = 0.02;   // rako = puolet kivien välistä (m)
export const KIVI = [[44, 45, 44], [68, 68, 65], [92, 92, 87], [112, 111, 104], [131, 129, 120], [152, 149, 138], [176, 172, 159]];
const LAMMIN = [[48, 43, 38], [76, 68, 59], [102, 92, 80], [122, 111, 97], [141, 130, 114], [161, 149, 131], [182, 170, 151]];   // osa kivistä on ruskeampia
export const MULTA = [[36, 31, 24], [50, 43, 32]];
export const SAMMAL = [[52, 64, 30], [74, 88, 40], [98, 112, 52]];
const JAKALA = [[124, 128, 92], [148, 150, 112]];
// kivien keskipisteet pikseleinä (2 cm), n = sivu
const LADONTA = [
  { ox: 0, oy: 0, n: 100, s: [[17, 14], [52, 10], [85, 18], [10, 45], [40, 37], [70, 45], [94, 55], [22, 73], [53, 68], [80, 82], [40, 95], [9, 95]] },
  { ox: 128, oy: 0, n: 100, s: [[10, 20], [35, 12], [68, 16], [93, 10], [22, 50], [52, 42], [84, 42], [8, 80], [38, 78], [66, 70], [92, 76], [60, 97]] },
  { ox: 0, oy: 130, n: 50, s: [[13, 12], [38, 15], [10, 38], [33, 41]] },
  { ox: 128, oy: 130, n: 50, s: [[20, 9], [45, 14], [9, 32], [33, 36]] },
];
const h = (a, b) => hash(a, b);
// ruudun reunalla kivi jatkuu naapuriruutuun, joten siihen ei tule saumaa eikä viistoa
const reuna = (p, q, L) => [0, 1].some((j) => p[j] < 0.001 && q[j] < 0.001 || p[j] > L[j] - 0.001 && q[j] > L[j] - 0.001);

// kiven monikulmio: ruutu leikattuna jokaisen naapurin puolivälistä, rako pois joka sivulta (metreinä, origo ruudun kulmassa)
// D.k > 1 litistää kivet mataliksi ja leveiksi (muuri)
export function kiviKulmat(D, i) {
  const L = D.n / 50, M = (D.m || D.n) / 50, [ax, ay] = D.s[i]; let R = [[0, 0], [L, 0], [L, M], [0, M]];
  const leikkaa = (nx, ny, d) => {   // pidetään puoli, jolla n·p <= d
    const U = [];
    R.forEach((p, k) => {
      const q = R[(k + 1) % R.length], a = nx * p[0] + ny * p[1] - d, b = nx * q[0] + ny * q[1] - d;
      if (a <= 0) U.push(p); if (a < 0 !== b < 0 && a !== b) { const t = a / (a - b); U.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
    R = U;
  };
  D.s.forEach(([bx, by], j) => { if (j === i) return; const dx = bx - ax, dy = (by - ay) * (D.k || 1), l = Math.hypot(dx, dy); leikkaa(dx / l, dy / l, ((ax + bx) / 2 * dx + (ay + by) / 2 * dy) / l / 50 - RAKO); });
  return R.filter((p, k) => { const q = R[(k + 1) % R.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05; });   // aivan lyhyet särmät pois
}
const KIVET = LADONTA.map((D) => D.s.map((_, i) => kiviKulmat(D, i)));

// Maalaa yhden ladonnan kivet; v = siemen, joka valitsee sävyt
export function maalaaKivet(put, D, kulmat, v) {
  const omat = kulmat.map((R, i) => ({ R, V: h(i, 11 + v) > 0.66 ? LAMMIN : KIVI, t: 3 + Math.round(h(i, 21 + v) * 1.4), k: h(i, 31 + v) * 6.28 }));
  for (let y = 0; y < (D.m || D.n); y++) for (let x = 0; x < D.n; x++) {
    const px = (x + 0.5) / 50, py = (y + 0.5) / 50; let c = null;
    omat.forEach((K, i) => {
      let e = Infinity, nx = 0, ny = 0;   // etäisyys lähimpään reunaan ja sen suunta ulospäin
      K.R.forEach((p, k) => { const q = K.R[(k + 1) % K.R.length]; if (reuna(p, q, [D.n / 50, (D.m || D.n) / 50]) && px > 0 && py > 0) return; const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ax = (q[1] - p[1]) / l, ay = -(q[0] - p[0]) / l, d = -((px - p[0]) * ax + (py - p[1]) * ay); if (d < e) { e = d; nx = ax; ny = ay; } });
      if (e < -RAKO) return;   // kiven väri jatkuu raon puoliväliin, joten särmä pysyy suorana eikä multa näy kiven päällä
      // liuskeen porrastus: kaksi matalaa tasoa, joiden raja kulkee kiven poikki
      const u = (px - D.s[i][0] / 50) * Math.cos(K.k) + (py - D.s[i][1] / 50) * Math.sin(K.k), w = -(px - D.s[i][0] / 50) * Math.sin(K.k) + (py - D.s[i][1] / 50) * Math.cos(K.k);
      const raja = 0.09 + 0.03 * Math.round(2 * Math.sin(w * 13 + i)) / 2, taso = u > raja ? 1 : 0;
      let s = K.t - taso; if (Math.abs(u - raja) < 0.011) s = K.t - 2; else if (u < raja && raja - u < 0.03) s = K.t + 1;
      if (e < 0.036) s = nx + ny < -0.3 ? K.t + 2 : nx + ny > 0.3 ? K.t - 2 : K.t - 1;   // valo ylhäältä vasemmalta
      else { const a = h(x >> 1, (y >> 1) * 3 + v * 97), b = h(x >> 3, (y >> 2) + 40 + v); if (b > 0.7 && a > 0.55) s--; else if (b < 0.3 && a > 0.72) s++; }
      c = K.V[Math.max(0, Math.min(6, s))];
      const jx = D.s[i][0] / 50 - Math.cos(K.k) * 0.12, jy = D.s[i][1] / 50 - Math.sin(K.k) * 0.12, jd = Math.hypot(px - jx, (py - jy) * 1.2);   // jäkälälaikku joka kolmannessa kivessä
      if (i % 3 === v % 3 && e > 0.03 && jd < 0.075 && h(x, y * 7 + v) > jd * 9) c = JAKALA[h(x, y + 9) > 0.6 ? 1 : 0];
    });
    c ||= KIVI[1];
    put(D.ox + x, D.oy + y, c);
  }
}
function maalaa(put) {
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) put(x, y, MULTA[0]);
  LADONTA.forEach((D, v) => maalaaKivet(put, D, KIVET[v], v));
  for (let y = 0; y < 60; y++) for (let x = 0; x < 72; x++) {   // kivien väli: multaa ja sammalta
    const m = h(x >> 2, (y >> 2) + 60), p = h(x, y * 5 + 3); put(54 + x, 130 + y, m > 0.4 ? SAMMAL[p > 0.8 ? 2 : p > 0.35 ? 1 : 0] : MULTA[p > 0.7 ? 1 : 0]);
  }
  // syrjä 100-109: kivien sivut kahtena kerroksena, 110-127: yksivärinen kiven kylki
  for (let x = 0; x < TW; x++) for (let y = 100; y < 128; y++) {
    if (y >= 110) { put(x, y, KIVI[y < 112 ? 5 : (x + y * 3) % 11 < 4 ? 2 : 3]); continue; }
    const r = y < 106 ? 0 : 1, xx = (x + r * 9) % 128, L = r ? [0, 11, 34, 43, 69, 97, 106, 128] : [0, 23, 38, 66, 81, 110, 128], k = L.findIndex((a) => a > xx) - 1, a = xx - L[k], b = L[k + 1] - xx, j = y - 100 - r * 6, ali = r ? 3 : 5;
    put(x, y, j === ali || a === 0 || (a === 1 || b === 1) && j === 0 ? MULTA[0] : (h(k, r + 5) > 0.85 ? LAMMIN : KIVI)[j === 0 ? 5 : b === 1 || j === ali - 1 ? 2 : 3 + (h(k, r) > 0.5 ? 1 : 0)]);
  }
}
const P = (p, u, w) => ({ p, uv: [u / TW, 1 - w / TH] });
function geo(v) {
  const D = LADONTA[v], A = D.n / 100, T = [], ala = 0.172, px = (m) => Math.max(0.4, Math.min(D.n - 0.6, m * 50));
  KIVET[v].forEach((R, i) => {   // kivet hieman eri korkeudella ja kallellaan
    const cx = D.s[i][0] / 50, cy = D.s[i][1] / 50, y0 = 0.196 - h(i, 41 + v) * 0.008, kx = (h(i, 42 + v) - 0.5) * 0.02, ky = (h(i, 43 + v) - 0.5) * 0.02;
    const Y = (p) => Math.min(0.2, y0 + (p[0] - cx) * kx + (p[1] - cy) * ky), sis = (p) => { const l = Math.hypot(p[0] - cx, p[1] - cy); const L = A * 2; return [0, 1].map((j) => p[j] < 0.001 || p[j] > L - 0.001 ? p[j] : p[j] - (p[j] - (j ? cy : cx)) / l * 0.012); };
    const Q = R.map((p) => { const q = sis(p); return P([q[0] - A, Y(q), q[1] - A], D.ox + px(q[0]), D.oy + px(q[1])); }), K = [];
    for (let k = 1; k < Q.length - 1; k++) K.push([Q[0], Q[k + 1], Q[k]]);
    Q.forEach((q, k) => {   // kyljet omalta kaistaltaan, ylin rivi vaalea särmä
      const n = (k + 1) % Q.length, l = Math.hypot(R[n][0] - R[k][0], R[n][1] - R[k][1]) * 50, u = D.ox + 4 + h(i, k) * 50, al = (p, x) => P([p[0] - A, ala - 0.002, p[1] - A], x, 116), yl = (a, x) => P(a.p, x, 112.2);
      const a = yl(q, u), b = yl(Q[n], u + l), c = al(R[n], u + l), d = al(R[k], u); K.push([a, b, c], [a, c, d]);
    });
    T.push(...K);
  });
  // pohja: multa kivien välissä ja ladotut syrjät
  const a = A - 0.003, M = (x, z) => P([x, ala, z], 55 + (x + A) * 34, 131 + (z + A) * 28);
  const t = [M(-a, -a), M(-a, a), M(a, a), M(a, -a)]; T.push([t[0], t[1], t[2]], [t[0], t[2], t[3]]);
  for (const [x0, z0, x1, z1] of [[-a, a, a, a], [a, a, a, -a], [a, -a, -a, -a], [-a, -a, -a, a]]) {
    const w = 2 * a * 50, q = [P([x0, 0, z0], D.ox, 109.8), P([x1, 0, z1], D.ox + w, 109.8), P([x1, ala, z1], D.ox + w, 100.2), P([x0, ala, z0], D.ox, 100.2)]; T.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]);
  }
  // alapinta: samat kivet alta katsottuna, välit hieman syvemmällä (ohje 552)
  const b = [M(-a, -a), M(a, -a), M(a, a), M(-a, a)].map((q) => ({ ...q, p: [q.p[0], 0.01, q.p[2]] })); T.push([b[0], b[1], b[2]], [b[0], b[2], b[3]]);
  KIVET[v].forEach((R) => {
    const Q = R.map((p) => P([p[0] - A, 0, p[1] - A], D.ox + px(p[0]), D.oy + px(p[1])));
    for (let k = 1; k < Q.length - 1; k++) T.push([Q[0], Q[k], Q[k + 1]]);
    Q.forEach((q, k) => { const n = Q[(k + 1) % Q.length], U = (s, y) => ({ ...s, p: [s.p[0], y, s.p[2]] }); if (!reuna(R[k], R[(k + 1) % R.length], [2 * A, 2 * A])) T.push([U(q, 0.01), U(n, 0.01), n], [U(q, 0.01), n, q]); });
  });
  return flatGeo(T);
}
let _g = null, _m = null;
// sivu = 2 tai 1 m
export function makeKiveys(sivu = 2) {
  if (!_g) {
    _g = { 2: [geo(0), geo(1)], 1: [geo(2), geo(3)] };
    const map = canvasTex(TW, TH, (g) => { const im = g.createImageData(TW, TH); maalaa((x, y, c) => { const i = (y * TW + x) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255; }); g.putImageData(im, 0, 0); });
    _m = new THREE.MeshLambertMaterial({ map });
  }
  const m = new THREE.Mesh(_g[sivu][0], _m), A = sivu / 2; m.castShadow = m.receiveShadow = true; m.name = 'kiveys'; m.userData.muodot = _g[sivu]; m.userData.osat = [[-A, 0, -A, A, 0.2, A]];
  return m;
}
export function asetaKiveys(o, x, y, z) {
  const m = o.getObjectByName('kiveys'), k = (i) => hash(Math.round(x * 4) + i * 131, Math.round(z * 4) + Math.round(y) * 57) > 0.5; m.geometry = m.userData.muodot[k(6) ? 1 : 0]; m.scale.set(k(7) ? 1 : -1, 1, k(8) ? 1 : -1);
}
