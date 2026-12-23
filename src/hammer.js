// Vasara: uurrettu kivivasara. Low poly -malli ja 64 x 64 px pikselitekstuuri samaan tyyliin kuin kivikirveessä
// (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Malli: pää on soikea rantakivi (graniittinen pyöreä mukula), jonka keskelle on nakuteltu kiertävä ura. Molemmat
// päät ovat lyönneistä tylsistyneet vaaleiksi, rouhituiksi iskupinnoiksi. Kiven ympäri uraan on taivutettu tuore
// koivunvitsa, jonka molemmat päät kulkevat vartta pitkin alas, ja vitsa on sidottu varteen raakanahkahihnalla.
// Varsi on lyhyt ja tukeva kuorellinen oksa, jonka kahvan kohta on kulunut paljaaksi; tyvessä pieni paksunnos.
// Kiinnitys kuten muissa käsityökaluissa: varsi +Y, ote origossa (varsi -0.16 ... 0.34, kiven keskipiste y 0.385).
// Tekstuuri: varsi x 0-31, kivi x 32-63 / y 0-31 (u kiven ympäri, v päästä päähän), vitsa x 32-63 / y 32-47,
// nahkahihna x 32-63 / y 48-63.
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo, prism, xf, hash, bent } from './axe.js';

const PAL = {
  b: [[40, 33, 26], [62, 51, 40], [86, 72, 57], [110, 95, 76], [132, 116, 94]],                  // oksan kuori
  w: [[110, 82, 52], [150, 116, 76], [186, 152, 104], [214, 184, 136]],                           // paljas, kulunut puu
  s: [[58, 54, 52], [84, 80, 76], [112, 106, 100], [138, 132, 124], [164, 158, 148], [196, 190, 178]],   // graniitti
  k: [[150, 80, 70], [226, 218, 206]],                                                            // maasälpä ja kvartsi
  v: [[58, 30, 24], [88, 46, 34], [118, 66, 46], [196, 176, 150]],                                // koivunvitsan kuori
  l: [[40, 24, 16], [70, 42, 26], [102, 64, 40], [136, 92, 60], [168, 124, 84]],                  // raakanahka
};

function hammerTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    // --- Varsi (y 0 = yläpää): kuori pystyhalkeamin, oksankohdat, kahvan kohdalla kulunut paljas puu ---
    const knots = [[6, 8, 2.2, 3], [22, 20, 1.8, 2.6], [12, 31, 2, 2.8], [27, 60, 1.8, 2.4]];
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      if (y === 63) { put(x, y, PAL.w[2]); continue; }
      let k = 2 + (x % 4 === 3 ? 1 : 0);
      if (x % 4 === 1 && (y + ((hash(x, 13) * 9) | 0)) % 9 < 6) k = 0;
      let worn = y >= 44 + ((hash(x, 17) * 4) | 0) && y <= 61 - ((hash(x, 18) * 3) | 0) && !(x % 7 === 3 && y % 6 < 3);
      if (worn) k = x % 5 === 0 ? 1 : 2;
      for (const [kx, ky, rw, rh] of knots) {
        let dx = Math.abs(x - kx); dx = Math.min(dx, 32 - dx);
        const d = Math.hypot(dx / rw, (y - ky) / rh);
        if (d < 1.9) { worn = false; k = d < 0.55 ? 0 : d < 1.0 ? 10 : d < 1.3 ? 1 : 4; }
      }
      put(x, y, k === 10 ? PAL.w[2] : worn ? PAL.w[Math.min(3, k)] : PAL.b[Math.min(4, k)]);
    }
    // --- Kivi: graniitin harvat rakeet (punertava maasälpä, valkoinen kvartsi, tumma kiille) kiinteällä hajautuksella.
    //     Sävy vaalenee yläpuolella (u keskellä ylhäällä). Päät (v < 4, v > 27): rouhittu vaalea iskupinta.
    //     Keskellä (v 13-18) nakuteltu ura: tumma, pistemäinen. ---
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const top = Math.cos(((x + 0.5) / 32) * Math.PI * 2);                                    // 1 = yläpinta
      let k = top > 0.4 ? 3 : top > -0.4 ? 2 : 1, c = null;
      const h = hash(x + 40, y + 9);
      if (h < 0.025) c = PAL.k[0]; else if (h < 0.05) c = PAL.k[1]; else if (h < 0.08) k = Math.max(0, k - 2);
      const end = y < 4 || y > 27;
      if (end) { c = null; k = (x + y) % 3 === 0 ? 3 : (x * 3 + y) % 5 === 0 ? 5 : 4; }        // iskupinta
      if (y >= 13 && y <= 18) { c = null; k = y === 13 || y === 18 ? 1 : (x + y) % 3 === 0 ? 2 : 0; }   // ura
      put(32 + x, y, c || PAL.s[k]);
    }
    // --- Koivunvitsa: punaruskea kuori, vaaleat vaakahuokoset ---
    for (let y = 32; y < 48; y++) for (let x = 32; x < 64; x++) {
      const ly = y - 32; let k = x % 4 === 3 ? 2 : 1;
      if (ly % 5 === 2 && (x * 7 + ly) % 9 < 3) k = 3; else if (x % 4 === 1) k = 0;
      put(x, y, PAL.v[k]);
    }
    // --- Raakanahkahihna: kierrokset vinoina raitoina, saumassa tumma rako ---
    for (let y = 48; y < 64; y++) for (let x = 32; x < 64; x++) {
      const ly = y - 48, t = (x + ly * 2) % 8;
      let k = ly === 0 || ly === 15 ? 0 : [1, 2, 3, 4, 3, 2, 2, 1][t];
      if (k > 1 && (x * 5 + ly * 3) % 23 === 0) k--;
      put(x, y, PAL.l[k]);
    }
    g.putImageData(img, 0, 0);
  }, { mip: false });
}

