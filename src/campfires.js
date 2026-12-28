// Nuotiot: valo, lämpö, lepopaikka ja suoja hiisiltä.
// Liekki on kolmiulotteinen varjostinliekki (flame.js), joka kallistuu tuulen mukana. Kipinät ja savu ovat
// pikselimäisiä hiukkasia (neliöpisteitä), ja nekin ajautuvat tuulen suuntaan. Välillä tuli paukahtaa ja sinkoaa
// kekäleitä (Embers): hiilenpaloja, jotka lentävät kaaressa, pomppaavat maasta ja hiipuvat hehkusta mustaksi.
import * as THREE from 'three';
import { makeHearth, Paistotikku } from './nuotio.js';
import { makeFlame } from './flame.js';
import { Particles } from './particles.js';
import { windState } from './materials.js';
import { Smoke } from './smoke.js';

// Kekäleet: kaikki yhtenä piirtokutsuna
const EMBERS = 40, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
const HOT = new THREE.Color(1.0, 0.62, 0.2), GLOW = new THREE.Color(1.0, 0.2, 0.03), COLD = new THREE.Color(0.035, 0.028, 0.025);
class Embers {
  constructor(scene, world, sparks) {
    this.world = world; this.sparks = sparks; this.list = [];
    this.mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ fog: true }), EMBERS);
    this.mesh.setColorAt(0, COLD); this.mesh.frustumCulled = false; this.mesh.count = 0; scene.add(this.mesh);
  }

  // Paukahdus: muutama kekäle ja kipinäryöppy samaan suuntaan
  pop(f) {
    const a = Math.random() * 6.28, n = 1 + ((Math.random() * Math.random() * 5) | 0);
    for (let i = 0; i < n && this.list.length < EMBERS; i++) {
      const b = a + (Math.random() - 0.5) * 1.3, v = 0.7 + Math.random() * 1.1;
      this.list.push({ x: f.x + Math.sin(b) * 0.12, y: f.y + 0.3, z: f.z + Math.cos(b) * 0.12, vx: Math.sin(b) * v, vy: 2.3 + Math.random() * 1.6, vz: Math.cos(b) * v,
        r: 0.011 + Math.random() * 0.014, t: 0, life: 3.5 + Math.random() * 3.5, rx: Math.random() * 6, rz: Math.random() * 6, spin: 6 + Math.random() * 10, trail: 0 });
    }
    this.sparks.emit(f.x, f.y + 0.4, f.z, 5 + ((Math.random() * 7) | 0), 0xffb050, { speed: 0.7, up: 2.6, grav: -1.2, life: 0.8, spread: 0.2, vel: [Math.sin(a) * 0.6, 0.4, Math.cos(a) * 0.6] });
  }

  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      if ((e.t += dt) > e.life) { this.list.splice(i, 1); continue; }
      if (e.rest) continue;
      e.vy -= 9.8 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.rx += e.spin * dt; e.rz += e.spin * 0.7 * dt;
      if ((e.trail += dt) > 0.05) { e.trail = 0; this.sparks.emit(e.x, e.y, e.z, 1, 0xff7a24, { speed: 0.12, up: 0.1, grav: -0.5, life: 0.28, spread: 0.01 }); }
      const g = this.world.ground.height(e.x, e.z) + e.r * 0.8;
      if (e.y < g && e.vy < 0) {
        e.y = g;
        if (e.vy < -0.9) { this.sparks.emit(e.x, e.y + 0.02, e.z, 3, 0xffa040, { speed: 0.6, up: 0.9, grav: -4, life: 0.35, spread: 0.02 }); e.vy *= -0.33; e.vx *= 0.55; e.vz *= 0.55; e.spin *= 0.5; } else e.rest = true;
      }
    }
    const M = this.mesh; M.count = this.list.length; M.visible = M.count > 0;
    for (const [i, e] of this.list.entries()) {
      const u = e.t / e.life, k = Math.min(1, (e.life - e.t) / 0.7) * e.r;
      _m.compose(_p.set(e.x, e.y, e.z), _q.setFromEuler(_e.set(e.rx, 0, e.rz)), _s.set(k, k * 0.75, k * 1.25)); M.setMatrixAt(i, _m);
      const w = 0.85 + 0.15 * Math.sin(e.t * 9 + e.rx);                       // hehku elää hiljaa
      M.setColorAt(i, u < 0.35 ? _c.copy(HOT).lerp(GLOW, u / 0.35) : _c.copy(GLOW).lerp(COLD, Math.min(1, (u - 0.35) / 0.5)).multiplyScalar(w));
    }
    M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true;
  }
}

// Polttoaine sekunteina: uusi nuotio (5 puuta) palaa koko yön, yksi puu lisää 2 min. Sade kuluttaa tulta nopeammin, katto suojaa.
export const FIRE_START = 600, FIRE_WOOD = 120, FIRE_MAX = 1200;
const LOW = 75;   // s, joiden aikana liekki kutistuu ennen sammumista

