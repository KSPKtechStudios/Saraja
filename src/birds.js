// Taivaan linnut (ohje 281): silloin tällöin yksittäinen lintu, pari tai parvi, harvemmin kurkien tai joutsenten aura.
// Vain koristeeksi korkealla: ei törmäyksiä eikä osumia. Kaikki linnut ovat yhdessä verkossa (yksi piirtokutsu),
// jonka kärjet lasketaan joka ruudussa: siipi taipuu kahdesta nivelestä. Aarnimetsän yllä
// lentää vain korppeja, jotka kaartelevat latvojen päällä (ohje 573).
import * as THREE from 'three';
import { BIOME } from './terrain.js';

// body: renkaat nokasta pyrstöön [z, y, säde, väri]; wing: olkapää z, sisäsiiven pituus, ulkosiiven pituus, leveydet, värit
// (yläpuolen etureuna, takareuna, kärki). flap: iskua/s, laajuus, liuku: osuus ajasta. v: m/s.
const KINDS = {
  kurki: { size: 1.9, v: 13, flap: 2.1, amp: 0.55, glide: 0.25, fingers: 4,
    body: [[1.02, 0.02, 0.008, 0x9a8f70], [0.86, 0.03, 0.045, 0x8a2f28], [0.76, 0.02, 0.04, 0xd8dadb], [0.45, -0.02, 0.05, 0x4a4e52], [0.28, 0, 0.13, 0x8f979d], [-0.1, 0, 0.17, 0x9aa2a8], [-0.45, 0.02, 0.09, 0x6d7479], [-0.6, 0.01, 0.03, 0x33373a], [-0.62, 0, 0.025, 0x2b2b2b], [-1.15, -0.02, 0.012, 0x2b2b2b]],
    wing: [0.2, 0.5, 0.62, 0.36, 0.3, 0x9aa2a8, 0x3a3e42, 0x1d1f21] },
  joutsen: { size: 1.9, v: 15, flap: 2.4, amp: 0.5, glide: 0, fingers: 3,
    body: [[1.08, 0.02, 0.012, 0x1c1a18], [1.0, 0.03, 0.03, 0xe0b23c], [0.92, 0.035, 0.05, 0xf1efe8], [0.6, 0, 0.04, 0xf1efe8], [0.34, -0.02, 0.08, 0xf4f2ec], [0.15, 0, 0.17, 0xf4f2ec], [-0.2, 0, 0.19, 0xefede6], [-0.5, 0.03, 0.09, 0xe9e6de], [-0.68, 0.03, 0.015, 0xe4e0d6]],
    wing: [0.18, 0.52, 0.6, 0.34, 0.26, 0xf4f2ec, 0xe2dfd6, 0xe9e6de] },
  korppi: { size: 1.6, v: 9.5, flap: 2.9, amp: 0.6, glide: 0.35, fingers: 4,
    body: [[0.36, 0, 0.01, 0x17181b], [0.24, 0.01, 0.055, 0x1a1c20], [0.05, 0, 0.09, 0x1c1e23], [-0.15, 0, 0.07, 0x1a1c20], [-0.24, 0.01, 0.05, 0x17181b]], tail: [-0.22, 0.24, 0.05, 0.13, 0x141518],
    wing: [0.1, 0.27, 0.36, 0.2, 0.18, 0x1e2026, 0x15161a, 0x0f1012] },
  lokki: { size: 1.7, v: 9, flap: 2.6, amp: 0.5, glide: 0.5, fingers: 0,
    body: [[0.32, 0, 0.01, 0xd9b03a], [0.25, 0.01, 0.045, 0xf3f1ea], [0.08, 0, 0.075, 0xf3f1ea], [-0.12, 0, 0.055, 0xeceae2], [-0.2, 0.01, 0.03, 0xeceae2]], tail: [-0.18, 0.15, 0.03, 0.07, 0xf3f1ea],
    wing: [0.09, 0.28, 0.42, 0.15, 0.13, 0x9aa5ad, 0xdfe2e2, 0x1a1c1e] },
  haukka: { size: 1.8, v: 8.5, flap: 2.3, amp: 0.45, glide: 0.9, fingers: 5,
    body: [[0.28, -0.01, 0.01, 0x2a2622], [0.21, 0, 0.055, 0x6b5136], [0.02, 0, 0.085, 0x7a5f40], [-0.16, 0, 0.06, 0x6b5136], [-0.22, 0, 0.04, 0x5a452f]], tail: [-0.2, 0.2, 0.05, 0.14, 0x5a452f],
    wing: [0.1, 0.27, 0.36, 0.24, 0.23, 0x6b5136, 0xa08a68, 0x2e251c] },
  rastas: { size: 2, v: 11, flap: 7, amp: 0.8, glide: 0, bound: true, fingers: 0,
    body: [[0.16, 0, 0.006, 0xc09a3a], [0.12, 0.005, 0.026, 0x6f7276], [0.02, 0, 0.04, 0x7a5a3e], [-0.08, 0, 0.028, 0x8a8c8e]], tail: [-0.07, 0.09, 0.018, 0.035, 0x26241f],
    wing: [0.045, 0.09, 0.12, 0.075, 0.06, 0x6b4c34, 0x4a382a, 0x2e251d] },
};
const N_MAX = 34, SIDES = 5;