// Soikea kivi pituusakselina x: renkaat x-akselia pitkin, kehä y-z-tasossa. Keskellä ura, päät litistetyt
// iskupinnat. Kärjet poikkeavat hieman kiinteän hajautuksen mukaan (luonnon kivi, ei sorvattu).
function cobble(L, RY, RZ, seg, rings, groove) {
  const P = (i, k) => {
    const t = i / rings, x = (t * 2 - 1) * L, a = (k % seg) / seg * Math.PI * 2;
    let r = Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2));
    r = Math.min(1, r * 1.45);                                                                   // päät litteämmiksi
    if (Math.abs(x) < groove) r *= 0.93;                                                         // ura
    const j = 1 + (hash(i, k % seg) - 0.5) * 0.1;
    return [x * (1 + (hash(i + 7, 3) - 0.5) * 0.04), Math.cos(a) * RY * r * j, Math.sin(a) * RZ * r * j];
  };
  const uv = (i, k) => [(32 + (k / seg) * 32) / 64, 1 - ((i / rings) * 32) / 64];
  const tris = [];
  for (let i = 0; i < rings; i++) for (let k = 0; k < seg; k++) {
    const a = { p: P(i, k), uv: uv(i, k) }, b = { p: P(i, k + 1), uv: uv(i, k + 1) }, c = { p: P(i + 1, k + 1), uv: uv(i + 1, k + 1) }, d = { p: P(i + 1, k), uv: uv(i + 1, k) };
    if (i > 0) tris.push([a, b, c]);
    if (i < rings - 1) tris.push([a, c, d]);
  }
  return tris;
}

let _hammer = null;
export function makeHammer() {
  if (!_hammer) {
    const U = (px) => px / 64, V = (px) => 1 - px / 64;
    const tris = [];
    // varsi: tukeva oksa, tyvessä paksunnos, pieni mutka
    tris.push(...bent([[0.002, -0.165, 0, 0.02], [0.001, -0.155, 0, 0.025], [0, -0.13, 0, 0.0215], [-0.002, -0.02, 0.001, 0.02], [0.002, 0.1, 0.001, 0.0205],
      [0.003, 0.22, 0, 0.0215], [0.001, 0.3, 0, 0.0225], [0, 0.345, 0, 0.021]], 7, U(0), U(32), V(64), V(0), 0.3, 0.06, 5));
    // kivi: pituus x-suunnassa, keskipiste varren yläpuolella
    const CY = 0.392;
    const stone = xf(cobble(0.085, 0.047, 0.043, 9, 10, 0.011), { t: [0.004, CY, 0] });
    // koivunvitsa: varren etukylkeä ylös, kiven ympäri uraa pitkin ja takakylkeä alas
    const loop = [[0.0, 0.215, 0.0235], [0.0, 0.27, 0.0245], [0.0, 0.335, 0.03]];
    for (let i = 0; i <= 8; i++) { const f = -0.75 + (i / 8) * (Math.PI + 1.5); loop.push([0.004, CY + Math.sin(f) * 0.0455, Math.cos(f) * 0.0415]); }
    loop.push([0.0, 0.335, -0.03], [0.0, 0.27, -0.0245], [0.0, 0.215, -0.0235]);
    tris.push(...bent(loop.map((p) => [...p, 0.0052]), 5, U(32), U(64), V(32), V(48), 0, 0.08, 8));
    // nahkahihna: vinot kierrokset varren ja vitsan ympäri
    for (let i = 0; i < 7; i++)
      tris.push(...xf(prism([[-0.0075, 0.0285 + (i % 2) * 0.0007], [0.0075, 0.029 + (i % 2) * 0.0007]], 9, U(32), U(64), V(48), V(64), 0.3 + i), { rz: (i % 2 ? -1 : 1) * 0.09, rx: (i % 2 ? 1 : -1) * 0.04, t: [0, 0.228 + i * 0.0135, 0] }));
    // hihnan roikkuva pää
    tris.push([{ p: [0.0295, 0.228, -0.004], uv: [U(33), V(49)] }, { p: [0.0295, 0.228, 0.008], uv: [U(40), V(49)] }, { p: [0.036, 0.17, 0.006], uv: [U(40), V(62)] }],
      [{ p: [0.0295, 0.228, -0.004], uv: [U(33), V(49)] }, { p: [0.036, 0.17, 0.006], uv: [U(40), V(62)] }, { p: [0.035, 0.172, -0.004], uv: [U(33), V(62)] }]);
    const tex = hammerTexture();
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(flatGeo(tris), new THREE.MeshLambertMaterial({ map: tex, flatShading: true, side: THREE.DoubleSide })),
      new THREE.Mesh(flatGeo(stone), new THREE.MeshPhongMaterial({ map: tex, flatShading: true, side: THREE.DoubleSide, shininess: 20, specular: 0x222222 })));
    _hammer = grp;
  }
  const m = _hammer.clone();
  m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  m.name = 'vasara';
  m.userData.grip = -0.1;   // ote varren alapäästä: pää pääsee heilahtamaan (axe.js slideGrip)
  return m;
}

