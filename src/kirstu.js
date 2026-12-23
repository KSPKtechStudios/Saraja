// Kirstu: vanha jalallinen arkku. Low poly ja kaksi 64 x 64 px pikselitekstuuria. Pikseli on joka pinnalla saman kokoinen (PX / m).
// Tervatut kulmatolpat jatkuvat jaloiksi. Edessä on koholla veistetty paneeli: kuusilehtinen ruusuke ja kolmioreunus, jollaisia
// veistettiin vanhoihin kirstuihin. Kaareva kansi on koottu viidestä viistetystä laudasta ja aukeaa takareunan nahkasaranoista.
// Rautaa ei ole: kaksi nahkahihnaa kulkee kannen yli ja napittuu sarvisalpoihin.
import * as THREE from 'three';
import { hash } from './axe.js';
import { loft, pixelTex } from './loft.js';
import { ulos, puu } from './tyopoyta.js';

const PX = 94;
const PAL = {
  v: [[58, 37, 22], [92, 61, 36], [118, 81, 48], [134, 94, 57], [147, 106, 66], [170, 127, 82]],      // vanha hunajanruskea lauta
  j: [[30, 20, 15], [46, 30, 21], [61, 41, 28], [73, 50, 34], [85, 59, 40], [108, 77, 53]],           // tervattu tolppa ja vanne
  n: [[30, 17, 12], [56, 32, 20], [80, 47, 29], [98, 60, 37], [134, 92, 58]],                         // nahka
  l: [[122, 100, 68], [168, 144, 104], [202, 180, 138], [226, 208, 170], [240, 228, 198]],            // sarvi
  o: [[66, 48, 30], [104, 80, 50], [138, 110, 72], [166, 138, 96]],                                   // naru
};
// Laudat: y 0-15 ja 16-31 vanha lauta, 32-47 ja 48-63 tervattu puu. Syyt u-suuntaan (toistuu), reunoissa valmiiksi valo ja varjo.
const paintLauta = (put) => {
  const lauta = (y0, P, oksa, s0) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 64; x++) {
      let yy = y + Math.sin((x / 64) * Math.PI * 2 + s0) * 0.8;             // syyt aaltoilevat loivasti
      const dx = x - oksa[0], dy = y - oksa[1], d = Math.hypot(dx / 1.35, dy); if (Math.abs(dx) < 11 && dy) yy -= Math.sign(dy) * (1 - Math.abs(dx) / 11) ** 2 * 2.4;
      const c = Math.max(0, Math.min(15, Math.round(yy))), s = (x + ((hash(c, s0) * 64) | 0)) % 64;
      let k = 3 + (hash(c, s0 + 2) > 0.55 ? 1 : 0); if (c % 3 === 1 && s < 24 + hash(c, s0 + 1) * 26) k--;
      if (d < 0.8) k = 0; else if (d < 1.7) k = 1; else if (d < 2.5) k = 2;
      if (y === 0) k = 5; else if (y === 15) k = 1; else if (y === 14) k = Math.max(1, k - 1);
      put(x, y0 + y, P[k]);
    }
  };
  lauta(0, PAL.v, [41, 9], 3); lauta(16, PAL.v, [14, 6], 14); lauta(32, PAL.j, [50, 8], 25); lauta(48, PAL.j, [-40, 8], 36);
};
// Tarvikkeet: veistetyn paneelin puolikas x 0-33 / y 0-27 (peilataan keskeltä x = 0), nahka x 40-55 / y 0-31, sarvi x 56-63 / y 0-15,
// naru x 56-63 / y 16-31, päätypuu x 0-15 / y 32-47
const paintTarve = (put) => {
  const V = Array.from({ length: 28 }, () => new Float32Array(34).fill(0)), W = 34, H = 28;   // syvyys: 1 = lovi
  const cy = 13.5, R = 9.4;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x + 0.5, Y = y - cy, r = Math.hypot(X, Y); let v = 0;
    if (Math.abs(r - 11) < 0.55) v = 1;
    for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3, p = X * Math.cos(a) + Y * Math.sin(a), q = Math.abs(-X * Math.sin(a) + Y * Math.cos(a)); if (p > 1.6 && p < R && q < 1.75 * Math.sin(Math.PI * (p - 1) / (R - 1)) ** 0.7) v = 1; }   // terälehdet
    if (y > 1 && y < 5 && x < 32) v = Math.abs((x + 0.5) % 6 - 3) < (y - 1) * 0.95 ? 1 : 0;
    if (y > 22 && y < 26 && x < 32) v = Math.abs((x + 0.5) % 6 - 3) < (26 - y) * 0.95 ? 1 : 0;
    if (x === 16 && y > 6 && y < 21) v = 1;                                  // pystyura ruusukkeen vierellä
    V[y][x] = v;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = V[y][x], ylh = y ? V[y - 1][x] : 0, al = y < H - 1 ? V[y + 1][x] : 0, s = (x + ((hash(y, 5) * 40) | 0)) % 34;
    let k = 3 + (hash(y, 8) > 0.55 ? 1 : 0); if (y % 3 === 1 && s < 14) k--;
    if (v) k = ylh ? 1 : 0; else if (ylh) k = 5; else if (al) k = 4;     // loven yläreuna varjossa, alareunaan osuu valo
    if (y === 0) k = 5; if (y === H - 1 || x === W - 1) k = 1;
    put(x, y, PAL.v[k]);
  }
  for (let y = 0; y < 32; y++) for (let x = 0; x < 16; x++) {
    const e = x === 0 || x === 15, om = (x === 2 || x === 13) && y % 4 < 2, keski = Math.abs(x - 7.5) + Math.abs((y % 8) - 3.5);
    put(40 + x, y, PAL.n[e ? 0 : om ? 4 : keski < 1.2 ? 0 : keski < 2.2 ? 1 : x < 5 ? 3 : x > 11 ? 1 : 2]);
    if (x < 8) { if (y < 16) put(56 + x, y, PAL.l[x === 0 ? 1 : x < 4 ? 4 : x > 6 ? 2 : 3]); else put(56 + x, y, PAL.o[y % 4 === 3 ? 0 : [1, 2, 3, 2][(x + y) % 4]]); }
  }
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5), r = Math.round(d) % 3; put(x, 32 + y, PAL.v[d > 6.6 ? 1 : r === 0 ? 3 : r === 1 ? 4 : 5]); }
};

