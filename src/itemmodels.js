// Esineiden laadukkaat 3D-mallit (v0.89): oikeat muodot UV-kartoituksella ja 128 x 128 px pikselitekstuureilla.
// Tekstuurit piirretään koodissa rajatuilla väriportailla (ramp), jolloin pinta näyttää tarkalta pikselitaiteelta
// eikä kohinalta. Mallit ovat metreinä; varrelliset esineet osoittavat +Y-suuntaan ja ote on origossa
// (sama sopimus kuin kirveellä), joten ne käyvät sekä kuvakkeisiin että käteen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash } from './axe.js';
import { makeStone } from './stone.js';

// ---------- Pikselimaalari ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mod = (a, n) => ((a % n) + n) % n;
const lerp = (a, b, t) => a + (b - a) * t;
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const R = (pal, t) => pal[Math.max(0, Math.min(pal.length - 1, Math.floor(t * pal.length)))];   // väriporras
const H = (x, y, s = 0) => hash(x * 7 + s * 1013, y * 13 + s * 577);
// jaksollinen arvokohina (px, py = jakso ruutuina, jotta tekstuuri saumautuu)
function vn(x, y, s = 0, px = 1e9, py = 1e9) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const h = (i, j) => H(mod(i, px), mod(j, py), s);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s = 0, oct = 4, px = 1e9, py = 1e9) {
  let t = 0, amp = 0.5, n = 0;
  for (let o = 0; o < oct; o++) { t += vn(x, y, s + o * 31, px, py) * amp; n += amp; amp *= 0.5; x *= 2; y *= 2; px *= 2; py *= 2; }
  return t / n;
}
// solukohina (F1, F2) jaksollisena: laatat, kaarnalevyt, huokoset
function cells(x, y, s, px, py) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let f1 = 9, f2 = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = xi + i, cy = yi + j, wx = mod(cx, px), wy = mod(cy, py);
    const dx = cx + H(wx, wy, s) - x, dy = cy + H(wx, wy, s + 9) - y, d = Math.hypot(dx, dy);
    if (d < f1) { f2 = f1; f1 = d; id = H(wx, wy, s + 21); } else if (d < f2) f2 = d;
  }
  return { f1, f2, id };
}
const texCache = new Map();
function tex(key, w, h, fn, { alpha = false } = {}) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const col = fn(x, y), i = (y * w + x) * 4;
    img.data[i] = clamp(col[0], 0, 255); img.data[i + 1] = clamp(col[1], 0, 255); img.data[i + 2] = clamp(col[2], 0, 255);
    img.data[i + 3] = alpha ? (col[3] ?? 255) : 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  texCache.set(key, t);
  return t;
}

// ---------- Tekstuurit ----------
const PAL = {
  spruce: [[40, 32, 27], [60, 48, 40], [82, 68, 56], [104, 88, 72], [126, 110, 92], [150, 134, 114]],
  pine: [[58, 26, 16], [96, 44, 24], [138, 70, 38], [170, 98, 56], [196, 128, 76], [218, 158, 104]],
  birch: [[40, 36, 34], [118, 112, 104], [196, 192, 182], [224, 220, 210], [240, 238, 230], [252, 251, 246]],
  wood: [[112, 78, 46], [142, 104, 64], [170, 132, 86], [196, 160, 112], [218, 188, 140], [236, 212, 168]],
  heart: [[110, 44, 24], [146, 64, 34], [178, 88, 48], [202, 116, 66]],
  granite: [[50, 50, 50], [76, 75, 72], [100, 98, 94], [124, 121, 116], [148, 145, 138], [174, 170, 162]],
  quartz: [[150, 156, 168], [184, 190, 200], [210, 214, 222], [228, 231, 236], [242, 243, 246], [253, 253, 254]],
  blue: [[16, 16, 34], [28, 30, 62], [42, 48, 92], [62, 72, 124], [92, 104, 156], [134, 146, 190]],
  red: [[90, 10, 22], [138, 18, 36], [182, 34, 52], [214, 62, 76], [240, 112, 118]],
  amber: [[150, 70, 10], [196, 104, 18], [228, 142, 38], [246, 178, 72], [254, 214, 128]],
  leaf: [[34, 62, 24], [52, 90, 32], [74, 118, 42], [100, 146, 56], [134, 174, 76]],
  crust: [[42, 20, 10], [72, 36, 16], [106, 56, 24], [140, 80, 34], [176, 112, 52], [210, 150, 82]],
  raw: [[96, 14, 22], [134, 24, 34], [168, 38, 46], [196, 60, 66], [220, 92, 96]],
  fat: [[200, 176, 160], [226, 208, 192], [244, 232, 220]],
  fur: [[44, 30, 20], [70, 48, 30], [98, 70, 44], [128, 96, 62], [160, 126, 88], [190, 160, 120]],
  hide: [[120, 84, 50], [150, 110, 70], [176, 136, 92], [200, 162, 116]],
  bone: [[150, 134, 104], [184, 168, 136], [212, 198, 168], [232, 222, 196], [246, 240, 222]],
  cap: [[58, 30, 14], [84, 46, 22], [112, 66, 32], [140, 88, 44], [164, 110, 60]],
  stem: [[150, 132, 100], [184, 168, 134], [210, 196, 164], [230, 220, 192], [244, 238, 216]],
  pore: [[120, 120, 50], [156, 150, 66], [190, 180, 92], [214, 204, 120]],
  inner: [[120, 60, 30], [160, 90, 50], [192, 122, 72], [218, 156, 102]],
  resin: [[110, 40, 4], [160, 70, 8], [206, 108, 18], [238, 152, 40], [254, 198, 90], [255, 236, 170]],
  flint: [[44, 40, 38], [64, 60, 56], [88, 84, 78], [114, 110, 102], [142, 138, 128], [184, 180, 170]],
  cord: [[60, 48, 30], [96, 80, 52], [134, 114, 80], [170, 150, 110], [202, 186, 146]],
  sinew: [[150, 128, 96], [186, 166, 130], [214, 198, 164], [234, 222, 194]],
  leather: [[52, 32, 18], [80, 52, 30], [108, 74, 44], [136, 98, 62]],
  antler: [[96, 74, 50], [134, 108, 78], [170, 146, 112], [202, 182, 148], [228, 214, 186], [246, 238, 218]],
  water: [[34, 74, 104], [48, 98, 134], [66, 126, 164], [96, 158, 192], [156, 204, 226], [222, 242, 250]],
  river: [[58, 56, 52], [82, 80, 74], [106, 102, 94], [130, 126, 116], [156, 150, 138]],
  yew: [[92, 40, 18], [124, 60, 28], [156, 86, 42], [184, 114, 60], [208, 144, 86]],
};

