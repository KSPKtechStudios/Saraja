// Luolien pohja (ohje 294): suuaukon paikka vaaran seinämästä ja satunnainen, kiemurteleva tunneliverkko alaspäin.
// Pelkkää laskentaa ilman three.js:ää, joten sitä voi testata nodella. Verkko ja pelilogiikka: caves.js.
//
// Luola on janojen joukko ylhäältä katsottuna. Tunnelit eivät mene päällekkäin, joten jokaisella pisteellä on yksi lattia
// ja yksi katto. sample(x, z) palauttaa: t = metrejä seinästä sisään (alle 0 = kallion sisällä), f = lattia, c = katto,
// s = matka suuaukolta tunnelia pitkin.
import { BIOME } from './terrain.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
export function rngOf(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const OUT = 4;            // tunnelin akseli alkaa näin monta metriä suuaukon ulkopuolelta
const BIN = 8;                   // janahaun ruudukko

// Luolien paikat yhdellä vaaralla: 0, 1 tai 2 suuaukkoa jyrkkään seinämään
export function caveSites(T, cell, seed) {
  const key = Math.imul(cell.i, 73856093) ^ Math.imul(cell.j, 19349663) ^ Math.imul(seed | 0, 83492791);
  const R = rngOf(key), roll = R(), want = roll < 0.35 ? 0 : roll < 0.8 ? 1 : 2;
  if (!want) return [];
  const hill = (x, z) => T.regions(x, z).hill, list = [];
  for (let k = 0; k < 90; k++) {
    const a = k / 90 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), jit = R();
    let r = 24, px = 0, pz = 0, hit = false;
    for (; r < 300; r += 6) { px = cell.x + ca * r; pz = cell.z + sa * r; if (hill(px, pz) < 0) { hit = r > 24; break; } }
    if (!hit) continue;
    // alarinteen suunta 5 m matkalta, siitä jyrkän osan juuri
    const gx = T.height(px + 5, pz) - T.height(px - 5, pz), gz = T.height(px, pz + 5) - T.height(px, pz - 5), l = Math.hypot(gx, gz);
    if (l < 5) continue;
    const dx = gx / l, dz = gz / l;                          // sisään päin (ylämäkeen)
    let u = -14; const at = (q) => T.height(px + dx * q, pz + dz * q);
    while (u < 10 && at(u + 1.5) - at(u) < 0.85) u += 0.5;
    if (u >= 10) continue;
    const y = at(u), up = at(u + 9) - y;
    if (y < 4.5 || up < 6.2) continue;
    let bad = false;                                          // edessä kuivaa, melko tasaista maata
    for (const q of [3, 6, 10, 15, 22]) { const h = at(u - q); if (h < 0.8 || h > y + 1.6 || h < y - 5) bad = true; }
    for (const v of [-3, 3]) { const h = T.height(px + dx * (u + 7) - dz * v, pz + dz * (u + 7) + dx * v) - y; if (h < 3.6) bad = true; }
    if (bad) continue;
    list.push({ x: px + dx * u, z: pz + dz * u, dx, dz, y, sc: up + jit * 5 });
  }
  list.sort((a, b) => b.sc - a.sc);
  const out = [];
  for (const s of list) {
    if (out.length >= want) break;
    if (out.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < 110)) continue;
    const c = Cave.make(T, s, R() < 0.38, (key ^ Math.imul(out.length + 1, 2654435761)) >>> 0, out);
    if (c) out.push(c);
  }
  return out;
}

function segSeg(a, b) {   // kahden janan lyhin etäisyys vaakatasossa
  const pd = (px, pz, s) => { const q = clamp(((px - s.ax) * s.ex + (pz - s.az) * s.ez) / s.l2, 0, 1); return Math.hypot(s.ax + s.ex * q - px, s.az + s.ez * q - pz); };
  const cr = (ox, oz, px, pz, qx, qz) => (px - ox) * (qz - oz) - (pz - oz) * (qx - ox);
  if (cr(a.ax, a.az, a.bx, a.bz, b.ax, b.az) * cr(a.ax, a.az, a.bx, a.bz, b.bx, b.bz) < 0 && cr(b.ax, b.az, b.bx, b.bz, a.ax, a.az) * cr(b.ax, b.az, b.bx, b.bz, a.bx, a.bz) < 0) return 0;
  return Math.min(pd(a.ax, a.az, b), pd(a.bx, a.bz, b), pd(b.ax, b.az, a), pd(b.bx, b.bz, a));
}

