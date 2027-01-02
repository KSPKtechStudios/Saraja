// Hiidet: yöllä korvesta nousevat pahat metsänhenget. Aarnimetsässä niitä liikkuu päivälläkin.
// Aarnimetsässä hiisi vaanii ensin (stalk): piileskelee puiden takana, jähmettyy katsottaessa ja hyökkää vasta myöhemmin.
// Jahdissa se vaihtelee taktiikkaa (tactic). Päivänvalossa se alkaa palaa ja säntää paniikissa takaisin aarnimetsän pimeyteen.
// Malli ja animaatiot: assets/models/hiisi_kauhu.glb (käyttäjän oma). Hiisi karjaisee huomatessaan pelaajan, juoksee kohti ja
// lyö kynsillä tai molemmin käsin maahan. Vahinko tulee vasta, kun kynnet osuvat, joten iskun ehtii väistää tai torjua.
import * as THREE from 'three';
import { etsiSilmat } from './silmat.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { floatDamage, osuma } from './plates.js';
import { charK } from './palo.js';
import { BIOME } from './terrain.js';
import { bakeHiisiGaits, turn, GAITS } from './hiisigait.js';
import { kimpoa, avoimuus, horju, nytkayta, horjuAika } from './horjahdus.js';
import hiisiGlb from '../assets/models/hiisi_kauhu.glb';

const wrapAngle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const EYE = 4;                                     // silmien hehku (ylittää bloomin kynnyksen)
const WALK = 0.68;                                 // rauhallinen, raskas kävely m/s: noin 1,2 askelta sekunnissa (pelaaja kävelee 3,2 ja juoksee 6,2)
// Huomaa pelaajan (hiipivän) tältä etäisyydeltä; kadottaa jäljen, kun pelaaja on LOSE m päässä LOSE_T s; vaanija luovuttaa, kun väliä on STALK_LOSE
const NOTICE = 20, NOTICE_SNEAK = 10, LOSE = 23, LOSE_T = 2, STALK_LOSE = 36;
// Pelaajan kantama tuli yöllä: hiisi huomaa sen kaukaa (main.js valoNakyy), jää hetkeksi tuijottamaan ja tulee kohti. Karjaisu ja jahti alkavat VALO_NOTICE m päässä,
// jälki pitää VALO_LOSE m. Vaanija pysyy valopiirin reunalla ja rohkaistuu hitaammin (ohje 631).
const VALO_NOTICE = 27, VALO_LOSE = 38;
// Aarnimetsän yö (ohje 634): hiisiä on enemmän, ne pysyvät kävelevän pelaajan perässä, rohkaistuvat nopeammin ja käyvät päälle pareittain
const AARNI_YO = { enint: 7, nerve: 17, lose: 52, vauhti: 4.6, rynta: 4.5 };
// Raskas liike (ohje 322): rate = iskun nopeus mallin omaan verrattuna, TURN = suurin kääntymisnopeus (rad/s)
const TURN = 2.6, TURN_ATK = 2.4, TURN_PANIC = 4.5;
// hit = osumahetki (s mallin omaa aikaa, mitattu kynsien radasta), reach = ulottuvuus, arc = osumakeilan kosini
const HP = 160;   // kaksi hyvin käytettyä aukkoa (ohje 658), viisi nuijan osumaa avoimeen
// raskas = kuinka paljon enemmän torjuminen vie kestävyyttä; lukko = milloin suunta lukittuu (s ennen osumahetkeä mallin aikaa)
// Loikka (ohje 658): kyyristyy, murahtaa ja loikkaa. Ottaa kiinni suoraan perääntyvän, menee ohi sivulle astuvasta. alku = kyyristymisen nopeus, hyppy = korkeus (m)
const ATTACKS = {
  Attack_Swipe: { hit: 0.58, reach: 2.25, arc: 0.5, dmg: 13, aukko: 0.75, pause: 0.35, rate: 0.8, raskas: 1, lukko: 0.22 },
  Attack_Slam: { hit: 0.86, reach: 2.25, arc: 0.6, dmg: 19, aukko: 1.2, pause: 0.5, rate: 0.82, raskas: 1.8, lukko: 0.22 },
  Loikka: { hit: 0.58, reach: 2.25, arc: 0.86, dmg: 17, aukko: 1.25, pause: 0.5, rate: 0.95, alku: 0.5, raskas: 1.8, lukko: 0.3, hyppy: 0.42 },
};
const LOIKKA = { matka: 3.2, kauas: 4.2, yleensa: 0.34, oppi: 0.38, enint: 0.85, toisto: 0.3 };   // pisin loikka ja lähtöetäisyys (m); todennäköisyys aluksi, lisä jokaisesta taakse astumalla väistetystä iskusta, yläraja ja kerroin heti edellisen loikan perään
const KETJU = 0.45, KETJU_ALKU = 0.25;   // kynsäisyn perään tulee näin usein heti jysäytys; kohta, josta sen liike alkaa (s)
const RAJA = 140, RYNNISTYS = 2.8, SYOKSY = 1.4;   // horjahdusmittari (horjahdus.js); RYNNISTYS = mistä asti hiisi lähtee iskuun (m); SYOKSY = pisin syöksähdys (m), matka lukitaan syöksyn alussa eikä seuraa väistäjää (ohje 460); aukko = kuinka kauan hiisi on avoin osumahetken jälkeen (s)
const DEATH_T = 1.87, SMOKE_T = 0.9;

const _v = new THREE.Vector3(), _qy = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
const trunk = (it) => it.r > 0.12 && !it.pass && !it.s && !it.cyl && !it.log;

let model = null;
export async function loadHiisiModel() {
  const b = hiisiGlb, g = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
  let src = null;
  g.scene.traverse((o) => { if (o.isMesh) src = o.material; });
  for (const t of [src.map, src.emissiveMap]) if (t) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.needsUpdate = true; }
  const clips = Object.fromEntries(g.animations.map((a) => [a.name, a]));
  Object.assign(clips, bakeHiisiGaits(g.scene, clips.Idle));   // omat askellukset mallin kävelyn ja juoksun tilalle
  model = { scene: g.scene, clips, mat: new THREE.MeshLambertMaterial({ map: src.map, emissiveMap: src.emissiveMap, emissive: 0xffc25a, emissiveIntensity: EYE }), silmat: etsiSilmat(g.scene, src.emissiveMap) };
}

