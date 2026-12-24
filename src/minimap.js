// Minikartta oikeassa yläkulmassa: pyöreä ikkuna ison kartan (M) paljastettuun maastoon, pohjoinen ylhäällä.
// Ympärillä puukehys pronssilistoin, ilmansuunnissa pronssilaatat ja pohjoisessa maailmanmerkki (halkaistu muna ja taivaannaula). Kehys piirretään kerran
// pikselitaiteena HUDin tavoin (hud.js Canvas, pronssi ja tervattu puu).
//
// Tilavaikutukset (märkä, tulen lämpö) ovat pyöreinä kuvakkeina kartan vasemmalla alakaarella kuten ruokabonukset:
// kehä näyttää jäljellä olevan ajan. Nimi näkyy kuvakkeen vieressä muutaman sekunnin, kun vaikutus alkaa, ja
// aina, kun osoitin on kuvakkeen päällä.
import { A, onAsetus } from './asetukset.js';
import { Canvas, clamp, shade, bronzeCol, woodCol, normalOf, pixelize } from './hud.js';
import { WORLD_RADIUS } from './terrain.js';
import { drawMark, FCELL, TILE } from './map.js';

const RI = 35, FRW = 5.6, RO = RI + FRW;    // kartan säde ja kehyksen leveys (HUD-yksikköä)
const TOP = 15;                              // tila kehyksen yläpuolella maailmanmerkille
const SPAN = 75;                            // kartan säde maailmassa (m)

// Pyöreä kehys kuten HUDin palkeissa: tervattu puu, jonka syyt kiertävät kehää, pronssiset helmilistat
// sisä- ja ulkoreunalla ja pronssinastat. Varjo kehyksen alle.
function ringFrame(b, P, cx, cy, ri, ro, seed, studs, decor = false) {
  const fw = ro - ri, lip = Math.min(0.85, fw * 0.24);
  b.paint(P, cx - ro - 1, cy - ro - 1, cx + ro + 2, cy + ro + 2, (u, v) => {
    const d = Math.hypot(u - cx - 0.4, v - cy - 0.8);
    return d < ro + 0.6 && d > ri - 0.5 ? [0, 0, 0, 0.45] : null;
  });
  const prof = (u, v) => { const d = Math.hypot(u - cx, v - cy); return Math.sin(clamp((ro - d) / fw) * Math.PI) * 1.1; };
  b.paint(P, cx - ro - 1, cy - ro - 1, cx + ro + 1, cy + ro + 1, (u, v, e) => {
    const dx = u - cx, dy = v - cy, d = Math.hypot(dx, dy);
    if (d > ro + e || d < ri - e) return null;
    const a = Math.atan2(dy, dx), n = normalOf(prof, u, v, e * 0.75, 0.9);
    let c = shade(woodCol((a + Math.PI) * ro * 1.2, (d - ri) * 1.6, seed), n[0], n[1], n[2], 0.16, 14, 0.42);
    // pronssiset helmilistat sisä- ja ulkoreunalla
    const li = d - ri, lo = ro - d;
    if (li < lip || lo < lip) {
      const q = li < lip ? li : lo, sg = li < lip ? -1 : 1, t = (q - lip / 2) / (lip / 2), nz = Math.sqrt(Math.max(0.1, 1 - t * t));
      c = shade(bronzeCol(u, v, 0.6), sg * dx / d * t, sg * dy / d * t, nz, 0.6, 30);
    }
    // koristeet: kehää kiertävä veistetty siksak-ura (kolmioleikkaus) ja ilmansuunnissa pronssiset vinoneliölaatat
    if (decor) {
      const rm = (ri + ro) / 2, sArc = (a + Math.PI) * rm, t = (d - ri - lip) / (fw - 2 * lip);
      const ph = ((sArc / 3.4) % 1 + 1) % 1, zig = 0.12 + Math.abs(ph * 2 - 1) * 0.76, g = t - zig;
      if (t > 0 && t < 1) {
        if (Math.abs(g) < 0.13) c = c.map((x) => x * 0.42);                 // uran pohja
        else if (g > 0.13 && g < 0.26) c = c.map((x) => Math.min(255, x * 1.35));   // valaistu viiste
      }
    }
    // nastat
    if (studs) {
      const k = Math.round(a / (Math.PI * 2) * studs) / studs * Math.PI * 2 + (Math.PI * 2 / studs) / 2;
      const rm = (ri + ro) / 2, sx = cx + Math.cos(k) * rm, sy = cy + Math.sin(k) * rm, sr = fw * 0.26, q = Math.hypot(u - sx, v - sy) / sr;
      if (q < 1) { const nz = Math.sqrt(1 - q * q); c = shade(bronzeCol(u * 2, v * 2, 0.8), (u - sx) / sr, (v - sy) / sr, nz, 0.8, 36); if (q > 0.8) c = c.map((x) => x * 0.55); }
    }
    if (lo < 0.35 || li < 0.25) c = c.map((x) => x * 0.45);   // tummat reunat
    return [...c, clamp((Math.min(lo, li + 0.3)) / e + 0.5)];
  });
}
// tilavaikutuksen kehys (ruokabonuksen kokoinen): pieni sama kehys ja tumma pohja
const FXR = 7.5, FXI = 5.3;
function fxFrame(P) {
  const b = new Canvas(), D = (FXR + 1) * 2, C = D / 2;   // keskipiste täsmälleen keskellä
  b.size(Math.round(D * P), Math.round(D * P));
  b.paint(P, 0, 0, D, D, (u, v) => (Math.hypot(u - C, v - C) < FXI + 0.3 ? [22, 15, 9, 0.85] : null));
  ringFrame(b, P, C, C, FXI, FXR, 9, 0);
  pixelize(b.d, b.w, 0, 0, b.w, b.h, true);
  b.flush();
  return { url: b.c.toDataURL(), D };
}

