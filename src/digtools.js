// Kivilapio ja kivikuokka: maan muokkauksen työkalut. Low poly -mallit ja yhteinen 64 x 64 px pikselitekstuuri samaan tyyliin
// kuin kivikirveessä (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Lapio: ohut liuskelaatta, jonka olat on lohkottu suoriksi (jalalle paikka) ja kärki pyöristetty. Laatta on kiilattu
// halkaistun varren rakoon ja sidottu ristiin nahalla. Varren päässä on poikkikapula kahvana.
// Kuokka: koivun koukkuhaara. Varsi on oksa ja kanta on rungon pala, johon on sidottu leveä, hiottu kiviterä poikittain
// varteen nähden (terän suu on z-suunnassa, terä osoittaa +X-suuntaan ja alas kohti kättä).
// Tekstuuri: varsi x 0-31, liuske x 32-63 / y 0-31, nahkasidos x 32-63 / y 32-47, kuori ja kanta x 32-63 / y 48-63.
import * as THREE from 'three';
import { flatGeo, prism, xf, hash, bent } from './axe.js';
import { loft, pixelTex } from './loft.js';

const PAL = {
  w: [[70, 48, 30], [102, 74, 46], [134, 100, 64], [164, 128, 84], [192, 156, 108], [214, 184, 136]],
  s: [[38, 43, 48], [56, 63, 69], [76, 85, 91], [98, 108, 113], [124, 134, 137], [160, 169, 169]],     // sinertävä liuske
  l: [[36, 22, 15], [66, 40, 25], [98, 62, 39], [134, 90, 58], [164, 118, 80]],
  b: [[44, 32, 24], [70, 52, 38], [98, 76, 56], [128, 104, 80]],
};

let _mat = null;
function mats() {
  if (_mat) return _mat;
  const map = pixelTex((put) => {
    // varsi: vuollut pinta, pitkät lastut ja pari oksankohtaa; kädensijan kohdalta kiillottunut vaaleammaksi
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      const col = x >> 2, len = 13 + ((hash(col, 7) * 6) | 0), sy = (y + ((hash(col, 2) * 13) | 0)) % len;
      let k = 2 + (col % 2); if (sy === 0) k = 0; else if (sy === 1) k = 5; else if ((x & 3) === 3) k--;
      if (y > 34 && y < 52 && k > 0 && k < 5) k++;
      for (const [kx, ky] of [[6, 14], [21, 28], [13, 58]]) { const d = Math.hypot((x - kx) / 1.3, (y - ky) / 1.9); if (d < 0.8) k = 0; else if (d < 1.5) k = 4; }
      put(x, y, PAL.w[k]);
    }
    // liuske: vaakasuorat kerrokset portaittain, reunassa lohkeamat (vaalea särmä, tumma juuri)
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const w = y + (x > 20 ? 4 : x > 9 ? 1 : 0), lay = w % 11;   // muutama leveä kerrosporras
      let k = lay === 0 ? 1 : lay === 1 ? 4 : lay > 6 ? 2 : 3;
      const e = Math.min(x, 31 - x, 31 - y);
      if (e < 3) { const f = (x + y) % 8; k = f === 0 ? 2 : f < 4 ? 5 : 4; } else if (e === 3) k = 2;
      put(32 + x, y, PAL.s[k]);
    }
    for (let y = 32; y < 48; y++) for (let x = 32; x < 64; x++) { const t = (x + (y - 32) * 2) % 8; put(x, y, PAL.l[y === 32 || y === 47 ? 0 : [0, 2, 3, 4, 3, 3, 2, 1][t]]); }
    for (let y = 48; y < 64; y++) for (let x = 32; x < 64; x++) { const s = (x + ((y - 48) >> 2) * 3) % 8; put(x, y, PAL.b[s === 0 ? 0 : s === 1 ? 3 : (y - 48) % 4 === 0 ? 1 : 2]); }
  });
  const o = { map, flatShading: true, side: THREE.DoubleSide };
  return (_mat = [new THREE.MeshLambertMaterial(o), new THREE.MeshPhongMaterial({ ...o, shininess: 30, specular: 0x2c3236 })]);
}
const U = (px) => px / 64, V = (px) => 1 - px / 64;
const lash = (y, r, rz, rx, x = 0, z = 0) => xf(prism([[-0.008, r], [0.008, r]], 8, U(32), U(64), V(32), V(48), 0.3), { rz, rx, t: [x, y, z] });
const pack = (wood, stone, name, grip) => {
  const [a, b] = mats(), g = new THREE.Group();
  g.add(new THREE.Mesh(flatGeo(wood), a), new THREE.Mesh(flatGeo(stone), b));
  return () => { const m = g.clone(); m.traverse((o) => { if (o.isMesh) o.castShadow = true; }); m.name = name; m.userData.grip = grip; return m; };
};

