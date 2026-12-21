// Keihäs: kivikärkinen pitkä keihäs. Low poly -malli ja 64 x 64 px pikselitekstuuri samaan tyyliin kuin kivikirveessä
// (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Malli: varsi on suora, kuorittu kuusentaimi, jossa on vuolluiksi tasoitetut oksankohdat ja pari jäljelle jäänyttä
// kuorisuikaletta. Yläpää on halkaistu, ja rakoon on kiilattu lehdenmuotoinen,
// molemmilta puolilta iskuin lohkottu kivikärki (keskellä harjanne, reunat ohuet ja terävät). Sauma on tiivistetty
// mustalla pihkalla, ja raon alla on jännesidonta.
// Kiinnitys kuten muissa käsiaseissa: varsi +Y, ote origossa (varsi -0.55 ... 1.04, kärki ylettyy noin 1.2).
// Tekstuuri: varsi x 0-31 (toistuu kolmesti varren mitalla), kivi x 32-63 / y 0-31, jänne x 32-63 / y 32-47,
// pihka x 32-63 / y 48-63.
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo, prism, xf, hash, bent } from './axe.js';

const PAL = {
  w: [[120, 92, 58], [160, 128, 84], [192, 160, 110], [216, 188, 136], [236, 214, 166]],            // kuorittu kuusi
  b: [[52, 40, 30], [78, 62, 46], [104, 86, 64]],                                                     // kuorisuikale
  s: [[40, 42, 44], [62, 64, 66], [86, 88, 90], [112, 114, 114], [142, 144, 142], [186, 186, 180]],  // tumma piikivi
  n: [[96, 78, 54], [138, 116, 82], [176, 154, 112], [206, 188, 146]],                                // jänne
  p: [[14, 12, 10], [30, 24, 18], [54, 42, 28], [96, 76, 48]],                                        // pihka
};

function spearTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    // --- Varsi: puukon vetämät pitkät, kapeat lastut (vaalea harja, tumma uoma), harvat vuolletut oksankohdat
    //     (tumma soikea sydän ja vaalea reunus) ja yksi kuorisuikale. Tekstuuri toistuu pystysuunnassa saumatta.
    const knots = [[7, 10], [23, 41], [15, 57]];
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      const lane = (x + ((hash(x >> 2, (y + 11) >> 4) * 2) | 0)) % 4;
      let c = PAL.w[lane === 0 ? 1 : lane === 2 ? 3 : 2];
      if (x % 9 === 4 && (y + x * 3) % 13 < 7) c = PAL.w[1];                                 // syy
      if ((x >= 26 && x <= 28) && y >= 20 && y <= 34) c = PAL.b[x === 27 ? 1 : (y === 20 || y === 34) ? 0 : 2];   // kuorisuikale
      for (const [kx, ky] of knots) {
        const d = Math.hypot((x - kx) / 1.4, (y - ky) / 2.2);
        if (d < 0.75) c = PAL.w[0]; else if (d < 1.4) c = PAL.w[4];
      }
      put(x, y, c);
    }
    // --- Kivikärki (u = leveys, v = 0 kärki): lohkeamien koverat kaaret (tumma reuna, vaaleampi sisus), keskiharjanne
    //     vaalea, reunat ohuiksi lohkottuina vaaleat ja terävät.
    // painelulla lohkotut kapeat, rinnakkaiset lohkeamat kulkevat vinosti reunoilta keskiharjanteelle (nuolenkärkikuvio)
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const e = Math.abs(x - 15.5), ph = (y + e * 0.7) % 5;
      let k = ph < 1 ? 1 : ph < 2 ? 3 : ph < 4 ? 2 : 2;
      if (e < 1) k = 4;                                                                         // keskiharjanne
      if (e > 14.5) k = 5;                                                                      // terävä, ohut reuna
      if (y < 2) k = 4;
      put(32 + x, y, PAL.s[k]);
    }
    // --- Jänne: kierretyt, kellertävät säikeet, kierrosten välissä tumma rako ---
    for (let y = 32; y < 48; y++) for (let x = 32; x < 64; x++) {
      const ly = y - 32; let k;
      if (ly % 4 === 3) k = 0; else k = [1, 2, 3, 2][(x + ly) % 4];
      put(x, y, PAL.n[k]);
    }
    // --- Pihka: musta, kiiltävä, valuneet pisarat vaaleina kiiltoina ---
    for (let y = 48; y < 64; y++) for (let x = 32; x < 64; x++) {
      const ly = y - 48; let k = ly < 3 ? 2 : 1;
      if ((x * 5 + ly * 3) % 29 === 0) k = 3; else if ((x + ly * 2) % 9 === 0) k = 0;
      put(x, y, PAL.p[k]);
    }
    g.putImageData(img, 0, 0);
  }, { mip: false });
}