export function makeHiisi() {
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
    if (n !== 'Idle' && !GAITS[n]) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.timeScale = ATTACKS[n]?.rate || 1; }
  }
  act.Idle.play(); act.Idle.time = Math.random() * 2;
  const look = ['neck', 'head'].map((n) => root.getObjectByName(n)).filter(Boolean).map((b) => ({ b, q: b.quaternion.clone(), on: false }));
  return { group, root, mixer, act, cur: 'Idle', skin, lookB: look, lookYaw: 0, silmat: model.silmat };
}
// Pää kääntyy pelaajaa kohti, vaikka keho kulkee muualle (yaw = suunta kehon suhteen). Edellisen kuvan kierto puretaan ennen
// animaatiota, koska mikseri ei kirjoita luuta, jonka arvo ei muutu.
function unlook(h) { for (const L of h.lookB) if (L.on) { L.b.quaternion.copy(L.q); L.on = false; } }
function lookAt(h, yaw, dt) {
  h.lookYaw += (Math.max(-1.25, Math.min(1.25, yaw)) - h.lookYaw) * Math.min(1, dt * 5);
  if (Math.abs(h.lookYaw) < 0.02) return;
  h.group.updateMatrixWorld(true); _qy.setFromAxisAngle(_up, h.lookYaw / h.lookB.length);
  for (const L of h.lookB) { L.q.copy(L.b.quaternion); L.on = true; turn(L.b, _qy); }
}
// pehmeä siirtymä animaatiosta toiseen
function play(h, name, fade = 0.2) {
  if (h.cur === name) return;
  const a = h.act[name], b = h.act[h.cur];
  a.reset().play();
  if (GAITS[name] && GAITS[h.cur]) a.time = b.time / b.getClip().duration * a.getClip().duration;   // sama askeleen vaihe jatkuu
  b.crossFadeTo(a, fade, false); h.cur = name;
}

export class HiisiManager {
  constructor(scene, world, particles, sfx) {
    this.scene = scene; this.world = world; this.particles = particles; this.sfx = sfx;
    this.list = [];
    this.spawnT = 4;
    this.dread = 0;   // 0..1: kuinka lähellä vaanija on hyökkäystä (metsä hiljenee ja hämärtyy, main.js)
  }

  // luovuttaneet eivät vie paikkaa uusilta
  alive() { return this.list.filter((h) => !h.dead && !(h.lost > 0)).length; }

  spawn(px, pz, fires, deepOnly = false, cam = null, vel = null) {
    if (!model) return;
    const T = this.world.terrain;
    for (let tries = 0; tries < 12; tries++) {
      const eteen = vel && Math.hypot(vel.x, vel.z) > 1.5 && Math.random() < 0.6, a = eteen ? Math.atan2(vel.z, vel.x) + (Math.random() - 0.5) * 2.6 : Math.random() * Math.PI * 2, d = (this.syva ? 26 : 32) + Math.random() * (this.syva ? 16 : 20);   // kulkijaa vastaan tulee myös edestä sivuilta
      const x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d;
      if (T.height(x, z) < 0.5) continue;
      if (deepOnly && T.biome(x, z) !== BIOME.AARNI) continue;
      if (fires.some((f) => Math.hypot(f.x - x, f.z - z) < 16) || this.builds?.near(x, z, 2).length) continue;   // ei tulen viereen eikä rakennuksiin
      // ei ilmesty avoimesti silmien eteen
      if (cam) { cam.getWorldDirection(_v); if ((_v.x * (x - px) + _v.z * (z - pz)) / (d * (Math.hypot(_v.x, _v.z) || 1)) > 0.5 && tries < 10) continue; }
      const m = makeHiisi();
      const s = 0.76 + Math.random() * 0.16;
      m.group.scale.setScalar(s);
      this.scene.add(m.group);
      this.list.push({
        ...m, s, pos: new THREE.Vector3(x, T.height(x, z), z), hp: HP, maxHp: HP, reel: null, facing: Math.atan2(px - x, pz - z), speed: 0,
        atkCd: 1, atk: null, busy: 0, flash: 0, kx: 0, kz: 0, wanderA: Math.random() * 6.28, dead: false, burn: -Math.random() * 1.5, panic: null, noticed: false, tac: null, tacT: 0, tired: 0, rest: 0, dir: Math.random() < 0.5 ? -1 : 1,
        stalk: T.biome(x, z) === BIOME.AARNI, nerve: 0, look: 0, watchT: 0, lookT: 0, spot: null, spotT: 0, flee: 0, twigT: 2, lostT: 0, lost: 0, near: false, hunt: true,
      });
      return;
    }
  }

  // Horjahdus: hyökkäys katkeaa, ja hiisi on hetken puolustuskyvytön
  stun(h, T) {
    const a = h.act.Hit; h.atk = null; h.ilma = 0; h.busy = T; h.atkCd = Math.max(h.atkCd, T + 0.35); h.reel = { t: 0, T }; h.speed *= 0.3;
    if (h.cur === 'Hit') a.reset().play(); else play(h, 'Hit', 0.08);
    a.timeScale = Math.max(0.5, Math.min(1, a.getClip().duration / T));
  }
  // Aloittaa iskun. alku = kohta, josta liike alkaa (ketjun jälkimmäinen isku)
  isku(h, name, alku = 0) {
    const A = ATTACKS[name], a = h.act[name];
    h.atk = { name, A, t: alku, done: false, jatko: alku > 0, tahti: A.hyppy ? 1 : 0.86 + Math.random() * 0.28 };   // tahti vaihtelee, joten ajoitusta ei voi opetella ulkoa
    h.edel = name; h.arpa = null;
    if (h.cur === name) a.reset().play(); else play(h, name, alku ? 0.16 : 0.12);
    a.time = alku; a.timeScale = A.alku || A.rate * h.atk.tahti; this.sfx.paikasta(h.pos).uhka(name === 'Loikka' ? 'loikka' : 'hiisi', 1);
  }
  // Pelaaja torjui iskun juuri oikealla hetkellä
  parried(h, player) {
    const d = Math.hypot(h.pos.x - player.pos.x, h.pos.z - player.pos.z) || 1;
    h.kx = (h.pos.x - player.pos.x) / d * 1.2; h.kz = (h.pos.z - player.pos.z) / d * 1.2;   // jää lyöntietäisyydelle vastaiskua varten
    this.stun(h, 1.7);
  }

