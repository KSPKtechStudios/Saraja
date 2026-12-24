// Puukilpi: viidestä halkaistusta laudasta koottu pyöreä kilpi. Low poly -malli ja 64 x 64 px pikselitekstuuri samaan tyyliin
// kuin kivikirveessä (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Malli: pystylaudat ovat eri korkeudella ja hieman eri paksuisia, joten raot näkyvät. Reunan yli on ommeltu raakanahkavyö,
// keskellä on pahkasta koverrettu kupura, ja takana kaksi poikkipienaa, kahvakapula ja hihna kyynärvarrelle. Laudoissa on
// punamullalla maalattu katkonainen kehä ja säteet kuten kalliomaalauksissa. Etupuoli +Z, ylös +Y, ote origossa (kilpi sen edessä).
// Tekstuuri: laudat x 0-63 / y 0-39 (etupuoli kuvana), takalaudat ja pienat y 40-47, nahka y 48-55, kupura y 56-63.
import * as THREE from 'three';
import { flatGeo, prism, xf, hash } from './axe.js';
import { loft, pixelTex } from './loft.js';

const R0 = 0.3, N = 14, Z = 0.074;   // Z = levyn etäisyys kahvasta: nyrkki ja kyynärvarsi mahtuvat väliin
const PAL = {
  w: [[52, 36, 24], [86, 62, 40], [116, 86, 56], [144, 110, 73], [172, 136, 94], [198, 164, 118]],
  o: [[92, 30, 20], [132, 46, 28], [164, 66, 40]],                                                 // punamulta
  l: [[60, 42, 28], [100, 74, 48], [138, 106, 72], [174, 140, 98], [204, 174, 130]],                // raakanahka
};
const EDGES = [-0.3, -0.182, -0.066, 0.058, 0.18, 0.3];

function texture() {
  return pixelTex((put) => {
    // Etupuoli: x = -0,3...0,3 -> 0-63, y = 0,3...-0,3 -> 0-39. Joka laudalla oma sävy, tumma sauma ja valoreuna vasemmalla.
    for (let y = 0; y < 40; y++) for (let x = 0; x < 64; x++) {
      const px = (x + 0.5) / 64 * 0.6 - 0.3, py = 0.3 - (y + 0.5) / 40 * 0.6;
      let b = 0; while (b < 4 && px > EDGES[b + 1]) b++;
      const a = px - EDGES[b], z = EDGES[b + 1] - px, lane = (x + b * 3) % 4;
      let k = [3, 4, 3, 2, 3][b];
      if (lane === 0 && (y + b * 7) % 19 < 13) k--; if (lane === 2 && (y + b * 11) % 23 < 7) k++;
      if (a < 0.0095) k = 5; if (z < 0.0095) k = 1;
      const kx = [0, 7, 0, 41, 55][b], ky = [0, 9, 0, 30, 14][b], d = kx ? Math.hypot((x - kx - 6) / 1.3, (y - ky) / 1.3) : 9;
      if (d < 1) k = 0; else if (d < 1.9) k = Math.max(1, k - 1);
      let c = PAL.w[Math.max(0, Math.min(5, k))];
      // punamulta: kehä ja kahdeksan sädettä; maali on kulunut syyn harjoilta
      const r = Math.hypot(px, py), t = Math.atan2(py, px), q = (((t / (Math.PI / 4)) % 1) + 1) % 1, s = Math.abs(q - 0.5) * Math.PI / 4 * r;
      const ringP = r > 0.186 && r < 0.216, ray = r > 0.092 && r < 0.166 && s < 0.0135;
      if ((ringP || ray) && z >= 0.0095 && !(lane === 2 && hash(x, y >> 3) < 0.22)) c = PAL.o[a < 0.0095 ? 2 : lane === 0 ? 0 : 1];
      put(x, y, c);
    }
    for (let y = 40; y < 48; y++) for (let x = 0; x < 64; x++) put(x, y, PAL.w[y === 40 ? 4 : y === 47 ? 0 : (y === 43 && (x + 9) % 31 < 22) || (y === 45 && x % 27 < 15) ? 1 : 2]);
    // nahkavyö: vaalea harja ja tummat ompeleet
    for (let y = 48; y < 56; y++) for (let x = 0; x < 64; x++) put(x, y, x % 8 < 2 && y > 48 && y < 52 ? PAL.l[0] : PAL.l[y < 49 ? 1 : y > 54 ? 1 : x % 8 === 2 && y < 52 ? 4 : y > 52 ? 2 : 3]);
    // kupura: pahkan pyörteinen syy
    for (let y = 56; y < 64; y++) for (let x = 0; x < 64; x++) { const t = (x + (y - 56) * 2) % 16; put(x, y, PAL.w[y === 56 ? 5 : t === 0 ? 2 : t < 8 ? 4 : 3]); }
  });
}

