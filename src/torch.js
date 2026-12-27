// Soihtu: tervaspäresoihtu. Low poly -malli ja 64 x 64 px pikselitekstuuri samaan tyyliin kuin kivikirveessä
// (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Malli: varsi on kuorellinen männynoksa, jonka yläosa on noen mustaama ja johon on valunut pihkaa. Varren päähän
// on sidottu kuitunarulla nippu tervaspäreitä: pihkaisesta männyn sydänpuusta lohkottuja ohuita säleitä
// (punaruskeaa, kullanvärisiä pihkajuovia). Päreiden päät ovat hiiltyneet mustiksi, ja hiiltymän rajalla hehkuu
// kekäle. Varressa ei ole kulunutta kahvakohtaa (jokainen esine omanlaisensa).
// Liekki on yhteinen realistinen varjostinliekki (flame.js), joka lepattaa ja kallistuu tuulen mukana.
// Kiinnitys: varsi +Y, ote origossa; liekin tyvi y 0.44 (main.js sijoittaa valon ja kipinät noin y 0.6).
// Tekstuuri: varsi x 0-31, päre x 32-63 / y 0-31 (v 0 = hiiltynyt pää), naru x 32-63 / y 32-47,
// pihka x 32-63 / y 48-63.
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo, prism, xf, hash, bent } from './axe.js';
import { makeFlame, resetFlame } from './flame.js';

const PAL = {
  b: [[40, 33, 26], [62, 51, 40], [86, 72, 57], [110, 95, 76], [132, 116, 94]],                 // varren kuori
  w: [[110, 82, 52], [150, 116, 76], [186, 152, 104], [214, 184, 136]],                          // paljas puu
  r: [[92, 40, 22], [128, 62, 30], [164, 88, 42], [196, 122, 58], [226, 168, 84]],               // tervaspuu
  h: [[14, 12, 12], [30, 26, 24], [52, 44, 40], [200, 70, 20], [255, 150, 40]],                  // hiiltynyt ja kekäle
  c: [[52, 42, 28], [92, 76, 50], [130, 110, 76], [166, 146, 104], [198, 180, 136]],             // kuitunaru
  p: [[110, 56, 14], [168, 96, 24], [214, 146, 46], [246, 200, 104]],                            // pihka
};

export function torchTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    // --- Varsi (y 0 = yläpää): kuori pystyhalkeamin ja oksankohdin; yläosa noen mustaama (liukuu alas
    //     sakaraisena rajana), kaksi valunutta pihkajuovaa ---
    const knots = [[6, 22, 2, 3], [22, 38, 1.8, 2.6], [13, 56, 2, 2.6]];
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      if (y === 63) { put(x, y, PAL.w[2]); continue; }
      let k = 2 + (x % 4 === 3 ? 1 : 0), c = null;
      if (x % 4 === 1 && (y + ((hash(x, 33) * 9) | 0)) % 9 < 6) k = 0;
      for (const [kx, ky, rw, rh] of knots) {
        let dx = Math.abs(x - kx); dx = Math.min(dx, 32 - dx);
        const d = Math.hypot(dx / rw, (y - ky) / rh);
        if (d < 1.9) k = d < 0.55 ? 0 : d < 1.0 ? 10 : d < 1.3 ? 1 : 4;
      }
      const soot = 10 + ((hash(x >> 1, 36) * 8) | 0);
      if (y < soot) c = PAL.h[y < soot - 3 ? 1 : 2];
      for (const [px, len] of [[9, 26], [25, 18]]) if ((x === px || x === px + 1) && y < len) c = PAL.p[y === len - 1 ? 3 : x === px ? 2 : 1];
      put(x, y, c || (k === 10 ? PAL.w[2] : PAL.b[Math.min(4, k)]));
    }
    // --- Tervaspäre (u = leveys, v 0 = pää): punaruskea sydänpuu pitkittäisin syin ja kullanvärisin pihkajuovin;
    //     pää hiiltynyt rosoisella rajalla, rajalla hehkuva kekäle ---
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const edge = 7 + ((hash(x >> 1, 51) * 5) | 0);
      let c;
      if (y < edge - 1) c = PAL.h[y < 3 ? 0 : (x + y) % 4 === 0 ? 2 : 1];
      else if (y === edge - 1) c = PAL.h[hash(x, 52) < 0.5 ? 4 : 3];
      else if (y === edge) c = PAL.h[2];
      else {
        let k = x % 5 === 0 ? 1 : x % 5 === 2 ? 3 : 2;                                          // syy
        if (x % 11 === 6 && (y + x) % 7 < 5) c = PAL.p[(y & 1) ? 3 : 2];                        // pihkajuova
        c = c || PAL.r[k];
      }
      put(32 + x, y, c);
    }
    // --- Kuitunaru ---
    for (let y = 32; y < 48; y++) for (let x = 32; x < 64; x++) {
      const ly = y - 32; let k;
      if (ly % 5 === 4) k = 0; else { k = [1, 2, 3, 4, 2][(x + (ly % 5) * 2) % 5]; if (ly % 5 === 0) k = Math.max(1, k - 1); }
      put(x, y, PAL.c[k]);
    }
    // --- Pihka: kiiltävä, valuva ---
    for (let y = 48; y < 64; y++) for (let x = 32; x < 64; x++) {
      const ly = y - 48; let k = ly < 4 ? 3 : ly < 9 ? 2 : 1;
      if ((x + ly) % 7 === 0) k = 0;
      put(x, y, PAL.p[k]);
    }
    g.putImageData(img, 0, 0);
  }, { mip: false });
}

