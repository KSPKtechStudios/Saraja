// Maahinen (ohje 286): mäntymetsän ja aarnimetsän pieni jekuttaja. Malli ja animaatiot: assets/models/maahinen.glb (käyttäjän oma).
// Se ei ole varsinainen vihollinen vaan kiusanhenki: makaa mättäänä, kunnes pelaaja on vieressä, ponkaisee esiin säikyttelemään,
// nauraa, viskoo käpyjä, hiipii selän taakse näpäyttämään kepillä ja juoksee karkuun. Se ei koskaan tapa pelaajaa.
// Maahan pudotetun esineen (drops.js) se käy nappaamassa. Saaliin saa takaisin osumalla siihen; jos se pääsee maan alle, tavara jää
// sen piiloon (stash) ja seuraava maahinen kantaa sitä. Kun jekut on tehty tai siihen on osuttu tarpeeksi, se sukeltaa maan alle.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { floatDamage } from './plates.js';
import { kimpoa, horju, nytkayta, horjuAika } from './horjahdus.js';
import { charK } from './palo.js';
import { groundModel } from './drops.js';
import { BIOME } from './terrain.js';
import glb from '../assets/models/maahinen.glb';

export const HP = 82, SCALE = 1.42;                       // noin 1,1 m korkea
// askelten vauhti animaatioissa (m/s, kun mallin koko = 1; mitattu tukijalasta askeleen pidennyksen jälkeen)
const SNEAK_A = 0.38, RUN_A = 2.1, SNEAK_V = 0.8, RUN_V = 3.6;
const CONE_DMG = 2, STICK_DMG = 3, MERCY = 8;      // MERCY: tämän alle elinvoiman mennessä se vain säikyttelee
const THROW_T = 0.84, HIT_T = 0.6, GRAB_T = 0.55;  // heiton irrotus, kepin osuma ja näpistyksen tarttuminen (s)
const TINT = 1.5;                                  // vaalennus: mallin tekstuuri on tumma metsän varjoon
const MOUNDS = 3, DAY_GAP = [200, 420];            // mättäitä pelaajan ympärillä yöllä; päivällä harvinainen: yksi mätäs näin monen sekunnin välein (ohje 296)
const LOOPS = new Set(['Lepo', 'Hiipii', 'Juoksu', 'Mätäs', 'Nauru']);
const rnd = (a, b) => a + Math.random() * (b - a);
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Quaternion(), _i = new THREE.Quaternion();

let model = null, coneGeo = null, coneMat = null;

// Lyhyet jalat ottavat pidemmän askeleen: reiden ja säären heilahdus keskiasennon ympärillä kerrotaan k:lla
function stride(clip, k) {
  for (const t of clip.tracks) {
    if (!/^(thigh|shin)_[LR]\.quaternion$/.test(t.name)) continue;
    const a = t.values, m = [0, 0, 0, 0];
    for (let i = 0; i < a.length; i += 4) { const s = a[0] * a[i] + a[1] * a[i + 1] + a[2] * a[i + 2] + a[3] * a[i + 3] < 0 ? -1 : 1; for (let j = 0; j < 4; j++) m[j] += a[i + j] * s; }
    _m.fromArray(m).normalize(); const inv = _m.clone().invert();
    for (let i = 0; i < a.length; i += 4) { _q.fromArray(a, i).premultiply(inv); if (_q.w < 0) _q.set(-_q.x, -_q.y, -_q.z, -_q.w); _i.identity().slerp(_q, k).premultiply(_m).normalize().toArray(a, i); }
  }
}

export async function loadMaahinenModel() {
  const g = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '');
  const mats = {};
  g.scene.traverse((o) => {
    if (!o.isMesh) return;
    const s = o.material;
    for (const t of [s.map, s.emissiveMap]) if (t) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.needsUpdate = true; }
    mats[s.name] ||= new THREE.MeshLambertMaterial({ map: s.map, color: new THREE.Color().setScalar(TINT), normalMap: s.normalMap, normalScale: s.normalScale, emissiveMap: s.emissiveMap, emissive: s.emissiveMap ? 0xffffff : 0, emissiveIntensity: 1.6, alphaTest: s.alphaTest, side: s.alphaTest ? THREE.DoubleSide : THREE.FrontSide });
    o.material = mats[s.name];
  });
  const clips = Object.fromEntries(g.animations.map((a) => [a.name.normalize('NFC'), a]));
  stride(clips.Juoksu, 2.1); stride(clips.Hiipii, 1.9);
  model = { scene: g.scene, clips };
}
export const maahinenClips = () => model;           // testejä varten

