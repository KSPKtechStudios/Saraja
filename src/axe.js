// Kivikirves: low poly -malli pikselitekstuurilla ja raaka kirveenheilautus koko vartalolla.
//
// Malli: pelin ensimmäinen kirves on nopeasti kyhätty: paksu, vähän vino risu kuorineen ja katkaistun oksan tynkineen,
// jonka halkaistuun yläpäähän on lyöty muhkurainen luonnonkivi vinoon. Kivi on lohkottu teräväksi vain muutamalla
// iskulla. Sidontana kuitunarua epätasaisin, vinoin kierroksin ja ristiin kiven yli. Tekstuuri on 64 x 64 px
// pikselitaidetta: kuori halkeamineen ja kahvan kohdalta kulunut vaalea puu, harmaa rae-kivi lohkeamineen, kierretty naru.
//
// Kiinnitys: malli on oikean käden luun lapsi. Varsi kulkee nyrkin läpi rystyslinjan suuntaan (pikkusormesta
// etusormeen = terä ylhäällä), ja terä osoittaa rystysten suuntaan. Luun paikallisakselit on mitattu
// (sormet -X, rystyslinja +Z, kämmen -Y; yksikkö 1,07 cm).
//
// Heilautus: vino puunhakkuuisku kahdella kädellä. Oikea käsi on varressa ylempänä, vasen alempana nupin lähellä.
// Kirves nousee oikean olan yli taakse (rinta kiertyy oikealle ja paino on takajalalla), ylhäällä on hetken jännittynyt
// pito, ja sitten isku kaartaa 45° kallistetussa tasossa oikealta ylhäältä eteen vasemmalle. Osumassa varsi osoittaa
// runkoa kohti, vartalo on kiertynyt vasemmalle ja polvet notkahtavat; terä puree ja liike pysähtyy ennen palautusta.
// Käsivarret ratkaistaan törmäystietoisesti: kyynärpää valitaan niin, ettei käsivarsi mene vartalon tai pään läpi,
// ranne ei taitu liikaa ja kyynärvarren kierto tulee olkapäästä. Vasen käsi kiertyy vapaasti varren ympäri.
import * as THREE from 'three';
import { armIK, bodyFrame, clavicle, rotW } from './fight.js';
import { canvasTex } from './textures.js';
import { curve } from './kilpi.js';
import { antlerTris, antlerMaterial } from './antler.js';

export const SWING_T = 1.5;     // koko heilautus (s): raskas kirves
export const SWING_HIT = 0.92;  // osumahetki
const ss = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
// Iskun rytmi (ohje 353): nosto on ripeä, itse isku kulkee tasaista vauhtia ja palautus on hieman nopeampi. Osuma tulee näin aiemmin,
// mutta terän huippuvauhti ei kasva. swingPace(t, T) = swingT:n nopeus, T = koko iskun kesto (s).
const PACE = (t) => 1 + 0.8 * (1 - ss((t - 0.3) / 0.25)) + 0.2 * ss((t - 1) / 0.2);
let PACE_SUM = 0; for (let i = 0; i < 300; i++) PACE_SUM += SWING_T / 300 / PACE((i + 0.5) * SWING_T / 300);
export const swingPace = (t, T) => PACE_SUM / T * PACE(t);
// Taisteluisku (ohje 425): ase viipyy hetken ylhäällä, veto kiihtyy osumaan ja paino hidastaa läpiviennin. Kesto ja osumahetki ovat samat kuin yllä.
const VETO = (t) => PACE(t) - 0.32 * ss((t - 0.36) / 0.12) * (1 - ss((t - 0.6) / 0.12)) + 0.42 * ss((t - 0.62) / 0.14) * (1 - ss((t - 0.9) / 0.1)) - 0.12 * ss((t - 0.96) / 0.08) * (1 - ss((t - 1.12) / 0.12));
const summa = (f, a, b) => { let s = 0; for (let i = 0; i < 300; i++) s += (b - a) / 300 / f(a + (i + 0.5) * (b - a) / 300); return s; };
const VETO_K = [summa(VETO, 0, SWING_HIT) / summa(PACE, 0, SWING_HIT), summa(VETO, SWING_HIT, SWING_T) / summa(PACE, SWING_HIT, SWING_T)];
export const vetoPace = (t, T) => PACE_SUM / T * VETO(t) * VETO_K[t < SWING_HIT ? 0 : 1];

// ---------- Tekstuuri ----------
// Ei satunnaiskohinaa: jokainen pikseli tulee harkitusta muodosta (kuoren halkeama, kulunut laikku, lohkeaman
// kaari, narun säie). Valo ylävasemmalta. Muutama harva pilkku on hajautettu kiinteällä hajautusfunktiolla.
const PAL = {
  b: [[38, 31, 25], [60, 49, 39], [84, 70, 56], [108, 93, 75], [134, 118, 96]],             // risun kuori
  w: [[118, 88, 56], [158, 124, 82], [194, 162, 114], [222, 196, 148]],                      // paljas puu
  s: [[42, 42, 40], [66, 64, 60], [90, 88, 82], [116, 112, 104], [144, 140, 130], [184, 178, 166]],   // rae-kivi
  c: [[52, 42, 28], [92, 76, 50], [130, 110, 76], [166, 146, 104], [198, 180, 136]],          // kuitunaru
};
export const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function axeTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    const cl = (k, n) => Math.max(0, Math.min(n - 1, k));
    // --- Risu (x 0-31 = seitsemän tahkoa ympäri, y 0 = yläpää, 64 px = 62 cm) ---
    // Kuori: pystysuorat, katkonaiset halkeamat (tumma rako + vaalea reuna vasemmalla). Kahvan kohdalla (y 36-58)
    // kuori on kulunut pois repaleisena vyönä (kuorta jäänyt kaistaleina), alta vaalea puu tummalla reunalla.
    const top = (x) => 39 + ((hash(x >> 1, 1) * 5) | 0), bot = (x) => 57 - ((hash(x >> 1, 2) * 5) | 0);
    const strip = (x) => hash(x >> 1, 5) < 0.3;
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      if (y <= 1 || y >= 62) { put(x, y, PAL.w[y === 1 || y === 62 ? 1 : 2]); continue; }   // katkaisupinnat
      if (!strip(x) && y >= top(x) && y <= bot(x)) {
        const edge = y === top(x) || y === bot(x) || strip((x + 1) % 32) || strip((x + 31) % 32);
        put(x, y, PAL.w[edge ? 0 : (x % 5 === 2 ? 3 : 2)]); continue;
      }
      const off = (hash(x, 3) * 17) | 0, seg = Math.floor((y + off) / 9), sy = (y + off) % 9;
      const crack = x % 4 === 1 && hash(x, seg) < 0.55 && sy > 0 && sy < 7;
      let k = 2 + (x % 4 === 3 ? 1 : 0);
      if (crack) k = 0; else if (x % 4 === 0 && hash((x + 1) % 32, Math.floor((y + ((hash((x + 1) % 32, 3) * 17) | 0)) / 9)) < 0.55) k = 4;
      if (!crack && hash(x + 50, y) < 0.03) k = 1;               // kuoren nystyrät
      put(x, y, PAL.b[cl(k, 5)]);
    }
    // --- Kivi (x 32-63, y 0-31; paikallinen sx 0 = perä, 31 = terä) ---
    // Pyöristynyt harmaa rae-kivi: sävy tummenee perää kohti, rakeina harvat vaaleat ja tummat pilkut.
    // Terä on lohkottu kolmella iskulla: koverat kaaret, joiden reuna tumma ja sisäpinta vaaleampi, särmä vaalea.
    const scars = [[33, 5, 8], [34, 16, 8.5], [33, 27, 7.5]];
    for (let sy = 0; sy < 32; sy++) for (let sx = 0; sx < 32; sx++) {
      let k = sx < 3 ? 2 : 3;
      if (sy < 3 || sy > 28) k = Math.max(1, k - 1);
      const hh = hash(sx + 90, sy + 7);
      if (hh < 0.025) k = Math.max(1, k - 1); else if (hh > 0.965) k = Math.min(5, k + 1);
      for (const [cx, cy, r] of scars) {
        const d = Math.hypot(sx - cx, (sy - cy) * 1.1);
        if (d < r) { k = d > r - 1 ? 1 : (sy - cy) < 0 ? 4 : 3; if (d < r - 1 && hash(sx, sy + 40) < 0.05) k = 5; }
      }
      if (sx === 31) k = 5;
      put(32 + sx, sy, PAL.s[k]);
    }
    // --- Kuitunaru (x 32-63, y 32-63): kierretyt säikeet, kierrosten välissä tumma rako, irtokuituja ---
    for (let ly = 0; ly < 32; ly++) for (let lx = 0; lx < 32; lx++) {
      let k;
      if (ly % 6 === 5) k = 0;
      else { const t = (lx + (ly % 6) * 2) % 5; k = [1, 2, 3, 4, 2][t]; if (ly % 6 === 0) k = Math.max(1, k - 1); }
      if (hash(lx + 7, ly + 77) < 0.04) k = 4;
      put(32 + lx, 32 + ly, PAL.c[k]);
    }
    g.putImageData(img, 0, 0);
  }, { mip: false });
}

