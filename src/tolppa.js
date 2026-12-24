// Tukipylväs: ohuenpuoleinen, aavistuksen kiero puunrunko, joka on kuorittu puukolla. Low poly ja yksi 64 x 64 px
// pikselitekstuuri samaan tyyliin kuin työpöydässä (ei satunnaiskohinaa, 50 px / m).
//
// Muotoja on kolme, ja jokainen pylväs kääntyy paikkansa mukaan eri asentoon, joten vierekkäiset eivät ole samanlaisia.
// Päät ovat keskilinjalla ja melkein yhtä paksut, joten pylväät voi kasata päällekkäin. Tyvi jatkuu 12 cm kavennettuna: se
// peittää raon rinteessä ja jää muuten alemman pylvään tai lattian sisään.
import * as THREE from 'three';
import { flatGeo, hash } from './axe.js';
import { loft, pixelTex } from './loft.js';
import { ulos } from './tyopoyta.js';

const N = 7, W = 26, PX = 50, TAU = Math.PI * 2;   // särmiä, kaistan korkeus (koko ympärys), pikseliä metrillä
export const PAL = {
  v: [[70, 54, 40], [104, 83, 60], [138, 114, 84], [163, 138, 104], [184, 160, 124], [204, 182, 146]],   // kuorittu, vähän harmaantunut puu
  k: [[42, 30, 23], [66, 46, 33], [92, 64, 44], [120, 86, 58]],                                         // nila ja kuori, joka jäi puukolta
};
// oksantyngät: [korkeus m, kulma 0-1, säde, pituus]
const OKSAT = [[0.46, 0.2, 0.021, 0.036], [0.83, 0.66, 0.025, 0.05], [1.17, 0.02, 0.017, 0.022], [1.47, 0.42, 0.022, 0.042], [1.76, 0.86, 0.016, 0.026]];
// pykälät keskilinjassa: [korkeus, x, z, säde]
const MUODOT = [
  [[-0.12, 0, 0, 0.07], [-0.014, 0, 0, 0.088], [0, 0, 0, 0.1], [0.42, 0.01, -0.004, 0.101], [0.84, 0.017, 0.003, 0.1], [1.28, 0.006, 0.011, 0.096], [1.66, -0.006, 0.005, 0.096], [2, 0, 0, 0.096]],
  [[-0.12, 0, 0, 0.07], [-0.014, 0, 0, 0.088], [0, 0, 0, 0.1], [0.36, -0.005, 0.009, 0.102], [0.78, 0.004, 0.017, 0.097], [1.28, 0.016, 0.004, 0.097], [1.7, 0.007, -0.006, 0.095], [2, 0, 0, 0.096]],
  [[-0.12, 0, 0, 0.07], [-0.014, 0, 0, 0.088], [0, 0, 0, 0.1], [0.48, 0.004, 0.014, 0.1], [0.9, -0.009, 0.015, 0.099], [1.28, -0.014, 0.003, 0.094], [1.62, -0.006, -0.007, 0.096], [2, 0, 0, 0.096]],
];

