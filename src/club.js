// Nuija (piikkinuija): pesäpallomailan muotoinen puunuija, jonka paksuun päähän on sidottu teräviksi vuoltuja
// oksia piikeiksi. Low poly -malli ja 64 x 64 px pikselitekstuuri samaan tyyliin kuin kivikirveessä ja sarvihakussa
// (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Malli: puukolla veistetty kuorittu varsi, joka on kahvasta ohut ja paksunee tasaisesti kohti pyöristettyä päätä;
// tyvessä pieni nuppi, ettei nuija lennä kädestä. Pään ympärille on asetettu kuusi kuorellista oksaa pitkittäin,
// ja niiden vuollut kärjet taipuvat ulos ja ylös piikeiksi. Oksat on sidottu kahdella kuitunarukierroksella.
// Kahvassa on tuohikääre. Kiinnitys ja heilautus kuten kirveessä (axe.js).
// Tekstuuri: varsi x 0-31, piikkioksa x 32-63 / y 0-31, tuohi x 32-63 / y 32-47, naru x 32-63 / y 48-63.
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo, prism, xf, hash, bent } from './axe.js';

const PAL = {
  w: [[46, 30, 18], [74, 50, 30], [104, 72, 44], [136, 98, 62], [170, 130, 86], [204, 166, 116]],   // veistetty puu
  b: [[40, 33, 26], [62, 51, 40], [86, 72, 57], [110, 95, 76], [132, 116, 94]],                     // oksan kuori
  s: [[110, 82, 52], [150, 116, 76], [186, 152, 104], [214, 184, 136], [236, 214, 172]],            // vuoltu kärki
  t: [[36, 32, 30], [150, 120, 88], [214, 206, 190], [236, 230, 216], [250, 246, 236]],             // tuohi
  c: [[52, 42, 28], [92, 76, 50], [130, 110, 76], [166, 146, 104], [198, 180, 136]],                // kuitunaru
};

function clubTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    // --- Varsi (y 0 = pää): puukon veistämät pitkät lastut. Jokaisella lastulla on tumma kolo ja vaalea reuna,
    //     tahkojen reunoissa sävyero, syy ohuina pystyviivoina. Muutama oksankohta. Pää on lyönneistä tummunut.
    const knots = [[6, 20], [21, 33], [13, 50]];
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      const col = x >> 2, off = (hash(col, 9) * 12) | 0, len = 9 + ((hash(col, 4) * 6) | 0);
      const sy = (y + off + (x & 3)) % len;
      let k = 3 + (col % 2);
      if (sy === 0) k = 1; else if (sy === 1) k = 5;
      else if ((x & 3) === 0) k = 4; else if ((x & 3) === 3) k = 2;
      if (k > 1 && x % 7 === 5 && hash(x, y >> 2) < 0.6) k--;
      if (y < 8 && k > 1) k--;                                                                 // kolhiintunut pää
      for (const [kx, ky] of knots) {
        let dx = Math.abs(x - kx); dx = Math.min(dx, 32 - dx);
        const d = Math.hypot(dx / 1.5, (y - ky) / 2.2);
        if (d < 0.7) k = 0; else if (d < 1.4) k = 2;
      }
      if (y === 63) k = 4;
      put(x, y, PAL.w[k]);
    }
    // --- Piikkioksa (y 0 = tyvi, 31 = kärki): kuorta halkeamineen, kärki vuoltu vaaleaksi viistein lastuin ---
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      let c;
      const cut = 18 + ((hash(x >> 1, 40) * 4) | 0);                                           // vuollun osan repaleinen raja
      if (y >= cut) { const k = y === cut ? 0 : (x + y) % 5 === 0 ? 1 : y > 28 ? 4 : (x & 3) === 0 ? 3 : 2; c = PAL.s[k]; }
      else { let k = 2 + (x % 4 === 3 ? 1 : 0); if (x % 4 === 1 && (y + ((hash(x, 3) * 9) | 0)) % 9 < 6) k = 0; if (y === cut - 1) k = 4; c = PAL.b[k]; }
      put(32 + x, y, c);
    }
    // --- Tuohisuikale (kuten sarvihakussa) ---
    for (let y = 32; y < 48; y++) for (let x = 32; x < 64; x++) {
      const ly = y - 32;
      let k = ly === 0 || ly === 15 ? 1 : 3;
      if (k === 3 && (ly === 4 || ly === 10) && (x * 3 + ly) % 11 < 4) k = 0;
      else if (k === 3 && (x + ly) % 7 === 0) k = 2;
      else if (k === 3 && ly < 3) k = 4;
      put(x, y, PAL.t[k]);
    }
    // --- Kuitunaru (kuten kivikirveessä) ---
    for (let y = 48; y < 64; y++) for (let x = 0; x < 32; x++) {
      const ly = y - 48; let k;
      if (ly % 5 === 4) k = 0; else { k = [1, 2, 3, 4, 2][(x + (ly % 5) * 2) % 5]; if (ly % 5 === 0) k = Math.max(1, k - 1); }
      put(32 + x, y, PAL.c[k]);
    }
    g.putImageData(img, 0, 0);
  }, { mip: false });
}

