// Hirvensarvikilpi (ohjeet 336-338): raskas tornikilpi, jonka edessä kaksi hirvensarvea on ristissä ottamassa iskun vastaan.
// Low poly -malli ja 64 x 64 px pikselitekstuuri kuten puukilvessä (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Malli: neljä halkaistua, tervattua runkoa, joiden päät on hiilletty koviksi. Kaksi vitsasidosta kiertää koko kilven. Sarvet
// (antler.js) nousevat alakulmista vastakkaisiin yläkulmiin, piikit ulos ja eteen, ja ne on sidottu risteyksestä ja päistä.
// Takana on kaksi poikkipuuta, kahvakapula ja hihna. Etupuoli +Z, ylös +Y, ote origossa.
// Tekstuuri: etupuoli kuvana x 0-35, puu ja kuori x 36-49, vitsas x 50-63.
import * as THREE from 'three';
import { flatGeo, prism, xf, hash } from './axe.js';
import { loft, pixelTex } from './loft.js';
import { antlerTris, antlerMaterial } from './antler.js';

const Z = 0.07, TOP = 0.37, BOT = -0.55, HALF = 0.25;
const EDGES = [-0.245, -0.118, 0.004, 0.13, 0.245];
// [yläreuna vasen, oikea, alareuna vasen, oikea]
const ENDS = [[0.29, 0.325, -0.5, -0.52], [0.365, 0.345, -0.545, -0.53], [0.33, 0.36, -0.515, -0.55], [0.34, 0.285, -0.54, -0.49]];
const PAL = {
  w: [[34, 25, 20], [52, 38, 28], [72, 53, 38], [94, 70, 49], [118, 90, 63], [150, 118, 84]],         // tervattu puu
  b: [[44, 32, 24], [66, 48, 35], [90, 67, 48], [114, 88, 64]],                                    // kuori
  h: [[22, 19, 18], [36, 30, 27]],                                                                 // hiilletty pää
  v: [[70, 50, 28], [112, 82, 46], [150, 114, 66], [186, 148, 92]],                                 // vitsas
};
const FX = 36 / (2 * HALF), FY = 64 / (TOP - BOT);

function texture() {
  return pixelTex((put) => {
    // iskujen jäljet: [x, y, pituus, suunta]; vaalea puu paljastuu, alareuna varjossa
    const cut = {}; for (const [x, y, n, d] of [[4, 21, 5, 1], [28, 17, 5, -1], [16, 13, 4, 1], [20, 52, 5, -1], [29, 36, 4, 1]])
      for (let i = 0; i < n; i++) { const X = x + i, Y = y + Math.round(i * 0.6) * d; cut[X + ',' + Y] = PAL.w[i === 0 || i === n - 1 ? 4 : 5]; cut[X + ',' + (Y + 1)] ??= PAL.w[0]; }
    for (let y = 0; y < 64; y++) for (let x = 0; x < 36; x++) {
      const px = (x + 0.5) / FX - HALF; let b = 0; while (b < 3 && px > EDGES[b + 1]) b++;
      const a = (px - EDGES[b]) * FX, z = (EDGES[b + 1] - px) * FX, lane = (x + b * 2) % 3;
      let k = [3, 4, 3, 3][b];
      if (lane === 0 && (y + b * 9) % 21 < 15) k--; if (lane === 1 && (y + b * 13) % 25 < 8) k++;
      const kx = [4, 13, 21, 31][b], ky = [44, 5, 27, 33][b], d = Math.hypot((x - kx) / 1.2, (y - ky) / 1.5);   // oksankohdat
      if (d < 1) k = 1; else if (d < 1.9) k = 2;
      let c = PAL.w[k];
      // kuorta on jäänyt reunoihin: vaalea vasen kylki, tumma oikea
      const rag = 1 + (hash(b, y >> 2) < 0.4 ? 1 : 0);
      if (a < 1) c = PAL.b[3]; else if (z < rag) c = PAL.b[z < 1 ? 0 : 1];
      if (cut[x + ',' + y] && z >= rag) c = cut[x + ',' + y];
      const e = Math.min(y - [5, 1, 2, 3][b], 62 - y - [3, 1, 2, 2][b]) - (hash(x, b) < 0.5 ? 0 : 2);   // hiilletyt päät, raja liekin kielinä
      if (e < 3) c = PAL.h[(x + y) % 5 === 0 ? 1 : 0]; else if (e < 6) c = PAL.w[k > 3 ? 1 : 0];
      put(x, y, c);
    }
    for (let y = 0; y < 64; y++) for (let x = 36; x < 50; x++) { const i = x - 36, g = (i * 3 + ((y / 9) | 0)) % 5; put(x, y, i < 9 ? PAL.w[g === 0 ? 1 : g === 3 ? 3 : 2] : PAL.b[(y + i * 5) % 11 < 2 ? 0 : i === 9 ? 3 : i === 13 ? 1 : 2]); }
    // vitsas: kierteiset säikeet
    for (let y = 0; y < 64; y++) for (let x = 50; x < 64; x++) { const t = (y + (x - 50)) % 6; put(x, y, PAL.v[t === 0 ? 0 : t < 3 ? 1 : t < 5 ? 2 : 3]); }
  });
}