  // Yksi isku ei keskeytä hiiden omaa lyöntiä, täysi horjahdusmittari keskeyttää (ohje 422). Lyöty hiisi lyö takaisin eikä jää kiertelemään.
  damage(h, amount, kx, kz) {
    if (h.dead) return;
    if (h.atk?.done && h.atk.suoja && !(h.busy > 0)) osuma.puoli = true;   // suojaan jäänyt isku: pieni aukko, ei täyttä (ohje 658)
    amount *= avoimuus(h, !h.noticed || h.lost > 0 || h.busy > 0 || !!h.reel || !!h.panic || !!h.fire || (!!h.atk?.done && !h.atk.osui && !h.atk.suoja), kx, kz);
    h.hp -= amount;
    h.lost = 0; h.lostT = 0;
    if (h.stalk) { h.stalk = false; h.noticed = true; }   // paljastui: vaaniminen loppuu
    floatDamage('hiisi', h, h.pos.x, h.pos.y + 2.4 * h.s, h.pos.z, amount);
    h.flash = 0.15;
    const kn = h.atk || h.reel ? 1 : 1.8; h.kx = kx * kn; h.kz = kz * kn;
    nytkayta(h, kx, kz);
    if (horju(h, RAJA) && h.hp > 0 && !h.panic && !h.fire) this.stun(h, 1.25);
    else if (osuma.paino && h.noticed && !(h.lost > 0) && !h.atk) { h.atkCd = Math.min(h.atkCd, 0.2); if (h.tac && h.tac !== 'charge' && Math.random() < 0.7) this.pick(h, 'charge'); }
    this.sfx.paikasta(h.pos).hit();
    this.particles.emit(h.pos.x, h.pos.y + 1.2, h.pos.z, 10, 0x2a3320, { speed: 3, up: 2 });
    if (h.hp > 0 && h.hp < h.maxHp * 0.35 && !h.fled && (h.fled = true) && Math.random() < 0.3) { h.atk = null; this.leave(h); }   // haavoittuneena pakenee kerran
    if (h.hp <= 0) this.kill(h);
  }

  kill(h) {
    if (h.dead) return;
    h.dead = true; h.mur?.(); h.mur = null;
    h.dieT = DEATH_T + SMOKE_T; h.atk = null;
    play(h, 'Death', 0.1);
    this.particles.emit(h.pos.x, h.pos.y + 1, h.pos.z, 12, 0x1a1f16, { speed: 2.5, up: 2, grav: 1, life: 1.2 });
  }

  // Lähin aarnimetsän pimeys (hieman reunan sisäpuolelta)
  shade(p) {
    const T = this.world.terrain;
    for (let R = 3; R < 90; R += 4) for (let k = 0; k < 16; k++) {
      const c = Math.cos(k * Math.PI / 8), n = Math.sin(k * Math.PI / 8);
      if (T.biome(p.x + c * R, p.z + n * R) !== BIOME.AARNI) continue;
      const q = R + 7;
      return T.biome(p.x + c * q, p.z + n * q) === BIOME.AARNI ? { x: p.x + c * q, z: p.z + n * q } : { x: p.x + c * (R + 1), z: p.z + n * (R + 1) };
    }
    return null;
  }

  // Haavoittunut pakenee: aarnimetsässä palaa vaanimaan, muualla juoksee tiehensä ja luovuttaa
  leave(h) {
    h.tac = null; h.tired = 0;
    if (this.world.terrain.biome(h.pos.x, h.pos.z) === BIOME.AARNI) Object.assign(h, { stalk: true, noticed: false, nerve: 0.35, spot: null, flee: 6 });
    else { h.rest = 7; h.hurry = true; }
  }

  // Luovuttaa: lähtee kävelemään poispäin eikä enää hae pelaajaa. Palaa jahtiin vain, jos pelaaja tulee itse aivan lähelle.
  giveUp(h, d, roar) {
    Object.assign(h, { lost: 50 + Math.random() * 20, lostT: 0, stalk: false, noticed: false, tac: null, tired: 0, nerve: 0, spot: null, hunt: false, near: false, calmT: 9 });
    h.wanderA = Math.atan2(h.pos.x - this.px, h.pos.z - this.pz) + (Math.random() - 0.5) * 0.8;
    this.spawnT = Math.max(this.spawnT, this.syva ? 8 : 40);          // uusi ei ilmesty heti tilalle
    if (roar && d < 40) { h.busy = 1.9; h.roarT = 0.65; play(h, 'Roar', 0.25); }   // turhautunut karjaisu
  }

  pick(h, tac) {
    h.tac = tac; h.dare = tac === 'charge' && !h.burned && Math.random() < 0.45;
    h.tacT = { charge: 3 + Math.random() * 2, circle: 1.8 + Math.random() * 2.2, feint: 2.6, flank: 2.5 + Math.random() * 1.5, back: 0.9 + Math.random() * 0.7 }[tac];
    if (Math.random() < 0.4) h.dir = -h.dir;
  }