// Kuusen kaarna: harmaanruskeat pienet suomut ja pituussuuntaiset halkeamat (v = rungon suunta)
const spruceBark = () => tex('spruce', 128, 128, (x, y) => {
  const c = cells(x / 5, y / 16, 3, 25.6, 8);
  let t = 0.42 + 0.35 * fbm(x / 10, y / 24, 2, 3, 12.8, 5.33) + (c.id - 0.5) * 0.22;
  const e = c.f2 - c.f1;
  if (e < 0.07) t = 0.08;                                  // suomujen raot
  else if (e < 0.14) t -= 0.14;
  else if (c.f1 < 0.18) t += 0.12;                         // suomun koholla oleva keskus
  if (H(x, y, 5) > 0.97) t += 0.2;
  return R(PAL.spruce, t);
});
// Männyn (honka) kaarna: punaruskeat levyt ja syvät tummat uurteet
const pineBark = () => tex('pine', 128, 128, (x, y) => {
  const c = cells(x / 12, y / 30, 7, 10.67, 4.27);
  const e = c.f2 - c.f1;
  let t = 0.45 + (c.id - 0.5) * 0.5 + (fbm(x / 6, y / 6, 4, 2, 21.33, 21.33) - 0.5) * 0.35;
  if (e < 0.05) t = 0.0; else if (e < 0.1) t = 0.15;
  else if (y % 7 === 0 && H(x >> 2, y, 3) > 0.5) t -= 0.12;   // levyjen kerrokset
  return R(PAL.pine, t);
});
// Koivun tuohi: valkoinen, vaakasuorat tummat korkkihuokoset, mustat laikut ja kuoriutuvia oransseja kohtia
const birchBark = (key = 'birch', seam = false) => tex(key, 128, 128, (x, y) => {
  let t = 0.62 + (fbm(x / 20, y / 12, 11, 3, 6.4, 10.67) - 0.5) * 0.4;
  const band = y + Math.round(vn(x / 16, 0, 2, 8) * 4);
  if (band % 11 === 0 && vn(x / 5, band, 4, 25.6) > 0.45) t = 0.18;           // korkkihuokoset (lentisellit)
  else if (band % 11 === 1 && vn(x / 5, band - 1, 4, 25.6) > 0.5) t = 0.4;
  const patch = fbm(x / 14, y / 22, 13, 3, 9.14, 5.82);
  if (patch > 0.72) t = patch > 0.78 ? 0.02 : 0.2;                            // mustat laikut
  if (fbm(x / 18, y / 9, 17, 2, 7.11, 14.22) > 0.74) return R(PAL.inner, 0.4 + H(x, y, 1) * 0.4);   // kuoriutunut
  if (seam && (x < 6 || x > 121)) {                                           // juurisauma (tuohiastia)
    const k = (y + (x < 6 ? x : 127 - x)) % 8;
    if (Math.abs(x < 6 ? x - 2 : x - 125) < 2 && k < 4) return R(PAL.cord, 0.2 + (k / 8));
  }
  return R(PAL.birch, t);
});
// Sahattu pää: vuosirenkaat, kuoren reuna, säteittäiset halkeamat ja ydin. u,v ympyrälevyllä (0,5 keskellä).
const endGrain = (key, heart, ringCol, barkPal) => tex(key, 128, 128, (x, y) => {
  const dx = (x + 0.5) / 128 - 0.5, dy = (y + 0.5) / 128 - 0.5, r = Math.hypot(dx, dy) * 2, a = Math.atan2(dy, dx);
  if (r > 0.9) return R(barkPal, 0.15 + H(x, y, 3) * 0.3);
  if (r > 0.84) return R(barkPal, 0.45);
  const rr = r * (1 + (vn(a * 3 + 10, 0, 7) - 0.5) * 0.12);
  const ring = (rr * 13) % 1;
  let c = rr < heart.r ? heart.pal[ring < 0.18 ? 0 : ring < 0.6 ? 2 : 3] : R(PAL.wood, ring < 0.16 ? 0.25 : 0.62 + (1 - rr) * 0.35);
  if (rr >= heart.r && ring < 0.16) c = ringCol;
  for (const ca of [0.6, 2.7]) if (Math.abs(((a - ca + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.035 * (1 - r) + 0.008 && r > 0.15 && r < 0.75) c = [60, 40, 26];
  if (r < 0.05) c = [70, 46, 28];
  if (((x + y * 3) % 23) === 0 && H(x, y) > 0.5) c = mixc(c, [255, 255, 255], 0.12);   // sahanjälki
  return c;
});
// Graniitti / louhittu kivi: rae, kiille, maasälpä, kvartsi ja pieniä jäkäliä
const granite = () => tex('granite', 128, 128, (x, y) => {
  const n = fbm(x / 22, y / 22, 31, 4, 5.82, 5.82);
  let c = R(PAL.granite, 0.15 + n * 0.75);
  const h = H(x, y, 41);
  if (h < 0.06) c = [38, 36, 36];
  else if (h < 0.1) c = [186, 140, 122];
  else if (h > 0.95) c = [222, 220, 212];
  const l = fbm(x / 9, y / 9, 51, 2, 14.2, 14.2);
  if (l > 0.79) c = l > 0.83 ? [196, 198, 140] : [150, 160, 112];   // keltavihreä karttajäkälä
  return c;
});
// Pyöristynyt rantakivi (vasara): sileä, tasaisempi sävy, valo-varjo hienojakoinen
const riverStone = () => tex('river', 128, 128, (x, y) => {
  const n = fbm(x / 26, y / 26, 61, 4, 4.92, 4.92);
  let c = R(PAL.river, 0.2 + n * 0.7);
  if (H(x, y, 62) < 0.05) c = mixc(c, [40, 38, 36], 0.6);
  if (H(x, y, 63) > 0.97) c = mixc(c, [210, 204, 190], 0.6);
  const v = Math.abs(fbm(x / 30, y / 12, 64, 3, 4.27, 10.67) - 0.5);
  if (v < 0.02) c = [196, 190, 178];        // kvartsijuonne
  return c;
});
// Maitokvartsi: valkoinen, harmaita läpikuultavia juonteita, ruostetta raoissa
const quartzMass = () => tex('quartzm', 128, 128, (x, y) => {
  const n = fbm(x / 20, y / 20, 71, 4, 6.4, 6.4);
  let t = 0.45 + n * 0.55;
  const v = Math.abs(fbm(x / 26, y / 10, 72, 3, 4.92, 12.8) - 0.5);
  if (v < 0.04) t -= 0.38 - v * 4;
  let c = R(PAL.quartz, t);
  const rust = fbm(x / 10, y / 10, 73, 2, 12.8, 12.8);
  if (rust > 0.76) c = mixc(c, [196, 120, 60], (rust - 0.76) * 3.5);
  if (H(x, y, 74) > 0.985) c = [255, 255, 255];
  return c;
});
// Kvartsikide: kylkien vaakaraidat (u = ympäri, v = pituus), kärki kirkkaampi
const crystal = () => tex('crystal', 128, 128, (x, y) => {
  const face = Math.floor(x / (128 / 6)), fx = (x % (128 / 6)) / (128 / 6);
  let t = 0.5 + (face % 2) * 0.15 + (fx < 0.12 ? 0.25 : fx > 0.88 ? -0.2 : 0) + (1 - y / 128) * 0.25;
  if (y % 5 === 0 && H(face, y) > 0.3) t -= 0.12;       // kasvuraidat
  if (vn(x / 8, y / 30, 81, 16, 4.27) > 0.7) t -= 0.25; // sisäiset utuvyöt
  if (H(x, y, 82) > 0.99) t = 1;
  return R(PAL.quartz, t);
});
// Mustikka: tumma sininen, vaalea vahakerros (huurre) täplinä, kruunu navalla (v pieni = yläpää)
const blueberry = () => tex('blueberry', 128, 64, (x, y) => {
  const v = y / 64, u = x / 128;
  let t = 0.38 + (1 - v) * 0.2 + (fbm(x / 10, y / 10, 91, 3, 12.8, 6.4) - 0.5) * 0.3;
  if (H(x, y, 92) > 0.72 - (1 - v) * 0.2) t += 0.22;                 // huurre
  if (v < 0.13) { const star = Math.abs(Math.sin(u * Math.PI * 5)); t = v < 0.05 ? 0.02 : star > 0.6 ? 0.08 : 0.2; }
  if (v > 0.25 && v < 0.33 && u > 0.18 && u < 0.26) t = 1;           // kiilto
  return R(PAL.blue, t);
});
// Vadelman / lakan nystyrä: kiiltävä pallo, kirkas valopiste
const drupe = (key, pal) => tex(key, 64, 32, (x, y) => {
  const v = y / 32;
  let t = 0.25 + (1 - v) * 0.5 + (H(x, y, 101) - 0.5) * 0.15;
  if (v > 0.2 && v < 0.34 && x % 32 > 8 && x % 32 < 13) t = 1;
  return R(pal, t);
});
// Lehti (alfa): suippo, keskisuoni ja sivusuonet, saha-laita, tummempi reuna
const leafTex = () => tex('leaf', 64, 128, (x, y) => {
  const v = y / 127, u = (x + 0.5) / 64 - 0.5;
  const w = Math.sin(Math.PI * Math.pow(v, 0.8)) * 0.46 * (1 - Math.pow(v, 3) * 0.6);
  const edge = w - Math.abs(u) - (((y >> 2) % 2) ? 0.015 : 0);     // pieni sahalaita
  if (edge < 0) return [0, 0, 0, 0];
  let t = 0.45 + (fbm(x / 8, y / 8, 111, 2) - 0.5) * 0.3 - Math.abs(u) * 0.4;
  if (Math.abs(u) < 0.025) t = 0.9;
  else if (Math.abs((v * 9 - Math.abs(u) * 6) % 1) < 0.08) t += 0.25;
  if (edge < 0.025) t -= 0.3;
  return [...R(PAL.leaf, t), 255];
}, { alpha: true });
// Paistettu liha: tumma rapea kuori, karamellisoituneet kohdat, hiiltyneet raidat ja rasvan kiilto
const seared = () => tex('seared', 128, 128, (x, y) => {
  const n = fbm(x / 14, y / 14, 121, 4, 9.14, 9.14);
  let t = 0.2 + n * 0.75;
  const c = cells(x / 10, y / 10, 122, 12.8, 12.8);
  if (c.f2 - c.f1 < 0.1) t -= 0.2;
  if (Math.abs(((x + y) % 32) - 16) < 2 && vn(x / 9, y / 9, 123, 14.2, 14.2) > 0.4) t = 0.02;   // hiilijuovat
  if (H(x, y, 124) > 0.975) return [255, 226, 170];   // rasvan kiilto
  return R(PAL.crust, t);
});
// Raaka liha: marmoroitu punainen, valkoiset rasvajuonteet
const rawMeat = () => tex('raw', 128, 128, (x, y) => {
  const n = fbm(x / 16, y / 16, 131, 4, 8, 8);
  const vein = Math.abs(fbm(x / 22, y / 14, 132, 3, 5.82, 9.14) - 0.5);
  if (vein < 0.03) return R(PAL.fat, 0.3 + H(x, y, 133) * 0.7);
  if (vein < 0.045) return mixc(R(PAL.raw, 0.8), PAL.fat[0], 0.4);
  let c = R(PAL.raw, 0.2 + n * 0.7);
  if (((x * 3 + y) % 9) === 0 && H(x, y, 134) > 0.6) c = mixc(c, PAL.raw[0], 0.5);   // lihassyy
  return c;
});
const fatRim = () => tex('fatrim', 64, 32, (x, y) => R(PAL.fat, 0.2 + fbm(x / 6, y / 6, 141, 2, 10.67, 5.33) * 0.8));
// Turkki (alfa): karvasuortuvat alaspäin, kärjet vaaleat; nahan muoto maskista
const furTex = (mask) => tex('fur', 128, 128, (x, y) => {
  const m = mask(x / 128, y / 128); if (m <= 0) return [0, 0, 0, 0];
  const strand = vn(x / 2.2, y / 18, 151) * 0.6 + vn(x / 7, y / 40, 152) * 0.4;
  let t = 0.25 + strand * 0.6 + (fbm(x / 30, y / 30, 153, 2) - 0.5) * 0.4;
  if ((y + ((H(x, 0, 154) * 9) | 0)) % 9 === 0) t += 0.2;    // kärjet
  if (m < 0.04) t = 0.1;
  return [...R(PAL.fur, t), 255];
}, { alpha: true });
const hideTex = (mask) => tex('hide', 128, 128, (x, y) => {
  const m = mask(x / 128, y / 128); if (m <= 0) return [0, 0, 0, 0];
  let t = 0.35 + fbm(x / 18, y / 18, 161, 3) * 0.6;
  if (H(x, y, 162) > 0.93) t -= 0.2;
  if (m < 0.04) t = 0.05;
  return [...R(PAL.hide, t), 255];
}, { alpha: true });
// Luu: norsunluun sävy, pituusuurteet ja huokoset
const boneTex = () => tex('bone', 64, 128, (x, y) => {
  let t = 0.5 + (fbm(x / 6, y / 30, 171, 3, 10.67, 4.27) - 0.5) * 0.5 + (x % 8 === 0 ? -0.1 : 0);
  if (H(x, y, 172) > 0.96) t -= 0.35;
  if (y < 8 || y > 120) t += 0.15;
  return R(PAL.bone, t);
});
// Herkkutatin lakki (v 0 = keskusta, 1 = reuna): ruskea, hienoa täplitystä, vaalea reunanauha
const capTex = () => tex('cap', 128, 64, (x, y) => {
  const v = y / 64;
  let t = 0.75 - v * 0.35 + (fbm(x / 8, y / 6, 181, 3, 16, 10.67) - 0.5) * 0.35;
  if (H(x, y, 182) > 0.94) t += 0.2;
  if (v > 0.93) return R(PAL.stem, 0.6);
  return R(PAL.cap, t);
});
const stemTex = () => tex('stem', 64, 128, (x, y) => {
  const v = y / 128;
  let t = 0.6 + (fbm(x / 6, y / 10, 191, 3, 10.67, 12.8) - 0.5) * 0.35;
  const c = cells(x / 5, y / 7, 192, 12.8, 18.29);
  if (v > 0.45 && c.f2 - c.f1 < 0.14) t -= 0.35;     // verkkokuvio ylempänä
  if (v < 0.12) t -= 0.2;
  return R(PAL.stem, t);
});
const poreTex = () => tex('pore', 64, 64, (x, y) => {
  const c = cells(x / 2.5, y / 2.5, 201, 25.6, 25.6);
  return R(PAL.pore, c.f1 < 0.28 ? 0.05 : 0.5 + c.id * 0.5);
});
const innerBark = () => tex('inner', 128, 64, (x, y) => {
  let t = 0.4 + fbm(x / 22, y / 3, 211, 3, 5.82, 21.33) * 0.6;
  if (H(x, y, 212) > 0.95) t -= 0.3;
  return R(PAL.inner, t);
});
// Pihka: meripihkan sävyt, kuplat ja tummempi ydin
const resinTex = () => tex('resin', 64, 64, (x, y) => {
  let t = 0.4 + fbm(x / 10, y / 10, 221, 3, 6.4, 6.4) * 0.5;
  const c = cells(x / 7, y / 7, 222, 9.14, 9.14);
  if (c.f1 < 0.12) t = 1; else if (c.f1 < 0.2) t += 0.2;
  return R(PAL.resin, t);
});
// Liekki (alfa): kerroksittain keltainen ydin, oranssi ja punainen reuna, pikselöidyt kielet
const flameTex = () => tex('flame', 32, 64, (x, y) => {
  const u = (x + 0.5) / 32 - 0.5, v = 1 - y / 63;
  const w = 0.5 * Math.pow(1 - v, 0.7) * (0.75 + 0.25 * Math.sin(v * 9 + x * 0.3)) + (vn(x / 3, y / 5, 231) - 0.5) * 0.12;
  const d = w - Math.abs(u);
  if (d < 0 || v > 0.97) return [0, 0, 0, 0];
  const k = d / Math.max(0.01, w);
  const c = k > 0.6 && v < 0.6 ? [255, 246, 190] : k > 0.35 ? [255, 196, 70] : k > 0.15 ? [246, 120, 30] : [196, 56, 16];
  return [...c, 255];
}, { alpha: true });
// Tuohikääre soihdun päässä: valkoiset kääreet vinossa, alaosa tumma noki, pihkan kiilto
const torchWrap = () => tex('torchwrap', 128, 64, (x, y) => {
  const v = y / 64;
  const s = (x + y * 1.4) % 22;
  let c = s < 2 ? [60, 52, 44] : R(PAL.birch, 0.55 + fbm(x / 12, y / 6, 241, 2, 10.67, 10.67) * 0.4);
  if (s >= 2 && (y % 7 === 0) && H(x >> 2, y, 242) > 0.5) c = R(PAL.birch, 0.2);
  const soot = clamp((0.45 - v) * 2.4 + (vn(x / 6, y / 6, 243) - 0.5));
  if (soot > 0) c = mixc(c, [30, 24, 20], Math.min(1, soot));
  if (H(x, y, 244) > 0.975) c = [250, 180, 70];
  return c;
});
// Vuolu puu (keihään varsi, nuoli, kahva): vaalea, pituussyy, muutama oksankohta
const scraped = () => tex('scraped', 64, 128, (x, y) => {
  let t = 0.45 + (fbm(x / 3, y / 40, 251, 3, 21.33, 3.2) - 0.5) * 0.6;
  if (x % 16 === 3) t -= 0.12;
  for (const [kx, ky] of [[20, 30], [46, 92]]) {
    const d = Math.hypot((x - kx) * 1.6, y - ky);
    if (d < 6) t = d < 2.5 ? 0.02 : 0.2;
  }
  return R(PAL.wood, t);
});
// Jousipuu (kataja / marjakuusi): punaruskea, tiheä syy
const yew = () => tex('yew', 64, 128, (x, y) => {
  let t = 0.4 + (fbm(x / 2, y / 50, 261, 3, 32, 2.56) - 0.5) * 0.7;
  if (x % 11 === 0) t += 0.15;
  return R(PAL.yew, t);
});
// Lohkottu piikivi / liuske: kartiomaiset iskuarvet tummin reunoin
const flintTex = () => tex('flint', 64, 64, (x, y) => {
  const c = cells(x / 13, y / 13, 271, 4.92, 4.92);
  let t = 0.35 + c.id * 0.4 + (c.f1 * 0.3);
  const ring = (c.f1 * 9) % 1;
  if (ring < 0.12) t -= 0.12;
  if (c.f2 - c.f1 < 0.06) t = 0.95;     // terävät harjanteet
  return R(PAL.flint, t);
});
// Kierretty naru / jänne
const cordTex = (key, pal) => tex(key, 64, 32, (x, y) => {
  const k = (x + y * 2) % 8;
  let t = [0.35, 0.55, 0.75, 0.9, 0.7, 0.5, 0.3, 0.05][k];
  if (H(x, y, 281) > 0.95) t += 0.2;
  return R(pal, t);
});
// Nahkakääre: vinot kierrokset, reunat tummat
const wrapTex = () => tex('wrap', 64, 64, (x, y) => {
  const k = (y + x * 0.35) % 12;
  let t = k < 1.4 ? 0.02 : 0.45 + (fbm(x / 8, y / 8, 291, 2, 8, 8) - 0.5) * 0.5 + (k < 3 ? 0.25 : 0);
  return R(PAL.leather, t);
});
// Sulka (alfa): ruoti, viiret, tumma poikkijuova
const featherTex = () => tex('feather', 32, 64, (x, y) => {
  const u = (x + 0.5) / 32, v = y / 63;
  const w = 0.95 * Math.sin(Math.PI * Math.min(1, v * 1.1)) * (v > 0.85 ? (1 - v) / 0.15 : 1);
  if (u > w || v < 0.02) return [0, 0, 0, 0];
  if (u < 0.08) return [232, 228, 216, 255];
  let c = (Math.floor((v * 40 - u * 10)) % 2) ? [214, 210, 198] : [186, 180, 168];
  if (v > 0.45 && v < 0.6) c = [70, 56, 46];
  if (u > w - 0.08) c = mixc(c, [120, 112, 100], 0.5);
  return [...c, 255];
}, { alpha: true });
// Sarvi: tyvi ruskea ja uurteinen, kärjet vaaleat; helmiäiset nystyt tyvellä (planaarinen u,v)
const antlerTex = () => tex('antler', 128, 128, (x, y) => {
  const u = x / 128, v = 1 - y / 128;
  let t = 0.15 + (u * 0.5 + v * 0.6) * 0.75 + (fbm(x / 4, y / 22, 301, 3, 32, 5.82) - 0.5) * 0.35;
  if (x % 6 === 0 && v < 0.6) t -= 0.15;               // pituusuurteet
  if (u + v < 0.5 && H(x, y, 302) > 0.85) t += 0.25;    // helmet tyvellä
  return R(PAL.antler, t);
});
const waterTex = () => tex('water', 64, 64, (x, y) => {
  let t = 0.35 + fbm(x / 10, y / 10, 311, 3, 6.4, 6.4) * 0.35;
  const r = Math.abs(((Math.hypot(x - 22, y - 26) / 6) % 1) - 0.5);
  if (r < 0.08) t += 0.25;
  if (H(x, y, 312) > 0.985) t = 1;
  return R(PAL.water, t);
});

// ---------- Geometria-apurit ----------
const lam = (map, o = {}) => new THREE.MeshLambertMaterial({ map, ...o });
const phong = (map, o = {}) => new THREE.MeshPhongMaterial({ map, shininess: 40, specular: 0x333333, ...o });
// 3D-arvokohina kärkien siirtoon (saumattomasti: sama sijainti = sama siirto)
function n3(x, y, z, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
  const sm = (t) => t * t * (3 - 2 * t), u = sm(fx), v = sm(fy), w = sm(fz);
  const h = (i, j, k) => hash(i * 73 + k * 151 + s * 17, j * 37 + k * 59 + s * 7);
  const l = (k) => lerp(lerp(h(xi, yi, k), h(xi + 1, yi, k), u), lerp(h(xi, yi + 1, k), h(xi + 1, yi + 1, k), u), v);
  return lerp(l(zi), l(zi + 1), w);
}
const f3 = (x, y, z, s) => n3(x, y, z, s) * 0.6 + n3(x * 2.1, y * 2.1, z * 2.1, s + 3) * 0.3 + n3(x * 4.3, y * 4.3, z * 4.3, s + 5) * 0.1;
function displace(geo, fn) {
  const P = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); fn(v); P.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  return geo;
}
// Kivimäinen möhkäle: pallo + kohina + muutama lohkopinta (kantikkuus)
function lump(r, { seed = 1, amt = 0.25, scale = [1, 1, 1], facets = 3, ws = 40, hs = 28 } = {}) {
  const g = new THREE.SphereGeometry(r, ws, hs);
  const planes = [];
  for (let i = 0; i < facets; i++) {
    const n = new THREE.Vector3(H(i, 1, seed) - 0.5, H(i, 2, seed) - 0.5, H(i, 3, seed) - 0.5).normalize();
    planes.push([n, r * (0.72 + H(i, 4, seed) * 0.15)]);
  }
  return displace(g, (v) => {
    const d = v.clone().normalize();
    v.multiplyScalar(1 + (f3(d.x * 2.2, d.y * 2.2, d.z * 2.2, seed) - 0.5) * amt);
    for (const [n, k] of planes) { const p = v.dot(n); if (p > k) v.addScaledVector(n, k - p); }
    v.set(v.x * scale[0], v.y * scale[1], v.z * scale[2]);
  });
}
// Putki pisteiden kautta vaihtuvalla säteellä (u ympäri, v pituus), siirtyvä kehys; päädyt valinnaisia
function tube(pts, rad, sides = 8, { vRep = 1, caps = true } = {}) {
  const P = pts.map((p) => new THREE.Vector3(...p)), n = P.length;
  const T = P.map((p, i) => P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize());
  let N = new THREE.Vector3(1, 0, 0); if (Math.abs(T[0].x) > 0.9) N.set(0, 0, 1);
  N.sub(T[0].clone().multiplyScalar(N.dot(T[0]))).normalize();
  const pos = [], uv = [], idx = [];
  let len = 0;
  for (let i = 0; i < n; i++) {
    if (i) { len += P[i].distanceTo(P[i - 1]); N.sub(T[i].clone().multiplyScalar(N.dot(T[i]))).normalize(); }
    const B = T[i].clone().cross(N), r = typeof rad === 'function' ? rad(i / (n - 1)) : rad;
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      pos.push(P[i].x + (N.x * c + B.x * s) * r, P[i].y + (N.y * c + B.y * s) * r, P[i].z + (N.z * c + B.z * s) * r);
      uv.push(k / sides, (i / (n - 1)) * vRep);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) {
    const a = i * (sides + 1) + k, b = a + sides + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  if (caps) for (const [i, flip] of [[0, true], [n - 1, false]]) {
    const c = pos.length / 3; pos.push(P[i].x, P[i].y, P[i].z); uv.push(0.5, (i / (n - 1)) * vRep);
    for (let k = 0; k < sides; k++) { const a = i * (sides + 1) + k; flip ? idx.push(c, a + 1, a) : idx.push(c, a, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const at = (geo, m) => geo.applyMatrix4(m);
const wrapG = (g) => { const o = new THREE.Group(); o.add(g); return o; };
function grp(...items) {
  const g = new THREE.Group();
  for (const [geo, mat] of items) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); }
  return g;
}
// yhdistää geometriat (kaikilta poistetaan muut kuin position, normal, uv)
function merge(list) {
  return mergeGeometries(list.map((g) => {
    const x = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k);
    return x;
  }));
}
// lehti: kaareva taso, jonka alfa tekee muodon
function leafGeo(w, h) {
  const g = new THREE.PlaneGeometry(w, h, 2, 6);
  return displace(g, (v) => { v.z = -Math.pow(v.y / h + 0.5, 2) * h * 0.25 - Math.abs(v.x) * 0.3; });
}

// ---------- Mallit ----------
const logs = (barkT, endT) => () => {
  const side = lam(barkT()), end = lam(endT());
  const g = new THREE.Group();
  for (const [x, y, z, l, r, s] of [[-0.06, 0, 0.05, 0.42, 0.058, 1], [0.07, 0, -0.04, 0.46, 0.062, 2], [0, 0.112, 0.004, 0.44, 0.056, 3]]) {
    const geo = new THREE.CylinderGeometry(r, r, l, 18, 4);
    displace(geo, (v) => { const a = Math.atan2(v.z, v.x), k = 1 + (vn(a * 1.6 + 7, v.y * 8, s) - 0.5) * 0.12; if (Math.abs(v.y) < l / 2 - 1e-4 || Math.hypot(v.x, v.z) > 1e-4) { v.x *= k; v.z *= k; } });
    at(geo, M(x, y, z, 0, 0.25, Math.PI / 2));
    const m = new THREE.Mesh(geo, [side, end, end]); m.castShadow = true; g.add(m);
  }
  return g;
};

export const ITEM_MODELS = {
  puu: logs(spruceBark, () => endGrain('endS', { r: 0, pal: PAL.heart }, [150, 112, 70], PAL.spruce)),
  ydinpuu: logs(pineBark, () => endGrain('endP', { r: 0.62, pal: PAL.heart }, [160, 100, 60], PAL.pine)),
  jalopuu: logs(() => birchBark(), () => endGrain('endB', { r: 0, pal: PAL.heart }, [206, 182, 138], PAL.birch)),

  kivi: () => makeStone(),   // v0.91.7: louhittu graniittilohkare (stone.js)

  kvartsi: () => {
    const g = grp([lump(0.12, { seed: 7, amt: 0.35, scale: [1.3, 0.62, 1], facets: 5 }), phong(quartzMass(), { shininess: 60 })]);
    const cm = phong(crystal(), { shininess: 90, specular: 0x666666 });
    for (const [x, z, rx, rz, h, r] of [[0.02, 0, 0.05, -0.12, 0.2, 0.034], [-0.07, 0.02, 0.2, 0.45, 0.14, 0.026], [0.09, -0.02, -0.2, -0.6, 0.12, 0.024], [-0.01, -0.06, -0.55, 0.1, 0.1, 0.02]]) {
      const body = new THREE.CylinderGeometry(r, r * 1.05, h, 6, 1, true);
      const tip = at(new THREE.ConeGeometry(r, r * 1.7, 6, 1, true), M(0, h / 2 + r * 0.85, 0));
      const c = merge([body, tip]); at(c, M(x, 0.02 + h / 2, z, rx, 0, rz));
      const m = new THREE.Mesh(c, cm); m.castShadow = true; g.add(m);
    }
    return g;
  },

  mustikka: () => {
    const bm = phong(blueberry(), { shininess: 18, specular: 0x222233 });
    const g = new THREE.Group();
    [[0, 0, 0, 1], [0.064, 0.008, 0.03, 0.93], [-0.058, 0.014, 0.036, 0.9], [0.02, 0.058, -0.03, 0.95], [-0.03, -0.044, -0.026, 0.88], [0.056, -0.046, -0.04, 0.9], [-0.07, 0.064, -0.02, 0.85]]
      .forEach(([x, y, z, s], i) => { const m = new THREE.Mesh(at(new THREE.SphereGeometry(0.034 * s, 18, 12), M(x, y, z, 1.1 + i * 0.7, i * 1.9, 0.4 - i * 0.3, 1, 0.92, 1)), bm); g.add(m); });
    const lm = lam(leafTex(), { alphaTest: 0.5, side: THREE.DoubleSide });
    g.add(new THREE.Mesh(at(leafGeo(0.07, 0.12), M(0.05, 0.11, 0.05, 1.0, 0.4, -0.8)), lm));
    g.add(new THREE.Mesh(at(leafGeo(0.06, 0.1), M(-0.06, 0.12, 0.02, 1.2, -0.6, 0.7)), lm));
    g.add(new THREE.Mesh(tube([[0, 0.04, 0], [0.01, 0.08, 0.02], [0.03, 0.12, 0.04]], 0.004, 5), lam(pineBark())));
    return g;
  },

  vadelma: () => berryCluster('vad', PAL.red, [[-0.06, 0, 0, 1], [0.065, -0.02, 0.01, 0.9], [0, 0.075, -0.02, 0.95]], 0.0105, 44, 0.05),
  lakka: () => berryCluster('lak', PAL.amber, [[-0.05, -0.01, 0, 1], [0.06, 0.03, -0.01, 0.88]], 0.015, 20, 0.052, true),

  paisti: () => {
    const meat = lump(0.1, { seed: 11, amt: 0.22, scale: [1.4, 0.82, 0.95], facets: 0 });
    displace(meat, (v) => { if (v.x < 0) { const k = 1 + v.x * 3.2; v.y *= k; v.z *= k; } });
    const bone = at(new THREE.LatheGeometry([[0.0, 0], [0.02, 0.002], [0.016, 0.03], [0.015, 0.09], [0.022, 0.12], [0.026, 0.13], [0.0, 0.138]].map(([x, y]) => new THREE.Vector2(x, y)), 12), M(-0.13, 0.02, 0, 0, 0, Math.PI / 2 + 0.25));
    const knob = merge([at(new THREE.SphereGeometry(0.024, 12, 8), M(-0.27, 0.06, 0.012)), at(new THREE.SphereGeometry(0.022, 12, 8), M(-0.265, 0.05, -0.016))]);
    return grp([meat, phong(seared(), { shininess: 30 })], [bone, lam(boneTex())], [knob, lam(boneTex())]);
  },

  raakaliha: () => {
    const s = new THREE.Shape();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2, r = 0.13 * (1 + (vn(Math.cos(a) * 1.5 + 5, Math.sin(a) * 1.5 + 5, 4) - 0.5) * 0.35) * (1 + 0.18 * Math.cos(a));
      const x = Math.cos(a) * r * 1.1, y = Math.sin(a) * r * 0.78;
      i ? s.lineTo(x, y) : s.moveTo(x, y);
    }
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.01, bevelSegments: 2, curveSegments: 4 });
    const P = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / 0.3 + 0.5, P.getY(i) / 0.3 + 0.5);
    displace(geo, (v) => { v.z += Math.sin(v.x * 18) * 0.006; });
    const m = new THREE.Mesh(geo, [phong(rawMeat(), { shininess: 50, specular: 0x442222 }), lam(fatRim())]); m.castShadow = true;
    const g = new THREE.Group(); g.add(m); m.rotation.x = -0.9; return wrapG(g);
  },

  nahka: () => {
    const mask = (u, v) => {   // venytetty vuota: runko, neljä raajaa ja kaula; arvo > 0 sisällä
      const x = (u - 0.5) * 2, y = (v - 0.5) * 2;
      let m = 0.8 - Math.hypot(x * 1.25, y * 0.95) + (vn(u * 9, v * 9, 7) - 0.5) * 0.1;
      // raajat: kapeat kaistaleet rungosta vinosti ulos (jana-etäisyys), kaula ylös
      const seg = (ax, ay, bx, by, w) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return w * (1 - t * 0.45) - Math.hypot(x - ax - dx * t, y - ay - dy * t); };
      for (const sx of [-1, 1]) { m = Math.max(m, seg(sx * 0.35, 0.4, sx * 0.92, 0.82, 0.13), seg(sx * 0.35, -0.42, sx * 0.9, -0.9, 0.13)); }
      m = Math.max(m, seg(0, 0.6, 0, 0.95, 0.15), seg(0, -0.6, 0.05, -0.98, 0.06));
      return m;
    };
    const geo = new THREE.PlaneGeometry(0.42, 0.42, 24, 24);
    displace(geo, (v) => { v.z = Math.sin(v.x * 9) * 0.014 + Math.cos(v.y * 7 + 1) * 0.012 + (v.x * v.x + v.y * v.y) * 0.2; });
    const front = lam(furTex(mask), { alphaTest: 0.5 }), back = lam(hideTex(mask), { alphaTest: 0.5, side: THREE.BackSide });
    const g = grp([geo, front], [geo, back]); g.rotation.x = -1.0; return wrapG(g);
  },

  luu: () => {
    const shaft = new THREE.LatheGeometry([[0, -0.17], [0.024, -0.165], [0.026, -0.14], [0.017, -0.1], [0.014, 0], [0.017, 0.1], [0.026, 0.14], [0.024, 0.165], [0, 0.17]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
    const ends = [];
    for (const s of [-1, 1]) for (const d of [-1, 1]) ends.push(at(new THREE.SphereGeometry(0.024, 12, 8), M(d * 0.016, s * 0.165, 0)));
    const g = grp([shaft, lam(boneTex())], [merge(ends), lam(boneTex())]); g.rotation.z = Math.PI / 2 - 0.5; return wrapG(g);
  },

  sieni: () => {
    const V = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));
    const stem = new THREE.LatheGeometry(V([[0, 0], [0.038, 0.004], [0.05, 0.03], [0.046, 0.07], [0.036, 0.11], [0.03, 0.135]]), 16);
    const top = new THREE.LatheGeometry(V([[0.0, 0.205], [0.04, 0.2], [0.075, 0.185], [0.1, 0.16], [0.112, 0.135], [0.108, 0.122]]), 20);
    const under = new THREE.LatheGeometry(V([[0.108, 0.122], [0.08, 0.124], [0.05, 0.128], [0.028, 0.132]]), 20);
    return grp([stem, lam(stemTex())], [top, lam(capTex(), { side: THREE.DoubleSide })], [under, lam(poreTex(), { side: THREE.DoubleSide })]);
  },

  tuohi: () => {
    // kääritty tuohilevy: spiraali, jonka uloin kierros aukeaa hieman
    const pos = [], uv = [], idx = [], NA = 60, NZ = 6, L = 0.26;
    let s = 0, prev = null;
    for (let i = 0; i <= NA; i++) {
      const th = (i / NA) * Math.PI * 3.4, r = 0.016 + th * 0.0085 + (i > NA * 0.85 ? (i - NA * 0.85) * 0.0025 : 0);
      const x = Math.cos(th) * r, y = Math.sin(th) * r;
      if (prev) s += Math.hypot(x - prev[0], y - prev[1]);
      prev = [x, y];
      for (let j = 0; j <= NZ; j++) { pos.push(x, y, (j / NZ - 0.5) * L); uv.push(s / 0.3, j / NZ); }
    }
    for (let i = 0; i < NA; i++) for (let j = 0; j < NZ; j++) { const a = i * (NZ + 1) + j, b = a + NZ + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const g = grp([geo, lam(birchBark('birchSheet'), { side: THREE.FrontSide })], [geo, lam(innerBark(), { side: THREE.BackSide })]);
    g.rotation.set(0.25, 0.5, 0.1); return wrapG(g);
  },

  pihka: () => {
    const chip = new THREE.BoxGeometry(0.22, 0.16, 0.035, 6, 6, 1);
    displace(chip, (v) => { v.z += (f3(v.x * 12, v.y * 12, 1, 9) - 0.5) * 0.02; v.x *= 1 + (f3(v.y * 9, 2, 3, 8) - 0.5) * 0.15; });
    const g = grp([chip, lam(pineBark())]);
    const rm = phong(resinTex(), { shininess: 110, specular: 0xffe0a0, emissive: 0x3a1800, transparent: true, opacity: 0.94 });
    for (const [x, y, s, l] of [[0.02, 0.01, 1, 1.5], [-0.06, 0.03, 0.75, 1.9], [0.07, -0.02, 0.6, 1.3], [-0.02, -0.05, 0.5, 1.1]]) {
      const b = new THREE.SphereGeometry(0.03 * s, 16, 12);
      displace(b, (v) => { if (v.y < 0) { v.y *= l; v.x *= 1 + v.y * 6; } v.z *= 0.7; v.multiplyScalar(1 + (f3(v.x * 60, v.y * 60, v.z * 60, 3) - 0.5) * 0.15); });
      const m = new THREE.Mesh(at(b, M(x, y, 0.024 * s + 0.012)), rm); g.add(m);
    }
    return g;
  },

  soihtu: () => {
    const stick = tube([[0, -0.2, 0], [0.003, 0, 0.002], [0, 0.2, -0.002], [0.002, 0.34, 0]], (t) => 0.019 - t * 0.003, 8, { vRep: 2 });
    const head = new THREE.CylinderGeometry(0.044, 0.036, 0.15, 16, 4);
    displace(head, (v) => { const k = 1 + (f3(v.x * 40, v.y * 40, v.z * 40, 4) - 0.5) * 0.18; v.x *= k; v.z *= k; });
    at(head, M(0, 0.39, 0));
    const fm = new THREE.MeshBasicMaterial({ map: flameTex(), transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, depthWrite: false });
    const g = grp([stick, lam(spruceBark())], [head, lam(torchWrap())]);
    for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(at(new THREE.PlaneGeometry(0.13, 0.24), M(0, 0.57, 0, 0, (i * Math.PI) / 3, 0)), fm); f.renderOrder = 2; g.add(f); }
    g.name = 'soihtu';
    return g;
  },

  keihas: () => {
    const shaft = tube([[0, -0.55, 0], [0.002, -0.1, 0.001], [0, 0.4, 0], [0.001, 1.0, 0]], (t) => 0.016 - t * 0.003, 8, { vRep: 6 });
    const tip = new THREE.SphereGeometry(1, 10, 12);
    displace(tip, (v) => { const k = 1 + (f3(v.x * 3, v.y * 3, v.z * 3, 12) - 0.5) * 0.3; v.set(v.x * 0.03 * k, v.y * 0.11, v.z * 0.009 * k); if (v.y > 0) v.x *= 1 - v.y * 4; });
    at(tip, M(0, 1.1, 0));
    const bind = tube([[0, 0.99, 0], [0, 1.06, 0]], 0.019, 10, { vRep: 3 });
    const g = grp([shaft, lam(scraped())], [tip, lam(flintTex(), { flatShading: true })], [bind, lam(cordTex('sinew', PAL.sinew))]);
    g.name = 'keihas';
    return g;
  },

  jousi: () => {
    const pts = []; for (let i = 0; i <= 24; i++) { const y = -0.62 + (i / 24) * 1.24, t = y / 0.62; pts.push([-0.13 * (1 - t * t) + 0.02 * Math.pow(Math.abs(t), 6), y, 0]); }
    const limb = tube(pts, (t) => 0.007 + 0.011 * Math.pow(1 - Math.abs(t * 2 - 1), 0.7), 8, { vRep: 5 });
    const grip = tube([[-0.128, -0.07, 0], [-0.13, 0, 0], [-0.128, 0.07, 0]], 0.02, 10, { vRep: 2 });
    const string = tube([[0.02, -0.6, 0], [0.02, 0.6, 0]], 0.0022, 4, { vRep: 20 });
    const nocks = merge([tube([[0.018, -0.6, 0], [0.018, -0.57, 0]], 0.009, 6), tube([[0.018, 0.57, 0], [0.018, 0.6, 0]], 0.009, 6)]);
    return grp([limb, lam(yew())], [grip, lam(wrapTex())], [string, lam(cordTex('sinew', PAL.sinew))], [nocks, lam(cordTex('sinew', PAL.sinew))]);
  },

  puunuoli: () => {
    const shaft = tube([[0, -0.36, 0], [0, 0.34, 0]], 0.0055, 6, { vRep: 3 });
    const tip = new THREE.SphereGeometry(1, 8, 10);
    displace(tip, (v) => { v.set(v.x * 0.013, v.y * 0.04, v.z * 0.004); if (v.y > 0) v.x *= 1 - v.y * 12; });
    at(tip, M(0, 0.375, 0));
    const fm = lam(featherTex(), { alphaTest: 0.5, side: THREE.DoubleSide });
    const g = grp([shaft, lam(scraped())], [tip, lam(flintTex(), { flatShading: true })], [tube([[0, 0.325, 0], [0, 0.35, 0]], 0.008, 6), lam(cordTex('sinew', PAL.sinew))]);
    for (let i = 0; i < 3; i++) g.add(new THREE.Mesh(at(new THREE.PlaneGeometry(0.03, 0.12), M(Math.cos(i * 2.094) * 0.017, -0.27, Math.sin(i * 2.094) * 0.017, 0, -i * 2.094, 0)), fm));
    return g;
  },

  vasara: () => {
    const haft = tube([[0, -0.16, 0], [0.003, 0.05, 0.002], [0, 0.25, 0], [0.002, 0.36, 0]], (t) => 0.019 + t * 0.003, 8, { vRep: 3 });
    const head = lump(0.065, { seed: 21, amt: 0.14, scale: [1.45, 0.82, 0.86], facets: 2 });
    at(head, M(0.02, 0.37, 0));
    const strap = merge([0.75, -0.75].map((rz) => at(tube([[-0.06, 0, 0], [0.06, 0, 0]], 0.0075, 6, { vRep: 2 }), M(0.005, 0.37, 0.05 * 0, 0, 0, rz, 1, 1, 7.5))));
    const wrap = tube([[0, 0.28, 0], [0, 0.32, 0]], 0.025, 10, { vRep: 2 });
    return grp([haft, lam(scraped())], [head, lam(riverStone())], [strap, lam(cordTex('cord', PAL.cord))], [wrap, lam(cordTex('cord', PAL.cord))]);
  },

  sarvi: () => {
    // kämmenmäinen lapio piikkeineen (xy-taso), tyvessä ruusuke
    const s = new THREE.Shape();
    s.moveTo(-0.2, -0.13); s.quadraticCurveTo(-0.14, -0.03, -0.1, 0.02);
    const tines = 6;
    let px = -0.1, py = 0.02;
    for (let i = 0; i < tines; i++) {
      const t = i / (tines - 1), bx = -0.08 + t * 0.26, by = 0.06 + Math.sin(t * Math.PI) * 0.05 - t * 0.02;
      const tl = [0.05, 0.085, 0.06, 0.095, 0.07, 0.045][i], tx = bx + 0.01 + t * 0.035 + (H(i, 2, 4) - 0.5) * 0.02, ty = by + tl;
      s.quadraticCurveTo((px + bx) / 2, Math.min(py, by) - 0.012, bx - 0.012, by);
      s.lineTo(tx, ty); s.lineTo(bx + 0.022, by + 0.004);
      px = bx + 0.022; py = by;
    }
    s.quadraticCurveTo(0.24, -0.02, 0.17, -0.07);
    s.quadraticCurveTo(0.02, -0.08, -0.12, -0.15); s.lineTo(-0.2, -0.13);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.008, bevelSegments: 2, curveSegments: 6 });
    const P = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) + 0.22) / 0.48, (P.getY(i) + 0.16) / 0.34);
    displace(geo, (v) => { v.z += (v.x * v.x) * 0.5 + v.y * 0.1 + (f3(v.x * 20, v.y * 20, v.z * 20, 5) - 0.5) * 0.008; });
    const burr = at(new THREE.TorusGeometry(0.03, 0.012, 6, 14), M(-0.2, -0.135, 0.012, Math.PI / 2, 0, 0.6));
    const at2 = antlerTex();
    return grp([geo, lam(at2)], [burr, lam(at2)]);
  },

  tuohiastia: (water = false) => {
    const V = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));
    const body = new THREE.LatheGeometry(V([[0.118, 0.0], [0.12, 0.05], [0.125, 0.12], [0.132, 0.2]]), 24);
    const g = grp([body, lam(birchBark('birchRove', true))], [body, lam(innerBark(), { side: THREE.BackSide })]);
    g.add(new THREE.Mesh(at(new THREE.CircleGeometry(0.118, 24), M(0, 0.008, 0, -Math.PI / 2)), lam(endGrain('endS', { r: 0, pal: PAL.heart }, [150, 112, 70], PAL.spruce))));
    g.add(new THREE.Mesh(at(new THREE.TorusGeometry(0.133, 0.009, 6, 32), M(0, 0.2, 0, Math.PI / 2)), lam(cordTex('cord', PAL.cord))));
    g.add(new THREE.Mesh(at(new THREE.TorusGeometry(0.12, 0.007, 6, 32), M(0, 0.01, 0, Math.PI / 2)), lam(cordTex('cord', PAL.cord))));
    if (water) g.add(new THREE.Mesh(at(new THREE.CircleGeometry(0.128, 24), M(0, 0.17, 0, -Math.PI / 2)), phong(waterTex(), { shininess: 120, specular: 0x99bbcc })));
    return g;
  },
  vesiastia: () => ITEM_MODELS.tuohiastia(true),
};

