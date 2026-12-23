// Työpöytä: puusepän penkki. Low poly ja kaksi 64 x 64 px pikselitekstuuria samaan tyyliin kuin kivikirveessä
// (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Kansi on kaksi halkaistua tukkia: yläpinta on veistetty tasaiseksi ja kuori on jäänyt alapuolelle. Neljä harottavaa jalkaa
// tulee kannen läpi, ja niiden päät on kiilattu. Alahyllyllä on koivuhalkoja ja tuohivasu, takana teline taltoille.
// Kannella on keskeneräinen kirvesvarsi veistotukien päällä, nuija, tahko ja lastuja.
import * as THREE from 'three';
import { flatGeo, hash } from './axe.js';
import { loft, pixelTex } from './loft.js';

const PAL = {
  v: [[86, 60, 38], [122, 90, 58], [152, 116, 77], [171, 133, 91], [184, 146, 102], [200, 164, 120]],   // veistetty pinta
  j: [[58, 38, 25], [84, 57, 37], [110, 77, 50], [134, 96, 63], [156, 116, 78], [176, 136, 96]],        // jalat ja puolat
  k: [[34, 25, 20], [54, 40, 31], [78, 58, 44], [104, 78, 58], [128, 98, 74]],                          // kuori
  t: [[92, 62, 38], [140, 98, 60], [178, 134, 86], [206, 166, 114], [226, 194, 146]],                   // tuohi (sisäpinta ulospäin)
  o: [[40, 36, 34], [120, 112, 104], [178, 172, 160], [212, 206, 194], [232, 228, 218]],                // koivun kuori
  s: [[46, 48, 50], [72, 75, 78], [98, 102, 104], [126, 130, 130], [164, 167, 163]],                    // kivi
  l: [[122, 100, 68], [168, 144, 104], [202, 180, 138], [226, 208, 170], [240, 228, 198]],              // luu ja sarvi
  a: [[176, 128, 76], [208, 162, 104], [230, 192, 136], [244, 216, 168]],                               // tuore lastu
};