// Sarvet kilven edessä, tarkoituksella eri paria (ohje 338). s = 1 tyvi oikealla alhaalla ja latva vasemmalla ylhäällä (edestä),
// -1 toisin päin. k = koko, lean = kallistus, roll = piikkien kierto eteen (tw lisää sitä latvaa kohti), bow = rungon kaarevuus,
// brow = kulmahaaran pituus, tine = oma keskihaara, over = kuinka paljon sarvi nousee risteyksessä toisen yli
const HORNS = [
  { s: 1, k: 1.52, lean: 0.5, roll: 0.62, tw: 0.35, bow: 0.012, brow: 1, over: 0, at: [0.2, -0.46, Z + 0.076] },
  { s: -1, k: 1.27, lean: 0.36, roll: 1.0, tw: -0.9, bow: -0.05, brow: 0.62, over: 0.052, at: [-0.19, -0.4, Z + 0.07],
    tine: [[-0.034, 0.3, 0.012, 0.0175], [-0.022, 0.325, 0.013, 0.015], [0.0, 0.345, 0.016, 0.0128], [0.032, 0.36, 0.018, 0.0108], [0.066, 0.378, 0.019, 0.0085], [0.095, 0.404, 0.018, 0.0058], [0.112, 0.436, 0.017, 0.0032], [0.118, 0.456, 0.017, 0.001]] },
];
function place(H, [x, y, z]) {
  if (y < 0.26 && x > 0.034) { x = 0.034 + (x - 0.034) * H.brow; y = 0.075 + (y - 0.075) * (1 - (1 - H.brow) * Math.min(1, (x - 0.034) / 0.06)); }
  const r = H.roll + H.tw * y, cr = Math.cos(r), sr = Math.sin(r);
  [x, z] = [(x * cr - z * sr + H.bow * Math.sin(Math.min(1, y / 0.64) * Math.PI)) * H.k, (x * sr + z * cr) * H.k]; y *= H.k;
  z += H.over * Math.exp(-(((y - 0.4) / 0.18) ** 2));
  const c = Math.cos(H.lean), n = Math.sin(H.lean);
  [x, y] = [x * c - y * n, x * n + y * c];
  return [H.s * x + H.at[0], y + H.at[1], z + H.at[2]];
}
const horn = (H) => antlerTris(Infinity, { mid: true, tine: H.tine }).map((tri) => {
  const q = tri.map(({ p, uv }) => ({ p: place(H, p), uv }));
  return H.s > 0 ? [q[0], q[2], q[1]] : q;
});
// rungon keskilinja (antler.js beam) korkeudella y
const axis = (H, y) => place(H, [y < 0.1 ? 0.005 : -0.036 * Math.sin(Math.min(1, (y - 0.1) / 0.44) * Math.PI), y, 0.008]);
// risteyskohta: rungot samassa pisteessä
const CROSS = (() => { let b = [9]; for (let u = 0.15; u < 0.5; u += 0.01) for (let v = 0.15; v < 0.5; v += 0.01) { const p = axis(HORNS[0], u), q = axis(HORNS[1], v), d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < b[0]) b = [d, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; } return b; })();

