// Raaka liha ja paisti. Low poly -mallit ja 64 x 64 px pikselitekstuurit samaan tyyliin kuin kivikirveessä
// (ei satunnaiskohinaa, valo ylävasemmalta). Kumpikin on sama hirvenlihapala:
//  - Raaka liha: paksu, epäsäännöllinen pala. Leikkuupinnassa tummanpunainen lihas, vinot syyt, kaartuvat
//    marmorirasvajuovat ja yksi kalvosauma; kyljellä paksu kermanvalkoinen rasvakerros, muualla hopeakalvo.
//    Märät kiiltopisteet.
//  - Paisti: sama pala nuotiolla paistettuna. Kutistunut pulleammaksi, ruskea paistokuori, hiiltyneet kulmat ja
//    reunat, rasva kiiltää kullanruskeana. Ei vartaasta (käyttäjän toive).
// Tekstuuri (kummallakin oma): yläpinta x 0-31 / y 0-31, alapinta x 32-63 / y 0-31, kylki x 0-63 / y 32-47
// (u palan ympäri); y 48-63 jää käyttämättä.
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo, hash } from './axe.js';

const RAW_BIG = {
  m: [[92, 16, 22], [128, 26, 32], [160, 40, 44], [192, 62, 62], [222, 104, 98]],                // lihas
  f: [[196, 170, 140], [226, 206, 180], [244, 232, 214]],                                        // rasva
  s: [[150, 120, 120], [184, 160, 160], [214, 200, 200]],                                        // hopeakalvo
};
const COOK_BIG = {
  c: [[34, 16, 10], [70, 30, 18], [108, 48, 28], [142, 70, 40], [174, 98, 56], [206, 136, 80]],  // paistokuori (punaruskea)
  g: [[236, 184, 96], [252, 226, 150]],                                                          // kiiltävä rasva
};

// Liha (jänis, lintu): vaalea, vähärasvainen, kypsänä kullanruskea
const LEAN_RAW = {
  m: [[150, 78, 76], [186, 108, 100], [212, 138, 124], [230, 166, 148], [248, 206, 190]],
  f: [[196, 124, 110], [204, 132, 116], [212, 142, 126]],
  s: [[198, 158, 146], [220, 184, 170], [236, 208, 194]],
};
const LEAN_COOK = {
  c: [[72, 38, 18], [124, 72, 32], [164, 102, 46], [196, 134, 66], [218, 164, 90], [236, 194, 124]],
  g: [[150, 90, 40], [172, 108, 50]],
};