// kehittäjätyökalujen kuva: maahinen nousseena mättäästä
export function maahisenKuva() { const m = make(); m.mixer.stopAllAction(); m.act.Lepo.reset().play(); m.mixer.update(0.1); return m.group; }
function make() {
  const root = SkeletonUtils.clone(model.scene), group = new THREE.Group(), mats = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone(); mats.push(o.material);
    o.castShadow = o.receiveShadow = true; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.4, 0), 1.4);
  });
  group.add(root); group.scale.setScalar(SCALE);
  const mixer = new THREE.AnimationMixer(root), act = {};
  for (const n in model.clips) { const a = act[n] = mixer.clipAction(model.clips[n]); if (!LOOPS.has(n)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } }
  act['Mätäs'].play(); act['Mätäs'].time = Math.random() * 1.5; mixer.update(0);
  return { group, root, mixer, act, cur: 'Mätäs', mats, hand: root.getObjectByName('hand_L') };
}
function play(m, name, fade = 0.15) {
  const a = m.act[name];
  if (m.cur === name) { if (!LOOPS.has(name)) { a.reset().play(); } return; }
  a.reset().play(); m.act[m.cur].crossFadeTo(a, fade, false); m.cur = name;
}

// Käpy: suomukerrokset kapenevina renkaina
function cone() {
  if (!coneGeo) {
    const R = [[0, 0.012], [0.02, 0.034], [0.028, 0.026], [0.05, 0.038], [0.058, 0.028], [0.08, 0.031], [0.088, 0.02], [0.106, 0.019], [0.13, 0.002]];
    coneGeo = new THREE.LatheGeometry(R.map(([y, r]) => new THREE.Vector2(r, y - 0.06)), 7).toNonIndexed(); coneGeo.computeVertexNormals();
    const P = coneGeo.attributes.position, c = new Float32Array(P.count * 3), K = [[0.28, 0.16, 0.08], [0.42, 0.26, 0.13], [0.56, 0.38, 0.2]];
    for (let i = 0; i < P.count; i += 3) { const k = K[(i / 3 * 7 + (i / 42 | 0)) % 3 | 0]; for (let j = 0; j < 3; j++) c.set(k, (i + j) * 3); }
    coneGeo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    coneMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  }
  const m = new THREE.Mesh(coneGeo, coneMat); m.castShadow = true; m.scale.setScalar(1.15); return m;
}

export class Maahiset {
  constructor(scene, world, particles, sfx, drops, grass) {
    this.scene = scene; this.world = world; this.T = world.terrain; this.particles = particles; this.sfx = sfx; this.drops = drops; this.grass = grass;
    this.list = []; this.cones = []; this.stash = []; this.spawnT = 3; this.dayT = rnd(90, 300); this.calm = 12;   // calm: tauko, jonka aikana mättäät pysyvät mättäinä
  }

  home(x, z) { const b = this.T.biome(x, z); return b === BIOME.HAVU || b === BIOME.AARNI || b === BIOME.VAARA; }
  // bare: ei ruohotuppaiden keskelle, jotta mätäs näkyy
  okSpot(x, z, bare = true) {
    const h = this.T.height(x, z);
    return h > 0.7 && !this.builds?.near(x, z, 1).length && this.T.normal(x, z).y > 0.93 && this.home(x, z) && !this.world.nearbyItems(x, z, 0.75).some((i) => i.r > 0.1 || i.s || i.log || i.cyl) && !(bare && this.grass?.covered(x, z, 0.75));
  }

