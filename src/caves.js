// Luolat pelissä (ohje 294): tunnelien verkko, törmäykset, pimeys ja kosteus. Pohja lasketaan tiedostossa cavegen.js.
// Luola on oikealla paikallaan maaston alla: maastoverkkoon leikataan suuaukko, eikä sisään mennessä ole latausta.
// Mobit ja aarteet lisätään myöhemmin: paikat ovat valmiina (cave.nodes: room = kammio, tip = haaran pää, end = perimmäinen kammio).
import * as THREE from 'three';
import { BIOME } from './terrain.js';
import { caveSites } from './cavegen.js';
import * as TX from './textures.js';
import * as M from './models.js';

const TILE = 16, G = 0.5, N = TILE / G;        // verkon ruutu 0,5 m: sama kuin pelaajan jalkojen alla oleva maastoruudukko
const SEE = 250, FULL = 95;                    // suuaukko näkyy kaukaa, koko luola rakennetaan vasta lähellä
const WALL = 0.42, HEAD = 1.95;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 974711); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

const uK = { value: 0 };                       // 1 = pelaaja syvällä: koko näkymä on jo pimennetty, verkon omaa himmennystä ei tarvita
// Märkä kallio: päivänvalo yltää vain suuaukon lähelle (vCv.x), kosteat kohdat kiiltävät soihdun valossa (vCv.y)
function caveMaterial() {
  const m = new THREE.MeshPhongMaterial({ map: TX.cliffTexture(), vertexColors: true, side: THREE.DoubleSide, shininess: 26, specular: 0xb8c4c8 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uK = uK;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cv; varying vec2 vCv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCv = cv;');
    const lights = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= caveDay;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCv; uniform float uK;')
      .replace('#include <specularmap_fragment>', 'float specularStrength = 0.06 + smoothstep(0.35, 0.8, vCv.y) * 0.94;')
      .replace('#include <lights_fragment_begin>', 'float caveDay = mix(vCv.x, 1.0, uK);\n' + lights + '\nirradiance *= caveDay;');
  };
  m.customProgramCacheKey = () => 'luola';
  return m;
}

// Kerää kolmioita: tahkokohtainen normaali, väri ja tekstuuri maailmakoordinaateista
class Tris {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.cv = []; }
  tri(a, b, c, col, day, wet) {   // a, b, c = [x, y, z]; väri ja kosteus tahkolle, päivänvalo kärjille
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz);
    if (l < 1e-7) return;
    nx /= l; ny /= l; nz /= l;
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), S = 0.16; let k = 0;
    for (const q of [a, b, c]) {
      this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); this.c.push(col[0], col[1], col[2]);
      if (ay > ax && ay > az) this.u.push(q[0] * S, q[2] * S); else if (ax > az) this.u.push(q[2] * S, q[1] * S); else this.u.push(q[0] * S, q[1] * S);
      this.cv.push(typeof day === 'number' ? day : day[k], wet); k++;
    }
  }
  // Pitkät tahkot jaetaan reunojen keskipisteistä ja keskipisteitä siirretään kohinalla: röpelöistä kalliota, ei pitkiä piikkejä.
  // Keskipiste riippuu vain reunan päistä, joten vierekkäisten kolmioiden väliin ei jää rakoja.
  crag(a, b, c, col, day, wet, T, lv = 2) {
    const L = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 0.85, sp = lv > 0 ? [L(a, b), L(b, c), L(c, a)] : [false, false, false], cnt = sp[0] + sp[1] + sp[2];
    if (!cnt) { const k = 0.95 + hash(Math.round((a[0] + b[0] + c[0]) * 9), Math.round((a[1] + b[1] + c[1]) * 9), 3) * 0.1; this.tri(a, b, c, [col[0] * k, col[1] * k, col[2] * k], day, wet); return; }
    const mid = (p, q) => { const x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, z = (p[2] + q[2]) / 2, k = Math.min(0.14, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * 0.08); return [x + T.nDetail(x * 0.9 + y * 1.3, z * 0.9 - y) * k, y + T.nDetail(x * 1.1 - 40, z * 1.1 + y) * k, z + T.nDetail(x * 0.9 - y * 1.1 + 80, z * 0.9 + y * 0.7) * k]; };
    const P = [a, b, c], D = day, M = [0, 1, 2].map((i) => (sp[i] ? mid(P[i], P[(i + 1) % 3]) : null)), E = [0, 1, 2].map((i) => (D[i] + D[(i + 1) % 3]) / 2);
    const go = (x, y, z, dx, dy, dz) => this.crag(x, y, z, col, [dx, dy, dz], wet, T, lv - 1);
    if (cnt === 3) { go(a, M[0], M[2], D[0], E[0], E[2]); go(M[0], b, M[1], E[0], D[1], E[1]); go(M[2], M[1], c, E[2], E[1], D[2]); go(M[0], M[1], M[2], E[0], E[1], E[2]); return; }
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3, k = (i + 2) % 3;
      if (cnt === 1 && M[i]) { go(P[i], M[i], P[k], D[i], E[i], D[k]); go(M[i], P[j], P[k], E[i], D[j], D[k]); return; }
      if (cnt === 2 && !M[i]) { go(P[k], M[k], M[j], D[k], E[k], E[j]); go(M[k], P[i], P[j], E[k], D[i], D[j]); go(M[k], P[j], M[j], E[k], D[j], E[j]); return; }
    }
  }
  geometry() {
    // tahkojen normaalit pehmennetään osin naapureihin: kulumaa, ei kristallia
    const m = new Map(), p = this.p, n = this.n, K = (i) => Math.round(p[i] * 50) * 73856093 ^ Math.round(p[i + 1] * 50) * 19349663 ^ Math.round(p[i + 2] * 50) * 83492791;
    for (let i = 0; i < p.length; i += 3) { const k = K(i); let e = m.get(k); if (!e) m.set(k, e = [0, 0, 0]); e[0] += n[i]; e[1] += n[i + 1]; e[2] += n[i + 2]; }
    for (let i = 0; i < p.length; i += 3) { const e = m.get(K(i)), l = Math.hypot(e[0], e[1], e[2]) || 1, x = n[i] * 0.3 + e[0] / l * 0.7, y = n[i + 1] * 0.3 + e[1] / l * 0.7, z = n[i + 2] * 0.3 + e[2] / l * 0.7, q = Math.hypot(x, y, z) || 1; n[i] = x / q; n[i + 1] = y / q; n[i + 2] = z / q; }
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('cv', f(this.cv, 2));
    g.computeBoundingSphere(); return g;
  }
}
const dayAt = (u) => (u <= 0.5 ? 1 : Math.exp(-(u - 0.5) / 3.1));