// Puutekstuuri: syyt kulkevat u-suuntaan, joka toistuu saumatta (64 px = 1,28 m).
// y 0-19 veistetty pinta, 20-35 jalkapuu, 36-47 kuori, 48-63 sahauspinnat (vaalea x 0-15, tumma x 16-31), x 32-63 reiän tumma
const paintWood = (put) => {
  const OKSA = [[15, 5.5], [47, 14.5]];
  for (let y = 0; y < 20; y++) for (let x = 0; x < 64; x++) {                // pitkät syyt, jotka väistävät oksankohtia, ja muutama halkeama
    let yy = y; for (const [kx, ky] of OKSA) { const dx = Math.abs(x - kx), dy = y - ky; if (dx < 8 && Math.abs(dy) < 5) yy -= Math.sign(dy) * Math.round((1 - dx / 8) * 1.6 * (1 - Math.abs(dy) / 6)); }
    const c = Math.max(0, Math.min(19, yy)), s = (x + ((hash(c, 11) * 64) | 0)) % 64, L = 20 + hash(c, 12) * 30;
    let k = [4, 3, 4, 4, 3][c % 5];
    if (c % 5 === 1 && s < L) k = 2; else if (c % 5 === 3 && s < L * 0.6) k = 5;
    if ((c === 9 || c === 17) && s < 17) k = s < 2 || s > 14 ? 1 : 0;
    for (const [kx, ky] of OKSA) { const d = Math.hypot((x - kx) / 1.5, y - ky); if (d < 0.9) k = 0; else if (d < 1.7) k = 1; else if (d < 2.4) k = 3; }
    put(x, y, PAL.v[k]);
  }
  for (let y = 0; y < 16; y++) for (let x = 0; x < 64; x++) {
    const c = y >> 1, s = (x + ((hash(c, 4) * 32) | 0)) % 32;              // pitkät vuollut kaistaleet
    let k = 2 + (c % 2); if (s === 0) k = 0; else if (s === 1) k = 5; else if (y & 1) k--;
    for (const [kx, ky] of [[22, 5], [52, 11]]) { const d = Math.hypot((x - kx) / 1.6, y - ky); if (d < 0.8) k = 0; else if (d < 1.6) k = 4; }
    put(x, 20 + y, PAL.j[k]);
  }
  for (let y = 0; y < 12; y++) for (let x = 0; x < 64; x++) {              // kaarnalaatat, raot tummat
    const r = Math.floor(y / 3), s = (x + r * 5) % 8;
    put(x, 36 + y, PAL.k[y % 3 === 2 || s === 0 ? 0 : s === 1 || y % 3 === 0 ? 3 + (hash(Math.floor((x + r * 5) / 8) % 8, r) > 0.6 ? 1 : 0) : 2]);
  }
  for (const [ox, P] of [[0, PAL.v], [16, PAL.j]]) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {   // vuosirenkaat ja kuivumishalkeama
    const d = Math.hypot(x - 7.2, y - 7.6), r = Math.round(d) % 3; let k = r === 0 ? 2 : r === 1 ? 4 : 5;
    if (d < 1) k = 1; if (d > 7.6) k = 1; if (x > 7 && Math.abs(y - 7.6 + (x - 7) * 0.4) < 0.7) k = 0;
    put(ox + x, 48 + y, P[k]);
  }
  for (let y = 48; y < 64; y++) for (let x = 32; x < 64; x++) put(x, y, PAL.k[0]);
};
// Tarvikkeet: tuohipunos x 0-31 / y 0-31, koivun kuori x 32-63 / y 0-15, kivi x 32-47 / y 16-31, luu x 48-63 / y 16-31,
// tuore puu x 0-63 / y 32-47, naru x 0-31 / y 48-63, nahka x 32-63 / y 48-63
const paintBits = (put) => {
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const cx = x >> 3, cy = y >> 3, a = x & 7, b = y & 7, over = (cx + cy) % 2, p = over ? b : a, q = over ? a : b;   // p = nauhan poikki
    let k = 3; if (p === 0) k = 4; else if (p === 7) k = 0; else if (p === 6) k = 2;
    if (p < 7 && (q === 0 || q === 7)) k = Math.max(1, k - 1);
    if (p === 3 && q > 1 && q < 5) k = 1;                                   // tuohen juovat
    put(x, y, PAL.t[k]);
  }
  for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) {
    const s = (x + (y >> 1) * 11) % 16; let k = y < 3 ? 4 : y > 11 ? 2 : 3;
    if (y % 2 === 0 && s < 4 && hash(y, 3) > 0.35) k = s === 0 ? 1 : 0;
    put(32 + x, y, PAL.o[k]);
  }
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const f = (x + y * 2) % 11; put(32 + x, 16 + y, PAL.s[x === 15 ? 4 : f === 0 ? 1 : f === 1 ? 4 : f < 6 ? 3 : 2]);
    put(48 + x, 16 + y, PAL.l[x % 5 === 0 && y % 7 < 5 ? 1 : x < 5 ? 4 : x > 12 ? 2 : 3]);
  }
  for (let y = 0; y < 16; y++) for (let x = 0; x < 64; x++) { const s = (x + (y >> 2) * 9) % 16; put(x, 32 + y, PAL.a[s === 0 ? 0 : s < 4 ? 3 : (y & 3) === 3 ? 1 : 2]); }
  for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) {
    put(x, 48 + y, PAL.t[y % 4 === 3 ? 0 : [1, 2, 4, 3][(x + (y % 4)) % 4]]);
    put(32 + x, 48 + y, PAL.k[y === 0 ? 4 : (x + y) % 9 === 0 ? 1 : 2]);
  }
};