// ---------- Geometria ----------
// Litteä varjostus: jokainen kolmio omilla kärjillään (fasetoitu, low poly)
export function flatGeo(tris) {
  const pos = [], uv = [];
  for (const [a, b, c] of tris) { pos.push(...a.p, ...b.p, ...c.p); uv.push(...a.uv, ...b.uv, ...c.uv); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
// Prisma y-akselin suuntaan: renkaat [y, säde, x-siirto, z-siirto, z-säde (oletus = säde)], n sivua; u-alue ja v-alue tekstuurissa (0-1)
export function prism(rings, n, u0, u1, v0, v1, rot = 0) {
  const tris = [], y0 = rings[0][0], y1 = rings[rings.length - 1][0];
  const P = (ri, k) => { const [y, rad, ox = 0, oz = 0, radZ = rad] = rings[ri], a = rot + (k / n) * Math.PI * 2; return [ox + Math.cos(a) * rad, y, oz + Math.sin(a) * radZ]; };
  const V = (y) => v0 + (v1 - v0) * (y1 - y) / (y1 - y0);
  for (let ri = 0; ri < rings.length - 1; ri++) for (let k = 0; k < n; k++) {
    const ua = u0 + (u1 - u0) * k / n, ub = u0 + (u1 - u0) * (k + 1) / n;
    const a = { p: P(ri, k), uv: [ua, V(rings[ri][0])] }, b = { p: P(ri, k + 1), uv: [ub, V(rings[ri][0])] };
    const c = { p: P(ri + 1, k + 1), uv: [ub, V(rings[ri + 1][0])] }, d = { p: P(ri + 1, k), uv: [ua, V(rings[ri + 1][0])] };
    tris.push([a, c, b], [a, d, c]);
  }
  // päädyt
  for (const [ri, flip] of [[0, true], [rings.length - 1, false]]) {
    const [y, , ox = 0, oz = 0] = rings[ri], cc = { p: [ox, y, oz], uv: [(u0 + u1) / 2, V(y)] };
    for (let k = 0; k < n; k++) { const a = { p: P(ri, k), uv: [u0, V(y)] }, b = { p: P(ri, k + 1), uv: [u1, V(y)] }; tris.push(flip ? [cc, a, b] : [cc, b, a]); }
  }
  return tris;
}
// Kivi: kupera, muhkurainen monitahokas (x = terän suunta, y = varren suunta, z = paksuus), epäsymmetrinen
export function stoneHead() {
  const px = (x) => 0.5 + 0.49 * (x + 0.056) / 0.216;   // u: perä -> terä
  const L = [
    [-0.05, 0.026, 0.021], [-0.056, -0.02, 0.018], [-0.047, 0.022, -0.023], [-0.053, -0.025, -0.019],
    [0.018, 0.041, 0.031], [0.026, -0.036, 0.027], [0.021, 0.037, -0.028], [0.031, -0.041, -0.03],
    [0.09, 0.05, 0.017], [0.096, -0.047, 0.021], [0.086, 0.044, -0.021], [0.1, -0.051, -0.015],
    [0.146, 0.041, 0.003], [0.139, -0.05, -0.002], [0.16, -0.008, 0.001],
  ];
  const v = (i) => ({ p: L[i], uv: [px(L[i][0]), 1 - (0.5 * (L[i][1] + 0.06) / 0.12)] });
  const F = [
    [0, 2, 1], [1, 2, 3],
    [0, 1, 4], [1, 5, 4], [4, 5, 8], [5, 9, 8], [8, 9, 12], [9, 14, 12], [9, 13, 14],
    [2, 6, 3], [3, 6, 7], [6, 10, 7], [7, 10, 11], [10, 12, 11], [11, 12, 14], [11, 14, 13],
    [0, 4, 2], [2, 4, 6], [4, 8, 6], [6, 8, 10], [8, 12, 10],
    [1, 3, 5], [3, 7, 5], [5, 7, 9], [7, 11, 9], [9, 11, 13],
  ];
  return F.map(([a, b, c]) => [v(a), v(b), v(c)]);
}
// Kolmioiden muunnos: kierto z-akselin ympäri (xy-taso), x-akselin ympäri ja siirto
export const xf = (tris, { rz = 0, rx = 0, t = [0, 0, 0] }) => tris.map((tri) => tri.map((q) => {
  let [x, y, z] = q.p;
  [x, y] = [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz)];
  [y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
  return { p: [x + t[0], y + t[1], z + t[2]], uv: q.uv };
}));

let _axeGeo = null, _axeMat = null;
export function makeAxe() {
  if (!_axeGeo) {
    const U = (px) => px / 64, Vv = (px) => 1 - px / 64;
    const tris = [];
    // risu: paksu, hieman mutkitteleva, seitsemän tahkoa, päät katkaistu
    tris.push(...prism([[-0.15, 0.021, 0.004, 0.001], [-0.11, 0.024, 0.002, 0], [-0.04, 0.022, -0.002, 0.002], [0.06, 0.021, 0, -0.002],
      [0.16, 0.023, 0.005, 0], [0.25, 0.021, 0.007, 0.002], [0.34, 0.023, 0.004, 0], [0.44, 0.021, 0.001, -0.001], [0.47, 0.018, 0.002, 0]], 7, U(0), U(32), Vv(0), Vv(64) + 0.001, 0.2));
    // katkaistun oksan tynkä
    tris.push(...xf(prism([[0, 0.009], [0.03, 0.008], [0.034, 0.006]], 5, U(0), U(8), Vv(14), Vv(20)), { rz: 1.1, rx: -0.5, t: [0.004, 0.2, 0] }));
    // kivi lyötynä halkioon vinoon
    tris.push(...xf(stoneHead(), { rz: -0.14, rx: 0.06, t: [0.004, 0.39, 0] }));
    // narukierrokset: epätasaiset ja vinot terän ala- ja yläpuolella
    tris.push(...xf(prism([[-0.012, 0.025], [0.012, 0.026]], 7, U(32), U(64), Vv(32), Vv(44), 0.5), { rz: 0.18, rx: 0.1, t: [0.004, 0.335, 0] }));
    tris.push(...xf(prism([[-0.008, 0.024], [0.008, 0.024]], 7, U(32), U(64), Vv(44), Vv(52), 0.9), { rz: -0.12, rx: -0.15, t: [0.004, 0.31, 0] }));
    tris.push(...xf(prism([[-0.011, 0.024], [0.011, 0.023]], 7, U(32), U(64), Vv(52), Vv(64), 0.2), { rz: -0.22, rx: 0.12, t: [0.003, 0.442, 0] }));
    // ristiin kiven yli: litteät narut, jotka kiertävät kiven ja varren
    for (const [rz, dx] of [[0.75, 0.0], [-0.75, 0.002]]) {
      const strap = prism([[-0.062, 0.006], [0.062, 0.006]], 4, U(32), U(64), Vv(32), Vv(40), 0.785).map((tr) => tr.map((q) => ({ p: [q.p[0], q.p[1], q.p[2] * 5.6], uv: q.uv })));
      tris.push(...xf(strap, { rz, t: [dx + 0.006, 0.39, 0] }));
    }
    _axeGeo = flatGeo(tris);
    _axeMat = new THREE.MeshLambertMaterial({ map: axeTexture(), flatShading: true, side: THREE.DoubleSide });
  }
  const m = new THREE.Mesh(_axeGeo, _axeMat);
  m.castShadow = true;
  m.name = 'kivikirves';
  return m;
}

// Kvartsikirves (avain hiottukirves): kivikirvestä "jalompi", mutta yhä alkeellinen työkalu.
// Varsi on suora, puoliksi vetoveitsellä kuorittu (kuorta jäänyt laikkuina, kahvan kohta kokonaan paljas ja kulunut)
// ja yläpäästä paksunnettu. Maitokvartsinen terä on hiottu säännölliseksi kahdeksantahkoiseksi kiilaksi; se kulkee
// paksunnoksen läpi tehdystä reiästä, ja reiän suulle on lyöty puukiilat (ei narua). Perä työntyy varren taakse.
// Tekstuuri 64 x 64 px samaan tapaan kuin kivikirveessä: harkitut muodot, ei kohinaa.
const QP = {
  w: [[112, 80, 48], [150, 112, 70], [186, 148, 98], [212, 180, 128], [232, 208, 160]],          // kuorittu puu
  q: [[112, 108, 108], [158, 154, 152], [196, 192, 188], [220, 216, 210], [238, 234, 228], [252, 250, 246]],   // hiottu maitokvartsi
  k: [[70, 44, 26], [104, 68, 40], [136, 94, 56], [164, 120, 74]],                               // kiilat: tumma tervaskanto
};
export function quartzAxeTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    const cl = (k, n) => Math.max(0, Math.min(n - 1, k));
    // --- Varsi (x 0-31 = kahdeksan tahkoa à 4 px, y 0 = yläpää) ---
    // Kuorilaikut [tahko, alku, loppu]; reunat repaleiset. Kahvan kohta (y 40-58) on paljas.
    const patches = [[1, 8, 30], [2, 14, 26], [4, 2, 18], [5, 4, 12], [6, 26, 38], [7, 22, 34], [0, 59, 64], [3, 60, 64], [5, 58, 64]];
    const tone = [0, 1, 0, 0, 1, 0, 1, 0];
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      const f = x >> 2, c = x & 3;
      if (y === 0 || y === 63) { put(x, y, QP.w[3]); continue; }                 // sahatut päät
      let bark = -1;
      for (const [pf, a, b] of patches) {
        if (pf !== f) continue;
        const y0 = a + ((hash(x, 11) * 3) | 0), y1 = b - ((hash(x, 12) * 3) | 0);
        if (y >= y0 && y <= y1) bark = y === y0 || y === y1 ? 9 : 1;
      }
      if (bark === 9) { put(x, y, QP.w[0]); continue; }                            // vetoveitsen leikkaama kuoren reuna
      if (bark === 1) {
        let k = c === 3 ? 3 : 2;
        if (c === 1 && (y + f * 3) % 7 < 4) k = 0;                                // kuoren halkeama
        else if (c === 0) k = 1;
        put(x, y, PAL.b[k]); continue;
      }
      let k = 2 + tone[f];
      if (c === 0) k++;                                                            // tahkon särmä
      if (c === ((f * 3) & 3) && (y + f * 13) % 16 < 10) k--;                       // syyjuova
      if ((y + f * 5) % 11 === 0) k++;                                            // vetoveitsen vetojen raja
      if (y >= 40 && y <= 58) k--;                                                // kahva: käsien tummentama
      if (f === 3 && Math.hypot((c - 1.5) * 1.4, y - 33) < 2.2) k = Math.hypot((c - 1.5) * 1.4, y - 33) < 1.2 ? 0 : 1;   // oksankohta
      put(x, y, QP.w[cl(k, 5)]);
    }
    // --- Terä (x 32-63 ympäri, kahdeksan tahkoa à 4 px; y 0 = terä, 31 = perä) ---
    // Tahko 1 ja 5 = leveät kyljet, 3 = yläsyrjä, 7 = alasyrjä. Valo ylhäältä.
    const base = [2, 3, 4, 4, 4, 3, 2, 1];
    for (let r = 0; r < 32; r++) for (let j = 0; j < 32; j++) {
      const f = j >> 2, c = j & 3, broad = f === 1 || f === 5;
      let k = base[f];
      if (broad && r >= 8 && r <= 18 && c === 1) k++;                              // kiiltojuova
      if (broad && (r - 2 * c === 13 || r - 2 * c === 21)) k--;                    // harmaat, läpikuultavat juonteet
      if (r <= 5) k++;                                                            // kirkkaaksi hiottu viiste
      if (r >= 26 && (j + r * 3) % 5 === 0) k--;                                   // perä on vain naputeltu muotoon
      if (r === 31) k--;
      if (hash(j + 90, r + 7) > 0.985) k = 5;
      if (r === 0) k = 5;                                                         // särmä
      put(32 + j, r, QP.q[cl(k, 6)]);
    }
    // --- Kiilat (x 32-63, y 32-47): tumma pihkainen puu, pitkittäiset syyt ---
    for (let y = 32; y < 48; y++) for (let x = 32; x < 64; x++) put(x, y, QP.k[y === 32 || y === 47 ? 3 : [2, 2, 1, 2, 3, 2, 2, 1][x & 7]]);
    g.putImageData(img, 0, 0);
  }, { mip: false });
}

let _qAxe = null;
export function makeGroundAxe() {
  if (!_qAxe) {
    const tex = quartzAxeTexture();
    const U = (px) => px / 64, Vv = (px) => 1 - px / 64;
    const wood = [];
    // varsi: suora, tyvessä pieni nuppi, yläpää paksunnettu terän suuntaan (soikea)
    wood.push(...prism([[-0.168, 0.016], [-0.16, 0.021], [-0.148, 0.019, 0.001], [-0.06, 0.019, 0.001, 0.001], [0.06, 0.0195, 0, 0.001],
      [0.18, 0.02, -0.001, 0], [0.29, 0.021], [0.335, 0.024, 0, 0, 0.022], [0.365, 0.03, 0, 0, 0.027], [0.44, 0.031, 0, 0, 0.027],
      [0.465, 0.027, 0, 0, 0.023], [0.478, 0.018, 0, 0, 0.015]], 8, U(0), U(32), Vv(0), Vv(64) + 0.001, Math.PI / 8));
    // kiilat reiän suulla: terän yläpuolella edessä ja alapuolella perän puolella
    const wedge = (x, y) => xf(prism([[-0.009, 0.006, 0, 0, 0.02], [0.009, 0.006, 0, 0, 0.02]], 4, U(32), U(64), Vv(32), Vv(48), Math.PI / 4), { rz: -Math.PI / 2, t: [x, y, 0] });
    wood.push(...wedge(0.03, 0.4325), ...wedge(-0.03, 0.3675));
    // terä: kahdeksantahkoinen kiila perästä (-x) terään (+x); kaareva särmä
    let head = prism([[-0.07, 0.014, 0, 0, 0.012], [-0.06, 0.022, 0, 0, 0.019], [-0.035, 0.026, 0, 0, 0.024], [0, 0.028, 0, 0, 0.025],
      [0.04, 0.032, 0, 0, 0.023], [0.085, 0.039, 0, 0, 0.017], [0.125, 0.046, 0, 0, 0.009], [0.152, 0.05, 0, 0, 0.002]], 8, U(32), U(64), Vv(0), Vv(32), Math.PI / 8);
    head = xf(head, { rz: -Math.PI / 2 }).map((tr) => tr.map((q) => {
      const [x, y, z] = q.p, e = Math.max(0, (x - 0.06) / 0.09);
      return { p: [x - e * 6 * y * y, y + 0.4, z], uv: q.uv };
    }));
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(flatGeo(wood), new THREE.MeshLambertMaterial({ map: tex, flatShading: true, side: THREE.DoubleSide })),
      new THREE.Mesh(flatGeo(head), new THREE.MeshPhongMaterial({ map: tex, flatShading: true, side: THREE.DoubleSide, shininess: 60, specular: 0x3a3a40 })));
    _qAxe = grp;
  }
  const m = _qAxe.clone();
  m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  m.name = 'hiottukirves';
  return m;
}