// Maailmanmerkki kehyksen päällä (pelin oma symboli): halkaistu sotkan muna ja taivaannaula.
// Kalevalassa maailma syntyy sotkan munasta: alakuoresta maa, yläkuoresta taivas, keltuaisesta aurinko ja
// kirjavista kohdista tähdet. Kansanuskossa taivas pyörii pohjoisen taivaannaulan (Pohjantähden) ympäri.
// Pronssilaatta: yläpuolisko on tumma taivasemali tähtineen, alapuolisko vihreä maaemali aaltoviivoin,
// halkeaman kohdalla aurinko. Laatan päältä nousee naula, jonka kanta on kahdeksansakarainen tähti (pohjoinen).
const ME = 7.6;   // laatan säde
function worldSign(b, P, cx, cy) {
  const STARS = [[-3.9, -1.7], [-1.7, -4.3], [2.0, -4.1], [4.1, -1.6], [0.2, -2.6], [-2.6, -3.0]];
  const sy = cy - ME - 2.2, SR = 2.9;   // naulankannan tähti
  const crack = (x) => 0.45 * (1 - Math.abs(((x / 1.3) % 2 + 2) % 2 - 1) * 2);   // halkeama siksakkina
  const star = (x, y) => {   // 8-sakaraisen tähden etäisyysmitta (< 1 sisällä) ja harjanteen puoli
    const a = Math.atan2(y, x), f = ((a / (Math.PI / 4)) % 1 + 1) % 1, m = Math.min(f, 1 - f) * 2;
    return { q: Math.hypot(x, y) / (SR * (1 - 0.55 * m)), side: f < 0.5 ? 1 : -1, a };
  };
  // varjo
  b.paint(P, cx - ME - 2, sy - SR - 2, cx + ME + 2, cy + ME + 2, (u, v) => {
    const x = u - cx - 0.4, y = v - cy - 0.8;
    const inn = Math.hypot(x, y) < ME || (Math.abs(x) < 0.55 && v - 0.8 > sy && v - 0.8 < cy) || star(x, v - 0.8 - sy).q < 1;
    return inn ? [0, 0, 0, 0.45] : null;
  });
  // naula
  b.paint(P, cx - 1, sy, cx + 1, cy - ME + 1, (u, v, e) => {
    const x = u - cx; if (Math.abs(x) > 0.55 + e / 2) return null;
    const t = x / 0.55;
    return [...shade(bronzeCol(u * 3, v * 3, 0.8), t, 0, Math.sqrt(Math.max(0.1, 1 - t * t)), 0.8, 36), clamp((0.55 - Math.abs(x)) / e + 0.5)];
  });
  // tähti (naulankanta): särmät valaistaan vuorotellen, keskellä niitti
  b.paint(P, cx - SR - 1, sy - SR - 1, cx + SR + 1, sy + SR + 1, (u, v, e) => {
    const x = u - cx, y = v - sy, S = star(x, y);
    if (S.q > 1 + e / SR) return null;
    const tx = -Math.sin(S.a) * S.side, ty = Math.cos(S.a) * S.side;
    let c = shade(bronzeCol(u * 3, v * 3, 0.9).map((z) => z * 1.12), tx * 0.6, ty * 0.6, 0.8, 0.9, 40);
    if (S.q > 0.82) c = c.map((z) => z * 0.55);
    if (Math.hypot(x, y) < 0.55) c = [92, 58, 28];
    return [...c, clamp((1 - S.q) * SR / e + 0.5)];
  });
  // laatta
  const ri = ME - 1.15;
  b.paint(P, cx - ME - 1, cy - ME - 1, cx + ME + 1, cy + ME + 1, (u, v, e) => {
    const x = u - cx, y = v - cy, d = Math.hypot(x, y);
    if (d > ME + e) return null;
    let c;
    if (d > ri) {   // pyöristetty pronssireuna
      const t = (d - (ri + ME) / 2) / ((ME - ri) / 2), nz = Math.sqrt(Math.max(0.1, 1 - t * t));
      c = shade(bronzeCol(u * 2, v * 2, 0.7), x / d * t, y / d * t, nz, 0.7, 32);
      if (d > ME - 0.35) c = c.map((z) => z * 0.45);
    } else {
      const yc = crack(x), sun = Math.hypot(x, y - yc * 0.3);
      if (sun < 1.7) {   // aurinko (keltuainen): kupera kultainen nuppi
        const nz = Math.sqrt(Math.max(0.05, 1 - (sun / 1.7) ** 2));
        c = shade([232, 176, 70], x / 1.7, (y - yc * 0.3) / 1.7, nz, 0.9, 40, 0.5);
        if (sun > 1.45) c = c.map((z) => z * 0.6);
      } else if (Math.abs(y - yc) < 0.38) {   // halkeaman pronssilista
        c = shade(bronzeCol(u * 2, v * 2, 0.6), 0, (y - yc) / 0.38, 0.8, 0.6, 30);
      } else if (y < yc) {   // taivas: tumma emali ja pronssitähdet
        c = [30, 40, 70].map((z) => z * (0.85 + 0.3 * (1 + y / ME)));
        for (const [sx, sy2] of STARS) if (Math.hypot(x - sx, y - sy2) < 0.5) c = [226, 190, 120];
      } else {   // maa: vihreä emali ja kaksi aaltoviivaa
        c = [46, 82, 58].map((z) => z * (1.05 - 0.25 * y / ME));
        for (const base of [2.3, 4.1]) if (Math.abs(y - base - 0.35 * Math.sin(x * 1.7)) < 0.3) c = shade(bronzeCol(u * 2, v * 2, 0.6), 0, -0.4, 0.8, 0.5, 26);
      }
      if (d > ri - 0.35) c = c.map((z) => z * 0.6);   // varjo reunan alla
    }
    return [...c, clamp((ME - d) / e + 0.5)];
  });
}