export class Caves {
  constructor(scene, world) {
    this.scene = scene; this.world = world; this.T = world.terrain; this.on = world.gen !== 1;   // vanhoissa maailmoissa ei ole vaaroja
    this.cells = new Map(); this.active = []; this.inside = null; this.k = 0; this.drips = [];
    this.rocks = [1, 2, 3, 4].map((i) => { const g = M.makeTalusRock(i); return (g.index ? g.toNonIndexed() : g).attributes.position.array; });
    uK.value = 0;
  }

  // ---------- Haku ----------
  cellCaves(i, j) {
    const k = i * 65536 + j; let L = this.cells.get(k);
    if (!L) { const c = this.T.cell(i, j); this.cells.set(k, L = c.biome === BIOME.VAARA ? caveSites(this.world.pohja, { x: c.x, z: c.z, i, j }, this.world.seed) : []); }
    return L;
  }
  near(x, z, r) {   // luolat, joiden suuaukko on alle r metrin päässä
    if (!this.on) return [];
    const R = 340, m = r + 330, out = [];
    for (let j = Math.floor((z - m) / R); j <= Math.floor((z + m) / R); j++) for (let i = Math.floor((x - m) / R); i <= Math.floor((x + m) / R); i++) {
      const c = this.T.cell(i, j); if (c.biome !== BIOME.VAARA || Math.hypot(c.x - x, c.z - z) > r + 320) continue;
      for (const q of this.cellCaves(i, j)) if (Math.hypot(q.x - x, q.z - z) < r) out.push(q);
    }
    return out;
  }
  nearest(x, z, big = null, r = 2600) {   // kehitystyökaluille
    return this.near(x, z, r).filter((c) => big === null || c.big === big).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  }
  mouths(cx, cz, S) { return this.on ? this.near((cx + 0.5) * S, (cz + 0.5) * S, S * 0.71 + 14) : []; }
  // Onko piste suuaukon edustalla tai aukossa (sinne ei kasvillisuutta eikä lohkareita)
  static clear(list, x, z, pad = 0) {
    for (const c of list) { const ox = x - c.x, oz = z - c.z, u = ox * c.dx + oz * c.dz, v = Math.abs(ox * c.dz - oz * c.dx); if (u > -9 && u < 9 && v < 2.6 + pad + (u < 0 ? -u * 0.15 : 0)) return true; }
    return false;
  }
  // Maaston piste tunnelin ilmatilassa: siitä leikataan reikä maastoverkkoon
  // 1 = tunnelin ilmassa, 2 = tunnelin lattian tasalla (saa leikata mukana), 0 = kalliota (kolmio säilyy aukon reunana)
  static cut(list, x, h, z) {
    for (const c of list) { if (Math.abs(x - c.x) > 16 || Math.abs(z - c.z) > 16) continue; const s = c.sample(x, z); if (s && s.t > 0.13 && s.u > -1 && s.u < 16 && h < s.c - 0.16) return s.u > 0 && h > s.f + 0.22 ? 1 : 2; }
    return 0;
  }