// Sarvihakku (avain sarvikuokka): alkeellinen työkalu. Varsi on oksainen karahka (kuori päällä, oksankohtia ja
// katkaistuja oksantynkiä, kahvan kohdalta kulunut). Sen päähän on sidottu tuohisuikaleilla pala hirvensarven runkoa (varresta roikkuu harmaata naavaa):
// taaempi pää on katkaistu (huokoinen ydin näkyy), etupää kaartuu eteen ja alas hakun piikiksi, ja rungosta
// nousee yksi lyhyt haara. Sarven pinta on uurteinen ja helmeinen, kärjet kuluneet sileiksi ja vaaleiksi.
// Tekstuuri 64 x 64 px: varsi x 0-31, sarvi x 32-63 / y 0-47, tuohi x 32-63 / y 48-63.
const PP = {
  b: [[40, 33, 26], [62, 51, 40], [86, 72, 57], [110, 95, 76], [132, 116, 94]],                 // karahkan kuori
  w: [[110, 82, 52], [150, 116, 76], [186, 152, 104], [214, 184, 136]],                          // paljas puu
  a: [[92, 80, 64], [136, 124, 104], [172, 162, 140], [200, 192, 172], [224, 218, 200], [244, 241, 230]],   // sarvi
  t: [[36, 32, 30], [150, 120, 88], [214, 206, 190], [236, 230, 216], [250, 246, 236]],           // tuohi
};
export function pickTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    const cl = (k, n) => Math.max(0, Math.min(n - 1, k));
    // --- Varsi: kuori pystyhalkeamin, paljon oksankohtia [x, y, leveys, korkeus], kahva kulunut ---
    const knots = [[5, 6, 2.2, 3], [21, 12, 1.8, 2.6], [12, 19, 2.6, 3.4], [27, 25, 1.6, 2.2], [3, 31, 2, 2.8], [17, 36, 1.7, 2.4], [9, 60, 1.8, 2.4], [25, 57, 2.2, 3]];
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      if (y === 0 || y === 63) { put(x, y, PP.w[2]); continue; }
      let k = 2 + (x % 4 === 3 ? 1 : 0);
      if (x % 4 === 1 && (y + ((hash(x, 3) * 9) | 0)) % 9 < 6) k = 0;          // halkeama
      if (hash(x + 50, y) < 0.04) k = 1;
      let worn = y >= 40 + ((hash(x, 7) * 4) | 0) && y <= 56 - ((hash(x, 8) * 4) | 0) && !(x % 6 === 2 && y % 5 < 3);              // kahva: kuori kulunut, kaistaleita jäljellä
      if (worn) k = x % 5 === 0 ? 2 : 1;
      for (const [kx, ky, rw, rh] of knots) {
        let dx = Math.abs(x - kx); dx = Math.min(dx, 32 - dx);
        const d = Math.hypot(dx / rw, (y - ky) / rh);
        if (d < 1.9) { worn = false; k = d < 0.55 ? 0 : d < 1.0 ? 10 : d < 1.3 ? 1 : 4; }   // tumma sydän, vaalea puurengas, kuoren reuna ja pullistuma
      }
      put(x, y, k === 10 ? PP.w[2] : worn ? PP.w[cl(k, 4)] : PP.b[cl(k, 5)]);
    }
    // --- Sarvi (u ympäri, v 0 = katkaistu tyvi, 47 = kärki) ---
    for (let y = 0; y < 48; y++) for (let x = 0; x < 32; x++) {
      const t = y / 47;
      // pitkittäiset, hieman aaltoilevat uurteet ja harjanteet; tyvi tummempi ja rosoisempi, kärki kulunut vaaleaksi
      const col = (x + ((hash(x >> 2, (y / 12) | 0) * 2) | 0)) % 4;               // uurre siirtyy hitaasti sivuttain
      const dash = hash(x, (y / 5) | 0) < 0.8;                                    // uurteet katkeilevat
      let k = col === 0 && dash ? 1 : col === 2 ? 3 : 2;
      if (t < 0.3 && k > 1) k--;
      if (t > 0.62) k = Math.max(k, 3);
      if (t > 0.78) k = Math.max(k, col === 0 ? 3 : 4);
      if (t > 0.9) k = 5;
      if (y >= 2 && y <= 7) k = hash(x, y) < 0.35 ? 3 : hash(x + 9, y) < 0.5 ? 0 : 1;   // ruusuke: tumma, rosoinen
      if (y <= 1) k = y === 0 ? 4 : 2;                                           // sahattu reuna
      put(32 + x, y, PP.a[cl(k, 6)]);
    }
    // --- Tuohisuikale: valkoinen, vaakasuorat tummat huokoset, reunat ruskeat ---
    for (let y = 48; y < 64; y++) for (let x = 32; x < 64; x++) {
      const ly = y - 48;
      let k = ly === 0 || ly === 15 ? 1 : 3;
      if (k === 3 && (ly === 4 || ly === 10) && (x * 3 + ly) % 11 < 4) k = 0;     // huokosrivit
      else if (k === 3 && (x + ly) % 7 === 0) k = 2;
      else if (k === 3 && ly < 3) k = 4;
      put(x, y, PP.t[k]);
    }
    g.putImageData(img, 0, 0);
  }, { mip: false });
}
// Kaareva putki pisteiden [x, y, z, säde] kautta; poikkileikkaus kohtisuorassa kulkusuuntaan (tasossa z-akselin kanssa)
export function bent(pts, n, u0, u1, v0, v1, rot = 0, jit = 0, seed = 0) {
  const ring = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const T = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const Z = new THREE.Vector3(0, 0, 1), N = new THREE.Vector3().crossVectors(T, Z).normalize(), B = new THREE.Vector3().crossVectors(N, T);
    const out = [];
    for (let k = 0; k <= n; k++) { const an = rot + (k / n) * Math.PI * 2, r = p[3] * (1 + (hash(i * 7 + (k % n), seed) - 0.5) * jit); out.push([p[0] + (Math.cos(an) * N.x + Math.sin(an) * B.x) * r, p[1] + (Math.cos(an) * N.y + Math.sin(an) * B.y) * r, p[2] + (Math.cos(an) * N.z + Math.sin(an) * B.z) * r]); }
    return out;
  });
  const tris = [], V = (i) => v0 + (v1 - v0) * i / (pts.length - 1);
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) {
    const ua = u0 + (u1 - u0) * k / n, ub = u0 + (u1 - u0) * (k + 1) / n;
    const a = { p: ring[i][k], uv: [ua, V(i)] }, b = { p: ring[i][k + 1], uv: [ub, V(i)] }, c = { p: ring[i + 1][k + 1], uv: [ub, V(i + 1)] }, d = { p: ring[i + 1][k], uv: [ua, V(i + 1)] };
    tris.push([a, b, c], [a, c, d]);
  }
  const p0 = pts[0], cc = { p: [p0[0], p0[1], p0[2]], uv: [(u0 + u1) / 2, v0] };          // katkaistu tyvi
  for (let k = 0; k < n; k++) tris.push([cc, { p: ring[0][k + 1], uv: [u0, v0] }, { p: ring[0][k], uv: [u1, v0] }]);
  return tris;
}
let _pick = null;
export function makePick() {
  if (!_pick) {
    const tex = pickTexture();
    const U = (px) => px / 64, Vv = (px) => 1 - px / 64;
    const wood = [], bark = [];
    // oksainen karahka: mutkia, paksunnoksia oksankohdissa
    wood.push(...prism([[-0.16, 0.019, 0.003, 0], [-0.13, 0.022, 0.001, 0.001], [-0.08, 0.02, -0.002, 0.002], [-0.02, 0.021, -0.001, 0], [0.04, 0.024, 0.002, -0.002],
      [0.09, 0.021, 0.004, 0], [0.16, 0.02, 0.002, 0.002], [0.22, 0.023, -0.002, 0.001], [0.28, 0.021, -0.003, -0.001], [0.35, 0.021, 0, 0], [0.44, 0.02, 0, 0], [0.485, 0.019, 0.001, 0], [0.5, 0.015, 0.001, 0]],
      7, U(0), U(32), Vv(0), Vv(64) + 0.001, 0.4));
    // katkaistut oksantyngät
    for (const [y, rz, rx, l, r] of [[0.04, 1.0, 0.6, 0.036, 0.01], [0.19, -1.1, -0.4, 0.03, 0.009], [0.29, 0.9, -1.9, 0.026, 0.008], [-0.1, -0.9, 2.2, 0.028, 0.008], [0.12, 0.8, 2.6, 0.02, 0.007]])
      wood.push(...xf(prism([[0, r], [l * 0.8, r * 0.85], [l, r * 0.7]], 5, U(0), U(8), Vv(10), Vv(16)), { rz, rx, t: [0, y, 0] }));
    // Sarvipää: hirvensarvesta (antler.js) on otettu runko tyvestä noin 30 cm; kulmahaara ja latva on katkaistu pois ja
    // rungon pää vuoltu suippeaksi kärjeksi. Runko on vaakasuorassa: ruusuke takana nuppina, kärki edessä hakun piikkinä,
    // lyhyt haara nousee rungon keskeltä ylös ja eteen. Varsi kulkee rungon tyvipäähän poratun reiän läpi, ja sen pää näkyy rungon
    // yläpuolella. Muunnos (x, y, z) -> (y, x, -z) kääntää sarven rungon +x:ään ja haaran ylös.
    const HY = 0.43, HX = 0.062;
    const raw = antlerTris(0.29, { point: 0.07, brow: false, moss: true,
      // haara lähtee rungosta loivasti, lähes sen suuntaisena ja paksuna, ja kaartuu pehmeästi ylös kuin puun oksa
      tine: [[-0.006, 0.128, 0.006, 0.019], [-0.002, 0.15, 0.006, 0.0172], [0.007, 0.173, 0.007, 0.0155], [0.019, 0.195, 0.007, 0.0135], [0.034, 0.215, 0.007, 0.0114],
        [0.05, 0.233, 0.007, 0.009], [0.063, 0.249, 0.007, 0.0064], [0.072, 0.262, 0.007, 0.0037], [0.077, 0.27, 0.007, 0.0012]] });
    const toTool = (arr) => arr.map((tr) => tr.map((q) => ({ p: [q.p[1] - HX, HY + q.p[0], -q.p[2]], uv: q.uv })));
    const horn = toTool(raw), moss = toTool(raw.moss);
    // tuohisidonta varressa heti sarven alla
    const band = (h, r) => prism([[-h, r], [h, r + 0.001]], 9, U(32), U(64), Vv(48), Vv(64), 0.3);
    bark.push(...xf(band(0.009, 0.0205), { rz: 0.06, rx: 0.05, t: [0.001, 0.392, 0] }));
    bark.push(...xf(band(0.006, 0.0215), { rz: -0.14, rx: -0.08, t: [0.001, 0.372, 0] }));
    // naava: harmaat, riippuvat jäkälätupsut (ristikkäiset tasot, läpinäkyvä pikselitekstuuri) sidonnan alla ja varressa
    const naava = [];
    const tuft = (th, y0, len, w, r = 0.023) => {
      const cx = Math.cos(th), cz = Math.sin(th);
      for (const rot of [0, Math.PI / 2]) {
        const ex = Math.cos(th + rot + Math.PI / 2), ez = Math.sin(th + rot + Math.PI / 2), N = 3;
        const P = (i, e) => { const t = i / N, out = r + 0.004 + t * t * 0.012, ww = w * (1 - t * 0.35); return [cx * out + ex * e * ww, y0 - t * len, cz * out + ez * e * ww]; };
        for (let i = 0; i < N; i++) {
          const v0 = 1 - i / N, v1 = 1 - (i + 1) / N;
          const a = { p: P(i, -0.5), uv: [0, v0] }, b = { p: P(i, 0.5), uv: [1, v0] }, c = { p: P(i + 1, 0.5), uv: [1, v1] }, d = { p: P(i + 1, -0.5), uv: [0, v1] };
          naava.push([a, b, c], [a, c, d]);
        }
      }
    };
    tuft(0.9, 0.366, 0.1, 0.036, 0.023); tuft(-2.0, 0.364, 0.075, 0.032, 0.023); tuft(2.4, 0.2, 0.08, 0.034); tuft(-0.5, 0.1, 0.06, 0.028);
    const naavaTex = canvasTex(16, 32, (g) => {
      const img = g.createImageData(16, 32), NP = [[78, 86, 72], [108, 118, 100], [136, 146, 126], [162, 170, 150]];
      for (let x = 0; x < 16; x++) {
        const len = 12 + ((hash(x, 21) * 20) | 0), sway = hash(x, 22) < 0.5 ? 1 : -1;     // jokainen säie on eri pituinen
        for (let y = 0; y < len; y++) {
          const xx = (x + (y > len * 0.6 ? sway : 0) + 16) % 16, i = (y * 16 + xx) * 4, k = y < 3 ? 1 : (x + (y >> 2)) % 4 === 0 ? 3 : 2;
          const c = y === len - 1 ? NP[0] : NP[k];
          img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { mip: false });
    const mat = new THREE.MeshLambertMaterial({ map: tex, flatShading: true, side: THREE.DoubleSide });
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(flatGeo([...wood, ...bark]), mat), new THREE.Mesh(flatGeo(horn), antlerMaterial()),
      new THREE.Mesh(flatGeo(naava), new THREE.MeshLambertMaterial({ map: naavaTex, alphaTest: 0.5, side: THREE.DoubleSide })),
      new THREE.Mesh(flatGeo(moss), new THREE.MeshLambertMaterial({ map: canvasTex(8, 8, (g) => {
        const MP = [[52, 76, 30], [70, 98, 38], [92, 122, 46], [118, 146, 58]];   // sammal: tummasta kellanvihreään
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const c = MP[(hash(x + 3, y + 5) * 4) | 0]; g.fillStyle = `rgb(${c})`; g.fillRect(x, y, 1, 1); }
      }, { mip: false }), flatShading: true, side: THREE.DoubleSide })));
    _pick = grp;
  }
  const m = _pick.clone();
  m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  m.name = 'sarvikuokka';
  return m;
}

// Kiinnitys oikean käden luuhun: nyrkin aukko (mitattu luun yksiköissä), rystyslinja +Z, sormet -X.
// Varsi kulkee nyrkissä vinosti kämmenen poikki (etusormen tyvestä kämmenen ulkosyrjälle) kuten oikeassa
// vasaraotteessa: terän pää kallistuu GRIP_TILT verran sormien suuntaan. Ilman tätä varsi oli tasan kohtisuorassa
// kyynärvarteen, ja osumassa ranteen olisi pitänyt taipua noin 54° sivulle, jolloin kädet kiertyivät solmuun.
const GRIP = new THREE.Vector3(-8.6, -3.2, 0.2);
const GRIP_TILT = 0.3;
// työkalun akselit käden akseleista: tf = terän suunta, tk = varren suunta
const toolAxes = (f, k) => ({ tf: f.clone().multiplyScalar(Math.cos(GRIP_TILT)).addScaledVector(k, -Math.sin(GRIP_TILT)).normalize(),
  tk: k.clone().multiplyScalar(Math.cos(GRIP_TILT)).addScaledVector(f, Math.sin(GRIP_TILT)).normalize() });
const RT = toolAxes(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1));
const AXE_BASIS = new THREE.Matrix4().makeBasis(RT.tf, RT.tk, new THREE.Vector3().crossVectors(RT.tf, RT.tk).normalize());
// Otteen paikka varrella: userData.grip = kohta (m), josta yksi käsi puristaa. Kahden käden iskussa (k = 1) käsi liukuu
// ylemmäs (kohta 0), jotta vasen mahtuu sen alle.
export function slideGrip(m, k) { m.quaternion.setFromRotationMatrix(AXE_BASIS); m.position.copy(GRIP).addScaledVector(RT.tk, -(m.userData.grip || 0) * (1 - k) * m.scale.x); }
// Kädessä pidettävä työkalu (kirves, nuija): sama ote, varsi mallin +Y
export function attachTool(rp, hand, key, make) {
  rp.tools = rp.tools || {};
  if (rp.tools[key]) return rp.tools[key];
  const m = make();
  const s = new THREE.Vector3(); hand.getWorldScale(s);   // mallin koko metreinä maailmassa
  m.quaternion.setFromRotationMatrix(AXE_BASIS);
  m.scale.setScalar(1 / s.x); slideGrip(m, 0);
  hand.add(m);
  rp.tools[key] = m;
  return m;
}

// ---------- Heilautus ----------
const _H = new THREE.Vector3(), _Eg = new THREE.Vector3(), _C = new THREE.Vector3(), _G = new THREE.Vector3(), _A = new THREE.Vector3();
const _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _ql = new THREE.Quaternion(), _pq = new THREE.Quaternion();
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
const HL = new THREE.Vector3(0, 0, 1), XL = new THREE.Vector3(-1, 0, 0);   // oikean käden paikallinen varsi / terä
const slerpV = (out, a, b, t) => { const ang = a.angleTo(b); if (ang < 1e-4) return out.copy(a); const s = Math.sin(ang); return out.copy(a).multiplyScalar(Math.sin((1 - t) * ang) / s).addScaledVector(b, Math.sin(t * ang) / s); };