// ---------- Rakennusisku: yhden käden naputus, kun pala asetetaan ----------
// Yksi yhtenäinen liike (ohje 349): käsi nousee riipunnasta pään viereen, kiihtyy iskuun, kimmahtaa ja laskee takaisin.
// Ennen vasara pysähtyi ylös ja jäi iskun jälkeen leijumaan. Pala ilmestyy osumahetkellä (HAMMER_HIT, builds.js commit).
// Asennot kuten fight.js clubPose: [eteen, oikealle, ylös] olkavarrelle, kyynärvarrelle ja varrelle.
export const HAMMER_T = 0.82, HAMMER_HIT = 0.39;
const UP_T = 0.26, BACK_T = 0.5;
const cl = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { const t = cl(x); return t * t * (3 - 2 * t); };
const LOW = { olka: [0.1, 0.16, -1], kyyn: [0.42, 0.06, -0.9], varsi: [0.95, -0.02, 0.3] };   // lähellä riippuvaa kättä
const UP = { olka: [0.46, 0.44, -0.62], kyyn: [0.3, 0.02, 1], varsi: [-0.3, 0.16, 0.94] };
const HIT = { olka: [0.66, 0.16, -0.72], kyyn: [0.88, -0.02, -0.46], varsi: [0.9, -0.05, 0.4] };
const BACK = { olka: [0.6, 0.2, -0.76], kyyn: [0.86, 0, -0.16], varsi: [0.62, -0.02, 0.78] };
const mix = (a, b, k) => { const o = {}; for (const n of ['olka', 'kyyn', 'varsi']) o[n] = a[n].map((v, i) => v + (b[n][i] - v) * k); return o; };
const tilt = (A, a) => { const c = Math.cos(a), s = Math.sin(a), o = {}; for (const n in A) { const [f, r, u] = A[n]; o[n] = [f * c - u * s, r, f * s + u * c]; } return o; };
// H = { t, pitch: iskun korkeus (rad, + = ylemmäs), from: asento, josta uusi isku jatkaa, w0: sen paino }
// Palauttaa { P: asento, w: paino, body: -1 nostettu ... 1 osuma }
export function hammerPhase(H) {
  const t = H.t, hit = tilt(HIT, H.pitch), back = tilt(BACK, H.pitch), w = Math.max(H.w0 * (1 - ease(t / 0.3)), ease(t / 0.2)) * (1 - ease((t - 0.6) / (HAMMER_T - 0.6)));
  let P, body;
  if (t < UP_T) { const u = ease(t / UP_T); P = mix(H.from || LOW, UP, u); body = (H.b0 || 0) + (-1 - (H.b0 || 0)) * u; }
  else if (t < HAMMER_HIT) { const u = (t - UP_T) / (HAMMER_HIT - UP_T), k = u * u * (1.7 - 0.7 * u); P = mix(UP, hit, k); body = -1 + 2 * k; }
  else if (t < BACK_T) { const u = 1 - (1 - (t - HAMMER_HIT) / (BACK_T - HAMMER_HIT)) ** 2; P = mix(hit, back, u); body = 1 - 0.3 * u; }
  else { const u = ease((t - BACK_T) / (HAMMER_T - BACK_T)); P = mix(back, LOW, u); body = 0.7 * (1 - u); }
  return { P: { ...P, lepo: 0 }, w, body };
}
