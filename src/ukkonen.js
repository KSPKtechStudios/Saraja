// Ukkonen (ohje 635): salamat, välähdykset ja jyrinä. Kolme lajia: pilven sisäinen leimahdus, kaukainen salama taivaanrannassa ja lähelle iskeva.
// Salama on haarautuva murtoviiva, joka kasvaa pilvestä maahan ja syttyy sitten 1–3 kertaa samaa kanavaa pitkin. Välähdys valaisee pilvet,
// usvan ja sateen, ja maisema kirkastuu salaman puolelta (post.js). Uusia valoja ei lisätä: hajavalo voimistuu hetkeksi (sky.js).
// Jyrinä tulee äänen nopeudella: 340 m sekunnissa. Lähin isku osuu korkeimpaan puuhun ja kaataa sen joskus.
import * as THREE from 'three';
import { A } from './asetukset.js';
import { kaatuu } from './puunkaato.js';

const rnd = (a, b) => a + Math.random() * (b - a), N = 900, V = (x, y, z) => new THREE.Vector3(x, y, z);

class Salama {
  constructor(scene) {
    const g = this.geo = new THREE.BufferGeometry(), n = N * 4; this.a = {};
    for (const [k, s] of [['position', 3], ['toinen', 3], ['tieto', 4]]) { const b = this.a[k] = new THREE.BufferAttribute(new Float32Array(n * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); }
    const I = new Uint16Array(N * 6); for (let i = 0; i < N; i++) I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); g.setIndex(new THREE.BufferAttribute(I, 1)); g.setDrawRange(0, 0);
    this.U = { kasvu: { value: 0 }, voima: { value: 0 }, px: { value: 0.001 } };
    // tieto = [sivu -1..1, paksuus m, paikka kanavalla 0..1 (kasvu), kirkkaus]
    const m = new THREE.ShaderMaterial({ uniforms: this.U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 toinen; attribute vec4 tieto; uniform float px; varying vec3 vT; void main(){ vec3 k = position - cameraPosition; float w = max(abs(tieto.y), length(k) * px * 1.35) * 9.0;
        vT = vec3(tieto.x * sign(tieto.y), tieto.z, tieto.w); gl_Position = projectionMatrix * viewMatrix * vec4(position + normalize(cross(toinen - position, k)) * w * tieto.x, 1.0); }`,
      fragmentShader: `uniform float kasvu; uniform float voima; varying vec3 vT; void main(){ float t = abs(vT.x), ydin = exp(-t * t * 140.0), hehku = exp(-t * 4.5) * (1.0 - t); if (vT.y > kasvu) discard; hehku *= smoothstep(0.0, 0.2, vT.y); ydin *= smoothstep(0.02, 0.22, vT.y);   // yläpää katoaa pilveen
       
        gl_FragColor = vec4((vec3(0.86, 0.92, 1.0) * ydin * 14.0 + vec3(0.42, 0.5, 1.0) * hehku * 1.1) * voima * vT.z, 1.0); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 101; scene.add(this.mesh);
  }
  jana(p, q, w, t0, t1, k) {
    if (this.n >= N) return; const i = this.n++ * 4, P = this.a.position, T = this.a.toinen, D = this.a.tieto;
    // nauhan reunat: leveys levitetään varjostimessa kohti kameraa. Toisessa päässä suunta on vastakkainen; sen kertoo paksuuden merkki
    [[p, q, -1, t0], [p, q, 1, t0], [q, p, -1, t1], [q, p, 1, t1]].forEach(([a, b, s, t], j) => { P.setXYZ(i + j, a.x, a.y, a.z); T.setXYZ(i + j, b.x, b.y, b.z); D.setXYZW(i + j, s, j < 2 ? w : -w, t, k); });
  }
  // Murtoviiva kahden pisteen välille: keskipistettä siirretään yhä pienempinä askelina
  polku(a, b, hajonta, tasot) {
    let L = [a, b]; for (let r = 0; r < tasot; r++, hajonta *= 0.52) { const M = [L[0]]; for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], m = p.clone().lerp(q, rnd(0.38, 0.62)); m.x += rnd(-1, 1) * hajonta; m.z += rnd(-1, 1) * hajonta; m.y += rnd(-0.35, 0.35) * hajonta; M.push(m, q); } L = M; } return L;
  }
  piirra(a, b, w, tasot, k, t0 = 0, t1 = 1, haarat = 2) {
    const d = a.distanceTo(b), L = this.polku(a, b, d * 0.13, tasot), n = L.length - 1;
    for (let i = 0; i < n; i++) this.jana(L[i], L[i + 1], w * (1 - 0.35 * i / n), t0 + (t1 - t0) * i / n, t0 + (t1 - t0) * (i + 1) / n, k * (haarat === 2 ? 1 : 1 - 0.75 * i / n));
    if (haarat > 0) for (let j = haarat === 2 ? 5 + (Math.random() * 6 | 0) : (Math.random() * 3 | 0); j--;) {
      const i = 1 + (Math.random() * n * 0.8 | 0), p = L[i], s = L[Math.min(n, i + 1)].clone().sub(L[i - 1]).normalize(), l = d * rnd(0.1, 0.34) * (1 - 0.5 * i / n), e = p.clone().addScaledVector(s, l * 0.75).add(V(rnd(-1, 1), rnd(-0.45, 0.1), rnd(-1, 1)).multiplyScalar(l * 0.8)), t = t0 + (t1 - t0) * i / n;
      this.piirra(p, e, w * 0.45, Math.max(2, tasot - 2), k * rnd(0.25, 0.55), t, Math.min(1, t + (t1 - t0) * l / d * 1.2), haarat - 1);
    }
  }
  luo(alku, loppu, leveys) {
    this.n = 0; this.piirra(alku, loppu, leveys, 6, 1, 0, 1, 2);
    for (const k in this.a) this.a[k].needsUpdate = true; this.geo.setDrawRange(0, this.n * 6);
  }
}

export class Ukkonen {
  constructor(game) { this.g = game; this.salamat = [0, 1, 2].map(() => new Salama(game.scene)); this.i = 0; this.kaynnissa = []; this.jyly = []; this.t = 6; this.k = 0; this.osuiT = 0; this.suunta = V(0, 1, 0); }