// Suljetun kappaleen kolmiot ulospäin riippumatta siitä, kumpaan suuntaan renkaat kiertävät
export const ulos = (T) => {
  let v = 0; for (const [a, b, c] of T) { const [p, q, r] = [a.p, b.p, c.p]; v += p[0] * (q[1] * r[2] - q[2] * r[1]) - p[1] * (q[0] * r[2] - q[2] * r[0]) + p[2] * (q[0] * r[1] - q[1] * r[0]); }
  return v < 0 ? T.map(([a, b, c]) => [a, c, b]) : T;
};
// Pyöreä puu pisteiden kautta: pts [x, y, z, säde]. sivu = [v0, v1, px / m, u0], paa = [u, v, säde px]
export function puu(pts, n, sivu, paa, rot = 0, jit = 0.06, seed = 0) {
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(...[0, 1, 2].map((j) => pts[i][j] - pts[i - 1][j])));
  const rings = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], T = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const N = new THREE.Vector3(Math.abs(T.y) > 0.8 ? 1 : 0, Math.abs(T.y) > 0.8 ? 0 : 1, 0).addScaledVector(T, -(Math.abs(T.y) > 0.8 ? T.x : T.y)).normalize(), B = new THREE.Vector3().crossVectors(T, N);
    return Array.from({ length: n }, (_, k) => { const an = rot + k / n * Math.PI * 2, r = p[3] * (1 + (hash(k + 3, seed) - 0.5) * jit * 2), c = Math.cos(an) * r, s = Math.sin(an) * r; return [p[0] + N.x * c + B.x * s, p[1] + N.y * c + B.y * s, p[2] + N.z * c + B.z * s]; });
  });
  const out = loft(rings, (p, k, ri) => [(sivu[3] || 0) + len[ri] * sivu[2], sivu[0] + 0.3 + (sivu[1] - sivu[0] - 0.6) * k / n], [false, false]);
  for (const ri of [0, rings.length - 1]) {
    const c = pts[ri], uv = (k) => { const an = k / n * Math.PI * 2; return [(paa[0] + Math.cos(an) * paa[2]) / 64, 1 - (paa[1] + Math.sin(an) * paa[2]) / 64]; };
    for (let k = 0; k < n; k++) { const m = { p: c.slice(0, 3), uv: [paa[0] / 64, 1 - paa[1] / 64] }, a = { p: rings[ri][k], uv: uv(k) }, b = { p: rings[ri][(k + 1) % n], uv: uv(k + 1) }; out.push(ri ? [m, a, b] : [m, b, a]); }
  }
  return ulos(out);
}
const V = [0, 20], J = [20, 36], K = [36, 48];
const RV = [7.5, 55.5, 7], RJ = [23.5, 55.5, 7];                            // sahauspinnat