  spawn(x, z) {
    if (!model) return null;
    const a = make(), pos = new THREE.Vector3(x, this.T.height(x, z), z);
    const m = { ...a, s: SCALE, pos, facing: rnd(-3.14, 3.14), st: 'mound', t: 0, hp: HP, maxHp: HP, speed: 0, tricks: 0, hits: 0, loot: null, goal: null, target: null, done: false, flash: 0, dead: false, seenT: 0, stuck: 0, kx: 0, kz: 0 };
    m.group.position.copy(pos); m.group.rotation.y = m.facing;
    this.scene.add(m.group); this.list.push(m);
    return m;
  }
  remove(m) { this.scene.remove(m.group); for (const t of m.mats) t.dispose(); const i = this.list.indexOf(m); if (i >= 0) this.list.splice(i, 1); }
  clear() { for (const m of [...this.list]) this.remove(m); for (const c of this.cones) this.scene.remove(c.m); this.cones = []; }

  // Uudet mättäät ilmestyvät metsään kauemmas, mieluiten sinne, minne pelaaja on menossa
  trySpawn(player, cam, max) {
    if (this.list.length >= max || !this.home(player.pos.x, player.pos.z)) return;
    const v = player.vel, go = Math.hypot(v.x, v.z) > 1, dir = Math.atan2(v.x, v.z);
    for (let k = 0; k < 8; k++) {
      const a = go ? dir + rnd(-0.55, 0.55) : rnd(-3.14, 3.14), d = rnd(26, 44), x = player.pos.x + Math.sin(a) * d, z = player.pos.z + Math.cos(a) * d;
      if (!this.okSpot(x, z) || this.list.some((m) => Math.hypot(m.pos.x - x, m.pos.z - z) < 14)) continue;
      if (cam && d < 32) { cam.getWorldDirection(_v); if (_v.x * (x - cam.position.x) + _v.z * (z - cam.position.z) > 0) continue; }   // ei ilmesty silmien eteen
      this.spawn(x, z); return true;
    }
  }

  seen(m, d, cam) {
    if (!cam || d > 25) return false;
    cam.getWorldDirection(_v);
    const x = m.pos.x - cam.position.x, y = m.pos.y + 0.5 - cam.position.y, z = m.pos.z - cam.position.z;
    return (x * _v.x + y * _v.y + z * _v.z) / (Math.hypot(x, y, z) || 1) > 0.86;
  }

  // Osuma lyönnistä tai nuolesta
  damage(m, n, fx, fz, game) {
    if (m.dead || m.st === 'dive') return;
    if (m.st === 'mound') this.wake(m);
    m.hp -= n; m.flash = 0.15; { const kn = m.st === 'whack' ? 0.8 : 2.5; m.kx = fx * kn; m.kz = fz * kn; } m.tricks = Math.min(m.tricks, 2);
    floatDamage('maahinen', m, m.pos.x, m.pos.y + 0.92 * SCALE, m.pos.z, n);
    this.sfx.paikasta(m.pos).hit(); this.particles.emit(m.pos.x, m.pos.y + 0.6, m.pos.z, 10, 0x5f7a34, { speed: 2.2, up: 2.4 });
    nytkayta(m, fx, fz); const kaatui = horju(m, 44);
    if (m.loot) this.giveBack(m, game);
    if (m.hp <= 0) {
      // tarpeeksi saanut: pudottaa sienet päästään ja sukeltaa maan alle
      this.drops.add('sieni', 1 + (Math.random() < 0.5 ? 1 : 0), null, m.pos.x, m.pos.y + 0.8, m.pos.z, { x: rnd(-1, 1), y: 2.6, z: rnd(-1, 1) });
      this.set(m, 'hurt'); m.beaten = true; game?.ui.toast('Maahinen luovutti.', 'good');
    } else if (kaatui) { this.set(m, 'hurt'); m.t = -0.45; }                 // mittari täynnä: lyöntikin katkeaa
    else if (m.st !== 'whack' && m.st !== 'hurt') this.set(m, 'scurry');   // muuten pinkaisee karkuun, ja aloitettu lyönti menee loppuun
  }
  giveBack(m, game) {
    for (const [k, n, f] of m.loot) { const a = rnd(0, 6.28); this.drops.add(k, n, f || null, m.pos.x, m.pos.y + 0.7, m.pos.z, { x: Math.sin(a) * 1.2, y: 3, z: Math.cos(a) * 1.2 }).own = 6; }
    m.loot = null; this.unhold(m); game?.ui.toast('Maahinen pudotti tavarasi!', 'good');
  }
  unhold(m) { if (m.held) { m.held.parent?.remove(m.held); m.held = null; } }