let _sh = null, _ho = null;
export function makeShovel() {
  if (!_sh) {
    const wood = [], off = (y) => [0, 0.006 * Math.sin((y + 0.6) * 3)];
    const P = [[-0.5, 0.0195], [-0.36, 0.0205], [-0.18, 0.021], [0, 0.0205], [0.2, 0.0205], [0.34, 0.0225], [0.42, 0.0235], [0.475, 0.021], [0.5, 0.0155]];
    wood.push(...bent(P.map(([y, r]) => [off(y)[0], y, off(y)[1], r]), 7, U(0), U(32), V(64), V(0), 0.2, 0.05, 4));
    // poikkikapula kädensijana (z-suunnassa, lavan leveyden mukaan)
    wood.push(...xf(prism([[-0.082, 0.014], [-0.074, 0.019], [0, 0.021], [0.072, 0.0185], [0.08, 0.013]], 6, U(0), U(32), V(46), V(20), 0.3), { rx: Math.PI / 2, t: [0, -0.505, 0] }));
    wood.push(...lash(-0.49, 0.026, 0, 0.6), ...lash(-0.49, 0.026, 0, -0.6));
    // lapa: leveys z-suunnassa, ohut x-suunnassa, hieman kovera; [y, puolileveys, paksuus]
    const rows = [[0.365, 0.03, 0.008], [0.378, 0.092, 0.0105], [0.4, 0.106, 0.0125], [0.48, 0.107, 0.014], [0.56, 0.101, 0.0135], [0.62, 0.084, 0.011], [0.657, 0.058, 0.008], [0.678, 0.024, 0.0045]];
    const stone = loft(rows.map(([y, w, t], i) => {
      const j = (s) => w * (1 + (hash(i, s) - 0.5) * 0.1), c = (z) => 0.014 * (z / 0.09) ** 2 - 0.005;
      return [[-1, 0], [-0.5, 1], [0.12, 1.1], [0.55, 0.9], [1, 0], [0.5, -1], [-0.08, -1.1], [-0.55, -0.9]].map(([u, s]) => { const z = u * (u < 0 ? j(1) : j(2)); return [c(z) + s * t, y + (Math.abs(u) === 1 ? (hash(i, 9) - 0.5) * 0.008 : 0), z]; });
    }), (p) => [47.5 + p[2] / 0.111 * 15.3, (p[1] - 0.36) / 0.32 * 31.5]);
    for (const [y, rz, rx] of [[0.425, 0, 0.75], [0.425, 0, -0.75], [0.462, 0, 0.1], [0.365, 0, 0.06], [0.348, 0, -0.08]]) wood.push(...lash(y, y > 0.4 ? 0.0295 : 0.0268, rz, rx));
    // lapallinen multaa: näkyy vain kaivaessa (player.js)
    const kasa = loft([[0.44, 0.03, 0.012], [0.47, 0.068, 0.036], [0.54, 0.078, 0.052], [0.6, 0.06, 0.034], [0.63, 0.026, 0.01]].map(([y, w, h], i) => [[-1, 0], [-0.55, 0.8], [0.1, 1], [0.6, 0.7], [1, 0], [0, -0.3]].map(([u, s], j) => [0.006 + s * h * (0.85 + hash(i, j) * 0.3), y, u * w])), (p) => [36 + (p[2] + 0.08) * 150, 50 + (p[1] - 0.44) * 60]);
    const mu = new THREE.Mesh(flatGeo(kasa), mats()[0]); mu.name = 'multa'; mu.visible = false;
    const tee = pack(wood, stone, 'kivilapio', -0.03); _sh = () => { const g = tee(); g.add(mu.clone()); return g; };
  }
  return _sh();
}