// Pienet kultaiset kuvakkeet maailmanmerkin kyljissä: käsin piirretty pikselitaide (1 solu = 1 HUD-yksikkö),
// piirretään rasteroinnin jälkeen kokonaisina soluina. o = ääriviiva, w = kiilto, h = vaalea kulta,
// g = kulta, s = varjokulta. Kuunsirppi avautuu kohti keskimerkkiä.
const MOON = [
  '..ooo..',
  '.ohhgo.',
  'ohgoo..',
  'ohgo...',
  'owgo...',
  'osgo...',
  'osgoo..',
  '.ossgo.',
  '..ooo..',
];
// Pohjantähti: neljäsakarainen tähti, jonka kyljet kaartuvat sisään; valo vasemmalta ylhäältä, keskellä kiilto
const STAR = (() => {
  const W = [0, 1, 1, 3, 5, 9, 5, 3, 1, 1, 0], N = 11, c = 5, cell = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const w = W[y], inn = w > 0 && Math.abs(x - c) <= (w - 1) / 2, vert = Math.abs(x - c) === 0 && W[y] >= 1;
    cell.push(inn || vert ? (x === c && y === c ? 'w' : x + y < 10 ? 'h' : x + y === 10 ? 'g' : 's') : '.');
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? '.' : cell[y * N + x]);
  const rows = [];
  for (let y = 0; y < N; y++) {
    let r = '';
    for (let x = 0; x < N; x++) { const q = at(x, y); r += q !== '.' ? q : [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) !== '.') ? 'o' : '.'; }
    rows.push(r);
  }
  rows[0] = rows[0].replace('o', '.'); rows[N - 1] = rows[N - 1].replace('o', '.');   // kärjet terävämmiksi
  return rows;
})();
const GOLD = { o: [44, 24, 8], w: [255, 248, 214], h: [255, 222, 128], g: [226, 168, 62], s: [164, 104, 34] };
// px = laitepikseliä / taidepikseli (kokonaisluku), x0, y0 laitepikseleinä
function sprite(b, px, rows, x0, y0) {
  const put = (i, j, c, a) => {
    const X0 = x0 + i * px, X1 = X0 + px, Y0 = y0 + j * px, Y1 = Y0 + px;
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
      if (x < 0 || y < 0 || x >= b.w || y >= b.h) continue;
      const k = (y * b.w + x) * 4, d = b.d;
      for (let q = 0; q < 3; q++) d[k + q] = d[k + q] * (1 - a) + c[q] * a;
      d[k + 3] = Math.max(d[k + 3], a * 255);
    }
  };
  const on = (i, j) => rows[j] && rows[j][i] && rows[j][i] !== '.';
  for (let j = 0; j < rows.length + 1; j++) for (let i = 0; i < rows[0].length + 1; i++) if (!on(i, j) && on(i - 1, j - 1)) put(i, j, [0, 0, 0], 0.4);   // varjo
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') put(i, j, GOLD[ch], 1); }));
}