  // carry: ottaa piilosta aiemmin vietyä tavaraa kantoon (ei silloin, kun lähtee hakemaan uutta)
  wake(m, carry = true) {
    m.tricks = 3 + ((Math.random() * 3) | 0);
    if (carry && this.stash.length) m.loot = this.stash.splice(0, 3);
  }

  set(m, st, o = {}) {
    m.st = st; m.t = 0; m.done = false; m.goal = null; Object.assign(m, o);
    const A = { boo: ['Böö', 0.04], laugh: ['Nauru', 0.18], idle: ['Lepo', 0.2], throw: ['Käpyheitto', 0.12], whack: ['Hyökkäys', 0.08], grab: ['Näpistys', 0.1], hurt: ['Osuma', 0.05], dive: ['Maan alle', 0.1], hide: ['Mättääksi', 0.1] }[st];
    if (A) play(m, A[0], A[1]);
  }

  // Seuraava jekku
  next(m, d, player) {
    if (m.loot) { this.set(m, 'flee'); return; }
    if (this.bait(m)) { this.set(m, 'fetch'); return; }
    if (m.tricks-- <= 0 || d > 30 || !player.alive) { this.set(m, d < 14 && Math.random() < 0.6 ? 'laugh' : 'dive', { last: true }); return; }
    const kind = player.hp < MERCY, q = Math.random();
    if (d < 2.4) this.set(m, q < (m.whacks ? 0.2 : 0.5) && !kind ? 'whack' : 'scurry');
    else if (d < 15) this.set(m, q < 0.42 ? (kind ? 'laugh' : 'throw') : q < 0.68 ? 'sneak' : q < 0.82 ? 'scurry' : q < 0.95 ? 'hide' : 'idle');
    else this.set(m, 'chase');
  }
  // Lähin maahan pudotettu esine, jonka maahinen haluaa (ei juuri siltä itseltään tippunut)
  bait(m, r = 16) {
    let best = null, bd = r;
    for (const x of this.drops.list) { if (x.vel || (x.own ?? 0) > x.t || x.k === 'sieni') continue; const d = Math.hypot(x.pos.x - m.pos.x, x.pos.z - m.pos.z); if (d < bd && this.home(x.pos.x, x.pos.z)) { bd = d; best = x; } }
    return best;
  }

  throwCone(m, player) {
    m.hand.getWorldPosition(_v);
    const c = cone(), t = Math.max(0.35, Math.hypot(player.pos.x - _v.x, player.pos.z - _v.z) / 12), e = 0.35;
    const x = player.pos.x + player.vel.x * t * 0.6 + rnd(-e, e), y = player.pos.y + 1.15 + rnd(-0.2, 0.2), z = player.pos.z + player.vel.z * t * 0.6 + rnd(-e, e);
    c.position.copy(_v); this.scene.add(c);
    this.cones.push({ m: c, by: m, t: 0, vel: new THREE.Vector3((x - _v.x) / t, (y - _v.y) / t + 4.9 * t, (z - _v.z) / t), rest: false });
    this.sfx.swish();
  }