  // ---------- Missä ollaan ----------
  locate(x, z, y) {
    for (const c of this.active) {
      const b = c.box; if (x < b[0] || z < b[1] || x > b[2] || z > b[3]) continue;
      const s = c.sample(x, z); if (!s || s.u <= 0 || s.t < -0.6) continue;
      const surf = s.surf ?? this.T.height(x, z);
      if (surf <= s.c + 0.4 ? s.t > 0 || y < surf - 0.5 : y < (s.c + surf) / 2) return c;
    }
    return null;
  }
  refresh(p) { return this.inside = this.active.length ? this.locate(p.x, p.z, p.y) : null; }
  // Maan korkeus pelaajan näkökulmasta (world.ground)
  height(x, z) { if (this.inside) { const s = this.inside.sample(x, z); if (s && s.u > 0) return s.f; } return this.T.height(x, z); }
  // Maan korkeus esineelle, joka on korkeudella y (luolaan pudotettu tavara jää luolan lattialle)
  heightAt(x, z, y) {
    const c = this.locate(x, z, y); if (c) return c.sample(x, z).f;
    const h = this.T.height(x, z); return this.on && h - y > 3 ? y : h;
  }
  open(x, y, z) {   // ilmaa (kamera, nuoli)
    const c = this.inside, s = c && c.sample(x, z);
    if (s && s.t > 0.22 && y > s.f + 0.15 && y < s.c - 0.2) return true;
    return (!s || s.surf !== null) && y > this.T.height(x, z) + 0.3;
  }

  // Seinät, tippukivet ja katto
  collide(pos, vel) {
    const c = this.inside; if (!c) return;
    for (let k = 0; k < 4; k++) {
      const s = c.sample(pos.x, pos.z);
      if (!s) { if (this.last) { pos.x = this.last[0]; pos.z = this.last[1]; } break; }
      if (s.t >= WALL || (s.surf !== null && s.surf < s.f + 0.9)) break;
      const e = 0.12, q = (dx, dz) => c.sample(pos.x + dx, pos.z + dz)?.t ?? s.t - 1;
      let gx = (q(e, 0) - q(-e, 0)) / (2 * e), gz = (q(0, e) - q(0, -e)) / (2 * e); const l = Math.hypot(gx, gz) || 1;
      const m = Math.min(0.5, (WALL - s.t) / Math.max(0.5, l)) + 0.004; pos.x += gx / l * m; pos.z += gz / l * m;
    }
    for (const r of c.props || []) {
      const dx = pos.x - r[0], dz = pos.z - r[1], d = Math.hypot(dx, dz), m = r[2] + 0.32;
      if (d < m && d > 1e-4 && pos.y < r[3]) { pos.x = r[0] + dx / d * m; pos.z = r[1] + dz / d * m; }
    }
    const s = c.sample(pos.x, pos.z);
    if (s && s.t > 0.2) { this.last = [pos.x, pos.z]; if (pos.y + HEAD > s.c && vel.y > 0) { vel.y = 0; pos.y = Math.max(s.f, s.c - HEAD); } }
  }

