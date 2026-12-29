// Kartta (M): vanha paperikäärö, jolle maasto on piirretty musteella ja vesivärillä.
//
// Tutkittu alue lasketaan 1,5 m pikseleinä ruutuihin (myös minikartta käyttää niitä): biomien sävyt ja rinnevarjostus
// luoteesta. Karttanäkymä muuttaa ruudut vesivärisävyiksi, piirtää rantaviivat ja pienet puut ja tunturit (mapui.js) ja
// kertoo värin paperin päälle taidepikseleinä. Alue piirtyy sitä mukaa kuin pelaaja kulkee.
//
// Tuntematon alue on paljasta paperia ilman merkintöjä. Pelaaja on pieni nuoli katseen suuntaan.
//
// Omat karttamerkit: oikea napsautus, kaksoisnapsautus tai pitkä painallus luo merkin. Merkille valitaan muoto
// (10 riimua), väri (valmiit tai oma värivalitsin) ja nimi. Merkit näkyvät kartalla nimineen.
import { vihje } from './nappaimet.js';
import { BIOME, BIOME_NAMES, WORLD_RADIUS } from './terrain.js';
import { artSprite, ART_SIZE, compassRose } from './mapart.js';
import { installSkin, onSkin, fitUnit, skinVars, dprOf, blit, IMG, K, keyRow, keyCap, ikkuna, nappi } from './uiskin.js';
import { rivi } from './valikko/rivi.js';
import { PAL, InkLayer, stretch } from './mapui.js';
import { KokoKartta } from './kokokartta.js';

const CELL = 6;                                    // m / kartan solu
const N = Math.ceil(WORLD_RADIUS * 2 / CELL);      // 2000 x 2000 solua
const REVEAL = 104;                                // näkösäde (m): koko minikartta (75 m) paljastuu aina, reunan häivytys sen ulkopuolella
export const SUB = 4, FCELL = CELL / SUB, TILE = 500;                           // piirtotarkkuus 1,5 m, 500 px ruuduissa
const FX = N * SUB, NT = Math.ceil(FX / TILE);
const CLOSE_T = 0.3;                               // sulkemisanimaation kesto (s)
const OLD_CELL = 12, OLD_N = Math.ceil(WORLD_RADIUS * 2 / OLD_CELL);