const _torch = {};
// lit = false: sammunut soihtu (ei liekkiä)
export function makeTorch(lit = true) {
  if (!_torch[lit]) {
    const U = (px) => px / 64, V = (px) => 1 - px / 64;
    const tris = [];
    // varsi: kuorellinen oksa, pieni mutka, yläpää päreniputin sisällä
    tris.push(...bent([[0.002, -0.2, 0, 0.0175], [0, -0.1, 0.001, 0.0185], [-0.002, 0.04, 0.001, 0.019], [0.002, 0.18, -0.001, 0.0195], [0.003, 0.3, 0, 0.02]],
      7, U(0), U(32), V(64), V(0), 0.3, 0.06, 7));
    // pää: tiivis nippu tervaspäreitä. Sisällä umpinainen ydin (ei rakoja), sen ympärillä yhdeksän litteää
    // sälettä leveä puoli ulospäin, tiukasti vierekkäin. Säleet ovat eri pituisia, joten hiiltynyt latva on rosoinen.
    tris.push(...prism([[0.23, 0.02], [0.3, 0.023], [0.385, 0.025], [0.395, 0.02]], 9, U(32), U(64), V(0), V(32), 0.1));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + hash(i, 80) * 0.15, L = 0.155 + hash(i, 81) * 0.035, spread = 0.03 + hash(i, 82) * 0.04;
      const slat = prism([[0, 0.0095], [L, 0.0095]], 4, U(32 + (i % 3) * 2), U(62 - (i % 2) * 3), V(0), V(32), Math.PI / 4)
        .map((tri) => tri.map((q) => ({ p: [q.p[0] * 1.35, q.p[1], q.p[2] * 0.5], uv: q.uv })));       // litteä säle
      const rot = new THREE.Matrix4().makeRotationY(-a + Math.PI / 2);                                  // leveä puoli ulos
      const tilt = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), spread);
      const off = new THREE.Vector3(Math.cos(a) * 0.0245, 0.235, Math.sin(a) * 0.0245), v = new THREE.Vector3();
      tris.push(...slat.map((tri) => tri.map((q) => ({ p: v.set(...q.p).applyMatrix4(rot).applyMatrix4(tilt).add(off).toArray(), uv: q.uv }))));
    }
    // sidonta: kaksi leveää narukierrosta nipun tyvellä
    for (const [y, r, rz] of [[0.258, 0.032, 0.04], [0.29, 0.0335, -0.035]])
      tris.push(...xf(prism([[-0.008, r], [0.008, r]], 12, U(32), U(64), V(32), V(48), 0.2), { rz, t: [0, y, 0] }));
    // pihkaa valunut nipusta varteen: kolme meripihkan väristä noroa
    for (const [ang, len] of [[0.6, 0.05], [2.5, 0.035], [4.4, 0.065]])
      tris.push(...xf(prism([[-len, 0.0025], [-len * 0.6, 0.004], [0, 0.0045]], 5, U(32), U(64), V(48), V(64)), { t: [Math.cos(ang) * 0.019, 0.235, Math.sin(ang) * 0.019] }));
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(flatGeo(tris), new THREE.MeshLambertMaterial({ map: torchTexture(), flatShading: true, side: THREE.DoubleSide })));
    // liekki: realistinen varjostinliekki, tyvi päreiden päiden kohdalla
    const flame = makeFlame(0.19, 0.36, { seed: 3, bright: 1.0 });
    flame.position.y = 0.37;
    if (lit) grp.add(flame);
    _torch[lit] = grp;
  }
  const m = _torch[lit].clone();
  m.traverse((o) => { if (o.isMesh && o.name !== 'liekki') o.castShadow = true; });
  if (lit) resetFlame(m.getObjectByName('liekki'));                 // oma lepatuksen vaihe ja oma fysiikkatila
  m.name = lit ? 'soihtu' : 'sammunutsoihtu';
  return m;
}