// Vaiheet ajan funktiona.
// p = liikkeen kohta: 0 = valmiusasento edessä, 1 = kirves oikean olan takana, 2 = osuma edessä rungon
// korkeudella, 2.3 = terä painunut. lean = vartalon nojaus (+ eteen), coil = kierto (+ oikealle taakse),
// dip = polvinotkahdus, drive = painonsiirto (-1 taakse ... +1 eteen), w = paino animaatioon nähden.
// Nopeus on lähes jatkuva: iskun loppuvauhti 0,96 * 0,7 / 0,2 = 3,4 p/s ja puraisun alkuvauhti 2 * 0,35 / 0,25 = 2,8 p/s,
// joten osumassa ei ole äkkipysähdystä, vaan terä hidastuu tasaisesti nollaan.
const RAISE = 0.6, HOLD = 0.65, IMPACT = SWING_HIT, BITE = 1.17, STRIKE = IMPACT - HOLD, BITE_P = 0.35;
// c = jatkuuko hakkaaminen (0-1): silloin kirves nousee puraisusta suoraan valmiuteen eikä käsi päästä irti. w0 = paino iskun alkaessa
export function swingPhase(t, c = 0, w0 = 0) {
  let p, lean, coil, dip, drive, w = 1;
  if (t < RAISE) {
    const u = ss(t / RAISE);
    p = u; lean = -0.06 * u; coil = 0.45 * u; dip = 0.02 * u; drive = -0.45 * u; w = Math.max(w0, ss(t / 0.25));
  } else if (t < HOLD) {
    const u = ss((t - RAISE) / (HOLD - RAISE));
    p = 1 + 0.04 * u; lean = -0.06 - 0.03 * u; coil = 0.45 + 0.04 * u; dip = 0.02; drive = -0.45;   // jännitys ylhäällä
  } else if (t < IMPACT) {
    const x = (t - HOLD) / STRIKE, a = 0.35 * x * x + 0.65 * ss(x);      // kiihtyy; loppunopeus 0,7 x²:n nopeudesta
    p = 1.04 + 0.96 * a; lean = -0.09 + 0.33 * ss(x); coil = 0.49 - 0.64 * ss(x); dip = 0.02 + 0.06 * ss(x); drive = -0.45 + 1.4 * ss(x);
  } else if (t < BITE) {
    const x = (t - IMPACT) / (BITE - IMPACT), e = 1 - (1 - x) * (1 - x);   // hidastuu tasaisesti nollaan
    p = 2 + BITE_P * e; lean = 0.24 + 0.04 * e; coil = -0.15 - 0.05 * e; dip = 0.08 + 0.03 * e; drive = 0.95;
  } else {
    const x = ss((t - BITE) / (SWING_T - BITE));
    p = 2 + BITE_P + (1 - BITE_P) * ss(x / 0.8); lean = 0.28 * (1 - x); coil = -0.2 * (1 - x); dip = 0.11 * (1 - x); drive = 0.95 * (1 - x); w = 1 - x * (1 - c);
    // palautus: oikea käsi kantaa kirveen IK:lla lantion viereen ja sekoittuu animaatioon vasta lopussa; vasen päästää
    // irti heti. Luiden kierron sekoitus suoraan veisi ristissä olevan käden lyhintä tietä vartalon läpi (mitattu 18 cm).
    return { p, lean, coil, dip, drive, w, wR: 1 - ss((x - 0.65) / 0.35) * (1 - c), wL: 1 - ss(x / 0.9) * (1 - c), x };
  }
  return { p, lean, coil, dip, drive, w, wR: w, wL: w, x: 0 };
}

// Vartalo (ennen käsiä): rot = rotateBoneAboutSide hahmon juuren suhteen. Kierto y-akselin ympäri positiivisena kääntää
// rintaa vasemmalle, joten coil (+ = oikealle) käännetään (mitattu: ennen nosto käänsi rintaa 32° väärään suuntaan).
// Peilatussa iskussa myös perusasennon vinous peilataan: kirves oikeassa kädessä hartialinja on valmiiksi hieman
// kääntynyt (oikea olka edempänä). Ilman korjausta peilatussa osumassa vasen olka oli vain 4 cm edempänä, kun
// tavallisessa iskussa oikea on 12 cm edempänä, ja alempi oikea käsi jäi koukkuun kyynärpää pystyssä.
const _sbL = new THREE.Vector3(), _sbR = new THREE.Vector3();
export function swingBody(rp, rot, t, mir = false, facing = null, c = 0, w0 = 0, W = 1) {
  const P = swingPhase(t, c, w0); P.w *= W; const ln = P.lean * P.w;
  let tw = -P.coil * P.w * (mir ? -1 : 1);
  if (mir && facing !== null && rp.runBones?.[6] && rp.runBones?.[8]) {
    rp.runBones[6].getWorldPosition(_sbL); rp.runBones[8].getWorldPosition(_sbR);
    const sx = _sbR.x - _sbL.x, sz = _sbR.z - _sbL.z;
    // rinnan suunta = sivu x ylös; kulma katsesuuntaan nähden (+ = vasemmalle, kuten kierto y-akselin ympäri)
    const fx = sz, fz = -sx, ax = Math.sin(facing), az = Math.cos(facing);
    let a0 = Math.atan2(az * fx - ax * fz, ax * fx + az * fz);
    if (Math.cos(a0) < 0) a0 = Math.atan2(-(az * fx - ax * fz), -(ax * fx + az * fz));
    tw -= 2 * Math.max(-0.25, Math.min(0.25, a0)) * P.w * (t < BITE ? ss(t / 0.35) : 1 - P.x);   // peilaus tulee ja menee vähitellen, kun iskut seuraavat toisiaan
  }
  if (rp.sp2) { rot(rp.sp2, tw * 0.45, 0, 1, 0); rot(rp.sp2, ln * 0.55); rp.sp2.updateMatrixWorld(true); }
  if (rp.sp3) { rot(rp.sp3, tw * 0.55, 0, 1, 0); rot(rp.sp3, ln * 0.45); rp.sp3.updateMatrixWorld(true); }
  if (rp.neck) { rot(rp.neck, -tw * 0.85, 0, 1, 0); rot(rp.neck, -ln * 0.7); rp.neck.updateMatrixWorld(true); }
}

// Avainasennot hartioiden keskipisteen M ja vartalon akseleiden suhteen: kahvan keskikohta (kätten välissä)
// [eteen, ylös, sivulle (+ oikealle)] ja varren suunta kädestä terää kohti [eteen, ylös, sivulle].
// Puunhakkuu: kirves nousee oikean olan taakse pään sivulle (ei pään yli), ja isku tulee vinosti ylhäältä
// oikealta alas eteen rungon korkeudelle. Kädet pysyvät koko liikkeen ajan pään edessä tai sivulla ja hartioiden
// alapuolella, eivätkä käsivarret ojennu aivan suoriksi.
const KEYS = [
  { c: [0.33, -0.3, 0.02], h: [0.5, 0.85, 0], fixed: true },        // 0 valmius: kirves vinosti pystyssä edessä
  { c: [0.34, 0.1, 0.17], h: [-0.83, 0.39, 0.39] },     // 1 nosto: kädet oikean olan edessä, kirves olan päällä taakse
  { c: [0.36, -0.06, 0.18], h: [0.12, 0.7, 0.7] },      //   puolivälissä kirves kaartaa oikealta
  { c: [0.42, -0.33, 0.03], h: [0.9, -0.2, -0.38], v: 0.5 },   // 2 osuma: kädet edessä vyötärön yläpuolella, varsi kohti runkoa
  { c: [0.4, -0.38, -0.01], h: [0.84, -0.3, -0.45], v: 0.5 },   // 2.3 puraisu: terä painuu runkoon
  { c: [0.1, -0.52, 0.25], h: [0.75, 0.34, -0.56], fixed: true },   // 3 lepo: kirves oikeassa kädessä lantion vieressä (ei peilata)
];
// Varren suunnat ovat samassa 45° kallistetussa iskutasossa (normaali oikealle-alas): nosto 155° oikealle taakse
// (kirves lähes vaakana olan päällä, ranne peukalon puolelle kuten oikeasti), puoliväli 80°, osuma 22° vasemmalle ja
// puraisu 35°. Terä on koko ajan tason suuntainen, joten se osuu runkoon
// vasemmalle alaviistoon, ja ylempi kyynärvarsi on osumassa lähes rystysten suuntainen (ranne suorana).
// Peilattu isku (vasemman olan yli, sama ote): sivusuunnat ja vartalon kierto käännetään.
const _tn = new THREE.Vector3();
function pose(p, F, ms = 1, c = 0, k = 1) {   // k = kuinka paljon terä on kääntynyt peilattuun iskutasoon
  // p -> kahden avainasennon väli; nosto (0-1) kulkee kaarena kasvojen edestä, isku (1-2) pystykirveen kautta
  let A, B, s;
  if (p <= 1) { A = KEYS[0]; B = KEYS[1]; s = p; }
  else if (p <= 1.5) { A = KEYS[1]; B = KEYS[2]; s = (p - 1) / 0.5; }
  else if (p <= 2) { A = KEYS[2]; B = KEYS[3]; s = (p - 1.5) / 0.5; }
  else if (p <= 2 + BITE_P) { A = KEYS[3]; B = KEYS[4]; s = (p - 2) / BITE_P; }
  else { A = KEYS[4]; B = c > 0 ? { c: KEYS[5].c.map((v, i) => v + (KEYS[0].c[i] - v) * c), h: KEYS[5].h.map((v, i) => v + (KEYS[0].h[i] - v) * c), fixed: true } : KEYS[5]; s = Math.min(1, (p - 2 - BITE_P) / (1 - BITE_P)); }
  const mA = A.fixed ? 1 : ms, mB = B.fixed ? 1 : ms;
  const V = (a, out, m = ms) => out.copy(F.FB).multiplyScalar(a[0]).addScaledVector(F.U, a[1]).addScaledVector(F.side, a[2] * m);
  // Kädet kiertävät hartioiden ympäri: suunta pyöritetään ja etäisyys muutetaan erikseen. Suora viiva veisi kädet
  // olkapäiden viereen, jolloin kyynärpää taittuisi ja IK:n ratkaisu kääntyisi kesken iskun.
  V(A.c, _C, mA); V(B.c, _v, mB);
  const ra = _C.length(), rb = _v.length();
  slerpV(_C, _C.clone().normalize(), _v.normalize(), s).multiplyScalar(ra + (rb - ra) * s);
  // v = peilatussa iskussa varsi kääntyy osumassa vähemmän sivulle: alempi (vasen) kyynärvarsi kiertyisi muuten yli 100°
  slerpV(_H, V(A.h, _v, mA * (ms < 0 && A.v || 1)).normalize(), V(B.h, _v2, mB * (ms < 0 && B.v || 1)).normalize(), s);
  _C.add(F.M);
  // terä iskun suuntaan: iskutason normaali N = nostoasennon varsi x osuman varsi, ja terä = N x varsi. Kierto
  // on kiinteä, joten terä johtaa iskua eikä voi napsahtaa toisin päin kesken liikkeen.
  const tera = (m, out) => { _A.crossVectors(V(KEYS[1].h, _v, m).normalize(), V(KEYS[3].h, _v2, m).normalize()).normalize(); return out.crossVectors(_A, _H).normalize(); };
  tera(1, _Eg);
  if (ms < 0 && k > 0) {   // peilattu isku: terä kääntyy varren ympäri vähitellen (ennen molemmat kädet pyörähtivät 34° yhdessä kuvassa)
    tera(-1, _tn); _Eg.applyAxisAngle(_H, k * Math.atan2(_v.crossVectors(_Eg, _tn).dot(_H), _Eg.dot(_tn)));
  }
}


