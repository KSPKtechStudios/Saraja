// Minikartta oikeassa yläkulmassa: pyöreä ikkuna ison kartan (M) paljastettuun maastoon, pohjoinen ylhäällä.
// Ympärillä ohut puukehys ja pronssinen sisälista, ylhäällä pieni pohjoisnasta. Kehys piirretään kerran
// pikselitaiteena HUDin tavoin (hud.js Canvas, pronssi ja tervattu puu).
//
// Tilavaikutukset (märkä, tulen lämpö) ovat pyöreinä kuvakkeina kartan vasemmalla alakaarella kuten ruokabonukset:
// kehä näyttää jäljellä olevan ajan. Nimi näkyy kuvakkeen vieressä muutaman sekunnin, kun vaikutus alkaa, ja
// aina, kun osoitin on kuvakkeen päällä.
import { Canvas, clamp, shade, bronzeCol, woodCol, normalOf, pixelize } from './hud.js';
import { WORLD_RADIUS } from './terrain.js';
import { drawMark } from './map.js';

const RI = 35, FRW = 5.6, RO = RI + FRW;    // kartan säde ja kehyksen leveys (HUD-yksikköä)
const SPAN = 75;                            // kartan säde maailmassa (m)
const FCELL = 3, TILE = 500;                // map.js: piirtopikseli 3 m, ruutu 500 px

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
  }

  layout() {
    const touch = document.body.classList.contains('touch');
    const K = touch ? (innerHeight < 430 ? 1.25 : 1.6) : innerWidth >= 2200 ? 3 : 2;
    const P = Math.min(4, K * Math.min(2, Math.max(1, devicePixelRatio || 1)));
    if (K === this.K && P === this.P) return;
    this.K = K; this.P = P;
    const D = RO * 2 + 2;
    this.D = D;
    this.cv.width = this.cv.height = Math.round(D * P);
    this.root.style.width = this.root.style.height = D * K + 'px';
    this.cv.style.width = this.cv.style.height = D * K + 'px';
    this.root.style.setProperty('--k', K);
    this.frame = this.paintFrame(P);
    const bl = document.getElementById('blessings');   // siunaukset kartan alle
    if (bl) bl.style.top = touch ? '' : Math.round(12 + D * K + 10) + 'px';
    this.placeFx();
    this.draw();
  }

  // puukehys pronssisella sisälistalla ja pohjoisnasta
  paintFrame(P) {
    const b = new Canvas(), C = RO + 1;
    b.size(this.cv.width, this.cv.height);
    ringFrame(b, P, C, C, RI, RO, 5, 4, true);   // nastat vinoilmansuunnissa
    // ilmansuunnissa (itä, etelä, länsi) pronssiset vinoneliölaatat, jotka ulottuvat kehyksen reunojen yli
    const rm = (RI + RO) / 2, HW = 3.6, HR = FRW / 2 + 1.3;
    for (const ka of [0, Math.PI / 2, Math.PI]) {
      const ox = C + Math.cos(ka) * rm, oy = C + Math.sin(ka) * rm, tx = -Math.sin(ka), ty = Math.cos(ka), rx = Math.cos(ka), ry = Math.sin(ka);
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
    // pohjoisnasta: pieni pronssinen kolmio kehyksen päällä
    const ny = C - RO + 0.2;
    b.paint(P, C - 3, ny - 3, C + 3, ny + 3, (u, v, e) => {
      const x = u - C, y = v - ny, w = 2.6 - (y + 2.6) * 0.55;
      if (y < -2.6 || y > 2.2 || Math.abs(x) > w + e) return null;
      const side = x < 0 ? -0.5 : 0.5;
      const c = shade(bronzeCol(u * 3, v * 3, 0.8), side, -0.4, 0.75, 0.8, 36);
      return [...(Math.abs(x) > w - 0.5 ? c.map((q) => q * 0.5) : c), 1];
    });
    pixelize(b.d, b.w, 0, 0, b.w, b.h, true);
    b.flush();
    return b.c;
  }

  update(dt, effects) {
    this.t -= dt;
    this.updFx(effects);
    if (this.t > 0) return;
    this.t = 1 / 15;
    this.draw();
  }

  draw() {
    const map = this.g.map, pl = this.g.player;
    if (!map || !pl) return;
    const g = this.ctx, P = this.P, C = (RO + 1) * P, R = RI * P, z = R / SPAN;   // laitepikseliä / m
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.cv.width, this.cv.height);
    g.save();
    g.beginPath(); g.arc(C, C, R + 0.5, 0, Math.PI * 2); g.clip();
    // tuntematon: pergamentti
    const px = pl.pos.x, pz = pl.pos.z;
    if (map.paper) {
      g.save(); g.translate(Math.round(C - px * z) % 512, Math.round(C - pz * z) % 512);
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
      const sx = C + (tx * TILE * FCELL - WORLD_RADIUS - px) * z, sy = C + (tz * TILE * FCELL - WORLD_RADIUS - pz) * z;
      g.drawImage(T.cv, Math.round(sx), Math.round(sy), Math.ceil(tsz), Math.ceil(tsz));
    }
    g.imageSmoothingEnabled = true;
    // nuotiot ja omat merkit
    const mp = Math.max(1, Math.round(P * 0.5));
    for (const f of this.g.campfires?.list || []) {
      const x = C + (f.x - px) * z, y = C + (f.z - pz) * z;
      if (Math.hypot(x - C, y - C) < R - 4 * P && map.isKnown(f.x, f.z)) drawMark(g, 'nuotio', '#e07b2a', x, y, mp);
    }
    for (const m of map.markers) {
      const x = C + (m.x - px) * z, y = C + (m.z - pz) * z;
      if (Math.hypot(x - C, y - C) < R - 4 * P) drawMark(g, m.type, m.color, x, y, mp);
    }
    // reunan varjo: kartta painuu kehyksen alle
    const vg = g.createRadialGradient(C, C, R * 0.7, C, C, R);
    vg.addColorStop(0, 'rgba(40, 24, 10, 0)'); vg.addColorStop(1, 'rgba(40, 24, 10, 0.38)');
    g.fillStyle = vg; g.fillRect(0, 0, this.cv.width, this.cv.height);
    g.restore();
    // pelaaja: nuoli katseen suuntaan
    const S = P * 0.55;
    g.save(); g.translate(C, C); g.rotate(-pl.facing + Math.PI);
    g.beginPath(); g.moveTo(0, -9 * S); g.lineTo(6 * S, 6 * S); g.lineTo(0, 2.2 * S); g.lineTo(-6 * S, 6 * S); g.closePath();
    g.lineJoin = 'round'; g.strokeStyle = '#f4e8cc'; g.lineWidth = 3 * S; g.stroke();
    g.fillStyle = '#9c2a14'; g.fill(); g.strokeStyle = '#2a140a'; g.lineWidth = S; g.stroke();
    g.restore();
    g.drawImage(this.frame, 0, 0);
  }

  // ---------- tilavaikutukset kartan ulkokehällä ----------
  // ulkokehällä: ensimmäinen vasemmalla hieman keskilinjan alapuolella, seuraavat vuorotellen ylös ja alas kaarta pitkin
  slot(i) {
    const r = RO + FXR + 3, C = RO + 1, step = (FXR * 2 + 4) / r;   // pieni rako kehykseen ja toisiinsa
    const k = Math.ceil(i / 2) * (i % 2 ? 1 : -1), a = 153 * Math.PI / 180 + k * step;
    return { x: (C + Math.cos(a) * r) * this.K, y: (C + Math.sin(a) * r) * this.K };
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