// Viistetty lauta pituus x, korkeus y, paksuus z. v0 = laudan kaista tekstuurissa, u0 = alkukohta
function lauta(L, H, D, [x, y, z], v0, u0, { pysty = false, ry = 0, c = 0.006 } = {}) {
  const h = H / 2, d = D / 2, prof = (i) => [[-h + i, d - c], [-h + c, d - i], [h - c, d - i], [h - i, d - c], [h - i, -d + c], [h - c, -d + i], [-h + c, -d + i], [-h + i, -d + c]];
  const VV = [[15.5, 14.5], [14.5, 1.2], [0.2, 0.8], [2, 4], [0.2, 0.8], [1.2, 14.5], [14.5, 15.5], [12, 14]], xs = [-L / 2, -L / 2 + c, L / 2 - c, L / 2];
  const R = xs.map((X, i) => prof(i === 0 || i === 3 ? c : 0).map(([b, e]) => [X, b, e])), T = [], sv = Math.min(1, H * PX / 16);
  const U = (X) => (u0 + (X + L / 2) * PX) / 64, W = (v) => 1 - (v0 + (v > 13 ? v : v * sv)) / 64;
  for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) { const [a, b] = VV[k], n = (k + 1) % 8, q = (i, j, v) => ({ p: R[i][j], uv: [U(xs[i]), W(v)] }); T.push([q(r, k, a), q(r, n, b), q(r + 1, n, b)], [q(r, k, a), q(r + 1, n, b), q(r + 1, k, a)]); }
  for (const i of [0, 3]) for (let k = 1; k < 7; k++) T.push([0, k, k + 1].map((j) => ({ p: R[i][j], uv: [(u0 + R[i][j][2] * PX) / 64, 1 - (v0 + 8 - R[i][j][1] / h * 5) / 64] })));
  const cs = Math.cos(ry), sn = Math.sin(ry);
  // päiden viuhkat kiertävät eri suuntiin, joten suunta tarkistetaan kolmio kerrallaan (kappale on kupera)
  return T.map(([a, b, e]) => { const u = b.p.map((v, i) => v - a.p[i]), w = e.p.map((v, i) => v - a.p[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; return n[0] * a.p[0] + n[1] * a.p[1] + n[2] * a.p[2] < 0 ? [a, e, b] : [a, b, e]; })
    .map((t) => t.map((q) => { let [X, Y, Z] = q.p; if (pysty) [X, Y] = [-Y, X]; return { p: [x + X * cs + Z * sn, y + Y, z - X * sn + Z * cs], uv: q.uv }; }));
}
// Nahkahihna polkua [z, y] pitkin, leveys w, kohdassa x. karki = pää suippenee
function hihna(P, w, x, karki = false) {
  const T = [], n = P.length, len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const R = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]), nz = -(b[1] - a[1]) / d * 0.007, ny = (b[0] - a[0]) / d * 0.007, q = karki && i === n - 1 ? 0.35 : 1; return [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([s, o]) => [x + s * w / 2 * q, p[1] + o * ny, p[0] + o * nz]); });
  const UU = [[40.3, 55.7], [55.2, 55.8], [55.7, 40.3], [40.2, 40.8]];
  for (let i = 0; i < n - 1; i++) { const va = (len[i] * PX) % 24, vb = va + (len[i + 1] - len[i]) * PX; for (let k = 0; k < 4; k++) { const q = (r, j, u, v) => ({ p: R[r][j], uv: [u / 64, 1 - Math.min(31.8, v + 0.1) / 64] }), m = (k + 1) % 4, [ua, ub] = UU[k]; T.push([q(i, k, ua, va), q(i, m, ub, va), q(i + 1, m, ub, vb)], [q(i, k, ua, va), q(i + 1, m, ub, vb), q(i + 1, k, ua, vb)]); } }
  for (const i of [0, n - 1]) { const q = (j) => ({ p: R[i][j], uv: [(41 + j) / 64, 1 - 2 / 64] }); T.push(...(i ? [[q(0), q(1), q(2)], [q(0), q(2), q(3)]] : [[q(0), q(2), q(1)], [q(0), q(3), q(2)]])); }
  return ulos(T);
}
const SARVI = [2, 9, 50, 57], PAATY = [7.5, 40, 6.5];
const salpa = (x, y, z) => puu([[x - 0.05, y - 0.004, z - 0.008, 0.006], [x - 0.03, y, z, 0.0125], [x, y + 0.002, z + 0.002, 0.014], [x + 0.03, y, z, 0.012], [x + 0.054, y - 0.006, z - 0.01, 0.005]], 7, SARVI, [59, 6, 2], 0.2, 0.04, 8);