let _s = null;
export function makeAntlerShield() {
  if (!_s) {
    const tris = [], U = (px) => px / 64;
    const uvF = ([x, y]) => [Math.max(0.1, Math.min(35.9, (x + HALF) * FX)), Math.max(0.1, Math.min(63.9, (TOP - y) * FY))];
    for (let b = 0; b < 4; b++) {
      const x0 = EDGES[b] + 0.0018, x1 = EDGES[b + 1] - 0.0018, w = x1 - x0, [tl, tr, bl, br] = ENDS[b], th = [0.03, 0.036, 0.032, 0.034][b];
      const S = [[0, 0], [0.03, 0.45], [0.24, 0.92], [0.55, 1], [0.8, 0.88], [0.97, 0.42], [1, 0]];   // halkaistun rungon poikkileikkaus
      const rings = [0, 0.03, 0.34, 0.66, 0.965, 1].map((t, i) => S.map(([u, h], k) => {
        const e = i === 0 || i === 5 ? 0.72 : 1, sway = Math.sin(t * 5 + b * 2.1) * 0.0022;
        return [x0 + w * u + (u > 0.02 && u < 0.98 ? sway : 0), (bl + (br - bl) * u) * (1 - t) + (tl + (tr - tl) * u) * t, Z + th * h * e * (1 + (hash(i * 3 + b, k > 3 ? 1 : 0) - 0.5) * 0.12)];
      }));
      tris.push(...loft(rings, (p, k) => (k === 0 || k === 6 ? [45.5 + (k ? 3 : 0), (TOP - p[1]) * FY] : uvF(p)), [true, true]));
      // selkä
      const Q = [[x0, bl], [x1, br], [x1, tr], [x0, tl]].map(([x, y]) => ({ p: [x, y, Z], uv: [(36.5 + (x - x0) / w * 8) / 64, 1 - Math.min(63.5, (TOP - y) * FY) / 64] }));
      tris.push([Q[0], Q[2], Q[1]], [Q[0], Q[3], Q[2]]);
    }
    // vitsasidokset: kaksi kierrosta ylhäällä ja alhaalla, hieman vinossa
    const band = (y, tilt, r, seed) => {
      const P = [[-0.25, Z + 0.004], [-0.236, Z + 0.027], [-0.18, Z + 0.036], [-0.06, Z + 0.042], [0.06, Z + 0.04], [0.18, Z + 0.038], [0.234, Z + 0.027], [0.25, Z + 0.004], [0.236, Z - 0.006], [0, Z - 0.007], [-0.236, Z - 0.006]];
      const rings = []; for (let i = 0; i <= P.length; i++) {
        const [x, z] = P[i % P.length], a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = (c[1] - a[1]) / -L, nz = (c[0] - a[0]) / L, q = r * (1 + (hash(i % P.length, seed) - 0.5) * 0.25), yy = y + x * tilt;
        rings.push([[x + nx * q, yy, z + nz * q], [x, yy + q, z], [x - nx * q * 0.6, yy, z - nz * q * 0.6], [x, yy - q, z]]);
      }
      tris.push(...loft(rings, (p, k, ri) => [50.5 + k * 3.2, ri * 5], [false, false]));
    };
    band(0.262, 0.035, 0.0085, 1); band(0.243, -0.02, 0.0085, 2); band(-0.452, -0.04, 0.0085, 3); band(-0.47, 0.02, 0.0085, 4);
    // sidokset: risteyksessä iso ristisidos, sarvien päissä pienet
    const tie = (x, y, a, l, h, r0 = 0.0085) => tris.push(...xf(prism([[-l, r0 * 0.9, 0, -h], [-l * 0.6, r0, 0, -h * 0.25], [0, r0, 0, 0], [l * 0.6, r0, 0, -h * 0.25], [l, r0 * 0.9, 0, -h]], 5, U(50), U(64), 0.3, 0.9, 0.3), { rz: a, t: [x, y, Z + 0.038 + h] }));
    const [, cx, cy] = CROSS;
    for (const o of [-0.014, 0, 0.014]) { tie(cx + o, cy, Math.PI / 2 + 0.12 + o * 5, 0.085, 0.128, 0.0095); tie(cx, cy + o, 0.08 + o * 5, 0.085, 0.133, 0.0095); }
    for (const H of HORNS) for (const [y, l, h, r0] of [[0.085, 0.06, 0.084, 0.0085], [0.43, 0.045, 0.066, 0.0075]]) for (const o of [-0.008, 0.008]) {
      const a = axis(H, y + o - 0.01), b = axis(H, y + o + 0.01), p = axis(H, y + o); tie(p[0], p[1], Math.atan2(b[1] - a[1], b[0] - a[0]) + o * 9, l, h, r0);
    }
    // takana poikkipuut, kahva ja hihna
    for (const [y, l, r] of [[0.19, 0.225, 0.05], [-0.2, 0.215, -0.04]]) tris.push(...xf(prism([[-l, 0.013], [-l + 0.02, 0.0185], [l - 0.02, 0.0175], [l, 0.012]], 5, U(36), U(45), 0.1, 0.9, 0.6), { rz: Math.PI / 2 + r, t: [0, y, Z - 0.016] }));
    tris.push(...prism([[-0.2, 0.012, 0, Z - 0.03], [-0.165, 0.0145, 0, Z - 0.032], [-0.065, 0.0185, 0, 0], [0.065, 0.0185, 0, 0], [0.16, 0.0145, 0, Z - 0.032], [0.195, 0.012, 0, Z - 0.03]], 6, U(36), U(45), 0.1, 0.9, 0.2));
    const strap = []; for (let i = 0; i <= 6; i++) { const t = i / 6 * Math.PI, y = Math.cos(t) * 0.058, z = Z - 0.006 - Math.sin(t) * 0.1; strap.push([[0.128, y, z], [0.166, y, z], [0.166, y * 0.94, z + 0.007], [0.128, y * 0.94, z + 0.007]]); }
    tris.push(...loft(strap, (p, k, ri) => [51 + (k % 4 === 1 || k % 4 === 2 ? 11 : 0), ri * 6], [false, false]));
    _s = new THREE.Group();
    _s.add(new THREE.Mesh(flatGeo(tris), new THREE.MeshLambertMaterial({ map: texture(), flatShading: true, side: THREE.DoubleSide })));
    _s.add(new THREE.Mesh(flatGeo(HORNS.flatMap(horn)), antlerMaterial()));
  }
  const m = _s.clone(); m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  m.name = 'sarvikilpi';
  return m;
}
