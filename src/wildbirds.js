// Metsästettävät linnut (ohje 283). Malli ja animaatiot: assets/models/harakka.glb (käyttäjän oma). Muut lajit tehdään samasta
// mallista: oma tekstuuri (tools/linnut_tekstuurit.py), koko sekä nokan, pyrstön, pään ja vartalon muoto (SPECIES).
// Linnut kävelevät ja nokkivat maassa tai istuvat puiden oksilla. Ne lähtevät aina lentoon, kun pelaaja tulee lähelle, joten
// ne saa vain jousella tai hiipimällä selän taakse keihään mitan päähän.
import { vihjeSana } from './nappaimet.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { floatDamage } from './plates.js';
import { windOffset } from './materials.js';
import { TYPES } from './world.js';
import { BIOME } from './terrain.js';
import glb from '../assets/models/harakka.glb';
import tVaris from '../assets/textures/linnut/varis.webp';
import tKorppi from '../assets/textures/linnut/korppi.webp';
import tKuukkeli from '../assets/textures/linnut/kuukkeli.webp';
import tTeeri from '../assets/textures/linnut/teeri.webp';
import tRastas from '../assets/textures/linnut/rastas.webp';

const G = 1.3;   // kaikki hieman luonnollista isompia, jotta ne erottuvat pikselikuvassa (kuten jänis)
// beak [pituus, paksuus], tail [pituus, leveys, kaartuminen ulos], head/fat = kerroin, v = lentonopeus m/s, glide = liukujen osuus,
// n = parven koko, ground = kuinka mielellään maassa, call = kuinka usein ääntelee, feather = höyhenten värit
export const SPECIES = {
  harakka: { size: 1, beak: [1, 1], tail: [1, 1, 0], head: 1, fat: 1, v: 8.5, glide: 0.2, n: [1, 3], ground: 0.65, feather: [0xf0eee6, 0x1c2430] },
  varis: { size: 1.12, tex: tVaris, beak: [1.05, 1.2], tail: [0.62, 1.15, 0], head: 1.05, fat: 1.12, v: 8.5, glide: 0.15, n: [1, 3], ground: 0.7, feather: [0x8f8f8c, 0x1b1d22] },
  korppi: { size: 1.42, tex: tKorppi, beak: [1.2, 1.55], tail: [0.72, 1.1, 0], head: 1.08, fat: 1.1, v: 9.5, glide: 0.5, n: [1, 2], ground: 0.35, feather: [0x14151a, 0x1b2030] },
  kuukkeli: { size: 0.72, tex: tKuukkeli, beak: [0.62, 0.85], tail: [0.78, 0.9, 0], head: 1.12, fat: 1.12, v: 7, glide: 0.35, n: [1, 3], ground: 0.3, feather: [0x85796c, 0xb4622c] },
  teeri: { size: 1.42, tex: tTeeri, beak: [0.5, 1.15], tail: [0.6, 1.15, 0.03], head: 0.92, fat: 1.4, v: 12, glide: 0.4, n: [2, 4], ground: 0.6, feather: [0x1b2338, 0xe4e0d4] },
  rastas: { size: 0.62, tex: tRastas, beak: [0.68, 0.7], tail: [0.62, 0.85, 0], head: 1.05, fat: 1.15, v: 9, glide: 0.1, n: [3, 5], ground: 0.75, feather: [0x6b4530, 0xddcfae] },
};
// Lajit elinympäristöittäin (painot). Aarnimetsässä elää vain korppeja ja variksia (ohje 573).
const HOME = {
  [BIOME.NIITTY]: { harakka: 4, varis: 3, rastas: 3 }, [BIOME.LEHTO]: { rastas: 4, harakka: 2, teeri: 1 }, [BIOME.HAVU]: { kuukkeli: 4, teeri: 2, korppi: 1.5, harakka: 1 },
  [BIOME.SUO]: { teeri: 4, korppi: 1.5, varis: 1 }, [BIOME.RANTA]: { varis: 4, harakka: 2 }, [BIOME.TUNTURI]: { korppi: 3 }, [BIOME.VAARA]: { kuukkeli: 3, teeri: 2, korppi: 2 },
  [BIOME.AARNI]: { korppi: 5, varis: 2 },
};
const MAX = 15, FEET = 0.004, LAND_T = 0.8, LAND_CLIP = 0.56;   // LAND_CLIP = hetki, jolloin jalat osuvat maahan Land-animaatiossa
const LOOP = new Set(['Idle', 'Walk', 'Fly', 'Glide', 'Hop']);
const rnd = (a, b) => a + Math.random() * (b - a), wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// saalis: höyheniä aina, lihaa vähän (pienestä linnusta ei aina riitä paistiksi)
const loot = (S) => { const o = { hoyhen: 2 + ((Math.random() * 3) | 0) }; if (S.size > 0.9 || Math.random() < 0.5) o.liha = 1; return o; };
const _v = new THREE.Vector3(), _m = new THREE.Matrix4();

