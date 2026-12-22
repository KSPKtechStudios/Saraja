// Nuija: pesäpallomailan muotoinen puunuija. Low poly -malli ja 64 x 64 px pikselitekstuuri samaan tyyliin kuin
// kivikirveessä ja sarvihakussa (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Malli: puukolla veistetty kuorittu maila, joka on kahvasta ohut ja paksunee tasaisesti kohti pyöristettyä päätä.
// Puu on kasvanut hieman kieroon, joten maila mutkittelee loivasti. Kyljessä on pari oksankohtaa: tasaiseksi
// vuollut oksantynkä tummine sydämineen. Tyvessä pieni nuppi, ettei nuija lennä kädestä, ja kahvassa on
// raakanahkainen hihna kierrettynä, sen pää roikkuu vapaana. Kiinnitys ja heilautus kuten kirveessä (axe.js).
// Tekstuuri: varsi x 0-31, oksankohta x 32-63 / y 0-31, nahkahihna x 32-63 / y 32-47.
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo, xf, prism, hash, bent } from './axe.js';

const PAL = {
  w: [[46, 30, 18], [74, 50, 30], [104, 72, 44], [136, 98, 62], [170, 130, 86], [204, 166, 116]],   // veistetty puu
  l: [[40, 24, 16], [70, 42, 26], [102, 64, 40], [136, 92, 60], [168, 124, 84]],                    // raakanahka
};

function clubTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    // --- Varsi (y 0 = pää): puukon veistämät pitkät lastut. Jokaisella lastulla on tumma kolo ja vaalea reuna,
    //     tahkojen reunoissa sävyero, syy ohuina pystyviivoina. Pää on lyönneistä tummunut.
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      const col = x >> 2, off = (hash(col, 9) * 12) | 0, len = 9 + ((hash(col, 4) * 6) | 0);
      const sy = (y + off + (x & 3)) % len;
      let k = 3 + (col % 2);
      if (sy === 0) k = 1; else if (sy === 1) k = 5;
      else if ((x & 3) === 0) k = 4; else if ((x & 3) === 3) k = 2;
      if (k > 1 && x % 7 === 5 && hash(x, y >> 2) < 0.6) k--;
      if (y < 8 && k > 1) k--;                                                                 // kolhiintunut pää
      if (y === 63) k = 4;
      put(x, y, PAL.w[k]);
    }
    // --- Oksankohta (keskipiste 16, 16): tumma sydän, vaaleat vuosirenkaat, reunalla tumma rengas ---
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x - 15.5, (y - 15.5) * 1.15);
      const k = d < 4 ? 0 : d > 13 ? 2 : Math.floor(d) % 3 === 0 ? 1 : d > 11 ? 3 : 4;
      put(32 + x, y, PAL.w[k]);
    }
    // --- Nahkahihna: kierrokset vinoina raitoina, saumassa tumma rako, kulunut vaalea harja ---
    for (let y = 32; y < 48; y++) for (let x = 32; x < 64; x++) {
      const ly = y - 32, t = (x + ly * 2) % 8;
      let k = ly === 0 || ly === 15 ? 0 : [1, 2, 3, 4, 3, 2, 2, 1][t];
      if (k > 1 && (x * 5 + ly * 3) % 23 === 0) k--;                                               // naarmut
      put(x, y, PAL.l[k]);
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
    // maila: tyvinuppi, ohut kahva, tasaisesti paksuneva runko ja pyöristetty pää. Keskilinja mutkittelee loivasti.
    const bend = (y) => [0.007 * Math.sin((y + 0.21) * 7.5) - 0.004 * (y + 0.21), 0.004 * Math.sin((y + 0.21) * 4.2 + 1)];
    const pts = [[-0.215, 0.018], [-0.207, 0.027], [-0.19, 0.027], [-0.178, 0.02], [-0.12, 0.02]];
    for (let y = -0.06; y <= 0.4501; y += 0.05) pts.push([y, rad(y) * (1 + (hash(Math.round(y * 100), 6) - 0.5) * 0.06)]);
    pts.push([0.48, rad(0.42) * 0.97], [0.503, rad(0.42) * 0.84], [0.518, rad(0.42) * 0.56], [0.525, 0.003]);
    tris.push(...bent(pts.map(([y, r]) => { const [x, z] = bend(y); return [x, y, z, r]; }), 8, U(0), U(32), V(64) + 0.001, V(0), 0.2, 0.05, 2));
    // oksankohdat: matala, tasaiseksi vuollut tynkä
    for (const [y, a] of [[0.12, 0.6], [0.31, 3.4]]) {
      const [x, z] = bend(y), R = rad(y) * 0.95, ca = Math.cos(a), sa = Math.sin(a);
      tris.push(...xf(prism([[-0.004, 0.017], [0.004, 0.015], [0.008, 0.011], [0.01, 0.006]], 7, U(32), U(64), V(0), V(32)), { rz: -Math.PI / 2 + 0.25, t: [0, 0, 0] })
        .map((tri) => tri.map((q) => { const [px, py, pz] = q.p; return { p: [x + ca * (px + R) - sa * pz, y + py, z + sa * (px + R) + ca * pz], uv: q.uv }; })));
    }
    // nahkahihna kahvassa: limittäiset, vuorotellen kallistuvat kierrokset ja vapaana roikkuva pää
    for (let i = 0; i < 5; i++) {
      const y = -0.16 + i * 0.027, r = 0.0212 + (i % 2) * 0.0008, [x, z] = bend(y);
      tris.push(...xf(prism([[-0.0135, r], [0.0135, r + 0.0006]], 9, U(32), U(64), V(32), V(48), 0.3 + i), { rz: (i % 2 ? -1 : 1) * 0.14, rx: (i % 2 ? 1 : -1) * 0.06, t: [x, y, z] }));
    }
    { const [x, z] = bend(-0.05), q = (px, py, u, v) => ({ p: [x + 0.0245 - py * 0.08, -0.04 + py, z + px], uv: [U(u), V(v)] });
      tris.push([q(-0.006, 0, 33, 33), q(0.006, 0, 40, 33), q(0.007, -0.06, 40, 46)], [q(-0.006, 0, 33, 33), q(0.007, -0.06, 40, 46), q(-0.003, -0.062, 33, 46)]); }
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(flatGeo(tris), new THREE.MeshLambertMaterial({ map: clubTexture(), flatShading: true, side: THREE.DoubleSide })));
    _club = grp;
  }
  const m = _club.clone();
  m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  m.name = 'nuija'; m.userData.radius = rad; m.userData.grip = -0.115;   // ote nahkahihnan kohdalta, nupin yläpuolelta
  return m;
}
