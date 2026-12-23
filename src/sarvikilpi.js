// Hirvensarvikilpi (ohje 336): karkeasti kyhätty tornikilpi, joka on saanut hirven naaman ja oikeat sarvet. Low poly -malli ja
// 64 x 64 px pikselitekstuuri kuten puukilvessä (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Malli: neljä halkaistua runkoa, päät katkottu miten sattuu. Kaksi vitsasidosta kiertää koko kilven, sarvet (antler.js) on sidottu
// yläkulmiin, ja takana on kaksi poikkipuuta, kahvakapula ja hihna. Kasvot on piirretty hiilellä ja punamullalla: eri paria olevat
// silmät katsovat kohti turpaa. Etupuoli +Z, ylös +Y, ote origossa.
// Tekstuuri: etupuoli kuvana x 0-35, puu ja kuori x 36-49, vitsas x 50-63.
import * as THREE from 'three';
import { flatGeo, prism, xf, hash } from './axe.js';
import { loft, pixelTex } from './loft.js';
import { antlerTris, antlerMaterial } from './antler.js';

const Z = 0.034, TOP = 0.37, BOT = -0.55, HALF = 0.25;
const EDGES = [-0.245, -0.118, 0.004, 0.13, 0.245];
// [yläreuna vasen, oikea, alareuna vasen, oikea]
const ENDS = [[0.29, 0.325, -0.5, -0.52], [0.365, 0.345, -0.545, -0.53], [0.33, 0.36, -0.515, -0.55], [0.34, 0.285, -0.54, -0.49]];
const PAL = {
  w: [[58, 40, 27], [92, 66, 43], [124, 92, 60], [152, 116, 78], [178, 142, 100], [202, 168, 122]],
  b: [[44, 32, 24], [66, 48, 35], [90, 67, 48], [114, 88, 64]],                                    // kuori
  h: [[30, 25, 22], [48, 40, 34]],                                                                 // hiili
  o: [[74, 38, 26], [108, 56, 38], [134, 74, 52]],                                                 // turpa: punamultaa ja nokea
  v: [[70, 50, 28], [112, 82, 46], [150, 114, 66], [186, 148, 92]],                                 // vitsas
  s: [[196, 184, 158], [226, 216, 192]],                                                           // silmän valkoinen (kalkkisavi)
};
const FX = 36 / (2 * HALF), FY = 64 / (TOP - BOT);

function texture() {
  return pixelTex((put) => {
    const face = {}, F = (x, y, c) => { face[x + ',' + y] = c; };
    const disc = (cx, cy, r, c) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 36; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) F(x, y, c); };
    // silmät: iso ja pieni, mustuaiset kierossa kohti turpaa
    disc(9.5, 22, 5.6, PAL.h[0]); disc(9.5, 22, 4.3, PAL.s[1]); disc(26.5, 21, 4.5, PAL.h[0]); disc(26.5, 21, 3.3, PAL.s[1]);
    for (const [x, y] of [[6, 24], [7, 25], [8, 25], [9, 25], [10, 25], [25, 23], [26, 23]]) F(x, y, PAL.s[0]);
    disc(11.5, 23, 1.9, PAL.h[0]); disc(24.5, 21.5, 1.5, PAL.h[0]); F(10, 21, PAL.s[1]); F(24, 20, PAL.s[1]);
    // kulmakarvat: toinen koholla
    for (let i = 0; i < 9; i++) { const y = 13 + Math.round(i * 0.25); F(5 + i, y, PAL.h[0]); F(5 + i, y + 1, PAL.h[1]); }
    for (let i = 0; i < 8; i++) { const y = 15 - Math.round(i * 0.45); F(23 + i, y, PAL.h[0]); F(23 + i, y + 1, PAL.h[1]); }
    // turpa: punamultainen muhkura ja kaksi sierainta
    for (let y = 31; y < 43; y++) for (let x = 6; x < 30; x++) { const q = ((x + 0.5 - 18) / (10 + (y - 31) * 0.22)) ** 2 + ((y + 0.5 - 37) / 5.8) ** 2; if (q <= 1) F(x, y, q > 0.76 ? PAL.o[y > 36 || x > 22 ? 0 : 2] : PAL.o[y < 34 && x < 20 ? 2 : 1]); }
    for (const [cx, cy] of [[12, 38], [24, 38]]) for (let y = -2; y < 2; y++) for (let x = -2; x < 2; x++) if (!(Math.abs(x + 0.5) > 1 && Math.abs(y + 0.5) > 1)) F(cx + x, cy + y, PAL.h[0]);
    // vino virne ja kaksi hammasta
    for (let x = 7; x < 30; x++) { const y = 49 - Math.round(((x - 16) / 13) ** 2 * 3.4) + (x > 24 ? -1 : 0); F(x, y, PAL.h[0]); if (x > 9 && x < 28) F(x, y + 1, PAL.h[1]); }
    for (const x0 of [14, 18]) for (let y = 50; y < 54 - (x0 > 15); y++) for (let x = x0; x < x0 + 3; x++) F(x, y, x === x0 + 2 || y === 53 ? PAL.s[0] : PAL.s[1]);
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
      const m = face[x + ',' + y];
      if (m && z >= 1 && !(lane === 0 && hash(x, y >> 2) < 0.12)) c = m;   // sauma jää näkyviin, maali on hieman kulunut
      put(x, y, c);
    }
    for (let y = 0; y < 64; y++) for (let x = 36; x < 50; x++) { const i = x - 36, g = (i * 3 + ((y / 9) | 0)) % 5; put(x, y, i < 9 ? PAL.w[g === 0 ? 1 : g === 3 ? 3 : 2] : PAL.b[(y + i * 5) % 11 < 2 ? 0 : i === 9 ? 3 : i === 13 ? 1 : 2]); }
    // vitsas: kierteiset säikeet
    for (let y = 0; y < 64; y++) for (let x = 50; x < 64; x++) { const t = (y + (x - 50)) % 6; put(x, y, PAL.v[t === 0 ? 0 : t < 3 ? 1 : t < 5 ? 2 : 3]); }
  });
}

