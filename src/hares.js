// Jänikset lehdoissa ja niityillä, satunnaisesti mäntymetsässä, ei koskaan aarnimetsässä (ohje 288). Malli: Sketchfab "Rabbit Rigged" (FourthGreen, CC BY 4.0),
// yksinkertaistettu ja pikselitekstuuri (tools/blender/convert_rabbit.py). Mallin oma juoksuanimaatio: paikallaan
// jänis istuu (animaation kyyristynyt alkuasento), välillä se loikkii muutaman hypyn ja nyhtää pää maassa.
// Kun pelaaja tulee lähelle (juosten kauempaa, hiipien tuskin lainkaan), se säikähtää, jähmettyy hetkeksi
// ja pinkaisee pakoon siksakaten. Osumasta se kiljaisee, pomppaa ilmaan ja säntää paniikissa ristiin rastiin.
import * as THREE from 'three';
import { floatDamage } from './plates.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { BIOME } from './terrain.js';
import { pressGrass } from './materials.js';
import janisGlb from '../assets/models/janis.glb';

let model = null;
export async function loadHareModel() {
  const b = janisGlb;
  const g = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
  let map = null;
  g.scene.traverse((o) => { if (o.isMesh && o.material.map) map = o.material.map; });
  if (map) { map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.needsUpdate = true; }
  const box = new THREE.Box3().setFromObject(g.scene, true);
  model = { scene: g.scene, clip: g.animations[0], mat: new THREE.MeshLambertMaterial({ map }), h: box.max.y - box.min.y, y0: box.min.y };
}

const _v = new THREE.Vector3();
const H = 0.62;                 // istuvan jäniksen korkeus korvineen (m)
// eläviä jäniksiä enintään pelaajan ympärillä: [määrä, todennäköisyys, että paikka kelpaa]
const HOMES = { [BIOME.LEHTO]: [8, 1], [BIOME.NIITTY]: [7, 0.8], [BIOME.HAVU]: [2, 0.12], [BIOME.VAARA]: [2, 0.12] };
const MAX = 12, FAR = 85;
// Rauhallinen loikka: kesto (s) ja pituus (m). Pako: vauhti ja vauhti paniikissa (m/s); pelaajan juoksu on 6,2.
const HOP_T = 0.78, HOP_D = 0.6, FLEE = 6.8, PANIC = 7.6;
const AIR0 = 0.27, AIR1 = 0.82;   // ilmalento juoksuanimaation vaiheessa: takajalat ponnistavat, etutassut laskeutuvat
const rnd = (a, b) => a + Math.random() * (b - a);
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

export class HareManager {
  constructor(scene, world) {
    this.scene = scene; this.world = world; this.T = world.terrain;
    this.list = []; this.spawnT = 2;
  }

  okSpot(x, z) {
    const T = this.T, h = T.height(x, z);
    if (h < 0.6 || T.normal(x, z).y < 0.85) return false;
    const b = T.biome(x, z, h), o = HOMES[b];
    return !!o && Math.random() < o[1] && this.list.filter((q) => !q.dead && (q.home === b || this.T.biome(q.pos.x, q.pos.z) === b)).length < o[0] && !this.world.nearbyItems(x, z, 0.4).some((i) => i.r > 0.1);
  }

  spawn(x, z) {
    const root = SkeletonUtils.clone(model.scene);
    root.traverse((o) => { if (o.isMesh) { o.material = model.mat; o.castShadow = true; o.frustumCulled = false; } });
    const s = H / model.h * rnd(0.9, 1.1);
    const group = new THREE.Group();
    root.scale.setScalar(s); root.position.y = -model.y0 * s;
    group.add(root);
    this.scene.add(group);
    const mixer = new THREE.AnimationMixer(root);
    const act = mixer.clipAction(model.clip); act.play(); act.paused = true; act.time = 0;
    const h = {
      group, root, mixer, act, s, pos: new THREE.Vector3(x, this.T.height(x, z), z), facing: rnd(-Math.PI, Math.PI), home: this.T.biome(x, z),
      state: 'sit', t: rnd(1, 4), speed: 0, hops: 0, aw: 0, zig: 0, nib: 0, hp: 12, maxHp: 12,
    };
    this.list.push(h);
  }

