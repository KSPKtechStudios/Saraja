// Valvottaja (ohje 402): haamu, joka tulee yöllä, kun pelaaja ei ole nukkunut kolmeen yöhön. Malli ja animaatiot: assets/models/valvottaja.glb
// (käyttäjän oma). Se kulkee puiden latvoja pitkin, väijyy sieltä ja haukottelee pelaajan väsyneeksi, laskeutuu välillä maahan ja syöksyy.
// Nuotion valoon ja katon alle se ei tule. Lyömällä sen saa pois yhdeksi yöksi, nukkumalla kokonaan. Se ei pudota mitään.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { floatDamage, osuma } from './plates.js';
import { kimpoa, avoimuus, horju, nytkayta, horjuAika } from './horjahdus.js';
import { WATER_LEVEL } from './terrain.js';
import { TYPES } from './world.js';
import glb from '../assets/models/valvottaja.glb';

export const VALVE_YOT = 3;                         // näin monta yötä valvottuaan pelaaja saa sen peräänsä
const HP = 130, TINT = 4.2;                         // vaalennus: kaapu on melkein musta, ja yö on pimeä
const LATVA_V = 4.2, LATVA_A = 2.1, MAA_V = 2.9;    // vauhti latvoissa ja sama animaatiossa (m/s), vauhti maassa
const ISKU_T = 0.92, ISKU = 8, PAINO = 2, HAUKKU = 40, HAUKKU_T = 1.5;
const VALO = 7;                                     // näin lähellä palavaa nuotiota pelaaja on turvassa (m)
const LOOPS = new Set(['Leijuu', 'Latvoilla', 'Väijyy', 'Painaa']);
const rnd = (a, b) => a + Math.random() * (b - a);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const _m = new THREE.Matrix4();

// Myöhemmin: vasta ensimmäisen pomon kaatamisen tai tietyn peliajan jälkeen (SUUNNITTELU_TASOT.md). Nyt aina.
const saaTulla = () => true;

let model = null;
export async function loadValvottajaModel() {
  const g = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), ''), mats = {};
  g.scene.traverse((o) => {
    if (!o.isMesh) return;
    const s = o.material;
    for (const t of [s.map, s.emissiveMap]) if (t) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.needsUpdate = true; }
    o.material = mats[s.name] ||= new THREE.MeshLambertMaterial({ map: s.map, color: new THREE.Color().setScalar(TINT), normalMap: s.normalMap, normalScale: s.normalScale, emissiveMap: s.emissiveMap, emissive: s.emissiveMap ? 0xffffff : 0, emissiveIntensity: 2, alphaTest: s.alphaTest, side: s.side });
  });
  model = { scene: g.scene, clips: Object.fromEntries(g.animations.map((a) => [a.name.normalize('NFC'), a])) };
}

// kehittäjätyökalujen kuva
export function valvottajanKuva() {
  const root = SkeletonUtils.clone(model.scene), g = new THREE.Group(), m = new THREE.AnimationMixer(root); g.add(root);
  m.clipAction(model.clips.Leijuu).play(); m.update(0.1); return g;
}

export class Valvottaja {
  constructor(scene, world, particles, sfx) {
    this.scene = scene; this.world = world; this.particles = particles; this.sfx = sfx;
    this.list = []; this.valve = 0; this.ohi = 0; this.tuloT = rnd(15, 45);   // valve: valvotut yöt, ohi: päivä, jonka yöltä se on jo häädetty
  }

  clear() { for (const o of [...this.list]) this.remove(o); }
  remove(o) { this.scene.remove(o.group); for (const t of o.mats) t.dispose(); this.list = this.list.filter((q) => q !== o); }