export class MiniMap {
  constructor(game, fxIcon) {
    this.g = game; this.fxIcon = fxIcon;
    const root = this.root = document.createElement('div');
    root.id = 'minimap';
    root.innerHTML = '<canvas class="mm"></canvas><div class="mmfx"></div>';
    document.getElementById('hud').appendChild(root);
    this.cv = root.querySelector('canvas'); this.ctx = this.cv.getContext('2d');
    this.fxBox = root.querySelector('.mmfx');
    this.fxEls = new Map();
    this.t = 0;
    this.layout();
    addEventListener('resize', () => this.layout());
    const nayta = () => { root.classList.toggle('poissa', !A.minikartta); this.paikka(); }; nayta();
    onAsetus((k) => { if (!k || k === 'hud') this.layout(); if (!k || k === 'minikartta') nayta(); });
  }

  layout() {
    const touch = document.body.classList.contains('touch');
    const K = (touch ? (innerHeight < 430 ? 1.25 : 1.6) : innerWidth >= 2200 ? 3 : 2) * A.hud / 100;
    const P = Math.min(4, K * Math.min(2, Math.max(1, devicePixelRatio || 1)));
    if (K === this.K && P === this.P) return;
    this.K = K; this.P = P;
    const D = RO * 2 + 2, H = D + TOP;
    this.D = D; this.H = H;
    this.cv.width = Math.round(D * P); this.cv.height = Math.round(H * P);
    this.root.style.width = this.cv.style.width = D * K + 'px';
    this.root.style.height = this.cv.style.height = H * K + 'px';
    this.root.style.setProperty('--k', K);
    this.frame = this.paintFrame(P);
    this.paikka();
    this.placeFx();
    this.draw();
  }

