// Soihtu: tuohisoihtu. Low poly -malli ja 64 x 64 px pikselitekstuuri samaan tyyliin kuin kivikirveessä
// (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Malli: varsi on kuorellinen oksa, jonka yläpää on halkaistu. Rakoon on kiilattu nippu kääröiksi rullattua tuohta,
// ja nippu on sidottu kuitunarulla. Tuohirullien yläpäät ovat hiiltyneet mustiksi, ja reunoilla hehkuu kekäleen
// oranssi. Kyljillä on valunutta, kullanruskeaa pihkaa. Liekki on kolme ristikkäistä tasoa käsin piirretyllä
// pikseliliekillä, ja se lepattaa (korkeus ja leveys vaihtelevat ajan mukaan).
// Kiinnitys: varsi +Y, ote origossa; liekin keskikohta noin y 0.58 (main.js sijoittaa valon ja kipinät sinne).
// Tekstuuri: varsi x 0-31, tuohirulla x 32-63 / y 0-31 (v 0 = hiiltynyt yläpää), naru x 32-63 / y 32-47,
// pihka x 32-63 / y 48-63. Liekki: oma 16 x 32 -tekstuuri läpinäkyvyydellä.
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo, prism, xf, hash, bent } from './axe.js';

const PAL = {
  b: [[40, 33, 26], [62, 51, 40], [86, 72, 57], [110, 95, 76], [132, 116, 94]],                 // varren kuori
  w: [[110, 82, 52], [150, 116, 76], [186, 152, 104], [214, 184, 136]],                          // paljas puu
  t: [[44, 38, 34], [150, 120, 88], [214, 206, 190], [236, 230, 216], [250, 246, 236]],          // tuohi
  h: [[14, 12, 12], [30, 26, 24], [52, 44, 40], [200, 70, 20], [255, 150, 40]],                  // hiiltynyt ja kekäle
  c: [[52, 42, 28], [92, 76, 50], [130, 110, 76], [166, 146, 104], [198, 180, 136]],             // kuitunaru
  p: [[110, 56, 14], [168, 96, 24], [214, 146, 46], [246, 200, 104]],                            // pihka
};

function torchTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    // --- Varsi (y 0 = yläpää): kuori pystyhalkeamin, oksankohdat, kahvan kohta kulunut ---
    const knots = [[6, 14, 2, 3], [22, 30, 1.8, 2.6], [13, 58, 2, 2.6]];
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      if (y === 63) { put(x, y, PAL.w[2]); continue; }
      let k = 2 + (x % 4 === 3 ? 1 : 0);
      if (x % 4 === 1 && (y + ((hash(x, 33) * 9) | 0)) % 9 < 6) k = 0;
      let worn = y >= 34 + ((hash(x, 34) * 4) | 0) && y <= 54 - ((hash(x, 35) * 3) | 0) && !(x % 7 === 3 && y % 6 < 3);
      if (worn) k = x % 5 === 0 ? 1 : 2;
      if (y < 6) { worn = false; k = Math.max(0, k - 2); }                                     // noen tummentama yläpää
      for (const [kx, ky, rw, rh] of knots) {
        let dx = Math.abs(x - kx); dx = Math.min(dx, 32 - dx);
        const d = Math.hypot(dx / rw, (y - ky) / rh);
        if (d < 1.9) { worn = false; k = d < 0.55 ? 0 : d < 1.0 ? 10 : d < 1.3 ? 1 : 4; }
      }
      put(x, y, k === 10 ? PAL.w[2] : worn ? PAL.w[Math.min(3, k)] : PAL.b[Math.min(4, k)]);
    }
    // --- Tuohirulla: yläosa hiiltynyt (rosoinen raja), rajalla hehkuvat kekäleet, alla valkoinen tuohi tummin
    //     vaakahuokosin ja kääröjen saumoin ---
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const edge = 8 + ((hash(x >> 1, 51) * 5) | 0);                                           // hiiltymisen raja
      let c;
      if (y < edge - 1) c = PAL.h[y < 3 ? 0 : (x + y) % 4 === 0 ? 2 : 1];
      else if (y === edge - 1) c = PAL.h[hash(x, 52) < 0.5 ? 4 : 3];                           // kekäle
      else if (y === edge) c = PAL.h[2];
      else {
        let k = 3;
        if ((y === edge + 6 || y === edge + 13 || y === 29) && (x * 3 + y) % 11 < 4) k = 0;   // huokosrivit
        else if (x % 8 === 0) k = 1;                                                           // kääröjen sauma
        else if (x % 8 === 1) k = 4;
        else if ((x + y) % 9 === 0) k = 2;
        c = PAL.t[k];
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

// Liekki 16 x 32: käsin määritelty muoto riveittäin (leveys ja keskikohdan heitto), kolme kerrosta: punainen reuna,
// oranssi, keltainen ja vaalea ydin alhaalla.
const FLAME_W = [0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7, 7, 7, 7, 6, 6, 5, 5, 4, 2];   // y 0 = huippu
const FLAME_O = [2, 2, 1, 1, 1, 0, 0, 0, -1, -1, -1, -1, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
function flameTexture() {
  return canvasTex(16, 32, (g) => {
    const img = g.createImageData(16, 32);
    for (let y = 0; y < 32; y++) {
      const w = FLAME_W[y], o = FLAME_O[y];
      for (let x = 0; x < 16; x++) {
        const d = Math.abs(x + 0.5 - 8 - o);
        if (d > w) continue;
        const r = w > 0 ? d / w : 0;
        const c = r > 0.8 || y < 4 ? [206, 60, 18] : r > 0.5 || y < 10 ? [246, 128, 32] : y > 18 && r < 0.3 ? [255, 244, 196] : [255, 196, 64];
        const i = (y * 16 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }, { mip: false });
}

let _torch = null;
export function makeTorch() {
  if (!_torch) {
    const U = (px) => px / 64, V = (px) => 1 - px / 64;
    const tris = [];
    // varsi: kuorellinen oksa, pieni mutka, yläpää halkaistu (kaksi haaraa tuohinipun sisällä)
    tris.push(...bent([[0.002, -0.2, 0, 0.0175], [0, -0.1, 0.001, 0.0185], [-0.002, 0.04, 0.001, 0.019], [0.002, 0.18, -0.001, 0.0195], [0.003, 0.3, 0, 0.02]],
      7, U(0), U(32), V(64), V(0), 0.3, 0.06, 7));
    for (const s of [-1, 1]) tris.push(...xf(prism([[0, 0.011], [0.06, 0.009]], 5, U(0), U(32), V(0), V(8)), { rz: s * 0.09, t: [0.003 + s * 0.008, 0.3, 0] }));
    // tuohinippu: viisi rullaa rakoon kiilattuina, yläpäät levenevät ulospäin; eri pituiset
    const rolls = [[0, 0, 0.026, 0.2, 0], [0.018, 0.012, 0.018, 0.16, 0.2], [-0.019, 0.008, 0.019, 0.17, -0.22], [0.006, -0.02, 0.017, 0.15, 0.15], [-0.01, 0.018, 0.016, 0.155, -0.1]];
    rolls.forEach(([x, z, r, L, lean], i) => {
      tris.push(...xf(prism([[0, r * 0.8], [L * 0.4, r], [L, r * 1.12]], 7, U(32), U(64), V(0), V(32), i), { rz: -lean * Math.sign(x || 1) * 0.6, rx: lean * Math.sign(z || 1) * 0.5, t: [x * 0.6, 0.31, z * 0.6] }));
    });
    // sidonta nipun alaosassa
    tris.push(...xf(prism([[-0.008, 0.033], [0.008, 0.034]], 10, U(32), U(64), V(32), V(48), 0.3), { rz: 0.06, t: [0, 0.345, 0] }));
    // valuneet pihkapisarat nipun kyljillä
    for (const [a, y, s] of [[0.6, 0.38, 0.008], [2.5, 0.36, 0.007], [4.3, 0.4, 0.006]]) {
      tris.push(...xf(prism([[0, s * 0.3], [s * 0.6, s], [s * 1.8, s * 0.6], [s * 2.4, 0.0005]], 5, U(32), U(64), V(48), V(64)), { rz: Math.PI, t: [Math.cos(a) * 0.033, y, Math.sin(a) * 0.033] }));
    }
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(flatGeo(tris), new THREE.MeshLambertMaterial({ map: torchTexture(), flatShading: true, side: THREE.DoubleSide })));
    // liekki: kolme ristikkäistä tasoa nipun päällä
    const fm = new THREE.MeshBasicMaterial({ map: flameTexture(), alphaTest: 0.5, side: THREE.DoubleSide });
    const flame = new THREE.Group();
    for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.26).translate(0, 0.13, 0), fm); f.rotation.y = (i * Math.PI) / 3; flame.add(f); }
    flame.position.y = 0.43; flame.name = 'liekki';
    grp.add(flame);
    _torch = grp;
  }
  const m = _torch.clone();
  m.traverse((o) => { if (o.isMesh && o.material.map && !(o.material instanceof THREE.MeshBasicMaterial)) o.castShadow = true; });
  // lepatus: liekin korkeus ja leveys vaihtelevat (eri soihdut eri tahdissa)
  const fl = m.getObjectByName('liekki'), ph = Math.random() * 10;
  fl.children[0].onBeforeRender = () => {
    const t = performance.now() / 1000 + ph;
    fl.scale.set(1 + Math.sin(t * 17) * 0.07, 1 + Math.sin(t * 11) * 0.12 + Math.sin(t * 23) * 0.06, 1 + Math.sin(t * 13) * 0.07);
  };
  m.name = 'soihtu';
  return m;
}