// ---------- Vartalon muoto käsivarsien törmäyksiin ----------
// Mitattu hahmon skinnatusta verkosta lepoasennossa hartioiden keskipisteen M ja vartalon akseleiden suhteen.
// Vartalo = elliptinen sylinteri lantion luusta kaulan luuhun: [korkeus M:stä, keskikohta eteen, puolisyvyys, puolileveys].
// Akseli seuraa nojausta, ja poikkileikkauksen kierto liukuu lantion suunnasta rinnan suuntaan (vartalon kierto).
// Pää on ellipsoidi. Hartioiden kohdalla leveys on kapeampi, koska olkavarsi kiinnittyy siihen.
const HIP_Y = -0.573, NECK_Y = 0.058;
const TORSO = [
  [0.05, 0.02, 0.1, 0.12], [0.0, -0.01, 0.135, 0.16], [-0.1, -0.01, 0.15, 0.175], [-0.2, 0.0, 0.14, 0.17],
  [-0.3, -0.03, 0.13, 0.16], [-0.45, -0.03, 0.13, 0.16], [-0.6, -0.03, 0.16, 0.2], [-0.78, -0.02, 0.15, 0.2],
];
const HEAD_C = 0.085, HEAD_R = [0.13, 0.15, 0.1];   // pään keskikohta pään luun yläpuolella; säteet eteen, ylös, sivulle
const _hv = new THREE.Vector3(), _hs = new THREE.Vector3(), _hf = new THREE.Vector3(), _hw = new THREE.Vector3();
function makeHull(rp, F, facing) {
  if (!rp.axHB) { const f = (n) => { let r = null; rp.model.traverse((o) => { if (!r && o.isBone && o.name.endsWith(n)) r = o; }); return r; }; rp.axHB = [f('_hip'), f('_neck'), f('_head')]; }
  const [hb, nb, hd] = rp.axHB;
  if (!hb || !nb || !hd) return null;
  const hip = hb.getWorldPosition(new THREE.Vector3()), neck = nb.getWorldPosition(new THREE.Vector3());
  const A = neck.clone().sub(hip), len = A.length(); A.normalize();
  const head = hd.getWorldPosition(new THREE.Vector3()); head.y += HEAD_C;
  const s0 = new THREE.Vector3(Math.sin(facing), 0, Math.cos(facing)).cross(F.U).normalize();   // lantion oikea
  return { hip, A, len, head, s0, s1: F.side.clone(), F };
}
// Tunkeutuma (m, > 0 = sisällä) pisteelle p, jonka säde on r; out = ulospäin työntävä suunta
function hullPen(H, p, r, out) {
  let best = -1;
  _hv.subVectors(p, H.hip);
  const s = _hv.dot(H.A) / H.len, yr = HIP_Y + s * (NECK_Y - HIP_Y);
  if (yr > TORSO[TORSO.length - 1][0] && yr < TORSO[0][0]) {
    let i = 0; while (TORSO[i + 1][0] > yr) i++;
    const a = TORSO[i], b = TORSO[i + 1], k = (a[0] - yr) / (a[0] - b[0]);
    const cf = a[1] + (b[1] - a[1]) * k, hd = a[2] + (b[2] - a[2]) * k + r, hw = a[3] + (b[3] - a[3]) * k + r;
    const w = Math.min(1, Math.max(0, s));
    _hs.copy(H.s0).lerp(H.s1, w); _hs.addScaledVector(H.A, -_hs.dot(H.A)).normalize();
    _hf.crossVectors(H.A, _hs);
    const lf = _hv.dot(_hf) - cf, ls = _hv.dot(_hs), e = Math.hypot(lf / hd, ls / hw);
    if (e < 1) {
      best = (1 - e) * Math.min(hd, hw);
      if (out) out.copy(_hf).multiplyScalar(lf / (hd * hd)).addScaledVector(_hs, ls / (hw * hw)).normalize();
    }
  }
  _hw.subVectors(p, H.head);
  const F = H.F, x = _hw.dot(F.FB) / (HEAD_R[0] + r), y = _hw.dot(F.U) / (HEAD_R[1] + r), z = _hw.dot(F.side) / (HEAD_R[2] + r);
  const e = Math.hypot(x, y, z);
  if (e < 1) {
    const d = (1 - e) * (HEAD_R[2] + r);
    if (d > best) { best = d; if (out) out.copy(F.FB).multiplyScalar(x).addScaledVector(F.U, y).addScaledVector(F.side, z).normalize(); }
  }
  return best;
}
// Käsivarren törmäyskustannus, kun kyynärpää on E: olkavarsi 40 %:sta alkaen (olkapää on kiinni vartalossa) ja kyynärvarsi
const _sp = new THREE.Vector3();
function armCost(H, S, E, W) {
  let c = 0;
  for (let k = 0; k <= 4; k++) { const d = hullPen(H, _sp.lerpVectors(S, E, 0.4 + 0.15 * k), 0.05); if (d > 0) c += d * d; }
  for (let k = 0; k <= 5; k++) { const d = hullPen(H, _sp.lerpVectors(E, W, 0.2 * k), 0.042); if (d > 0) c += d * d; }
  return c;
}
// Kyynärpään kiertokulma olkapää-ranne-akselin ympäri: valitaan kulma, jolla käsivarsi ei mene vartalon sisään ja joka on
// lähinnä toivottua suuntaa (pole). Haku 10° välein ja tarkennus 2,5° välein.
const _du = new THREE.Vector3(), _dv = new THREE.Vector3(), _dd = new THREE.Vector3(), _dE = new THREE.Vector3(), _db = new THREE.Vector3();
const SW_C = new Float32Array(36), SW_T = new Float64Array(36);
function swivel(H, S, W, la, lb, pole, fdir, low = 0) {
  _dd.subVectors(W, S);
  const dist = Math.min(Math.max(_dd.length(), Math.abs(la - lb) + 0.02), (la + lb) * 0.998); _dd.normalize();
  const cosA = (la * la + dist * dist - lb * lb) / (2 * la * dist), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  _du.copy(pole).addScaledVector(_dd, -pole.dot(_dd));
  if (_du.lengthSq() < 1e-8) _du.set(0, -1, 0).addScaledVector(_dd, -_dd.y);
  _du.normalize(); _dv.crossVectors(_dd, _du);
  const cost = (phi) => {
    _db.copy(_du).multiplyScalar(Math.cos(phi)).addScaledVector(_dv, Math.sin(phi));
    _dE.copy(S).addScaledVector(_dd, la * cosA).addScaledVector(_db, la * sinA);
    // 2 cm tunkeutuma ~ 1; ranteen taivutus yli 25°: 45° = 0,4; luontevasta suunnasta 90° = 0,6; kyynärpää olkapään
    // tasolla tai yli (kanansiipi) 10 cm = 1
    _sp.subVectors(W, _dE).normalize();
    const wb = Math.max(0, 0.906 - _sp.dot(fdir));
    const hi = Math.max(0, _dE.y - S.y + 0.06);
    // iskun loppuosassa olkavarsi ei nouse lähes vaakaan (kyynärpää alle 20 cm olkapään alapuolella)
    const hi2 = low * Math.max(0, _dE.y - S.y + 0.2);
    return armCost(H, S, _dE, W) * 2500 + wb * 2.2 + (1 - Math.cos(phi)) * 0.6 + hi * 30 + hi2 * 12;
  };
  // kustannus 10° välein; kutsuja lisää kyynärvarren todellisen kierron ja valitsee
  for (let k = 0; k < 36; k++) SW_C[k] = cost(k * Math.PI / 18);
  return SW_C;
}

export const RAX = { f: XL, k: HL, palm: new THREE.Vector3(0, -1, 0), grip: GRIP, ...RT };   // oikean käden akselit (mitattu käsin)
// Vasemman käden paikalliset akselit mitataan kerran sormien luista (oikealle ne on mitattu käsin, ks. yllä)
export function leftAxes(rp, hand) {
  if (rp.lhAx) return rp.lhAx;
  const find = (re) => { let b = null; hand.traverse((o) => { if (!b && o.isBone && re.test(o.name)) b = o; }); return b; };
  const mid = find(/middle_01/), idx = find(/index_01/), pk = find(/pinky_01/);
  if (!mid || !idx || !pk) return null;
  const f = mid.position.clone().normalize(), k = idx.position.clone().sub(pk.position);
  k.addScaledVector(f, -k.dot(f)).normalize();
  const palm = new THREE.Vector3().crossVectors(f, k).normalize();        // peilikuva oikean käden kämmenestä
  rp.lhAx = { f, k, palm, grip: f.clone().multiplyScalar(8.6).addScaledVector(palm, 3.2), ...toolAxes(f, k) };
  return rp.lhAx;
}

// Käsivarsi kohti annettua käden asentoa (Rw maailmassa) kuten oikea käsi:
// 1) Kyynärpää valitaan niin, että kyynärvarsi osoittaa käden suuntaan (ihannepiste = ranne - sormien suunta *
//    kyynärvarren pituus). Muuten ranne joutuisi taittumaan, kun käden asento tulee kirveestä.
// 2) Käden kierto kyynärvarren akselin ympäri (pronaatio) jaetaan pitkin kyynärvartta kuten oikeassa kädessä:
//    kyynärvarren luuhun 35 % (kyynärpään iho kiertyy vähän) ja sen kiertoluuhun lisäksi 30 % (keskivarsi 65 %).
//    Käsi saa loput 35 % kyynärvarteen nähden, jolloin ranteen iho seuraa kiertoluuta eikä kierry ohueksi. Aiemmin
//    80 % meni kyynärpäähän, ja iho kiertyi siinä jopa 95°. Ranteeseen jää taivutus, enintään WRIST_MAX.
const LO_TW = 0.35, MID_TW = 0.3;
const WRIST_MAX = 0.75, POLE_RATE = 9; // ranteen taivutus enintään noin 35°; kyynärpään suunnan muutos rad/s
let _swT = 0;
const _hv2 = new THREE.Vector3(), _pa = new THREE.Vector3(), _pb = new THREE.Vector3(), _pc = new THREE.Vector3(), _hq = new THREE.Quaternion(), _hq2 = new THREE.Quaternion(), _ha = new THREE.Vector3();
// Ranteen taivutuksen kustannus anatomisten rajojen mukaan. dev > 0 = kyynärpoikkeama (pikkusormen puolelle),
// < 0 = värttinäpoikkeama; flex > 0 = koukistus kämmenen puolelle, < 0 = ojennus. Luontevat rajat: kyynär 25°,
// värttinä 12°, koukistus 40°, ojennus 35° (ääriliike noin 35 / 20 / 70 / 60°). Mitattu ennen: kyynärpoikkeama
// 32-40° koko iskun ajan ja alemmassa kädessä lisäksi 34° ojennus, mikä näytti taittuneelta ranteelta.
const _wf = new THREE.Vector3(), _wd = new THREE.Vector3(), _wk = new THREE.Vector3(), _wp = new THREE.Vector3(), _we = new THREE.Vector3();
function bendCost(dev, flex) {
  const o = Math.max(0, dev - 0.44) + Math.max(0, -0.21 - dev) + Math.max(0, flex - 0.7) + Math.max(0, -0.6 - flex);
  return o * o * 14 + (dev * dev + flex * flex) * 0.35;
}
function bendOf(fa, Rw, axes) {
  _wd.copy(axes.f).applyQuaternion(Rw).normalize();
  _wk.copy(axes.k).applyQuaternion(Rw).normalize();
  _wp.copy(axes.palm).applyQuaternion(Rw).normalize();
  const x = fa.dot(_wd);
  return [Math.atan2(fa.dot(_wk), x), Math.atan2(-fa.dot(_wp), x)];
}
function wristBend(lo, wrist, Rw, axes) {
  lo.getWorldPosition(_we); _wf.subVectors(wrist, _we).normalize();
  const [d, f] = bendOf(_wf, Rw, axes);
  return bendCost(d, f);
}
// Ranteen jäännöskulma (taivutus ja kyynärvarteen jakamatta jäänyt kierto), jota ranteen raja mittaa placeArmissa
const _rq1 = new THREE.Quaternion(), _rq2 = new THREE.Quaternion(), _rq3 = new THREE.Quaternion(), _rax = new THREE.Vector3();
function residualAng(lo, hand, Rw, rest) {
  lo.getWorldQuaternion(_rq1);
  const L = _rq2.copy(_rq1).invert().multiply(Rw);                      // paikallinen ilman kyynärvarren kiertoa
  const D = _rq1.copy(L).multiply(_rq3.copy(rest).invert());
  _rax.copy(hand.position).normalize();
  if (D.w < 0) { D.x = -D.x; D.y = -D.y; D.z = -D.z; D.w = -D.w; }
  const th = 2 * Math.atan2(D.x * _rax.x + D.y * _rax.y + D.z * _rax.z, D.w);
  const Ln = _rq1.setFromAxisAngle(_rax, -LO_TW * th).multiply(L);
  return Ln.angleTo(_rq3.setFromAxisAngle(_rax, (1 - LO_TW) * th).multiply(rest));
}
const residualCost = (a) => Math.max(0, a - 0.6) ** 2 * 12 + a * 0.15;
const _sq0 = new THREE.Quaternion(), _sq1 = new THREE.Quaternion(), _tq1 = new THREE.Quaternion(), _tq2 = new THREE.Quaternion(), _tax = new THREE.Vector3();
// Käden kierto kyynärvarren akselin ympäri lepoasentoon nähden (rad), kun käden maailma-asento on Rw
function twistOf(lo, hand, Rw, rest) {
  lo.getWorldQuaternion(_tq1);
  const D = _tq2.copy(_tq1).invert().multiply(Rw).multiply(_tq1.copy(rest).invert());
  _tax.copy(hand.position).normalize();
  if (D.w < 0) { D.x = -D.x; D.y = -D.y; D.z = -D.z; D.w = -D.w; }
  return 2 * Math.atan2(D.x * _tax.x + D.y * _tax.y + D.z * _tax.z, D.w);
}
// Ranteen anatomiset rajat suunnittain: kyynärpoikkeama 30°, värttinäpoikkeama 15°, ojennus 45°, koukistus 57°.
// Jos käden asento ylittää rajan, kättä käännetään niin, että kyynärvarsi näkyy käden koordinaatistossa rajan kohdalla
// (pienin kierto). Mitattu ennen: ylemmän käden kyynärpoikkeama osumassa 35-41°, mikä näytti taittuneelta ranteelta.
const DEV_MAX = 0.52, RAD_MAX = 0.26, EXT_MAX = 0.79, FLEX_MAX = 1.0;
const _cq = new THREE.Quaternion(), _cq2 = new THREE.Quaternion(), _cv = new THREE.Vector3(), _cv2 = new THREE.Vector3(), _ce = new THREE.Vector3();
function clampWrist(lo, hand, axes) {
  lo.getWorldPosition(_ce); hand.getWorldPosition(_cv); _cv.sub(_ce).normalize();       // kyynärvarsi maailmassa
  hand.getWorldQuaternion(_cq);
  _cv.applyQuaternion(_cq2.copy(_cq).invert());                                        // käden koordinaatistossa
  const x = _cv.dot(axes.f);
  if (x <= 0.05) return;
  const dev = Math.atan2(_cv.dot(axes.k), x), flex = Math.atan2(-_cv.dot(axes.palm), x);
  const d2 = Math.max(-RAD_MAX, Math.min(DEV_MAX, dev)), f2 = Math.max(-EXT_MAX, Math.min(FLEX_MAX, flex));
  if (d2 === dev && f2 === flex) return;
  _cv.normalize();
  _cv2.copy(axes.f).addScaledVector(axes.k, Math.tan(d2)).addScaledVector(axes.palm, -Math.tan(f2)).normalize();
  _cq2.setFromUnitVectors(_cv, _cv2).invert();
  _cq.multiply(_cq2);                                                                  // uusi käden maailma-asento
  lo.getWorldQuaternion(_cq2);
  hand.quaternion.copy(_cq2.invert().multiply(_cq));
  hand.updateMatrixWorld(true);
}
function placeArm(up, lo, hand, tw, wrist, Rw, axes, rest, F, sd, dev, low, H, G, elbow = null, rata = false) {   // elbow = toivottu kyynärpään suunta maailmassa
  const fingers = axes.f;
  lo.getWorldPosition(_pa); hand.getWorldPosition(_pb);
  const lb = _pa.distanceTo(_pb);
  up.getWorldPosition(_pc);
  // kyynärvarren suunta: rystysten suunta käännettynä varren suuntaan ranteen kyynärpoikkeaman verran (dev, rad):
  // iskussa ranne kääntyy pikkusormen puolelle, jolloin varsi jatkaa käsien linjaa
  _hv2.copy(fingers).applyQuaternion(Rw).normalize().addScaledVector(_H, Math.tan(dev)).normalize();
  // luonteva kyynärpään suunta: alas ja vähän ulos; iskussa ja osumassa alas, taakse ja ulos (kohti lantiota)
  const pole = _pa.copy(F.U).multiplyScalar(-1).addScaledVector(F.side, 0.45 * sd).addScaledVector(F.FB, -0.1).normalize();
  if (low > 0) pole.multiplyScalar(1 - low).addScaledVector(_pb.copy(F.U).multiplyScalar(-0.85).addScaledVector(F.FB, -0.3).addScaledVector(F.side, 0.35 * sd).normalize(), low);
  if (elbow) pole.copy(elbow);
  pole.normalize();
  // kyynärpää valitaan: ei vartalon tai pään läpi, ranne korkeintaan vähän taittunut, muuten luontevin suunta
  // Lisäksi kyynärvarren kierto mitataan oikeasti ratkaisemalla käsivarsi jokaiselle ehdokkaalle: kun kyynärpää kääntyy,
  // koko käsivarsi kiertyy olkapäästä, jolloin kyynärvarren ei tarvitse kiertyä (mitattu ennen: 115-155° osumassa,
  // ihmisellä ääriraja noin 80° kumpaankin suuntaan).
  if (H && !rata) {
    const C0 = swivel(H, _pc, wrist, _pc.distanceTo(lo.getWorldPosition(_pb)), lb, pole, _hv2, low);
    let mn = Infinity; for (let k = 0; k < 36; k++) mn = Math.min(mn, C0[k]);
    _sq0.copy(up.quaternion); _sq1.copy(lo.quaternion);
    // edellisen kuvan kyynärpään suunta: pieni kustannus muutokselle, ettei valinta hypi ehdokkaiden välillä
    const sp0 = up.userData.swPole, prevOk = sp0 && _swT - sp0.t > 0 && _swT - sp0.t < 0.16;
    const total = (ph) => {
      _pa.copy(_du).multiplyScalar(Math.cos(ph)).addScaledVector(_dv, Math.sin(ph));
      up.quaternion.copy(_sq0); lo.quaternion.copy(_sq1); up.updateMatrixWorld(true);
      armIK(up, lo, hand, wrist, _pa);
      const th = Math.abs(twistOf(lo, hand, Rw, rest));
      const k = ((Math.round(ph * 18 / Math.PI) % 36) + 36) % 36;
      return C0[k] + Math.max(0, th - 1.0) ** 2 * 3 + th * 0.12 + (prevOk ? (1 - _pa.dot(sp0.p)) * 0.8 : 0) + wristBend(lo, wrist, Rw, axes) + residualCost(residualAng(lo, hand, Rw, rest));
    };
    const TT = SW_T; let best = Infinity, bk = 0;
    for (let k = 0; k < 36; k++) {
      TT[k] = C0[k] > mn + 1.2 ? Infinity : total(k * Math.PI / 18);
      if (TT[k] < best) { best = TT[k]; bk = k; }
    }
    // hienosäätö paraabelilla naapureiden kautta (10° askel ilman tätä näkyy nykäyksinä)
    const km = (bk + 35) % 36, kp = (bk + 1) % 36;
    const cm = Number.isFinite(TT[km]) ? TT[km] : total(km * Math.PI / 18), cp = Number.isFinite(TT[kp]) ? TT[kp] : total(kp * Math.PI / 18);
    const den = cm - 2 * best + cp;
    const off = den > 1e-6 ? Math.max(-0.5, Math.min(0.5, 0.5 * (cm - cp) / den)) : 0;
    up.quaternion.copy(_sq0); lo.quaternion.copy(_sq1); up.updateMatrixWorld(true);
    const ph = (bk + off) * Math.PI / 18;
    pole.copy(_du).multiplyScalar(Math.cos(ph)).addScaledVector(_dv, Math.sin(ph)).normalize();
  }
  // kyynärpään suunnan kääntymisnopeus rajataan: kun käsi lähes suoristuu alaslyönnissä, suunta voi muuten kääntyä
  // yhdessä kuvassa ja koko olkavarsi pyörähtää (mitattu 154°/kuva)
  const st = up.userData.swPole, dt = _swT - (st ? st.t : -1);
  if (!rata && st && dt > 0 && dt < 0.16) {
    const ang = st.p.angleTo(pole), mx = POLE_RATE * dt;
    if (ang > mx) {
      _ha.crossVectors(st.p, pole); if (_ha.lengthSq() < 1e-8) _ha.copy(F.U);
      pole.copy(st.p).applyAxisAngle(_ha.normalize(), mx);
    }
  }
  if (st) { st.p.copy(pole); st.t = _swT; } else up.userData.swPole = { p: pole.clone(), t: _swT };
  const q0 = up.quaternion.clone(), q1 = lo.quaternion.clone(), q2 = tw ? tw.quaternion.clone() : null;
  const solve = (target) => {
    armIK(up, lo, hand, target, pole);
    // käden haluttu paikallinen asento ja sen kierto kyynärvarren akselin ympäri lepoasentoon nähden
    lo.getWorldQuaternion(_hq);
    const L = _hq2.copy(_hq).invert().multiply(Rw);
    const D = _hq.copy(L).multiply(_hq2.copy(rest).invert());
    _ha.copy(hand.position).normalize();
    if (D.w < 0) { D.x = -D.x; D.y = -D.y; D.z = -D.z; D.w = -D.w; }
    const th = 2 * Math.atan2(D.x * _ha.x + D.y * _ha.y + D.z * _ha.z, D.w);
    lo.quaternion.multiply(_hq.setFromAxisAngle(_ha, LO_TW * th));
    lo.updateMatrixWorld(true);
    if (tw) { tw.quaternion.premultiply(_hq.setFromAxisAngle(_ha, MID_TW * th)); tw.updateMatrixWorld(true); }
    lo.getWorldQuaternion(_hq);
    hand.quaternion.copy(_hq.invert().multiply(Rw));
    // ranteen raja: taivutus (ja jäljelle jäänyt kierto) lepoasentoon nähden enintään WRIST_MAX; yli menevä osa jää
    // kirveen asennosta pois (kirves kääntyy kädessä luonnollisemmaksi, ranne ei väänny mahdottomaksi)
    const R0 = _hq2.setFromAxisAngle(_ha, (1 - LO_TW) * th).multiply(rest);
    const ang = hand.quaternion.angleTo(R0);
    if (ang > WRIST_MAX) hand.quaternion.copy(R0.clone().slerp(hand.quaternion, WRIST_MAX / ang));
    hand.updateMatrixWorld(true);
    clampWrist(lo, hand, axes);
    return ang;
  };
  solve(wrist);
  // Kun ranteen raja kääntää kättä, nyrkki kiertyy ranteen ympäri pois otteen kohdalta (mitattu: alempi käsi irtosi
  // varresta). Ranteen paikkaa siirretään virheen verran ja ratkaistaan uudelleen, jotta nyrkki pysyy varressa.
  if (G) {
    for (let it = 0; it < 2; it++) {
      _we.copy(axes.grip); hand.localToWorld(_we);
      _wf.subVectors(G, _we);
      if (_wf.lengthSq() < 1.6e-5) break;
      up.quaternion.copy(q0); lo.quaternion.copy(q1); if (tw) { tw.quaternion.copy(q2); tw.updateMatrixWorld(true); }
      up.updateMatrixWorld(true);
      wrist = wrist.clone().add(_wf);
      solve(wrist);
    }
  }
}