  update(dt, player, cam = null) {
    if (!model) return;
    const T = this.T, p = player.pos;
    // ilmestyminen ja poistuminen pelaajan ympäriltä
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      const n = this.list.filter((h) => !h.dead).length;
      this.spawnT = n < 4 ? 1 : 3;
      for (let k = 0; k < 6 && n < MAX; k++) {
        const a = Math.random() * Math.PI * 2, d = rnd(28, 62), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
        if (cam && d < 48) { cam.getWorldDirection(_v); if ((_v.x * (x - p.x) + _v.z * (z - p.z)) / d > 0.45) continue; }   // ei ilmesty silmien eteen
        if (!this.okSpot(x, z)) continue;
        this.spawn(x, z);
        // usein kaveri tai kaksi vierellä (ei mäntymetsässä)
        for (let j = this.list[this.list.length - 1].home === BIOME.HAVU ? 0 : (Math.random() * 3) | 0; j > 0; j--) { const u = x + rnd(-4, 4), w = z + rnd(-4, 4); if (this.okSpot(u, w)) this.spawn(u, w); }
        break;
      }
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const h = this.list[i];
      if (Math.hypot(h.pos.x - p.x, h.pos.z - p.z) > FAR || (h.dead && (h.deadT += dt) > 300)) { this.scene.remove(h.group); this.list.splice(i, 1); continue; }
      if (h.dead) { const u = Math.min(1, h.deadT / 0.4); h.group.position.y = h.pos.y + 0.13 * u * u * (3 - 2 * u); h.group.rotation.x = 0; h.group.rotation.z = h.fallSide * 1.5 * u * u * (3 - 2 * u); continue; }
      this.think(h, dt, player);
      this.move(h, dt);
    }
  }

  think(h, dt, player) {
    const p = player.pos, dx = p.x - h.pos.x, dz = p.z - h.pos.z, d = Math.hypot(dx, dz);
    const hs = Math.hypot(player.vel.x, player.vel.z);
    const near = hs > 5 ? 17 : hs > 2.6 ? 10 : hs > 0.3 ? (player.sneak ? 3.5 : 8) : (player.sneak ? 2.5 : 5);
    h.t -= dt;
    if (h.panic > 0) h.panic -= dt;
    if (h.state !== 'flee' && h.state !== 'freeze' && d < near && player.alive !== false) {
      h.state = 'freeze'; h.t = rnd(0.35, 0.8); h.fleeDir = Math.atan2(-dx, -dz); h.speed = 0;   // säikähdys: jähmettyy
    }
    switch (h.state) {
      case 'freeze':
        if (h.t <= 0) { h.state = 'flee'; h.t = rnd(4, 7); h.zig = 0; }
        break;
      case 'flee':
        h.zig -= dt;
        if (h.zig <= 0) { const w = h.panic > 0 ? 1.25 : 0.8; h.zig = h.panic > 0 ? rnd(0.4, 0.8) : rnd(0.7, 1.4); h.fleeDir = Math.atan2(-dx, -dz) + rnd(-w, w); if (h.panic > 0 && !h.jump && Math.random() < 0.22) h.jump = { t: 0, h: rnd(0.25, 0.5), spin: rnd(-1.2, 1.2) }; }   // siksak
        if (h.t <= 0 && d > 25) { h.state = 'sit'; h.t = rnd(2, 5); }
        break;
      case 'hop':
        if (h.t <= 0) { h.hops--; if (h.hops <= 0) { h.state = Math.random() < 0.5 ? 'nibble' : 'sit'; h.t = rnd(2, 6); } else h.t = HOP_T; }
        break;
      default:   // sit, nibble
        if (h.t <= 0) {
          if (Math.random() < 0.55) { h.state = 'hop'; h.hops = 1 + ((Math.random() * 4) | 0); h.t = HOP_T; h.ph = 0; h.turnTo = h.facing + rnd(-1.2, 1.2); }
          else { h.state = h.state === 'sit' ? 'nibble' : 'sit'; h.t = rnd(2, 6); }
        }
    }
  }

  move(h, dt) {
    const T = this.T;
    const calm = h.state === 'hop', tgt = h.state === 'flee' ? (h.panic > 0 ? PANIC : FLEE) : 0;
    if (h.state === 'flee') { const m = dt * (h.panic > 0 ? 5.5 : 3.6); h.facing += Math.max(-m, Math.min(m, wrap(h.fleeDir - h.facing))); }
    if (calm) {   // loikka: kyyristys, ponnistus, lyhyt lento ja lasku; eteen mennään vain ilmassa
      h.ph = 1 - Math.max(0, h.t) / HOP_T;
      const a = Math.max(0, Math.min(1, (h.ph - AIR0) / (AIR1 - AIR0)));
      h.speed = HOP_D / HOP_T / (AIR1 - AIR0) * Math.PI / 2 * Math.sin(Math.PI * a);
      const m = dt * 2.2; h.facing += Math.max(-m, Math.min(m, wrap(h.turnTo - h.facing)));
    } else h.speed += (tgt - h.speed) * Math.min(1, dt * (h.state === 'flee' ? 5 : 8));
    if (h.speed > 0.05) {
      const nx = h.pos.x + Math.sin(h.facing) * h.speed * dt, nz = h.pos.z + Math.cos(h.facing) * h.speed * dt;
      const deep = T.biome(nx, nz) === BIOME.AARNI && T.biome(h.pos.x, h.pos.z) !== BIOME.AARNI;   // aarnimetsään jänis ei mene
      if (deep || T.height(nx, nz) < 0.35) { h.facing += Math.PI * 0.6; if (h.state === 'flee') h.fleeDir = h.facing; }   // ei veteen
      else { h.pos.x = nx; h.pos.z = nz; }
    }
    h.pos.y = T.height(h.pos.x, h.pos.z);
    h.group.position.copy(h.pos);
    h.group.rotation.x = h.group.rotation.z = 0;
    // pakenevan pitkät loikat: joka neljäs niin korkea, että jänis näkyy heinän yli
    if (h.speed > 0.4 && !h.jump) {
      const big = !calm && Math.floor(h.ph || 0) % 4 === 3;
      if (!calm) h.ph = (h.ph || 0) + h.speed * dt / (big ? 3.9 : 2.7);
      const w = Math.max(0, Math.min(1, (h.ph % 1 - AIR0) / (AIR1 - AIR0))), top = calm ? 0.1 : big ? 0.6 : 0.26, k = calm ? 1 : Math.min(1, h.speed / 4);
      h.group.position.y += top * k * 4 * w * (1 - w); if (w > 0 && w < 1) h.group.rotation.x = -(1 - 2 * w) * Math.min(1, w * 6, (1 - w) * 6) * Math.min(0.4, 0.08 + top * 0.6) * k;
    }
    pressGrass(h.pos.x, h.pos.z, h.speed > 3 ? 0.7 : 1.25, dt, Math.sin(h.facing) * Math.min(1, h.speed), Math.cos(h.facing) * Math.min(1, h.speed));   // pesä tai vana heinässä
    if (h.jump) {                                              // pomppu: kaari ilmaan ja kiepsahdus
      const u = Math.min(1, (h.jump.t += dt) / 0.62), w = Math.sin(Math.PI * u);
      h.group.position.y += h.jump.h * w; h.group.rotation.x = -0.5 * Math.cos(Math.PI * u) * w; h.group.rotation.z = h.jump.spin * w * 0.5;
      if (u >= 1) h.jump = null;
    }
    h.group.rotation.y = h.facing;
    // animaatio: liikkuessa juoksusykli nopeuden mukaan; paikallaan kyyristynyt alkuasento, nyhtäessä pää nyökkii
    // juoksusykli on sidottu loikan vaiheeseen: yksi kierros loikkaa kohti, joten jalat ja lento osuvat yhteen
    const D = model.clip.duration;
    if (calm || h.speed > 0.4) { h.act.time = D * Math.min(0.999, (h.ph || 0) % 1); h.mixer.update(0); }
    else {
      if (h.act.time > D * 0.8) h.act.time = 0;   // syklin loppu on sama asento kuin alku
      const t0 = h.state === 'nibble' ? 0.04 + Math.max(0, Math.sin(performance.now() * 0.006 + h.s * 40)) * 0.04 : 0;
      h.act.time += (t0 - h.act.time) * Math.min(1, dt * 8);
      h.mixer.update(0);
    }
  }

  damage(h, amount, fromX, fromZ, game) {
    if (h.dead) return;
    h.hp -= amount;
    game?.sfx.hit();
    floatDamage('hare', h, h.pos.x, h.pos.y + 0.62, h.pos.z, amount);
    game?.particles.emit(h.pos.x, h.pos.y + 0.2, h.pos.z, 6, 0x7a1414, { speed: 2, up: 1.5, grav: -9, life: 0.6 });
    if (h.hp <= 0) {
      h.dead = true; h.deadT = 0; h.speed = 0; h.fallSide = Math.random() < 0.5 ? 1 : -1; h.act.paused = true;
      game?.ui.toast('Jänis kaatui. Nylje se (E).', 'good');
      return;
    }
    h.state = 'flee'; h.t = rnd(6, 9); h.fleeDir = Math.atan2(h.pos.x - fromX, h.pos.z - fromZ); h.zig = 0.3;
    h.panic = rnd(5, 8); h.jump = { t: 0, h: rnd(0.45, 0.65), spin: rnd(-1.5, 1.5) }; h.speed = Math.max(h.speed, 4);
    game?.sfx.janisparka?.(0.8);
    this.scare(h.pos.x, h.pos.z, 14);
  }

  // äkillinen ääni tai toisen jäniksen hätä säikäyttää lähellä olevat
  scare(x, z, r = 8) {
    for (const h of this.list) if (!h.dead && h.state !== 'flee' && h.state !== 'freeze' && Math.hypot(h.pos.x - x, h.pos.z - z) < r) { h.state = 'freeze'; h.t = rnd(0.1, 0.35); h.fleeDir = Math.atan2(h.pos.x - x, h.pos.z - z); h.speed = 0; }
  }

  carcassNear(x, z, r = 1.8) {
    let best = null, bd = r;
    for (const h of this.list) { if (!h.dead || h.looted) continue; const d = Math.hypot(h.pos.x - x, h.pos.z - z); if (d < bd) { bd = d; best = h; } }
    return best;
  }

  clear() { for (const h of this.list) this.scene.remove(h.group); this.list = []; }
}
