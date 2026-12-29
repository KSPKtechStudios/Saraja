// Sudet (ohje 299): metsien laumaeläin, joka eksyy öisin silloin tällöin niitylle. Malli ja perusliikkeet: assets/models/susi.glb
// (käyttäjän oma, pelissä pakattu susi_peli.glb), lisäliikkeet: susigait.js.
// Päivällä susi on arka: se pysähtyy katsomaan ja väistyy. Yöllä lauma saartaa, murisee varoitukseksi ja hyökkää yksi kerrallaan.
// Tuli pitää sudet loitolla, pako onnistuu väsyttämällä, ja kun susi haavoittuu pahasti tai lauma harvenee, muut pakenevat.
// Aloitusniitty on samanlainen niitty kuin muutkin (ohje 302). Susi ei toistaiseksi pudota mitään: se on yön pelote ja kiusa (ohje 300).
// Laumassa on yleensä 2-4 sutta. Yöllä ne ulvovat silloin tällöin, täysikuun aikaan noin kaksi kertaa useammin (ohje 301).
import * as THREE from 'three';
import { etsiSilmat } from './silmat.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { floatDamage } from './plates.js';
import { kimpoa, avoimuus, horju, nytkayta, horjuAika } from './horjahdus.js';
import { charK } from './palo.js';
import { BIOME } from './terrain.js';
import { pressGrass } from './materials.js';
import { bakeWolf, GALLOP, LOPE } from './susigait.js';
import glb from '../assets/models/susi_peli.glb';

const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const HP = 84, BITE = { from: 0.58, to: 0.72, reach: 1.75, arc: 0.55, dmg: 12 };
// VALMIS = puraisun valmistelun tahti (alle 1: purema tulee myöhemmin ja sen ehtii nähdä), AUKKO = seisahdus puraisun jälkeen, kun se osui tai meni ohi (s)
const VALMIS = 0.68, AUKKO = [0.05, 0.75], RAJA = 80, LOIKKA = 3.5;   // LOIKKA = mistä asti susi lähtee puraisuun (m)
const GAIT = { Walk: 0.68, Trot: 1.5, Lope: LOPE.v, Gallop: GALLOP.v };                      // m/s, kun mallin koko = 1
const LOOP = { Idle: 1, Walk: 1, Trot: 1, Lope: 1, Gallop: 1 };
// Missä sudet elävät: [todennäköisyys päivällä, yöllä, lauman koko enintään]. Niitylle eksytään vain yöllä.
const HOME = { [BIOME.HAVU]: [1, 1, 4], [BIOME.VAARA]: [1, 1, 4], [BIOME.TUNTURI]: [0.5, 0.6, 3], [BIOME.AARNI]: [0.15, 0.3, 3], [BIOME.LEHTO]: [0.25, 0.5, 3], [BIOME.NIITTY]: [0, 0.3, 3] };
const DAY_GAP = [240, 420], NIGHT_GAP = [110, 210];                            // tauko laumojen välissä (s)
const _v = new THREE.Vector3(), _e = new THREE.Euler(), _q = new THREE.Quaternion();

let model = null;
export async function loadWolfModel() {
  const g = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '');
  let map = null;
  g.scene.traverse((o) => { if (o.isMesh) map = o.material.map; });
  map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestMipmapLinearFilter; map.needsUpdate = true;
  // silmien hehku yöllä: tekstuurin keltainen silmäruutu omaksi hehkukartakseen
  const c = document.createElement('canvas'), im = map.image; c.width = im.width; c.height = im.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const D = x.getImageData(0, 0, c.width, c.height), d = D.data;
  for (let i = 0; i < d.length; i += 4) if (!(d[i] > 150 && d[i + 2] < d[i] * 0.35 && d[i + 1] > d[i] * 0.45)) d[i] = d[i + 1] = d[i + 2] = 0;
  x.putImageData(D, 0, 0);
  const glow = new THREE.CanvasTexture(c); glow.flipY = map.flipY; glow.colorSpace = map.colorSpace; glow.magFilter = glow.minFilter = THREE.NearestFilter; glow.generateMipmaps = false;
  const clips = Object.fromEntries(g.animations.map((a) => [a.name, a]));
  Object.assign(clips, bakeWolf(g.scene, clips.Idle));
  model = { scene: g.scene, clips, mat: new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide, emissiveMap: glow, emissive: 0xffd070, emissiveIntensity: 0 }), silmat: etsiSilmat(g.scene, glow) };
}