  // paikan nimi, aika ja siunaukset (#info) keskitetään kartan alle, tai yläkulmaan, kun kartta on pois
  paikka() {
    if (!this.H) return;
    const s = document.getElementById('hud').style; s.setProperty('--mm-ala', A.minikartta ? Math.round(4 + this.H * this.K + 8) + 'px' : '16px'); s.setProperty('--mm-lev', this.D * this.K + 'px');
  }

  // puukehys pronssisella sisälistalla, pronssilaatat ja ylhäällä maailmanmerkki
  paintFrame(P) {
    const b = new Canvas(), C = RO + 1, CY = C + TOP;
    b.size(this.cv.width, this.cv.height);
    ringFrame(b, P, C, CY, RI, RO, 5, 4, true);   // nastat vinoilmansuunnissa
    // ilmansuunnissa (itä, etelä, länsi) pronssiset vinoneliölaatat, jotka ulottuvat kehyksen reunojen yli
    const rm = (RI + RO) / 2, HW = 3.6, HR = FRW / 2 + 1.3;
    for (const ka of [0, Math.PI / 2, Math.PI]) {
      const ox = C + Math.cos(ka) * rm, oy = CY + Math.sin(ka) * rm, tx = -Math.sin(ka), ty = Math.cos(ka), rx = Math.cos(ka), ry = Math.sin(ka);
      b.paint(P, ox - 5, oy - 5, ox + 5, oy + 5, (u, v, e) => {
        const x = (u - ox) * tx + (v - oy) * ty, y = (u - ox) * rx + (v - oy) * ry, q = Math.abs(x) / HW + Math.abs(y) / HR;
        if (q > 1 + e / 3) return null;
        // nelitahoinen laatta: jokainen neljännes kallistuu omaan suuntaansa, keskellä painunut silmä
        const sx = Math.sign(x) * 0.55, sy = Math.sign(y) * 0.55;
        let c = shade(bronzeCol(u * 2.5, v * 2.5, 0.85), sx * tx + sy * rx, sx * ty + sy * ry, 0.75, 0.4, 22);
        if (q > 0.8) c = c.map((z) => z * 0.55);
        const dc = Math.hypot(x, y);
        if (dc < 1.0) c = dc < 0.55 ? [66, 40, 22] : shade(bronzeCol(u, v, 0.4), -(u - ox) / dc, -(v - oy) / dc, 0.6, 0.7, 30);
        return [...c, clamp((1 - q) * HW / e + 0.5)];
      });
    }
    // pohjoisessa maailmanmerkki: halkaistu muna ja taivaannaula
    worldSign(b, P, C, CY - RO - 2.4);
    pixelize(b.d, b.w, 0, 0, b.w, b.h, true);
    // maailmanmerkin kyljissä kiinni sen reunassa: vasemmalla kuunsirppi, oikealla Pohjantähti
    // taidepikseli = yksi CSS-pikseli (suurilla näytöillä kaksi), laitepikseleinä kokonaisluku
    const sp = Math.max(1, Math.round(P / this.K * Math.max(1, Math.round(this.K / 2)))), cu = sp / P;   // solu yksiköissä
    const my = CY - RO - 2.4, ey = 3.4, ex = Math.sqrt(ME * ME - ey * ey) - 0.3;   // merkin reuna korkeudella my + ey
    sprite(b, sp, MOON, Math.round((C - ex - MOON[0].length * cu) * P) + sp, Math.round((my + ey - MOON.length * cu / 2) * P));
    sprite(b, sp, STAR, Math.round((C + ex) * P) - sp, Math.round((my + ey - STAR.length * cu / 2) * P));
    b.flush();
    return b.c;
  }

  update(dt, effects) {
    this.t -= dt;
    this.updFx(effects);
    if (this.t > 0) return;
    this.t = 1 / 15;
    if (A.minikartta) this.draw();
  }

