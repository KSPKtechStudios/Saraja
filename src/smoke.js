// Savufysiikka: nuotioiden ja soihtujen savu (ja sammuvan soihdun höyry).
//
// Jokainen hiukkanen on pieni lämmin ilmapaketti:
//  - noste: lämpötila (heat) kantaa ylöspäin ja jäähtyy eksponentiaalisesti, joten savu syöksyy ensin ylös
//    kapeana patsaana, hidastuu ja leviää;
//  - ilmanvastus: nopeus hakeutuu ympäröivän ilman nopeuteen (kevyt savu seuraa ilmaa, raskas höyry vähemmän);
//  - ilma = tuuli (puuskineen) + pyörteet (curl-kohina: lähteetön kenttä, joten savu kiertyy kiehkuroiksi
//    eikä kasaannu tai haihdu tyhjään) + pelaajan liikkeen imu ja työntö (läpi kävellessä savu pyörähtää);
//  - laajeneminen: hiukkanen kasvaa noin neliöjuuren tahdissa ja harvenee samalla, eli savu haihtuu pehmeästi.
// Piirto: pehmeä, hieman rosoinen pallo, jonka läpinäkyvyys porrastetaan näytön pikseleihin Bayer-kuviolla,
// joten savu on yhtä aikaa usvamainen ja pikselimäinen. Nuotion vieressä yöllä savu hehkuu alta oranssina.
import * as THREE from 'three';
import { windState } from './materials.js';

const WIND_SPEED = 2.6;          // täysi tuuli (windState.z = 1) savun korkeudella, m/s
const _c = new THREE.Color();