export class Campfires {
  constructor(scene, world, particles) {
    this.scene = scene; this.world = world; this.particles = particles;
    this.smoke = new Smoke(scene, 700);             // savu: oma fysiikka (smoke.js)
    this.sparks = new Particles(scene, 200, 0.028); // kipinät: pieniä hehkuvia pikseleitä (myös soihdun kipinät)
    this.embers = new Embers(scene, world, this.sparks);
    this.list = [];
    this.lights = [];
    for (let i = 0; i < 4; i++) {
      const l = new THREE.PointLight(0xff8a3a, 0, 22, 1.3);
      scene.add(l);
      this.lights.push(l);
    }
    this.tikku = new Paistotikku(scene);            // paistuva liha tulen vieressä (nuotio.js)
    this.t = 0; this.night = 0;
  }

  add(x, z, y = this.world.ground.height(x, z), fuel = FIRE_START) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    // tulisija myötäilee maan kaltevuutta ja on joka nuotiossa eri asennossa (sama paikka = sama asento)
    const hearth = makeHearth(fuel > 0 ? 1 : 0), H = (dx, dz) => { const h = this.world.ground.height(x + dx, z + dz) - y; return Math.abs(h) < 0.4 ? h : 0; };
    const nrm = new THREE.Vector3(H(-0.6, 0) - H(0.6, 0), 1.2, H(0, -0.6) - H(0, 0.6)).normalize();
    hearth.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (Math.abs(x * 12.9 + z * 78.2) % 1) * Math.PI * 2));
    group.add(hearth);
    const seed = Math.random() * 50, f = makeFlame(1.15, 1.35, { seed, bright: 1.1 });
    f.position.y = 0.1;
    group.add(f);
    this.scene.add(group);
    const fire = { x, y, z, group, hearth, seed, flame: f, fuel, popT: 1 + Math.random() * 3 };
    f.visible = fuel > 0;
    this.list.push(fire);
    if (Math.abs(y - this.world.terrain.height(x, z)) < 1.5) { this.grass?.clearAt(x, z); this.world.pellot?.poista((p) => Math.hypot(p.x - x, p.z - z) < 1); }
    return fire;
  }

  get lit() { return this.list.filter((f) => f.fuel > 0); }
  addWood(f) { f.fuel = Math.min(FIRE_MAX, Math.max(0, f.fuel) + FIRE_WOOD); f.flame.visible = true; }

  // Palaminen: rain = sateen voima (0-1), roofed(f) = onko tulen päällä katto. Palauttaa juuri sammuneet.
  burn(dt, rain, roofed) {
    const out = [];
    for (const f of this.list) {
      if (f.fuel <= 0) continue;
      f.wet = rain > 0.05 && f.y > this.world.terrain.height(f.x, f.z) - 1.5 && !roofed(f);
      f.fuel -= dt * (f.wet ? 1 + 2.5 * rain : 1);
      f.k = Math.max(0.35, Math.min(1, f.fuel / LOW));
      f.flame.scale.setScalar(f.k);
      if (f.fuel <= 0) { f.fuel = 0; f.flame.visible = false; for (let i = 0; i < 12; i++) this.puff(f.x + (Math.random() - 0.5) * 0.5, f.y + 0.3 + Math.random() * 0.3, f.z + (Math.random() - 0.5) * 0.5, f.wet ? 'steam' : 'fire'); out.push(f); }
    }
    return out;
  }

  // y: vain samalla tasolla olevat (luolan nuotio ei lämmitä maan päällä eikä päinvastoin)
  nearest(x, z, y = null, all = false) {   // all: myös sammuneet
    let best = null, bd = Infinity;
    for (const f of this.list) { if (!all && f.fuel <= 0) continue; if (y !== null && Math.abs(f.y - y) > 5) continue; const d = Math.hypot(f.x - x, f.z - z); if (d < bd) { bd = d; best = f; } }
    return best ? { fire: best, dist: bd } : null;
  }

  // Savu: kind 'fire' (nuotio), 'torch' (soihtu: ohut nauha) tai 'steam' (sammuva soihtu: valkoinen höyry,
  // joka nousee nopeasti ja haihtuu pian). Yöllä savu on tumma, mutta nuotion yläpuolella sen alapinta hehkuu.
  puff(x, y, z, kind = 'fire', vel = null) {
    const g = (0.6 - this.night * 0.3) * (0.9 + Math.random() * 0.2);
    if (kind === 'steam') {
      const v = 0.85 - this.night * 0.45;
      this.smoke.emit(x, y, z, { size: 0.12, grow: 0.9, life: 1.8, heat: 1.6, cool: 1.2, alpha: 0.45, color: new THREE.Color(v, v, v * 1.02), drag: 3, vel });
    } else if (kind === 'torch') {
      this.smoke.emit(x, y, z, { size: 0.04, grow: 0.45, life: 3.2, heat: 0.9, cool: 0.7, alpha: 0.3, color: new THREE.Color(0.5 * g, 0.48 * g, 0.46 * g), glow: this.night * 0.35, drag: 2.6, vel });
    } else {
      this.smoke.emit(x, y, z, { size: 0.08, grow: 0.8, life: 6.5, heat: 1.4, cool: 0.45, alpha: 0.24, color: new THREE.Color(0.56 * g, 0.54 * g, 0.52 * g), glow: this.night * 0.9, drag: 2.2, vel });
    }
  }

  update(dt, px, pz, night, ppos = null) {
    this.t += dt; this.night = night;
    const w = windState.value, ws = 0.6 + w.z * 3;
    for (const f of this.list) {
      if (f.fuel > 0 && Math.hypot(f.x - px, f.z - pz) < 70) {
        if (Math.random() < dt * 3) this.sparks.emit(f.x + (Math.random() - 0.5) * 0.3, f.y + 0.5 + Math.random() * 0.4, f.z + (Math.random() - 0.5) * 0.3, 1, Math.random() < 0.5 ? 0xffc050 : 0xff7a24, { speed: 0.4, up: 2.2, grav: 0.3, life: 0.8 + Math.random() * 0.8, spread: 0.1, glow: 1, vel: [w.x * ws, 0, w.y * ws] });
        if ((f.popT -= dt) <= 0) { f.popT = 1.5 + Math.random() * 6; this.embers.pop(f); }
        if (Math.random() < dt * 15) this.puff(f.x + (Math.random() - 0.5) * 0.25, f.y + 1.05, f.z + (Math.random() - 0.5) * 0.25, 'fire');
      }
    }
    // hiillos hehkuu tulen mukaan; sammuneen nuotion hiillos hiipuu hetken
    for (const f of this.list) { const m = f.hearth.material, k = f.fuel > 0 ? (0.75 + 0.25 * (f.k ?? 1)) * (0.92 + 0.1 * Math.sin(this.t * 2.3 + f.seed) + 0.06 * Math.sin(this.t * 7.1 + f.seed)) : 0; m.emissiveIntensity += (k - m.emissiveIntensity) * Math.min(1, dt * (f.fuel > 0 ? 6 : 0.35)); }
    const T = this.tikku; if (T.root.visible && !this.list.includes(T.fire)) T.root.visible = false;   // nuotio purettiin
    if (T.update(dt, w.z)) this.particles.emit(T.root.position.x + Math.cos(-T.root.rotation.y) * 0.95, T.root.position.y + 0.04, T.root.position.z + Math.sin(-T.root.rotation.y) * 0.95, 6, 0x6b5138, { speed: 0.7, up: 0.8, life: 0.45, spread: 0.04 });
    this.embers.update(dt);
    this.smoke.setStirrer(ppos);
    this.smoke.update(dt);
    this.sparks.update(dt);
    // Neljä lähintä tulta valaisee. Valo pysyy tulessaan, ja vaihtuessaan se himmenee ja syttyy uudessa paikassa, ettei mikään välähdä.
    const omat = new Set(this.lights.map((l) => l.f)), et = (f) => Math.hypot(f.x - px, f.z - pz) - (omat.has(f) ? 1.5 : 0);
    const lahi = [...this.lit, ...(this.extra || []), ...(this.nuolet || []), ...(this.soihdut || [])].map((f) => [et(f), f]).sort((a, b) => a[0] - b[0]).slice(0, this.lights.length).map((q) => q[1]), jono = lahi.filter((f) => !omat.has(f));
    this.lights.forEach((l) => {
      const mukana = l.f && lahi.includes(l.f); l.v = dt ? Math.max(0, Math.min(1, (l.v || 0) + (mukana ? dt : -dt) / 0.35)) : mukana ? 1 : 0;
      if (!mukana && !l.v) l.f = jono.shift() || null;
      const f = l.f; if (!f) { l.intensity = 0; return; }
      l.position.set(f.x + w.x * w.z * 0.3, f.y + 1.3, f.z + w.y * w.z * 0.3);
      if (f.K) { const dx = px - f.x, dz = pz - f.z, d = Math.hypot(dx, dz) || 1, q = Math.min(1, d * 0.5); l.position.set(f.x + dx / d * q, f.y + 0.7 + f.K.y * 0.5, f.z + dz / d * q); }   // palava olento: valo pelaajan puolella, jotta kylki näkyy
      l.intensity = l.v * (f.K ? f.k * Math.min(1, 0.25 + f.K.h) : f.k ?? 1) * (7 + night * 14) * (0.85 + Math.sin(this.t * 11 + f.seed) * 0.1 + Math.sin(this.t * 17 + f.seed) * 0.05);
    });
  }
}