export class Cave {
  // Kokeilee muutaman pohjan ja ottaa pisimmän. Palauttaa null, jos kallioon ei mahdu kunnollista luolaa.
  static make(T, site, big, seed, others = []) {
    let best = null;
    for (let k = 0; k < 10; k++) {
      const c = new Cave(T, site, big, (seed + k * 7919) >>> 0, others);
      if (!best || c.main > best.main) best = c;
      if (best.main >= best.goal) break;
    }
    return best && best.main >= best.goal * 0.6 ? best : null;
  }

  constructor(T, site, big, seed, others) {
    Object.assign(this, { T, x: site.x, z: site.z, dx: site.dx, dz: site.dz, y: site.y, big, seed, id: `${Math.round(site.x)}:${Math.round(site.z)}` });
    this.nodes = []; this.segs = []; this.bins = new Map(); this.pools = [];
    this.layout(rngOf(seed), others);
  }

  // Solmu: paikka, lattian korkeus, säde ja katon korkeus. room = kammio (lattia tasainen koko alalla).
  node(x, z, y, r, h, o = {}) { const n = { x, z, y, r, h, s: 0, room: false, deg: 0, ...o }; this.nodes.push(n); return n; }
  link(a, b) {
    const ex = b.x - a.x, ez = b.z - a.z, l = Math.hypot(ex, ez), s = { a, b, ax: a.x, az: a.z, bx: b.x, bz: b.z, ex, ez, l, l2: l * l, fa: a.room ? a.r * 0.85 : 0, fb: b.room ? b.r * 0.85 : 0 };
    s.ra = a.room ? a.rt : a.r; s.rb = b.room ? b.rt : b.r;   // kammioon tullaan tunnelin levyisenä
    s.ha = a.room ? 2.9 : a.h; s.hb = b.room ? 2.9 : b.h;
    if (!b.s) b.s = a.s + l;
    a.deg++; b.deg++;
    this.segs.push(s); return s;
  }
  // Mahtuuko kammio tai tunneli: ei muiden tunnelien päälle ja kalliota jää katon yläpuolelle
  fits(a, x, z, y, r, h, others) {
    const T = this.T, s = { ax: a.x, az: a.z, bx: x, bz: z, ex: x - a.x, ez: z - a.z }; s.l2 = s.ex * s.ex + s.ez * s.ez;
    for (const o of this.segs) {
      if (o.a === a || o.b === a) {   // samasta solmusta lähtevien välissä oltava selvä kulma
        const p = o.a === a ? o.b : o.a, c = ((p.x - a.x) * s.ex + (p.z - a.z) * s.ez) / (o.l * Math.sqrt(s.l2));
        if (c > 0.35) return false;
        if (Math.hypot(p.x - x, p.z - z) < p.r + r + 2) return false;
        continue;
      }
      if (segSeg(s, o) < Math.max(o.a.r, o.b.r) + Math.max(1.9, 0) + 1.8) return false;
      const q = clamp(((x - o.ax) * o.ex + (z - o.az) * o.ez) / o.l2, 0, 1);
      if (Math.hypot(o.ax + o.ex * q - x, o.az + o.ez * q - z) < Math.max(o.a.r, o.b.r) + r + 1.8) return false;
    }
    for (const c of others) for (const n of c.nodes) if (Math.hypot(n.x - x, n.z - z) < 30) return false;
    for (let k = 1; k <= 3; k++) {
      const q = k / 3, rr = k === 3 ? r : 2, yy = lerp(a.y, y, q) + (k === 3 ? h : 3.2) + 1.6;
      for (let i = 0; i < 6; i++) { const an = i * 1.047; if (T.height(a.x + s.ex * q + Math.cos(an) * rr, a.z + s.ez * q + Math.sin(an) * rr) < yy) return false; }
    }
    return true;
  }