  // Kuvan vaihtuessa: kaikki kerran piirtoon latausnäytön takana
  lammita(on) { for (const s of this.salamat) { if (on && !s.n) s.luo(V(0, 60, -200), V(0, 0, -200), 0.3); if (!this.kaynnissa.length) { s.mesh.visible = on; s.U.voima.value = 0; } } }

  // laji: 'pilvi' (leimahdus pilvessä), 'kauko', 'lahi' (iskee paikkaan x, z)
  salamoi(laji, x = null, z = null, hiljaa = false) {
    const g = this.g, c = g.camera.position, T = g.world.terrain, fw = Math.atan2(-g.camera.matrixWorld.elements[8], -g.camera.matrixWorld.elements[10]);
    const a = fw + (Math.random() < 0.65 ? rnd(-0.7, 0.7) : rnd(-3.14, 3.14)), d = x != null ? Math.hypot(x - c.x, z - c.z) : laji === 'lahi' ? rnd(35, 110) : laji === 'kauko' ? rnd(240, 950) : rnd(500, 2200);
    if (x == null) { x = c.x + Math.sin(a) * d; z = c.z + Math.cos(a) * d; }
    const n = { t: 0, laji, d, x, z, iskut: [], s: null, kasvu: laji === 'pilvi' ? 0 : laji === 'lahi' ? 0.05 : 0.09 };
    // iskujen kaiku: enintään kolme, ja välähdysten väli on vähintään 110 ms
    let t = n.kasvu; const m = A.valahdykset ? 1 + (Math.random() * 3 | 0) : 1; for (let i = 0; i < m; i++) { n.iskut.push([t, i ? rnd(0.45, 0.9) : 1]); t += rnd(0.11, 0.24); } n.loppu = t + 0.9;
    if (laji !== 'pilvi') {
      const s = n.s = this.salamat[this.i++ % this.salamat.length], y0 = laji === 'lahi' && !hiljaa ? this.osuu(n) : Math.max(T.height(x, z), 0) - 2, H = laji === 'lahi' ? rnd(170, 230) : Math.max(rnd(210, 330), d * rnd(0.55, 0.75));
      for (const q of this.kaynnissa) if (q.s === s) q.s = null;
      s.luo(V(n.x + rnd(-0.35, 0.35) * H, y0 + H, n.z + rnd(-0.35, 0.35) * H), V(n.x, y0, n.z), laji === 'lahi' ? 0.14 : 0.5); s.mesh.visible = true;
    }
    n.dir = V(n.x - c.x, laji === 'pilvi' ? d * rnd(0.3, 0.7) : 150, n.z - c.z).normalize(); n.voima = laji === 'lahi' ? 1 : laji === 'kauko' ? 0.75 - 0.4 * (d - 240) / 710 : rnd(0.25, 0.6);
    this.kaynnissa.push(n); if (!hiljaa) this.jyly.push([d / 340, d, n]); return n;
  }