// Käden asento, kun sormet osoittavat suuntaan fW ja rystyslinja (pikkusormesta etusormeen) varren suuntaan H
const _hm1 = new THREE.Matrix4(), _hm2 = new THREE.Matrix4(), _hv3 = new THREE.Vector3();
function handQ(out, axes, fW, H) {
  _hm1.makeBasis(fW, H, _hv3.crossVectors(fW, H).normalize());
  _hm2.makeBasis(axes.tf, axes.tk, new THREE.Vector3().crossVectors(axes.tf, axes.tk).normalize());
  return out.setFromRotationMatrix(_hm1.multiply(_hm2.transpose()));
}

// Kirves on aina oikean käden lapsi. Peilatussa iskussa sitä kantaa vasen käsi: silloin sen paikallinen asento lasketaan
// vasemman käden otteesta (u = 0) ja sekoitetaan oikean käden otteeseen (u = 1), jolloin kädenvaihto on pehmeä eikä
// kirves nytkähdä (ennen mitattu 20° hyppy). Oikean käden ote voi olla myös alempana: off = siirtymä varren suuntaan (m),
// eli ote liukuu varressa.
const _tm1 = new THREE.Matrix4(), _tm2 = new THREE.Matrix4(), _tp = new THREE.Vector3(), _tqa = new THREE.Quaternion(), _tsc = new THREE.Vector3();
function placeTools(rp, hand, handL, u, off, roll = 0, corr = null) {
  if (!rp.tools) return;
  for (const k in rp.tools) {
    const m = rp.tools[k];
    if (m.parent !== hand) hand.add(m);
    m.position.copy(GRIP).addScaledVector(corr ? _tp.copy(RT.tk).applyQuaternion(corr) : RT.tk, off * m.scale.x);
    m.quaternion.setFromRotationMatrix(AXE_BASIS);
    // käsi kiertynyt varren ympäri roll verran: kirves kierretään takaisin, jotta terä pysyy iskun suunnassa
    if (Math.abs(roll) > 1e-4) m.quaternion.premultiply(_tqa.setFromAxisAngle(RT.tk, -roll));
    // corr = käden todellisesta asennosta haluttuun: kirves pysyy iskun asennossa, vaikka ranteen raja kääntää kättä
    if (corr) m.quaternion.premultiply(corr);
    if (u < 0.999 && handL) {
      const ax = leftAxes(rp, handL);
      _hm1.makeBasis(ax.tf, ax.tk, _hv3.crossVectors(ax.tf, ax.tk).normalize()).setPosition(ax.grip);
      _tm1.multiplyMatrices(handL.matrixWorld, _hm1);                   // kirves vasemmassa kädessä (maailma, mittakaava käden)
      _tm2.copy(hand.matrixWorld).invert().multiply(_tm1);              // oikean käden paikallisena
      _tm2.decompose(_tp, _tqa, _tsc);
      m.position.lerp(_tp, 1 - u);
      m.quaternion.slerp(_tqa, 1 - u);
    }
  }
  rp.toolsMoved = u < 0.999 || off > 1e-4 || Math.abs(roll) > 1e-4 || !!corr;
}
// Heilautuksen keskeytyessä kirves palautetaan oikeaan käteen tavalliseen otteeseen
export function restoreTools(rp) {
  if (!rp.toolsMoved || !rp.tools) return;
  let h = null; rp.model.traverse((o) => { if (!h && o.isBone && o.name.endsWith('_hand_r')) h = o; });
  if (h) placeTools(rp, h, null, 1, 0);
}

// Käden kierto varren ympäri (nyrkki puristaa pyöreää vartta missä kulmassa tahansa): haetaan kierto, jolla ranne taipuu ja kyynärvarsi
// kiertyy mahdollisimman vähän. Ea = terän suunta, Ha = varren suunta, G = otteen kohta, max = suurin kierto (rad).
const _vh = new THREE.Vector3();
function rollSearch(A, Ea, Ha, G, key, F, max = 3, hinta = 0.03, vino = 0) {   // vino = rystyset kallellaan varren kärkeä kohti (rad)
    const st = A.up.userData[key], prevOk = st && _swT - st.t > 0 && _swT - st.t < 0.16;
    const ero = (a, b) => max >= 3 ? Math.atan2(Math.sin(a - b), Math.cos(a - b)) : a - b;   // täysi kierros on ympyrä: käsi kiertyy lyhyempää reittiä
    const sp0 = A.up.userData.swPole;
    const nat = _pa.copy(F.U).multiplyScalar(-0.85).addScaledVector(F.FB, -0.3).addScaledVector(F.side, 0.35 * A.sd).normalize();
    const poleG = A.napa || (sp0 ? sp0.p : nat.copy(F.U).negate().addScaledVector(F.side, 0.45 * A.sd).normalize());
    _sq0.copy(A.up.quaternion); _sq1.copy(A.lo.quaternion);
    const tryPsi = (ps) => {
      _v.copy(Ea).applyAxisAngle(Ha, ps);
      if (vino) { _vh.copy(Ha).multiplyScalar(Math.cos(vino)).addScaledVector(_v, -Math.sin(vino)); _v.multiplyScalar(Math.cos(vino)).addScaledVector(Ha, Math.sin(vino)); }
      handQ(_ql, A.axes, _v, vino ? _vh : Ha);
      _v2.copy(G).sub(_v.copy(A.axes.grip).multiplyScalar(A.sc).applyQuaternion(_ql));
      A.up.quaternion.copy(_sq0); A.lo.quaternion.copy(_sq1); A.up.updateMatrixWorld(true);
      armIK(A.up, A.lo, A.hand, _v2, poleG);
      A.lo.getWorldPosition(_pb); _pc.subVectors(_v2, _pb).normalize();
      const [d, f] = bendOf(_pc, _ql, A.axes);
      const th = Math.abs(twistOf(A.lo, A.hand, _ql, A.rest));
      return bendCost(d, f) + residualCost(residualAng(A.lo, A.hand, _ql, A.rest)) + Math.max(0, th - 1.0) ** 2 * 3 + th * 0.12 + (prevOk ? ero(ps, st.p) ** 2 * 0.6 : 0) + ero(ps, 0) ** 2 * hinta;
    };
    let best = Infinity, bp = 0;
    for (let k = -15; k <= 15; k++) { if (Math.abs(k * 0.2) > max + 1e-6) continue; const c = tryPsi(k * 0.2); if (c < best) { best = c; bp = k * 0.2; } }
    for (const d of [-0.1, -0.05, 0.05, 0.1]) { const c = tryPsi(bp + d); if (c < best) { best = c; bp += d; } }
    if (prevOk) bp = ero(st.p + Math.max(-9 * (_swT - st.t), Math.min(9 * (_swT - st.t), ero(bp, st.p))), 0);   // enintään 6 rad/s
    A.up.quaternion.copy(_sq0); A.lo.quaternion.copy(_sq1); A.up.updateMatrixWorld(true);
    A.up.userData[key] = { p: bp, t: _swT };
    return bp;
  }