let model = null;
export async function loadBirdModel() {
  const g = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '');
  let mesh = null; g.scene.traverse((o) => { if (o.isMesh) mesh = o; });
  const px = (t) => { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.needsUpdate = true; return t; };
  const kinds = {};
  for (const k in SPECIES) {
    const S = SPECIES[k], map = S.tex ? await new THREE.TextureLoader().loadAsync(S.tex) : mesh.material.map;
    if (S.tex) { map.wrapS = mesh.material.map.wrapS; map.wrapT = mesh.material.map.wrapT; }
    kinds[k] = { geo: shape(mesh, S), mat: new THREE.MeshLambertMaterial({ map: px(map), side: THREE.DoubleSide }) };
  }
  model = { scene: g.scene, clips: Object.fromEntries(g.animations.map((a) => [a.name, a])), kinds };
}

// Lajin muoto: kärjet siirretään lepoasennossa (siivet levällään, nokka +z) hallitsevan luun mukaan
function shape(mesh, S) {
  const g = mesh.geometry.clone(), P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, B = mesh.skeleton.bones;
  for (let i = 0; i < P.count; i++) {
    let b = 0, w = -1; for (let k = 0; k < 4; k++) if (W.getComponent(i, k) > w) { w = W.getComponent(i, k); b = J.getComponent(i, k); }
    const n = B[b].name; let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    if (n === 'head' || n === 'jaw') {
      if (z > 0.112) { z = 0.112 + (z - 0.112) * S.beak[0]; y = 0.144 + (y - 0.144) * S.beak[1]; x *= S.beak[1]; }
      x *= S.head; y = 0.146 + (y - 0.146) * S.head; z = 0.09 + (z - 0.09) * S.head;
    } else if (n.startsWith('tail') && z < -0.07) {
      const u = (-0.07 - z) / 0.235; z = -0.07 + (z + 0.07) * S.tail[0];
      x = x * S.tail[1] + (n === 'tail' ? 0 : Math.sign(x) * S.tail[2] * u * u);
    } else if (n === 'body' || n === 'neck') { const f = n === 'neck' ? 1 + (S.fat - 1) * 0.5 : S.fat; x *= 1 + (f - 1) * clamp((0.128 - y) / 0.03, 0, 1); y = 0.118 + (y - 0.118) * f; }
    P.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

export function makeBird(kind) {
  const S = SPECIES[kind], K = model.kinds[kind], root = SkeletonUtils.clone(model.scene), s = S.size * G * rnd(0.94, 1.06), group = new THREE.Group();
  root.traverse((o) => { if (o.isMesh) { o.geometry = K.geo; o.material = K.mat; o.castShadow = true; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.1, 0), 0.5); } });
  root.scale.setScalar(s); root.position.y = -FEET * s; group.add(root); group.rotation.order = 'YXZ';
  const mixer = new THREE.AnimationMixer(root), act = {};
  for (const n in model.clips) { const a = act[n] = mixer.clipAction(model.clips[n]); if (!LOOP.has(n)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } }
  act.Idle.play(); act.Idle.time = Math.random() * 5;
  return { kind, sp: S, group, mixer, act, cur: 'Idle', s };
}

function play(b, name, fade = 0.15, speed = 1) {
  const a = b.act[name]; a.timeScale = speed;
  if (b.cur === name) { if (!LOOP.has(name)) a.reset().play(); return a; }
  a.reset().play(); a.timeScale = speed; b.act[b.cur].crossFadeTo(a, fade, false); b.cur = name; return a;
}