  // ---------- Verkko ----------
  start(c) {
    c.group = new THREE.Group(); c.tiles = new Map(); c.props = []; this.mat ||= caveMaterial();
    const seen = new Set(); c.todo = [];
    for (const k of c.bins.keys()) { const j = ((k % 65536) + 98304) % 65536 - 32768, i = Math.round((k - j) / 65536), a = Math.floor(i * 8 / TILE), b = Math.floor(j * 8 / TILE), q = a + ',' + b; if (!seen.has(q)) { seen.add(q); c.todo.push([a, b, Math.hypot((a + 0.5) * TILE - c.x, (b + 0.5) * TILE - c.z)]); } }
    c.todo.sort((a, b) => a[2] - b[2]);
    this.portal(c); this.scene.add(c.group);
  }
  stop(c) { this.scene.remove(c.group); c.group.traverse((o) => o.geometry?.dispose()); c.group = null; c.todo = null; c.tiles = null; }

  tile(c, a, b) {
    const x0 = a * TILE, z0 = b * TILE, W = N + 1, S = new Array(W * W), T = this.T, B = new Tris();
    let any = false;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const s = S[j * W + i] = c.sample(x0 + i * G, z0 + j * G); if (s && s.t > 0) any = true; }
    if (!any) return;
    const nd = (x, z) => T.nDetail(x, z) * 0.5 + 0.5;
    const paint = (up, x, y, z, s) => {   // kallion väri: tumma, kostea; lattialla ruskeaa soraa ja mutaa
      const n = nd(x * 0.16 + 3, z * 0.16 + y * 0.2), w = nd(x * 0.33 - 20, z * 0.33 + y * 0.12 + 9), f = 0.9 + hash(Math.round(x * 20), Math.round(z * 20), 5) * 0.2;
      let r = 0.6 - w * 0.2, g = 0.65 - w * 0.19, bl = 0.72 - w * 0.17;
      if (up) { const m = smooth(0.3, 0.65, n); r += (0.42 - r) * m; g += (0.38 - g) * m; bl += (0.33 - bl) * m; }
      if (s.u < 9) { const m = smooth(9, 1, s.u) * smooth(0.35, 0.7, n) * 0.7; r += (0.36 - r) * m; g += (0.46 - g) * m; bl += (0.22 - bl) * m; }   // sammalta suulla
      const ao = up ? 0.55 + 0.45 * smooth(0, 1, s.t) : 0.72 + 0.28 * smooth(3, 0.4, s.c - s.f - 1);
      return [[r * f * ao, g * f * ao, bl * f * ao], w];
    };
    const keep = (up, m, s) => { if (s.surf === null) return true; const h = T.height(m[0], m[2]); return up ? s.u > -1.3 : s.u > 0.2 && m[1] < h + 0.55; };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const q = [S[j * W + i], S[j * W + i + 1], S[(j + 1) * W + i + 1], S[(j + 1) * W + i]];
      if (!q.some((s) => s && s.t > 0)) continue;
      const P = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => [x0 + (i + u) * G, z0 + (j + v) * G]), poly = [];
      for (let k = 0; k < 4; k++) {
        const s = q[k], n = q[(k + 1) % 4], t0 = s ? s.t : -1, t1 = n ? n.t : -1, p = P[k], r = P[(k + 1) % 4];
        if (t0 > 0) poly.push([p[0], p[1], s.f, s.c, s]);
        if (t0 > 0 !== t1 > 0) { const w = t0 / (t0 - t1), x = p[0] + (r[0] - p[0]) * w, z = p[1] + (r[1] - p[1]) * w, A = s || n, C = n || s, f = A.f + (C.f - A.f) * w; poly.push([x, z, f, f, t0 > 0 ? s : n]); }
      }
      for (let k = 1; k + 1 < poly.length; k++) {
        const A = poly[0], C = poly[k], D = poly[k + 1], s = A[4], mx = (A[0] + C[0] + D[0]) / 3, mz = (A[1] + C[1] + D[1]) / 3, day = [dayAt(A[4].u), dayAt(C[4].u), dayAt(D[4].u)];
        const fy = (A[2] + C[2] + D[2]) / 3, cy = (A[3] + C[3] + D[3]) / 3;
        if (keep(true, [mx, fy, mz], s)) { const [col, w] = paint(true, mx, fy, mz, s); B.tri([A[0], A[2], A[1]], [D[0], D[2], D[1]], [C[0], C[2], C[1]], col, day, w); }
        if (keep(false, [mx, Math.min(A[3], C[3], D[3]), mz], s)) { const [col, w] = paint(false, mx, cy, mz, s); B.crag([A[0], A[3], A[1]], [C[0], C[3], C[1]], [D[0], D[3], D[1]], col, day, w + 0.08, T); }
      }
    }
    this.decor(c, B, x0, z0, paint);
    if (!B.p.length) return;
    const m = new THREE.Mesh(B.geometry(), this.mat); m.receiveShadow = true; c.group.add(m);
    for (const p of c.pools) if (Math.floor(p.x / TILE) === a && Math.floor(p.z / TILE) === b) {
      this.poolMat ||= new THREE.MeshPhongMaterial({ color: 0x0c1414, specular: 0xc8d8d8, shininess: 150, transparent: true, opacity: 0.8, depthWrite: false });
      const g = new THREE.Mesh(new THREE.CircleGeometry(p.r * 1.5, 18).rotateX(-Math.PI / 2), this.poolMat); g.position.set(p.x, p.y - 0.13, p.z); c.group.add(g);
    }
  }

  // Tippukivet, pylväät ja lohkareet
  decor(c, B, x0, z0, paint) {
    const C2 = 1.25, sd = c.seed;
    const cone = (x, z, y, len, r, dir, s, k) => {
      const n = 5, rings = 3, P = [], lean = [(hash(k, 1, sd) - 0.5) * 0.12 * len, (hash(k, 2, sd) - 0.5) * 0.12 * len];
      for (let i = 0; i <= rings; i++) { const v = i / rings, rr = r * Math.pow(1 - v, 0.8) * (0.85 + hash(k, 10 + i, sd) * 0.3); P.push(Array.from({ length: n }, (_, q) => { const a = q / n * 6.283 + k; return [x + lean[0] * v + Math.cos(a) * rr, y + dir * len * v, z + lean[1] * v + Math.sin(a) * rr]; })); }
      const day = dayAt(s.u);
      for (let i = 0; i < rings; i++) for (let q = 0; q < n; q++) {
        const [a, b, d, e] = [P[i][q], P[i][(q + 1) % n], P[i + 1][q], P[i + 1][(q + 1) % n]], [col] = paint(false, a[0], a[1], a[2], s), m = 1.05 + i * 0.12, cc = [col[0] * m, col[1] * m * 0.97, col[2] * m * 0.9];
        if (dir < 0) { B.tri(a, b, d, cc, day, 0.85); B.tri(b, e, d, cc, day, 0.85); } else { B.tri(a, d, b, cc, day, 0.7); B.tri(b, d, e, cc, day, 0.7); }
      }
    };
    for (let j = Math.ceil(z0 / C2); j * C2 < z0 + TILE; j++) for (let i = Math.ceil(x0 / C2); i * C2 < x0 + TILE; i++) {
      const R = (q) => hash(i * 7 + q, j * 13 - q, sd), x = i * C2 + (R(1) - 0.5) * 0.9, z = j * C2 + (R(2) - 0.5) * 0.9, s = c.sample(x, z);
      if (!s || s.t < 0.3 || s.u < 7) continue;
      const H = s.c - s.f, side = s.t < 0.95, big = s.r > 2.7, path = !side && !big, k = i * 4099 + j;
      if (R(3) < (big ? 0.34 : 0.22)) {                       // katosta: jättää kulkutilan, seinän vieressä voi ulottua alemmas
        const room = H - (side || R(4) < 0.25 && big ? 0.9 : 2.35);
        if (room > 0.2) cone(x, z, s.c + 0.12, Math.min(room, 0.3 + R(5) ** 2 * (big ? 2.6 : 1.3)) + 0.12, 0.07 + R(6) * (big ? 0.2 : 0.12), -1, s, k);
      }
      if (big && !side && R(7) < 0.035 && H < 5.5 && s.t > 1.4) { cone(x, z, s.f - 0.1, H * 0.62, 0.42, 1, s, k + 3); cone(x, z, s.c + 0.1, H * 0.62, 0.45, -1, s, k + 5); c.props.push([x, z, 0.34, s.c]); continue; }   // pylväs
      if (!path && R(8) < (big ? 0.13 : 0.16)) {              // lattiasta
        const h = 0.25 + R(9) ** 2 * (big ? 1.5 : 0.8), r = 0.09 + h * 0.13;
        cone(x, z, s.f - 0.06, h, r, 1, s, k + 7); if (h > 0.45) c.props.push([x, z, r * 0.8, s.f + h * 0.8]);
      } else if ((side || big && s.t < 2) && R(10) < 0.16) {  // seinästä irronnut lohkare
        const g = this.rocks[Math.floor(R(11) * 4)], w = 0.25 + R(12) ** 2 * (big ? 0.9 : 0.4), a = R(13) * 6.283, ca = Math.cos(a) * w, sa = Math.sin(a) * w, hy = w * (0.6 + R(14) * 0.5), v = (q) => [x + g[q] * ca - g[q + 2] * sa, s.f + w * 0.12 + g[q + 1] * hy, z + g[q] * sa + g[q + 2] * ca];
        for (let q = 0; q < g.length; q += 9) { const p = v(q), [col, wt] = paint(false, p[0], p[1], p[2], s); B.tri(p, v(q + 3), v(q + 6), col, dayAt(s.u), wt); }
        if (w > 0.4) c.props.push([x, z, w * 0.7, s.f + hy * 0.6]);
      }
    }
  }

  // Suuaukon kehys: isoja lohkareita aukon molemmin puolin ja päällä (sama kivi kuin vaaran seinämässä)
  portal(c) {
    const T = this.T, geos = this.world.geos, at = (u, v) => [c.x + c.dx * u - c.dz * v, c.z + c.dz * u + c.dx * v], R = (q) => hash(q, 77, c.seed), yaw = Math.atan2(c.dx, c.dz);
    const put = (u, v, y, sx, sy, sz, k) => { const m = new THREE.Mesh(geos['lohko' + (1 + k % 4)], this.world.mats.cliffRock), [x, z] = at(u, v); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set((R(k) - 0.5) * 0.35, yaw + (R(k + 40) - 0.5) * 0.7, (R(k + 80) - 0.5) * 0.35); m.castShadow = m.receiveShadow = true; c.group.add(m); };
    let top = 3; for (let u = 1; u < 10; u += 0.25) { const [x, z] = at(u, 0), s = c.sample(x, z); if (s && T.height(x, z) > s.c) { top = u; break; } }   // kohta, jossa rinne ylittää katon
    const s = c.sample(...at(top, 0)), y = c.y;
    for (const sd of [-1, 1]) {
      put(top * 0.45, sd * 3.15, y + 0.9, 1.1, 1.9 + R(3 + sd), 1.4, 5 + sd); put(top + 0.2, sd * 2.9, y + 2.3, 1.2, 1.5, 1.3, 9 + sd);
      put(-0.8 - R(12 + sd), sd * (3.3 + R(15 + sd)), T.height(...at(-1, sd * 3.6)) + 0.2, 0.8, 0.7 + R(18 + sd) * 0.4, 0.9, 13 + sd);
    }
    put(top + 0.5, -0.9, s.c + 0.75, 1.9, 0.85, 1.3, 21); put(top + 0.7, 1.2, s.c + 0.8, 1.7, 0.95, 1.3, 22);
    c.top = top;
  }

  // ---------- Päivitys ----------
  prime(pos) { this.scan(pos); this.refresh(pos); this.k = this.depthK(pos); this.build(pos, 1e9, 26); }
  depthK(pos) { const s = this.inside?.sample(pos.x, pos.z); return s ? smooth(4, 15, s.u) : 0; }
  scan(pos) {
    const L = this.near(pos.x, pos.z, SEE);
    if (this.inside && !L.includes(this.inside)) L.push(this.inside);
    for (const c of this.active) if (!L.includes(c)) this.stop(c);
    for (const c of L) if (!c.group) this.start(c);
    this.active = L;
  }
  build(pos, ms, must = 0) {
    const t0 = performance.now();
    for (const c of this.active) {
      const full = c === this.inside || Math.hypot(c.x - pos.x, c.z - pos.z) < FULL;
      if (!c.todo.length) continue;
      const d = (e) => Math.hypot((e[0] + 0.5) * TILE - pos.x, (e[1] + 0.5) * TILE - pos.z);
      if (full) c.todo.sort((a, b) => d(a) - d(b));
      for (let i = 0; i < c.todo.length; i++) {
        const e = c.todo[i], now = d(e) < must;
        if (!now && ((!full && e[2] > 26) || performance.now() - t0 > ms)) continue;
        c.todo.splice(i--, 1); this.tile(c, e[0], e[1]);
        if (!now && performance.now() - t0 > ms) break;
      }
    }
  }
  update(dt, pos, particles) {
    if (!this.on) return;
    if ((this.scanT = (this.scanT ?? 0) - dt) <= 0) { this.scanT = 0.6; this.scan(pos); }
    this.refresh(pos);
    this.build(pos, 4, this.inside ? 14 : 0);
    this.k += (this.depthK(pos) - this.k) * Math.min(1, dt * 2.6);
    if (this.k < 0.002) this.k = 0; else if (this.k > 0.985 && this.inside) this.k = 1;
    uK.value = this.k;
    // vesi tippuu katosta ja roiskahtaa lattiaan; ilmassa leijuu hieman kosteaa utua
    if (this.inside && dt > 0) {
      if (Math.random() < dt * 5) { const a = Math.random() * 6.283, r = 1 + Math.random() * 8, x = pos.x + Math.cos(a) * r, z = pos.z + Math.sin(a) * r, s = this.inside.sample(x, z); if (s && s.t > 0.5 && s.u > 4) { const t = Math.sqrt(2 * (s.c - s.f) / 9); particles.emit(x, s.c - 0.05, z, 1, 0x9ab4bc, { speed: 0, up: 0, grav: -9, life: t, spread: 0, glow: 0.3 }); this.drips.push([t, x, s.f + 0.03, z]); } }
      if (this.k > 0.4 && Math.random() < dt * 2) { const a = Math.random() * 6.283, r = 1 + Math.random() * 6, x = pos.x + Math.cos(a) * r, z = pos.z + Math.sin(a) * r, s = this.inside.sample(x, z); if (s && s.t > 0.6) particles.emit(x, s.f + 0.3 + Math.random() * 1.6, z, 1, 0x8a9088, { speed: 0.12, up: 0.05, grav: 0, life: 5, spread: 0, glow: 0.16 }); }
    }
    for (let i = this.drips.length - 1; i >= 0; i--) { const d = this.drips[i]; if ((d[0] -= dt) <= 0) { this.drips.splice(i, 1); particles.emit(d[1], d[2], d[3], 3, 0x9ab4bc, { speed: 0.7, up: 0.9, grav: -9, life: 0.22, spread: 0.02, glow: 0.3 }); } }
  }
  dispose() { for (const c of this.active) this.stop(c); this.active = []; this.inside = null; uK.value = 0; }
}