// Kyynärpään suunta [eteen, ylös, sivulle] ja nyrkin kierto varren ympäri (rad) iskun aikana: [oikean olan yli, vasemman olan yli],
// kummassakin oikea ja vasen käsi, avaimessa [aika, eteen, ylös, sivulle, kierto]. Haettu laskemalla niin, että ranteet, kyynärvarren kierto
// ja nivelten nopeus ovat mahdollisimman pienet eikä käsi mene vartalon läpi. Kuvittain haettuna kyynärpää hyppäsi 34°. Alku ja loppu ovat samat, joten jatkuva hakkaaminen ei nykäise.
const RADAT = [
  [
    [[0, -0.49, -0.66, 0.57, 0.46], [0.35, -0.65, -0.73, 0.22, 0.13], [0.65, -0.49, -0.86, 0.14, 0.12], [0.8, 0.3, -0.95, -0, -0.01], [0.92, 0.24, -0.95, 0.19, 0.23], [1.17, -0.01, -0.95, 0.3, 0.27], [1.5, -0.49, -0.66, 0.57, 0.46]],
    [[0, -0.21, -0.78, -0.59, -1.17], [0.35, 0.2, -0.45, -0.87, -1.17], [0.65, 0.19, -0.53, -0.83, -0.84], [0.8, -0.36, -0.14, -0.92, -1.53], [0.92, 0.51, -0.82, 0.26, -0.92], [1.17, -0.88, 0.03, -0.47, -0.92], [1.5, -0.21, -0.78, -0.59, -1.17]],
  ],
  [
    [[0, -0.49, -0.66, 0.57, 0.46], [0.35, 0.57, -0.58, 0.58, 1.05], [0.65, 0.82, -0.55, 0.14, 0.71], [0.8, 0.7, -0.7, -0.14, 1.5], [0.92, 0.22, -0.92, -0.31, 1.21], [1.17, 0.1, -0.91, -0.41, 1.13], [1.5, -0.49, -0.66, 0.57, 0.46]],
    [[0, -0.21, -0.78, -0.59, -1.17], [0.35, -0.73, -0.6, -0.33, -0.21], [0.65, -0.98, -0.06, -0.2, -0.1], [0.8, -0.42, -0.88, -0.21, -0.24], [0.92, -0.18, -0.8, -0.57, -0.75], [1.17, -0.64, -0.06, -0.77, -0.67], [1.5, -0.21, -0.78, -0.59, -1.17]],
  ],
];
// clock = juokseva aika; c, w0 ks. swingPhase; W = koko asennon paino (hakkaamisen jälkeen kädet laskeutuvat valmiudesta)
export function swingArms(rp, facing, t, hand, handL, mir = false, clock = t, c = 0, w0 = 0, W = 1) {
  const P = swingPhase(t, c, w0); P.w *= W; P.wR *= W; P.wL *= W;
  if (Math.max(P.wR, P.wL) < 0.005) { if (rp.toolsMoved) placeTools(rp, hand, handL, 1, 0); return; }
  _swT = 1000 + clock;
  const ms = mir ? -1 : 1;
  const B = rp.runBones, up = B[8], lo = B[9], upL = B[6], loL = B[7];
  if (!up || !lo || !hand || !upL || !loL || !handL) return;
  const axL = leftAxes(rp, handL);
  if (!axL) return;
  const tws = rp.laTw || [];
  const save = [up, lo, hand, upL, loL, handL, tws[0], tws[1]].map((b) => b && b.quaternion.clone());
  for (const i of [6, 7, 8, 9]) if (B[i]) B[i].quaternion.copy(rp.runBase[i]);
  B[8].parent.updateMatrixWorld(true); B[6].parent.updateMatrixWorld(true);
  const kt = t < BITE ? ss(P.p / 0.9) : 1 - P.x;
  let F = bodyFrame(rp, facing);
  pose(P.p, F, ms, c, kt);
  // olkapäät seuraavat käsiä: kohoavat kun kädet ovat pään korkeudella, työntyvät eteen kun kädet ovat edessä
  const hu = _v.subVectors(_C, F.M).dot(F.U), hf = _v.dot(F.FB);
  const lift = P.w * Math.min(1, Math.max(0, (hu + 0.1) / 0.45)), fwd = P.w * Math.min(1, Math.max(0, hf / 0.4));
  clavicle(rp, 1, F, lift * (mir ? 0.5 : 0.6), fwd * 0.45); clavicle(rp, 0, F, lift * (mir ? 0.6 : 0.5), fwd * 0.45);   // maltillisesti: iso nosto venytti hartian ihoa
  B[8].parent.updateMatrixWorld(true); B[6].parent.updateMatrixWorld(true);
  F = bodyFrame(rp, facing);
  pose(P.p, F, ms, c, kt);
  // kädet vartalon ulkopuolelle: jos ote osuisi vartaloon tai päähän, kahvan keskikohtaa työnnetään ulos
  const Hl = makeHull(rp, F, facing);
  if (Hl) for (let it = 0; it < 4; it++) {
    let moved = false;
    for (const o of [0.06, -0.06]) {
      const d = hullPen(Hl, _v.copy(_C).addScaledVector(_H, o), 0.055, _v2);
      if (d > 0) { _C.addScaledVector(_v2, d + 0.005); moved = true; }
    }
    if (!moved) break;
  }
  if (!rp.laTw) { const f = (n) => { let r = null; rp.model.traverse((o) => { if (!r && o.isBone && o.name.endsWith(n)) r = o; }); return r; }; rp.laTw = [f('_lowerarm_twist_l'), f('_lowerarm_twist_r')]; }
  const sr = new THREE.Vector3(); hand.getWorldScale(sr);
  const sl = new THREE.Vector3(); handL.getWorldScale(sl);
  const R = { up, lo, hand, tw: rp.laTw[1], axes: RAX, rest: save[2], sd: 1, sc: sr.x };
  const L = { up: upL, lo: loL, hand: handL, tw: rp.laTw[0], axes: axL, rest: save[5], sd: -1, sc: sl.x };
  // Ote on kummassakin iskussa sama: oikea käsi ylempänä, vasen alempana. Ennen kädet vaihtoivat vasemman olan yli lyötäessä
  // paikkaa varressa toistensa läpi. Kyynärpäiden suunta ja nyrkkien kierto varren ympäri tulevat valmiista radoista (RADAT).
  const recov = t >= BITE;
  // Kätten väli varressa: 12 cm nostossa, iskussa ylempi käsi liukuu alemman viereen (8,5 cm) kuten oikeassa hakkuussa.
  const gap = recov ? 0.085 + 0.035 * c * ss(P.x) : 0.12 - 0.035 * ss((P.p - 1.5) / 0.45);
  const ra = RADAT[mir ? 1 : 0], k = W * (recov ? 1 - ss(P.x) * (1 - c) : Math.max(w0, ss(t / 0.35)));
  const suunta = (q) => new THREE.Vector3().copy(F.FB).multiplyScalar(q[0]).addScaledVector(F.U, q[1]).addScaledVector(F.side, q[2]).normalize();
  // oikea käsi: ote 6 cm keskikohdan yläpuolella
  _G.copy(_C).addScaledVector(_H, 0.06);
  const qR = curve(ra[0], t), psiR = qR[3] * k;
  _Eg.applyAxisAngle(_H, psiR);
  handQ(_q, R.axes, _Eg, _H);
  const qWant = _q.clone();
  const wp = _G.clone().sub(_v.copy(R.axes.grip).multiplyScalar(R.sc).applyQuaternion(_q));
  placeArm(R.up, R.lo, R.hand, R.tw, wp, _q, R.axes, R.rest, F, R.sd, 0, 0, null, _G.clone(), suunta(qR), true);
  // ranteen raja kääntää nyrkkiä: tavallisessa iskussa kirves seuraa osan matkasta, peilatussa se pysyy iskun asennossa (corr)
  const qh = R.hand.getWorldQuaternion(new THREE.Quaternion());
  const corr = new THREE.Quaternion().slerp(qh.clone().invert().multiply(qWant), k * kt * (mir ? 1 : 0.55));
  qh.multiply(corr);
  const Ha = R.axes.tk.clone().applyQuaternion(qh).normalize(), Ea = R.axes.tf.clone().applyQuaternion(qh).normalize();
  Ea.applyAxisAngle(Ha, -psiR);
  // vasen käsi tarttuu varteen siinä asennossa, jossa kirves todella on
  _G.copy(R.hand.localToWorld(R.axes.grip.clone())).addScaledVector(Ha, -gap);
  const qL = curve(ra[1], t);
  _v.copy(Ea).applyAxisAngle(Ha, qL[3]);
  handQ(_ql, L.axes, _v.clone(), Ha);
  const ws = _G.clone().sub(_v.copy(L.axes.grip).multiplyScalar(L.sc).applyQuaternion(_ql));
  placeArm(L.up, L.lo, L.hand, L.tw, ws, _ql, L.axes, L.rest, F, L.sd, 0, 0, null, _G.clone(), suunta(qL), true);
  // sekoitus animaatioon: oikea ja vasen käsivarsi omilla painoillaan
  const WB = [P.wR, P.wR, P.wR, P.wL, P.wL, P.wL, P.wL, P.wR];
  [up, lo, hand, upL, loL, handL, tws[0], tws[1]].forEach((b, i) => { if (!b) return; const r = b.quaternion.clone(); b.quaternion.copy(save[i]).slerp(r, WB[i]); b.updateMatrixWorld(true); });
  placeTools(rp, hand, handL, 1, 0, psiR, corr);
}