export function makeWolf() {
  const root = SkeletonUtils.clone(model.scene), skin = model.mat.clone(), group = new THREE.Group();
  root.traverse((o) => { if (o.isMesh) { o.material = skin; o.castShadow = o.receiveShadow = true; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 1.9); } });
  group.add(root); group.rotation.order = 'YXZ';
  const mixer = new THREE.AnimationMixer(root), act = {};
  for (const n in model.clips) { const a = act[n] = mixer.clipAction(model.clips[n]); if (!LOOP[n]) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } }
  act.Idle.play(); act.Idle.time = Math.random() * 3;
  const bone = (n) => { const b = root.getObjectByName(n); return { b, q: b.quaternion.clone(), on: false }; };
  return { group, root, mixer, act, cur: 'Idle', skin, neck: bone('Neck'), head: bone('Head'), jaw: bone('Jaw'), lookYaw: 0, low: 0, silmat: model.silmat };
}

export class WolfManager {
  constructor(scene, world, particles, sfx) {
    Object.assign(this, { scene, world, particles, sfx, T: world.terrain, list: [], pack: null, gap: rnd(60, 140), tryT: 0 });
  }

  alive() { return this.list.filter((w) => !w.dead); }
  // 0..1: kuinka lähellä täysikuuta ollaan
  fullMoon(sky) { return clamp((0.5 - 0.5 * Math.cos(sky.uniforms.mPhase.value * Math.PI * 2) - 0.8) / 0.15, 0, 1); }

  okSpot(x, z) { return !this.builds?.near(x, z, 2).length && this.T.height(x, z) > 0.6 && this.T.normal(x, z).y > 0.8 && !this.world.nearbyItems(x, z, 0.8).some((i) => i.r > 0.1); }

  // Lauma ilmestyy näkymättömiin 45-62 m päähän
  trySpawn(p, cam, night) {
    for (let k = 0; k < 8; k++) {
      const a = Math.random() * Math.PI * 2, d = rnd(45, 62), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
      if (cam) { cam.getWorldDirection(_v); if ((_v.x * (x - p.x) + _v.z * (z - p.z)) / (d * (Math.hypot(_v.x, _v.z) || 1)) > 0.45) continue; }
      if (!this.okSpot(x, z)) continue;
      const b = this.T.biome(x, z), o = HOME[b];
      if (!o) continue;
      if (Math.random() > o[night ? 1 : 0]) { this.gap = 45; return null; }   // tällä kertaa ei tullut: niityllä lauma on harvinaisempi
      const q = Math.random();
      return this.spawnPack(x, z, Math.min(o[2], q < 0.1 ? 1 : q < 0.45 ? 2 : q < 0.78 ? 3 : 4), Math.atan2(p.x - x, p.z - z));
    }
    return null;
  }

  spawnPack(x, z, n, dir = Math.random() * 6.28) {
    if (!model) return null;
    const pack = this.pack = { mood: 'roam', t: 0, nerve: 0, age: 0, dir: dir + rnd(-0.7, 0.7), howlT: rnd(6, 25), turn: null, tired: 0, lost: 0, size: n, warned: false };
    for (let i = 0; i < n; i++) {
      let u = x, w = z;
      for (let k = 0; i && k < 8; k++) { u = x + rnd(-5, 5); w = z + rnd(-5, 5); if (this.okSpot(u, w)) break; }
      const m = makeWolf(), s = i ? rnd(0.84, 0.94) : rnd(0.94, 1.02);
      m.group.scale.setScalar(s); this.scene.add(m.group);
      this.list.push({ ...m, s, pack, lead: i === 0, slot: i, pos: new THREE.Vector3(u, this.T.height(u, w), w), facing: pack.dir, speed: 0, hp: HP * (0.85 + 0.15 * s), maxHp: HP * (0.85 + 0.15 * s), dir: i % 2 ? 1 : -1, side: rnd(-1, 1), pauseT: rnd(4, 10), rest: 0, busy: 0, atk: null, cd: rnd(0.5, 2), back: 0, flash: 0, kx: 0, kz: 0, tilt: 0, roll: 0, dead: false, noticed: false });
    }
    return pack;
  }

  // Pelaaja torjui puraisun oikealla hetkellä: susi kimpoaa ja on hetken sekaisin
  parried(w, player) {
    const P = w.pack, d = Math.hypot(w.pos.x - player.pos.x, w.pos.z - player.pos.z) || 1;
    w.kx = (w.pos.x - player.pos.x) / d * 3; w.kz = (w.pos.z - player.pos.z) / d * 3;
    w.atk = null; w.busy = 1.3; w.cd = 2.2; w.speed = 0; if (P.turn === w) { P.turn = null; P.wait = 1.6; }
    this.sfx.paikasta(w.pos).susivinku(0.5); this.play(w, 'Hit', 0.05); w.act.Hit.timeScale = 0.55;
  }