  layout(R, others) {
    const big = this.big, D0 = Math.atan2(this.dx, this.dz), rnd = (a, b) => a + R() * (b - a);
    this.goal = big ? 17 + Math.floor(R() * 7) : 6 + Math.floor(R() * 4);
    const at = (q) => [this.x + this.dx * q, this.z + this.dz * q];
    // suuaukko: suora, lähes tasainen käytävä kallion sisään
    let n = this.node(...at(-OUT), this.y, 2.3, 3.5), m = this.node(...at(4), this.y - 0.1, 2.25, 3.4);
    this.link(n, m); n = this.node(...at(11.5), this.y - 1.6, 1.9, 2.9); this.link(m, n);
    let dir = D0, turn = R() < 0.5 ? 1 : -1, run = 0, since = 0;
    const every = big ? 4 : 3;                                // kammio noin joka 3.-4. solmu
    const grow = (from, d0, o) => {                           // yksi askel: kokeillaan suuntia, kunnes mahtuu
      for (let k = 0; k < 16; k++) {
        const wild = k / 16, a = d0 + o.bend * (1 - wild) + (R() - 0.5) * (0.7 + wild * 3.2);
        const r = o.room ? rnd(...o.room) : R() < 0.22 ? rnd(1.25, 1.45) : rnd(1.6, 2.2);
        const gap = rnd(6, 10), len = gap + (o.room ? r * 0.85 : 0) + (from.room ? from.r * 0.85 : 0);
        const drop = gap * rnd(...o.fall), h = o.room ? clamp(r * rnd(0.75, 1.15), 3.6, 8.5) : rnd(2.7, 3.5);
        const x = from.x + Math.sin(a) * len, z = from.z + Math.cos(a) * len, y = from.y - drop;
        if (!this.fits(from, x, z, y, r, h, others)) continue;
        const nn = this.node(x, z, y, r, h, { room: !!o.room, rt: rnd(1.6, 2.1), main: !!o.main });
        this.link(from, nn); return [nn, a];
      }
      return null;
    };
    this.main = 0;
    while (this.main < this.goal) {
      if (run-- <= 0) { turn = -turn; run = 1 + Math.floor(R() * (big ? 4 : 3)); }   // kiemurtelu: mutka jatkuu hetken samaan suuntaan
      const last = this.main === this.goal - 1, room = last ? (big ? [6.5, 8.5] : [4.6, 6]) : since >= every - 1 && R() < 0.75 ? (big ? [4, 6.5] : [3.4, 4.8]) : null;
      const g = grow(n, dir, { bend: turn * rnd(0.35, 0.95), room, fall: big ? [0.24, 0.5] : [0.2, 0.44], main: true });
      if (!g) break;
      [n, dir] = g; since = room ? 0 : since + 1; this.main++;
    }
    n.end = true; this.end = n;
    // Sivuhaarat: umpikujia ja pieniä kammioita
    const from = this.nodes.filter((q, i) => i > 2 && !q.end);
    let left = big ? 5 + Math.floor(R() * 4) : 1 + Math.floor(R() * 2);
    for (let k = 0; k < 40 && left > 0 && from.length; k++) {
      let b = from[Math.floor(R() * from.length)]; if (b.deg > 2) continue;
      let d = R() * 6.283, steps = 1 + Math.floor(R() * (big ? 4 : 2)), ok = 0;
      for (let i = 0; i < steps; i++) {
        const g = grow(b, d, { bend: (R() - 0.5) * 1.6, room: i === steps - 1 && R() < 0.6 ? [2.8, 4.4] : null, fall: [-0.05, 0.38] });
        if (!g) break;
        [b, d] = g; b.side = true; ok++;
      }
      if (ok) { b.tip = true; left--; }
    }
    // Suuressa luolassa jokin haara voi yhtyä takaisin käytävään: silmukka
    if (big) for (const a of this.nodes.filter((q) => q.tip)) for (const b of this.nodes) {
      const d = Math.hypot(a.x - b.x, a.z - b.z), gap = d - (a.room ? a.r * 0.85 : 0) - (b.room ? b.r * 0.85 : 0);
      if (a === b || b.end || b.deg > 3 || a.deg > 1 || d > 22 || gap < 4 || Math.abs(a.y - b.y) / gap > 0.5) continue;
      if (this.segs.some((o) => o.a !== a && o.b !== a && o.a !== b && o.b !== b && segSeg({ ax: a.x, az: a.z, bx: b.x, bz: b.z, ex: b.x - a.x, ez: b.z - a.z, l2: d * d }, o) < Math.max(o.a.r, o.b.r) + 3.6)) continue;
      const clear = [a, b].every((q) => this.segs.every((o) => (o.a !== q && o.b !== q) || (() => { const p = o.a === q ? o.b : o.a, w = q === a ? b : a; return ((p.x - q.x) * (w.x - q.x) + (p.z - q.z) * (w.z - q.z)) / (o.l * d) < 0.35; })()));
      if (clear) { this.link(a, b); this.loops = (this.loops || 0) + 1; }
    }
    // Lammikot kammioiden lattiaan
    for (const q of this.nodes) if (q.room && R() < 0.75) { const a = R() * 6.283, d = R() * q.r * 0.4; this.pools.push({ x: q.x + Math.sin(a) * d, z: q.z + Math.cos(a) * d, y: q.y, r: q.r * rnd(0.28, 0.45) }); }
    // Hakuruudukko ja rajat
    this.box = [1e9, 1e9, -1e9, -1e9]; this.low = 1e9;
    const put = (x0, z0, x1, z1, e) => { for (let j = Math.floor(z0 / BIN); j <= Math.floor(z1 / BIN); j++) for (let i = Math.floor(x0 / BIN); i <= Math.floor(x1 / BIN); i++) { const k = i * 65536 + j; let b = this.bins.get(k); if (!b) this.bins.set(k, b = []); b.push(e); } };
    const PAD = 4.5;
    for (const s of this.segs) { const r = Math.max(s.ra, s.rb) + PAD; put(Math.min(s.ax, s.bx) - r, Math.min(s.az, s.bz) - r, Math.max(s.ax, s.bx) + r, Math.max(s.az, s.bz) + r, s); }
    for (const q of this.nodes) {
      const r = q.r + PAD; if (q.room) put(q.x - r, q.z - r, q.x + r, q.z + r, q);
      this.box[0] = Math.min(this.box[0], q.x - r); this.box[1] = Math.min(this.box[1], q.z - r); this.box[2] = Math.max(this.box[2], q.x + r); this.box[3] = Math.max(this.box[3], q.z + r);
      this.low = Math.min(this.low, q.y);
    }
  }