function meatTexture(cooked, RAW = RAW_BIG, COOK = COOK_BIG) {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    // marmorijuovat (käsin sijoitetut kaaret) ja kalvosauma leikkuupinnalla, koordinaatit 0-31
    const marb = (x, y) => {
      const a = Math.abs(y - (9 + Math.sin(x * 0.32) * 3 + x * 0.12)) < 0.8 && x > 3 && x < 24;
      const b = Math.abs(y - (20 + Math.sin(x * 0.25 + 2) * 2.5 - x * 0.1)) < 0.7 && x > 8 && x < 29;
      const c = Math.abs(x - (13 + Math.sin(y * 0.4) * 1.5)) < 0.6 && y > 11 && y < 19;
      return a || b || c;
    };
    const seam = (x, y) => Math.abs((x - 4) * 0.55 - (y - 26)) < 0.7 && x > 4 && x < 26;
    const edge = (x, y) => { const d = Math.hypot((x - 15.5) / 15.5, (y - 15.5) / 15.5); return d; };
    for (const off of [0, 32]) for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      let c;
      const e = edge(x, y), light = (x + y) < 26 ? 1 : 0;
      if (!cooked) {
        let k = 2 + light;
        if ((x * 2 + y * 3) % 7 === 0) k -= 1;                                                       // vinot syyt
        c = RAW.m[k];
        if (marb(x, y)) c = RAW.f[1 + ((x + y) % 2)];
        if (seam(x, y)) c = RAW.s[1];
        if ((x === 9 && y === 6) || (x === 19 && y === 13) || (x === 7 && y === 17) || (x === 23 && y === 24)) c = RAW.m[4];   // märkä kiilto
        if (e > 0.92) c = RAW.m[1];
        if (off) c = c.map((v) => v * 0.8);                                                         // alapinta varjossa
      } else {
        // paistokuori: sävy vaalenee keskeltä, reunat ja kulmat hiiltyvät; rasvajuovat kiiltävät kullanruskeina
        let k = e > 0.9 ? 1 : e > 0.75 ? 2 : 3 + light;
        if ((x * 3 + y) % 9 === 0 && e < 0.8) k = Math.max(1, k - 1);                               // rakeinen kuori
        const h = hash(x >> 1, (y >> 1) + 40);
        if (h < 0.07 && e > 0.55) k = 0;                                                            // hiiltyneet täplät
        c = COOK.c[k];
        if (marb(x, y)) c = (x + y) % 3 === 0 ? COOK.g[1] : COOK.g[0];
        if ((x === 10 && y === 7) || (x === 18 && y === 12) || (x === 6 && y === 18)) c = COOK.g[1];
        if (off) c = c.map((v) => v * 0.82);
      }
      put(off + x, y, c);
    }
    // kylki: raa'assa rasvakerros palan yläreunassa (u 0-13), muualla lihas ja hopeakalvon laikkuja; paistissa kuori
    for (let y = 32; y < 48; y++) for (let x = 0; x < 64; x++) {
      const ly = y - 32;
      let c;
      if (!cooked) {
        const fat = x < 14 && ly < 9 - ((x * 3) % 4 === 0 ? 1 : 0);                                // rasvakerros palan yläreunassa
        if (fat) c = ly < 1 ? RAW.f[1] : RAW.f[(x + ly) % 4 === 0 ? 0 : ly < 4 ? 2 : 1];
        else if (ly > 3 && ly < 12 && hash(x >> 1, (ly >> 1) + 30) < 0.16) c = RAW.s[(x + ly) % 3 === 0 ? 2 : 1];   // hopeakalvon laikut
        else c = RAW.m[ly < 5 ? 3 : ly < 11 ? 2 : 1];
        if (!fat && (x === 14 && ly < 9)) c = RAW.m[0];
      } else {
        const k = ly < 3 || ly > 12 ? 1 : ((x * 2 + ly) % 7 === 0 ? 2 : ly < 6 ? 4 : 3);
        c = COOK.c[k];
        if (x < 14 && ly < 8 && (x * 2 + ly) % 5 === 0) c = COOK.g[(x + ly) % 2];                  // rasvakerroksen kiiltoa
        if (hash(x >> 1, ly + 70) < 0.035) c = COOK.c[0];
      }
      put(x, y, c);
    }
    g.putImageData(img, 0, 0);
  }, { mip: false });
}