  updateCones(dt, player, game) {
    for (let i = this.cones.length - 1; i >= 0; i--) {
      const c = this.cones[i], p = c.m.position; c.t += dt;
      if (c.rest) { if (c.t > 14) { c.m.scale.multiplyScalar(1 - Math.min(1, dt * 3)); if (c.t > 16) { this.scene.remove(c.m); this.cones.splice(i, 1); } } continue; }
      c.vel.y -= 9.8 * dt; p.addScaledVector(c.vel, dt); c.m.rotation.x += dt * 13; c.m.rotation.z += dt * 6;
      if (game.builds?.inside(p.x, p.y, p.z)) { p.addScaledVector(c.vel, -dt); c.vel.x *= -0.25; c.vel.z *= -0.25; c.hit = true; }   // käpy kimpoaa seinästä
      if (!c.hit && player.alive && Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < 0.42 && p.y > player.pos.y && p.y < player.pos.y + 1.9) {
        c.hit = true;
        if (player.hp > MERCY) player.damage(CONE_DMG, game, p);
        c.vel.multiplyScalar(-0.25); c.vel.y = 1.5; if (c.by) c.by.hits++;
      }
      const g = this.drops.ground(p.x, p.z, p.y) + 0.04;
      if (p.y < g) { p.y = g; if (c.vel.y < -2.2) { c.vel.y *= -0.32; c.vel.x *= 0.45; c.vel.z *= 0.45; } else { c.rest = true; c.t = 0; } }
    }
  }

  update(dt, player, game) {
    if (!model || dt <= 0) return;
    this.calm -= dt; this.builds = game.builds;
    const dark = game.sky.night > 0.5;   // maahiset ovat yön väkeä
    if (!dark) this.dayT -= dt;
    if ((this.spawnT -= dt) <= 0) { this.spawnT = 4; if (dark) this.trySpawn(player, game.camera, MOUNDS); else if (this.dayT <= 0 && this.trySpawn(player, game.camera, 1)) this.dayT = rnd(...DAY_GAP); }
    const awake = this.list.some((m) => m.st !== 'mound');
    for (let i = this.list.length - 1; i >= 0; i--) {
      const m = this.list[i], dx = player.pos.x - m.pos.x, dz = player.pos.z - m.pos.z, d = Math.hypot(dx, dz) || 0.001;
      if (d > 75) { if (m.loot) this.stash.push(...m.loot); this.remove(m); continue; }
      m.t += dt;
      this.think(m, dt, player, d, dx / d, dz / d, game, awake);
      if (m.st === 'gone') { this.remove(m); continue; }
      if (m.flash > 0) { m.flash -= dt; const f = m.flash > 0; for (const t of m.mats) t.color.setRGB(TINT * (f ? 2 : 1), TINT * (f ? 0.8 : 1), TINT * (f ? 0.6 : 1)); }
      else if (m.char > 0) for (const t of m.mats) t.color.setScalar(TINT * charK(m));
      m.group.position.copy(m.pos); const N = horjuAika(m, dt); m.group.rotation.order = 'YXZ'; m.group.rotation.set(N[0], m.facing, N[1]);
      if (d < 45 || m.st !== 'mound') m.mixer.update(dt);
    }
    this.updateCones(dt, player, game);
  }