  damage(w, amount, kx, kz, game) {
    if (w.dead) return;
    w.ulvo?.(); w.ulvo = null; w.mur?.(); w.mur = null; w.murT = 0;
    const P0 = w.pack;
    amount *= avoimuus(w, P0.mood !== 'hunt' || w.run > 0 || w.busy > 0 || !!w.fire || (!!w.atk?.done && !w.atk.osui), kx, kz);
    w.hp -= amount; w.flash = 0.14; const kn = w.atk || w.busy > 0 ? 1.2 : 2.5; w.kx = kx * kn; w.kz = kz * kn;
    nytkayta(w, kx, kz); const kaatui = horju(w, RAJA);
    this.sfx.paikasta(w.pos).hit(); floatDamage('wolf', w, w.pos.x, w.pos.y + 1.15 * w.s, w.pos.z, amount);
    this.particles.emit(w.pos.x, w.pos.y + 0.6, w.pos.z, 9, 0x7a1414, { speed: 2.4, up: 1.6, grav: -9, life: 0.6 });
    const P = w.pack;
    if (w.hp <= 0) {
      w.dead = true; w.deadT = 0; w.speed = 0; w.atk = null; this.unlook(w); this.play(w, 'Death', 0.08); this.sfx.paikasta(w.pos).susivinku(0.9);
      game?.ui.toast('Susi kaatui.', 'good');
      if (P.turn === w) P.turn = null;
      if (this.alive().some((o) => o.pack === P) && Math.random() < 0.4) this.flee(P, 14);     // lauma säikähtää kaatunutta
      return;
    }
    this.sfx.paikasta(w.pos).susivinku(0.6);
    if (w.hp < w.maxHp * 0.4 && !w.bold && !(w.bold = Math.random() < 0.8)) { w.run = 12; w.atk = null; if (P.turn === w) P.turn = null; if (P.size < 2 || Math.random() < 0.4) this.flee(P, 12); return; }   // haavoittunut pakenee
    if (P.mood !== 'hunt' && P.mood !== 'flee') this.hunt(P);                                  // päivälläkin puolustautuu
    if (kaatui) {   // mittari täynnä: hyökkäys katkeaa, susi seisoo hetken sekaisin ja perääntyy sitten
      w.atk = null; w.speed = 0; w.busy = 0.95; w.back = 1.9; w.cd = 1.3; w.act.Hit.timeScale = 0.75; this.play(w, 'Hit', 0.05); if (P.turn === w) { P.turn = null; P.wait = 0.8; }
    } else if (!w.atk && w.busy <= 0 && !(w.back > 0) && (!P.turn || P.turn.dead || !P.turn.atk)) { P.turn = w; P.wait = 0; w.cd = Math.min(w.cd, 0.3); }   // lyöty susi puree takaisin
  }

  hunt(P) { P.mood = 'hunt'; P.t = 0; P.tired = 0; P.lost = 0; P.turn = null; }
  flee(P, t) { P.mood = 'flee'; P.t = t; P.turn = null; }

  play(w, name, fade = 0.22) {
    if (w.cur === name) return;
    const a = w.act[name], b = w.act[w.cur];
    a.reset().play();
    if (GAIT[name] && GAIT[w.cur]) a.time = b.time / b.getClip().duration * a.getClip().duration;
    b.crossFadeTo(a, fade, false); w.cur = name;
  }
  unlook(w) { for (const L of [w.neck, w.head, w.jaw]) if (L.on) { L.b.quaternion.copy(L.q); L.on = false; } }
  // pää kääntyy pelaajaan, ja vaaniessa se laskeutuu
  look(w, yaw, low, dt) {
    w.lookYaw += (clamp(yaw, -1.2, 1.2) - w.lookYaw) * Math.min(1, dt * 6); w.low += (low - w.low) * Math.min(1, dt * 3);
    // haukahdus: pää nytkähtää ylös ja leuka aukeaa
    const u = w.hauP < 0.26 ? (w.hauP += dt) / 0.26 : 1, h = u < 1 ? Math.sin(Math.PI * Math.sqrt(u)) : 0;
    if (w.murT > 0) w.murT -= dt;
    const j = Math.max(h, w.murT > 0 && !w.atk && w.busy <= 0 ? Math.min(1, w.murT * 4, (1.9 - w.murT) * 5) * (0.3 + 0.06 * Math.sin(w.murT * 47)) : 0);   // murina: hampaat näkyvissä
    if (j) { const L = w.jaw; L.q.copy(L.b.quaternion); L.on = true; L.b.quaternion.premultiply(_q.setFromEuler(_e.set(0.42 * j, 0, 0, 'YXZ'))); }
    if (Math.abs(w.lookYaw) < 0.01 && w.low < 0.01 && !h) return;
    for (const [L, k] of [[w.neck, 1], [w.head, -0.75]]) { L.q.copy(L.b.quaternion); L.on = true; L.b.quaternion.premultiply(_q.setFromEuler(_e.set(w.low * 0.5 * k - 0.16 * h, w.lookYaw * 0.5, 0, 'YXZ'))); }
  }