  draw() {
    const map = this.g.map, pl = this.g.player;
    if (!map || !pl) return;
    const g = this.ctx, P = this.P, C = (RO + 1) * P, CY = (RO + 1 + TOP) * P, R = RI * P, z = R / SPAN;   // laitepikseliä / m
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.cv.width, this.cv.height);
    g.save();
    g.beginPath(); g.arc(C, CY, R + 0.5, 0, Math.PI * 2); g.clip();
    // tuntematon: pergamentti
    const px = pl.pos.x, pz = pl.pos.z;
    if (map.paper) {
      g.save(); g.translate(Math.round(C - px * z) % 512, Math.round(CY - pz * z) % 512);
      g.fillStyle = map.paper; g.fillRect(-512, -512, this.cv.width + 1024, this.cv.height + 1024); g.restore();
    } else { g.fillStyle = '#c8b48a'; g.fillRect(0, 0, this.cv.width, this.cv.height); }
    // paljastettu maasto
    g.imageSmoothingEnabled = false;
    const NT = Math.sqrt(map.tiles.length) | 0, tsz = TILE * FCELL * z;
    const tx0 = Math.floor((px - SPAN + WORLD_RADIUS) / (TILE * FCELL)), tx1 = Math.floor((px + SPAN + WORLD_RADIUS) / (TILE * FCELL));
    const tz0 = Math.floor((pz - SPAN + WORLD_RADIUS) / (TILE * FCELL)), tz1 = Math.floor((pz + SPAN + WORLD_RADIUS) / (TILE * FCELL));
    for (let tz = tz0; tz <= tz1; tz++) for (let tx = tx0; tx <= tx1; tx++) {
      if (tx < 0 || tz < 0 || tx >= NT || tz >= NT) continue;
      const T = map.tiles[tz * NT + tx]; if (!T) continue;
      if (T.dirty) { T.ctx.putImageData(T.data, 0, 0); T.dirty = false; }
      const sx = C + (tx * TILE * FCELL - WORLD_RADIUS - px) * z, sy = CY + (tz * TILE * FCELL - WORLD_RADIUS - pz) * z;
      g.drawImage(T.cv, Math.round(sx), Math.round(sy), Math.ceil(tsz), Math.ceil(tsz));
    }
    g.imageSmoothingEnabled = true;
    // nuotiot ja omat merkit
    const mp = Math.max(1, Math.round(P * 0.5));
    for (const f of this.g.campfires?.list || []) {
      const x = C + (f.x - px) * z, y = CY + (f.z - pz) * z;
      if (Math.hypot(x - C, y - CY) < R - 4 * P && map.isKnown(f.x, f.z)) drawMark(g, 'nuotio', '#e07b2a', x, y, mp);
    }
    for (const m of map.markers) {
      const x = C + (m.x - px) * z, y = CY + (m.z - pz) * z;
      if (Math.hypot(x - C, y - CY) < R - 4 * P) drawMark(g, m.type, m.color, x, y, mp);
    }
    // reunan varjo: kartta painuu kehyksen alle
    const vg = g.createRadialGradient(C, CY, R * 0.7, C, CY, R);
    vg.addColorStop(0, 'rgba(40, 24, 10, 0)'); vg.addColorStop(1, 'rgba(40, 24, 10, 0.38)');
    g.fillStyle = vg; g.fillRect(0, 0, this.cv.width, this.cv.height);
    g.restore();
    // pelaaja: nuoli katseen suuntaan
    const S = P * 0.55;
    g.save(); g.translate(C, CY); g.rotate(-pl.facing + Math.PI);
    g.beginPath(); g.moveTo(0, -9 * S); g.lineTo(6 * S, 6 * S); g.lineTo(0, 2.2 * S); g.lineTo(-6 * S, 6 * S); g.closePath();
    g.lineJoin = 'round'; g.strokeStyle = '#f4e8cc'; g.lineWidth = 3 * S; g.stroke();
    g.fillStyle = '#9c2a14'; g.fill(); g.strokeStyle = '#2a140a'; g.lineWidth = S; g.stroke();
    g.restore();
    g.drawImage(this.frame, 0, 0);
  }

  // ---------- tilavaikutukset kartan ulkokehällä ----------
  // ulkokehällä: ensimmäinen vasemmalla hieman keskilinjan alapuolella, seuraavat vuorotellen ylös ja alas kaarta pitkin
  slot(i) {
    const r = RO + FXR + 3, C = RO + 1, CY = C + TOP, step = (FXR * 2 + 4) / r;   // pieni rako kehykseen ja toisiinsa
    const k = Math.ceil(i / 2) * (i % 2 ? 1 : -1), a = 153 * Math.PI / 180 + k * step;
    return { x: (C + Math.cos(a) * r) * this.K, y: (CY + Math.sin(a) * r) * this.K };
  }
  placeFx() {
    if (this.fxP !== this.P) { this.fxP = this.P; this.fxF = fxFrame(this.P); this.root.style.setProperty('--fxf', `url(${this.fxF.url})`); }
    const s = Math.round(this.fxF.D * this.K);
    this.root.style.setProperty('--fxs', s + 'px');
    this.root.style.setProperty('--fxi', (FXI / this.fxF.D * 2 * 100).toFixed(1) + '%');
    const W = (RO * 2 + 2) * this.K;
    // kuvake kokonaislukuskaalassa (12 x 14 pikseliä) täsmälleen kehyksen keskelle
    const q = Math.max(1, Math.floor(this.K * 0.7));
    this.root.style.setProperty('--fxw', 12 * q + 'px'); this.root.style.setProperty('--fxh', 14 * q + 'px');
    this.root.style.setProperty('--fxl', Math.round((s - 12 * q) / 2) + 'px'); this.root.style.setProperty('--fxt', Math.round((s - 14 * q) / 2) + 'px');
    [...this.fxEls.values()].forEach((el, i) => {
      const p = this.slot(i); el.style.left = Math.round(p.x - s / 2) + 'px'; el.style.top = Math.round(p.y - s / 2) + 'px';
      Object.assign(el._lab.style, { right: (W - p.x + s / 2 + 6) + 'px', top: p.y + 'px' });   // nimi kuvakkeen vasemmalle
    });
  }
  updFx(list) {
    const seen = new Set();
    let changed = false;
    for (const e of list) {
      seen.add(e.icon);
      let el = this.fxEls.get(e.icon);
      if (!el) {
        el = document.createElement('div'); el.className = 'mfx new';
        el.innerHTML = `<i></i><img src="${this.fxIcon(e.icon)}">`;
        const lab = el._lab = document.createElement('div'); lab.className = 'mfxl on'; lab.textContent = e.name;
        el.addEventListener('pointerenter', () => lab.classList.add('hov'));
        el.addEventListener('pointerleave', () => lab.classList.remove('hov'));
        this.fxBox.append(el, lab); this.fxEls.set(e.icon, el); changed = true;
        el._hide = setTimeout(() => lab.classList.remove('on'), 3500);
      }
      el.title = e.name + (e.tip ? ' – ' + e.tip : '');
      const p = e.t ? clamp(e.t / (e.max || 180)) : 1;
      const pk = (p * 100).toFixed(0);
      if (el._p !== pk) { el._p = pk; el.querySelector('i').style.setProperty('--p', pk); el.classList.toggle('low', !!e.t && p < 0.15); }
      el.classList.toggle('end', !!e.t && e.t <= 10);   // viimeiset 10 s: kuvake vilkkuu
      const tx = e.t ? `${e.name} ${Math.floor(e.t / 60)}:${String(Math.ceil(e.t) % 60).padStart(2, '0')}` : e.name;
      const sp = el._lab; if (sp.textContent !== tx) sp.textContent = tx;
    }
    for (const [k, el] of this.fxEls) if (!seen.has(k)) { clearTimeout(el._hide); el.remove(); el._lab.remove(); this.fxEls.delete(k); changed = true; }
    if (changed) this.placeFx();
  }
}