  maa(x, z) { return Math.max(this.world.ground.height(x, z), WATER_LEVEL) + 0.12; }
  // Puun latvan korkeus maailmassa
  huippu(it) {
    if (it.latvaY === undefined) {
      const g = it.mesh.userData.hi || it.mesh.geometry; if (!g.boundingBox) g.computeBoundingBox();
      it.mesh.getMatrixAt(it.index, _m); it.latvaY = _m.elements[13] + g.boundingBox.max.y * _m.elements[5];
    }
    return it.latvaY;
  }
  latva(x, z) { let y = -Infinity; for (const it of this.world.nearbyItems(x, z, 1.4)) if (it.mesh && TYPES[it.type]?.tree) y = Math.max(y, this.huippu(it)); return y; }
  // Seuraava väijymispuu: pelaajan ympäriltä, mieluiten hypyn päässä haamusta
  puu(p, o, lo, hi) {
    let best = null, bs = 1e9;
    for (const it of this.world.nearbyItems(p.x, p.z, hi)) {
      if (!it.mesh || !TYPES[it.type]?.tree || it === o?.puu) continue;
      const d = Math.hypot(it.x - p.x, it.z - p.z), h = this.huippu(it) - it.y;
      if (d < lo || h < 5) continue;
      const s = (o ? Math.abs(Math.hypot(it.x - o.pos.x, it.z - o.pos.z) - 11) : 0) - h * 0.4 + Math.random() * 9;
      if (s < bs) { bs = s; best = it; }
    }
    return best;
  }