  // Haukkuminen (ohje 435): usein, kun lauma havaitsee pelaajan tai pelkää, muuten harvoin. n = haukahdusten määrä, t = viive (s)
  hauku(P, n, t = 0) {
    const W = this.list.filter((w) => w.pack === P && !w.dead && !w.fire && !w.atk && !(w.hauN > 0) && !(w.murT > 0) && w.cur !== 'Howl'), w = W[(Math.random() * W.length) | 0];
    if (w) { w.hauN = n; w.hauT = t; }
    return w;
  }
  murise(w, v) { w.mur?.(); w.mur = this.sfx.paikasta(w.pos).susimurina(v, w.slot); w.murT = 1.9; w.hauN = 0; }
  // Murina (ohje 436) kuuluu hyökkäävälle laumalle: saartaessa yhä tiheämmin, jahdin alkaessa ja kiertäjiltä jahdin aikana
  murinat(P, dt, d, p) {
    const m = P.mood, uhka = m === 'hunt' || (m === 'stalk' && d < 24), W = this.list.filter((w) => w.pack === P && !w.dead);
    if (!uhka) { for (const w of W) if (w.murT > 0 && m !== 'stalk') { w.mur?.(); w.mur = null; w.murT = 0; } P.murT = Math.min(P.murT ?? 9, rnd(1.5, 4)); P.murE = m; return; }
    if (m === 'hunt' && P.murE !== 'hunt') P.murT = Math.min(P.murT ?? 9, 0.25);
    P.murE = m;
    if ((P.murT = (P.murT ?? rnd(1.5, 4)) - dt) > 0) return;
    P.murT = m === 'hunt' ? rnd(2.6, 5) : rnd(6, 10) - 3.5 * Math.min(1, P.nerve);
    const c = W.filter((w) => !w.atk && !w.fire && !(w.run > 0) && !(w.murT > 0) && !(w.hauN > 0) && w.cur !== 'Hit'), w = c[(Math.random() * c.length) | 0];
    if (w) this.murise(w, clamp(1.1 - Math.hypot(w.pos.x - p.x, w.pos.z - p.z) / 32, 0.15, 1) * (m === 'hunt' ? 1 : 0.8));
  }
  haukut(P, dt, camp, torch) {
    const ed = P.edel, m = P.mood; P.edel = m; P.hauT = (P.hauT ?? rnd(20, 70)) - dt;
    if (ed && ed !== m) {
      const nahty = ed === 'roam' && (m === 'stalk' || m === 'watch' || m === 'hunt'), pelko = m === 'flee';
      if ((nahty && Math.random() < 0.8) || (pelko && Math.random() < 0.85)) {
        this.hauku(P, 2 + ((Math.random() * 3) | 0), rnd(0.15, 0.6)); if (P.size > 1 && Math.random() < 0.55) this.hauku(P, 1 + ((Math.random() * 3) | 0), rnd(0.7, 1.6));   // toinen yhtyy
        P.hauT = rnd(5, 11);
      }
    }
    if (P.hauT > 0) return;
    const arka = m === 'flee' || m === 'watch' || (m === 'stalk' && (camp || torch));   // tuli tai ihminen pelottaa
    P.hauT = arka ? rnd(4, 10) : m === 'hunt' ? rnd(7, 15) : m === 'stalk' ? rnd(14, 30) : rnd(45, 120);
    this.hauku(P, arka ? 2 + ((Math.random() * 3) | 0) : 1 + ((Math.random() * 2) | 0));
  }

