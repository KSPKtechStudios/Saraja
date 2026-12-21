// Nuija (pahkanuija): koivun pahkasta tehty alkukantainen nuija. Low poly -malli ja 64 x 64 px pikselitekstuuri
// samaan tyyliin kuin kivikirveessä ja sarvihakussa (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Malli: nuoren koivun oksainen, hieman mutkainen varsi (punaruskea kuori, vaakasuorat valkeat huokoset ja koivun
// oksankohtien tummat "kulmakarvat"). Varren päässä on pahka: muhkurainen, epäsymmetrinen paise, josta kuori on
// kuorittu pois, jolloin näkyy pahkan kiemurteleva syy ja tummat silmut. Pahkassa on kaksi katkaistua juuren- tai
// oksantynkää ja muutama lyönnin murskaama kohta. Kahva on kääritty tuohisuikaleella kuten sarvihakussa,
// ja varren tyvessä on oksan luonnollinen paksunnos nuppina. Kiinnitys ja heilautus kuten kirveessä (axe.js).
// Tekstuuri: varsi x 0-31, pahka x 32-63 / y 0-39, tuohi x 32-63 / y 40-51, katkaisupinta x 32-63 / y 52-63.
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo, prism, xf, hash, bent } from './axe.js';

const PAL = {
  b: [[36, 22, 18], [62, 38, 30], [88, 56, 42], [114, 76, 56], [140, 100, 76]],                     // nuoren koivun kuori
  h: [[150, 128, 104], [196, 182, 158]],                                                            // kuoren huokoset
  p: [[46, 24, 12], [78, 44, 22], [110, 68, 34], [140, 94, 50], [170, 124, 70], [204, 164, 104]],  // pahkan syy
  t: [[36, 32, 30], [150, 120, 88], [214, 206, 190], [236, 230, 216], [250, 246, 236]],             // tuohi
};
// pahkan silmut [x, y, säde, kierre]: syy kiertyy niiden ympäri
const EYES = [[4, 4.5, 3.2], [15, 7.5, -3.6], [26, 3.5, 2.8], [9, 14.5, -3], [22, 15.5, 3.4], [2, 23.5, 3],
  [16, 23.5, -3.2], [28, 25.5, -2.8], [8, 31.5, 3.4], [21, 32.5, 3], [13, 37.5, -2.6], [29, 36.5, 2.8]];

function clubTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    // --- Varsi: koivun kuori. Lyhyet vaakasuorat huokoset riveittäin, tahkojen reunoissa sävyero, oksankohdissa
    //     tumma arpi ja sen yllä koivulle tyypillinen tumma, alaspäin kaartuva "kulmakarva". ---
    const knots = [[6, 9], [22, 24], [13, 46], [27, 55]];
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      if (y === 0 || y === 63) { put(x, y, PAL.p[4]); continue; }
      let k = 2 + (x % 4 === 3 ? 1 : 0) - (x % 4 === 0 ? 1 : 0), c = null;
      const row = Math.floor(y / 5), ly = y % 5, x0 = (hash(row, 31) * 32) | 0, x1 = (hash(row, 32) * 32) | 0;
      const dx0 = (x - x0 + 32) % 32, dx1 = (x - x1 + 32) % 32;
      if (ly === 2 && (dx0 < 4 || dx1 < 3)) c = PAL.h[dx0 === 0 || dx1 === 0 ? 0 : 1];       // huokonen
      else if (ly === 3 && (dx0 < 4 || dx1 < 3)) k = 1;                                        // sen varjo
      for (const [kx, ky] of knots) {
        let dx = Math.abs(x - kx); dx = Math.min(dx, 32 - dx);
        const d = Math.hypot(dx / 1.6, (y - ky) / 1.4);
        if (d < 1) { c = null; k = 0; }
        else if (d < 1.7) { c = null; k = 4; }
        const by = ky - 3 + dx * dx * 0.12;                                                    // kulmakarva
        if (dx <= 6 && Math.abs(y - by) < 0.8) { c = null; k = 0; }
      }
      put(x, y, c || PAL.b[Math.max(0, Math.min(4, k))]);
    }
    // --- Pahka: syy kiemurtelee silmujen ympäri (korkeuskäyrät kentästä, jossa jokainen silmu kiertää syytä),
    //     silmuissa tumma ydin ja vaalea reuna. Lyöntijäljet: murskattu tumma laikku vaaleine kuituineen. ---
    for (let y = 0; y < 40; y++) for (let x = 0; x < 32; x++) {
      let f = y * 0.3 + Math.sin(x * Math.PI / 8) * 0.8, eye = 99;
      for (const [ex, ey, s] of EYES) {
        let dx = x - ex; if (dx > 16) dx -= 32; if (dx < -16) dx += 32;
        const d = Math.hypot(dx * 2, ey - y);                                                  // pahkan ympärys venyttää tekstuurin u-suunnassa noin kaksinkertaiseksi
        f += s * Math.exp(-(d * d) / 30);                                                      // syy kaartuu silmun ympäri
        eye = Math.min(eye, d);
      }
      const ph = ((f % 3) + 3) % 3;
      let k = ph < 0.55 ? 1 : ph < 1.5 ? 3 : ph < 2.3 ? 4 : 2;
      if (eye < 0.8) k = 0; else if (eye < 2.3) k = 5;           // silmu: 1 x 2 tumma ydin, vaalea reuna
      if (y < 2) k = Math.min(k, 2);                                                            // kuoren raja pahkan tyvessä
      put(32 + x, y, PAL.p[k]);
    }
    for (const [cx, cy, rw, rh] of [[11, 24, 3.5, 2.2], [25, 10, 3, 2]]) for (let y = 0; y < 40; y++) for (let x = 0; x < 32; x++) {
      const d = Math.hypot((x - cx) / rw, (y - cy) / rh);
      if (d < 1) put(32 + x, y, d > 0.7 ? PAL.p[0] : PAL.p[(x + y) % 3 === 0 ? 4 : 1]);
    }
    // --- Tuohisuikale: valkoinen, vaakasuorat tummat huokoset, reunat ruskeat (kuten sarvihakussa) ---
    for (let y = 40; y < 52; y++) for (let x = 32; x < 64; x++) {
      const ly = y - 40;
      let k = ly === 0 || ly === 11 ? 1 : 3;
      if (k === 3 && (ly === 3 || ly === 8) && (x * 3 + ly) % 11 < 4) k = 0;
      else if (k === 3 && (x + ly) % 7 === 0) k = 2;
      else if (k === 3 && ly < 3) k = 4;
      put(x, y, PAL.t[k]);
    }
    // --- Katkaisupinta (tyngät ja varren pää): vuosirenkaat, tumma ydin, kuoren reunus ---
    for (let y = 52; y < 64; y++) for (let x = 32; x < 64; x++) {
      const d = Math.hypot(x - 47.5, (y - 57.5) * 2.6);
      const k = d > 14 ? 1 : d < 2 ? 1 : Math.floor(d) % 4 === 0 ? 3 : 4;
      put(x, y, PAL.p[k]);
    }
    g.putImageData(img, 0, 0);
  }, { mip: false });
}

// Pahka: prisma, jonka kärjet työnnetään ulos muutaman kiinteän kyhmyn suuntaan (sileä kenttä suunnasta, joten
// vierekkäiset kolmiot pysyvät kiinni toisissaan)
const LOBES = [[0.9, 0.3, 0.2, 0.42], [-0.6, 0.1, 0.8, 0.34], [-0.4, 0.5, -0.8, 0.38], [0.2, 0.9, 0.3, 0.16], [0.5, -0.3, -0.8, 0.3], [-0.95, -0.2, -0.1, 0.28], [0.6, -0.1, 0.8, 0.24], [-0.3, 0.8, -0.1, 0.14]];
function burl(rings, n, u0, u1, v0, v1, cy) {
  const L = LOBES.map(([x, y, z, a]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, a]; });
  const push = (p) => {
    const dx = p[0], dy = p[1] - cy, dz = p[2], l = Math.hypot(dx, dy, dz) || 1;
    let s = 1;
    for (const [x, y, z, a] of L) { const c = (dx * x + dy * y + dz * z) / l; if (c > 0.45) s += a * ((c - 0.45) / 0.55) ** 2; }
    return [dx * s, cy + dy * s, dz * s];
  };
  return prism(rings, n, u0, u1, v0, v1, 0.2).map((tri) => tri.map((q) => ({ p: push(q.p), uv: q.uv })));
}