  sample(x, z) {
    const b = this.bins.get(Math.floor(x / BIN) * 65536 + Math.floor(z / BIN));
    if (!b) return null;
    const T = this.T;
    // seinän mutkat: epätasainen kallio
    const wob = T.nDetail(x * 0.24 + 11, z * 0.24 - 7) * 0.4 + T.nDetail(x * 0.7 - 30, z * 0.7 + 18) * 0.14;
    let W = 0, F = 0, H = 0, RR = 0, S = 0, tm = -1e9;
    for (const e of b) {
      let t, f, h, r, s;
      if (e.l2) {
        const q = clamp(((x - e.ax) * e.ex + (z - e.az) * e.ez) / e.l2, 0, 1), m = q * e.l;
        r = lerp(e.ra, e.rb, q); t = r - Math.hypot(e.ax + e.ex * q - x, e.az + e.ez * q - z);
        const k = clamp((m - e.fa) / Math.max(1, e.l - e.fa - e.fb), 0, 1);
        f = lerp(e.a.y, e.b.y, k * k * (3 - 2 * k) * 0.35 + k * 0.65); h = lerp(e.ha, e.hb, q); s = lerp(e.a.s, e.b.s, q);
      } else { r = e.r; t = r - Math.hypot(e.x - x, e.z - z); f = e.y; h = e.h; s = e.s; }
      if (t < -PADT) continue;
      const w = Math.exp(Math.min(t, 3) * 2.2);
      W += w; F += f * w; H += h * w; RR += r * w; S += s * w; tm = Math.max(tm, t);
    }
    if (tm < -PADT || !W) return null;
    F /= W; H /= W; RR /= W; S /= W;
    const u = S - OUT;                                        // matka suuaukon tasosta sisään
    const t = tm + wob * smooth(-1, 3, u);
    let f = F + (T.nDetail(x * 0.35 + 5, z * 0.35) * 0.13 + T.nDetail(x * 1.1, z * 1.1 + 40) * 0.05) * smooth(1, 5, u);
    for (const p of this.pools) { const d = Math.hypot(p.x - x, p.z - z); if (d < p.r * 1.6) f -= 0.3 * (1 - smooth(p.r * 0.55, p.r * 1.3, d + T.nDetail(x * 0.5, z * 0.5) * p.r * 0.35)); }
    let surf = null;
    if (u < 24) { surf = T.height(x, z); if (u < 2.5) f = lerp(Math.min(surf, this.y + 0.3) - 0.03, f, smooth(0, 2.5, u)); }
    // katto: seinä nousee jyrkästi ja kaartuu holviksi
    const k = clamp(t / Math.min(RR, 3.2), 0, 1), arch = Math.pow(1 - Math.pow(1 - k, 2.3), 0.435);
    const c = f + Math.max(0, (H + (T.nDetail(x * 0.3 + 70, z * 0.3) * 0.16 + T.nDetail(x * 0.9 - 8, z * 0.9 + 3) * 0.07) * H * smooth(0, 4, u)) * arch);
    return { t, f, c, s: S, u, surf, r: RR };
  }
}
const PADT = 3.5;
