// Portaat: samaa puuta kuin pylväs ja orsi, mutta veistettyä lankkua eikä pyöreää runkoa. Kaksi leveää sivulankkua, joihin on
// kaiverrettu puukolla siksak, ja niiden läpi tapitetut paksut askelmat. Askelmat ovat kuluneet keskeltä kuopalle, ja yksi on
// vaihdettu uudempaan. Low poly ja yksi 64 x 64 px pikselitekstuuri, 50 px / m.
import * as THREE from 'three';
import { flatGeo, hash } from './axe.js';
import { loft, pixelTex } from './loft.js';
import { ulos } from './tyopoyta.js';
import { PAL } from './tolppa.js';

const PX = 50, X0 = 0.86, X1 = 0.93, YLA = 1.31, KORK = 0.43, UUSI = 4;   // sivulankun sisä- ja ulkopinta, yläreunan linja y = z + YLA, pystykorkeus
const V = PAL.v, U = [[150, 112, 70], [186, 146, 98], [206, 168, 118], [222, 188, 140]];   // U = uudempi lauta
// Rivit: sivulankku 0-15, askelman pää 16-29, askelman kulunut keskiosa 30-43, reunat 44-51, päätypuu 52-63 (x 0-11),
// kiila x 12-19, uudempi askelma x 24-63
function maalaa(put) {
  const syy = (c, x, s) => (x + Math.floor(hash(c, s) * 64)) % 64 < 16 + hash(c, s + 1) * 30;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 64; x++) {   // tummunut lankku, reunoissa vaalea viiste
    let k = y === 0 ? 4 : y === 15 ? 0 : 2; if (k === 2 && y & 1 && syy(y, x, 40)) k = 1;
    const a = x % 8, zz = 5 + (a < 4 ? a : 7 - a);                // siksak: vaalea leikkaus, tumma alareuna
    if (y === 3 || y === 11) k = 1;
    if (y === zz || y === zz + 1 && a % 4 > 0) k = 5; else if (y === zz + 2) k = 0;
    put(x, y, V[k]);
  }
  for (const [o, kulu] of [[16, 0], [30, 1]]) for (let y = 0; y < 14; y++) for (let x = 0; x < 64; x++) {
    let k = 3; if (y % 3 === 1 && syy(y, x, 50)) k = 2; else if (y % 3 === 2 && syy(y, x, 54)) k = 4;
    if (kulu) { const d = Math.hypot((x - 31.5) / 27, (y - 4.5) / 8.5); if (d < 0.62) k = y % 3 === 1 && syy(y, x, 58) ? 4 : 5; else if (d < 0.95) k = Math.max(k, 4); }   // jalkojen kiillottama
    if (y === 13) k = 1;
    put(x, o + y, V[k]);
  }
  for (let i = 0; i < 20; i++) put(3 + i, 30 + 9 + (i > 11 ? 1 : 0), V[i < 2 || i > 17 ? 2 : 1]);   // halkeama kulumasta päähän
  for (let y = 0; y < 8; y++) for (let x = 0; x < 64; x++) put(x, 44 + y, V[y === 0 ? 4 : y === 7 ? 0 : y % 3 === 1 && syy(y, x, 60) ? 1 : 2]);
  for (let y = 0; y < 12; y++) for (let x = 0; x < 64; x++) {
    if (x < 12) { const d = Math.hypot(x - 5.5, y + 5); put(x, 52 + y, V[x === 0 || y === 0 || x === 11 || y === 11 ? 1 : Math.round(d) % 3 === 0 ? 2 : 4]); }   // vuosirenkaat kaarina: lankku, ei koko runko
    else if (x < 24) put(x, 52 + y, V[x < 13 || y > 10 ? 2 : 5]);
    else put(x, 52 + y, U[y === 11 ? 0 : y % 3 === 1 && (x * 3 + y * 7) % 40 < 24 ? 1 : y === 0 ? 3 : 2]);
  }
}
const P = (p, u, v) => ({ p, uv: [u / 64, 1 - v / 64] });
// särmiö: a ja b vastakkaiset kulmat; joka tahko käyttää tekstuurin aluetta [u, v, leveys, korkeus]
function pala([x0, y0, z0], [x1, y1, z1], sivu, paa = sivu, pysty = false) {   // pysty: syyt kulkevat korkeussuuntaan
  const c = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0], T = [];
  for (const [f, t] of [[[0, 1, 3, 2], sivu], [[5, 4, 6, 7], sivu], [[2, 3, 7, 6], paa], [[1, 0, 4, 5], paa], [[4, 0, 2, 6], sivu], [[1, 5, 7, 3], sivu]]) {
    const [u, v, w, h] = t, Q = pysty && t === sivu ? [P(c(f[0]), u, v), P(c(f[1]), u, v + h), P(c(f[2]), u + w, v + h), P(c(f[3]), u + w, v)] : [P(c(f[0]), u, v + h), P(c(f[1]), u + w, v + h), P(c(f[2]), u + w, v), P(c(f[3]), u, v)];
    T.push([Q[0], Q[1], Q[2]], [Q[0], Q[2], Q[3]]);
  }
  return ulos(T);
}
// sivulankku: reunat ovat maan ja ylätason suuntaiset, joten lankku seisoo tukevasti ja päättyy siististi
function sivulankku(s) {
  const K = [[-1, 0], [YLA - KORK > 1 ? -1 : KORK - YLA, 0], [1, 1 + YLA - KORK], [1, 1.985], [1.985 - YLA, 1.985], [-1, YLA - 1]], T = [];
  const uv = ([z, y]) => [(z + y + 1) * Math.SQRT1_2 * PX, 0.3 + 15.4 * Math.min(1, Math.max(0, (z + YLA - y) / KORK))];
  for (const x of [X0, X1]) for (let i = 1; i < K.length - 1; i++) { const t = [K[0], K[i], K[i + 1]].map((q) => P([x, q[1], q[0]], ...uv(q))); T.push(x === X1 ? t : [t[0], t[2], t[1]]); }
  for (let i = 0; i < K.length; i++) {
    const a = K[i], b = K[(i + 1) % K.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) * PX, Q = [P([X0, a[1], a[0]], 0, 45), P([X0, b[1], b[0]], L, 45), P([X1, b[1], b[0]], L, 48.5), P([X1, a[1], a[0]], 0, 48.5)];
    T.push([Q[0], Q[1], Q[2]], [Q[0], Q[2], Q[3]]);
  }
  const O = ulos(T); return s > 0 ? O : ulos(O.map((t) => t.map((q) => ({ p: [-q.p[0], q.p[1], q.p[2]], uv: q.uv }))));
}
function askelma(k) {
  const h = (i) => hash(k * 7 + i, 61), uusi = k === UUSI, y = 0.25 * (k + 1), z0 = -1.015 + 0.25 * k, z1 = z0 + 0.265, kier = uusi ? 0.012 : (h(2) - 0.5) * 0.012;
  const kulu = uusi ? 0.002 : 0.012 + h(3) * 0.012, paks = uusi ? 0.066 : 0.085, T = [];
  const ring = [[-X0, 0], [-0.64, 0.2], [-0.24, 1], [0.26, 0.95], [0.64, 0.2], [X0, 0]].map(([x, w]) => {   // kuluma painaa etureunaa eniten
    const d = w * kulu, q = kier * x / X0; return [[z0 + 0.012 + d * 0.6, y - d * 1.25 + q], [z1, y - d * 0.4 + q], [z1, y - paks + q], [z0 + 0.02, y - paks + q], [z0, y - 0.022 - d + q]].map(([z, yy]) => [x, yy, z]);
  });
  for (let r = 0; r < 5; r++) for (let j = 0; j < 5; j++) {
    const keski = r > 0 && r < 4, rivi = uusi ? (j === 0 ? [52, 63.7] : [57, 61]) : j === 0 ? (keski ? [43.7, 30.3] : [29.7, 16.3]) : j === 4 ? [47, 44.2] : [44.5, 51.5];
    const u = (x) => uusi ? 24 + (x + X0) / (2 * X0) * 40 : (x + 0.64) * PX;
    T.push(...loft([ring[r], ring[r + 1]].map((q) => [q[j], q[(j + 1) % 5]]), (p, q) => [u(p[0]), j === 0 && !uusi ? rivi[1 - q] : rivi[q]], [false, false]).slice(0, 2));
  }
  const out = ulos(T);
  for (const s of [-1, 1]) {   // tappi sivulankun läpi ja siihen lyöty kiila
    const L = X1 + 0.028 + h(4 + s) * 0.02, zm = (z0 + z1) / 2 + 0.01, ym = y - paks / 2 + kier * s, a = [Math.min(s * X1 * 0.98, s * L), ym - 0.036, zm - 0.065], b = [Math.max(s * X1 * 0.98, s * L), ym + 0.036, zm + 0.065];
    out.push(...pala(a, b, uusi ? [26, 53, 7, 4] : [1, 53, 10, 8], [1, 45, 4, 5]));
    out.push(...pala([Math.min(s * X1, s * (L + 0.012)), ym - 0.03, zm - 0.009], [Math.max(s * X1, s * (L + 0.012)), ym + 0.042, zm + 0.009], [14, 53, 6, 6]));
  }
  return out;
}
function geo() {
  const T = [...sivulankku(1), ...sivulankku(-1)];
  for (let k = 0; k < 8; k++) T.push(...askelma(k));
  for (const s of [-1, 1]) T.push(...pala([s * 0.8 - 0.055, 0, 0.8], [s * 0.8 + 0.055, 1.86, 0.91], [0, 44.2, 93, 5.6], [1, 53, 10, 10], true));   // veistetyt jalat yläpään alla
  T.push(...pala([-0.8, 0.62, 0.91], [0.8, 0.8, 0.955], [0, 16.3, 64, 13.4], [0, 45, 64, 3]));   // poikkilauta
  return flatGeo(T);
}
let _g = null, _m = null;
export function makePortaat() {
  if (!_g) { _g = geo(); const map = pixelTex(maalaa); map.generateMipmaps = true; map.minFilter = THREE.NearestMipmapLinearFilter; _m = new THREE.MeshLambertMaterial({ map }); }
  const m = new THREE.Mesh(_g, _m); m.castShadow = m.receiveShadow = true; m.name = 'portaat';
  m.userData.osat = [...Array.from({ length: 8 }, (_, k) => [-1, 0.25 * k + 0.165, -1 + 0.25 * k, 1, 0.25 * (k + 1), -0.75 + 0.25 * k]), ...[-0.8, 0.8].map((x) => [x - 0.055, 0, 0.8, x + 0.055, 1.86, 0.91])];
  return m;
}
// joka toinen portaikko on peilikuva
export function asetaPortaat(o, x, y, z) { o.getObjectByName('portaat').scale.x = hash(Math.round(x * 4) + 655, Math.round(z * 4) + Math.round(y) * 57) > 0.5 ? 1 : -1; }