// varren säde korkeudella y: kahva ohut, paksunee tasaisesti päätä kohti
const rad = (y) => y < -0.06 ? 0.02 : 0.02 + 0.026 * Math.min(1, (y + 0.06) / 0.46) ** 1.3;

let _club = null;
export function makeClub() {
  if (!_club) {
    const U = (px) => px / 64, V = (px) => 1 - px / 64;
    const tris = [];
    // varsi: tyvinuppi, ohut kahva, tasaisesti paksuneva maila ja pyöristetty pää
    const rings = [[-0.215, 0.018], [-0.205, 0.027], [-0.19, 0.027], [-0.178, 0.02]];
    for (let y = -0.1; y <= 0.4501; y += 0.05) rings.push([y, rad(y) * (1 + (hash(Math.round(y * 100), 6) - 0.5) * 0.06)]);
    rings.push([0.475, rad(0.42) * 0.98], [0.5, rad(0.42) * 0.86], [0.515, rad(0.42) * 0.58], [0.522, 0.012]);
    tris.push(...prism(rings, 8, U(0), U(32), V(0), V(64) + 0.001, 0.2));
    // piikkioksat kahdessa kerroksessa: oksa makaa pään kylkeä vasten narusidonnan alla, ja sen vuoltu kärki
    // taipuu sidonnan yläpuolella ulos ja hieman ylös piikiksi. Ylempi kerros on 45° kierrossa alempaan nähden.
    const SP = [];
    for (let i = 0; i < 4; i++) SP.push([i * Math.PI / 2 + 0.3, 0.24, 0.34, 0.0085]);
    for (let i = 0; i < 4; i++) SP.push([i * Math.PI / 2 + 0.3 + Math.PI / 4, 0.33, 0.43, 0.008]);
    SP.forEach(([a, y0, ye, r], i) => {
      const ca = Math.cos(a), sa = Math.sin(a), L = 0.95 + hash(i, 12) * 0.2;
      const P = (y, o, rr) => { const R = rad(Math.min(y, 0.45)) * 0.94 + r * 0.7 + o; return [ca * R, y, sa * R, rr]; };
      tris.push(...bent([P(y0, 0, r * 0.7), P(y0 + 0.02, 0, r), P(ye - 0.02, 0.001, r), P(ye, 0.006 * L, r * 0.95), P(ye + 0.012 * L, 0.024 * L, r * 0.75),
        P(ye + 0.022 * L, 0.044 * L, r * 0.45), P(ye + 0.03 * L, 0.066 * L, 0.0004)], 5, U(32), U(64), V(0), V(31), a, 0.15, i + 3));
    });
    // sidonta: narukierros kummankin kerroksen oksien päällä
    for (const [y, rz, rx] of [[0.315, 0.08, -0.05], [0.405, -0.06, 0.07]])
      tris.push(...xf(prism([[-0.009, rad(y) + 0.013], [0.009, rad(y) + 0.0135]], 10, U(32), U(64), V(48), V(64), 0.4), { rz, rx, t: [0, y, 0] }));
    // tuohikääre kahvassa: limittäiset, vuorotellen kallistuvat kierrokset
    for (let i = 0; i < 4; i++) {
      const y = -0.155 + i * 0.034, r = 0.0215 + (i % 2) * 0.0008;
      tris.push(...xf(prism([[-0.017, r], [0.017, r + 0.0006]], 9, U(32), U(64), V(32), V(48), 0.3 + i), { rz: (i % 2 ? -1 : 1) * 0.12, rx: (i % 2 ? 1 : -1) * 0.05, t: [0, y, 0] }));
    }
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(flatGeo(tris), new THREE.MeshLambertMaterial({ map: clubTexture(), flatShading: true, side: THREE.DoubleSide })));
    _club = grp;
  }
  const m = _club.clone();
  m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  m.name = 'nuija';
  return m;
}