export function makeHoe() {
  if (!_ho) {
    const wood = [];
    // varsi kaartuu loivasti kantaan
    wood.push(...bent([[0.014, -0.6, 0, 0.0205], [0.006, -0.56, 0, 0.0245], [0, -0.36, 0.003, 0.021], [-0.004, -0.1, 0.002, 0.0205], [-0.003, 0.1, -0.002, 0.021], [0.002, 0.28, -0.002, 0.0225], [0.006, 0.39, 0, 0.026], [0.008, 0.44, 0, 0.029]], 7, U(0), U(32), V(64), V(0), 0.2, 0.05, 8));
    // kanta: rungon pala, kuori ulkosyrjällä; työntyy eteen ja hieman alas, takana lyhyt tynkä
    wood.push(...bent([[-0.055, 0.468, 0, 0.024], [-0.038, 0.466, 0, 0.034], [0.02, 0.456, 0, 0.037], [0.075, 0.434, 0, 0.031], [0.12, 0.412, 0, 0.024], [0.142, 0.402, 0, 0.018]], 7, U(32), U(64), V(63), V(49), 0.1, 0.07, 2));
    // terä: litteä, suuta kohti levenevä kivi kannan alapuolella; [matka, puolileveys z, paksuus]
    const ax = [0.9, -0.436], nx = [-0.436, -0.9], rows = [[0.02, 0.028, 0.012], [0.04, 0.04, 0.0175], [0.11, 0.05, 0.0195], [0.18, 0.062, 0.0185], [0.235, 0.073, 0.0145], [0.262, 0.079, 0.008], [0.274, 0.074, 0.002]];
    const stone = loft(rows.map(([d, w, t], i) => [[-1, 0], [-0.55, 1], [0.1, 1.12], [0.6, 0.9], [1, 0], [0.55, -1], [0, -1.05], [-0.6, -0.9]].map(([u, s]) => {
      const e = d * (1 - 0.05 * u * u) + (Math.abs(u) === 1 ? (hash(i, 4) - 0.5) * 0.006 : 0), h = 0.036 + s * t - 0.1 * d * d;
      return [0.005 + ax[0] * e + nx[0] * h, 0.458 + ax[1] * e + nx[1] * h, u * w];
    })), (p, k, ri) => [47.5 + p[2] / 0.081 * 15.3, rows[ri][0] / 0.274 * 31.5]);
    // sidokset kannan ja terän ympäri
    for (const [d, r, t] of [[0.052, 0.055, 0.08], [0.074, 0.054, -0.1], [0.097, 0.052, 0.06], [0.119, 0.05, -0.05]]) wood.push(...xf(prism([[-0.009, r * 0.93, 0, 0, r * 0.95], [0.009, r * 0.93, 0, 0, r * 0.95]], 8, U(32), U(64), V(32), V(48), 0.3), { rz: -Math.PI / 2 - 0.45 + t, t: [0.005 + ax[0] * d + nx[0] * 0.02, 0.458 + ax[1] * d + nx[1] * 0.02, 0] }));
    wood.push(...lash(0.42, 0.033, 0.12, 0.06, 0.007), ...lash(0.398, 0.031, -0.1, 0, 0.006));
    _ho = pack(wood, stone, 'kivikuokka', -0.1);
  }
  return _ho();
}