// Halkaistu tukki x-suunnassa: rinki = poikkileikkaus (z, y) kannen yläpinnasta; yläpinta tasainen, alapuoli kuorta
function halko(x0, x1, zc, w, h, y, seed, wane = 0.02) {
  const N = 6, xs = Array.from({ length: N }, (_, i) => x0 + (x1 - x0) * i / (N - 1));
  const rings = xs.map((x, i) => {
    const e = (s) => (hash(i, seed + s) - 0.5) * wane, z0 = zc - w / 2 + e(1), z1 = zc + w / 2 + e(2), b = h * (1 + e(3) * 2);
    return [[z0 + 0.012, 0], [z1 - 0.012, 0], [z1, -0.014], [z1 - 0.012, -b * 0.45], [zc + w * 0.24, -b * 0.9], [zc - w * 0.2, -b], [z0 + 0.016, -b * 0.5], [z0, -0.014]].map(([z, d]) => [x, y + d, z]);
  });
  // rengas alkaa yläpinnasta: särmät 0-1 veistettyä pintaa, viiste vaaleaa, loput kuorta
  const vs = [[0.5, 19.5], [15.5, 19.5], [36.5, 38], [38, 41], [41, 44], [41, 44], [38, 41], [16, 19.5]], out = [];
  const u = (x) => (x - x0) * 50 + seed * 9;
  for (let r = 0; r < N - 1; r++) for (let k = 0; k < 8; k++) {
    const Q = (ri, kk, v) => ({ p: rings[ri][kk % 8], uv: [u(xs[ri]) / 64, 1 - v / 64] }), [v0, v1] = vs[k];
    const a = Q(r, k, v0), b = Q(r, k + 1, v1), c = Q(r + 1, k + 1, v1), d = Q(r + 1, k, v0); out.push([a, b, c], [a, c, d]);
  }
  for (const ri of [0, N - 1]) {   // päät: puolikas vuosirenkaita, ydin yläpinnan keskellä
    const Q = (k) => { const p = rings[ri][k]; return { p, uv: [(7.5 + (p[2] - zc) / w * 14) / 64, 1 - (56 + (y - p[1]) / h * 7) / 64] }; };
    for (let k = 1; k < 7; k++) out.push(ri ? [Q(0), Q(k), Q(k + 1)] : [Q(0), Q(k + 1), Q(k)]);
  }
  return ulos(out);
}
// Suorakulmainen kappale [x, y, z] keskeltä, kulma ry; alue = [u0, v0, u1, v1] tai puun kaista (syyt pisintä sivua pitkin)
export function pala(w, h, d, [x, y, z], ry, alue, viiste = 0) {
  const c = Math.cos(ry), s = Math.sin(ry), P = [];
  for (const sy of [-1, 1]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = sy > 0 ? 1 - viiste : 1, X = a * w / 2 * q, Z = b * d / 2 * q; P.push([x + X * c + Z * s, y + sy * h / 2, z - X * s + Z * c]); }
  const F = [[4, 7, 6, 5, w, d], [0, 1, 2, 3, w, d], [3, 2, 6, 7, w, h], [1, 0, 4, 5, w, h], [2, 1, 5, 6, d, h], [0, 3, 7, 4, d, h]], out = [], [u0, v0, u1, v1] = alue;
  for (const [a, b, e, f, L, H] of F) {
    const U = Math.min(u1 - u0, L * 50), W = Math.min(v1 - v0, Math.max(2, H * 50)), q = (i, uu, vv) => ({ p: P[i], uv: [(u0 + uu) / 64, 1 - (v0 + 0.2 + vv * 0.96) / 64] });
    const o = a === 4 ? [q(a, 0, 0), q(b, 0, W), q(e, U, W), q(f, U, 0)] : [q(a, 0, W), q(b, U, W), q(e, U, 0), q(f, 0, 0)];
    out.push([o[0], o[1], o[2]], [o[0], o[2], o[3]]);
  }
  return ulos(out);
}
// Kiertynyt lastu: ohut nauha, molemmat puolet näkyvät
function lastu(x, y, z, r, ry, kierto, lev) {
  const n = 7, c = Math.cos(ry), s = Math.sin(ry), out = [], P = (i, e) => { const a = i / n * kierto, q = r * (1 - 0.45 * i / n), X = Math.sin(a) * q + (i / n) * 0.012, Y = r - Math.cos(a) * q, Z = e * lev / 2 + i / n * 0.012; return [x + X * c + Z * s, y + Y, z - X * s + Z * c]; };
  for (let i = 0; i < n; i++) {
    const q = (j, e) => ({ p: P(j, e), uv: [(i * 4 + (j - i) * 4) / 64, 1 - (33 + (e + 1) * 3 + (i % 2)) / 64] }), a = q(i, -1), b = q(i, 1), d = q(i + 1, -1), f = q(i + 1, 1);
    out.push([a, b, f], [a, f, d], [a, f, b], [a, d, f]);
  }
  return out;
}