// Istumapaikat puun mallista: rungon ja oksien ylöspäin olevat pinnat, joiden ympärillä on vähän lehtiä. Lasketaan kerran mallia kohti.
const perchCache = new Map();
// Lehtikuvan näkyvät kohdat latvassa: mallin ylin kulma on usein lehtikuvan läpinäkyvä reuna, ja lintu jäi leijumaan (ohje 648).
const alfat = new Map();
function alfa(m) {
  if (!m?.map?.image) return null; let a = alfat.get(m.map); if (a) return a;
  const i = m.map.image, w = i.width, h = i.height; let d = i.data;
  if (!d) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); d = x.getImageData(0, 0, w, h).data; }
  alfat.set(m.map, a = { d, w, h, k: m.map.flipY }); return a;
}
const latvat = new Map();
export function latva(geo, mats) {   // ylin kohta, jossa on oikeasti lehti tai oksa
  let t = latvat.get(geo); if (t) return t;
  const P = geo.attributes.position, U = geo.attributes.uv, I = geo.index; if (!geo.boundingBox) geo.computeBoundingBox();
  const raja = geo.boundingBox.max.y - 1.6; t = { x: 0, y: 0, z: 0 };
  for (const q of geo.groups.length ? geo.groups : [{ start: 0, count: (I || P).count, materialIndex: 0 }]) {
    const T = q.materialIndex ? alfa(mats?.[q.materialIndex]) : null;
    for (let k = q.start; k < q.start + q.count; k += 3) {
      const v = [0, 1, 2].map((j) => (I ? I.getX(k + j) : k + j)); if (Math.max(P.getY(v[0]), P.getY(v[1]), P.getY(v[2])) < Math.max(raja, t.y)) continue;
      const N = T ? 12 : 1;
      for (let a = 0; a <= N; a++) for (let b = 0; b <= N - a; b++) {
        const s = [a / N, b / N, 1 - (a + b) / N], F = (A, f) => s[0] * A[f](v[0]) + s[1] * A[f](v[1]) + s[2] * A[f](v[2]), y = F(P, 'getY'); if (y <= t.y) continue;
        if (T) { let u = F(U, 'getX'), w = F(U, 'getY'); u -= Math.floor(u); w -= Math.floor(w); if (T.k) w = 1 - w; if (T.d[(Math.min(T.h - 1, (w * T.h) | 0) * T.w + Math.min(T.w - 1, (u * T.w) | 0)) * 4 + 3] < 128) continue; }
        t = { x: F(P, 'getX'), y, z: F(P, 'getZ') };
      }
    }
  }
  t.y -= 0.12; latvat.set(geo, t); return t;
}
export function perches(geo, mats = null) {
  let out = perchCache.get(geo);
  if (out) return out;
  out = []; perchCache.set(geo, out);
  const P = geo.attributes.position, I = geo.index, gr = geo.groups.length ? geo.groups : [{ start: 0, count: (I || P).count, materialIndex: 0 }];
  const at = (k) => (I ? I.getX(k) : k), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), leaf = [], cand = [];
  let top = 0;
  for (const q of gr) for (let k = q.start; k < q.start + q.count; k += 3) {
    a.fromBufferAttribute(P, at(k)); b.fromBufferAttribute(P, at(k + 1)); c.fromBufferAttribute(P, at(k + 2));
    for (const v of [a, b, c]) if (v.y > top) top = v.y;
    if (q.materialIndex) { leaf.push((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3); continue; }
    n.copy(b).sub(a).cross(c.sub(a)); c.add(a); const l = n.length() || 1;
    const x = (a.x + b.x + c.x) / 3, y = (a.y + b.y + c.y) / 3, z = (a.z + b.z + c.z) / 3, r = Math.hypot(x, z);
    if (n.y / l > 0.55 && y > 1.8 && r > 0.4) cand.push({ x, y, z, r });
  }
  // enintään ~160 ehdokasta ja ~1500 lehteä riittää, eikä laskenta nykäise peliä (muutama ms puumallia kohti)
  if (cand.length > 160) { const k = cand.length / 160; for (let i = 0; i < 160; i++) cand[i] = cand[(i * k) | 0]; cand.length = 160; }
  const st = Math.max(1, Math.floor(leaf.length / 4500)) * 3, wt = st / 3;
  for (const q of cand) {
    if (q.y > top * 0.93) continue;
    // peittävät lehdet: ne, jotka ovat linnun ulkopuolella (katsojan puolella) tai aivan sen päällä
    let m = 0; for (let k = 0; k < leaf.length; k += st) { const x = leaf[k], dy = leaf[k + 1] - q.y, z = leaf[k + 2]; if (dy > -0.9 && dy < 1 && (x - q.x) ** 2 + (z - q.z) ** 2 < 1.5 && (Math.hypot(x, z) > q.r + 0.05 || (dy > 0 && dy < 0.5))) m += wt; }
    q.m = m + Math.random() * 0.5;
  }
  cand.sort((p, q) => (p.m ?? 99) - (q.m ?? 99));
  for (const q of cand) { if (q.m === undefined || out.length >= 14) break; if (out.every((o) => Math.hypot(o.x - q.x, o.y - q.y, o.z - q.z) > 0.8)) out.push(q); }
  // avoimimmat oksat ja latvan huippu: linnun pitää näkyä
  out = out.filter((q) => q.m < 4).slice(0, 10);                          // tuuheassa latvuksessa vain huippu kelpaa
  const tips = Math.max(1, Math.round(out.length * 0.35));   // huipun osuus istumapaikoista
  if (top > 3) { const h = latva(geo, mats); for (let k = 0; k < tips; k++) out.push({ x: h.x, y: h.y, z: h.z, tip: true, m: 0 }); }
  perchCache.set(geo, out);
  return out;
}

export class WildBirds {
  constructor(scene, world, particles, sfx) {
    this.scene = scene; this.world = world; this.T = world.terrain; this.particles = particles; this.sfx = sfx;
    this.list = []; this.spawnT = 3; this.flock = 0;
  }

  clear() { for (const b of this.list) this.scene.remove(b.group); this.list = []; }