  // Lähi-isku etsii korkeimman puun. Palauttaa korkeuden, johon salama osuu.
  osuu(n) {
    const g = this.g, T = g.world.terrain; let paras = null, ph = 3;
    for (const it of g.world.nearbyItems(n.x, n.z, 14)) if (kaatuu(it.type)) { const h = (it.y ?? T.height(it.x, it.z)) + (it.h || (it.sy || it.s || 1) * 12); if (h - T.height(n.x, n.z) > ph) { ph = h - T.height(n.x, n.z); paras = it; } }
    n.puu = paras; if (paras) { n.x = paras.x; n.z = paras.z; } return Math.max(T.height(n.x, n.z), 0) + (paras ? 5 : 0);
  }
  jalki(n) {
    const g = this.g, T = g.world.terrain, y = Math.max(T.height(n.x, n.z), 0), it = n.puu;
    for (let i = 0; i < 5; i++) g.particles.emit(n.x, y + (it ? 1.5 + i * 1.6 : 0.4), n.z, 14, i % 2 ? 0xffc27a : 0xdfe8ff, { speed: 5, up: 3.5, life: 1.1, spread: 0.6, glow: 2.2 });
    for (let i = 0; i < 9; i++) g.campfires.puff(n.x + rnd(-0.4, 0.4), y + rnd(0.3, it ? 7 : 1.2), n.z + rnd(-0.4, 0.4), 'steam');
    if (n.d < 130) g.tuntuma?.tonaise(0.25 * (1 - n.d / 150), rnd(-0.12, 0.12), rnd(-0.15, 0.15));
    // noin kerran myrskyssä puu halkeaa ja kaatuu; ei rakennusten eikä pelaajan päälle
    const p = g.player.pos, nyt = g.sky.elapsed; if (!it || !it.alive || nyt < this.osuiT || Math.random() > 0.6) return;
    if (Math.hypot(it.x - p.x, it.z - p.z) < 24 || g.builds?.near(it.x, it.z, 22).length || g.campfires.list?.some((f) => Math.hypot(f.x - it.x, f.z - it.z) < 20)) return;
    this.osuiT = nyt + 240; try { g.kaato.kaada(it, { puu: 3 }, {}); } catch (e) { console.warn('salama', e.message); }
  }

  // joka kuvassa; sulku = luolassa (0..1)
  update(dt, W, sulku) {
    const g = this.g, sky = g.sky, voi = W.ukko > 0.12 && sulku < 0.5 && g.state === 'play';
    if (voi && (this.t -= dt) <= 0) {
      const q = Math.random(), u = W.ukko; this.t = rnd(2.5, 9) / (0.35 + 0.65 * u) + (u < 0.4 ? 4 : 0);
      this.salamoi(u < 0.4 ? (q < 0.75 ? 'pilvi' : 'kauko') : q < 0.4 ? 'pilvi' : q < 0.88 - 0.04 * u ? 'kauko' : 'lahi');
    }
    let k = 0, paras = null; const him = A.valahdykset ? 1 : 0.3;
    for (const n of this.kaynnissa) {
      n.t += dt; let v = 0; for (const [t, w] of n.iskut) { const u = n.t - t; if (u >= 0) v = Math.max(v, w * (u < 0.045 ? 1 : 0.75 * Math.exp(-(u - 0.045) / 0.075) + 0.25 * Math.exp(-u / 0.32))); }
      if (n.s) { const U = n.s.U; U.kasvu.value = n.t < n.kasvu ? n.t / n.kasvu : 1; U.voima.value = n.t < n.kasvu ? 0.12 : v; U.px.value = g.weather.rain.U.px.value || 0.001; }
      if (n.laji === 'lahi' && !n.osui && n.t >= n.kasvu) { n.osui = true; this.jalki(n); }
      if (v * n.voima > k) { k = v * n.voima; paras = n; }
      if (n.t > n.loppu && n.s) { n.s.mesh.visible = false; n.s = null; }
    }
    this.kaynnissa = this.kaynnissa.filter((n) => n.t <= n.loppu);
    k *= him * (1 - sulku); if (paras) this.suunta.copy(paras.dir); this.k = k; sky.salama = paras && k > 0.01 ? { k, dir: this.suunta, valo: paras.laji !== 'pilvi' && paras.d < 420 ? 1 : 0.35 } : null;
    if (this.jyly.length) this.jyly = this.jyly.filter((q) => { if ((q[0] -= dt) > 0) return true; const m = q[2]; g.sfx.paikasta({ x: m.x, y: 0, z: m.z }).jyrina(q[1], sulku); return false; });
  }
}