// Pala: epäsäännöllinen ääriviiva (kiinteät säteet), neljä rengasta alhaalta ylös ja kupera yläpinta.
// Paistissa pala on pienempi, korkeampi ja pyöreämpi.
const OUT_BIG = [1.0, 0.86, 0.95, 1.08, 0.9, 0.8, 0.98, 1.05, 0.88];
function slab(RX, RZ, H, dome, cooked, OUT = OUT_BIG) {
  const n = OUT.length, tris = [];
  const ring = (f, y) => OUT.map((r, k) => { const a = (k / n) * Math.PI * 2 + 0.2, rr = r * f; return [Math.cos(a) * RX * rr, y, Math.sin(a) * RZ * rr]; });
  const rings = cooked
    ? [ring(0.85, 0), ring(0.99, H * 0.3), ring(1.0, H * 0.68), ring(0.88, H)]
    : [ring(0.94, 0), ring(1.0, H * 0.35), ring(0.99, H * 0.7), ring(0.93, H)];
  const U = (k) => (k / n) * 63.5 / 64, V = (i) => 1 - (32 + 1 + i * (14 / (rings.length - 1))) / 64;
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) {
    const k1 = (k + 1) % n;
    const a = { p: rings[i + 1][k], uv: [U(k), V(0 + (rings.length - 2 - i))] }, b = { p: rings[i + 1][k1], uv: [U(k + 1), V(rings.length - 2 - i)] };
    const c = { p: rings[i][k1], uv: [U(k + 1), V(rings.length - 1 - i)] }, d = { p: rings[i][k], uv: [U(k), V(rings.length - 1 - i)] };
    tris.push([a, b, c], [a, c, d]);
  }
  // ylä- ja alapinta: viuhka keskipisteestä, tasoprojektio (yläpinta kupera)
  const top = rings[rings.length - 1], bot = rings[0];
  const tuv = (p, off, s) => [(off + 16 + (p[0] / RX) * 15 * s) / 64, 1 - (16 + (p[2] / RZ) * 15 * s) / 64];
  const tc = { p: [RX * 0.06, H + dome, -RZ * 0.04], uv: tuv([RX * 0.06, 0, -RZ * 0.04], 0, 1) };
  const bc = { p: [0, -dome * 0.2, 0], uv: tuv([0, 0, 0], 32, 1) };
  for (let k = 0; k < n; k++) {
    const k1 = (k + 1) % n;
    tris.push([tc, { p: top[k1], uv: tuv(top[k1], 0, 1) }, { p: top[k], uv: tuv(top[k], 0, 1) }]);
    tris.push([bc, { p: bot[k], uv: tuv(bot[k], 32, 1) }, { p: bot[k1], uv: tuv(bot[k1], 32, 1) }]);
  }
  return tris;
}

let _raw = null, _roast = null;
export function makeRawMeat() {
  if (!_raw) {
    const geo = flatGeo(slab(0.13, 0.095, 0.07, 0.012, false));
    geo.translate(0, -0.035, 0);
    _raw = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ map: meatTexture(false), flatShading: true, shininess: 40, specular: 0x331818 }));
  }
  const g = new THREE.Group(), m = _raw.clone(); m.castShadow = true; g.add(m); g.name = 'raakaliha';
  return g;
}
export function makeRoast() {
  if (!_roast) {
    const tex = meatTexture(true);
    const geo = flatGeo(slab(0.11, 0.082, 0.072, 0.012, true));
    geo.translate(0, -0.042, 0);
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ map: tex, flatShading: true, shininess: 55, specular: 0x3a2410 })));
    _roast = grp;
  }
  const g = _roast.clone(); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.name = 'paisti';
  return g;
}

// Liha raakana ja paistettuna: kaksi kapeaa, toisesta päästä suippenevaa fileetä vierekkäin (erottuu riistalihan paksusta palasta)
const OUT_LEAN = [1.25, 0.8, 0.86, 0.94, 1.0, 1.02, 0.94, 0.86, 0.78];
const _lean = [null, null];
export function makeLeanMeat(cooked) {
  const i = cooked ? 1 : 0;
  if (!_lean[i]) {
    const mat = new THREE.MeshPhongMaterial({ map: meatTexture(cooked, LEAN_RAW, LEAN_COOK), flatShading: true, shininess: cooked ? 45 : 35, specular: cooked ? 0x3a2a14 : 0x2c1c1a });
    const f = cooked ? 0.93 : 1, geo = flatGeo(slab(0.105 * f, 0.042 * f, 0.036, 0.01, cooked, OUT_LEAN)), grp = new THREE.Group();
    for (const [x, y, z, ry, s] of [[0.005, -0.02, -0.036, 0.16, 1], [-0.012, -0.022, 0.044, -0.2, 0.84]]) {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); grp.add(m);
    }
    _lean[i] = grp;
  }
  const g = _lean[i].clone(); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.name = cooked ? 'paistettuliha' : 'liha';
  return g;
}