  think(m, dt, player, d, ux, uz, game, awake) {
    const face = Math.atan2(ux, uz), dur = (n) => m.act[n].getClip().duration;
    let v = 0, mx = 0, mz = 0, look = face, turn = 8;
    const to = (x, z, sp) => { const ex = x - m.pos.x, ez = z - m.pos.z, l = Math.hypot(ex, ez) || 0.001; mx = ex / l; mz = ez / l; v = sp; look = Math.atan2(mx, mz); return l; };
    const away = (sp, side = 0) => { const w = Math.sin(m.t * 3.2) * 0.35 + side; mx = -ux + uz * w; mz = -uz - ux * w; const l = Math.hypot(mx, mz); mx /= l; mz /= l; v = sp; look = Math.atan2(mx, mz); };
    switch (m.st) {
      case 'mound': {
        turn = 0;
        // kurkistaa välillä mättäästä, mutta ei silloin kun pelaaja on lähellä ja katsoo
        const a = m.act['Mätäs'], look1 = d < 10 && this.seen(m, d, game.camera);
        if (look1 && a.time > 1.75 && a.time < 2.05) a.time = 0.2;
        if (awake || !player.alive || player.swimming) break;
        const bait = this.bait(m, 18);
        if (bait && m.t > 1 && d > 2.5) { this.wake(m, false); this.boo(m, false); break; }
        // näkyvissä odottaa, että pelaaja tulee aivan viereen; selän takana ponkaisee aiemmin
        if (this.calm <= 0 && d < (player.sneak ? 2.2 : look1 ? 3.2 : 4.6)) { m.facing = face; this.wake(m); this.boo(m, true); }
        break;
      }
      case 'boo': turn = 12; if (m.t >= dur('Böö') - 0.05) { if (m.loot || this.bait(m)) this.next(m, d, player); else this.set(m, 'laugh'); } break;
      case 'laugh':
        if (m.t > (m.last ? 1.7 : 2.3) || (d < 1.6 && m.t > 0.8)) { if (m.last) this.set(m, 'dive'); else if (d < 1.9 && player.hp >= MERCY && !m.whacks && Math.random() < 0.5) this.set(m, 'whack'); else this.next(m, d, player); }
        break;
      case 'idle': if (m.t > 2.6 || d < 2) this.next(m, d, player); break;
      case 'throw':
        if (m.t > THROW_T - 0.1) turn = 0;
        if (!m.done && m.t >= THROW_T) { m.done = true; m.hits = 0; this.throwCone(m, player); }
        if (m.t >= dur('Käpyheitto') - 0.1) { if (m.hits) this.set(m, 'laugh'); else if (d > 4 && Math.random() < 0.45 && player.hp >= MERCY) this.set(m, 'throw'); else this.next(m, d, player); }
        break;
      case 'chase': if (d < 11 || m.t > 6) { this.next(m, Math.min(d, 14), player); break; } to(player.pos.x, player.pos.z, RUN_V); break;
      case 'sneak': {
        // hiipii selän taakse; katsottaessa jähmettyy viattoman näköiseksi
        const seen = d < 9 && this.seen(m, d, game.camera);
        m.seenT = seen ? m.seenT + dt : Math.max(0, m.seenT - dt * 2);
        if (m.t > 11 || (m.seenT > 1.8 && d < 9)) { m.seenT = 0; this.set(m, m.t > 11 ? 'laugh' : 'scurry'); break; }
        if (d < 1.35) {
          // selän takana: ensin näpäytys kepillä, seuraavilla kerroilla useimmiten vain räkänauru korvan juuressa
          if (player.hp >= MERCY && (!m.whacks || Math.random() < 0.3)) this.set(m, 'whack'); else { this.set(m, 'laugh'); this.scareT = 0.35; this.sfx.paikasta(m.pos).oksa(0.8); }
          break;
        }
        if (!seen) { const b = Math.sin(player.facing), c = Math.cos(player.facing), k = Math.min(1.1, d * 0.3); to(player.pos.x - b * k, player.pos.z - c * k, d > 7 ? RUN_V * 0.8 : SNEAK_V); }
        break;
      }
      case 'whack':
        if (m.t <= dt * 1.5) this.sfx.paikasta(m.pos).uhka('maahinen', 1);
        if (m.t > HIT_T - 0.2) turn = 0;
        if (m.t > 0.38 && m.t < HIT_T && d > 0.9) { mx = Math.sin(m.facing); mz = Math.cos(m.facing); v = 2; }   // loikka iskuun
        if (!m.done && m.t >= HIT_T) {
          m.done = true; m.whacks = (m.whacks || 0) + 1;
          const front = ux * Math.sin(m.facing) + uz * Math.cos(m.facing); let parry = false;
          if (d < 1.55 && front > 0.5 && player.alive && Math.abs(player.pos.y - m.pos.y) < 1.2 && !game.builds?.wallBetween(m.pos, player.pos, 0.7)) { if (player.hp > MERCY) player.damage(STICK_DMG, game, m.pos, () => { parry = true; }, (n, x, z) => this.damage(m, n, x, z, game)); m.hits = 1; }
          this.particles.emit(m.pos.x + Math.sin(m.facing) * 0.7, m.pos.y + 0.1, m.pos.z + Math.cos(m.facing) * 0.7, 6, 0x5a4630, { speed: 1.4, up: 1.2 });
          this.sfx.paikasta(m.pos).tomahdys(Math.max(0.15, 0.7 - d / 30));
          kimpoa(m, player);
          if (parry) { this.set(m, 'hurt'); m.t = -0.8; break; }   // torjuttu: kimpoaa taaksepäin ja huojuu hetken
        }
        if (m.t >= dur('Hyökkäys') + 0.25) this.set(m, 'scurry');   // jää hetkeksi avoimeksi
        break;
      case 'scurry':
        // pinkaisee sivulle tai taakse ja nauraa päälle
        m.goal ||= this.spot(m, player, rnd(6, 10));
        if (to(m.goal.x, m.goal.z, RUN_V) < 0.6 || m.t > 3.5) { if (Math.random() < 0.45 && d > 3) this.set(m, 'laugh'); else this.next(m, d, player); }
        break;
      case 'hide':
        // muuttuu takaisin mättääksi ja odottaa, että pelaaja tulee katsomaan
        turn = 0;
        if (m.t >= dur('Mättääksi') - 0.05 && m.cur !== 'Mätäs') play(m, 'Mätäs', 0.1);
        if (m.t > 1.2 && (d < 2.6 || this.bait(m))) { m.facing = face; this.boo(m, true); } else if (m.t > 14) { if (d > 12) this.set(m, 'dive', { quiet: true }); else { m.facing = face; this.boo(m, true); } }
        break;
      case 'fetch': {
        const b = m.target && this.drops.list.includes(m.target) ? m.target : (m.target = this.bait(m, 22));
        if (!b || m.t > 12) { m.target = null; this.next(m, d, player); break; }
        if (to(b.pos.x, b.pos.z, RUN_V) < 0.62) { v = 0; m.lookAt = look; this.set(m, 'grab'); }
        break;
      }
      case 'grab': {
        look = m.lookAt;
        const b = m.target;
        if (!m.done && m.t >= GRAB_T) {
          m.done = true;
          if (b && this.drops.list.includes(b)) {
            m.loot = [[b.k, b.n, b.f || 0]]; this.drops.remove(b);
            m.held = groundModel(b.k, 1, b.f); m.held.scale.setScalar(0.8 / SCALE); m.held.position.set(0, -0.07, 0.02); m.hand.add(m.held);
            this.sfx.pick(); game.ui.toast('Maahinen varasti tavarasi! Lyö sitä, niin saat ne takaisin.', 'bad');
          }
          m.target = null;
        }
        if (m.t > 1.1) this.unhold(m);                                   // saalis menee selkäreppuun
        if (m.t >= dur('Näpistys') - 0.1) this.next(m, d, player);
        break;
      }
      case 'flee':
        // saalis selässä karkuun; tarpeeksi kaukana vielä naurahdus ja maan alle
        away(RUN_V * 1.05);
        if (d > 17 || m.t > 9) this.set(m, d > 7 ? 'laugh' : 'dive', { last: true });
        break;
      case 'burn':
        // palaa: kiljuen ympäriinsä ja sitten maan alle sammumaan (palo.js)
        away(RUN_V * 1.2, Math.sin(m.t * 5.3) * 1.3);
        if (!m.fire || m.t > 3.6) this.set(m, 'dive');
        break;
      case 'hurt': turn = 4; if (m.t >= dur('Osuma')) { if (m.beaten) this.set(m, 'dive'); else if (this.bait(m) && Math.random() < 0.5) this.set(m, 'fetch'); else this.set(m, 'scurry'); } break;
      case 'dive':
        turn = 0;
        if (!m.done && m.t > 0.72) { m.done = true; this.particles.emit(m.pos.x, m.pos.y + 0.15, m.pos.z, 22, 0x4a3a26, { speed: 2.4, up: 2.8, spread: 0.5 }); this.particles.emit(m.pos.x, m.pos.y + 0.2, m.pos.z, 8, 0x5f7a34, { speed: 1.8, up: 2.2, spread: 0.5 }); this.sfx.paikasta(m.pos).oksa(Math.max(0.1, 0.8 - d / 30)); }
        if (m.t >= dur('Maan alle')) { if (m.loot) this.stash.push(...m.loot); this.calm = rnd(70, 130); m.dead = true; m.st = 'gone'; return; }
        break;
    }
    if (m.dead) return;
    // liike: pehmeä kiihdytys, ei kulje veteen, tuleen eikä ulos metsästä
    m.speed += (v - m.speed) * Math.min(1, dt * (v ? 9 : 14));
    const moving = m.st === 'burn' || m.st === 'scurry' || m.st === 'flee' || m.st === 'fetch' || m.st === 'chase' || m.st === 'sneak';
    if (m.speed > 0.05 || Math.abs(m.kx) + Math.abs(m.kz) > 0.05) {
      let vx = mx * m.speed + m.kx, vz = mz * m.speed + m.kz;
      for (const f of game.campfires?.lit || []) { const fx = m.pos.x - f.x, fz = m.pos.z - f.z, fd = Math.hypot(fx, fz) || 0.01; if (fd < 2.4) { vx += fx / fd * (2.4 - fd) * 4; vz += fz / fd * (2.4 - fd) * 4; } }
      const nx = m.pos.x + vx * dt, nz = m.pos.z + vz * dt, ok = this.T.height(nx, nz) > 0.35 && (this.home(nx, nz) || !this.home(m.pos.x, m.pos.z));
      const px = m.pos.x, pz = m.pos.z;
      if (ok) { m.pos.x = nx; m.pos.z = nz; }
      this.world.resolveCollisions(m.pos, 0.34);
      m.floor = game.builds?.collide(m.pos, m.pos.y, 0.34) ?? -Infinity;
      // jumissa (puu, ranta, metsän reuna): valitaan uusi suunta tai luovutaan
      if (moving && v > 0) { m.stuck = Math.hypot(m.pos.x - px, m.pos.z - pz) < v * dt * 0.25 ? m.stuck + dt : 0; if (m.stuck > 0.5) { m.stuck = 0; if (m.st === 'flee' || m.st === 'burn') this.set(m, 'dive'); else if (m.st === 'scurry') m.goal = this.spot(m, player, rnd(4, 9)); else this.next(m, d, player); } }
      const k = Math.pow(0.01, dt); m.kx *= k; m.kz *= k;
    }
    m.pos.y = Math.max(this.drops.ground(m.pos.x, m.pos.z, m.pos.y), m.floor ?? -Infinity);
    if (turn) m.facing += wrap(look - m.facing) * Math.min(1, dt * turn);
    if (moving) {
      play(m, m.speed > 1.5 ? 'Juoksu' : m.speed > 0.15 ? 'Hiipii' : 'Lepo', 0.14);
      m.act.Juoksu.timeScale = Math.max(0.7, m.speed / (RUN_A * SCALE)); m.act.Hiipii.timeScale = Math.max(0.6, m.speed / (SNEAK_A * SCALE));
    }
  }

  // Mättäästä esiin: multaa ja sammalta lentää
  boo(m, scare) {
    this.set(m, 'boo');
    this.particles.emit(m.pos.x, m.pos.y + 0.25, m.pos.z, 14, 0x5f7a34, { speed: 2.4, up: 3, spread: 0.5 });
    this.particles.emit(m.pos.x, m.pos.y + 0.15, m.pos.z, 10, 0x4a3a26, { speed: 2, up: 2.4, spread: 0.5 });
    this.sfx.paikasta(m.pos).oksa(0.9); if (scare) this.scareT = 0.45;                    // kamera hätkähtää (main.js)
  }

  // Juoksupaikka pelaajan sivulla tai takana
  spot(m, player, r) {
    let last = null;
    for (let k = 0; k < 10; k++) {
      const a = Math.atan2(m.pos.x - player.pos.x, m.pos.z - player.pos.z) + rnd(-1.9, 1.9), x = player.pos.x + Math.sin(a) * r, z = player.pos.z + Math.cos(a) * r;
      last = { x, z };
      if (this.T.height(x, z) > 0.5 && this.home(x, z) && !this.world.nearbyItems(x, z, 0.5).some((i) => i.r > 0.1)) return last;
    }
    return last;
  }
}