const VERT = /* glsl */`
  attribute float aSize, aAlpha, aSeed;
  attribute vec3 color;
  uniform float uScale;
  varying float vAlpha, vSeed;
  varying vec3 vCol;
  #include <fog_pars_vertex>
  void main() {
    vAlpha = aAlpha; vSeed = aSeed; vCol = color;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * uScale / max(0.05, -mvPosition.z), 1.0, 256.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

const FRAG = /* glsl */`
  varying float vAlpha, vSeed;
  varying vec3 vCol;
  #include <fog_pars_fragment>
  float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    float ang = atan(q.y, q.x);
    // rosoinen reuna: muutama aalto hiukkaskohtaisella vaiheella
    float rr = length(q) * (1.0 + 0.13 * sin(ang * 3.0 + vSeed * 6.3) + 0.08 * sin(ang * 5.0 - vSeed * 11.0));
    float prof = 1.0 - smoothstep(0.15, 1.0, rr);
    if (prof <= 0.0) discard;
    float a = prof * prof * vAlpha;
    // porrastettu läpinäkyvyys (10 tasoa, Bayer 4x4 -kuvio näytön pikseleissä)
    float th = bayer4(gl_FragCoord.xy) + 0.03125;
    a = floor(a * 10.0 + th) / 10.0;
    if (a <= 0.0) discard;
    vec3 col = vCol * (1.0 - 0.12 * q.y);   // yläpuoli vaaleampi (taivaan valo)
    gl_FragColor = vec4(col, a);
    #include <fog_fragment>
  }`;

export class Smoke {
  constructor(scene, n = 700) {
    this.n = n;
    this.pos = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.base = new Float32Array(n * 3);   // perusväri
    this.col = new Float32Array(n * 3);
    this.size = new Float32Array(n);       // nykyinen halkaisija (m)
    this.s0 = new Float32Array(n);         // syntykoko
    this.s1 = new Float32Array(n);         // loppukoko
    this.alpha = new Float32Array(n);
    this.a0 = new Float32Array(n);         // suurin peittävyys
    this.age = new Float32Array(n);
    this.life = new Float32Array(n);       // 0 = vapaa
    this.heat = new Float32Array(n);
    this.cool = new Float32Array(n);       // jäähtymisnopeus (1/s)
    this.drag = new Float32Array(n);
    this.glow = new Float32Array(n);       // nuotion hehku alapinnassa (yöllä)
    this.seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { this.pos[i * 3 + 1] = -9999; this.seed[i] = Math.random(); }
    const geo = new THREE.BufferGeometry();
    const dyn = (a, k) => new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage);
    this.posAttr = dyn(this.pos, 3); this.colAttr = dyn(this.col, 3);
    this.sizeAttr = dyn(this.size, 1); this.alphaAttr = dyn(this.alpha, 1);
    geo.setAttribute('position', this.posAttr); geo.setAttribute('color', this.colAttr);
    geo.setAttribute('aSize', this.sizeAttr); geo.setAttribute('aAlpha', this.alphaAttr);
    geo.setAttribute('aSeed', new THREE.BufferAttribute(this.seed, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uScale: { value: 400 } }]),
      vertexShader: VERT, fragmentShader: FRAG, fog: true, transparent: true, depthWrite: false,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false; this.points.renderOrder = 2;
    // pistekoko näytön (tai piirtokohteen) korkeuden mukaan: halkaisija metreinä -> pikseleinä
    this.points.onBeforeRender = (renderer, scene, camera) => {
      const rt = renderer.getRenderTarget(), h = rt ? rt.height : renderer.getDrawingBufferSize(this._sz ||= new THREE.Vector2()).y;
      mat.uniforms.uScale.value = h * 0.5 * (camera.projectionMatrix.elements[5] || 1);
    };
    scene.add(this.points);
    this.i = 0; this.t = 0; this.alive = 0;
    this.stir = { x: 0, y: -9999, z: 0, vx: 0, vy: 0, vz: 0, has: false };
  }

  // x, y, z: syntypaikka. o: size (alku m), grow (loppukoko m), life (s), heat (noste), alpha, color, glow, vel [x,y,z], drag
  emit(x, y, z, o = {}) {
    const i = this.i++ % this.n, j = i * 3;
    const sz = (o.size ?? 0.08) * (0.8 + Math.random() * 0.4);
    this.pos[j] = x + (Math.random() - 0.5) * sz; this.pos[j + 1] = y; this.pos[j + 2] = z + (Math.random() - 0.5) * sz;
    const v = o.vel || [0, 0, 0];
    this.vel[j] = v[0] + (Math.random() - 0.5) * 0.15; this.vel[j + 1] = v[1] + 0.3 + Math.random() * 0.3; this.vel[j + 2] = v[2] + (Math.random() - 0.5) * 0.15;
    _c.set(o.color ?? 0x8a8680);
    const sh = 0.9 + Math.random() * 0.2;
    this.base[j] = _c.r * sh; this.base[j + 1] = _c.g * sh; this.base[j + 2] = _c.b * sh;
    this.s0[i] = sz; this.s1[i] = (o.grow ?? 0.8) * (0.8 + Math.random() * 0.4); this.size[i] = sz;
    this.a0[i] = (o.alpha ?? 0.4) * (0.75 + Math.random() * 0.5); this.alpha[i] = 0;
    this.age[i] = 0; this.life[i] = (o.life ?? 5) * (0.75 + Math.random() * 0.5);
    this.heat[i] = (o.heat ?? 1) * (0.8 + Math.random() * 0.4); this.cool[i] = o.cool ?? 0.55;
    this.drag[i] = o.drag ?? 2.2; this.glow[i] = o.glow ?? 0;
    this.seed[i] = Math.random();
  }

  // pelaajan sijainti: liike työntää ja imee savua mukanaan
  setStirrer(p) {
    const s = this.stir;
    if (!p) { s.has = false; return; }
    if (s.has && this._dt > 0) {
      const k = Math.min(1, this._dt * 10);
      s.vx += ((p.x - s.x) / this._dt - s.vx) * k; s.vy += ((p.y - s.y) / this._dt - s.vy) * k; s.vz += ((p.z - s.z) / this._dt - s.vz) * k;
      if (Math.abs(s.vx) + Math.abs(s.vz) > 40) s.vx = s.vy = s.vz = 0;   // siirto (ei juoksua)
    }
    s.x = p.x; s.y = p.y; s.z = p.z; s.has = true;
  }

  update(dt) {
    this._dt = dt;
    if (dt <= 0) return;
    this.t += dt;
    const t = this.t, w = windState.value, S = this.stir;
    const gust = 1 + 0.35 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1.3);
    const wx = w.x * w.z * WIND_SPEED * gust, wz = w.y * w.z * WIND_SPEED * gust;
    const turbBase = 0.22 + w.z * 0.5;
    let alive = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      const j = i * 3;
      const age = (this.age[i] += dt), u = age / this.life[i];
      if (u >= 1) { this.life[i] = 0; this.pos[j + 1] = -9999; this.alpha[i] = 0; continue; }
      alive++;
      const x = this.pos[j], y = this.pos[j + 1], z = this.pos[j + 2];
      // pyörteet: kahden sinipotentiaalin roottori (lähteetön), voimistuu patsaan noustessa
      const s1 = 1.3, s2 = 2.9, ph = this.seed[i] * 0.6;
      const c1 = Math.cos(s1 * (0.8 * y + 0.6 * z) + t * 0.7 + ph), c2 = Math.cos(s1 * (0.7 * z + 0.5 * x) - t * 0.6), c3 = Math.cos(s1 * (0.9 * x - 0.4 * y) + t * 0.8);
      const d1 = Math.cos(s2 * (0.6 * y - 0.8 * z) - t * 1.3), d2 = Math.cos(s2 * (0.9 * z + 0.3 * x) + t * 1.1 + ph), d3 = Math.cos(s2 * (0.5 * x + 0.8 * y) - t * 1.4);
      // roottori (psi1, psi2, psi3) = (sin(k1.p), sin(k2.p), sin(k3.p)), k1 = (0, .8, .6), k2 = (.5, 0, .7), k3 = (.9, -.4, 0)
      let tx = s1 * (-0.4 * c3 - 0.7 * c2) + s2 * 0.45 * (0.8 * d3 - 0.9 * d2);
      let ty = s1 * (0.6 * c1 - 0.9 * c3) + s2 * 0.45 * (-0.8 * d1 - 0.5 * d3);
      let tz = s1 * (0.5 * c2 - 0.8 * c1) + s2 * 0.45 * (0.3 * d2 - 0.6 * d1);
      const tk = turbBase * (0.3 + Math.min(1.2, age * 0.5)) * 0.45;
      const sh = Math.min(1, 0.35 + age * 0.6);   // tulen yläpuolella nouseva kuuma ilma suojaa tuulelta hetken
      let ax = wx * sh + tx * tk, ay = ty * tk, az = wz * sh + tz * tk;
      // pelaajan ohitus: ilma liikkuu pelaajan mukana (vanavesi), ja keho työntää sivuun
      if (S.has) {
        const dx = x - S.x, dy = y - (S.y + 1), dz = z - S.z, d2 = dx * dx + dy * dy * 0.5 + dz * dz;
        if (d2 < 2.2) {
          const f = 1 - d2 / 2.2, sp = Math.hypot(S.vx, S.vz);
          ax += S.vx * f * 0.8; az += S.vz * f * 0.8; ay += Math.abs(S.vy) * f * 0.2;
          const inv = f * sp * 0.6 / Math.max(0.3, Math.sqrt(d2));
          ax += dx * inv; az += dz * inv; ay += sp * f * 0.25;
        }
      }
      // noste ja jäähtyminen
      const h = (this.heat[i] *= Math.exp(-this.cool[i] * dt));
      const dr = this.drag[i] / (1 + age * 0.15);
      const k = 1 - Math.exp(-dr * dt);
      this.vel[j] += (ax - this.vel[j]) * k;
      this.vel[j + 1] += (ay + 0.08 - this.vel[j + 1]) * k + h * 2.4 * dt;
      this.vel[j + 2] += (az - this.vel[j + 2]) * k;
      this.pos[j] = x + this.vel[j] * dt; this.pos[j + 1] = y + this.vel[j + 1] * dt; this.pos[j + 2] = z + this.vel[j + 2] * dt;
      // laajeneminen ja häipyminen: nopea ilmestyminen, pitkä pehmeä haihtuminen; laajetessa harvenee
      const g = Math.sqrt(u);
      const sz = this.s0[i] + (this.s1[i] - this.s0[i]) * g;
      this.size[i] = sz;
      const fin = Math.min(1, age / 0.35), fout = (1 - u) * (1 - u);
      this.alpha[i] = this.a0[i] * fin * fout * Math.min(1, 0.35 + (this.s0[i] / sz) * 1.3);
      // värit: nuotion hehku alapinnassa sammuu nopeasti noustessa
      const gl = this.glow[i] * Math.exp(-age * 0.8);
      this.col[j] = this.base[j] + gl * 0.55; this.col[j + 1] = this.base[j + 1] + gl * 0.22; this.col[j + 2] = this.base[j + 2] + gl * 0.05;
    }
    this.alive = alive;
    this.posAttr.needsUpdate = this.colAttr.needsUpdate = this.sizeAttr.needsUpdate = this.alphaAttr.needsUpdate = true;
  }
}