  // Vapaa istumapaikka pisteen läheltä: oksa, latva, kannon pää, kivi tai maapuu { it, local | fix, x, y, z } tai null.
  // low = vain matalat paikat (niityllä ja suolla linnut istuvat kivillä ja kannoilla, koska heinä peittäisi ne)
  findPerch(x, z, r, okFn = null, low = false) {
    const its = this.world.nearbyItems(x, z, r).filter((it) => it.mesh && !it.pass && ((!low && (TYPES[it.type]?.tree || it.type === 'konkelo')) || it.type === 'kanto' || (it.s && it.sy > 0.6) || it.log));
    for (let t = 0; t < 12 && its.length; t++) {
      const it = its[(Math.random() * its.length) | 0], p = { it, x: 0, y: 0, z: 0 };
      if (it.type === 'kanto') { if (!it.cyl) continue; p.fix = [it.x, it.cyl.top, it.z]; }
      else if (it.s) p.fix = [it.x, it.y - 0.15 + it.sy, it.z];
      else if (it.log) { const L = it.log, k = rnd(0.15, 0.85); p.fix = [L.ax + (L.bx - L.ax) * k, L.ay + (L.by - L.ay) * k + L.rad * (1 - k * L.taper), L.az + (L.bz - L.az) * k]; } else {
        const L = perches(it.mesh.userData.hi || it.mesh.geometry, it.mesh.material); if (!L.length) continue;
        p.local = L[(Math.random() * L.length) | 0];
      }
      this.perchPos(p, p);
      if (p.y < this.T.height(p.x, p.z) + 0.3) continue;
      if (this.list.some((b) => !b.dead && ((b.perch && Math.hypot(b.perch.x - p.x, b.perch.y - p.y, b.perch.z - p.z) < 0.7) || (b.goal && Math.hypot(b.goal.x - p.x, b.goal.z - p.z) < 0.7)))) continue;
      if (okFn && !okFn(p)) continue;
      return p;
    }
    return null;
  }

  // Oksan paikka juuri nyt: puun muunnos ja sama tuulihuojunta kuin varjostimessa
  perchPos(p, out) {
    if (p.fix) { out.x = p.fix[0]; out.y = p.fix[1]; out.z = p.fix[2]; return out; }
    p.it.mesh.getMatrixAt(p.it.index, _m);
    const L = p.local.tip ? latva(p.it.mesh.geometry, p.it.mesh.material) : p.local;   // kaukana puu on kevyempi ja matalampi malli
    _v.set(L.x, L.y, L.z);
    windOffset(_v, _m, !!TYPES[p.it.type].birch || !!TYPES[p.it.type].dark);
    _v.applyMatrix4(_m); out.x = _v.x; out.y = _v.y; out.z = _v.z; return out;
  }

  // Maahan laskeudutaan vain, missä linnun näkee: ei pitkään heinään, saraan eikä saniaisiin (rantaviivalla ei kasva heinää)
  tall(x, z, h) { const b = this.T.biome(x, z, h); return b === BIOME.SUO || (h > 0.27 && (b === BIOME.NIITTY || b === BIOME.LEHTO)); }
  okGround(x, z) {
    const h = this.T.height(x, z);
    return h > 0.12 && this.T.normal(x, z).y > 0.86 && !this.tall(x, z, h) && !this.world.nearbyItems(x, z, 0.5).some((i) => i.r > 0.1);
  }

  spawnFlock(kind, x, z, n) {
    const S = SPECIES[kind], id = ++this.flock, ground = Math.random() < S.ground; let made = 0;
    n ??= S.n[0] + ((Math.random() * (S.n[1] - S.n[0] + 1)) | 0);
    for (let i = 0; i < n; i++) {
      let perch = ground ? (this.tall(x, z, this.T.height(x, z)) || Math.random() < 0.3 ? this.findPerch(x, z, 14, null, true) : null) : this.findPerch(x, z, 14), gx = x, gz = z, ok = !!perch;
      for (let k = 0; k < 10 && !ok; k++) { gx = x + rnd(-5, 5); gz = z + rnd(-5, 5); ok = this.okGround(gx, gz); }
      if (!ok && !(perch = this.findPerch(x, z, 18))) continue;
      const b = makeBird(kind);
      Object.assign(b, { flock: id, hp: 8, max: 8, maxHp: 8, pos: new THREE.Vector3(gx, this.T.height(gx, gz), gz), vel: new THREE.Vector3(), yaw: rnd(-3.14, 3.14), pitch: 0, roll: 0, perch, goal: null,
        state: perch ? 'perch' : 'ground', t: rnd(0.5, 4), fear: -1, away: 0, S: { name: 'Lintu', loot: loot(S), bird: true }, dead: false });
      if (perch) b.pos.set(perch.x, perch.y, perch.z);
      b.group.position.copy(b.pos); b.group.rotation.y = b.yaw;
      this.scene.add(b.group); this.list.push(b); made++;
    }
    return made;
  }

