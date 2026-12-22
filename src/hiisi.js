// Hiidet: yöllä korvesta nousevat pahat metsänhenget. Aarnimetsässä niitä liikkuu päivälläkin.
// Malli ja animaatiot: assets/models/hiisi_kauhu.glb (käyttäjän oma). Hiisi karjaisee huomatessaan pelaajan, juoksee kohti ja
// lyö kynsillä tai molemmin käsin maahan. Vahinko tulee vasta, kun kynnet osuvat, joten iskun ehtii väistää tai torjua.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { floatDamage } from './plates.js';
import { BIOME } from './terrain.js';
import hiisiGlb from '../assets/models/hiisi_kauhu.glb';

const wrapAngle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const EYE = 4;                                     // silmien hehku (ylittää bloomin kynnyksen)
const WALK_V = 0.73, RUN_V = 2.51, SPEED = 3.7;    // askelten vauhti animaatioissa (mitattu tukijalasta) ja juoksuvauhti, m/s
// hit = osumahetki (s, mitattu kynsien radasta), reach = ulottuvuus, arc = osumakeilan kosini
const ATTACKS = {
  Attack_Swipe: { hit: 0.58, reach: 2.5, arc: 0.3, dmg: 12, pause: 0.45 },
  Attack_Slam: { hit: 0.86, reach: 2.4, arc: 0.45, dmg: 18, pause: 0.7 },
};
const DEATH_T = 1.87, SMOKE_T = 0.9;

let model = null;
export async function loadHiisiModel() {
  const b = hiisiGlb, g = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
  let src = null;
  g.scene.traverse((o) => { if (o.isMesh) src = o.material; });
  for (const t of [src.map, src.emissiveMap]) if (t) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.needsUpdate = true; }
  model = { scene: g.scene, clips: Object.fromEntries(g.animations.map((a) => [a.name, a])), mat: new THREE.MeshLambertMaterial({ map: src.map, emissiveMap: src.emissiveMap, emissive: 0xffc25a, emissiveIntensity: EYE }) };
}

function makeHiisi() {
  const root = SkeletonUtils.clone(model.scene), skin = model.mat.clone(), group = new THREE.Group();
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.material = skin; o.castShadow = true; o.receiveShadow = true;
    o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.4, 0), 3.4);   // riittää kaikille asennoille (kaatuneenakin)
  });
  group.add(root);
  const mixer = new THREE.AnimationMixer(root), act = {};
  for (const n in model.clips) {
    const a = act[n] = mixer.clipAction(model.clips[n]);
    if (!['Idle', 'Walk', 'Run'].includes(n)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
  }
  act.Idle.play(); act.Idle.time = Math.random() * 2;
  return { group, root, mixer, act, cur: 'Idle', skin };
}
// pehmeä siirtymä animaatiosta toiseen
function play(h, name, fade = 0.2) {
  if (h.cur === name) return;
  const a = h.act[name];
  a.reset().play(); h.act[h.cur].crossFadeTo(a, fade, false); h.cur = name;
}

export class HiisiManager {
  constructor(scene, world, particles, sfx) {
    this.scene = scene; this.world = world; this.particles = particles; this.sfx = sfx;
    this.list = [];
    this.spawnT = 4;
  }

  alive() { return this.list.filter((h) => !h.dead).length; }

  spawn(px, pz, fires, deepOnly = false) {
    if (!model) return;
    const T = this.world.terrain;
    for (let tries = 0; tries < 12; tries++) {
      const a = Math.random() * Math.PI * 2, d = 32 + Math.random() * 20;
      const x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d;
      if (T.height(x, z) < 0.5) continue;
      if (deepOnly && T.biome(x, z) !== BIOME.AARNI) continue;
      if (fires.some((f) => Math.hypot(f.x - x, f.z - z) < 16)) continue;
      const m = makeHiisi();
      const s = 0.76 + Math.random() * 0.16;
      m.group.scale.setScalar(s);
      this.scene.add(m.group);
      this.list.push({
        ...m, s, pos: new THREE.Vector3(x, T.height(x, z), z), hp: 60, facing: Math.atan2(px - x, pz - z), speed: 0,
        atkCd: 1, atk: null, busy: 0, stagger: 0, flash: 0, kx: 0, kz: 0, wanderA: Math.random() * 6.28, dead: false, burnT: null, noticed: false,
      });
      return;
    }
  }