// Tekstuuri: rungon alaosa y 0-25 ja yläosa y 26-51 (syyt u-suuntaan, v kiertää rungon), alarivillä y 52-63 latvan leikkaus
// x 0-11 ja oksan leikkaus x 12-19
// Kuorittu pinta, kaista b = 0 tai 1, 26 riviä alkaen riviltä o (myös orsi ja portaat käyttävät tätä)
export function maalaaRunko(put, b, o) {
    const P = (x, y, c) => put(((x % 64) + 64) % 64, o + ((y % W) + W) % W, c);
    for (let r = 0, y0 = 0; y0 < W; r++) {   // puukon vedot: eri levyisiä ja pitkiä kaistaleita syyn suuntaan, päissä heikko lovi
      const w = Math.min(W - y0, 2 + Math.floor(hash(r, 21 + b) * 3)), e = [0, 1, 2].map((i) => Math.floor(i * 21 + hash(r, 30 + i + b * 5) * 14));
      for (let x = 0; x < 64; x++) {
        const c = x >= e[2] ? 2 : x >= e[1] ? 1 : x >= e[0] ? 0 : 2, q = (x - e[c] + 64) % 64, p = 3 + (hash(c + 3, r * 3 + b) > 0.66 ? 1 : 0) - (hash(c + 9, r * 3 + b) > 0.72 ? 1 : 0);
        for (let y = 0; y < w; y++) {
          let k = p; if (y === w - 1 && w > 2) k--; else if (y === 0 && q > 3 && q < 13) k++;
          if (q === 0 && y < 2) k = p + 1; else if (q === 63 || (x + 1) % 64 === e[(c + 1) % 3]) k = y < 2 ? p - 1 : k;
          P(x, y0 + y, PAL.v[Math.max(1, Math.min(5, k))]);
        }
      }
      y0 += w;
    }
    const riekale = [[[3, 9, 15, 3], [30, 17, 20, 4], [50, 3, 12, 2]], [[8, 21, 17, 3], [38, 8, 13, 3], [52, 14, 9, 2]]][b];   // kuoren riekaleet
    for (const [x0, y0, n, h] of riekale) for (let i = 0; i < n; i++) {
      const a = i < 2 || i > n - 3 ? 1 : 0, w = Math.max(1, h - a - (i % 5 === 3 ? 1 : 0));
      for (let j = 0; j < w; j++) P(x0 + i, y0 + a + j, PAL.k[j === 0 ? 3 : j === w - 1 ? 0 : (i >> 1) % 3 === 0 ? 1 : 2]);
    }
    const [hx, hy, hn] = [[12, 23, 40], [0, 4, 34]][b];   // kuivumishalkeama, joka elää syyn mukana
    for (let i = 0; i < hn; i++) { const y = hy + [0, 0, 1, 1, 0, -1][Math.floor(i / 7) % 6]; P(hx + i, y, PAL.v[i < 4 || i > hn - 5 ? 1 : 0]); if (i > 12 && i < hn - 14) P(hx + i, y + 1, PAL.v[1]); if (i % 11 < 7) P(hx + i, y - 1, PAL.v[4]); }
}
// tumma rengas oksantyngän ympärillä; x pikseleinä, cy rivinä kaistalla
export function maalaaOksa(put, x, cy, o) {
    for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) { const d = Math.hypot(i / 1.35, j); if (d < 3) put((x + i + 64) % 64, o + ((Math.round(cy) + j + W) % W), PAL.v[d < 2 ? 1 : 2]); }
}
export function maalaaPaa(put) {
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {   // kirveellä katkaistu latva: renkaat ja säteittäinen halkeama
    const d = Math.hypot(x - 5.5, y - 5.5); let k = Math.round(d) % 2 ? 4 : 3; if (d < 1) k = 1; if (d > 5) k = 2; if (x > 5 && Math.abs(y - 5.5 - (x - 5) * 0.5) < 0.6) k = 0;
    put(x, 52 + y, PAL.v[k]);
    if (x < 8) put(12 + x, 52 + y, PAL.v[Math.hypot(x - 3.5, y - 3.5) < 1.2 ? 1 : 4]);
  }
}
function maalaa(put) {
  maalaaRunko(put, 0, 0); maalaaRunko(put, 1, W);
  for (const [h, a] of OKSAT) maalaaOksa(put, Math.round(h * PX), a * W, h < 1.28 ? 0 : W);
  maalaaPaa(put);
}
const kehaR = (k, s) => 1 + (hash(k + 3, s) - 0.5) * 0.17;   // särmien epätasaisuus on sama koko matkalla: puukko kulki pitkin syytä

