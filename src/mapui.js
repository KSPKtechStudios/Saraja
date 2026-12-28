// Kartan maasto vanhan kartan tyyliin: vesivärisävyt, rantojen musteviivat ja pienet piirretyt puut, tunturit ja aallot.
//
// Tutkittu maasto tulee map.js:n ruuduista (1,5 m / pikseli). Tässä se pienennetään näkymän taidepikseleihin, joka väri
// vaihdetaan rajatun paletin sävyyn ja lopputulos kerrotaan (multiply) paperin päälle, joten paperin syyt, taitteet ja
// tahrat näkyvät värin läpi. Kerros lasketaan näkymää suurempana ja uudelleen vasta, kun näkymä karkaa sen reunalta.
import { BIOME, WORLD_RADIUS } from './terrain.js';

// ruutujen paletti: biomi -> [tumma, keski, vaalea] (map.js maalaa ruudut näillä, minikartta käyttää samoja)
export const PAL = {
  deep: [[58, 84, 98], [70, 98, 110], [92, 120, 128]], mid: [[86, 116, 122], [100, 130, 134], [126, 152, 150]],
  shallow: [[120, 148, 144], [138, 164, 156], [164, 184, 168]],
  sand: [[188, 166, 116], [212, 192, 142], [230, 214, 168]], niitty: [[146, 150, 84], [172, 172, 102], [196, 192, 126]],
  havu: [[78, 98, 58], [104, 124, 74], [130, 146, 92]], aarni: [[58, 76, 46], [80, 98, 58], [104, 120, 72]],
  suo: [[132, 122, 76], [158, 148, 94], [182, 172, 118]], tunturi: [[134, 124, 106], [164, 152, 130], [190, 180, 158]],
  snow: [[196, 196, 190], [222, 220, 210], [240, 238, 228]], lehto: [[118, 142, 70], [146, 168, 92], [174, 192, 118]],
  ink: [58, 42, 26],
};
// samat sävyt sellaisina kuin ne näkyvät paperilla (vesi ensin)
const PAPER = [211, 179, 129];
const WASH = {
  deep: [[92, 114, 108], [102, 123, 114], [112, 131, 119]], mid: [[116, 135, 121], [125, 142, 124], [134, 148, 125]],
  shallow: [[146, 156, 126], [155, 161, 126], [164, 165, 126]],
  sand: [[194, 162, 110], [204, 172, 120], [211, 179, 129]], niitty: [[166, 150, 88], [178, 161, 98], [189, 170, 108]],
  havu: [[118, 118, 70], [132, 131, 78], [146, 142, 87]], aarni: [[94, 98, 60], [107, 110, 66], [120, 121, 73]],
  suo: [[148, 125, 80], [160, 137, 90], [172, 148, 100]], tunturi: [[158, 133, 98], [176, 149, 110], [192, 163, 120]],
  snow: [[192, 167, 126], [204, 175, 129], [211, 179, 129]], lehto: [[142, 141, 78], [155, 152, 87], [168, 163, 98]],
};
const KEYS = Object.keys(WASH), WATER = 9;                                 // kolme ensimmäistä ryhmää ovat vettä
const SRC = KEYS.flatMap((k) => PAL[k]), FILT = KEYS.flatMap((k) => WASH[k]).map((c) => c.map((v, i) => Math.min(255, Math.round(v / PAPER[i] * 255))));
let LUT = null;
function lut() {   // 15-bittinen väri -> lähin palettisävy
  if (LUT) return LUT;
  LUT = new Uint8Array(32768);
  for (let i = 0; i < 32768; i++) {
    const r = (i >> 10) * 8 + 4, g = ((i >> 5) & 31) * 8 + 4, b = (i & 31) * 8 + 4; let bd = 1e9;
    for (let j = 0; j < SRC.length; j++) { const s = SRC[j], d = (r - s[0]) ** 2 + (g - s[1]) ** 2 * 1.3 + (b - s[2]) ** 2; if (d < bd) { bd = d; LUT[i] = j; } }
  }
  return LUT;
}