// ---------- Torjunta esineellä ----------
// Jokaisella esineellä on oma torjunta-asentonsa (ohje 303). Vartalon suunnissa [eteen, oikealle, ylös], hartioiden keskeltä mitattuna:
// c = otteiden keskikohta (m), dir = varren suunta oikeasta kädestä vasempaan, gripL = vasemman käden kohta varressa (mallin y, m),
// e = sormien suunta otteessa (terä osoittaa samaan suuntaan). Oikea käsi pitää omasta otteestaan (userData.grip) tai liukuu
// torjunnan ajaksi kohtaan gripR. sway = varren hidas keinunta.
const AXE_GUARD = { c: [0.44, 0, -0.12], dir: [0.12, -0.65, 0.66], gripL: 0.22, gripR: -0.1, e: [1, 0.2, 0], eL: [0.55, 0.3, 0.65], sway: 0.05 };   // varsi vinossa rinnan edessä, terä vihollista kohti
export const GUARDS = {
  kivikirves: AXE_GUARD,
  hiottukirves: { c: [0.44, -0.02, -0.1], dir: [0.1, 0.62, 0.72], gripR: 0.2, gripL: -0.16, thumb: 1, e: [0.8, 0.45, 0.1], eL: [0.9, 0.4, 0.1], sway: 0.04 },   // toisin päin kuin kivikirves: oikea käsi terän alla, tyvi vasemmalla alhaalla
  sarvikuokka: { c: [0.46, 0.02, -0.06], dir: [0.12, -0.2, 0.97], gripR: -0.1, gripL: 0.24, thumb: 1, e: [0.95, 0.3, 0], eL: [0.8, 0.6, 0], sway: 0.05 },   // varsi pystyssä edessä, sarvi kasvojen korkeudella
  keihas: { c: [0.33, 0.04, -0.2], dir: [0.6, -0.42, 0.5], gripR: -0.3, gripL: 0.06, thumb: 1, facing: true, e: [0.4, -0.2, -0.9], eL: [0.4, 0.9, 0.2], sway: 0.05 },   // kärki viholliseen, varsi viistosti rinnan edessä
  nuija: { c: [0.5, 0.04, 0.0], dir: [0.02, -0.96, 0.24], gripL: 0.31, e: [0.78, 0, 0.62] },
  puumiekka: { c: [0.38, 0, 0.13], dir: [0.14, -0.95, 0.24], gripL: 0.5, e: [0.35, 0, 0.94], sway: 0.03 },            // miekka kattona otsan edessä, vasen kämmen lappeella
  kivilapio: {},   // lapio: asento kaivu.js:ssä (TORJU), koska kädet ovat varressa koko ajan
  kivikuokka: { c: [0.44, 0, -0.2], dir: [0.2, -0.88, -0.36], gripR: -0.3, gripL: 0.22, e: [1, 0.2, 0], sway: 0.05 },   // varsi poikittain vatsan edessä, terä vasemmalla ulospäin
};
// Suunnat hahmon katseen mukaan (ei hartioiden): keihäs ja jousi osoittavat eteen, vaikka vartalo kiertyy. pitch = kallistus ylös (rad)
export function faceFrame(facing, pitch) {
  const f = new THREE.Vector3(Math.sin(facing), 0, Math.cos(facing)), side = new THREE.Vector3(-f.z, 0, f.x), c = Math.cos(pitch), s = Math.sin(pitch);
  return { FB: f.clone().multiplyScalar(c).setY(s), side, U: f.clone().multiplyScalar(-s).setY(c) };
}
// w = paino, hit = osuman painallus 0-1 (varsi antaa periksi kohti rintaa), clock = juokseva aika
export function guardArms(rp, facing, w, tool, G, hit, clock) {
  const B = rp.runBones, up = B[8], lo = B[9], upL = B[6], loL = B[7], hand = rp.fHand?.[1], handL = rp.fHand?.[0];
  if (w < 0.005 || !tool || !up || !lo || !upL || !loL || !hand || !handL) return;
  const axL = leftAxes(rp, handL);
  if (!axL) return;
  _swT = 1000 + clock;
  if (!rp.laTw) { const f = (n) => { let r = null; rp.model.traverse((o) => { if (!r && o.isBone && o.name.endsWith(n)) r = o; }); return r; }; rp.laTw = [f('_lowerarm_twist_l'), f('_lowerarm_twist_r')]; }
  const list = [up, lo, hand, upL, loL, handL, rp.laTw[0], rp.laTw[1]], save = list.map((b) => b && b.quaternion.clone());
  for (const i of [6, 7, 8, 9]) B[i].quaternion.copy(rp.runBase[i]);
  B[8].parent.updateMatrixWorld(true); B[6].parent.updateMatrixWorld(true);
  const F = bodyFrame(rp, facing), Hl = makeHull(rp, F, facing), D = G.facing ? faceFrame(facing, 0) : F;
  const dir = (a) => new THREE.Vector3().addScaledVector(D.FB, a[0]).addScaledVector(D.side, a[1]).addScaledVector(D.U, a[2]);
  if (G.gripR != null) { const g0 = G.g0 ?? (tool.userData.grip || 0); tool.position.copy(GRIP).addScaledVector(RT.tk, -(g0 + (G.gripR - g0) * w) * tool.scale.x); }   // oikea käsi liukuu varren tyveen
  const br = Math.sin(clock * 2.1) * 0.006, sw = (G.sway || 0) * Math.sin(clock * 1.3);                               // varsi elää hengityksen mukana
  const C = G.maailma ? G.maailma[0].clone() : F.M.clone().add(dir([G.c[0] - 0.09 * hit, G.c[1], G.c[2] + br - 0.05 * hit]));   // maailma: paikka ja suunnat valmiina (kaivu.js)
  const H = G.maailma ? G.maailma[1].clone() : dir([G.dir[0] + sw * 0.6, G.dir[1], G.dir[2] + sw - 0.16 * hit]).normalize(), E = G.maailma ? G.maailma[2].clone() : dir(G.e); E.addScaledVector(H, -E.dot(H)).normalize();
  const gap = G.gripL - (G.gripR ?? (tool.userData.grip || 0));
  const sr = hand.getWorldScale(new THREE.Vector3()).x, sl = handL.getWorldScale(new THREE.Vector3()).x, q = new THREE.Quaternion();
  const place = (A, g, h, ti = 0) => {   // ti = käsi vinommin varressa: rystyset kallistuvat kärkeä kohti (rad)
    if (ti) { const c = Math.cos(ti), s = Math.sin(ti), h0 = h.clone(); h = h0.clone().multiplyScalar(c).addScaledVector(E, -s); E.multiplyScalar(c).addScaledVector(h0, s); }
    handQ(q, A.axes, E, h);
    placeArm(A.up, A.lo, A.hand, A.tw, g.clone().sub(_v.copy(A.axes.grip).multiplyScalar(A.sc).applyQuaternion(q)), q.clone(), A.axes, A.rest, F, A.sd, 0, 0, A.napa ? null : Hl, g.clone(), A.napa, !!G.rata);
  };
  // rata = [vasen, oikea], kummassakin kyynärpään suunta ja nyrkin kierto varren ympäri valmiina: liikkeen osana ne eivät hyppää kuvien välillä
  const napa = (i) => G.rata ? dir(G.rata[i]).normalize() : G.napa ? dir(G.napa[i]).normalize() : null;   // kyynärpään suunta annettuna: hakua ei tarvita, eikä asento voi hypätä
  tool.quaternion.setFromRotationMatrix(AXE_BASIS);
  const AR = { up, lo, hand, tw: rp.laTw[1], axes: RAX, rest: save[2], sd: 1, sc: sr, napa: napa(1) }, gR = C.clone().addScaledVector(H, -gap / 2);
  if (G.kahva) {   // poikkikapula varren päässä (lapio): nyrkki sen päällä, varsi lähtee sormien välistä eteen (ohje 349)
    const Z = new THREE.Vector3().crossVectors(E, H).normalize(), qt = new THREE.Quaternion().setFromRotationMatrix(_tm1.makeBasis(E, H, Z)), h = Z.clone();
    // kapulasta voi tarttua kummin päin vain: ote valitaan luontevasti ja pysyy samana koko liikkeen
    const kp = up.userData.kapula; if (kp && _swT - kp.t < 0.16 ? h.dot(kp.h) < 0 : h.dot(F.FB) * 0.8 + h.dot(F.side) * 0.5 > 0) h.negate(); up.userData.kapula = { h: h.clone(), t: _swT };
    E.copy(H).applyAxisAngle(h, rollSearch(AR, H.clone(), h.clone(), gR.clone(), 'gPsiR', F, Math.min(2.6, G.roll)));   // alle kierroksen: nyrkki ei pyöri kapulan ympäri
    place(AR, gR, h);
    hand.updateWorldMatrix(true, false);
    tool.quaternion.slerp(hand.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qt), w);
    const g0 = G.g0 ?? (tool.userData.grip || 0); tool.position.copy(GRIP).sub(_v.set(0, (g0 + (G.gripR - g0) * w) * tool.scale.x, 0).applyQuaternion(tool.quaternion));
    E.copy(G.maailma ? G.maailma[2] : dir(G.e));
  } else if (G.roll) {   // nyrkki kiertyy varren ympäri luontevaan asentoon ja esine pysyy suunnassaan (ohje 349)
    const ps = G.rata ? G.rata[1][3] : rollSearch(AR, E.clone(), H.clone(), gR.clone(), 'gPsiR', F, G.roll, 0.03, G.vino?.[1] || 0); E.applyAxisAngle(H, ps);
    tool.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(RT.tk, -ps * w));
  }
  if (!G.kahva) place(AR, gR, H.clone(), G.vino?.[1] || 0);
  if (G.maailma && !G.kahva) {   // esine täsmälleen annettuun suuntaan, vaikka ranne antaisi hieman periksi: terä osuu maahan
    hand.updateWorldMatrix(true, false);
    const qt = new THREE.Quaternion().setFromRotationMatrix(_tm1.makeBasis(G.maailma[2], H, new THREE.Vector3().crossVectors(G.maailma[2], H).normalize()));
    tool.quaternion.slerp(hand.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qt), w);
    const g0 = G.g0 ?? (tool.userData.grip || 0); tool.position.copy(GRIP).sub(_v.set(0, (g0 + (G.gripR - g0) * w) * tool.scale.x, 0).applyQuaternion(tool.quaternion));
  }
  // vasen käsi tarttuu varteen siinä, missä varsi oikean käden jälkeen todella on
  tool.updateWorldMatrix(true, false);
  const g = tool.localToWorld(new THREE.Vector3(0, G.gripL, 0)), Ha = new THREE.Vector3(0, 1, 0).transformDirection(tool.matrixWorld);
  if (G.eL) E.copy(dir(G.eL));   // vasemman käden sormien suunta erikseen
  E.addScaledVector(Ha, -E.dot(Ha)).normalize();
  const AL = { up: upL, lo: loL, hand: handL, tw: rp.laTw[0], axes: axL, rest: save[5], sd: -1, sc: sl, napa: napa(0) }; if (!G.thumb) Ha.negate();
  if (G.roll) E.applyAxisAngle(Ha, G.rata ? G.rata[0][3] : rollSearch(AL, E.clone(), Ha.clone(), g.clone(), 'gPsiL', F, 3, 0.03, G.vino?.[0] || 0));
  place(AL, g, Ha, G.tiltL || G.vino?.[0] || 0);   // thumb: peukalo terän puolelle
  list.forEach((b, i) => { if (!b) return; const r = b.quaternion.clone(); b.quaternion.copy(save[i]).slerp(r, w); });
  up.updateMatrixWorld(true); upL.updateMatrixWorld(true);
}

// Vasen käsi mukaan varteen (nuijan murskaava isku): sormet samaan suuntaan kuin oikealla. y = kohta varressa (m), w = paino
export function leftGrip(rp, facing, w, tool, y, clock, irti = false) {
  const B = rp.runBones, up = B[6], lo = B[7], hand = rp.fHand?.[0];
  if (w < 0.005 || !tool || !up || !lo || !hand) return;
  const axes = leftAxes(rp, hand); if (!axes) return;
  _swT = 1000 + clock;
  if (!rp.laTw) { const f = (n) => { let r = null; rp.model.traverse((o) => { if (!r && o.isBone && o.name.endsWith(n)) r = o; }); return r; }; rp.laTw = [f('_lowerarm_twist_l'), f('_lowerarm_twist_r')]; }
  const list = [up, lo, hand, rp.laTw[0]], save = list.map((b) => b && b.quaternion.clone());
  // irrotessa käsi lähtee viimeisestä otteesta: karkaavan varren perässä kyynärpää hyppäsi kuvassa kymmeniä senttejä (ohje 644)
  if (irti && rp.oteL) { list.forEach((b, i) => b && b.quaternion.slerp(rp.oteL[i], w)); up.updateMatrixWorld(true); return; }
  up.quaternion.copy(rp.runBase[6]); lo.quaternion.copy(rp.runBase[7]); up.parent.updateMatrixWorld(true);
  const F = bodyFrame(rp, facing), H = makeHull(rp, F, facing), q = new THREE.Quaternion();
  tool.updateWorldMatrix(true, false);
  const g = tool.localToWorld(new THREE.Vector3(0, y, 0)), h = new THREE.Vector3(0, 1, 0).transformDirection(tool.matrixWorld), e = new THREE.Vector3(1, 0, 0).transformDirection(tool.matrixWorld);
  handQ(q, axes, e, h);
  const wr = g.clone().sub(_v.copy(axes.grip).multiplyScalar(hand.getWorldScale(new THREE.Vector3()).x).applyQuaternion(q));
  placeArm(up, lo, hand, rp.laTw[0], wr, q.clone(), axes, save[2], F, -1, 0, 0, H, g);
  rp.oteL = list.map((b) => b && b.quaternion.clone());
  list.forEach((b, i) => { if (!b) return; const r = b.quaternion.clone(); b.quaternion.copy(save[i]).slerp(r, w); });
  up.updateMatrixWorld(true);
}

// Kilpi vasempaan käteen: etupuoli kämmenselän puolelle, yläreuna peukalon puolelle, hihna kyynärvarren päälle
// sd 1 = oikea käsi: malli peilataan, jolloin hihna on senkin kyynärvarren päällä. auki = levyn kääntö kahvan ympäri irti kyynärvarresta (rad)
export function attachShield(rp, hand, m, back = 0.05, sd = 0, auki = 0) {   // back = kappaleen keskikohta kyynärvarren suuntaan (m)
  const ax = sd ? RAX : leftAxes(rp, hand); if (!ax) return null;
  const n = ax.palm.clone().negate(), x = ax.f.clone().negate(); if (auki) { x.applyAxisAngle(ax.k, sd ? -auki : auki); n.applyAxisAngle(ax.k, sd ? -auki : auki); }
  const s = hand.getWorldScale(new THREE.Vector3()).x;
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(sd ? x.clone().negate() : x, ax.k, n)); m.scale.setScalar(1 / s); if (sd) m.scale.x *= -1;
  m.position.copy(ax.grip).addScaledVector(ax.f, -back / s);
  hand.add(m); return m;
}
// Yksi käsi annettuun asentoon (sd 0 = vasen, 1 = oikea). Kilpikäsi: S.p = nyrkin paikka, S.f = kämmenen suunta, S.h = kilven yläreuna (ks. kilpi.js)
export function shieldArm(rp, facing, w, S, clock, sd = 0, D = null) {   // D = suunnat (faceFrame), muuten hartioiden mukaan
  const B = rp.runBones, up = B[6 + 2 * sd], lo = B[7 + 2 * sd], hand = rp.fHand?.[sd];
  if (w < 0.005 || !up || !lo || !hand) return;
  const axes = sd ? RAX : leftAxes(rp, hand); if (!axes) return;
  _swT = 1000 + clock;
  if (!rp.laTw) { const f = (n) => { let r = null; rp.model.traverse((o) => { if (!r && o.isBone && o.name.endsWith(n)) r = o; }); return r; }; rp.laTw = [f('_lowerarm_twist_l'), f('_lowerarm_twist_r')]; }
  const list = [up, lo, hand, rp.laTw[sd]], save = list.map((b) => b && b.quaternion.clone());
  up.quaternion.copy(rp.runBase[6 + 2 * sd]); lo.quaternion.copy(rp.runBase[7 + 2 * sd]); up.parent.updateMatrixWorld(true);
  const F = bodyFrame(rp, facing), H = makeHull(rp, F, facing); D ||= F;
  const dir = (a) => new THREE.Vector3().addScaledVector(D.FB, a[0]).addScaledVector(D.side, a[1]).addScaledVector(D.U, a[2]);
  const f = dir(S.f).normalize(), h = dir(S.h); h.addScaledVector(f, -h.dot(f)).normalize();
  const loc = new THREE.Matrix4().makeBasis(axes.f, axes.k, new THREE.Vector3().crossVectors(axes.f, axes.k)).transpose(), g = F.M.clone().add(dir(S.p)), hs = hand.getWorldScale(new THREE.Vector3()).x;
  const aseta = () => {
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f, h, new THREE.Vector3().crossVectors(f, h)).multiply(loc));
    placeArm(up, lo, hand, rp.laTw[sd], g.clone().sub(axes.grip.clone().multiplyScalar(hs).applyQuaternion(q)), q, axes, save[2], F, sd ? 1 : -1, 0, 0, H, g, S.k ? dir(S.k) : null);
    return q;
  };
  let q = aseta();
  if (S.taka != null) for (let i = 0; i < 2; i++) {   // kilpi on rystysten puolella: taaksepäin taipunut ranne painaisi kyynärvarren levyn läpi
    lo.updateMatrixWorld(true); const d = hand.getWorldPosition(new THREE.Vector3()).sub(lo.getWorldPosition(new THREE.Vector3())).normalize();
    const pal = axes.palm.clone().applyQuaternion(q), yli = Math.atan2(d.dot(pal), d.dot(f)) - S.taka; if (yli < 0.01) break;
    const c = Math.cos(yli), s = Math.sin(yli); f.multiplyScalar(c).addScaledVector(pal, s).normalize(); h.addScaledVector(f, -h.dot(f)).normalize(); q = aseta();
  }
  list.forEach((b, i) => { if (!b) return; const r = b.quaternion.clone(); b.quaternion.copy(save[i]).slerp(r, w); });
  up.updateMatrixWorld(true);
}