const Y0 = 0.452, ZT = -0.285, HW = 0.305, HK = 0.17, HX = 0.245;   // kannen sauma, saranan z, kannen puolisyvyys ja korkeus, hihnojen x
function runko() {
  const A = [], B = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    A.push(...lauta(0.462, 0.085, 0.062, [sx * 0.447, 0.231, sz * 0.256], 32 + (sx * sz > 0 ? 16 : 0), 7 + sx * 9 + sz * 5, { pysty: true, c: 0.009 }));
    for (const y of [0.155, 0.41]) B.push(...puu([[sx * 0.447, y, sz * 0.28, 0.0135], [sx * 0.447, y, sz * 0.291, 0.0125], [sx * 0.447, y, sz * 0.295, 0.008]], 7, [33, 46, 0, 3], [7.5, 40, 6], 0.3, 0.03, 3));
    // kaarevat kulmatuet jalkojen juuressa
    if (sz > 0) { const K = [[0, 0], [0.105, 0], [0.066, -0.013], [0.034, -0.032], [0.013, -0.06], [0, -0.09]], r = (z) => K.map(([a, b]) => [sx * (0.405 - a), 0.118 + b, z]); A.push(...ulos(loft([r(0.247), r(0.27)], (p) => [p[0] * PX + 40, 40 - (p[1] - 0.09) * 60]))); }
  }
  for (const sz of [-1, 1]) for (const [y, h, v, u] of [[0.186, 0.146, 0, 9], [0.36, 0.198, 16, 40]]) A.push(...lauta(0.82, h, 0.034, [0, y, sz * 0.248], v, u + sz * 7));
  for (const sx of [-1, 1]) {
    for (const [y, h, v, u] of [[0.186, 0.146, 16, 22], [0.36, 0.198, 0, 50]]) A.push(...lauta(0.47, h, 0.032, [sx * 0.45, y, 0], v, u + sx * 6, { ry: Math.PI / 2 }));
    A.push(...lauta(0.452, 0.046, 0.026, [sx * 0.472, 0.136, 0], 48, 12, { ry: Math.PI / 2 }));
    // narukahva kahden tapin välissä
    for (const z of [-0.095, 0.095]) A.push(...lauta(0.05, 0.046, 0.028, [sx * 0.476, 0.36, z], 48, 30, { ry: Math.PI / 2, c: 0.008 }));
    B.push(...puu([[0.484, 0.36, -0.108], [0.5, 0.352, -0.088], [0.51, 0.318, -0.06], [0.514, 0.298, -0.02], [0.514, 0.298, 0.02], [0.51, 0.318, 0.06], [0.5, 0.352, 0.088], [0.484, 0.36, 0.108]].map(([x, y, z]) => [sx * x, y, z, 0.0125]), 6, [17, 31, PX, 0], [60, 24, 2], 0.2, 0, 0).map((t) => { const m = Math.min(...t.map((q) => q.uv[0])); return t.map((q) => ({ p: q.p, uv: [56.3 / 64 + Math.min(7 / 64, q.uv[0] - m), q.uv[1]] })); }));   // naru on tekstuurissa vain 8 px leveä
  }
  A.push(...lauta(0.87, 0.47, 0.022, [0, 0, 0], 32, 30).map((t) => t.map((q) => ({ p: [q.p[0], 0.122 + q.p[2], q.p[1]], uv: q.uv })).reverse()));
  // koholla oleva veistetty paneeli: reunaviiste ja peilattu kuva
  { const w = 0.36, y0 = 0.148, y1 = 0.445, z = 0.264, c = 0.008, q = (x, y, d) => ({ p: [x, y, d], uv: [Math.min(33.8, Math.abs(x) / w * 34) / 64, 1 - (y1 - y) / (y1 - y0) * 27.9 / 64] }), nel = (a, b, e, f) => B.push([a, b, e], [a, e, f]);
    for (const s of [-1, 1]) { const a = q(0, y0 + c, z + c), b = q(s * (w - c), y0 + c, z + c), e = q(s * (w - c), y1 - c, z + c), f = q(0, y1 - c, z + c); s > 0 ? nel(a, b, e, f) : nel(b, a, f, e); }
    const O = [[-w, y0], [w, y0], [w, y1], [-w, y1]], I = [[-w + c, y0 + c], [w - c, y0 + c], [w - c, y1 - c], [-w + c, y1 - c]];
    O.forEach((p, i) => { const j = (i + 1) % 4; nel(q(...p, z), q(...O[j], z), q(...I[j], z + c), q(...I[i], z + c)); }); }
  for (const s of [-1, 1]) {
    B.push(...salpa(s * HX, 0.372, 0.302), ...hihna([[-0.27, 0.33], [-0.27, 0.4], [-0.272, 0.462], [-0.284, 0.478]].map(([z, y]) => [z, y]), 0.08, s * HX));   // salpa edessä, saranan alaosa takana
  }
  return [A, B];
}
const piste = (a, sy, kk) => [-ZT - Math.cos(a) * sy, 0.012 + Math.sin(a) ** 0.85 * kk];
// Kaareva levy x0-x1: ulko- ja sisäpinnan pisteet samassa järjestyksessä, v = ulkopinnan rivit pisteille
function kuori(x0, x1, ulko, sisa, v, u0, sv) {
  const T = [], n = ulko.length - 1, q = (x, p, vv) => ({ p: [x, p[1], p[0]], uv: [(u0 + (x - x0) * PX) / 64, 1 - vv / 64] }), nel = (a, b, c, d) => T.push([a, b, c], [a, c, d]);
  for (let i = 0; i < n; i++) {
    const [va, vb] = v(i); nel(q(x0, ulko[i], va), q(x1, ulko[i], va), q(x1, ulko[i + 1], vb), q(x0, ulko[i + 1], vb));
    const a = sv + 1.5 + (i % 4) * 3.2; nel(q(x0, sisa[i], a), q(x0, sisa[i + 1], a + 3.2), q(x1, sisa[i + 1], a + 3.2), q(x1, sisa[i], a));
    for (const f of [0, 1]) { const x = f ? x1 : x0, r = (p, vv) => ({ p: [x, p[1], p[0]], uv: [(u0 + i * 3) / 64, 1 - vv / 64] }), P = [r(ulko[i], sv + 1), r(ulko[i + 1], sv + 1), r(sisa[i + 1], sv + 5), r(sisa[i], sv + 5)]; nel(...(f ? P.reverse() : P)); }
  }
  for (const i of [0, n]) { const P = [q(x0, ulko[i], sv + 2), q(x0, sisa[i], sv + 4), q(x1, sisa[i], sv + 4), q(x1, ulko[i], sv + 2)]; nel(...(i ? P.reverse() : P)); }
  return ulos(T);
}
function kansi() {
  const A = [], B = [], N = 5, U = [], S = [], vv = [];
  for (let j = 0; j < N; j++) { const a = Math.PI * j / N, b = Math.PI / N; for (const [t, l] of [[0, 1], [0.05, 0], [0.5, 0], [0.95, 0]]) { U.push(piste(a + b * t, HW - l * 0.007, HK - l * 0.007)); S.push(piste(a + b * t, HW - 0.032, HK - 0.032)); } const o = j % 2 ? 16 : 0; vv.push([o + 15.8, o + 15], [o + 15, o + 8], [o + 8, o + 0.9], [o + 0.8, o + 0.2]); }
  U.push(piste(Math.PI, HW - 0.007, HK - 0.007)); S.push(piste(Math.PI, HW - 0.032, HK - 0.032));
  // laudat yksi kerrallaan, jotta syyt alkavat eri kohdista
  for (let j = 0; j < N; j++) A.push(...kuori(-0.485, 0.485, U.slice(j * 4, j * 4 + 5), S.slice(j * 4, j * 4 + 5), (i) => vv[j * 4 + i], [5, 33, 48, 20, 60][j], 32));
  // tervatut päätyvanteet ja umpipäädyt
  const n = 10, K = (o) => Array.from({ length: n + 1 }, (_, i) => piste(Math.PI * i / n, HW + o, HK + o));
  for (const s of [-1, 1]) {
    A.push(...kuori(s * 0.492 - 0.026, s * 0.492 + 0.026, K(0.011), K(-0.04), (i) => [32.3 + (i % 3) * 5, 37.3 + (i % 3) * 5], 12, 48));
    const E = K(-0.034), r = (x) => E.map(([z, y]) => [x, y, z]); A.push(...ulos(loft([r(s * 0.468), r(s * 0.494)], (p) => [p[2] * PX + 4, 15.5 - (p[1] - 0.012) / HK * 15])));
    // hihna takasaumasta kannen yli etulaidan salvalle
    const H = K(0.002).map((p) => [p[0], p[1]]); B.push(...hihna([...H, [-ZT + 0.299, -0.03], [-ZT + 0.287, -0.115], [-ZT + 0.281, -0.165]], 0.066, s * HX, true));
  }
  return [A, B];
}
// Geometria ja kevyt valmis varjostus: lattian rajassa, kannen alla ja sisällä tummempaa
function geo(T, varjo) {
  const pos = [], uv = [], col = [];
  for (const t of T) for (const q of t) { pos.push(...q.p); uv.push(...q.uv); const s = varjo(...q.p); col.push(s, s, s); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals(); return g;
}
const r01 = (x) => Math.min(1, Math.max(0, x));

let _g = null, _m = null;
// Runko ja kansi erikseen: kansi on ryhmässä 'kansi', joka kiertyy takareunasta (rotation.x negatiivinen = auki)
export function makeChest() {
  if (!_g) {
    const sis = (x, z) => Math.abs(x) < 0.437 && Math.abs(z) < 0.234;
    _g = [runko().map((T) => geo(T, (x, y, z) => (sis(x, z) ? 0.5 + 0.35 * r01((y - 0.13) / 0.33) : (0.66 + 0.34 * r01(y / 0.16)) * (1 - 0.28 * r01((y - 0.4) / 0.06))))),
      kansi().map((T) => geo(T, (x, y, z) => (Math.abs(x) < 0.47 && Math.hypot((z + ZT) / (HW - 0.02), Math.max(0, y) / (HK - 0.018)) < 1 && y > 0.013 ? 0.62 : 0.9 + 0.1 * r01(y / 0.12))))];
    _m = [paintLauta, paintTarve].map((f) => { const map = pixelTex(f); map.generateMipmaps = true; map.minFilter = THREE.NearestMipmapLinearFilter; return new THREE.MeshLambertMaterial({ map, vertexColors: true }); });
  }
  const [a, b] = _g.map((G) => G.map((g, i) => { const m = new THREE.Mesh(g, _m[i]); m.castShadow = m.receiveShadow = true; m.userData.osat = []; return m; }));
  a[0].userData.osat = [[-0.405, 0.113, -0.265, 0.405, 0.459, 0.265], [-0.36, 0.148, 0.264, 0.36, 0.445, 0.272], ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => [x * 0.447 - 0.0425, 0, z * 0.256 - 0.031, x * 0.447 + 0.0425, 0.462, z * 0.256 + 0.031])];
  b[0].userData.osat = [[-0.518, 0.012, -0.025, 0.518, 0.19, 0.6]];
  const k = new THREE.Group(); k.name = 'kansi'; k.position.set(0, Y0, ZT); k.add(...b);
  return [...a, k];
}