// ---------- karttamerkit: pikselikuvat (x = täyttö merkin värillä, k = muste, w = kiilto) ----------
const MARKS = {
  koti: ['.....k.....', '....kxk....', '...kxxxk...', '..kxxxxxk..', '.kxxxxxxxk.', 'kkxxxxxxxkk', '.kxxkkkxxk.', '.kxxkwkxxk.', '.kxxk.kxxk.', '.kkkkkkkkk.'],
  risti: ['kk.......kk', 'kxk.....kxk', '.kxk...kxk.', '..kxk.kxk..', '...kxkxk...', '....kxk....', '...kxkxk...', '..kxk.kxk..', '.kxk...kxk.', 'kxk.....kxk', 'kk.......kk'],
  pallo: ['...kkkkk...', '..kxxxxxk..', '.kxwwxxxxk.', 'kxxwxxxxxxk', 'kxxxxxxxxxk', 'kxxxxxxxxxk', 'kxxxxxxxxxk', '.kxxxxxxxk.', '..kxxxxxk..', '...kkkkk...'],
  kolmio: ['.....k.....', '....kxk....', '....kxk....', '...kxxxk...', '...kxwxk...', '..kxxxxxk..', '..kxxxxxk..', '.kxxxxxxxk.', '.kxxxxxxxk.', 'kkkkkkkkkkk'],
  tahti: ['.....k.....', '....kxk....', '....kxk....', 'kkkkkxkkkkk', '.kxxxwxxxk.', '..kxxxxxk..', '..kxxxxxk..', '.kxxkkkxxk.', '.kxk...kxk.', 'kk.......kk'],
  lippu: ['.kk........', '.kxkk......', '.kxxxkk....', '.kxwxxxkk..', '.kxxxxkk...', '.kxxkk.....', '.kkk.......', '.k.........', '.k.........', 'kkk........'],
  kallo: ['..kkkkkkk..', '.kxxxxxxxk.', 'kxxwxxxxxxk', 'kxkkxxxkkxk', 'kxkkxxxkkxk', 'kxxxxkxxxxk', '.kxxxxxxxk.', '..kxkxkxk..', '..kkkkkkk..'],
  puu: ['...kkkkk...', '..kxxwxxk..', '.kxxwxxxxk.', '.kxxxxxxxk.', '.kxxxxxxxk.', '..kxxxxxk..', '...kkkkk...', '.....k.....', '.....k.....', '....kkk....'],
  nuotio: ['.....k.....', '....kxk....', '...kxxk....', '...kxxxk...', '..kxxwxxk..', '..kxwwwxk..', '...kxwxk...', '.kkkkkkkkk.', '..k.k.k.k..'],
  luola: ['...kkkkk...', '..kxxxxxk..', '.kxxkkkxxk.', '.kxk...kxk.', 'kxxk...kxxk', 'kxk.....kxk', 'kxk.....kxk', 'kkk.....kkk'],
};
export const MARK_TYPES = Object.keys(MARKS);
const MARK_NAMES = { koti: 'Koti (othala)', risti: 'Risti (gebo)', pallo: 'Aurinko', kolmio: 'Kolmio', tahti: 'Tähti (hagal)', lippu: 'Suunta (tiwaz)', kallo: 'Vaara (thurisaz)', puu: 'Puu (algiz)', nuotio: 'Tuli (kenaz)', luola: 'Luola (uruz)' };
export const MARK_COLORS = ['#c0392b', '#e07b2a', '#e3b53b', '#5e9b3a', '#2f8a86', '#3a63a8', '#7b4aa0', '#e8e0cc', '#2a221a', '#8a5a32'];
const OLD_TYPES = { ympyra: 'pallo', talo: 'koti' };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hash2 = (x, y) => { let h = (x * 374761393 + y * 668265263) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// tutkitun alueen reuna: väri on imeytynyt paperiin epätasaisesti kuin vesiväri, ei tasaisena ympyränä
const vnoise2 = (x, y, f) => {
  const X = x / f, Y = y / f, a = Math.floor(X), b = Math.floor(Y), u = X - a, v = Y - b, sm = (t) => t * t * (3 - 2 * t), U = sm(u), V = sm(v);
  return (hash2(a, b) * (1 - U) + hash2(a + 1, b) * U) * (1 - V) + (hash2(a, b + 1) * (1 - U) + hash2(a + 1, b + 1) * U) * V;
};
function washEdge(al, x, z) {
  if (al >= 255) return 255;
  const n = vnoise2(x, z, 13) * 0.6 + vnoise2(x, z, 5) * 0.3 + hash2(x, z) * 0.1;
  const t = Math.max(0, Math.min(1, (al / 255 * 1.5 - n) / 0.55));
  return Math.round(t * t * (3 - 2 * t) * 255);
}

function sprite(rows, col) {
  const h = rows.length, w = Math.max(...rows.map((r) => r.length)), c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = col(ch); g.fillRect(x, y, 1, 1); } }));
  return c;
}
// Karttamerkit muinaisina riimuina ja symboleina, kaiverrettuina ja himmeinä (väri sekoitetaan musteeseen).
// Viivat yksikköruudussa [-1, 1]; 'c' = ympyrä [cx, cy, r], 'd' = täytetty piste.
const GLYPHS = {
  koti: [[[0, -0.95], [0.62, -0.3], [-0.6, 0.92]], [[0, -0.95], [-0.62, -0.3], [0.6, 0.92]]],          // othala: kotitila, perintö
  risti: [[[-0.72, -0.92], [0.72, 0.92]], [[0.72, -0.92], [-0.72, 0.92]]],                              // gebo
  pallo: [['c', 0, 0, 0.72], ['d', 0, 0, 0.2]],                                                          // aurinkopyörä
  kolmio: [[[0, -0.9], [0.82, 0.7], [-0.82, 0.7], [0, -0.9]], [[0, -0.25], [0.3, 0.38], [-0.3, 0.38], [0, -0.25]]],
  tahti: [[[0, -0.95], [0, 0.95]], [[-0.62, -0.5], [0.62, 0.5]], [[0.62, -0.5], [-0.62, 0.5]]],         // hagal
  lippu: [[[0, -0.92], [0, 0.95]], [[-0.62, -0.32], [0, -0.92], [0.62, -0.32]]],                         // tiwaz
  kallo: [[[-0.35, -0.95], [-0.35, 0.95]], [[-0.35, -0.5], [0.45, 0], [-0.35, 0.5]]],                    // thurisaz: vaara
  puu: [[[0, -0.95], [0, 0.95]], [[-0.62, -0.92], [0, -0.25], [0.62, -0.92]]],                           // algiz: suoja, puu
  nuotio: [[[0.45, -0.75], [-0.4, 0], [0.45, 0.75]]],                                                    // kenaz: tuli
  luola: [[[-0.55, 0.92], [-0.55, -0.92], [0.55, -0.4], [0.55, 0.92]]],                                 // uruz
};
const INK = [44, 32, 20];
function mute(color, k = 0.35) {
  const n = parseInt((color || '#888').slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  if (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 < 60) return 'rgb(92,78,62)';   // musta kaiverrus näkyy myös tummalla pohjalla
  return `rgb(${c.map((v, i) => Math.round(v + (INK[i] - v) * k)).join(',')})`;
}
function glyphPath(g, type, x, y, R) {
  g.beginPath();
  for (const st of GLYPHS[type] || GLYPHS.risti) {
    if (st[0] === 'c') { g.moveTo(x + (st[1] + st[3]) * R, y + st[2] * R); g.arc(x + st[1] * R, y + st[2] * R, st[3] * R, 0, Math.PI * 2); continue; }
    if (st[0] === 'd') continue;
    st.forEach(([u, v], i) => (i ? g.lineTo(x + u * R, y + v * R) : g.moveTo(x + u * R, y + v * R)));
  }
}
// px = koko (2 = normaali). Varjoviiva tummana, päälle värillinen kaiverrus; himmeä eikä hypi silmille.
export function drawMark(g, type, color, x, y, px = 2, light = false) {   // light = tummalla pohjalla (valitsin)
  const R = px * 4.6, lw = Math.max(1.6, px * 1.15), col = light ? color : mute(color);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.globalAlpha = 0.5; g.strokeStyle = 'rgba(30,20,10,.9)'; g.lineWidth = lw + 2.2; glyphPath(g, type, x + 0.6, y + 0.8, R); g.stroke();
  g.globalAlpha = 0.88; g.strokeStyle = light && parseInt(color.slice(1, 3), 16) < 70 && parseInt(color.slice(3, 5), 16) < 70 ? '#7d6c58' : col; g.lineWidth = lw; glyphPath(g, type, x, y, R); g.stroke();
  for (const st of GLYPHS[type] || []) if (st[0] === 'd') { g.fillStyle = col; g.beginPath(); g.arc(x + st[1] * R, y + st[2] * R, st[3] * R + lw * 0.3, 0, Math.PI * 2); g.fill(); }
  g.restore();
}

export class GameMap {
  constructor(game) {
    this.g = game;
    this.fog = new Uint8Array(N * N);
    this.tiles = new Array(NT * NT).fill(null);   // luodaan vasta, kun ruudulla on jotain tutkittua
    this.markers = [];
    this.open = false;
    this.view = { x: 0, z: 0, zoom: 1.2 };   // keskipiste maailmassa, CSS-pikseliä / m
    this.revealT = 0;
    this.queue = [];                          // ladatut mutta vielä piirtämättömät solut
    this.tileSide = TILE * FCELL; this.tileCount = NT;
    this.build();
  }

  // ---------- tallennus: sumu RLE:nä omaan avaimeensa (maailman siemenen mukaan), merkit pelitallennukseen ----------
  key() { return (this.g.world.gen === 1 ? 'saraja-kartta2-' : 'saraja-kartta3-') + this.g.world.seed; }   // sama siemen, eri generaattori = eri kartta
  load(markers) {
    this.markers = Array.isArray(markers) ? markers.filter((m) => m && isFinite(m.x)).map((m) => ({ ...m, type: OLD_TYPES[m.type] || (MARKS[m.type] ? m.type : 'risti') })) : [];
    this.fog.fill(0); this.tiles.fill(null); this.queue = []; if (this.koko) this.koko = new KokoKartta(this);
    const decode = (s, len, put) => {
      const b = atob(s); let i = 0, o = 0;
      while (i + 2 < b.length && o < len) {
        const v = b.charCodeAt(i), n = b.charCodeAt(i + 1) | (b.charCodeAt(i + 2) << 8); i += 3;
        if (v) for (let k = 0; k < n && o + k < len; k++) put(o + k, v);
        o += n;
      }
    };
    try {
      const s = localStorage.getItem(this.key());
      if (s) decode(s, N * N, (k, v) => { this.fog[k] = v; });
      else {
        // vanha 12 m kartta: jokainen solu neljäksi uudeksi
        const old = this.g.world.gen === 1 && localStorage.getItem('saraja-kartta-' + this.g.world.seed);
        if (old) decode(old, OLD_N * OLD_N, (k, v) => {
          const x = (k % OLD_N) * 2, z = ((k / OLD_N) | 0) * 2;
          for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (x + dx < N && z + dz < N) this.fog[(z + dz) * N + x + dx] = v;
        });
      }
    } catch { /* vanha tai rikkinäinen kartta */ }
    // piirretään vähitellen (lähimmät ensin), ettei lataus pysähdy
    const p = this.g.player?.pos || { x: 0, z: 0 }, pcx = (p.x + WORLD_RADIUS) / CELL, pcz = (p.z + WORLD_RADIUS) / CELL;
    for (let k = 0; k < this.fog.length; k++) if (this.fog[k]) this.queue.push(k);
    this.queue.sort((a, b) => ((b % N - pcx) ** 2 + ((b / N | 0) - pcz) ** 2) - ((a % N - pcx) ** 2 + ((a / N | 0) - pcz) ** 2));
  }
  // kehittäjätyökalut: koko maailma näkyviin tai takaisin omiin löytöihin
  naytaKoko(on) { this.koko = on ? new KokoKartta(this) : null; this.inkDirty = true; }
  tile(t) {
    if (!this.tiles[t]) { const cv = document.createElement('canvas'); cv.width = cv.height = TILE; const ctx = cv.getContext('2d'); this.tiles[t] = { cv, ctx, data: ctx.createImageData(TILE, TILE), dirty: false }; }
    return this.tiles[t];
  }
  // solun (6 m) SUB x SUB piirtopikseliä: [ruutu, indeksi]
  *fine(k) {
    const ix = (k % N) * SUB, iz = ((k / N) | 0) * SUB;
    for (let b = 0; b < SUB; b++) for (let a = 0; a < SUB; a++) {
      const x = ix + a, z = iz + b, T = this.tile(((z / TILE) | 0) * NT + ((x / TILE) | 0));
      yield [T, ((z % TILE) * TILE + (x % TILE)) * 4, x, z];
    }
  }
  setAlpha(k, al) { for (const [T, o, x, z] of this.fine(k)) { T.data.data[o + 3] = washEdge(al, x, z); T.dirty = true; } }
  saveFog() {
    const f = this.fog; let s = '', i = 0;
    const parts = [];
    while (i < f.length) {
      const v = f[i]; let n = 1;
      while (i + n < f.length && f[i + n] === v && n < 65535) n++;
      s += String.fromCharCode(v, n & 255, n >> 8); i += n;
      if (s.length > 30000) { parts.push(s); s = ''; }
    }
    parts.push(s);
    try { localStorage.setItem(this.key(), btoa(parts.join(''))); } catch { /* tila täynnä */ }
  }

  // ---------- paljastaminen ja solujen värit ----------
  update(dt, pos) {
    // jonossa olevat solut: 2-4 ms kuvaa kohden, lähimmät ensin
    if (this.queue.length) {
      const t0 = performance.now();
      while (this.queue.length && performance.now() - t0 < (this.queue.length > 150 ? 4 : 2)) for (let i = 0; i < 3 && this.queue.length; i++) this.paintCell(this.queue.pop());
    }
    this.revealT -= dt;
    if (this.revealT > 0) return;
    this.revealT = 0.3;
    const cx = Math.floor((pos.x + WORLD_RADIUS) / CELL), cz = Math.floor((pos.z + WORLD_RADIUS) / CELL), r = Math.ceil(REVEAL / CELL);
    let any = false; const fresh = [];
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const x = cx + i, z = cz + j;
      const dd = Math.sqrt(i * i + j * j);
      if (x < 0 || z < 0 || x >= N || z >= N || dd > r) continue;
      const k = z * N + x, al = Math.round(Math.max(0.02, Math.min(1, (r - dd) / 4.6)) * 255);   // reuna häipyy
      if (this.fog[k] >= al) continue;
      const first = !this.fog[k];
      this.fog[k] = al; if (first) fresh.push([dd, k]); else this.setAlpha(k, al); any = true;
    }
    for (const [, k] of fresh.sort((a, b) => b[0] - a[0])) this.queue.push(k);
    if (any) { this.saveT = (this.saveT || 0) + 1; if (this.saveT > 30) { this.saveT = 0; this.saveFog(); } }
  }

  paintCell(k) {
    const T = this.g.world.terrain, al = this.fog[k] || 255;
    const ix = (k % N) * SUB, iz = ((k / N) | 0) * SUB, S1 = SUB + 1;
    // korkeudet (SUB+1)^2 pisteessä (solun pikselit ja niiden itä- ja eteläpuoli)
    const H = [];
    for (let b = 0; b < S1; b++) for (let a = 0; a < S1; a++) H.push(T.height((ix + a + 0.5) * FCELL - WORLD_RADIUS, (iz + b + 0.5) * FCELL - WORLD_RADIUS));
    for (const [Tl, o, fx, fz] of this.fine(k)) {
      const a = fx - ix, b = fz - iz, h = H[b * S1 + a], hE = H[b * S1 + a + 1], hS = H[(b + 1) * S1 + a];
      const x = (fx + 0.5) * FCELL - WORLD_RADIUS, z = (fz + 0.5) * FCELL - WORLD_RADIUS;
      const c = this.cellColor(T, x, z, h, hE, hS, fx, fz), d = Tl.data.data;
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = washEdge(al, fx, fz);
      Tl.dirty = true;
    }
  }
  // Maalauksellinen maasto: liukuva rinnevalo paletin tummasta vaaleaan, hiukan kohinaa ja vain hienovarainen
  // Bayer-porrastus (8 sävyporrasta), joten pinta näyttää maalatulta mutta pikselin tuntu säilyy lähelle zoomattaessa.
  cellColor(T, x, z, h, hE, hS, ix, iz) {
    const bay = (BAYER[(iz & 3) * 4 + (ix & 3)] + 0.5) / 16 - 0.5, rnd = hash2(ix, iz);
    const lerp3 = (P, t) => { t = Math.max(0, Math.min(2, t * 2)); const i = Math.min(1, t | 0), f = t - i; return [0, 1, 2].map((q) => P[i][q] + (P[i + 1][q] - P[i][q]) * f); };
    let c;
    const sh = Math.max(-1, Math.min(1, ((h - hE) + (h - hS)) * 0.55));   // valo luoteesta
    if (h < 0) {
      const dep = -h, t = Math.min(1, dep / 12);
      const A = lerp3(PAL.shallow, 0.7 - t * 0.4), B = lerp3(PAL.deep, 0.55 - t * 0.35), m = Math.min(1, Math.max(0, (dep - 1.5) / 7));
      c = A.map((v, q) => v + (B[q] - v) * m);
      const wv = Math.sin(x * 0.06 + Math.sin(z * 0.045) * 2.2) * Math.sin(z * 0.08 - x * 0.02);   // hento aaltokuvio
      const k = 1 + wv * 0.035 * Math.min(1, dep / 3) + (rnd - 0.5) * 0.025;
      c = c.map((v) => v * k);
    } else {
      const b = T.biome(x, z, h);
      const pal = b === BIOME.RANTA ? PAL.sand : b === BIOME.NIITTY ? PAL.niitty : b === BIOME.HAVU ? PAL.havu : b === BIOME.AARNI ? PAL.aarni
        : b === BIOME.SUO ? PAL.suo : b === BIOME.TUNTURI ? (h > 46 ? PAL.snow : PAL.tunturi) : b === BIOME.LEHTO ? PAL.lehto : b === BIOME.VAARA ? PAL.tunturi : PAL.niitty;
      const n = hash2(ix >> 3, iz >> 3) * 0.5 + hash2(ix >> 2, iz >> 2) * 0.3 + hash2(ix >> 1, iz >> 1) * 0.12 + rnd * 0.08;
      let t = 0.5 + sh * 0.42 + (n - 0.5) * 0.16;
      // metsän latvukset pehmeinä tummina täplinä, joiden luoteisreuna saa valon
      // (6 m latvus = 4 x 4 pikseliä: kulmat jäävät pois, joten latvus on pyöreä)
      const tr = hash2(ix >> 2, iz >> 2), lx = ix & 3, lz = iz & 3, corner = (lx === 0 || lx === 3) && (lz === 0 || lz === 3);
      if (!corner && ((b === BIOME.HAVU && tr < 0.32) || (b === BIOME.AARNI && tr < 0.5) || (b === BIOME.LEHTO && tr < 0.22) || (b === BIOME.VAARA && tr < 0.2))) t -= (lx + lz <= 2) ? 0.07 : 0.24;
      else if (b === BIOME.SUO && rnd < 0.1) t += 0.18;
      c = lerp3(pal, t);
    }
    // hienovarainen porrastus: 8 tasoa / kanava
    c = c.map((v) => Math.round((v + bay * 9) / 9) * 9);
    const shore = (h < 0) !== (hE < 0) || (h < 0) !== (hS < 0);
    const contour = h > 0 && (Math.floor(h / 8) !== Math.floor(hE / 8) || Math.floor(h / 8) !== Math.floor(hS / 8));
    const ink = shore ? 0.62 : contour ? 0.14 : 0;
    return [0, 1, 2].map((q) => Math.max(0, Math.min(255, c[q] * (1 - ink) + PAL.ink[q] * ink)));
  }

  // ---------- käyttöliittymä ----------
  build() {
    const root = this.root = document.createElement('div');
    root.id = 'map'; root.className = 'ui vp hidden';
    const ic = (d) => `<svg viewBox="0 0 16 16"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" shape-rendering="crispEdges"/></svg>`;
    root.innerHTML = `<div class="mshade"></div><canvas class="mc"></canvas><canvas class="mrod"></canvas><canvas class="mrod"></canvas>
      <div class="mbtns"><button data-a="in" title="Lähemmäs">${ic('M8 3v10M3 8h10')}</button><button data-a="out" title="Kauemmas">${ic('M3 8h10')}</button><button data-a="me" title="Keskitä itseesi">${ic('M8 1v4M8 11v4M1 8h4M11 8h4M7 8h2')}</button></div>
      <div class="mcoord"></div><div class="mbiomi"></div>
      <div class="ali"></div><div class="keys">${keyRow([['Siirrä', 'LMB'], ['Zoomaa', 'WHEEL'], ['Uusi merkki', 'RMB']])}</div>
      <div class="osa mpop hidden"><div class="ots"><span>Karttamerkki</span></div><input class="mname" maxlength="24" placeholder="Anna merkille nimi">
        <div class="mtypes">${MARK_TYPES.map((t) => `<button class="kolo" data-t="${t}" title="${MARK_NAMES[t]}"><canvas></canvas></button>`).join('')}</div>
        <div class="mcols">${MARK_COLORS.map((c) => `<button data-c="${c}" style="background:${c}"></button>`).join('')}<label class="mcustom" title="Oma väri"><input type="color" value="#c0392b"><span>+</span></label></div>
        <div class="macts"><button class="toim" data-x="save">Tallenna</button><button class="toim" data-x="del">Poista</button><button class="toim" data-x="cancel">Peru</button></div></div>`;
    installSkin();
    document.body.appendChild(root);
    this.cv = root.querySelector('.mc'); this.c2 = this.cv.getContext('2d');
    this.pop = root.querySelector('.mpop'); this.rods = [...root.querySelectorAll('.mrod')]; this.shade = root.querySelector('.mshade');
    this.coord = root.querySelector('.mcoord'); this.biomiEl = root.querySelector('.mbiomi'); this.keysEl = root.querySelector('.keys'); 
    const napit = this.napit = document.createElement('span'); napit.className = 'nappain';
    this.xbtn = rivi('Sulje', { aja: () => this.g.toggleMap(false), perassa: napit }); root.querySelector('.ali').append(this.xbtn); this.btns = root.querySelector('.mbtns');
    addEventListener('resize', () => { if (this.open) this.resize(); });
    this.paper = this.makePaper(); this.ink = new InkLayer(this); this.art_ = document.createElement('canvas'); this.up = document.createElement('canvas');
    onSkin(() => { if (this.open) this.resize(); });
    root.querySelectorAll('.mbtns button').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.a;
      if (a === 'in') this.zoomAt(this.R.w / 2, this.R.h / 2, 1.5);
      if (a === 'out') this.zoomAt(this.R.w / 2, this.R.h / 2, 1 / 1.5);
      if (a === 'me') { const p = this.g.player.pos; this.view.x = p.x; this.view.z = p.z; }
      this.g.sfx.uiSound('klikkaus', 0.18);
    }));
    // panorointi ja zoomaus (hiiri ja kosketus)
    const pts = new Map();
    let last = null, pinch = null, moved = 0, longT = null;
    this.cv.addEventListener('pointerdown', (e) => {
      if (!this.pop.classList.contains('hidden')) return;
      this.cv.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: (e.clientX - this.R.x), y: (e.clientY - this.R.y) });
      moved = 0;
      if (e.button === 2) { this.markerAt((e.clientX - this.R.x), (e.clientY - this.R.y)); return; }
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: this.view.zoom }; clearTimeout(longT); }
      else {
        last = { x: (e.clientX - this.R.x), y: (e.clientY - this.R.y) };
        if (e.pointerType !== 'mouse') longT = setTimeout(() => { if (moved < 8) this.markerAt((e.clientX - this.R.x), (e.clientY - this.R.y)); }, 650);
      }
    });
    this.cv.addEventListener('pointermove', (e) => {
      this.mouse = { x: (e.clientX - this.R.x), y: (e.clientY - this.R.y) };
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: (e.clientX - this.R.x), y: (e.clientY - this.R.y) });
      if (pinch && pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        this.view.zoom = Math.min(3, Math.max(0.04, pinch.z * d / Math.max(10, pinch.d)));
        return;
      }
      if (!last) return;
      const dx = (e.clientX - this.R.x) - last.x, dy = (e.clientY - this.R.y) - last.y; moved += Math.abs(dx) + Math.abs(dy);
      this.view.x -= dx / this.view.zoom; this.view.z -= dy / this.view.zoom;
      last = { x: (e.clientX - this.R.x), y: (e.clientY - this.R.y) };
    });
    const up = (e) => {
      pts.delete(e.pointerId); clearTimeout(longT);
      if (pts.size < 2) pinch = null;
      if (pts.size === 0) {
        if (last && moved < 6 && e.button === 0) { const m = this.hitMarker((e.clientX - this.R.x), (e.clientY - this.R.y)); if (m) this.edit(m); }
        last = null;
      }
    };
    this.cv.addEventListener('pointerup', up); this.cv.addEventListener('pointercancel', up);
    this.cv.addEventListener('pointerleave', () => { this.mouse = null; });
    this.cv.addEventListener('dblclick', (e) => { if (!this.hitMarker((e.clientX - this.R.x), (e.clientY - this.R.y))) this.markerAt((e.clientX - this.R.x), (e.clientY - this.R.y)); });
    this.cv.addEventListener('wheel', (e) => { e.preventDefault(); this.zoomAt((e.clientX - this.R.x), (e.clientY - this.R.y), e.deltaY < 0 ? 1.18 : 1 / 1.18); }, { passive: false });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    // merkin muokkaus
    this.pop.querySelectorAll('.mtypes button').forEach((b) => b.addEventListener('click', () => { this.cur.type = b.dataset.t; this.syncPop(); }));
    this.pop.querySelectorAll('.mcols button').forEach((b) => b.addEventListener('click', () => { this.cur.color = b.dataset.c; this.syncPop(); }));
    const ci = this.pop.querySelector('.mcustom input');
    ci.addEventListener('input', () => { this.cur.color = ci.value; this.syncPop(); });
    this.pop.querySelector('.mname').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') this.popAct('save'); if (e.key === 'Escape') this.popAct('cancel'); });
    this.pop.querySelectorAll('.macts button').forEach((b) => b.addEventListener('click', () => this.popAct(b.dataset.x)));
  }

  // pergamentti: vanha, kellertävä ja tahrainen paperi (pehmeä kohina, kuidut, kosteustahrat)
  makePaper() {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S * 2;   // laatta toistuu 512 px välein
    const g = c.getContext('2d'), im = new ImageData(S, S), d = im.data;
    const vn = (x, y, fx, fy, sd) => {   // toistuva arvokohina
      const X = x * fx / S, Y = y * fy / S, x0 = Math.floor(X), y0 = Math.floor(Y), u = X - x0, v = Y - y0;
      const h = (i, j) => hash2(((i % fx) + fx) % fx + sd, ((j % fy) + fy) % fy - sd);
      const sx = u * u * (3 - 2 * u), sy = v * v * (3 - 2 * v);
      return (h(x0, y0) * (1 - sx) + h(x0 + 1, y0) * sx) * (1 - sy) + (h(x0, y0 + 1) * (1 - sx) + h(x0 + 1, y0 + 1) * sx) * sy;
    };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const soft = vn(x, y, 18, 18, 37), grain = vn(x, y, 128, 128, 71), fib = vn(x, y, 14, 128, 5);   // vaakakuidut
      const n = 0.955 + (soft - 0.5) * 0.035 + (grain - 0.5) * 0.03 - Math.max(0, fib - 0.8) * 0.22, o = (y * S + x) * 4;
      d[o] = 226 * n; d[o + 1] = 205 * n; d[o + 2] = 162 * n; d[o + 3] = 255;
    }
    const t = document.createElement('canvas'); t.width = t.height = S; t.getContext('2d').putImageData(im, 0, 0);
    g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, S * 2, S * 2);
    return this.c2.createPattern(c, 'repeat');
  }

  // Avaus: rulla aukeaa (unroll). Sulkeminen: sisältö häipyy ja lehti kääritään nopeasti takaisin keskelle
  // rulliksi, ja ikkuna himmenee samalla; vasta sitten näkymä piilotetaan.
  show(v) {
    clearTimeout(this.closeT);
    this.pop.classList.add('hidden');
    if (v) {
      this.open = true; this.closing = 0;
      this.napit.innerHTML = keyCap(vihje('kartta'));
      this.root.classList.remove('hidden', 'closing');
      const p = this.g.player.pos; this.view.x = p.x; this.view.z = p.z; this.openT = performance.now(); this.resize(); this.draw();
      return;
    }
    if (!this.open) return;
    this.open = false; this.closing = performance.now();
    this.root.classList.add('closing');
    this.saveFog();
    this.closeT = setTimeout(() => { this.closing = 0; this.root.classList.add('hidden'); this.root.classList.remove('closing'); }, CLOSE_T * 1000);
  }
  // Asettelu: lehti täyttää ruudun, molemmissa päissä puukepin ympärille kiertynyt rulla. Yksikkö sama kuin repussa.
  resize() {
    const sc = this.sc = fitUnit(), ap = this.ap = sc / K, dpr = this.dpr = dprOf(), root = this.root;
    this.P = Math.max(1.4, sc / 2);
    skinVars(root, sc);
    if (!IMG.kartta) { this.R = { x: 0, y: 0, w: 1, h: 1 }; this.aw = 0; return; }
    const aw = this.aw = Math.floor((innerWidth / sc - 40) * K), ah = this.ah = Math.floor(Math.min(innerHeight / sc - 50, 300) * K);
    const w = aw * ap, h = ah * ap, x = Math.round((innerWidth - w) / 2), y = Math.round((innerHeight - h) / 2 + sc * 4);   // yläreunaan jää Sulje ja alareunaan näppäimet
    this.R = { x, y, w, h };
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.art_.width = aw; this.art_.height = ah;
    const at = (el, o) => Object.assign(el.style, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v + 'px'])));
    at(this.cv, { left: x, top: y, width: w, height: h });
    at(this.shade, { left: x, top: y + sc * 5, width: w, height: h - sc * 10 });
    this.sheet = stretch(IMG.kartta, aw, ah);                              // paperi taidepikseleinä
    this.blank = document.createElement('canvas'); this.blank.width = this.cv.width; this.blank.height = this.cv.height;
    blit(this.blank.getContext('2d'), this.sheet, 0, 0, this.cv.width, this.cv.height);
    const rh = ah + 60, rw = IMG.rulla.width, roll = stretch(IMG.rulla, rw, rh); this.rw = rw * ap;
    this.rods.forEach((c) => {
      c.width = Math.round(rw * ap * dpr); c.height = Math.round(rh * ap * dpr); blit(c.getContext('2d'), roll, 0, 0, c.width, c.height);
      at(c, { width: rw * ap, height: rh * ap, top: y - 30 * ap }); c._x = null;
    });
    const px = (u) => u * sc;
    at(this.btns, { left: x + w - px(33), top: y + h - px(56) });
    at(this.coord, { left: x + w / 2, top: y + h - px(15) });
    at(this.biomiEl, { left: x + w - px(19), top: y + px(14) });
  }
  zoomAt(sx, sy, f) {
    const w = this.toWorld(sx, sy);
    this.view.zoom = Math.min(3, Math.max(0.04, this.view.zoom * f));
    const w2 = this.toWorld(sx, sy);
    this.view.x += w.x - w2.x; this.view.z += w.z - w2.z;
  }
  toWorld(sx, sy) { return { x: this.view.x + (sx - this.R.w / 2) / this.view.zoom, z: this.view.z + (sy - this.R.h / 2) / this.view.zoom }; }
  toScreen(x, z) { return { x: this.R.w / 2 + (x - this.view.x) * this.view.zoom, y: this.R.h / 2 + (z - this.view.z) * this.view.zoom }; }
  hitMarker(sx, sy) {
    let best = null, bd = 18;
    for (const m of this.markers) { const p = this.toScreen(m.x, m.z), d = Math.hypot(p.x - sx, p.y - sy); if (d < bd) { bd = d; best = m; } }
    return best;
  }
  markerAt(sx, sy) {
    const w = this.toWorld(sx, sy);
    this.edit({ x: w.x, z: w.z, type: this.lastType || 'risti', color: this.lastColor || MARK_COLORS[0], name: '', isNew: true });
  }
  edit(m) {
    this.cur = { ...m }; this.curRef = m.isNew ? null : m;
    this.pop.classList.remove('hidden');
    const inp = this.pop.querySelector('.mname'); inp.value = m.name || '';
    this.pop.querySelector('[data-x="del"]').style.display = m.isNew ? 'none' : ''; ikkuna(this.pop); this.pop.querySelectorAll('.macts button').forEach(nappi);
    this.syncPop();
    setTimeout(() => inp.focus(), 30);
  }
  syncPop() {
    this.pop.querySelectorAll('.mtypes button').forEach((b) => {
      b.classList.toggle('on', b.dataset.t === this.cur.type);
      const cv = b.querySelector('canvas'); cv.width = cv.height = 96;
      const g = cv.getContext('2d'); g.scale(3.2, 3.2); drawMark(g, b.dataset.t, this.cur.color, 15, 15, 2.2, true);
    });
    const preset = MARK_COLORS.includes(this.cur.color);
    this.pop.querySelectorAll('.mcols button').forEach((b) => b.classList.toggle('on', b.dataset.c === this.cur.color));
    const cl = this.pop.querySelector('.mcustom');
    cl.classList.toggle('on', !preset);
    if (!preset) { cl.style.background = this.cur.color; cl.querySelector('input').value = this.cur.color; }
  }
  popAct(a) {
    const name = this.pop.querySelector('.mname').value.trim();
    if (a === 'save') {
      const m = { x: this.cur.x, z: this.cur.z, type: this.cur.type, color: this.cur.color, name };
      if (this.curRef) Object.assign(this.curRef, m); else this.markers.push(m);
      this.lastType = m.type; this.lastColor = m.color;
      this.g.sfx.uiSound('klikkaus', 0.24);
    } else if (a === 'del' && this.curRef) this.markers = this.markers.filter((x) => x !== this.curRef);
    this.pop.classList.add('hidden');
    this.g.save();
  }
  // löydetyn seidan riimukivi (kaiverruskuva mapart.js:stä)
  art(g, kind, v, sx, sy, alpha) {
    const sc = this.artScale, spr = artSprite(kind, v, sc * this.dpr), [W, H] = ART_SIZE[kind];
    g.globalAlpha = alpha;
    g.drawImage(spr, Math.round(sx - W * sc / 2), Math.round(sy - H * sc), W * sc, H * sc);
  }

  // ---------- piirto ----------
  draw() {
    if (!this.open && !this.closing) return;
    let dirty = this.inkDirty; for (const T of this.tiles) if (T && T.dirty) { T.ctx.putImageData(T.data, 0, 0); T.dirty = false; dirty = true; }
    this.inkDirty = dirty;
    if (!this.aw) return;
    const g = this.c2, dpr = this.dpr, W = this.R.w, H = this.R.h, z = this.view.zoom, P = this.P, { aw, ah, ap } = this;
    this.artScale = Math.max(0.8, this.sc * 0.4);
    const cr = this.sc * 15, rc = { x: this.sc * 38, y: H - this.sc * 30 };   // tuuliruusun paikka
    // paperi ja maasto taidepikseleinä, näkymä pikseliruudukkoon kohdistettuna
    const m = ap / z, ax = Math.round(this.view.x / m - aw / 2), az = Math.round(this.view.z / m - ah / 2), q = this.art_.getContext('2d');
    if (this.koko?.tyosta(ax * m, az * m, (ax + aw) * m, (az + ah) * m, m)) this.inkDirty = dirty = true;
    if (this.ink.ensure(ax, az, aw, ah, m, dirty)) this.inkDirty = false;
    q.globalCompositeOperation = 'copy'; q.drawImage(this.sheet, 0, 0);
    q.globalCompositeOperation = 'multiply'; q.drawImage(this.ink.c, this.ink.x - ax, this.ink.z - az);
    q.globalCompositeOperation = 'destination-in'; q.drawImage(this.sheet, 0, 0);
    // terävä suurennus: ensin kokonaisluvulla, sitten näytön pikseleihin
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'copy';
    const f = Math.ceil(ap * dpr - 0.01);
    if (Math.abs(f - ap * dpr) < 0.01) { g.imageSmoothingEnabled = false; g.drawImage(this.art_, 0, 0, this.cv.width, this.cv.height); }
    else {
      const u = this.up; if (u.width !== aw * f || u.height !== ah * f) { u.width = aw * f; u.height = ah * f; }
      const ug = u.getContext('2d'); ug.globalCompositeOperation = 'copy'; ug.imageSmoothingEnabled = false; ug.drawImage(this.art_, 0, 0, u.width, u.height);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(u, 0, 0, this.cv.width, this.cv.height);
    }
    g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = true;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const step = z > 0.6 ? 100 : z > 0.12 ? 500 : 1000;   // mittakaavan pituus
    // nuotiot ja löydetyt seidat
    for (const f of this.g.campfires.list) {
      if (!this.isKnown(f.x, f.z)) continue;
      const p = this.toScreen(f.x, f.z); drawMark(g, 'nuotio', '#e07b2a', p.x, p.y, Math.max(1, P - 1));
    }
    for (const s of this.g.world.seitas || []) {
      if (!this.isKnown(s.x, s.z) || !(s.awake || this.koko)) continue;   // nukkuva seita on pelkkä vanha kivi
      const p = this.toScreen(s.x, s.z);
      this.art(g, 'rune', 0, p.x, p.y + 12, 1); g.globalAlpha = 1;
      if (z > 0.1) this.label(g, s.god.name, p.x, p.y + 24, '#3b2a18');
    }
    // omat merkit
    const hov = this.mouse ? this.hitMarker(this.mouse.x, this.mouse.y) : null;
    for (const m of this.markers) {
      const p = this.toScreen(m.x, m.z);
      if (p.x < -40 || p.y < -40 || p.x > W + 40 || p.y > H + 40) continue;
      drawMark(g, m.type, m.color, p.x, p.y, P + (m === hov ? 1 : 0));
      if (m.name && z > 0.1) this.label(g, m.name, p.x, p.y + 6.5 * P + 10, '#2a1e12');
    }
    this.drawPlayer(g, z);
    g.globalAlpha = 0.9; compassRose(g, rc.x, rc.y, cr); g.globalAlpha = 1;
    // mittakaava: ohut viiva ja päätyviivat musteella
    const sl = Math.round(step * z), sx = Math.round(rc.x + cr + this.sc * 7), sy = Math.round(rc.y + cr * 0.85);
    g.strokeStyle = '#4a321c'; g.lineWidth = 2; g.lineCap = 'butt'; g.beginPath();
    g.moveTo(sx, sy - 5); g.lineTo(sx, sy); g.lineTo(sx + sl, sy); g.lineTo(sx + sl, sy - 5); g.moveTo(sx + sl / 2, sy - 3); g.lineTo(sx + sl / 2, sy); g.stroke();
    g.font = `600 ${Math.max(12, this.sc * 4.6).toFixed(1)}px 'EB Garamond', Georgia, serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#4a321c';
    g.fillText(step >= 1000 ? `${step / 1000} km` : `${step} m`, sx + 5, sy - 6);
    // osoittimen kohta: koordinaatit ja tunnettu maasto
    if (this.mouse) {
      const w = this.toWorld(this.mouse.x, this.mouse.y);
      this.coord.textContent = `${Math.round(w.x)}, ${Math.round(-w.z)}`;
      this.biomiEl.textContent = this.isKnown(w.x, w.z) ? BIOME_NAMES[this.g.world.terrain.alue(w.x, w.z)] : 'Tutkimaton';   // yläkulmassa osoittimen kohdan biomi (ohje 586)
    } else this.coord.textContent = this.biomiEl.textContent = '';
    // repeytyneet reunat: mikään merkki ei jatku paperin ulkopuolelle
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(this.blank, 0, 0); g.restore();
    this.unroll(g, W, H);
  }
  // Avautuminen: käärö aukeaa keskeltä kahdeksi rullaksi, jotka kiertyvät auki reunoille ja jäävät lehden päihin.
  // Sisältö (maasto, merkit) häivytetään tyhjältä pergamentilta esiin heti perään. Sulkiessa sama käänteisenä ja
  // nopeampana: sisältö häipyy ja rullat kelautuvat kiihtyen takaisin keskelle.
  unroll(g, W, H) {
    const now = performance.now(), sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    let p = 1, cf = 1;
    if (this.closing) {
      const tc = (now - this.closing) / 1000 / CLOSE_T, q = Math.min(1, Math.max(0, (tc - 0.12) / 0.88));
      cf = 1 - sm(tc / 0.3); p = 1 - q * q;
    } else {
      const t = (now - (this.openT || 0)) / 1000, T1 = 0.55, F0 = 0.4, F1 = 0.85;
      p = 1 - (1 - Math.min(1, t / T1)) ** 3; cf = sm((t - F0) / (F1 - F0));
    }
    if (cf < 1) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1 - cf; g.drawImage(this.blank, 0, 0); g.restore(); }   // tyhjä paperi sisällön päälle
    const cx = W / 2, ap = this.ap, rw = this.rw, hw = Math.max(rw * 0.4, W / 2 * p);
    if (p < 1) { g.clearRect(0, 0, Math.max(0, cx - hw), H); g.clearRect(Math.min(W, cx + hw), 0, W, H); }
    this.rods.forEach((el, i) => {
      const ex = cx + (i ? hw : -hw), x = Math.round((this.R.x + ex - rw / 2) / ap) * ap;
      // rullan porrastettu varjo paperilla (valo vasemmalta: oikealla rullalla kapeampi)
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(52,28,10,.17)';
      for (const n of i ? [18, 20, 23] : [18, 21, 25, 30]) g.fillRect(i ? ex - n * ap : ex, 0, n * ap, H);
      g.globalCompositeOperation = 'source-over';
      if (el._x !== x) { el._x = x; el.style.left = x + 'px'; }
    });
    const so = (p > 0.98 ? 1 : 0); if (this.shade._o !== so) { this.shade._o = so; this.shade.style.opacity = so; }
  }
  // Pelaaja: pieni perusnuoli (navigointiosoitin) katseen suuntaan, vaalea reunus erottaa sen kaikilta pohjilta.
  drawPlayer(g, z) {
    const pl = this.g.player, pp = this.toScreen(pl.pos.x, pl.pos.z), S = Math.max(1, this.sc * 0.36) * (1 + Math.min(0.3, z * 0.15));
    const L = 10 * S, Wd = 7 * S, T = 7 * S, N = 2.5 * S;   // kärki, puolileveys, takakulmat, lovi
    g.save(); g.translate(Math.round(pp.x), Math.round(pp.y)); g.rotate(-pl.facing + Math.PI);
    g.beginPath(); g.moveTo(0, -L); g.lineTo(Wd, T); g.lineTo(0, N); g.lineTo(-Wd, T); g.closePath();
    g.lineJoin = 'round';
    g.shadowColor = 'rgba(20, 10, 4, 0.5)'; g.shadowBlur = 3; g.shadowOffsetY = 1;
    g.strokeStyle = '#f4e8cc'; g.lineWidth = 3.5; g.stroke();
    g.shadowColor = 'transparent';
    g.fillStyle = '#9c2a14'; g.fill();
    g.strokeStyle = '#2a140a'; g.lineWidth = 1; g.stroke();
    g.restore();
  }
  // nimi suoraan paperille musteella; vaalea reunus pitää sen luettavana maaston päällä
  label(g, txt, x, y, col) {
    g.font = `700 ${Math.max(11.5, this.sc * 5).toFixed(1)}px 'Cinzel', Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = 'rgba(220, 192, 144, .9)'; g.strokeText(txt, x, y + 1);
    g.fillStyle = col; g.fillText(txt, x, y + 1);
  }
  fogAt(x, z) {
    const cx = Math.floor((x + WORLD_RADIUS) / CELL), cz = Math.floor((z + WORLD_RADIUS) / CELL);
    return cx >= 0 && cz >= 0 && cx < N && cz < N ? (this.koko ? 255 : this.fog[cz * N + cx]) : 0;
  }
  isKnown(x, z) {
    const cx = Math.floor((x + WORLD_RADIUS) / CELL), cz = Math.floor((z + WORLD_RADIUS) / CELL);
    return cx >= 0 && cz >= 0 && cx < N && cz < N && (!!this.koko || this.fog[cz * N + cx] > 0);
  }
}