// size on noin 1,5–2 kertaa luonnollinen, jotta linnut erottuvat pikselöidyssä kuvassa kaukaa.
// Kärki: [osa, x, y, z, r, g, b]; osa 0 = runko, 1 = sisäsiipi, 2 = ulkosiipi (x mitataan nivelestä)
function buildKind(K) {
  const V = [], c = new THREE.Color();
  const put = (o, x, y, z, hex) => { c.setHex(hex); V.push([o, x, y, z, c.r, c.g, c.b]); };
  for (let i = 0; i + 1 < K.body.length; i++) {
    const [z0, y0, r0, h0] = K.body[i], [z1, y1, r1, h1] = K.body[i + 1];
    for (let k = 0; k < SIDES; k++) {
      const a = k / SIDES * 6.2832 + 0.314, b = (k + 1) / SIDES * 6.2832 + 0.314;
      const P = (z, y, r, t) => [Math.cos(t) * r, y + Math.sin(t) * r * 0.9, z];
      const A = P(z0, y0, r0, a), B = P(z0, y0, r0, b), C = P(z1, y1, r1, a), D = P(z1, y1, r1, b);
      const h = r0 > r1 ? h0 : h1;
      for (const q of [A, B, C, B, D, C]) put(0, q[0], q[1], q[2], h);
    }
  }
  if (K.tail) {
    const [z, l, w0, w1, h] = K.tail;
    for (const [x, zz] of [[-w0, z], [w0, z], [w1, z - l], [-w0, z], [w1, z - l], [-w1, z - l]]) put(0, x, 0.01, zz, h);
  }
  const [wz, L1, L2, c0, c1, top, back, tip] = K.wing;
  const quad = (o, a, b, cc, d, h) => { for (const q of [a, b, cc, a, cc, d]) put(o, q[0], 0, q[1], h); };
  // sisäsiipi: vaalea etuosa ja tummempi takareuna (kyynärsulat)
  quad(1, [0, wz], [L1, wz + c0 * 0.18], [L1, wz - c1 * 0.4], [0, wz - c0 * 0.55], top);
  quad(1, [0, wz - c0 * 0.55], [L1, wz - c1 * 0.4], [L1, wz - c1 * 0.95], [0, wz - c0], back);
  // ulkosiipi: kapenee ja taipuu taakse; isoilla linnuilla sormimaiset käsisulat
  const f = wz + c0 * 0.18;
  if (K.fingers) {
    const m = L2 * 0.5;
    quad(2, [0, f], [m, f - 0.03], [m, f - c1 * 0.55], [0, wz - c1 * 0.4], top);
    quad(2, [0, wz - c1 * 0.4], [m, f - c1 * 0.55], [m, f - c1 * 0.95], [0, wz - c1 * 0.95], tip);
    for (let i = 0; i < K.fingers; i++) {
      const u0 = i / K.fingers, u1 = (i + 0.8) / K.fingers, z0 = f - 0.03 - c1 * 0.92 * u0, z1 = f - 0.03 - c1 * 0.92 * u1, len = L2 * (1 - u0 * u0 * 0.32), zt = z0 - c1 * (0.12 + u0 * 0.75);
      for (const [x, z] of [[m, z0], [len, zt], [m, z1]]) put(2, x, 0, z, tip);
    }
  } else {
    quad(2, [0, f], [L2 * 0.6, f - c1 * 0.35], [L2 * 0.6, f - c1 * 0.9], [0, wz - c1 * 0.95], top);
    for (const [x, z] of [[L2 * 0.6, f - c1 * 0.35], [L2, f - c1 * 1.15], [L2 * 0.6, f - c1 * 0.9]]) put(2, x, 0, z, tip);
  }
  // toinen siipi peilataan: osa 3 ja 4
  for (const v of V.filter((q) => q[0] > 0)) V.push([v[0] + 2, ...v.slice(1)]);
  return { ...K, n: V.length, V: new Float32Array(V.flat()) };
}