// ---------- musteella piirretyt merkit (k = viiva, g = varjopuoli, o = paperin väri) ----------
const INKS = { k: '#6b4a30', g: '#b9a37a', o: '#fff6e2' }, GREEN = { k: '#4a4630', g: '#7f9266', o: '#bccb95' };
const DRAW = {
  kuusi: [['...k...', '...k...', '..kgk..', '..kgk..', '.kogkk.', '..kgk..', '.koggk.', 'koggkkk', '...k...'], ['..k..', '..k..', '.kgk.', '.kgk.', 'koggk', 'kkkkk', '..k..'], ['...k...', '..kgk..', '..kgk..', '.kogkk.', '..kgk..', 'kogggkk', '.kkkkk.', '...k...']],
  aarni: [['....k....', '....k....', '...kgk...', '..kogkk..', '...kgk...', '..kogkk..', '.koggkkk.', '..kogkk..', '.koggkkk.', 'kogggkkkk', '....k....', '....k....'], ['...k...', '...k...', '..kgk..', '.kogkk.', '..kgk..', '.kogkk.', 'kogggkk', '.kogkk.', 'kogggkk', '...k...']],
  koivu: [['..kkk..', '.koogk.', 'kooggkk', 'koogggk', '.kggkk.', '..kkk..', '...k...', '...k...'], ['.kkk.', 'koogk', 'kogkk', '.kkk.', '..k..', '..k..']],
  manty: [['..kkk..', '.kogkk.', 'kogggkk', '.kkkkk.', '...k...', '..kk...', '...k...', '...k...'], ['.kkk..', 'kogkk.', '.kkkkk', '..k...', '..k...', '..k...']],
  vaara: [['....kkkkk.....', '..kkooogkkk...', '.kooooogggkkk.', 'koook.ooggk.gk', '..k.k...k.k.kk'], ['...kkkk...', '.kkoogkkk.', 'koooogggkk', '.k.k..k.kk']],
  tunturi: [['......kk.......', '....kkogk......', '...kooogkk.....', '..koooogggk....', '.koooooggkgkk..', 'kooooooggggkgk.', '.........k.k.kk'], ['....kk.....', '..kkogk....', '.kooogkgk..', 'koooogggkgk', '......k.k.k']],
  suo: [['.k.k.k..', '..kkk...', '........', 'kkk.kkkk'], ['..k.k..', '...k...', 'kkkkkkk']],
  niitty: [['k.k.k', '.kkk.'], ['k..k', '.kk.']],
  aalto: [['.kk...kk...', 'k..k.k..k.k', '....k....k.'], ['.kk...', 'k..k.k', '....k.']],
};
const SPR = {};
const sprites = (k) => (SPR[k] ||= DRAW[k].map((rows) => {
  const c = document.createElement('canvas'); c.width = Math.max(...rows.map((r) => r.length)); c.height = rows.length;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (INKS[ch]) { g.fillStyle = k === 'aalto' ? '#8b978c' : k === 'koivu' && ch !== 'k' ? { g: '#a5b06c', o: '#d6dc9e' }[ch] : (k === 'kuusi' || k === 'aarni' || k === 'manty' ? GREEN : INKS)[ch]; g.fillRect(x, y, 1, 1); } }));
  return c;
}));
const rnd = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 974711) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export class InkLayer {
  constructor(map) { this.map = map; this.c = document.createElement('canvas'); this.g = this.c.getContext('2d', { willReadFrequently: true }); this.sym = new Map(); this.m = 0; }

  // varmistaa, että kerros kattaa näkymän: (ax, az) = vasen yläkulma taidepikseleinä maailman origosta, m = metriä / taidepikseli
  ensure(ax, az, aw, ah, m, dirty) {
    const now = performance.now(), M = 72;
    const inside = this.m === m && ax >= this.x && az >= this.z && ax + aw <= this.x + this.c.width && az + ah <= this.z + this.c.height;
    if (inside && !(dirty && now - this.at > 500) && !(this.more && now - this.at > 30)) return false;
    if (inside && this.more && !dirty) { this.symbols(m); this.at = now; return false; }
    this.m = m; this.x = ax - M; this.z = az - M; this.at = now;
    if (this.c.width !== aw + M * 2 || this.c.height !== ah + M * 2) { this.c.width = aw + M * 2; this.c.height = ah + M * 2; }
    this.paint(m); this.symbols(m);
    return true;
  }

  paint(m) {
    const { g, c } = this, map = this.map, w = c.width, h = c.height, side = map.tileSide, nt = map.tileCount;
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    map.koko?.piirra(g, this.x, this.z, w, h, m);
    map.tiles.forEach((T, t) => {
      if (!T) return;
      const X = ((t % nt) * side - WORLD_RADIUS) / m - this.x, Z = (((t / nt) | 0) * side - WORLD_RADIUS) / m - this.z, s = side / m;
      if (X > w || Z > h || X + s < 0 || Z + s < 0) return;
      const x0 = Math.round(X), y0 = Math.round(Z); g.drawImage(T.cv, x0, y0, Math.round(X + s) - x0, Math.round(Z + s) - y0);
    });
    const im = g.getImageData(0, 0, w, h), d = im.data, L = lut(), n = w * h, D = this.D?.length === n ? this.D : (this.D = new Uint8Array(n));
    // D: 255 = ei tutkittu, 0 = maa, muuten etäisyys rannasta (vesi)
    for (let i = 0, o = 0; i < n; i++, o += 4) {
      const a = d[o + 3];
      if (a < 64) { d[o + 3] = 0; D[i] = 255; continue; }
      const k = L[((d[o] >> 3) << 10) | ((d[o + 1] >> 3) << 5) | (d[o + 2] >> 3)], c3 = FILT[k];
      D[i] = k < WATER ? 200 : 0;
      if (a < 150) { const f = a < 104 ? 0.34 : 0.68; d[o] = 255 - (255 - c3[0]) * f; d[o + 1] = 255 - (255 - c3[1]) * f; d[o + 2] = 255 - (255 - c3[2]) * f; } else { d[o] = c3[0]; d[o + 1] = c3[1]; d[o + 2] = c3[2]; }
      d[o + 3] = 255;
    }
    const lo = (v, i) => (D[i] < 200 && D[i] + 1 < v ? D[i] + 1 : v);
    for (let y = 1, i = w + 1; y < h; y++, i++) for (let x = 1; x < w; x++, i++) if (D[i] === 200) D[i] = lo(lo(200, i - 1), i - w);
    for (let y = h - 2; y >= 0; y--) for (let x = w - 2, i = y * w + x; x >= 0; x--, i--) if (D[i] && D[i] <= 200) D[i] = lo(lo(D[i], i + 1), i + w);
    // rantaviiva musteella ja vedessä kaksi himmenevää viivaa rannan suuntaisesti
    const dim = (o, r, gg, b) => { d[o] *= r; d[o + 1] *= gg; d[o + 2] *= b; };
    for (let i = 0, o = 0; i < n; i++, o += 4) {
      const v = D[i]; if (v === 0 || v > 7) continue;
      if (v === 1) { d[o] = 112; d[o + 1] = 82; d[o + 2] = 62; } else if (v === 4) dim(o, 0.8, 0.82, 0.86); else if (v === 7) dim(o, 0.89, 0.9, 0.92);
    }
    g.putImageData(im, 0, 0);
  }

  // merkit maailman ruudukossa, jonka väli kaksinkertaistuu kauemmas zoomatessa; tyyppi lasketaan kerran ja muistetaan
  symbols(m) {
    const { g, c } = this, map = this.map, T = map.g.world.terrain; let k = 0; while (8 * 2 ** k / m < 9) k++;
    const cell = 8 * 2 ** k, t0 = performance.now(); this.more = false; if (!T) return;
    if (this.sym.size > 60000) this.sym.clear();
    const x0 = Math.floor(this.x * m / cell), x1 = Math.ceil((this.x + c.width) * m / cell), z0 = Math.floor(this.z * m / cell), z1 = Math.ceil((this.z + c.height) * m / cell);
    for (let gz = z0; gz <= z1; gz++) for (let gx = x0; gx <= x1; gx++) {
      const x = (gx + 0.5 + (rnd(gx, gz, k) - 0.5) * 0.7) * cell, z = (gz + 0.5 + (rnd(gx, gz, k + 9) - 0.5) * 0.6) * cell;
      if (map.fogAt(x, z) < 190) continue;
      const id = ((gx + 4096) * 8192 + gz + 4096) * 16 + k; let s = this.sym.get(id);
      if (s === undefined) {
        if (performance.now() - t0 > 6) { this.more = true; continue; }
        s = this.kind(T, x, z, gx, gz, k); this.sym.set(id, s);
      }
      if (!s) continue;
      const v = sprites(s), q = v[Math.floor(rnd(gx, gz, k + 31) * v.length)];
      g.drawImage(q, Math.round(x / m - this.x - q.width / 2), Math.round(z / m - this.z - q.height));
    }
  }
  kind(T, x, z, gx, gz, k) {
    const h = T.height(x, z), r = rnd(gx, gz, k + 57);
    if (h < -3) return r < 0.09 ? 'aalto' : null;
    if (h < 0.8) return null;
    switch (T.biome(x, z, h)) {
      case BIOME.HAVU: return r < 0.72 ? 'kuusi' : null;
      case BIOME.AARNI: return r < 0.85 ? (r < 0.66 ? 'aarni' : 'kuusi') : null;
      case BIOME.LEHTO: return r < 0.55 ? 'koivu' : null;
      case BIOME.VAARA: return r < 0.42 ? 'manty' : r < 0.58 ? 'vaara' : null;
      case BIOME.TUNTURI: return r < 0.34 ? 'tunturi' : null;
      case BIOME.SUO: return r < 0.4 ? 'suo' : null;
      case BIOME.NIITTY: return r < 0.18 ? 'niitty' : null;
      default: return null;
    }
  }
}

// Kuvan venytys taidepikseleinä: reunat säilyvät, keskiosaa toistetaan peilaten (tai leikataan) haluttuun kokoon.
export function stretch(img, W, H) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const S = new Uint32Array(g.getImageData(0, 0, img.width, img.height).data.buffer);
  const axis = (n, s) => Int32Array.from({ length: n }, (_, i) => {
    if (n <= s) return i < n / 2 ? i : s - n + i;
    const a = s >> 1; if (i < a) return i; if (i >= n - (s - a)) return s - (n - i);
    const p = s >> 1, t = (i - a + (p >> 1)) % (2 * p); return (s >> 2) + (t < p ? t : 2 * p - 1 - t);
  });
  const X = axis(W, img.width), Y = axis(H, img.height), out = new ImageData(W, H), O = new Uint32Array(out.data.buffer);
  for (let y = 0, i = 0; y < H; y++) { const r = Y[y] * img.width; for (let x = 0; x < W; x++, i++) O[i] = S[r + X[x]]; }
  c.width = W; c.height = H; g.putImageData(out, 0, 0);
  return c;
}