  trySpawn(player, sky) {
    if (sky.isNight || this.list.filter((b) => !b.dead).length > MAX - 3) return;
    // aarnimetsässä puut peittävät, joten linnut ilmestyvät lähemmäs mutta aina kameran taakse
    const aarni = this.T.biome(player.pos.x, player.pos.z) === BIOME.AARNI;
    for (let k = 0; k < 8; k++) {
      const a = aarni ? Math.PI / 2 - this.cam + rnd(-1.6, 1.6) : Math.random() * 6.283, d = aarni ? rnd(24, 48) : rnd(38, 70), x = player.pos.x + Math.cos(a) * d, z = player.pos.z + Math.sin(a) * d;
      const H = HOME[this.T.biome(x, z)]; if (!H || this.T.height(x, z) < 0.4) continue;
      let q = Math.random() * Object.values(H).reduce((s, v) => s + v, 0);
      for (const kind in H) if ((q -= H[kind]) <= 0) { if (this.spawnFlock(kind, x, z)) return; break; }
    }
  }

  // Pakoetäisyys (m): linnut ovat arkoja. Vain hiipimällä suoraan selän takaa pääsee keihään mitan päähän (3,3 m), muilla aseilla ei yllä.
  flightDist(b, player) {
    const p = player.pos, hs = Math.hypot(player.vel.x, player.vel.z), dx = p.x - b.pos.x, dz = p.z - b.pos.z;
    if (!player.sneak) return hs > 5 ? 26 : hs > 2.6 ? 19 : hs > 0.3 ? 15 : 11;
    const off = Math.abs(wrap(Math.atan2(dx, dz) - b.yaw));                // 0 = lintu katsoo pelaajaan
    return off > 2.2 ? 2.7 : off > 1.5 ? 6 : hs > 0.3 ? 11 : 8;
  }

  flee(b, sx, sz, delay = 0) {
    if (b.dead || b.fear >= 0 || b.state === 'fly') { if (b.state === 'fly' && !b.dead && b.goal && b.landing === undefined) { b.away = Math.atan2(b.pos.x - sx, b.pos.z - sz); b.goal = null; b.t = 0; } return; }
    b.fear = delay; b.away = Math.atan2(b.pos.x - sx, b.pos.z - sz) + rnd(-0.5, 0.5);
  }

  alarm(b, sx, sz) { for (const o of this.list) if (o !== b && Math.hypot(o.pos.x - b.pos.x, o.pos.z - b.pos.z) < (o.flock === b.flock ? 25 : 10)) this.flee(o, sx, sz, rnd(0.05, 0.5)); }

  // nuolen tömähdys tai muu ääni säikäyttää
  scare(x, z, r = 12) { for (const b of this.list) if (Math.hypot(b.pos.x - x, b.pos.z - z) < r) this.flee(b, x, z, rnd(0, 0.2)); }

  // Ääni (ohje 471): harakka, varis, korppi ja kuukkeli. Kerralla ääntelee yksi, ja yöllä ollaan hiljaa.
  huuda(b, hata = false) {
    if (this.aaniT > 0 || this.yo > 0.5 || !['harakka', 'varis', 'korppi', 'kuukkeli'].includes(b.kind)) return;
    const dx = b.pos.x - this.px, dz = b.pos.z - this.pz, d = Math.hypot(dx, dz); if (d > 85) return;
    this.aaniT = hata ? 5 : rnd(8, 18);
    this.sfx.lintu?.(b.kind, Math.max(0.12, 1.08 - d / 85) ** 1.4, (dx * Math.cos(this.cam) - dz * Math.sin(this.cam)) / Math.max(d, 4));
  }