// Vadelma / lakka: nystyrät kupolin pinnalla (sisältä ontto kuin sormustin), lehdet alla
function berryCluster(key, pal, berries, dr, n, R0, sepals = false) {
  const mat = phong(drupe(key, pal), { shininess: 70, specular: 0x553333 });
  const g = new THREE.Group();
  for (const [bx, by, bz, s] of berries) {
    const list = [at(new THREE.SphereGeometry(R0 * 0.82 * s, 12, 8), M(bx, by, bz))];
    for (let i = 0; i < n; i++) {
      const h = 1 - (i / (n - 1)) * 1.55, r = Math.sqrt(Math.max(0, 1 - h * h)), a = i * 2.39996;
      list.push(at(new THREE.SphereGeometry(dr * s * (0.9 + H(i, 1, 3) * 0.25), 8, 6), M(bx + Math.cos(a) * r * R0 * s, by + h * R0 * 1.05 * s, bz + Math.sin(a) * r * R0 * s, 0, a, 0)));
    }
    g.add(new THREE.Mesh(merge(list), mat));
    if (sepals) {
      const lm = lam(leafTex(), { alphaTest: 0.5, side: THREE.DoubleSide });
      for (let k = 0; k < 5; k++) g.add(new THREE.Mesh(at(leafGeo(0.035, 0.06), M(bx + Math.cos(k * 1.257) * 0.03 * s, by - R0 * 0.75 * s, bz + Math.sin(k * 1.257) * 0.03 * s, -1.9, k * 1.257 + Math.PI / 2, 0)), lm));
    }
  }
  if (!sepals) {
    const lm = lam(leafTex(), { alphaTest: 0.5, side: THREE.DoubleSide });
    g.add(new THREE.Mesh(at(leafGeo(0.09, 0.15), M(0.0, -0.03, -0.06, -0.4, 0.2, 0.3)), lm));
  }
  return g;
}