function runko(M, seed) {
  const T = [], P = M.map((p) => [...p]), R = P.map(([y, x, z, r], i) => Array.from({ length: N }, (_, k) => {
    const a = k / N * TAU + y * 0.22, q = r * kehaR(k, seed) * (1 + (hash(k + 11 * i, seed + 40) - 0.5) * 0.07);   // syy kiertää vähän
    return [x + Math.cos(a) * q, i === P.length - 1 ? y + 0.004 + Math.cos(a - 1) * 0.004 : y, z + Math.sin(a) * q];   // latva on katkaistu aavistuksen vinoon
  }));
  const jako = P.findIndex((p) => p[0] === 1.28), H = P[P.length - 1][0];
  for (const [a, b, o] of jako < 0 ? [[0, P.length - 1, 0]] : [[0, jako, 0], [jako, P.length - 1, W]]) T.push(...loft(R.slice(a, b + 1), (p, k, ri) => [(P[a + ri][0] - (o ? 1.28 : 0)) * PX, o + 0.3 + (W - 0.6) * k / N], [false, false]));
  for (const ri of [0, P.length - 1]) {   // päät
    const K = R[ri], c = { p: [P[ri][1], ri ? H + 0.004 : P[0][0], P[ri][2]], uv: [6 / 64, 1 - 58 / 64] }, Q = (k) => ({ p: K[k % N], uv: [(6 + Math.cos(k / N * TAU) * 5.6) / 64, 1 - (58 + Math.sin(k / N * TAU) * 5.6) / 64] });
    for (let k = 0; k < N; k++) T.push(ri ? [c, Q(k), Q(k + 1)] : [c, Q(k + 1), Q(k)]);
  }
  const out = ulos(T);
  for (const [h, a, r, L] of OKSAT.filter((q) => q[0] < H - 0.1)) {   // viisikulmainen tynkä, osoittaa vähän ylös
    const i = P.findIndex((p) => p[0] > h) - 1, f = (h - P[i][0]) / (P[i + 1][0] - P[i][0]), at = (j) => P[i][j] + (P[i + 1][j] - P[i][j]) * f, an = a * TAU + h * 0.22, s = at(3) * 0.86;
    const D = new THREE.Vector3(Math.cos(an), 0.45, Math.sin(an)).normalize(), S = new THREE.Vector3(-Math.sin(an), 0, Math.cos(an)), U = new THREE.Vector3().crossVectors(S, D), C = new THREE.Vector3(at(1) + Math.cos(an) * s, h, at(2) + Math.sin(an) * s);
    out.push(...tynka(C, D, S, U, r, L));
  }
  return flatGeo(out);
}
// kolmiot pois päin kappaleen keskipisteestä
const ulkona = (T, C) => T.map(([a, b, c]) => {
  const A = new THREE.Vector3(...a.p), n = new THREE.Vector3(...b.p).sub(A).cross(new THREE.Vector3(...c.p).sub(A)); return n.dot(A.sub(C)) < 0 ? [a, c, b] : [a, b, c];
});
// oksantynkä: C juuri, D suunta, S ja U sen kohtisuorat, säde ja pituus
export function tynka(C, D, S, U, r, L) {
  const ring = (d, q, v) => Array.from({ length: 5 }, (_, k) => { const b = k / 5 * TAU; return C.clone().addScaledVector(D, d + Math.cos(b) * v).addScaledVector(S, Math.cos(b) * q).addScaledVector(U, Math.sin(b) * q).toArray(); });
  const A = ring(0, r * 1.45, 0), B = ring(L, r, 0.006), t = loft([A, B], (p, k, ri) => [20 + k * 2, 30.5 + ri * 3], [false, false]);
  const c = { p: C.clone().addScaledVector(D, L).toArray(), uv: [15.5 / 64, 1 - 55.5 / 64] }, Q = (k) => ({ p: B[k % 5], uv: [(15.5 + Math.cos(k / 5 * TAU) * 3) / 64, 1 - (55.5 + Math.sin(k / 5 * TAU) * 3) / 64] });
  for (let k = 0; k < 5; k++) t.push([c, Q(k), Q(k + 1)]);
  return ulkona(t, C.clone().addScaledVector(D, L / 2));
}
let _g = null, _m = null;
// h = 2 tai 1 m; lyhyt on saman rungon alaosa
export function makeTolppa(h = 2) {
  if (!_g) {
    const lyhyt = MUODOT.map((M) => [...M.filter((p) => p[0] < 0.9), [1, 0, 0, 0.096]]);
    _g = { 2: MUODOT.map((M, i) => runko(M, i + 1)), 1: lyhyt.map((M, i) => runko(M, i + 4)) };
    const map = pixelTex(maalaa); map.generateMipmaps = true; map.minFilter = THREE.NearestMipmapLinearFilter; _m = new THREE.MeshLambertMaterial({ map });
  }
  const m = new THREE.Mesh(_g[h][0], _m); m.castShadow = m.receiveShadow = true; m.name = 'tolppa'; m.userData.osat = [[-0.1, 0, -0.1, 0.1, h, 0.1]]; m.userData.muodot = _g[h];
  return m;
}
// Muoto ja asento paikan mukaan: sama paikka antaa aina saman pylvään, myös tallennuksesta ladattuna
export function asetaTolppa(o, x, y, z) {
  const m = o.getObjectByName('tolppa'), h = (i) => hash(Math.round(x * 4) + i * 131, Math.round(z * 4) + Math.round(y) * 57); m.geometry = m.userData.muodot[Math.floor(h(1) * 3) % 3]; m.rotation.y = h(2) * TAU;
}