let _s = null;
export function makeShield() {
  if (!_s) {
    const U = (px) => px / 64, V = (px) => 1 - px / 64, tris = [];
    // laudat: kukin leikataan ympyrään; etu- ja takapinta sekä reunat
    const H = (x) => Math.sqrt(Math.max(0, R0 * R0 - x * x));
    for (let b = 0; b < 5; b++) {
      const x0 = EDGES[b] + (b ? 0.0016 : 0.004), x1 = EDGES[b + 1] - (b < 4 ? 0.0016 : 0.004), n = 4, zf = Z + [-0.004, 0.0015, 0.004, 0.0005, -0.003][b], th = 0.017 + [0, 0.002, 0.001, 0.003, 0][b], tl = [0.004, -0.002, 0.003, -0.003, 0.002][b];
      const top = [], bot = [];
      for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, h = H(x) * (0.985 + 0.02 * hash(b, 3)); top.push([x, h + tl]); bot.unshift([x, -h + tl]); }
      const out = [...top, ...bot];   // myötäpäivään edestä katsoen
      const F = out.map(([x, y]) => [x, y, zf]), K = out.map(([x, y]) => [x, y, zf - th]);
      const uvF = ([x, y]) => [(x + 0.3) / 0.6 * 63.8, (0.3 - y) / 0.6 * 39.8], uvK = ([x, y]) => [(y + 0.3) / 0.6 * 63.8, 41 + ((x - x0) / (x1 - x0)) * 5.5];
      tris.push(...loft([K, F], (p, k, r) => (r ? uvF(p) : uvK(p)), [false, false]));
      const m = out.length;
      for (let i = 0; i < n; i++) for (const [A, uv, fl] of [[F, uvF, false], [K, uvK, true]]) {
        const q = [A[i], A[i + 1], A[m - 2 - i], A[m - 1 - i]].map((p) => { const [u, v] = uv(p); return { p, uv: [u / 64, 1 - v / 64] }; });
        tris.push(...(fl ? [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] : [[q[0], q[2], q[1]], [q[0], q[3], q[2]]]));
      }
    }
    // reunan raakanahkavyö: neliskulmainen poikkileikkaus kiertää ympyrän, paksuus elää ompeleiden välissä
    const rim = []; for (let i = 0; i <= N; i++) {
      const a = (i % N) / N * Math.PI * 2, w = 1 + (hash(i % N, 5) - 0.5) * 0.16, c = Math.cos(a), s = Math.sin(a), P = (r, z) => [c * r, s * r, z];
      rim.push([P(0.279 + (1 - w) * 0.02, Z + 0.009), P(0.304, Z + 0.0075 * w), P(0.31 * (0.995 + w * 0.005), Z - 0.008), P(0.302, Z - 0.024), P(0.28, Z - 0.0245)]);
    }
    tris.push(...loft(rim, (p, k, ri) => [ri / N * 112, 48.2 + [0, 4, 5, 6.4, 7.5][Math.min(4, k)]], [false, false]));
    // kupura
    tris.push(...xf(prism([[0, 0.077], [0.012, 0.075], [0.03, 0.06], [0.043, 0.036], [0.048, 0.008]], 9, U(0), U(64), V(56), V(64), 0.2), { rx: Math.PI / 2, t: [0, 0, Z + 0.002] }));
    // takapienat, kahva ja hihna
    for (const [y, l] of [[0.15, 0.24], [-0.15, 0.24]]) tris.push(...xf(prism([[-l, 0.011], [-l + 0.02, 0.0165], [l - 0.02, 0.0165], [l, 0.011]], 5, U(0), U(64), V(40), V(48), 0.6), { rz: Math.PI / 2, t: [0, y, Z - 0.031] }));
    tris.push(...prism([[-0.165, 0.012, 0, Z - 0.05], [-0.14, 0.0155, 0, Z - 0.05], [-0.06, 0.0185, 0, 0], [0.06, 0.0185, 0, 0], [0.14, 0.0155, 0, Z - 0.05], [0.165, 0.012, 0, Z - 0.05]], 6, U(0), U(64), V(40), V(48), 0.2));
    const band = []; for (let i = 0; i <= 6; i++) { const t = i / 6 * Math.PI, y = Math.cos(t) * 0.057, z = Z - 0.03 - Math.sin(t) * 0.078; band.push([[0.128, y, z], [0.168, y, z], [0.168, y * 0.94, z + 0.006], [0.128, y * 0.94, z + 0.006]]); }
    tris.push(...loft(band, (p, k, ri) => [ri / 6 * 40, 49 + (k % 4 === 1 || k % 4 === 2 ? 6 : 0)], [false, false]));
    _s = new THREE.Group(); _s.add(new THREE.Mesh(flatGeo(tris), new THREE.MeshLambertMaterial({ map: texture(), flatShading: true, side: THREE.DoubleSide })));
  }
  const m = _s.clone(); m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  m.name = 'puukilpi';
  return m;
}