// Lehdenmuotoinen kivikärki: ääriviiva (x = puolileveys, y = korkeus), harjanne keskellä, reunat ohuet. Tyvi on kapea
// kanta, joka menee varren rakoon. uv: u = leveys, v = korkeus (kärki ylhäällä).
function stonePoint(L, W, T) {
  const prof = [[0, 0.28], [0.08, 0.36], [0.16, 0.62], [0.3, 1], [0.48, 0.92], [0.66, 0.68], [0.84, 0.36], [1, 0]];   // [t, leveys]
  const tris = [], uv = (x, t) => [(32 + 16 + (x / W) * 15.5) / 64, 1 - ((1 - t) * 31) / 64];
  const E = (i, s) => { const [t, w] = prof[i], x = s * w * W * (1 + (hash(i, s + 5) - 0.5) * 0.12); return { p: [x, t * L, 0], uv: uv(x, t) }; };
  const C = (i, z) => { const [t, w] = prof[i], th = T * Math.min(1, w * 1.3) * (t < 0.12 ? 1.2 : 1); return { p: [0, t * L, z * th], uv: uv(0, t) }; };
  for (let i = 0; i < prof.length - 1; i++) for (const s of [-1, 1]) for (const z of [-1, 1]) {
    const a = C(i, z), b = C(i + 1, z), c = E(i, s), d = E(i + 1, s);
    const flip = s * z > 0;
    tris.push(flip ? [a, c, d] : [a, d, c], flip ? [a, d, b] : [a, b, d]);
  }
  return tris;
}

let _spear = null;
export function makeSpear() {
  if (!_spear) {
    const U = (px) => px / 64, V = (px) => 1 - px / 64;
    const tris = [];
    // varsi kolmena osana, jotta tekstuuri toistuu tasaisesti; hieman paksumpi tyvestä, pieni mutka
    const pts = [[-0.55, 0.0165], [-0.3, 0.0168], [-0.04, 0.0165], [0.2, 0.016], [0.45, 0.0155], [0.7, 0.015], [0.9, 0.0148], [0.975, 0.0152], [1.005, 0.0154]];
    const off = (y) => [0.004 * Math.sin((y + 0.55) * 2.2), 0.003 * Math.sin((y + 0.55) * 3.1 + 1)];
    const P = pts.map(([y, r]) => { const [x, z] = off(y); return [x, y, z, r]; });
    tris.push(...bent(P.slice(0, 4), 7, U(0), U(32), V(64), V(0), 0.2, 0.04, 1));
    tris.push(...bent(P.slice(3, 7), 7, U(0), U(32), V(64), V(0), 0.2, 0.04, 2));
    tris.push(...bent(P.slice(6), 7, U(0), U(32), V(30), V(0), 0.2, 0.04, 3));
    const [tx, tz] = off(1.0);
    // kivikärki: tyvi varren raossa
    const head = xf(stonePoint(0.17, 0.028, 0.0075), { t: [tx, 0.995, tz] });
    // pihkasauma: musta paksunnos raon ympärillä ja kärjen tyvellä
    tris.push(...xf(prism([[-0.004, 0.0172], [0.006, 0.0186], [0.02, 0.0165], [0.03, 0.011], [0.036, 0.0055]], 7, U(32), U(64), V(48), V(64), 0.5), { t: [tx, 1.0, tz] }));
    // jännesidonta: neljä vinoa kierrosta halkaistun pään ympärillä
    const band = (y, r, rz, rx) => xf(prism([[-0.0045, r], [0.0045, r]], 9, U(32), U(64), V(32), V(48), 0.3), { rz, rx, t: [tx, y, tz] });
    tris.push(...band(0.972, 0.0178, 0.05, 0.04), ...band(0.981, 0.018, -0.06, 0.02), ...band(0.99, 0.0182, 0.03, -0.05), ...band(0.999, 0.0186, -0.04, 0.03));
    const wood = new THREE.MeshLambertMaterial({ map: spearTexture(), flatShading: true, side: THREE.DoubleSide });
    const stone = new THREE.MeshPhongMaterial({ map: wood.map, flatShading: true, side: THREE.DoubleSide, shininess: 50, specular: 0x34343a });
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(flatGeo(tris), wood), new THREE.Mesh(flatGeo(head), stone));
    _spear = grp;
  }
  const m = _spear.clone();
  m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  m.name = 'keihas';
  return m;
}