  spawn(p) {
    if (!model) return null;
    const root = SkeletonUtils.clone(model.scene), group = new THREE.Group(), mats = [], puu = this.puu(p, null, 16, 34);
    root.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); mats.push(m.material); m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 3); } });
    group.add(root);
    const mixer = new THREE.AnimationMixer(root), act = {};
    for (const n in model.clips) { const a = act[n] = mixer.clipAction(model.clips[n]); if (!LOOPS.has(n)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } }
    let x = puu?.x, z = puu?.z;
    if (!puu) { const a = rnd(-Math.PI, Math.PI); x = p.x + Math.sin(a) * 17; z = p.z + Math.cos(a) * 17; }
    const o = { group, mats, mixer, act, cur: null, s: 1, pos: new THREE.Vector3(x, puu ? this.huippu(puu) - 0.7 : this.maa(x, z), z), puu, facing: Math.atan2(p.x - x, p.z - z), hp: HP, maxHp: HP, dead: false, speed: 0, kx: 0, kz: 0, flash: 0, kipu: 0, noticed: true };
    this.scene.add(group); this.list.push(o); this.set(o, puu ? 'vaijy' : 'nousu');
    return o;
  }

  set(o, st) {
    o.st = st; o.t = 0; o.tehty = false; o.kesto = st === 'vaijy' ? rnd(3.5, 7) : 0;
    const [n, f] = { nousu: ['Ilmestyy', 0], vaijy: ['Väijyy', 0.4], latvat: ['Latvoilla', 0.35], haukotus: ['Haukotus', 0.3], maa: ['Leijuu', 0.5], huomaa: ['Huomaa', 0.2], syoksy: ['Syöksy', 0.12], painaa: ['Painaa', 0.2], osuma: ['Osuma', 0.06], pois: ['Haihtuu', 0.2] }[st];
    const a = o.act[n], e = o.act[o.cur];
    if (n === o.cur) { if (!LOOPS.has(n)) a.reset().play(); return; }
    a.reset().play(); a.timeScale = 1; if (e) e.crossFadeTo(a, f, false); o.cur = n;
  }
  kesto(o) { return o.act[o.cur].getClip().duration; }
  // Takaisin latvoihin; aukealla vain kauemmas
  ylos(o, p) { o.kipu = 0; o.puu = this.puu(p, o, 9, 30); this.set(o, o.puu ? 'latvat' : 'maa'); o.vaisto = o.puu ? 0 : 4; }

  damage(o, n, fx, fz, game) {
    if (o.dead || o.st === 'pois' || o.st === 'nousu') return;
    n *= avoimuus(o, !['maa', 'huomaa', 'syoksy'].includes(o.st) || (o.st === 'syoksy' && o.t > ISKU_T), fx, fz);
    o.hp -= n; o.kipu += n; o.flash = 0.15; o.kx = fx * 2.2; o.kz = fz * 2.2;
    floatDamage('valvottaja', o, o.pos.x, o.pos.y + 2.4, o.pos.z, n);
    this.sfx.paikasta(o.pos).hit(); this.particles.emit(o.pos.x, o.pos.y + 1.6, o.pos.z, 12, 0x1c2028, { speed: 1.8, up: 1.4, grav: -0.1, life: 0.9 });
    if (o.hp <= 0) { this.ohi = game.sky.day; this.haihdu(o); game.ui.toast('Valvottaja katosi täksi yöksi.', 'good'); return; }
    nytkayta(o, fx, fz);
    // valmiina olevaa ei pysäytä yksi isku: se syöksyy päälle. Täysi mittari katkaisee syöksynkin.
    if (horju(o, 60) || !osuma.heikko) this.set(o, 'osuma'); else if (o.st === 'maa' && o.pos.y < game.player.pos.y + 1.5) this.set(o, 'syoksy');
  }
  haihdu(o) { if (o.st === 'pois') return; o.dead = true; this.set(o, 'pois'); this.sfx.paikasta(o.pos).haamuhuuto(this.kuuluu(o)); }
  kuuluu(o) { return Math.max(0.15, 1 - (o.d ?? 20) / 45); }

  // Uusi aamu: nukuttu yö nollaa valvomisen
  aamu(nukuttu, game) {
    this.valve = nukuttu ? 0 : this.valve + 1;
    if (this.valve === VALVE_YOT - 1) game.ui.toast('Kaksi yötä valveilla. Silmiä kirvelee.', 'bad');
    else if (this.valve === VALVE_YOT) game.ui.toast('Kolme yötä valveilla. Joku on huomannut sen.', 'bad');
  }

  // Onko pelaaja nuotion valossa tai katon alla
  turvassa(p, game) {
    return (game.campfires?.lit || []).some((f) => Math.hypot(f.x - p.x, f.z - p.z) < VALO) || !!game.builds?.roofed(p.x, p.y, p.z);
  }

  update(dt, player, game) {
    if (!model || dt <= 0) return;
    const yo = game.sky.isNight, p = player.pos;
    if (!this.list.length) {
      if (!yo || !player.alive || this.valve < VALVE_YOT || this.ohi === game.sky.day || !saaTulla(game)) return;
      if ((this.tuloT -= dt) > 0) return;
      this.tuloT = rnd(15, 45); if (this.spawn(p)) this.sfx.haamuhuuto(0.35);
    }
    for (const o of [...this.list]) {
      const dx = p.x - o.pos.x, dz = p.z - o.pos.z, d = o.d = Math.hypot(dx, dz) || 0.001;
      if (d > 90) { this.remove(o); continue; }
      if (!o.dead && (!yo || !player.alive)) this.haihdu(o);
      o.t += dt; this.think(o, dt, player, d, dx / d, dz / d, game);
      if (o.st === 'pois' && o.t >= this.kesto(o)) { this.remove(o); continue; }
      o.flash -= dt; const k = o.flash > 0 ? TINT * 2 : TINT; for (const t of o.mats) t.color.setRGB(k, o.flash > 0 ? TINT : k, o.flash > 0 ? TINT : k);
      if (o.st === 'pois') { const q = Math.max(0.02, 1 - Math.max(0, o.t / this.kesto(o) - 0.72) / 0.28); o.group.scale.set(q, 1 + (1 - q) * 0.5, q); if (Math.random() < dt * 22) this.particles.emit(o.pos.x + rnd(-0.4, 0.4), o.pos.y + rnd(1, 3), o.pos.z + rnd(-0.4, 0.4), 1, 0x1c2028, { speed: 0.5, up: 0.9, grav: -0.2, life: 1.2 }); }
      o.group.position.copy(o.pos); const N = horjuAika(o, dt); o.group.rotation.order = 'YXZ'; o.group.rotation.set(N[0], o.facing, N[1]); o.mixer.update(dt);
    }
  }

  think(o, dt, player, d, ux, uz, game) {
    const p = player.pos, B = game.builds, loppu = o.t >= this.kesto(o) - 0.05;
    let v = 0, mx = 0, mz = 0, katse = Math.atan2(ux, uz), kaanto = 4, y = null, vy = 5;
    const kohti = (x, z, n) => { const ex = x - o.pos.x, ez = z - o.pos.z, l = Math.hypot(ex, ez) || 0.001; mx = ex / l; mz = ez / l; v = n; return l; };
    switch (o.st) {
      case 'nousu': y = this.maa(o.pos.x, o.pos.z); if (loppu) this.set(o, 'maa'); break;
      case 'vaijy':
        if (o.puu && !o.puu.alive) { this.ylos(o, p); break; }        // puu kaadettiin alta
        y = o.puu ? this.huippu(o.puu) - 0.7 : this.maa(o.pos.x, o.pos.z);
        if (o.puu) { o.pos.x += (o.puu.x - o.pos.x) * Math.min(1, dt * 2); o.pos.z += (o.puu.z - o.pos.z) * Math.min(1, dt * 2); }
        if (o.t < o.kesto) break;
        if (d < 32 && Math.random() < 0.4 && !o.haukkasi) { o.haukkasi = true; this.set(o, 'haukotus'); break; }
        o.haukkasi = false;
        if (d < 26 && !this.turvassa(p, game) && Math.random() < 0.65) { this.set(o, 'maa'); o.vaisto = 0; } else this.ylos(o, p);
        break;
      case 'haukotus':
        // pitkä haukotus tarttuu: silmäluomet painuvat hetkeksi ja kestävyyttä katoaa
        if (!o.tehty && o.t >= HAUKKU_T) { o.tehty = true; this.sfx.paikasta(o.pos).haukotus(this.kuuluu(o)); if (d < 34) { game.rapayta(); player.stamina = Math.max(0, player.stamina - HAUKKU); player.stDelay = 1; } }
        if (loppu) { if (o.puu) this.set(o, 'vaijy'); else this.set(o, 'maa'); }
        break;
      case 'latvat': {
        if (!o.puu?.alive) { this.ylos(o, p); break; }
        const l = kohti(o.puu.x, o.puu.z, LATVA_V); katse = Math.atan2(mx, mz); kaanto = 5;
        y = Math.max(this.latva(o.pos.x + mx * 1.5, o.pos.z + mz * 1.5) - 1.1, this.maa(o.pos.x, o.pos.z) + 2.5); if (l < 4) y = this.huippu(o.puu) - 0.8;
        vy = 4.5;
        o.act.Latvoilla.timeScale = Math.max(0.7, o.speed / LATVA_A);
        if (Math.random() < dt * 1.6) this.sfx.paikasta(o.pos).oksa(this.kuuluu(o) * 0.7);
        if (l < 0.5 || o.t > 14) { this.set(o, 'vaijy'); }
        break;
      }
      case 'maa': {
        y = this.maa(o.pos.x, o.pos.z); if (d < 8) y = Math.max(y, Math.min(p.y, y + 4));
        const turva = this.turvassa(p, game);
        if (o.vaisto > 0) { o.vaisto -= dt; kohti(o.pos.x - ux, o.pos.z - uz, MAA_V); katse = Math.atan2(mx, mz); break; }
        if (turva || o.t > 22 || o.jumi > 1) { o.jumi = 0; if (o.puu = this.puu(p, o, 9, 30)) this.set(o, 'latvat'); else if (turva && d < 11) kohti(o.pos.x - ux, o.pos.z - uz, 1.5); break; }
        if (o.pos.y > y + 1.5) { kohti(p.x, p.z, 1); break; }         // laskeutuu ensin
        if (d < 5.2) this.set(o, o.nahty ? 'syoksy' : 'huomaa'); else kohti(p.x, p.z, MAA_V * (d > 14 ? 1.5 : 1));
        break;
      }
      case 'huomaa': y = this.maa(o.pos.x, o.pos.z); o.nahty = true; if (!o.tehty) { o.tehty = true; this.sfx.paikasta(o.pos).haamuhuuto(this.kuuluu(o)); } if (loppu) this.set(o, d < 6 ? 'syoksy' : 'maa'); break;
      case 'syoksy':
        if (o.t <= dt * 1.5) this.sfx.paikasta(o.pos).uhka('valvottaja', 1);
        y = Math.max(this.maa(o.pos.x, o.pos.z), Math.min(p.y, this.maa(o.pos.x, o.pos.z) + 4)); kaanto = o.t < 0.45 ? 9 : 0;
        if (o.t > 0.42 && o.t < ISKU_T) { if (d > 1.15) { mx = Math.sin(o.facing); mz = Math.cos(o.facing); v = 9.5; o.speed += (v - o.speed) * Math.min(1, dt * 14); } else o.speed *= Math.pow(0.0001, dt * 3); }
        if (!o.tehty && o.t >= ISKU_T) {
          o.tehty = true; let torjui = false; const hp = player.hp;
          if (d < 2 && ux * Math.sin(o.facing) + uz * Math.cos(o.facing) > 0.4 && player.alive && Math.abs(p.y - o.pos.y) < 1.8 && !B?.wallBetween(o.pos, p)) player.damage(ISKU, game, o.pos, () => { torjui = true; }, (n, x, z) => this.damage(o, n, x, z, game));
          kimpoa(o, player, 0.9);
          if (torjui) this.set(o, 'osuma'); else if (player.hp <= hp - ISKU + 0.01 && !o.dead) this.set(o, 'painaa');
        }
        if (o.st === 'syoksy' && o.t > this.kesto(o) + 0.35) this.ylos(o, p);   // ohi menneen syöksyn jälkeen hetken avoin
        break;
      case 'painaa':
        // painajainen: istuu päällä, kunnes sitä lyö tai pääsee alta pois
        y = o.pos.y; kaanto = 3; o.painoT = (o.painoT || 0) + dt;
        if (d > 2.1 || o.t > 3 || !player.alive) { this.ylos(o, p); break; }
        player.stamina = Math.max(0, player.stamina - 26 * dt); player.stDelay = 0.6;
        if (o.painoT > 0.8) { o.painoT = 0; player.damage(PAINO, game); }
        break;
      case 'osuma': y = this.maa(o.pos.x, o.pos.z); kaanto = 2; if (o.puu && o.pos.y > y + 4) y = o.pos.y; if (loppu) { if (o.kipu > 45) this.ylos(o, p); else this.set(o, o.pos.y > this.maa(o.pos.x, o.pos.z) + 4 ? 'latvat' : 'maa'); } break;
      case 'pois': kaanto = 0; break;
    }
    o.speed += (v - o.speed) * Math.min(1, dt * 4);
    const x = o.pos.x, z = o.pos.z;
    if (v) { o.mx = mx; o.mz = mz; }
    o.pos.x += ((o.mx || 0) * o.speed + o.kx) * dt; o.pos.z += ((o.mz || 0) * o.speed + o.kz) * dt;
    const j = Math.pow(0.02, dt); o.kx *= j; o.kz *= j;
    if (o.st === 'maa' || o.st === 'syoksy') { B?.collide(o.pos, o.pos.y, 0.4); o.jumi = v && Math.hypot(o.pos.x - x, o.pos.z - z) < v * dt * 0.2 ? (o.jumi || 0) + dt : 0; }   // talon seinän läpi se ei pääse
    if (y !== null) o.vy = (o.vy || 0) + (Math.max(-vy, Math.min(vy, (y - o.pos.y) * 2.5)) - (o.vy || 0)) * Math.min(1, dt * 5); else o.vy = 0;
    o.pos.y += o.vy * dt;
    if (kaanto) o.facing += wrap(katse - o.facing) * Math.min(1, dt * kaanto);
  }
}