let _club = null;
export function makeClub() {
  if (!_club) {
    const U = (px) => px / 64, V = (px) => 1 - px / 64;
    const tris = [];
    // varsi: hieman mutkainen koivunoksa, tyvessä luonnollinen paksunnos nuppina, paksunee pahkaa kohti
    tris.push(...bent([[0.002, -0.215, 0, 0.022], [0.001, -0.2, 0, 0.027], [0, -0.185, 0, 0.022], [-0.003, -0.12, 0.001, 0.019], [-0.001, -0.04, 0.002, 0.02],
      [0.004, 0.05, 0, 0.021], [0.006, 0.13, -0.002, 0.022], [0.002, 0.21, -0.001, 0.025], [-0.002, 0.28, 0, 0.03], [-0.002, 0.31, 0, 0.034]],
      7, U(0), U(32), V(0), V(64) + 0.001, 0.3, 0.12, 4));
    // varren pään katkaisupinta
    tris.push(...xf(prism([[-0.003, 0.023], [0, 0.023]], 7, U(36), U(60), V(53), V(63)), { t: [0.002, -0.215, 0] }));
    // oksantyngät varressa
    for (const [y, rz, rx, l, r] of [[0.06, 1.1, 0.5, 0.026, 0.008], [0.2, -1.0, -2.3, 0.022, 0.007], [-0.07, 0.9, 2.5, 0.016, 0.006]])
      tris.push(...xf(prism([[0, r], [l * 0.8, r * 0.85], [l, r * 0.7]], 5, U(0), U(8), V(20), V(26)), { rz, rx, t: [0, y, 0] }));
    // pahka: leveä, epäsymmetrinen paise varren päässä (kuorittu: syy näkyy)
    const CY = 0.39;
    tris.push(...burl([[0.3, 0.034], [0.315, 0.054, 0.003], [0.34, 0.068, 0.005, 0.002], [0.375, 0.074, 0.004, -0.002], [0.41, 0.072, -0.002, -0.003],
      [0.44, 0.062, -0.004], [0.462, 0.044, -0.002], [0.474, 0.016]], 11, U(32), U(64), V(0), V(40), CY));
    // katkaistut juurentyngät pahkassa: kuori päällä, päässä vaalea katkaisupinta
    for (const [rz, rx, y, l, r] of [[1.4, 0.35, 0.39, 0.13, 0.017], [-1.25, -2.4, 0.41, 0.118, 0.014], [0.55, 1.9, 0.43, 0.105, 0.012]]) {
      tris.push(...xf(prism([[0.03, r * 1.25], [l * 0.75, r], [l, r * 0.85]], 6, U(0), U(12), V(30), V(40), 0.4), { rz, rx, t: [0, y, 0] }));
      tris.push(...xf(prism([[l, r * 0.85], [l + 0.002, r * 0.8]], 6, U(37), U(58), V(54), V(62)), { rz, rx, t: [0, y, 0] }));
    }
    // tuohikääre kahvassa: limittäiset, vuorotellen kallistuvat kierrokset
    for (let i = 0; i < 4; i++) {
      const y = -0.155 + i * 0.034, r = 0.0215 + (i % 2) * 0.0008;
      tris.push(...xf(prism([[-0.017, r], [0.017, r + 0.0006]], 9, U(32), U(64), V(40), V(52), 0.3 + i), { rz: (i % 2 ? -1 : 1) * 0.12, rx: (i % 2 ? 1 : -1) * 0.05, t: [-0.002, y, 0.001] }));
    }
    // suikaleen irtonainen pää
    tris.push(...xf([[{ p: [0, 0, 0], uv: [U(33), V(41)] }, { p: [0.012, -0.004, 0], uv: [U(44), V(41)] }, { p: [0.004, -0.03, 0], uv: [U(36), V(51)] }]], { t: [0.019, -0.035, 0.01] }));
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(flatGeo(tris), new THREE.MeshLambertMaterial({ map: clubTexture(), flatShading: true, side: THREE.DoubleSide })));
    _club = grp;
  }
  const m = _club.clone();
  m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  m.name = 'nuija';
  return m;
}