  update(dt, player, sky, cam = 0) {
    if (!model || dt <= 0) return;
    this.aaniT = (this.aaniT || 0) - dt; this.yo = sky.night; this.px = player.pos.x; this.pz = player.pos.z; this.cam = cam;
    if ((this.spawnT -= dt) <= 0) { this.spawnT = (this.list.length < 8 ? 2 : 5) + Math.random() * 5; this.trySpawn(player, sky); }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i], d = Math.hypot(b.pos.x - player.pos.x, b.pos.y - player.pos.y, b.pos.z - player.pos.z);
      if (b.dead) b.deadT += dt;
      if (d > 125 || (b.dead && b.deadT > 300)) { this.scene.remove(b.group); this.list.splice(i, 1); continue; }
      if (b.dead) this.fall(b, dt); else this.live(b, dt, player, d, sky);
      b.group.position.copy(b.pos); b.group.rotation.set(b.pitch, b.yaw, b.roll);
      b.acc = (b.acc || 0) + dt;                                             // kaukana animaatio päivittyy harvemmin
      if (d < 45 || b.acc > 0.06) { b.mixer.update(b.acc); b.acc = 0; }
    }
  }

  live(b, dt, player, d, sky) {
    b.t -= dt;
    if (b.state !== 'fly') {
      if (b.fear < 0 && player.alive !== false && d < this.flightDist(b, player) * (b.state === 'perch' ? 0.85 : 1)) { this.flee(b, player.pos.x, player.pos.z, 0); this.alarm(b, player.pos.x, player.pos.z); }
      if (b.fear >= 0 && (b.fear -= dt) <= 0) { b.fear = -1; this.takeOff(b, true); return; }
    }
    if (b.state === 'perch') this.sit(b, dt); else if (b.state === 'ground') this.walk(b, dt, sky); else this.fly(b, dt, player);
  }

  sit(b) {
    if (!b.perch.it.alive) { this.takeOff(b, true); return; }                // puu kaadettiin alta
    this.perchPos(b.perch, b.pos);
    if (b.t > 0) return;
    const q = Math.random(), aarni = this.T.biome(b.pos.x, b.pos.z) === BIOME.AARNI;   // aarnimetsän linnut ovat levottomampia
    if (aarni && q > 0.75) { this.takeOff(b, false); return; }
    if (b.perch.fix && q > 0.6) { play(b, 'Peck'); b.t = 3.2; } else if (q < 0.25) { play(b, 'Call'); this.huuda(b); b.t = 1.5; b.back = true; } else if (q < 0.4) { this.takeOff(b, false); } else { play(b, 'Idle', 0.3); b.t = rnd(4, 11); if (q > 0.8) b.yaw += rnd(-1.4, 1.4); }
  }

  walk(b, dt, sky) {
    if (b.t <= 0) {
      const q = Math.random(); b.sp0 = 0;
      if (sky.isNight || q < 0.05) { this.takeOff(b, false); return; }
      if (q < 0.4) { play(b, 'Peck'); b.t = 3.2; } else if (q < 0.62) { play(b, 'Walk'); b.t = rnd(1, 2.6); b.sp0 = 0.3 * b.s; b.turn = rnd(-0.9, 0.9); } else if (q < 0.8) { play(b, 'Hop'); b.t = 0.43 * (1 + ((Math.random() * 4) | 0)); b.sp0 = 0.75 * b.s; b.turn = rnd(-1.2, 1.2); } else if (q < 0.86) { play(b, 'Call'); this.huuda(b); b.t = 1.5; } else { play(b, 'Idle', 0.25); b.t = rnd(1.5, 4); }
    }
    if (b.sp0) {
      b.yaw += b.turn * dt;
      const x = b.pos.x + Math.sin(b.yaw) * b.sp0 * dt, z = b.pos.z + Math.cos(b.yaw) * b.sp0 * dt;
      if (this.T.height(x, z) < 0.1 || this.tall(x, z, this.T.height(x, z)) || this.world.nearbyItems(x, z, 0.15).some((i) => i.r > 0.1)) b.yaw += 2.4 * dt; else { b.pos.x = x; b.pos.z = z; }
    }
    b.pos.y = this.T.height(b.pos.x, b.pos.z);
  }

  takeOff(b, scared) {
    b.state = 'fly'; b.perch = null; b.goal = null; b.landing = undefined; b.scared = scared; b.air = 0; b.t = 0; b.gl = false; b.glT = rnd(2, 4); b.leave = false;
    if (!scared) b.away = rnd(-3.14, 3.14);
    // aarnimetsässä lintu lentää usein pelaajan yli runkojen välistä puolelta toiselle (ohje 573)
    b.yli = 0; const px = this.px - b.pos.x, pz = this.pz - b.pos.z;
    if (!scared && Math.random() < 0.65 && this.T.biome(b.pos.x, b.pos.z) === BIOME.AARNI) { b.away = Math.atan2(px, pz); b.yli = Math.hypot(px, pz); }
    play(b, 'Takeoff', 0.06, scared ? 1.7 : 1.2);
    b.vel.set(Math.sin(b.away) * 1.5, scared ? 3.4 : 2.4, Math.cos(b.away) * 1.5);
    if (scared) { this.huuda(b, true); this.sfx.paikasta(b.pos, 40).flap?.(1); this.particles.emit(b.pos.x, b.pos.y + 0.2, b.pos.z, 2, b.sp.feather[0], { speed: 0.8, up: 0.8, grav: -0.8, life: 1.6 }); }
  }

  // Uusi laskeutumispaikka: säikähtäneenä kaukaa pakosuunnasta, mieluiten oksalta
  pickGoal(b, player) {
    const far = b.scared, ok = (p) => Math.hypot(p.x - player.pos.x, p.z - player.pos.z) > (far ? 42 : this.T.biome(b.pos.x, b.pos.z) === BIOME.AARNI ? 15 : 22);
    for (let k = 0; k < 6; k++) {
      const a = b.away + rnd(-0.6, 0.6) * (1 + k * 0.35), r = far ? rnd(38, 70) : b.yli ? b.yli + rnd(16, 30) : rnd(12, 32), x = b.pos.x + Math.sin(a) * r, z = b.pos.z + Math.cos(a) * r;
      const p = Math.random() < (far ? 0.85 : 1 - b.sp.ground) ? this.findPerch(x, z, 9, ok) : Math.random() < 0.5 || k > 2 ? this.findPerch(x, z, 12, ok, k < 4) : null;
      if (p) return p;
      if ((!far || k > 3) && this.okGround(x, z) && ok({ x, z })) return { x, y: this.T.height(x, z), z, ground: true };
    }
    return null;
  }

  fly(b, dt, player) {
    b.air += dt;
    if (b.landing !== undefined) { this.land(b, dt); return; }
    // säikähtänyt lintu voi myös lentää kokonaan pois
    if (!b.goal && !b.leave && b.t <= 0) { b.goal = b.scared && Math.random() < 0.25 ? null : this.pickGoal(b, player); if (!b.goal) { b.t = 2.5; if (b.air > 6 || (b.scared && Math.random() < 0.5)) b.leave = true; } }
    if (b.goal?.it && !b.goal.it.alive) b.goal = null;
    if (b.goal?.it) this.perchPos(b.goal, b.goal);
    const T = this.T, g = b.goal; let dir = b.away, dist = 1e9;
    if (g) { dist = Math.hypot(g.x - b.pos.x, g.z - b.pos.z); dir = Math.atan2(g.x - b.pos.x, g.z - b.pos.z); if (Math.hypot(g.x - player.pos.x, g.z - player.pos.z) < 14) { b.goal = null; b.away = Math.atan2(b.pos.x - player.pos.x, b.pos.z - player.pos.z); b.t = 0; } }
    // korkeus: noustaan ensin, kaukana perillä lasketaan kohti paikkaa
    const ground = Math.max(0, T.height(b.pos.x + b.vel.x, b.pos.z + b.vel.z), T.height(b.pos.x, b.pos.z)), cruise = ground + (b.leave ? 22 : T.biome(b.pos.x, b.pos.z) === BIOME.AARNI ? 3.5 + b.s * 1.5 : 7 + b.s * 2.5);   // aarnimetsässä latvusten alla
    let ty = cruise; if (g) ty = Math.max(g.y + Math.min(3, dist * 0.12), cruise + (g.y - cruise) * clamp(1 - (dist - 6) / 22, 0, 1));
    // rungot väistetään sivulta
    const hv = Math.hypot(b.vel.x, b.vel.z) || 1; let dodge = 0;
    if (b.air > 0.3 && (!g || dist > 6)) {
      const ux = b.vel.x / hv, uz = b.vel.z / hv;
      for (const it of this.world.nearbyItems(b.pos.x + ux * 4, b.pos.z + uz * 4, 4)) {
        if (!TYPES[it.type]?.tree || it === g?.it) continue;
        const ox = it.x - b.pos.x, oz = it.z - b.pos.z, f = ox * ux + oz * uz, sd = ox * uz - oz * ux;
        if (f > 0 && f < 8 && b.pos.y < it.y + TYPES[it.type].top && Math.abs(sd) < it.r + 0.9) dodge += (sd > 0 ? -1 : 1) * (1 - f / 8) * 2.2;
      }
    }
    const v = b.sp.v * (g ? clamp(dist / 9, 0.62, 1) : 1) * (b.scared ? 1.1 : 0.9), cur = Math.atan2(b.vel.x, b.vel.z), turn = clamp(wrap(dir - cur) + dodge, -1.3, 1.3) * (dist < 14 ? 4.5 : 2.4);
    const na = cur + turn * dt, ns = hv + (v - hv) * Math.min(1, dt * 2.4), up = clamp((ty - b.pos.y) * 0.9, -3.4, b.air < 1.6 && b.scared ? 5 : 3.6);
    b.vel.set(Math.sin(na) * ns, b.vel.y + (up - b.vel.y) * Math.min(1, dt * 3), Math.cos(na) * ns);
    b.pos.addScaledVector(b.vel, dt);
    const floor = T.height(b.pos.x, b.pos.z) + 0.25; if (b.air > 0.2 && b.pos.y < floor) { b.pos.y = floor; b.vel.y = Math.max(0.5, b.vel.y); }
    b.yaw += wrap(na - b.yaw) * Math.min(1, dt * 9);
    b.pitch += (clamp(-b.vel.y * 0.09, -0.5, 0.35) - b.pitch) * Math.min(1, dt * 5);
    b.roll += (clamp(-turn * 0.38, -0.8, 0.8) - b.roll) * Math.min(1, dt * 5);
    // siivet: räpyttely ja liu'ut
    if ((b.glT -= dt) <= 0) { b.gl = !b.gl && Math.random() < b.sp.glide * 2; b.glT = b.gl ? rnd(0.6, 1.8) : rnd(1, 3.5); }
    if (b.air > (b.scared ? 0.6 : 0.85)) { const gl = (b.gl && b.vel.y < 0.8) || (g && dist < 9 && b.vel.y < 0.3); play1(b, gl ? 'Glide' : 'Fly', 0.18, (b.kind === 'rastas' || b.kind === 'kuukkeli' ? 1.35 : b.kind === 'korppi' ? 0.75 : 1) * (b.vel.y > 1.5 ? 1.2 : 1)); }
    if (b.goal && dist < Math.max(2.2, ns * LAND_T * 0.55) && Math.abs(b.pos.y - g.y) < 4.5) { b.landing = 0; b.from = b.pos.clone(); b.v0 = b.vel.clone(); play(b, 'Land', 0.12, LAND_CLIP / LAND_T); }
  }

  // Laskeutuminen: pehmeä kaari paikalle, jarrutus siivillä, jalat osuvat perille samalla hetkellä kuin animaatiossa
  land(b, dt) {
    const g = b.goal; b.landing += dt;
    if (!g) { this.takeOff(b, true); return; }   // paikka peruttiin kesken laskeutumisen
    if (g.it) { if (!g.it.alive) { this.takeOff(b, true); return; } this.perchPos(g, g); }
    const u = Math.min(1, b.landing / LAND_T), h1 = 2 * u ** 3 - 3 * u * u + 1, h2 = u ** 3 - 2 * u * u + u, h3 = 1 - h1;
    b.pos.set(b.from.x * h1 + b.v0.x * LAND_T * h2 + g.x * h3, b.from.y * h1 + b.v0.y * LAND_T * h2 + g.y * h3 + Math.sin(Math.PI * u) * 0.12, b.from.z * h1 + b.v0.z * LAND_T * h2 + g.z * h3);
    b.pitch *= Math.pow(0.01, dt); b.roll *= Math.pow(0.005, dt);
    if (u >= 1) {
      b.act.Land.timeScale = 1; b.pitch = b.roll = 0; b.landing = undefined; b.goal = null; b.scared = false; b.fear = -1; b.t = 0.9; b.sp0 = 0;
      if (g.ground) b.state = 'ground'; else { b.state = 'perch'; b.perch = g; }
    }
  }

  damage(b, amount, fromX, fromZ, game, vel = null) {
    if (b.dead) return;
    b.hp -= amount; game?.sfx.paikasta(b.pos).hit();
    floatDamage('bird', b, b.pos.x, b.pos.y + 0.3 * b.s, b.pos.z, amount);
    const F = b.sp.feather;
    for (const c of F) game?.particles.emit(b.pos.x, b.pos.y + 0.12 * b.s, b.pos.z, 9, c, { speed: 1.6, up: 1.6, grav: -1.1, life: 2, spread: 0.25 });   // höyhenet leijuvat
    game?.particles.emit(b.pos.x, b.pos.y + 0.12 * b.s, b.pos.z, 4, 0x7a1414, { speed: 1.5, up: 1, grav: -9, life: 0.6 });
    this.alarm(b, fromX, fromZ);
    if (b.hp > 0) { this.flee(b, fromX, fromZ, 0); return; }
    const inAir = b.state !== 'ground';
    b.dead = true; b.deadT = 0; b.perch = b.goal = null; b.spin = rnd(-5, 5);
    b.vel.set((inAir ? b.vel.x * 0.6 : 0) + (vel ? vel.x * 0.06 : 0), inAir ? Math.min(1.5, b.vel.y) : 0, (inAir ? b.vel.z * 0.6 : 0) + (vel ? vel.z * 0.06 : 0));
    b.falling = inAir; play(b, 'Death', 0.08, inAir ? 0.8 : 1);
    game?.ui.toast(`Lintu putosi. Kyni se (${vihjeSana('kayta')}).`, 'good');
  }

  fall(b, dt) {
    const a = b.act.Death;
    if (b.falling) {
      b.vel.y -= 9.8 * dt; b.vel.multiplyScalar(Math.pow(0.75, dt)); b.pos.addScaledVector(b.vel, dt); b.yaw += b.spin * dt; b.pitch *= Math.pow(0.05, dt); b.roll *= Math.pow(0.05, dt);
      if (a.time > 0.6) { a.time = 0.6; a.timeScale = 0; }                    // ilmassa pyörii sätkähdysasennossa
      const h = Math.max(this.T.height(b.pos.x, b.pos.z), -0.06);
      if (b.pos.y <= h) { b.pos.y = h; b.falling = false; a.timeScale = 1.3; a.paused = false; this.particles.emit(b.pos.x, h + 0.1, b.pos.z, 6, b.sp.feather[0], { speed: 1.2, up: 1.2, grav: -1.2, life: 1.6 }); }
    } else { b.pitch = b.roll = 0; }
  }

  carcassNear(x, z, r = 1.8) {
    let best = null, bd = r;
    for (const b of this.list) { if (!b.dead || b.looted || b.falling) continue; const d = Math.hypot(b.pos.x - x, b.pos.z - z); if (d < bd) { bd = d; best = b; } }
    return best;
  }
}
function play1(b, name, fade, speed) { if (b.cur !== name) play(b, name, fade, speed); else b.act[name].timeScale = speed; }