  // Lauman mieliala. Palauttaa pelaajaan liittyvät tiedot kaikille jäsenille.
  mood(P, dt, player, game, night, fires) {
    const W = this.list.filter((w) => w.pack === P && !w.dead), p = player.pos;
    P.age += dt; P.t -= dt;
    let d = 1e9; for (const w of W) d = Math.min(d, Math.hypot(w.pos.x - p.x, w.pos.z - p.z));
    const hs = Math.hypot(player.vel.x, player.vel.z), torch = game.torchLit(), camp = fires.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 10);
    const off = !player.alive || !!game.world.caves.inside || this.T.height(p.x, p.z) < -0.7;   // ei tavoitettavissa
    const valo = game.valoNakyy(), sense = Math.max(valo, (night ? 34 : 27) * (player.sneak ? 0.45 : hs > 4.5 ? 1.15 : 1));
    if (P.mood === 'roam') {
      if (!off && d < sense && !(P.t > 0)) { P.mood = night ? 'stalk' : 'watch'; P.t = night ? 0 : rnd(7, 13); P.nerve = 0; }
      if (night && (P.howlT -= dt) <= 0) { P.howlT = rnd(45, 95) * (1 - 0.55 * this.fullMoon(game.sky)); if (d > 16) W.forEach((w, i) => { w.howl = i * rnd(0.5, 1.1) + 0.01; }); }
    } else if (P.mood === 'watch') {                                            // päivällä: katsoo ja väistyy
      if (night) P.mood = 'stalk';
      else if (d < 9 || (d < 15 && hs > 4.5)) this.flee(P, 9);
      else if (P.t <= 0 || off || d > 45) { P.mood = 'roam'; P.t = 25; const l = W[0]; if (l) P.dir = Math.atan2(l.pos.x - p.x, l.pos.z - p.z) + rnd(-0.5, 0.5); }
    } else if (P.mood === 'stalk') {                                            // yöllä: saartaa ja rohkaistuu
      if (off || d > (valo ? 72 : 52) || !night) { P.mood = 'roam'; P.t = 20; }
      else {
        const brave = (W.length > 1 ? 1 : 0.6) * (hs > 4.5 ? 2 : player.sneak ? 0.6 : 1) * (player.hp < player.maxHp * 0.5 ? 1.5 : 1);
        P.nerve = camp ? Math.max(0, P.nerve - dt / 14) : P.nerve + dt / 17 * brave * (torch ? 0.4 : 1);
        if (camp && (P.camp = (P.camp || 0) + dt) > 26) { P.camp = 0; P.mood = 'roam'; P.t = 45; const l = W[0]; if (l) P.dir = Math.atan2(l.pos.x - p.x, l.pos.z - p.z); }
        else if (P.nerve >= 1 && d < 22) this.hunt(P);
      }
    } else if (P.mood === 'hunt') {
      P.tired += dt * (d > 7 ? 1.3 : 0.45); P.lost = d > (valo ? 42 : 27) ? P.lost + dt : 0;
      if (off || P.tired > 24 || P.lost > 2.5) { P.mood = 'roam'; P.t = 40; P.nerve = 0; P.turn = null; const l = W[0]; if (l) P.dir = Math.atan2(l.pos.x - p.x, l.pos.z - p.z); }
      else if (camp) { P.mood = 'stalk'; P.nerve = 0.4; P.turn = null; }
      else if ((P.wait = (P.wait || 0) - dt) <= 0 && (!P.turn || P.turn.dead || P.turn.run > 0)) {
        const c = W.filter((w) => !(w.run > 0) && w.cd <= 0 && w.back <= 0); if (c.length) P.turn = c.sort((a, b) => a.pos.distanceToSquared(p) - b.pos.distanceToSquared(p))[0];
      }
    } else if (P.t <= 0) { P.mood = 'roam'; P.t = 30; }
    this.haukut(P, dt, camp, torch); this.murinat(P, dt, d, p);
    return { d, hs, torch, camp, off, night };
  }

  // Minne susi haluaa: suunta, vauhti ja katse
  think(w, dt, player, I, fires) {
    const P = w.pack, p = player.pos, dx = p.x - w.pos.x, dz = p.z - w.pos.z, d = Math.hypot(dx, dz) || 0.01, to = Math.atan2(dx, dz), o = { a: w.facing, v: 0, look: false, low: 0 };
    if (w.fire) { o.a = to + Math.PI + Math.sin(w.fire.age * 3.1 + w.fire.seed) * 1.1; o.v = 7; w.back = 0; return o; }   // palaa: holtitonta pakoa sinne tänne
    if (w.run > 0 || P.mood === 'flee') {
      w.run = Math.max(0, (w.run || 0) - dt); o.a = to + Math.PI + w.side * 0.4 + Math.sin(P.age * 1.7 + w.slot) * 0.25; o.v = d > 45 ? 3 : 6.6;
      return o;
    }
    if (P.mood === 'watch') { o.look = true; if (d < 17) { o.a = to + Math.PI + w.dir * 0.7; o.v = 1.5; } else o.a = Math.abs(wrap(to - w.facing)) > 0.9 ? to : w.facing; return o; }
    if (P.mood === 'stalk') {
      const R = (I.camp ? 15 : 14 - 6 * Math.min(1, P.nerve)) + w.slot * 1.2 + (I.torch ? 4 : 0), k = clamp((d - R) / 4, -1, 1);
      if (Math.random() < dt * 0.09) w.dir = -w.dir;
      o.a = to + w.dir * (Math.PI / 2) * (1 - Math.max(0, k)) + w.dir * (Math.PI / 2.2) * Math.max(0, -k); o.v = d > R + 9 ? Math.max(3.1, Math.min(6.4, I.hs + 0.8)) : d > R + 3 ? 1.7 : d < R - 3 ? 1.9 : 0.75; o.look = true; o.low = 1;
      return o;
    }
    if (P.mood === 'hunt') {
      o.look = true;
      if (w.back > 0) { w.back -= dt; o.a = to + Math.PI - w.dir * 0.8; o.v = d < 5 ? 3.7 : 1.6; return o; }
      if (P.turn === w) {
        const t = Math.min(0.5, d / 9), ax = dx + player.vel.x * t, az = dz + player.vel.z * t;
        o.a = Math.atan2(ax, az); o.v = d > 9 ? 6.7 - 1.9 * clamp((P.tired - 9) / 10, 0, 1) : d > 3.2 ? 5.2 : d > 1.4 ? 2.6 : 0;
        // varoitusmurina ennen lauman ensimmäistä hyökkäystä
        if (!P.warned && d < 8 && d > 3) { P.warned = true; w.busy = 1.5; this.play(w, 'Snarl', 0.18); this.murise(w, 1); }
        return o;
      }
      const R = 5.2 + w.slot * 0.8, k = clamp((d - R) / 2.5, -1, 1);
      o.a = to + w.dir * (Math.PI / 2) * (1 - k * 0.8); o.v = d > R + 6 ? 6.2 : d > R + 2 ? 3.2 : 1.5; o.low = 0.6;
      return o;
    }
    // vaeltelu: johtaja kulkee ja pysähtelee, muut seuraavat jonossa
    const L = w.lead ? w : this.list.find((q) => q.pack === P && !q.dead && q.lead) || w;
    if (L === w) {
      if (!w.lead && !this.list.some((q) => q.pack === P && q.lead && !q.dead)) w.lead = true;
      if (w.rest > 0) { w.rest -= dt; return o; }
      if ((w.pauseT -= dt) <= 0) { w.pauseT = rnd(9, 20); w.rest = rnd(2.5, 6); P.dir += rnd(-0.9, 0.9); return o; }
      P.dir += (Math.random() - 0.5) * dt * 0.9; o.a = P.dir; o.v = I.night || P.t > 0 ? 1.75 : 0.72;
      return o;
    }
    const bx = L.pos.x - Math.sin(L.facing) * 2.4 * w.slot + Math.cos(L.facing) * w.side * 1.2 - w.pos.x, bz = L.pos.z - Math.cos(L.facing) * 2.4 * w.slot - Math.sin(L.facing) * w.side * 1.2 - w.pos.z, bd = Math.hypot(bx, bz);
    if (bd > (w.speed > 0.2 ? 0.7 : 1.8)) { o.a = Math.atan2(bx, bz); o.v = bd > 9 ? 3.2 : bd > 3 ? 2 : Math.max(0.6, L.speed); }
    return o;
  }

  update(dt, player, game) {
    if (!model) return;
    this.builds = game.builds;
    const p = player.pos, night = game.sky.isNight, fires = game.campfires.lit, T = this.T;
    if (!this.alive().length) {
      if (this.pack) { this.pack = null; this.gap = rnd(...(night ? NIGHT_GAP : DAY_GAP)); }
      this.gap -= dt * (night && this.gap > NIGHT_GAP[1] ? 3 : 1);
      if (this.gap <= 0 && (this.tryT -= dt) <= 0) { this.tryT = 3; if (player.alive) this.trySpawn(p, game.camera, night); }
    }
    const info = new Map();
    for (const w of this.list) if (!w.dead && !info.has(w.pack)) info.set(w.pack, this.mood(w.pack, dt, player, game, night, fires));
    for (let i = this.list.length - 1; i >= 0; i--) {
      const w = this.list[i], dx = p.x - w.pos.x, dz = p.z - w.pos.z, d = Math.hypot(dx, dz) || 0.01;
      if (w.dead) {
        w.deadT += dt; w.mixer.update(dt); w.skin.emissiveIntensity = 0; w.skin.color.setScalar(charK(w));
        if (w.deadT > 20) w.group.position.y = w.pos.y - (w.deadT - 20) * 0.12;   // ruumis vajoaa hiljalleen maahan
        if (w.deadT > 25 || d > 120) this.remove(i);
        continue;
      }
      const I = info.get(w.pack), P = w.pack;
      if (d > 105 || (d > 62 && (P.mood === 'flee' || P.age > 260))) { this.remove(i); continue; }
      if (w.howl > 0 && (w.howl -= dt) <= 0) { w.howl = 0; if (P.mood === 'roam') { w.busy = 4; this.play(w, 'Howl', 0.3); w.ulvo = this.sfx.paikasta(w.pos).ulvonta(clamp(1.1 - d / 95, 0.15, 1), w.slot); } }
      if (w.hauN > 0) {
        if (w.atk || w.reel || w.cur === 'Howl' || w.cur === 'Hit') w.hauN = 0;
        else if ((w.hauT -= dt) <= 0) { w.hauN--; w.hauT = Math.random() < 0.22 ? rnd(0.75, 1.1) : rnd(0.36, 0.55); w.hauP = 0; this.sfx.paikasta(w.pos).haukku(clamp(1.1 - d / 75, 0.12, 1), w.slot); }
      }
      if (P.mood !== 'roam' && w.cur === 'Howl') { w.busy = 0; w.ulvo?.(); w.ulvo = null; }   // ulvonta katkeaa, kun susi huomaa jotain
      w.busy -= dt; w.cd -= dt;
      const o = this.think(w, dt, player, I, fires);
      // tuli karkottaa
      for (const f of fires) { const fx = w.pos.x - f.x, fz = w.pos.z - f.z, fd = Math.hypot(fx, fz); if (fd < 9 && !w.atk) { o.a += wrap(Math.atan2(fx, fz) - o.a) * clamp((9 - fd) / 3, 0, 1); o.v = Math.max(o.v, fd < 6 ? 3.2 : 1.5); } }
      // puut ja kivet kierretään, veteen ja jyrkänteille ei mennä
      if (o.v > 0.1 && !w.atk) {
        const ahead = 1.4 + w.speed * 0.45;
        const blocked = (a) => { const x = w.pos.x + Math.sin(a) * ahead, z = w.pos.z + Math.cos(a) * ahead, h = T.height(x, z); return h < 0.25 || Math.abs(h - w.pos.y) > ahead * 1.15 || this.world.nearbyItems(x, z, 0.55).some((q) => q.r > 0.12 && !q.pass); };
        if ((w.avT = (w.avT || 0) - dt) <= 0) { w.avT = 0.12; w.av = 0; if (blocked(o.a)) for (const k of [0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) if (!blocked(o.a + k * (w.dir || 1))) { w.av = k * (w.dir || 1); break; } if (w.av && w.lead && P.mood === 'roam') P.dir += w.av * 0.3; }
        o.a += w.av || 0;
      }
      // valmis susi väistää joskus taaksepäin, kun pelaaja aloittaa iskun, ja loikkaa heti takaisin
      if (w.vaisto > 0) w.vaisto -= dt;
      const uusi = player.swingT >= 0 && player.swingT < 0.7 && !player.irti;
      if (uusi && !w.nahtyIsku) {
        w.nahtyIsku = true;
        if (P.mood === 'hunt' && !w.atk && w.busy <= 0 && !(w.run > 0) && !(w.vaisto > 0) && !w.fire && d < 3.4 && Math.abs(wrap(Math.atan2(dx, dz) - w.facing)) < 1 && Math.random() < 0.6) {
          w.vaisto = 2.4; const a = Math.atan2(-dx, -dz) + w.dir * 0.5; w.kx = Math.sin(a) * 9; w.kz = Math.cos(a) * 9; w.cd = 0.25; w.back = 0; if (!P.turn || P.turn.dead || !P.turn.atk) { P.turn = w; P.wait = 0; }
        }
      } else if (!uusi) w.nahtyIsku = false;
      const still = w.atk || w.busy > 0, turnTo = wrap(o.a - w.facing), rate = w.atk ? (w.atk.t < 0.42 ? 4.5 : 0) : w.busy > 0 ? (w.cur === 'Snarl' ? 2.5 : 0) : w.speed > 4 ? 3.4 : w.speed > 1.2 ? 3.8 : 2.8;
      const aimA = w.atk || w.cur === 'Snarl' ? wrap(Math.atan2(dx, dz) - w.facing) : turnTo, dA = clamp(aimA * Math.min(1, dt * 9), -rate * dt, rate * dt);
      w.facing = wrap(w.facing + dA);
      const go = still ? 0 : o.v * clamp(1.15 - Math.abs(turnTo) * 0.55, 0.12, 1);
      w.speed += (go - w.speed) * Math.min(1, dt * (still ? 10 : go > w.speed ? 3.2 : 5));
      let vx = Math.sin(w.facing) * w.speed, vz = Math.cos(w.facing) * w.speed;
      if (w.atk && w.atk.t > 0.36 && w.atk.t < 0.62 && d > 1.15) { const v = clamp((d - 1.05) / Math.max(0.05, 0.6 - w.atk.t), 3, 9); vx = Math.sin(w.facing) * v; vz = Math.cos(w.facing) * v; }   // syöksy puraisuun
      for (const q of this.list) if (q !== w && !q.dead) { const ox = w.pos.x - q.pos.x, oz = w.pos.z - q.pos.z, od = Math.hypot(ox, oz) || 0.01; if (od < 1.5) { vx += ox / od * (1.5 - od) * 2.5; vz += oz / od * (1.5 - od) * 2.5; } }
      if (d < 0.85) { vx -= dx / d * 2; vz -= dz / d * 2; }
      const kd = Math.pow(0.004, dt); w.kx *= kd; w.kz *= kd;
      const nx = w.pos.x + (vx + w.kx) * dt, nz = w.pos.z + (vz + w.kz) * dt, nh = T.height(nx, nz);
      if (nh > 0.1) { w.pos.x = nx; w.pos.z = nz; } else { w.speed *= 0.5; w.dir = -w.dir; if (w.lead) P.dir += 0.8; }
      this.world.resolveCollisions(w.pos, 0.42);
      const floor = game.builds?.collide(w.pos, w.pos.y, 0.36) ?? -Infinity;
      w.pos.y = Math.max(T.height(w.pos.x, w.pos.z), floor);

      // puraisu: yksi vahinko syöksyä kohti, sivulle ehtii väistää
      if (w.atk) {
        const K = w.atk, tahti = K.t < 0.42 ? VALMIS : 1; K.t += dt * tahti; w.act.Bite.timeScale = tahti;
        if (!K.done && K.t >= BITE.from) {
          const front = (dx * Math.sin(w.facing) + dz * Math.cos(w.facing)) / d;
          if (!K.snap) { K.snap = true; this.sfx.paikasta(w.pos).puraisu(clamp(1.1 - d / 25, 0.2, 1)); }
          if (d < BITE.reach * w.s && front > BITE.arc && Math.abs(p.y - w.pos.y) < 1.3 && player.alive && !game.builds?.wallBetween(w.pos, p, 0.7)) { const hp = player.hp; K.done = true; player.damage(BITE.dmg, game, w.pos, () => this.parried(w, player), (n, x, z) => this.damage(w, n, x, z, game)); kimpoa(w, player, 1.2); K.osui = player.hp < hp && !player.blocking; }
          else if (K.t > BITE.to) K.done = true;
        }
        if (w.atk && K.t >= 1.22) { w.atk = null; w.busy = AUKKO[K.osui ? 0 : 1]; this.play(w, 'Idle', 0.25); w.cd = K.osui ? rnd(0.5, 1) : rnd(1.1, 2); w.back = w.busy + (K.osui ? rnd(0.4, 0.8) : rnd(0.8, 1.5)); w.dir = Math.random() < 0.5 ? 1 : -1; if (P.turn === w) { P.turn = null; P.wait = K.osui ? rnd(0.2, 0.7) : rnd(0.6, 1.5); } }
      } else if (P.mood === 'hunt' && P.turn === w && d < LOIKKA && w.busy <= 0 && w.cd <= 0 && Math.abs(wrap(Math.atan2(dx, dz) - w.facing)) < 0.7 && player.alive && game.state === 'play') {
        w.atk = { t: 0, done: false }; w.mur?.(); w.mur = null; w.murT = 0; this.play(w, 'Bite', 0.1); this.sfx.paikasta(w.pos).uhka('susi', 1);
      }

      // askellaji todellisen vauhdin mukaan: tassut eivät luista
      const s = w.s, v = w.speed;
      if (!w.atk && w.busy <= 0) this.play(w, v > (w.cur === 'Gallop' ? 3.4 : 3.8) ? 'Gallop' : v > (w.cur === 'Lope' ? 1.85 : 2.1) ? 'Lope' : v > (w.cur === 'Trot' ? 0.95 : 1.15) ? 'Trot' : v > 0.12 || Math.abs(dA) > 0.5 * dt ? 'Walk' : 'Idle', w.cur === 'Hit' ? 0.12 : 0.24);
      for (const n in GAIT) w.act[n].timeScale = clamp(Math.max(v, n === 'Walk' ? 0.35 : 0) / (GAIT[n] * s), 0.45, 2.4);
      this.unlook(w); w.mixer.update(dt);
      this.look(w, o.look && !w.atk && w.busy <= 0 && d < 45 ? wrap(Math.atan2(dx, dz) - w.facing) : 0, w.busy > 0 || w.atk ? 0 : o.low, dt);
      // vartalo myötäilee rinnettä ja kallistuu kaarteessa
      const fx = Math.sin(w.facing) * 0.45, fz = Math.cos(w.facing) * 0.45, slope = Math.atan2(T.height(w.pos.x + fx, w.pos.z + fz) - T.height(w.pos.x - fx, w.pos.z - fz), 0.9);
      w.tilt += (clamp(-slope, -0.6, 0.6) - w.tilt) * Math.min(1, dt * 9); w.roll += (clamp(-dA / Math.max(dt, 1e-4) * v * 0.012, -0.16, 0.16) - w.roll) * Math.min(1, dt * 6);
      w.group.position.copy(w.pos); const N = horjuAika(w, dt); w.group.rotation.set(w.tilt + N[0], w.facing, w.roll + N[1]);
      if (d < 45) pressGrass(w.pos.x, w.pos.z, 0.85, dt, Math.sin(w.facing) * Math.min(1, v), Math.cos(w.facing) * Math.min(1, v));
      if (v > 1.4 && (w.scT = (w.scT || 0) - dt) <= 0) { w.scT = 1.2; game.hares.scare(w.pos.x, w.pos.z, 13); game.animals.scare(w.pos.x, w.pos.z, 13); game.wild.scare(w.pos.x, w.pos.z); }   // muut eläimet pelkäävät sutta
      if (w.flash > 0) { w.flash -= dt; w.skin.color.setRGB(2.2, 0.8, 0.7); } else w.skin.color.setScalar(charK(w));
      w.skin.emissiveIntensity = game.sky.night * 3;
    }
  }

  remove(i) { const w = this.list[i]; this.scene.remove(w.group); w.skin.dispose(); w.mixer.stopAllAction(); if (w.pack.turn === w) w.pack.turn = null; this.list.splice(i, 1); }
  clear() { for (let i = this.list.length - 1; i >= 0; i--) this.remove(i); }
}