export class SkyBirds {
  constructor(scene, world) {
    this.world = world;
    this.kinds = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, buildKind(v)]));
    this.maxV = N_MAX * Math.max(...Object.values(this.kinds).map((k) => k.n));
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(this.maxV * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.col = new THREE.BufferAttribute(new Float32Array(this.maxV * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('color', this.col); g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false; this.mesh.visible = false;
    scene.add(this.mesh);
    this.flocks = [];
    this.nextT = 12 + Math.random() * 20;        // yksittäiset ja pienet parvet
    this.auraT = 150 + Math.random() * 240;      // aurat harvemmin
  }

  count() { return this.flocks.reduce((n, f) => n + f.birds.length, 0); }

  // type: 'aura' tai 'pieni'. Palauttaa parven tai null, jos reitti kulkisi aarnimetsän yli.
  spawn(type, p, force = false) {
    const T = this.world.terrain, R = Math.random;
    let kind, n = 1, circle = false, H, side;
    if (type === 'korpit') { kind = 'korppi'; n = 2 + (R() * 3 | 0); circle = true; H = 30 + R() * 6; side = 8 + R() * 22; } else if (type === 'aura') { kind = R() < 0.65 ? 'kurki' : 'joutsen'; n = kind === 'kurki' ? 9 + (R() * 10 | 0) : 5 + (R() * 5 | 0); H = 48 + R() * 26; side = 20 + R() * 70; } else {
      let water = 0;
      for (let k = 0; k < 8; k++) if (T.height(p.x + Math.cos(k * 0.785) * 60, p.z + Math.sin(k * 0.785) * 60) < 0) water++;
      const q = R();
      if (water > 1 && q < 0.6) { kind = 'lokki'; n = 1 + (R() * 4 | 0); H = 20 + R() * 16; } else if (q < 0.42) { kind = 'korppi'; n = R() < 0.6 ? 1 : 2; H = 30 + R() * 18; } else if (q < 0.62) { kind = 'haukka'; circle = true; H = 48 + R() * 25; } else if (q < 0.92) { kind = 'rastas'; n = 7 + (R() * 9 | 0); H = 24 + R() * 14; } else { kind = 'joutsen'; n = 2; H = 34 + R() * 20; }
      side = 10 + R() * 55;
    }
    if (this.count() + n > N_MAX) return null;
    for (let t = 0; t < 8; t++) {
      const a = R() * 6.2832, dx = Math.sin(a), dz = Math.cos(a), s = side * (R() < 0.5 ? -1 : 1);
      const cx = p.x + dz * s, cz = p.z - dx * s, L = circle ? 0 : 380;
      let dark = false;
      for (let u = -160; u <= 160 && !dark; u += 40) dark = T.biome(cx + dx * u, cz + dz * u) === BIOME.AARNI;
      if (dark && !force && type !== 'korpit') continue;
      const K = this.kinds[kind], f = { kind, K, type, circle, x: cx - dx * L, z: cz - dz * L, cx, cz, dir: a, turn: 0, turnT: 0, age: 0, dist: 0, len: circle ? 1e9 : L * 2, life: circle ? 35 + R() * 30 : 1e9, y: null, H, swapT: 14 + R() * 16, birds: [], rad: type === 'korpit' ? 12 + R() * 10 : 20 + R() * 16, ang: a, spin: R() < 0.5 ? -1 : 1 };
      const left = Math.round((n - 1) * (0.35 + R() * 0.3));      // auran haarat ovat eri pituiset
      for (let i = 0; i < n; i++) {
        const b = { ph: R() * 6.28, gT: R() * 5, g: 0, fold: 0, j: R() * 6.28, ox: 0, oy: 0, oz: 0, tx: 0, tz: 0, s: 0.92 + R() * 0.16 };
        if (type === 'aura') b.slot = i;
        else if (type === 'korpit') { b.tx = (R() - 0.5) * 16; b.oy = (R() - 0.5) * 6; b.tz = (R() - 0.5) * 22; } else if (kind === 'rastas') { b.tx = (R() - 0.5) * 13; b.oy = (R() - 0.5) * 6; b.tz = (R() - 0.5) * 17; } else { b.tx = i * (2.5 + R() * 3) * (i % 2 ? 1 : -1); b.oy = (R() - 0.5) * 3; b.tz = -i * (3 + R() * 4); }
        f.birds.push(b);
      }
      f.left = left; if (type === 'aura') this.formation(f);
      for (const b of f.birds) { b.ox = b.tx; b.oz = b.tz; }
      this.flocks.push(f);
      return f;
    }
    return null;
  }

  // Auran paikat: 0 = kärki, sitten vasen haara ja oikea haara. Välit hieman epätasaiset.
  formation(f) {
    const w = f.K.size * 1.75, l = f.K.size * 1.9;
    for (const b of f.birds) {
      const L = b.slot > 0 && b.slot <= f.left, k = b.slot === 0 ? 0 : L ? b.slot : b.slot - f.left;
      b.k = k; b.tx = (L ? 1 : -1) * k * w * (1 + Math.sin(b.j) * 0.1); b.tz = -k * l * (1 + Math.cos(b.j * 3) * 0.08);
    }
  }

  update(dt, player, sky, weather, biome) {
    const p = player.pos, W = weather || { rain: 0, cloud: 0, wind: 0 };
    const calm = !sky.isNight && sky.night < 0.75 && W.rain < 0.4, aarni = biome === BIOME.AARNI;
    if (aarni !== this.aarni) { this.aarni = aarni; if (aarni) this.nextT = Math.min(this.nextT, 6 + Math.random() * 10); }
    if (calm && aarni) {
      if ((this.nextT -= dt) <= 0) this.nextT = this.flocks.length < 2 && this.spawn('korpit', p) ? 40 + Math.random() * 50 : 12;
    } else if (calm) {
      this.nextT -= dt; this.auraT -= dt;
      if (this.auraT <= 0) this.auraT = this.spawn('aura', p) ? 360 + Math.random() * 420 : 20;
      else if (this.nextT <= 0) this.nextT = this.flocks.length < 2 && this.spawn('pieni', p) ? 90 + Math.random() * 130 : 15;
    }
    let o = 0;
    for (let i = this.flocks.length - 1; i >= 0; i--) {
      const f = this.flocks[i];
      if (!this.moveFlock(f, dt, p, sky)) { this.flocks.splice(i, 1); continue; }
      for (const b of f.birds) o = this.pose(f, b, dt, o);
    }
    this.mesh.visible = o > 0;
    this.mesh.geometry.setDrawRange(0, o);
    if (o) for (const a of [this.pos, this.col]) { a.clearUpdateRanges(); a.addUpdateRange(0, o * 3); a.needsUpdate = true; }
  }

  moveFlock(f, dt, p, sky) {
    const T = this.world.terrain, K = f.K;
    f.age += dt;
    f.bank = 0;
    if (f.circle && f.age < f.life && !sky.isNight) {
      // haukka kaartelee nousevassa ilmassa, ympyrä ajelehtii hitaasti
      f.cx += Math.sin(f.dir) * 0.7 * dt; f.cz += Math.cos(f.dir) * 0.7 * dt;
      f.ang += f.spin * K.v / f.rad * dt;
      f.x = f.cx + Math.cos(f.ang) * f.rad; f.z = f.cz + Math.sin(f.ang) * f.rad;
      f.yaw = Math.atan2(-Math.sin(f.ang) * f.spin, Math.cos(f.ang) * f.spin); f.bank = 0.42 * f.spin;
    } else {
      if (f.circle) { f.circle = false; f.dir = f.yaw ?? f.dir; f.len = 380; }
      if ((f.turnT -= dt) <= 0) { f.turnT = 5 + Math.random() * 7; f.turn = (Math.random() - 0.5) * (f.type === 'aura' ? 0.025 : f.kind === 'rastas' ? 0.16 : 0.09); }
      f.tr = (f.tr || 0) + (f.turn - (f.tr || 0)) * Math.min(1, dt * 0.6);
      f.dir += f.tr * dt; f.yaw = f.dir; f.bank = -f.tr * 2.5;
      f.x += Math.sin(f.dir) * K.v * dt; f.z += Math.cos(f.dir) * K.v * dt; f.dist += K.v * dt;
    }
    // korkeus seuraa maastoa loivasti: vaaran yli noustaan ajoissa
    let g = 0;
    for (const u of [0, 45, 90]) g = Math.max(g, T.height(f.x + Math.sin(f.yaw) * u, f.z + Math.cos(f.yaw) * u) * (u ? 0.9 : 1));
    const ty = Math.max(0, g) + f.H;
    f.y = f.y === null ? ty : f.y + (ty - f.y) * Math.min(1, dt * 0.25);
    // kärkilintu väsyy ja jättäytyy haaran hännille, seuraava ottaa sen paikan
    if (f.type === 'aura' && (f.swapT -= dt) <= 0) {
      f.swapT = 18 + Math.random() * 20;
      const first = Math.random() < 0.5 && f.left > 0 ? [0, f.left] : [f.left, f.birds.length - 1];
      for (const b of f.birds) {
        if (first[0] === 0) { if (b.slot <= f.left) b.slot = b.slot === 0 ? f.left : b.slot - 1; } else if (b.slot === 0) b.slot = f.birds.length - 1; else if (b.slot === f.left + 1) b.slot = 0; else if (b.slot > f.left) b.slot--;
      }
      this.formation(f);
    }
    // katoaa vasta kaukana pelaajasta
    f.fade = Math.min(1, f.age / 3) * Math.min(1, Math.max(0, (430 - Math.hypot(f.x - p.x, f.z - p.z)) / 40));
    return f.dist < f.len && Math.hypot(f.x - p.x, f.z - p.z) < 440;
  }

  pose(f, b, dt, o) {
    const K = f.K, V = K.V, P = this.pos.array, C = this.col.array, t = f.age;
    b.ox += (b.tx - b.ox) * Math.min(1, dt * 0.22); b.oz += (b.tz - b.oz) * Math.min(1, dt * 0.22);
    // siivenlyönnit: välillä liuku (isot linnut) tai siivet kiinni (rastaan pomppiva lento)
    b.gT -= dt;
    if (b.gT <= 0) {
      const gl = K.bound ? !b.gl : !b.gl && Math.random() < K.glide * 1.3; b.gl = gl;
      b.gT = K.bound ? (gl ? 0.25 + Math.random() * 0.2 : 0.5 + Math.random() * 0.4) : gl ? 1.5 + K.glide * 6 * Math.random() : 2 + Math.random() * 4 * (1.2 - K.glide);
    }
    b.g += ((b.gl ? 1 : 0) - b.g) * Math.min(1, dt * (K.bound ? 14 : 3));
    // aurassa isku kulkee aaltona kärjestä haaroja pitkin
    b.ph += dt * 6.2832 * K.flap * (f.type === 'aura' ? 1 : 0.94 + 0.12 * Math.sin(b.j));
    const ph = f.type === 'aura' ? t * 6.2832 * K.flap - b.k * 0.85 + Math.sin(b.j) * 0.5 : b.ph;
    const w = ph + 0.35 * Math.sin(ph), live = 1 - b.g, sway = Math.sin(t * 0.6 + b.j) * 0.4;   // alasisku nopeampi kuin nosto
    const a1 = (Math.sin(w) * K.amp + 0.08) * live + (K.bound ? -0.5 : 0.13) * b.g;
    const a2 = a1 * 0.55 + Math.sin(w - 1.1) * K.amp * 0.85 * live + (K.bound ? -0.4 : 0.05) * b.g;
    const span = K.bound ? 1 - 0.72 * b.g : 1 - 0.1 * Math.max(0, Math.cos(w)) * live;   // nostossa siipi hieman koukussa
    const c1 = Math.cos(a1) * span, s1 = Math.sin(a1) * span, c2 = Math.cos(a2) * span, s2 = Math.sin(a2) * span, L1 = K.wing[1], root = K.bound ? 0.02 : 0.05;
    const S = K.size * b.s * f.fade, bob = -Math.sin(w) * 0.05 * K.amp * live * K.size;
    const ox = b.ox + sway * 0.5, oz = b.oz + Math.cos(t * 0.45 + b.j * 2) * 0.35, oy = b.oy + Math.sin(t * 0.5 + b.j * 3) * 0.45 + bob + (K.bound ? Math.sin(ph / K.flap * 0.9) * 0.5 : 0);
    const roll = (f.bank || 0) + Math.cos(t * 0.6 + b.j) * 0.05, cr = Math.cos(roll), sr = Math.sin(roll), cy = Math.cos(f.yaw), sy = Math.sin(f.yaw);
    const X = f.x + ox * cy + oz * sy, Z = f.z - ox * sy + oz * cy, Y = f.y + oy;
    for (let i = 0; i < V.length; i += 7, o++) {
      const part = V[i]; let x = V[i + 1], y = V[i + 2]; const z = V[i + 3];
      if (part) {
        const m = part > 2 ? -1 : 1, d = x;
        if (part === 1 || part === 3) { x = root + d * c1; y = 0.03 + d * s1; } else { x = root + L1 * c1 + d * c2; y = 0.03 + L1 * s1 + d * s2; }
        x *= m;
      }
      const rx = (x * cr - y * sr) * S, ry = (x * sr + y * cr) * S, rz = z * S, k = o * 3;
      P[k] = X + rx * cy + rz * sy; P[k + 1] = Y + ry; P[k + 2] = Z - rx * sy + rz * cy;
      C[k] = V[i + 4]; C[k + 1] = V[i + 5]; C[k + 2] = V[i + 6];
    }
    return o;
  }

  clear() { this.flocks.length = 0; this.mesh.visible = false; }
}
