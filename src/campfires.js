// Nuotiot: valo, lämpö, lepopaikka ja suoja hiisiltä.
// Liekit ovat realistisia varjostinliekkejä (flame.js), jotka kallistuvat tuulen mukana. Kipinät ja savu ovat
// pikselimäisiä hiukkasia (neliöpisteitä), ja nekin ajautuvat tuulen suuntaan.
import * as THREE from 'three';
import { makeFireStones } from './models.js';
import { terrainRockTexture } from './textures.js';
import { makeFlame } from './flame.js';
import { Particles } from './particles.js';
import { windState } from './materials.js';
import { Smoke } from './smoke.js';

export class Campfires {
  constructor(scene, world, particles) {
    this.scene = scene; this.world = world; this.particles = particles;
    this.smoke = new Smoke(scene, 700);             // savu: oma fysiikka (smoke.js)
    this.sparks = new Particles(scene, 200, 0.028); // kipinät: pieniä hehkuvia pikseleitä (myös soihdun kipinät)
    this.list = [];
    this.lights = [];
    for (let i = 0; i < 4; i++) {
      const l = new THREE.PointLight(0xff8a3a, 0, 22, 1.3);
      scene.add(l);
      this.lights.push(l);
    }
    this.stoneGeo = makeFireStones();
    this.stoneMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: terrainRockTexture() });
    this.t = 0; this.night = 0;
  }

  add(x, z, y = this.world.ground.height(x, z)) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const stones = new THREE.Mesh(this.stoneGeo, this.stoneMat);
    stones.castShadow = stones.receiveShadow = true;
    group.add(stones);
    // yksi iso liekki ja kaksi pienempää sivuilla, kukin omassa tahdissaan
    const seed = Math.random() * 50;
    for (const [ox, oz, w, h, s] of [[0, 0, 0.85, 1.35, 0], [0.16, 0.08, 0.5, 0.8, 13], [-0.14, -0.1, 0.45, 0.7, 27]]) {
      const f = makeFlame(w, h, { seed: seed + s, bright: 1.1 });
      f.position.set(ox, 0.12, oz);
      group.add(f);
    }
    this.scene.add(group);
    const fire = { x, y, z, group, seed };
    this.list.push(fire);
    return fire;
  }

  // y: vain samalla tasolla olevat (luolan nuotio ei lämmitä maan päällä eikä päinvastoin)
  nearest(x, z, y = null) {
    let best = null, bd = Infinity;
    for (const f of this.list) { if (y !== null && Math.abs(f.y - y) > 5) continue; const d = Math.hypot(f.x - x, f.z - z); if (d < bd) { bd = d; best = f; } }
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
      if (Math.hypot(f.x - px, f.z - pz) < 70) {
        if (Math.random() < dt * 3) this.sparks.emit(f.x + (Math.random() - 0.5) * 0.3, f.y + 0.5 + Math.random() * 0.4, f.z + (Math.random() - 0.5) * 0.3, 1, Math.random() < 0.5 ? 0xffc050 : 0xff7a24, { speed: 0.4, up: 2.2, grav: 0.3, life: 0.8 + Math.random() * 0.8, spread: 0.1, glow: 1, vel: [w.x * ws, 0, w.y * ws] });
        if (Math.random() < dt * 15) this.puff(f.x + (Math.random() - 0.5) * 0.25, f.y + 1.05, f.z + (Math.random() - 0.5) * 0.25, 'fire');
      }
    }
    this.smoke.setStirrer(ppos);
    this.smoke.update(dt);
    this.sparks.update(dt);
    const sorted = [...this.list].sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz));
    this.lights.forEach((l, i) => {
      const f = sorted[i];
      if (!f) { l.intensity = 0; return; }
      l.position.set(f.x + w.x * w.z * 0.3, f.y + 1.3, f.z + w.y * w.z * 0.3);
      l.intensity = (7 + night * 14) * (0.85 + Math.sin(this.t * 11 + f.seed) * 0.1 + Math.sin(this.t * 17 + f.seed) * 0.05);
    });
  }
}