const TOP = 0.92;
function kappaleet() {
  const W = [], B = [];
  // kansi: leveä tukinpuolikas edessä, kapeampi takana, välissä rako
  W.push(...halko(-0.8, 0.8, 0.125, 0.43, 0.125, TOP, 1), ...halko(-0.775, 0.785, -0.215, 0.23, 0.1, TOP - 0.006, 2, 0.016));
  // jalat harottavat, pää tulee kannen läpi ja on kiilattu
  const JALAT = [[-0.57, 0.17, -0.7, 0.3], [0.57, 0.17, 0.7, 0.3], [-0.56, -0.2, -0.69, -0.31], [0.56, -0.2, 0.69, -0.31]];
  JALAT.forEach(([x0, z0, x1, z1], i) => {
    const p = (t, r, k = 0) => [x0 + (x1 - x0) * t + k, TOP + 0.012 - (TOP + 0.012) * t, z0 + (z1 - z0) * t, r];
    W.push(...puu([p(0, 0.031), p(0.13, 0.034), p(0.16, 0.047), p(0.5, 0.05, i % 2 ? 0.008 : -0.006), p(0.82, 0.045), p(1, 0.04)], 7, [...J, 50, i * 13], RV, 0.3 + i, 0.07, i + 5));
    W.push(...pala(0.05, 0.006, 0.01, [x0, TOP + 0.0135, z0], 0.5 + i * 0.9, [34, 50, 60, 60]));            // kiila
  });
  const jalka = (i, y) => { const [x0, z0, x1, z1] = JALAT[i], t = 1 - y / (TOP + 0.012); return [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]; };
  // poikkipuolat jalkojen välissä ja pitkä side edessä ylhäällä
  for (const [a, b] of [[0, 2], [1, 3]]) { const y = 0.23, [ax, az] = jalka(a, y), [bx, bz] = jalka(b, y); W.push(...puu([[ax, y, az + 0.065, 0.019], [ax, y, az + 0.03, 0.026], [(ax + bx) / 2, y + 0.004, 0, 0.029], [bx, y, bz - 0.03, 0.026], [bx, y, bz - 0.065, 0.019]], 6, [...J, 50, a * 21], RV, 0.2, 0.08, a + 20)); }
  { const y = 0.6, [ax, az] = jalka(2, y), [bx, bz] = jalka(3, y); W.push(...puu([[ax - 0.07, y, az, 0.018], [ax, y, az, 0.024], [0, y + 0.01, az, 0.028], [bx, y, bz, 0.024], [bx + 0.07, y, bz, 0.018]], 6, [...J, 50, 5], RV, 0.5, 0.08, 31)); }
  // alahylly: kolme epätasaista lautaa puolien päällä
  [[-0.17, 0.15, 0.02], [0, 0.155, -0.015], [0.165, 0.14, 0.01]].forEach(([z, d, dx], i) => W.push(...pala(1.44 - i * 0.03, 0.026, d, [dx, 0.271, z], (i - 1) * 0.006, [i * 11, 20, i * 11 + 72, 35], 0.004)));
  // taltaliteline takareunassa: kaksi tukea ja reikälauta
  for (const x of [-0.5, 0.18]) W.push(...puu([[x, TOP - 0.02, -0.285, 0.018], [x, TOP + 0.15, -0.285, 0.016], [x, TOP + 0.165, -0.285, 0.012]], 6, [...J, 50, 9], RV, 0.2, 0.05, 40));
  W.push(...pala(0.8, 0.024, 0.075, [-0.16, TOP + 0.125, -0.285], 0, [3, 0, 60, 19], 0.02));
  // veistotuet ja penkin tapit
  for (const x of [-0.46, -0.02]) W.push(...pala(0.045, 0.05, 0.12, [x, TOP + 0.025, 0.12], 0.03, [20, 21, 60, 35], 0.18));
  for (const [x, z] of [[0.3, 0.27], [0.42, 0.265]]) W.push(...puu([[x, TOP - 0.01, z, 0.015], [x, TOP + 0.055, z, 0.014], [x, TOP + 0.064, z, 0.009]], 6, [...J, 50, 30], RV, 0, 0.05, 50));

  // --- tarvikkeet ---
  const A = [33, 47];   // tuore puu
  // keskeneräinen kirvesvarsi: tyvi vielä karkea, pää jo vuoltu ohueksi ja kaarevaksi
  B.push(...puu([[-0.62, TOP + 0.077, 0.13, 0.03], [-0.5, TOP + 0.077, 0.127, 0.031], [-0.34, TOP + 0.075, 0.122, 0.024], [-0.12, TOP + 0.073, 0.116, 0.021], [0.06, TOP + 0.071, 0.122, 0.021], [0.14, TOP + 0.069, 0.132, 0.026], [0.165, TOP + 0.068, 0.137, 0.02]], 6, [...A, 50, 0], [40, 40, 5], 0.5, 0.04, 60));
  // nuija: pätkä kovaa puuta ja varsi
  { const c = [0.55, TOP + 0.056, 0.02], a = 0.5, dx = Math.cos(a), dz = -Math.sin(a);
    W.push(...puu([[c[0] - dx * 0.085, c[1], c[2] - dz * 0.085, 0.05], [c[0] - dx * 0.075, c[1], c[2] - dz * 0.075, 0.056], [c[0] + dx * 0.075, c[1], c[2] + dz * 0.075, 0.056], [c[0] + dx * 0.085, c[1], c[2] + dz * 0.085, 0.05]], 8, [...J, 50, 40], RJ, 0.39, 0.02, 70));
    const h = [Math.sin(a), Math.cos(a)]; W.push(...puu([[c[0] - h[0] * 0.066, c[1] + 0.002, c[2] - h[1] * 0.066, 0.015], [c[0] + h[0] * 0.07, c[1] - 0.012, c[2] + h[1] * 0.07, 0.016], [c[0] + h[0] * 0.22, c[1] - 0.039, c[2] + h[1] * 0.22, 0.017]], 6, [...V, 50, 4], RV, 0, 0.05, 71)); }
  // tahkokivi telineen vieressä
  B.push(...pala(0.17, 0.034, 0.075, [0.42, TOP + 0.011, -0.2], 0.25, [32, 16, 47.8, 32], 0.12));
  // taltat telineessä: varsi laudan yläpuolella, terä sen alla
  [[-0.42, 0, 's'], [-0.26, 1, 'l'], [-0.1, 2, 's'], [0.06, 3, 'l']].forEach(([x, i, m]) => {
    const y = TOP + 0.137, z = -0.285, h = 0.1 + (i % 3) * 0.018, u = m === 's' ? 32 : 48;
    W.push(...puu([[x, y - 0.03, z, 0.011], [x, y + 0.012, z, 0.015], [x + 0.002, y + h * 0.6, z, 0.0185], [x + 0.003, y + h, z, 0.016], [x + 0.003, y + h + 0.008, z, 0.01]], 6, [...(i % 2 ? V : J), 50, i * 17], i % 2 ? RV : RJ, i, 0.05, 80 + i));
    B.push(...puu([[x, y - 0.012, z, 0.018], [x, y + 0.004, z, 0.018]], 6, [48.5, 56, 250, 0], [8, 56, 3], 0, 0, 0));   // narusidos
    const w = [0.02, 0.011, 0.027, 0.014][i], t = 0.007;
    B.push(...ulos(loft([[y - 0.02, 0.6, 1], [y - 0.07, 0.95, 1], [y - 0.098, 1, 0.7], [y - 0.112, 0.92, 0.12]].map(([yy, a, b]) => [[-1, 0], [-0.5, 1], [0.5, 1], [1, 0], [0.5, -1], [-0.5, -1]].map(([p, q]) => [x + p * w * a, yy, z + q * t * b])), (p) => [u + 7.9 + (p[0] - x) / w * 7.4, 17 + (y - p[1]) / 0.112 * 14])));
  });
  // lastut varren alla, kannella, hyllyllä ja maassa
  [[-0.3, 0.2, 0.026, 0.4, 5.2, 0.028], [-0.2, 0.05, 0.02, 2.2, 6, 0.024], [-0.4, 0.255, 0.019, 1.2, 5.6, 0.022], [0.12, 0.23, 0.023, 3.6, 4.6, 0.03], [-0.62, 0.24, 0.022, 5.1, 5.4, 0.026], [0.22, 0.06, 0.017, 0.9, 6.2, 0.02]].forEach(([x, z, r, ry, k, l]) => B.push(...lastu(x, TOP + 0.001, z, r, ry, k, l)));
  [[-0.42, 0.42, 0.03, 0.7, 5.3, 0.034], [-0.16, 0.38, 0.024, 2.6, 5.9, 0.028], [-0.28, 0.5, 0.022, 4.2, 5, 0.026]].forEach(([x, z, r, ry, k, l]) => B.push(...lastu(x, 0.003, z, r, ry, k, l)));
  // koivuhalot hyllyllä oikealla
  const H = 0.284;
  [[0.055, 0.052, -0.13], [0.055, 0.05, -0.015], [0.053, 0.048, 0.095], [0.146, 0.047, -0.07], [0.144, 0.045, 0.04]].forEach(([y, r, z], i) => { const e = (hash(i, 9) - 0.5) * 0.05, L = 0.21 + hash(i, 4) * 0.03;
    B.push(...puu([[0.34 - L + e, H + y, z, r * 0.98], [0.34 + e, H + y + 0.003, z, r], [0.34 + L + e, H + y, z, r * 0.96]], 7, [0, 16, 60, 0], [40, 40, 6], i, 0.05, 90 + i).map((t) => t.map((q) => ({ p: q.p, uv: q.uv[1] > 0.7 ? [0.5 + ((q.uv[0] * 64) % 32) / 64, q.uv[1]] : q.uv })))); });
  // tuohivasu vasemmalla: nelikulmainen pohja, pyöristyvä suu, vanne ja sanka
  { const cx = -0.36, cz = 0.0, R = (w, d, y, k) => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a), q = 1 / Math.max(Math.abs(c), Math.abs(s)) ** (1 - k); return [cx + c * q * w, H + y, cz + s * q * d]; });
    const S = [R(0.125, 0.105, 0.001, 0), R(0.145, 0.122, 0.09, 0.35), R(0.15, 0.128, 0.165, 0.8)], sis = [R(0.142, 0.12, 0.165, 0.8), R(0.125, 0.105, 0.105, 0.5)];
    const uv = (p, k, ri) => [(k > 4 ? 8 - k : k) * 8, 31 - (p[1] - H) / 0.165 * 24], seina = ulos(loft(S, uv, [true, false])); B.push(...seina);
    const kohti = (T, q) => T.map(([a, b, c]) => {   // kolmio kohti pistettä q
      const [u, v] = [b, c].map((o) => o.p.map((x, i) => x - a.p[i])), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      return n.reduce((w, x, i) => w + x * (q[i] - a.p[i]), 0) < 0 ? [a, c, b] : [a, b, c];
    });
    B.push(...kohti(loft([S[2], sis[0], sis[1]], (p, k, ri) => [(k > 4 ? 8 - k : k) * 8, ri * 7 + 1], [false, false]), [cx, H + 0.6, cz]));
    B.push(...kohti(sis[1].map((p, i) => { const q = sis[1][(i + 1) % 8], uv = (o) => [(20 + (o[0] - cx) * 70) / 64, 1 - (40 + (o[2] - cz) * 60) / 64], m = [cx, H + 0.122, cz]; return [{ p: m, uv: uv(m) }, { p, uv: uv(p) }, { p: q, uv: uv(q) }]; }), [cx, 9, cz]));   // vasu on täynnä lastuja
    [[-0.05, 0.02, 0.024, 1], [0.045, -0.03, 0.026, 3], [0.03, 0.05, 0.02, 5], [-0.03, -0.055, 0.02, 0.2]].forEach(([x, z, r, ry]) => B.push(...lastu(cx + x, H + 0.112, cz + z, r, ry, 5.4, 0.03)));
    const kaari = Array.from({ length: 7 }, (_, i) => { const a = i / 6 * Math.PI; return [cx - Math.cos(a) * 0.148, H + 0.14 + Math.sin(a) * 0.115, cz, 0.0085]; }); B.push(...puu(kaari, 5, [48.5, 56, 70, 0], [8, 56, 3], 0, 0, 0));
  }
  return [W, B];
}

let _g = null, _m = null;
// Kaksi verkkoa: puu ja tarvikkeet. osat = mittapiirroksen laatikot [x0, y0, z0, x1, y1, z1] (buildui.js)
export function makeWorkbench() {
  if (!_g) {
    _g = kappaleet().map(flatGeo);
    _m = [paintWood, paintBits].map((f) => { const map = pixelTex(f); map.generateMipmaps = true; map.minFilter = THREE.NearestMipmapLinearFilter; return new THREE.MeshLambertMaterial({ map }); });
  }
  const out = _g.map((g, i) => { const m = new THREE.Mesh(g, _m[i]); m.castShadow = m.receiveShadow = true; return m; });
  out[0].userData.osat = [[-0.8, 0.8, -0.09, 0.8, 0.92, 0.34], [-0.78, 0.82, -0.33, 0.785, 0.914, -0.1], [-0.72, 0.258, -0.245, 0.72, 0.284, 0.235], [-0.56, 1.033, -0.32, 0.24, 1.057, -0.25],
    ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const a = x * 0.63, b = z * 0.24; return [a - 0.05, 0, b - 0.05, a + 0.05, 0.8, b + 0.05]; })];
  out[1].userData.osat = [];
  return out;
}