  damage(h, amount, kx, kz) {
    if (h.dead) return;
    h.hp -= amount;
    floatDamage('hiisi', h, h.pos.x, h.pos.y + 2.4 * h.s, h.pos.z, amount);
    h.flash = 0.15;
    h.kx = kx * 7; h.kz = kz * 7;
    this.sfx.hit();
    this.particles.emit(h.pos.x, h.pos.y + 1.2, h.pos.z, 10, 0x2a3320, { speed: 3, up: 2 });
    if (h.hp <= 0) this.kill(h);
    else if (!h.atk && h.stagger <= 0) { h.stagger = 1.6; h.busy = 0.4; play(h, 'Hit', 0.06); }   // horjahtaa, mutta ei jää jumiin iskusarjaan
  }

  kill(h) {
    if (h.dead) return;
    h.dead = true;
    h.dieT = DEATH_T + SMOKE_T; h.atk = null;
    play(h, 'Death', 0.1);
    this.particles.emit(h.pos.x, h.pos.y + 1, h.pos.z, 12, 0x1a1f16, { speed: 2.5, up: 2, grav: 1, life: 1.2 });
  }

  clearAll() {
    for (const h of this.list) this.kill(h);
  }

  update(dt, player, isNight, fires, game) {
    const T = this.world.terrain;
    // Aarnimetsän hämärässä hiidet liikkuvat myös päivällä (harvemmin)
    const deepWoods = !isNight && game.biome === BIOME.AARNI;
    if (isNight || deepWoods) {
      this.spawnT -= dt * (deepWoods ? 0.5 : 1);
      const max = deepWoods ? 2 : Math.min(2 + game.sky.day, 8);
      if (this.spawnT <= 0) {
        this.spawnT = 6 + Math.random() * 6;
        if (this.alive() < max) this.spawn(player.pos.x, player.pos.z, fires, deepWoods);
      }
    } else {
      this.spawnT = 3;
    }

    for (let i = this.list.length - 1; i >= 0; i--) {
      const h = this.list[i];
      if (h.dead) {
        // kaatuu, silmät sammuvat, ja ruumis haihtuu savuksi
        h.dieT -= dt; h.mixer.update(dt);
        h.skin.emissiveIntensity = EYE * Math.max(0, Math.min(1, (h.dieT - SMOKE_T) / 1.2));
        if (h.dieT < SMOKE_T) {
          const u = Math.max(0, h.dieT / SMOKE_T);
          h.skin.color.setScalar(0.25 + 0.75 * u); h.group.position.y = h.pos.y - (1 - u) * (1 - u) * 0.9 * h.s;
          const a = Math.random() * 6.28, q = Math.random() * 1.1;
          this.particles.emit(h.pos.x + Math.sin(h.facing) * 0.6 + Math.cos(a) * q, h.pos.y + 0.3, h.pos.z + Math.cos(h.facing) * 0.6 + Math.sin(a) * q, 2, 0x222822, { speed: 0.5, up: 1.5, grav: -0.3, life: 1.1 });
        }
        if (h.dieT <= 0) { this.scene.remove(h.group); h.skin.dispose(); this.list.splice(i, 1); }
        continue;
      }
      if (!isNight && !(h.burnT === null && T.biome(h.pos.x, h.pos.z) === BIOME.AARNI)) {
        if (h.burnT === null) h.burnT = Math.random() * 3;
        h.burnT -= dt;
        if (Math.random() < 0.6) this.particles.emit(h.pos.x, h.pos.y + 1.2, h.pos.z, 1, 0xff8a3a, { speed: 0.6, up: 2, grav: 0.5, life: 0.7 });
        if (h.burnT <= 0) this.kill(h);
      }
      const dx = player.pos.x - h.pos.x, dz = player.pos.z - h.pos.z;
      const d = Math.hypot(dx, dz) || 0.001;
      if (d > 110) { this.scene.remove(h.group); h.skin.dispose(); this.list.splice(i, 1); continue; }

      let mx = 0, mz = 0;
      if (d < 45 && player.alive) {
        mx = dx / d; mz = dz / d;
        if (!h.noticed) {
          // huomaa: pysähtyy ja karjaisee ennen hyökkäystä (aivan vieressä ei jää karjumaan)
          h.noticed = true;
          if (d < 35 && d > 5 && h.busy <= 0) { h.busy = 2.3; h.roarT = 0.65; play(h, 'Roar', 0.25); }
        }
      } else {
        h.wanderA += (Math.random() - 0.5) * dt * 2;
        mx = Math.sin(h.wanderA) * 0.4; mz = Math.cos(h.wanderA) * 0.4;
      }
      for (const f of fires) {
        const fdx = h.pos.x - f.x, fdz = h.pos.z - f.z, fd = Math.hypot(fdx, fdz) || 0.01;
        if (fd < 9) { const w = (9 - fd) / 9 * 2.5; mx += fdx / fd * w; mz += fdz / fd * w; }
      }
      let ml = Math.hypot(mx, mz);
      if (ml > 1) { mx /= ml; mz /= ml; ml = 1; }
      h.busy -= dt; h.stagger -= dt; h.atkCd -= dt;
      if (h.roarT > 0 && (h.roarT -= dt) <= 0) this.sfx.roar(Math.max(0.25, 1 - d / 45));
      const still = h.atk || h.busy > 0 || d < 1.5;
      h.speed += ((still ? 0 : ml * SPEED) - h.speed) * Math.min(1, dt * (still ? 9 : 4));
      const dirX = ml > 0.01 ? mx / ml : 0, dirZ = ml > 0.01 ? mz / ml : 0;
      let vx = dirX * h.speed, vz = dirZ * h.speed;
      if (h.atk && d > 1.5) { const u = h.atk.A.hit - h.atk.t; if (u > 0 && u < 0.25) { vx = Math.sin(h.facing) * 2.6; vz = Math.cos(h.facing) * 2.6; } }   // syöksähdys iskuun
      for (const o of this.list) {   // hiidet eivät kulje toistensa sisällä
        if (o === h || o.dead) continue;
        const ox = h.pos.x - o.pos.x, oz = h.pos.z - o.pos.z, od = Math.hypot(ox, oz) || 0.01;
        if (od < 1.5) { vx += ox / od * (1.5 - od) * 3; vz += oz / od * (1.5 - od) * 3; }
      }
      const nx = h.pos.x + (vx + h.kx) * dt, nz = h.pos.z + (vz + h.kz) * dt;
      if (T.height(nx, nz) > -0.6) { h.pos.x = nx; h.pos.z = nz; }
      this.world.resolveCollisions(h.pos, 0.45);
      const kd = Math.pow(0.01, dt);
      h.kx *= kd; h.kz *= kd;
      h.pos.y = T.height(h.pos.x, h.pos.z);
      const target = d < 45 ? Math.atan2(dx, dz) : Math.atan2(mx, mz);
      // iskun alussa kääntyy vielä perässä, juuri ennen osumaa suunta lukittuu: sivulle ehtii väistää
      const turn = h.atk ? (h.atk.t < h.atk.A.hit - 0.22 ? 5 : 0) : 6;
      h.facing += wrapAngle(target - h.facing) * Math.min(1, dt * turn);

      if (h.atk) {
        const K = h.atk; K.t += dt;
        if (!K.done && K.t >= K.A.hit) {
          K.done = true;
          const front = (dx * Math.sin(h.facing) + dz * Math.cos(h.facing)) / d;
          if (d < K.A.reach * h.s && front > K.A.arc && Math.abs(player.pos.y - h.pos.y) < 2 && player.alive) player.damage(K.A.dmg, game, h.pos);
          if (K.name === 'Attack_Slam') {
            this.sfx.slam(Math.max(0.2, 1 - d / 30));
            this.particles.emit(h.pos.x + Math.sin(h.facing) * 1.1, h.pos.y + 0.15, h.pos.z + Math.cos(h.facing) * 1.1, 16, 0x4a3a26, { speed: 2.6, up: 1.8 });
          }
        }
        if (K.t >= h.act[K.name].getClip().duration - 0.12) { h.atkCd = K.A.pause; h.atk = null; }
      } else if (d < 2.3 * h.s && h.atkCd <= 0 && h.busy <= 0 && player.alive && game.state === 'play') {
        const name = Math.random() < 0.3 ? 'Attack_Slam' : 'Attack_Swipe';
        h.atk = { name, A: ATTACKS[name], t: 0, done: false }; play(h, name, 0.12);
      }

      // liike: askelten tahti seuraa todellista vauhtia, joten jalat eivät luista
      if (!h.atk && h.busy <= 0) play(h, h.speed > 1.7 ? 'Run' : h.speed > 0.15 ? 'Walk' : 'Idle', 0.22);
      h.act.Run.timeScale = Math.max(0.6, h.speed / (RUN_V * h.s)); h.act.Walk.timeScale = Math.max(0.5, Math.min(2.4, h.speed / (WALK_V * h.s)));
      h.mixer.update(dt);
      if (h.flash > 0) { h.flash -= dt; h.skin.color.setRGB(2.2, 0.9, 0.7); } else h.skin.color.setRGB(1, 1, 1);
      h.group.position.copy(h.pos);
      h.group.rotation.y = h.facing;
    }
  }
}