// sarvi yläkulmaan: s = 1 oikea, -1 vasen (edestä); haarat ylöspäin
function horn(s, scale, lean, at) {
  const c = Math.cos(lean), n = Math.sin(lean), fw = 0.3;
  return antlerTris(Infinity, { mid: true }).map((tri) => {
    const q = tri.map(({ p, uv }) => {
      let [x, y, z] = p.map((v) => v * scale);
      [x, y] = [x * c - y * n, x * n + y * c];           // latva kallistuu vasemmalle, haarat osoittavat ylös
      [y, z] = [y, z + Math.max(0, y) * fw];             // kärjet työntyvät eteenpäin
      return { p: [(s > 0 ? -x : x) + at[0], y + at[1], z + at[2]], uv };
    });
    return s > 0 ? [q[0], q[2], q[1]] : q;
  });
}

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
    // ristisidos sarven tyven yli
    const tie = (x, y, a, l) => tris.push(...xf(prism([[-l, 0.0075, 0, -0.03], [-l * 0.55, 0.0085, 0, 0.012], [0, 0.0085, 0, 0.022], [l * 0.55, 0.0085, 0, 0.012], [l, 0.0075, 0, -0.03]], 5, U(50), U(64), 0.3, 0.9, 0.3), { rz: a, t: [x, y, Z + 0.062] }));
    for (const s of [-1, 1]) { tie(s * 0.165, 0.262, 0.75, 0.052); tie(s * 0.165, 0.262, -0.75, 0.052); }
    // takana poikkipuut, kahva ja hihna
    for (const [y, l, r] of [[0.19, 0.225, 0.05], [-0.2, 0.215, -0.04]]) tris.push(...xf(prism([[-l, 0.013], [-l + 0.02, 0.0185], [l - 0.02, 0.0175], [l, 0.012]], 5, U(36), U(45), 0.1, 0.9, 0.6), { rz: Math.PI / 2 + r, t: [0, y, Z - 0.016] }));
    tris.push(...prism([[-0.2, 0.012, 0, Z - 0.03], [-0.165, 0.0145, 0, Z - 0.032], [-0.065, 0.013, 0, 0], [0.065, 0.013, 0, 0], [0.16, 0.0145, 0, Z - 0.032], [0.195, 0.012, 0, Z - 0.03]], 6, U(36), U(45), 0.1, 0.9, 0.2));
    const strap = []; for (let i = 0; i <= 6; i++) { const t = i / 6 * Math.PI, y = Math.cos(t) * 0.075, z = Z - 0.006 - Math.sin(t) * 0.1; strap.push([[0.128, y, z], [0.166, y, z], [0.166, y * 0.94, z + 0.007], [0.128, y * 0.94, z + 0.007]]); }
    tris.push(...loft(strap, (p, k, ri) => [51 + (k % 4 === 1 || k % 4 === 2 ? 11 : 0), ri * 6], [false, false]));
    _s = new THREE.Group();
    _s.add(new THREE.Mesh(flatGeo(tris), new THREE.MeshLambertMaterial({ map: texture(), flatShading: true, side: THREE.DoubleSide })));
    _s.add(new THREE.Mesh(flatGeo([...horn(1, 0.76, 0.86, [0.15, 0.245, Z + 0.052]), ...horn(-1, 0.71, 0.76, [-0.15, 0.25, Z + 0.052])]), antlerMaterial()));
  }
  const m = _s.clone(); m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  m.name = 'sarvikilpi';
  return m;
}