  // Jahdin taktiikat: charge = suora rynnäkkö, circle = kiertää lähellä, flank = katkaisee pakoreitin sivulta,
  // feint = ryntää lähelle, pysähtyy ja vetäytyy, back = perääntyy kasvot pelaajaan päin.
  tactic(h, dt, player, d, fires) {
    const p = player.pos, dx = (p.x - h.pos.x) / d, dz = (p.z - h.pos.z) / d;
    const safe = fires.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 9);
    // jahti väsyttää ja hidastaa; jälki katoaa, kun pelaaja pääsee tarpeeksi kauas
    h.tired = Math.max(0, h.tired + dt * (d > 14 ? 1.6 : d > 5 ? 1 : -0.5));
    h.lostT = d > (this.valo ? VALO_LOSE : LOSE) ? h.lostT + dt : 0;
    if ((h.lostT > LOSE_T || h.tired > 17) && !h.atk) { this.giveUp(h, d, true); return { x: 0, z: 0, v: 0 }; }
    const pace = 1 - 0.38 * Math.max(0, Math.min(1, (h.tired - 6) / 9));
    // enintään yksi hyökkää kerrallaan (isossa joukossa kaksi), muut kiertävät
    const busy = this.list.filter((o) => o !== h && !o.dead && !o.stalk && (o.atk || o.tac === 'charge')).length;
    const full = busy >= (this.list.length > (this.syva ? 2 : 4) ? 2 : 1);
    if (!h.tac || (h.tacT -= dt) <= 0) {
      const q = Math.random(), run = Math.hypot(player.vel.x, player.vel.z) > 2.5;
      this.pick(h, safe || full ? 'circle' : d > 9 ? (q < 0.45 && run ? 'flank' : q < 0.6 ? 'flank' : 'charge') : q < 0.5 ? 'charge' : q < 0.72 ? 'circle' : q < 0.88 ? 'feint' : 'flank');
    }
    if (h.tac === 'charge' && (safe || (full && d > 4))) this.pick(h, 'circle');
    if (h.tac === 'back') return { x: -dx, z: -dz, v: 0.75, rev: true };
    if (h.tac === 'circle') {
      const R = safe ? 12 : 5.5, k = Math.max(-1, Math.min(1, (d - R) / 2.5));
      const x = dx * k + dz * h.dir * (1.1 - Math.abs(k) * 0.6), z = dz * k - dx * h.dir * (1.1 - Math.abs(k) * 0.6), l = Math.hypot(x, z) || 1;
      return { x: x / l, z: z / l, v: (d > R + 5 ? 3.1 : 1.6) * pace, mix: 0.92 };
    }
    if (h.tac === 'flank') {
      // tähtää pelaajan kulkusuunnan eteen ja sivulle
      const vx = player.vel.x, vz = player.vel.z, t = Math.min(2, d / 5), gx = p.x + vx * t + dz * h.dir * Math.min(6, d * 0.45), gz = p.z + vz * t - dx * h.dir * Math.min(6, d * 0.45);
      const x = gx - h.pos.x, z = gz - h.pos.z, l = Math.hypot(x, z) || 1;
      if (l < 2 || d < 3.5) this.pick(h, full ? 'circle' : 'charge');
      return { x: x / l, z: z / l, v: (this.syva ? AARNI_YO.rynta : 3.8) * pace, mix: 1 };
    }
    if (h.tac === 'feint') {
      if (h.tacT > 1.5 && d > 3.4) return { x: dx, z: dz, v: 3.5 * pace };
      if (h.tacT > 1.5) h.tacT = 1.5;
      if (h.tacT > 1.1) return { x: 0, z: 0, v: 0 };
      return { x: -dx, z: -dz, v: 0.9, rev: true };
    }
    return { x: dx, z: dz, v: (this.syva ? AARNI_YO.rynta : 3.7) * pace };
  }

  // Vaaniminen. nerve 0..1 = rohkeus: kasvaa ajan myötä, nopeammin kun pelaaja juoksee tai on haavoittunut ja hitaammin kun hän
  // hiipii tai on tulen äärellä. Rohkeuden kasvaessa hiisi piileskelee yhä lähempänä. Katsottaessa se jähmettyy tuijottamaan ja
  // vetäytyy hetken päästä puiden taakse. Palauttaa liikesuunnan ja vauhdin.
  stalk(h, dt, player, d, fires, game, isNight, inWoods) {
    const p = player.pos, stop = { x: 0, z: 0, v: 0 };
    // pelaaja pääsi pois vaanijan luota: ei seuraa perässä
    if (d < 30) h.near = true;
    h.lostT = h.near && d > Math.max(this.syva ? AARNI_YO.lose : STALK_LOSE, this.valo) ? h.lostT + dt : 0;
    if (h.lostT > 3) { this.giveUp(h, d, false); return stop; }
    const safe = fires.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 12);
    if ((h.lookT -= dt) <= 0) { h.lookT = 0.2; h.look = this.seen(h, d, game.camera) ? 1 : 0; }
    const hs = Math.hypot(player.vel.x, player.vel.z);
    if (inWoods && d < 45 && !safe && player.alive) {
      h.nerve += dt / (this.syva ? AARNI_YO.nerve : isNight ? 35 : 55) * (hs > 4.5 ? 1.8 : player.sneak ? 0.5 : 1) * (player.hp < player.maxHp * 0.5 ? 1.5 : 1) * (h.look ? 0.4 : 1) * (this.valo ? 0.6 : 1);
    } else h.nerve = Math.max(0, h.nerve - dt / 30);
    // hyökkäys: rohkeus täynnä ja selkä käännettynä, tai pelaaja tulee liian lähelle
    if (player.alive && !safe && ((h.nerve >= 1 && (!h.look || h.nerve > 1.25) && d < 24) || (d < 6.5 && h.flee <= 0))) {
      h.stalk = false; h.noticed = false;
      if (this.syva) for (const o of this.list) if (o !== h && !o.dead && o.stalk && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < 26) o.nerve += 0.35;   // muutkin rohkaistuvat
      return stop;
    }
    // rasahdus tai hengitys, kun hiisi liikkuu näkymättömissä
    if ((h.twigT -= dt) <= 0) {
      h.twigT = 4 + Math.random() * 7;
      if (d < 30 && !h.look) { const v = Math.max(0.15, 1 - d / 34); if (h.speed > 0.4) this.sfx.paikasta(h.pos)[Math.random() < 0.6 ? 'rasahdus' : 'kahina'](v); else if (d < 17) { if (Math.random() < 0.4) h.mur = this.sfx.paikasta(h.pos).hiisimurina(v * 0.45, h.s); else this.sfx.paikasta(h.pos).breath(v); } }
    }
    if (h.look && h.flee <= 0) {
      if ((h.watchT += dt) < 2.2 + h.s * 1.2) return stop;     // tuijottaa takaisin
      h.flee = 3.5; h.watchT = 0; h.spot = null; h.nerve = Math.min(0.95, h.nerve + 0.08);
    } else if (!h.look) h.watchT = Math.max(0, h.watchT - dt);
    h.flee -= dt;
    const ring = (safe ? 24 : 27 - (this.valo ? 13 : 16) * Math.min(1, h.nerve)) + (h.flee > 0 ? 9 : 0);
    if (!h.spot || (h.spotT -= dt) <= 0) {   // kulkevaa pelaajaa ennakoidaan: piilo etsitään sieltä, missä hän on parin sekunnin päästä
      const kulkee = this.syva && hs > 1.5, e = kulkee ? 2.5 : 0; h.spot = this.hide(h, { x: p.x + player.vel.x * e, z: p.z + player.vel.z * e }, ring); h.spotT = kulkee ? 1.5 + Math.random() : h.flee > 0 ? 3.5 : 5 + Math.random() * 5;
    }
    const sx = h.spot.x - h.pos.x, sz = h.spot.z - h.pos.z, sd = Math.hypot(sx, sz);
    if (sd < 0.5) return stop;
    let x = sx / sd, z = sz / sd;
    // kiertää pelaajan, ei kulje tämän läpi
    if (d < ring * 0.75) { x += (h.pos.x - p.x) / d * 0.9; z += (h.pos.z - p.z) / d * 0.9; }
    const l = Math.hypot(x, z) || 1, k = Math.min(1, sd / 1.2);
    return { x: x / l * k, z: z / l * k, v: h.flee > 0 ? 1.9 : !h.near && d > ring + 8 ? (this.syva && !h.look ? AARNI_YO.vauhti : this.valo > d ? 2.2 : 1) : this.syva && !h.look && d > ring + 4 ? AARNI_YO.vauhti : WALK };
  }

  // Näkeekö pelaaja hiiden: keskellä kuvaa eikä puunrunko ole välissä
  seen(h, d, cam) {
    if (!cam || d > 42) return false;
    cam.getWorldDirection(_v);
    const x = h.pos.x - cam.position.x, y = h.pos.y + 1.5 * h.s - cam.position.y, z = h.pos.z - cam.position.z, l = Math.hypot(x, y, z) || 1;
    if ((x * _v.x + y * _v.y + z * _v.z) / l < 0.88) return false;
    const L2 = x * x + z * z || 1;
    for (const it of this.world.nearbyItems(h.pos.x, h.pos.z, 8)) {
      if (!trunk(it)) continue;
      const ix = it.x - cam.position.x, iz = it.z - cam.position.z, u = (ix * x + iz * z) / L2;
      if (u > 0.05 && u < 0.99 && Math.hypot(ix - x * u, iz - z * u) < it.r * 0.8) return false;
    }
    return true;
  }

  // Piilopaikka: puun takana pelaajasta katsoen, hieman sivussa niin että hiisi kurkistaa rungon takaa
  hide(h, p, ring) {
    const T = this.world.terrain, a0 = Math.atan2(h.pos.x - p.x, h.pos.z - p.z);
    let best = null, bs = 1e9;
    for (let n = 0; n < 12 && !(n > 4 && best); n++) {   // ellei läheltä löydy, etsitään sivummalta ja lähempää
      const a = a0 + (Math.random() - 0.5) * (1.5 + n * 0.4), R = ring * (1 - n * 0.035), x = p.x + Math.sin(a) * R, z = p.z + Math.cos(a) * R;
      if (T.height(x, z) < 0.3 || T.biome(x, z) !== BIOME.AARNI) continue;
      if (!best) best = { x, z };
      for (const it of this.world.nearbyItems(x, z, 7)) {
        if (!trunk(it) || it.r < 0.22) continue;
        const dx = it.x - p.x, dz = it.z - p.z, d = Math.hypot(dx, dz) || 1, s = Math.abs(d - ring) - it.r * 4 + Math.random() * 3;
        if (s >= bs) continue;
        const side = (Math.random() < 0.5 ? -1 : 1) * (it.r * 0.6 + 0.15), b = it.r + 0.6, q = { x: it.x + dx / d * b + dz / d * side, z: it.z + dz / d * b - dx / d * side };
        if (T.biome(q.x, q.z) === BIOME.AARNI) { bs = s; best = q; }
      }
    }
    return best || { x: h.pos.x, z: h.pos.z };
  }

  clearAll() {
    for (const h of this.list) this.kill(h);
  }

  update(dt, player, isNight, fires, game) {
    this.builds = game.builds; this.valo = game.valoNakyy();
    this.px = player.pos.x; this.pz = player.pos.z;
    const T = this.world.terrain;
    // Aarnimetsän hämärässä hiidet liikkuvat myös päivällä (harvemmin)
    const deepWoods = !isNight && game.biome === BIOME.AARNI, syva = this.syva = isNight && game.biome === BIOME.AARNI;
    if (isNight || deepWoods) {
      this.spawnT -= dt * (deepWoods ? 0.5 : 1);
      const max = deepWoods ? 2 : Math.min(3 + game.sky.day, syva ? AARNI_YO.enint : 8);
      if (this.spawnT <= 0) {
        this.spawnT = (syva ? 3 : 6) + Math.random() * (syva ? 4 : 6);
        if (this.alive() < max && this.list.length < 10) this.spawn(player.pos.x, player.pos.z, fires, deepWoods, game.camera, player.vel);
      }
    } else {
      this.spawnT = 3;
    }

    let dread = 0;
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
      // päivänvalo polttaa: ensin käryää, sitten paniikki; varjossa palo sammuu
      const sun = !isNight && T.biome(h.pos.x, h.pos.z) !== BIOME.AARNI;
      if (sun) {
        h.burn += dt;
        if (Math.random() < 0.8) this.particles.emit(h.pos.x + (Math.random() - 0.5) * 0.6, h.pos.y + 0.6 + Math.random() * 1.4, h.pos.z + (Math.random() - 0.5) * 0.6, 1, Math.random() < 0.45 ? 0x2a2622 : 0xff8a3a, { speed: 0.6, up: 2, grav: -0.2, life: 0.8 });
        if (h.burn > 0.5) {
          if (!h.panic) {
            h.panic = this.shade(h.pos) || { x: h.pos.x + (h.pos.x - player.pos.x), z: h.pos.z + (h.pos.z - player.pos.z), none: true };
            h.atk = null; h.stalk = false; h.busy = 0.35; h.zig = Math.random() * 6; h.act.Hit.timeScale = 1; play(h, 'Hit', 0.08);
            this.sfx.paikasta(h.pos).shriek(Math.max(0.2, 1 - Math.hypot(player.pos.x - h.pos.x, player.pos.z - h.pos.z) / 50));
          }
          h.hp -= dt * 12;
          if (h.hp <= 0) { this.kill(h); continue; }
        }
      } else h.burn = h.burn > 0 ? Math.max(0, h.burn - dt * 0.6) : h.burn;
      const dx = player.pos.x - h.pos.x, dz = player.pos.z - h.pos.z;
      const d = Math.hypot(dx, dz) || 0.001;
      if (d > 110 || (h.lost > 0 && d > 65)) { this.scene.remove(h.group); h.skin.dispose(); this.list.splice(i, 1); continue; }

      let mx = 0, mz = 0, top = WALK;
      const inWoods = game.biome === BIOME.AARNI;
      if (h.stalk && !inWoods && isNight && d < 14) h.stalk = false;   // yöllä seuraa metsän ulkopuolellekin
      let rev = false, mixFace = 0, free = false;   // free = saa liikkua aivan pelaajan vieressäkin
      if (h.fire && !h.panic) {
        // soihdusta syttynyt: pakenee huitoen poispäin pelaajasta (palo.js)
        const w = Math.sin((h.zig += dt * 6)) * 0.9; h.rest = 0;
        mx = -dx / d - dz / d * w; mz = -dz / d + dx / d * w; top = 4.6; free = true;
      } else if (h.panic) {
        // paniikki: täyttä vauhtia lähimpään pimeyteen, mutkitellen
        const ex = h.panic.x - h.pos.x, ez = h.panic.z - h.pos.z, ed = Math.hypot(ex, ez) || 1, w = Math.sin((h.zig += dt * 7)) * 0.45;
        mx = ex / ed + ez / ed * w; mz = ez / ed - ex / ed * w; top = 4.6; free = true;
        if (ed < 1.5 && !h.panic.none) {
          // pimeässä taas: rauhoittuu, pysyy kaukana eikä enää uskaltaudu valoon
          h.panic = null; h.burned = true; Object.assign(h, { stalk: true, noticed: false, nerve: 0, spot: null, flee: 4, tac: null });
        }
      } else if (h.stalk) {
        const o = this.stalk(h, dt, player, d, fires, game, isNight, inWoods);
        mx = o.x; mz = o.z; top = o.v; dread = Math.max(dread, h.nerve * Math.min(1, Math.max(0, (40 - d) / 15)));
      } else if (h.rest > 0) {
        // haavoittunut juoksee poispäin ja luovuttaa sitten
        h.rest -= dt; mx = -dx / d; mz = -dz / d; top = 3.4; free = true;
        if (h.rest <= 0) { h.hurry = false; this.giveUp(h, d, false); }
      } else if (h.lost > 0 && !(player.alive && d < ((h.calmT -= dt) > 0 ? 2.6 : this.valo ? 16 : player.sneak ? 5 : 9))) {
        // luovuttanut: kävelee rauhassa poispäin
        h.lost -= dt; h.wanderA += (Math.random() - 0.5) * dt * 1.2;
        mx = Math.sin(h.wanderA); mz = Math.cos(h.wanderA);
        if (h.lost <= 0 && T.biome(h.pos.x, h.pos.z) === BIOME.AARNI) h.stalk = true;
      } else if (player.alive && (h.noticed || d < (this.valo ? VALO_NOTICE : player.sneak ? NOTICE_SNEAK : NOTICE))) {
        h.lost = 0;
        if (!h.noticed) {
          // huomaa: pysähtyy ja karjaisee ennen hyökkäystä (aivan vieressä ei jää karjumaan)
          h.noticed = true; h.tired = 0; h.lostT = 0; h.tac = null;
          if (d < 35 && d > 5 && h.busy <= 0) { h.busy = 2.3; h.roarT = 0.65; play(h, 'Roar', 0.25); }
        }
        const o = this.tactic(h, dt, player, d, fires);
        mx = o.x; mz = o.z; top = o.v; rev = !!o.rev; mixFace = o.mix || 0; free = rev;
      } else {
        h.wanderA += (Math.random() - 0.5) * dt * 2;
        mx = Math.sin(h.wanderA); mz = Math.cos(h.wanderA); h.noticed = false;
        if (h.hunt && player.alive) { mx = mx * 0.7 + dx / d; mz = mz * 0.7 + dz / d; top = d > 26 ? 2.6 : 1.4; }   // uusi hiisi hakeutuu pelaajaa kohti
        if (player.alive && d < this.valo) {   // näkee tulen: pysähtyy, kääntyy katsomaan ja lähtee sitten sitä kohti
          h.valoT = (h.valoT || 0) + dt; mx = dx / d; mz = dz / d; top = h.valoT < 1.8 ? 0.05 : 2.4;
        } else h.valoT = 0;
      }
      if (!h.panic) for (const f of fires) {
        const fdx = h.pos.x - f.x, fdz = h.pos.z - f.z, fd = Math.hypot(fdx, fdz) || 0.01;
        if (fd < 9) { const w = (9 - fd) / 9 * 2.5; mx += fdx / fd * w; mz += fdz / fd * w; }
      }
      let ml = Math.hypot(mx, mz);
      if (ml > 1) { mx /= ml; mz /= ml; ml = 1; }
      const via = h.noticed && !h.panic && !h.fire && !h.atk && d < 14 ? game.builds?.doorway(h.pos, player.pos) : null;
      if (via) {   // avoin ovi: siitä sisään
        mx = via.x - h.pos.x; mz = via.z - h.pos.z; ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml; ml = 1; h.wallT = 0;
        top = via.near ? 1.2 : 1.8; h.kx += (via.sx * 3 - h.kx) * Math.min(1, dt * 8); h.kz += (via.sz * 3 - h.kz) * Math.min(1, dt * 8);
      } else if (h.wallT > 0) {   // seinä edessä: kierretään taloa ja etsitään aukko
        h.wallT -= dt;
        const x = mx, c = 0.2, s = 0.98 * h.wallS; mx = x * c + mz * s; mz = mz * c - x * s;
      }
      h.busy -= dt; h.atkCd -= dt;
      // rauhallinen hiisi murisee itsekseen; murina katkeaa, kun se huomaa pelaajan
      const rauha = !h.stalk && !h.panic && !h.fire && !h.atk && h.busy <= 0 && (!h.noticed || h.lost > 0);
      if (rauha && d < 26 && (h.murT = (h.murT ?? 1 + Math.random() * 6) - dt) <= 0) { h.murT = 7 + Math.random() * 10; h.mur = this.sfx.paikasta(h.pos).hiisimurina(Math.max(0.12, 1 - d / 28), h.s); }
      if (h.mur && (h.noticed && !(h.lost > 0) || h.panic || h.fire)) { h.mur(); h.mur = null; }
      if (h.roarT > 0 && (h.roarT -= dt) <= 0) this.sfx.paikasta(h.pos).roar(Math.max(0.25, 1 - d / 45));
      const still = h.atk || h.busy > 0 || (d < 1.5 && !free && !via);
      h.speed += ((still ? 0 : ml * top) - h.speed) * Math.min(1, dt * (still ? 5 : 2.2));   // iso ruho lähtee ja pysähtyy hitaasti
      if (ml > 0.01) {   // kulkusuunta kaartuu: täydestä vauhdista ei käännytä paikallaan
        const a = Math.atan2(mx, mz), m = dt * (h.panic || h.fire ? TURN_PANIC : TURN) * (h.speed > 0.5 ? 1.3 : 20);
        h.mvA = h.mvA == null ? a : h.mvA + Math.max(-m, Math.min(m, wrapAngle(a - h.mvA)));
      }
      const dirX = Math.sin(h.mvA || 0), dirZ = Math.cos(h.mvA || 0);
      let vx = dirX * h.speed, vz = dirZ * h.speed;
      h.ilma = 0;
      if (h.atk) {   // syöksähdys iskuun; loikka ennakoi, kuinka kauas suoraan perääntyvä ehtii
        const K = h.atk, u = K.A.hit - K.t;
        if (u > 0 && u < 0.3) {
          const T0 = 0.3 / (K.A.rate * K.tahti), pois = Math.max(0, (player.vel.x * dx + player.vel.z * dz) / d);
          K.syoksy ??= K.A.hyppy ? Math.max(0, Math.min(LOIKKA.matka, d + pois * T0 - 1.55)) : Math.max(0, Math.min(SYOKSY, d - 1.6));
          const v = d > (K.A.hyppy ? 1.45 : 1.4) ? K.syoksy / T0 : 0; vx = Math.sin(h.facing) * v; vz = Math.cos(h.facing) * v;
          if (K.A.hyppy) h.ilma = Math.sin(Math.PI * (1 - u / 0.3)) * K.A.hyppy * Math.min(1, K.syoksy / 1.5);
        }
      }
      for (const o of this.list) {   // hiidet eivät kulje toistensa sisällä
        if (o === h || o.dead) continue;
        const ox = h.pos.x - o.pos.x, oz = h.pos.z - o.pos.z, od = Math.hypot(ox, oz) || 0.01;
        if (od < 1.5) { vx += ox / od * (1.5 - od) * 3; vz += oz / od * (1.5 - od) * 3; }
      }
      const nx = h.pos.x + (vx + h.kx) * dt, nz = h.pos.z + (vz + h.kz) * dt;
      // päivällä hiisi välttää aurinkoa: vain rohkea hyökkäys (h.dare) vie metsän reunan yli
      const lit = !isNight && !sun && T.biome(nx, nz) !== BIOME.AARNI;
      const shade = !lit || (h.dare && !h.stalk && h.tac === 'charge');
      if (!shade) { h.speed = 0; h.wanderA += dt * 3; }
      const ox0 = h.pos.x, oz0 = h.pos.z;
      if (shade && T.height(nx, nz) > -0.6) { h.pos.x = nx; h.pos.z = nz; }
      this.world.resolveCollisions(h.pos, 0.45);
      const bx = h.pos.x, bz = h.pos.z, floor = game.builds?.collide(h.pos, h.pos.y, 0.36) ?? -Infinity;
      if (h.pos.x !== bx || h.pos.z !== bz) {
        h.pushT = Math.hypot(h.pos.x - ox0, h.pos.z - oz0) < h.speed * dt * 0.4 && h.speed > 0.3 ? (h.pushT || 0) + dt : 0;
        if (h.pushT > 0.5) { h.pushT = 0; h.wallS = h.wallT > 0 ? -h.wallS : h.wallS || (Math.random() < 0.5 ? 1 : -1); h.wallT = 2 + Math.random() * 2; }
      }
      if (!isNight && !sun && (h.stalk || !h.dare) && T.biome(h.pos.x, h.pos.z) !== BIOME.AARNI) { h.pos.x = ox0; h.pos.z = oz0; h.spot = null; }   // puu ei työnnä varjosta ulos
      const kd = Math.pow(0.01, dt);
      h.kx *= kd; h.kz *= kd;
      h.pos.y = Math.max(T.height(h.pos.x, h.pos.z), floor);
      const move = Math.atan2(mx, mz), face = Math.atan2(dx, dz);
      let target = h.speed > 0.4 && ml > 0.05 && !h.noticed ? move : h.panic || h.fire || h.rest > 0 ? move : h.noticed || (h.stalk && d < 45) ? face : h.facing;
      if (mixFace && h.speed > 0.4) target = face + wrapAngle(move - face) * mixFace;
      // iskun alussa kääntyy vielä perässä, juuri ennen osumaa suunta lukittuu: sivulle ehtii väistää
      const turn = h.atk ? (h.atk.t < h.atk.A.hit - h.atk.A.lukko ? 4 : 0) : h.panic || h.fire ? 7 : 4, tm = dt * (h.atk ? TURN_ATK : h.panic || h.fire ? TURN_PANIC : TURN);
      h.facing += Math.max(-tm, Math.min(tm, wrapAngle(target - h.facing) * Math.min(1, dt * turn)));

      if (h.atk) {
        const K = h.atk, nop = K.A.alku && K.t < K.A.hit - 0.3 ? K.A.alku : K.A.rate * K.tahti; K.t += dt * nop; h.act[K.name].timeScale = nop;
        if (!K.done && K.t >= K.A.hit) {
          K.done = true;
          const front = (dx * Math.sin(h.facing) + dz * Math.cos(h.facing)) / d;
          if (d < K.A.reach * h.s && front > K.A.arc && Math.abs(player.pos.y - h.pos.y) < 2 && player.alive && !game.builds?.wallBetween(h.pos, player.pos)) { const hp = player.hp; player.damage(K.A.dmg, game, h.pos, () => this.parried(h, player), (n, x, z) => this.damage(h, n, x, z), K.A.raskas); K.suoja = h.atk === K && player.torjuttu > 0; kimpoa(h, player, 0.9); K.osui = player.hp < hp && !K.suoja; }
          // taakse astumalla väistetty isku opettaa loikkaamaan perään; loikka kuluttaa oppia, ja ohi mennyt loikka nollaa sen
          if (K.A.hyppy) h.oppi = K.osui || K.suoja ? Math.max(0, (h.oppi || 0) - 1.5) : 0; else if (!K.osui && !K.suoja && h.atk === K && front > 0.5 && d > K.A.reach) h.oppi = (h.oppi || 0) + 1;
          if (K.name !== 'Attack_Swipe') {
            this.sfx.paikasta(h.pos).slam(Math.max(0.2, 1 - d / 30) * (K.A.hyppy ? 0.6 : 1));
            this.particles.emit(h.pos.x + Math.sin(h.facing) * 1.1, h.pos.y + 0.15, h.pos.z + Math.cos(h.facing) * 1.1, 16, 0x4a3a26, { speed: 2.6, up: 1.8 });
          }
        }
        if (h.atk && K.t >= h.act[K.name].getClip().duration - 0.12 && K.name === 'Attack_Swipe' && d < 3.4 && player.alive && !h.fire && Math.random() < KETJU) this.isku(h, 'Attack_Slam', KETJU_ALKU);
        else if (h.atk && K.t >= h.act[K.name].getClip().duration - 0.12) {
          const ei = K.osui || K.suoja;   // osuma ja suojaan jäänyt isku eivät jätä aukkoa: ohi mennyt ja ajoissa torjuttu jättävät
          h.busy = Math.max(0, (ei ? 0.3 : K.A.aukko) - (K.t - K.A.hit) / K.A.rate); h.atkCd = h.busy + (ei ? 0.15 : K.A.pause); h.atk = null; if (h.busy > 0) play(h, 'Idle', 0.3);
          const q = Math.random();   // iskun jälkeen: perääntyy, kiertää tai jatkaa heti päälle
          this.pick(h, ei && q < 0.75 ? 'charge' : q < 0.45 ? 'back' : q < 0.7 ? 'circle' : 'charge');
        }
      } else if (d < LOIKKA.kauas * h.s && h.atkCd <= 0 && h.busy <= 0 && !h.stalk && !h.panic && !h.fire && !(h.rest > 0) && h.tac !== 'back' && player.alive && game.state === 'play') {
        // loikka arvotaan kerran lähestymistä kohti
        const l = (h.arpa ??= Math.random()) < Math.min(LOIKKA.enint, LOIKKA.yleensa + LOIKKA.oppi * (h.oppi || 0)) * (h.edel === 'Loikka' ? LOIKKA.toisto : 1);
        const edessa = (dx * Math.sin(h.facing) + dz * Math.cos(h.facing)) / d > 0.9;
        if (d < RYNNISTYS * h.s) this.isku(h, l && edessa ? 'Loikka' : Math.random() < 0.3 ? 'Attack_Slam' : 'Attack_Swipe'); else if (l && edessa && h.tac === 'charge') this.isku(h, 'Loikka');
      } else if (d > 5) h.arpa = null;

      // liike: askelten tahti seuraa todellista vauhtia, joten jalat eivät luista
      if (!h.atk && h.busy <= 0) play(h, h.speed > (h.cur === 'Run' ? 2.3 : 2.6) ? 'Run' : h.speed > (h.cur === 'Walk' ? 1.3 : 1.1) ? 'Prowl' : h.speed > 0.12 ? 'Walk' : 'Idle', 0.3);
      for (const n in GAITS) h.act[n].timeScale = Math.max(0.35, h.speed / (GAITS[n].v * h.s)) * (rev && n === 'Walk' ? -1 : 1);
      unlook(h); h.mixer.update(dt);
      lookAt(h, !h.atk && h.busy <= 0 && !h.panic && !h.fire && !(h.lost > 0) && (h.noticed || h.stalk) && d < 45 ? wrapAngle(face - h.facing) : 0, dt);
      if (h.flash > 0) { h.flash -= dt; h.skin.color.setRGB(2.2, 0.9, 0.7); } else if (h.burn > 0) { const k = Math.min(1, h.burn) * (0.75 + 0.25 * Math.sin(h.burn * 23)); h.skin.color.setRGB(1 + 1.3 * k, 1 + 0.25 * k, 1 - 0.3 * k); } else h.skin.color.setScalar(charK(h));
      h.group.position.copy(h.pos); h.group.position.y += h.ilma;
      let [tx, tz] = horjuAika(h, dt);
      // loikan ennakossa silmät leimahtavat: sen erottaa muista iskuista pimeässäkin
      h.hehku = (h.hehku || 0) + ((h.atk?.A.hyppy && !h.atk.done ? 1 : 0) - (h.hehku || 0)) * Math.min(1, dt * 9); h.skin.emissiveIntensity = EYE * (1 + 2.5 * h.hehku);
      if (h.reel) {   // ruho kallistuu taakse ja huojuu
        const R = h.reel; R.t += dt;
        const u = R.t / R.T, s01 = (x) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); }, e = s01(R.t / 0.2) * (1 - s01((u - 0.45) / 0.55));
        tx += -0.24 * e; tz += 0.1 * e * Math.sin(R.t * 5.5);
        if (u >= 1) h.reel = null;
      }
      h.group.rotation.set(tx, h.facing, tz, 'YXZ');
    }
    this.dread += (dread - this.dread) * Math.min(1, dt * 0.8);
  }
}
