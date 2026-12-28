// Pelaajahahmo: palikkamalli, animaatiot ja liikkumisen fysiikka.
import { SELKATUKAT } from './hiukset.js';
import { Porraskavely } from './porraskavely.js';
import { U, ketjut, asetaHattu } from './ulkonako.js';
import { Karvat } from './karvat.js';
import { A } from './asetukset.js';
import { ITEM_MODELS } from './itemmodels.js';
import * as THREE from 'three';
import { WATER_LEVEL, WORLD_RADIUS, smooth } from './terrain.js';
import { PLAYER_TEX } from './textures.js';
import { playerModel, playerRP } from './models.js';
import { wetU, wetify } from './wet.js';
import { pukuSuoja, pukuKerroin, pukuOn, pueMalli } from './vaatteet.js';
import { HP_REGEN } from './food.js';
import { swimBody, swimLimbs, swimSurge, swimDepth } from './swim.js';
import { wipeFace } from './pyyhinta.js';
import { taisteluJalat } from './jalat.js';
import { fightBody, fightArms, bones, carrySway, carryArm, torchPose, clubPose, punchDrive, twistSplit, PUNCH_T, PUNCH_HIT, PUNCH_RATE } from './fight.js';
import { makeAxe, makeGroundAxe, makePick, attachTool, restoreTools, swingBody, swingArms, swingPhase, SWING_T, SWING_HIT, swingPace, vetoPace, slideGrip, attachShield, guardArms, GUARDS, leftGrip } from './axe.js';
import { WEAPONS } from './inventory.js';
import { kohde } from './tahtays.js';
import { nytkayta, horjuAika } from './horjahdus.js';
// Kirves on raskas työkalu: heilautus 1,5 s / 1,2 = 1,25 s, ja yksi isku vie 8 kestävyyttä (nyrkki 3).
// Oikea-aikainen torjunta ja väistö (ohje 325): suoja nostettu enintään PARRY_T ennen osumaa torjuu iskun kokonaan;
// näpyttely ei auta, koska suojan on pitänyt olla alhaalla PARRY_GAP. Väistön alussa (DODGE_SAFE) isku menee ohi.
// Ohjaus (ohje 422): JONO = kuinka kauan liian aikainen painallus muistetaan (s), PERU_T = mihin asti iskun noston voi perua (swingT),
// PALUU = palautuksen vauhti, kun osuman jälkeen suojataan tai väistetään; TORJUNTA_ST = torjunnan antama kestävyys
const JONO = 0.35, PERU_T = 0.5, PALUU = 2.2, TORJUNTA_ST = 28;
const SUOJA_ST = 10, LOYSA_ST = 12, LOYSA = [0.55, 0.92];   // torjutun iskun hinta, väsyneen suojan raja ja sen läpi tuleva osuus [kilpi, muu]
const PARRY_T = 0.17, PARRY_GAP = 0.7, DODGE_T = 0.44, DODGE_SAFE = 0.3, DODGE_ST = 13, DODGE_V = 7.4;
const ss01 = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const SWING_ST = 18, PUNCH_ST = 9;   // kestävyyden hinta: kirveen huitaisu raskas, nyrkkilyönti kohtalainen

// Pikavalikon esineet, joilla lyödään heilauttamalla (muuten nyrkit); vasara ja jousi ovat omia toimintojaan
import { makeClub } from './club.js';
import { makeSpear } from './spear.js';
import { sormet, VARSI } from './sormet.js';
import { makeHammer, hammerPhase, HAMMER_T, HAMMER_HIT } from './hammer.js';
import { makeTorch } from './torch.js';
import { makeKnife } from './knife.js';
import { kneelBoth } from './nylky.js';
import { makeSword } from './sword.js';
import { makeShield } from './shield.js';
import { makeAntlerShield } from './sarvikilpi.js';
import { osuma } from './plates.js';
import { makeShovel, makeHoe } from './digtools.js';
import { spearMotion, spearLegs } from './spearfight.js';
import { isKaksin, kaksinMotion } from './kaksin.js';
import { mineMotion, mineLegs } from './louhinta.js';
import { tyokesto, poljenta, lapaTaysi, kaivuAsento, kaivuJalat, kaivuOte } from './kaivu.js';
import { attachBow, updateBow, bowPose, bowArms, bowBlock, bowLegs, DRAW_T, LOOSE_T } from './bowfight.js';
import { curve, isDig, isKilpi, TWO_HANDED, bashMotion, bashLegs, kilpiLegs, shieldPose, torchPoseL } from './kilpi.js';
import { isAxe, isPick, KIND, isTwo, isTorch, isSword, oneHand, isClub, flowing, CLUB_CHAIN, clubLegs, knifeReady, knifeBlock, torchMotion, torchLegs, torchBlock, torchLeft, mixArm, TORCH_CHAIN } from './torchfight.js';
// v0.89: keihäs, soihtu ja vasara näkyvät nyt kädessä (itemmodels.js: varsi +Y, ote origossa kuten kirveessä)
const held = (k) => () => { const g = ITEM_MODELS[k](); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.name = k; return g; };
const HELD_MODELS = { kivikirves: makeAxe, hiottukirves: makeGroundAxe, sarvikuokka: makePick, nuija: makeClub, keihas: makeSpear, soihtu: makeTorch, sammunutsoihtu: () => makeTorch(false), vasara: makeHammer, kivipuukko: makeKnife, puumiekka: makeSword, kivilapio: makeShovel, kivikuokka: makeHoe };
const SHIELD_MODELS = { puukilpi: makeShield, sarvikilpi: makeAntlerShield };
const SWING_ITEMS = ['kivipuukko', 'kivikirves', 'hiottukirves', 'sarvikuokka', 'nuija', 'keihas', 'soihtu', 'sammunutsoihtu', 'puumiekka', 'kivilapio', 'kivikuokka'];
import { Ragdoll } from './ragdoll.js';
import { lepoAsento } from './uni.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { tunicTexture, pantsTexture, furTexture, leatherTexture, skinTexture, hairTexture, barkTexture } from './textures.js';

const wrapAngle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

// Pelaaja: pyöreähköt muodot (kapselit, pallot) ja pikseliset vaatetekstuurit
function buildModel() {
  const lam = (o) => new THREE.MeshLambertMaterial(o);
  const mats = {
    tunic: lam({ map: tunicTexture() }), pants: lam({ map: pantsTexture() }), fur: lam({ map: furTexture() }),
    skin: lam({ map: skinTexture() }), hair: lam({ map: hairTexture() }), leather: lam({ map: leatherTexture() }),
    wood: lam({ map: barkTexture([120, 86, 56], 44) }), iron: lam({ color: 0xa8aeb6 }), eye: lam({ color: 0x1a2430 }),
  };
  const root = new THREE.Group();
  const inner = new THREE.Group();
  inner.position.y = 0.9;
  root.add(inner);
  const M = (geo, m, x, y, z, parent = inner) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 10);
  M(cap(0.2, 0.4), mats.tunic, 0, 0.3, 0).scale.set(1.25, 1, 0.78);
  M(new THREE.CylinderGeometry(0.25, 0.3, 0.28, 12), mats.tunic, 0, -0.02, 0);
  M(new THREE.CylinderGeometry(0.255, 0.26, 0.07, 12), mats.leather, 0, 0.1, 0);
  M(new THREE.SphereGeometry(0.3, 12, 8), mats.fur, 0, 0.56, -0.03).scale.set(1.25, 0.45, 0.85);
  // Pää
  const head = new THREE.Group();
  head.position.set(0, 0.88, 0.01);
  inner.add(head);
  M(new THREE.SphereGeometry(0.16, 14, 10), mats.skin, 0, 0, 0, head).scale.set(1, 1.08, 1);
  M(new THREE.SphereGeometry(0.172, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.hair, 0, 0.012, -0.012, head).rotation.x = -0.25;
  M(new THREE.CapsuleGeometry(0.06, 0.14, 2, 6), mats.hair, 0, -0.1, -0.13, head); // niskatukka
  M(new THREE.ConeGeometry(0.11, 0.24, 8), mats.hair, 0, -0.15, 0.08, head).rotation.x = Math.PI + 0.35; // parta
  M(new THREE.BoxGeometry(0.04, 0.05, 0.05), mats.skin, 0, -0.01, 0.16, head);
  M(new THREE.BoxGeometry(0.03, 0.025, 0.02), mats.eye, -0.055, 0.03, 0.145, head);
  M(new THREE.BoxGeometry(0.03, 0.025, 0.02), mats.eye, 0.055, 0.03, 0.145, head);
  const pivot = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); inner.add(g); return g; };
  const armL = pivot(-0.32, 0.52, 0), armR = pivot(0.32, 0.52, 0);
  for (const a of [armL, armR]) {
    M(cap(0.075, 0.22), mats.tunic, 0, -0.15, 0, a);
    M(cap(0.068, 0.2), mats.leather, 0, -0.4, 0, a);
    M(new THREE.SphereGeometry(0.07, 8, 6), mats.skin, 0, -0.58, 0, a);
  }
  // (Kirves poistettu: työkalut tehdään uudelleen omana järjestelmänään)
  const legL = pivot(-0.12, -0.08, 0), legR = pivot(0.12, -0.08, 0);
  for (const l of [legL, legR]) {
    M(cap(0.095, 0.44), mats.pants, 0, -0.33, 0, l);
    M(cap(0.1, 0.1), mats.leather, 0, -0.7, 0.04, l).rotation.x = Math.PI / 2;
  }
  return { root, inner, armL, armR, legL, legR };
}

// Blender-hahmo: kloonataan nivelhierarkia ja vaihdetaan materiaalit pikselitekstuureiksi
function buildBlenderModel() {
  const mats = {};
  for (const k in PLAYER_TEX) mats[k] = new THREE.MeshLambertMaterial({ map: PLAYER_TEX[k]() });
  const model = playerModel.clone(true);
  model.traverse((o) => {
    if (!o.isMesh) return;
    const pick = (m) => mats[m.name] || mats.skin;
    o.material = Array.isArray(o.material) ? o.material.map(pick) : pick(o.material);
    o.castShadow = true;
  });
  const root = new THREE.Group();
  const inner = new THREE.Group();
  inner.position.y = 0.9;               // uinnin kallistus ja keinunta lantion ympäri
  model.position.y = -0.9;
  inner.add(model);
  root.add(inner);
  const n = (name) => model.getObjectByName(name);
  return {
    root, inner, head: n('head'),
    armL: n('armL_upper'), armR: n('armR_upper'), foreL: n('armL_lower'), foreR: n('armR_lower'),
    legL: n('legL_upper'), legR: n('legR_upper'), shinL: n('legL_lower'), shinR: n('legR_lower'),
  };
}

// Kilpi selkään: paikka lasketaan mallin lepoasennosta. Kilpi kallistuu selän mukaan ja nojaa lapaluihin, etupuoli taaksepäin.
// Kahva saa jäädä selän ihon alle, laudat eivät.
function selkaan(rp, kilpi, vino) {
  let mesh = null; rp.model.traverse((o) => { if (o.isSkinnedMesh && o.name === 'vartalo') mesh = o; });
  const P = mesh.geometry.attributes.position, sk = mesh.skeleton, v = new THREE.Vector3(), Y = 1.325, K = 1 / 1.07, S = [];
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (v.z < 0.02 && v.y > 1.08 && v.y < 1.58 && Math.abs(v.x) < 0.23) S.push(v.clone()); }
  let n = 0, a = 0, b = 0, c = 0, d = 0; for (const p of S) if (Math.abs(p.x) < 0.13 && p.z < -0.02 && p.y > 1.2 && p.y < 1.46) { n++; a += p.y; b += p.z; c += p.y * p.y; d += p.y * p.z; }   // selän kaltevuus
  const k = Math.max(-0.3, Math.min(0.3, (n * d - a * b) / (n * c - a * a))), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan(k), Math.PI, 0, 'YXZ')).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), vino)), qi = q.clone().invert();
  // laudan takapinta: reunan ja keskiosan väliltä, jolloin kahva jää laskusta pois
  kilpi.updateMatrixWorld(true); const V = [], inv = kilpi.matrixWorld.clone().invert(); kilpi.traverse((o) => { if (o.isMesh) { const g = o.geometry.attributes.position; for (let i = 0; i < g.count; i++) V.push(new THREE.Vector3().fromBufferAttribute(g, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv)); } });
  const R = Math.max(...V.map((p) => Math.hypot(p.x, p.y))), taka = Math.min(...V.filter((p) => Math.hypot(p.x, p.y) > R * 0.7).map((p) => p.z)) * K, o = new THREE.Vector3(0, Y, 0); let z = -1;
  for (const p of S) { v.copy(p).sub(o).applyQuaternion(qi); if (Math.hypot(v.x, v.y) < R * K) z = Math.max(z, v.z); }
  const bone = rp.sp3, M = new THREE.Matrix4().compose(o.add(new THREE.Vector3(0, 0, z - taka + 0.006).applyQuaternion(q)), q, new THREE.Vector3(K, K, K));
  M.premultiply(mesh.bindMatrix).premultiply(sk.boneInverses[sk.bones.indexOf(bone)]).decompose(kilpi.position, kilpi.quaternion, kilpi.scale); bone.add(kilpi);
  kilpi.userData.paikat = [kilpi.position.clone(), kilpi.position.clone().add(new THREE.Vector3(0, 0, 0.034 / K).applyQuaternion(kilpi.quaternion).multiplyScalar(kilpi.scale.x))]; return kilpi;   // toinen paikka: pitkän tukan päällä
}

// Olkapään apuluut (_olka_l/_r, tools/pelaaja/glbout.py) kääntyvät puolet olkavarren liikkeestä. Vartalon ja käsivarren
// välinen iho kulkee niiden kautta, joten olkapää säilyttää paksuutensa, kun käsi nousee ylös tai kääntyy eteen.
// Käsi kääntyy lepoasennosta (T-asento) jopa 234° (kirveen ja keihään isku), joten lyhin kierto menisi väärää kautta.
// Suunta valitaan viitekierrosta, joka on maalla tehtyjen liikkeiden keskellä (mitattu; pistetulo aina yli 0,5).
// Uidessa käsi pyörii täyden kierroksen: rajan lähellä (pistetulo alle 0,4) apuluu liukuu puolikkaasta kohti olkavarren
// omaa asentoa, joka on sama kummastakin suunnasta, joten olkapää ei hypähdä.
const OLKA_VIITE = { l: new THREE.Quaternion(-0.088, 0.849, -0.282, 0.437), r: new THREE.Quaternion(-0.344, 0.58, -0.539, 0.504) };
const _oq = new THREE.Quaternion();
function olkaApu(apu, up, viite) {
  if (!apu || !up) return;
  const q0 = apu.quaternion.clone(), q0i = q0.clone().invert();
  apu.updateMatrixWorld = function (force) {
    const q = _oq.multiplyQuaternions(q0i, up.quaternion), d = q.dot(viite), s = d < 0 ? -1 : 1;
    const half = Math.acos(Math.max(-1, Math.min(1, q.w * s))), sn = Math.sin(half);   // kierron puolikas kulma
    if (sn > 1e-4) {
      const osa = 1 - 0.5 * THREE.MathUtils.smoothstep(Math.abs(d), 0, 0.4), k = s * Math.sin(half * osa) / sn;
      q.set(q.x * k, q.y * k, q.z * k, Math.cos(half * osa));
    }
    this.quaternion.multiplyQuaternions(q0, q);
    this.position.copy(up.position);
    THREE.Bone.prototype.updateMatrixWorld.call(this, force);
  };
}

// Pelaajahahmo: luurankoanimaatio (kävely) + proseduraalinen kirveen isku luiden päälle
export function buildRPModel() {
  const model = SkeletonUtils.clone(playerRP.scene);
  model.scale.setScalar(1.07);   // pidempi, noin 1,98 m
  model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  const bone = (suffix) => { let f = null; model.traverse((o) => { if (o.isBone && o.name.endsWith(suffix)) f = o; }); return f; };
  olkaApu(bone('_olka_l'), bone('_upperarm_l'), OLKA_VIITE.l); olkaApu(bone('_olka_r'), bone('_upperarm_r'), OLKA_VIITE.r);
  // Jalkojen luut: lepoasennossa (riggauksen perusasento) jalat ovat suorina lantion levyisessä haara-asennossa
  const legNames = ['_upperleg_l', '_lowerleg_l', '_foot_l', '_ball_l', '_upperleg_r', '_lowerleg_r', '_foot_r', '_ball_r',
    '_upperleg_twist_l', '_lowerleg_twist_l', '_upperleg_twist_r', '_lowerleg_twist_r'];
  const legs = legNames.map(bone).filter(Boolean);
  const legBind = legs.map((b) => b.quaternion.clone());
  // Talleta uintia varten symmetrinen T-asento ennen kävelyklipin ensimmäistä ruutua.
  model.updateMatrixWorld(true);
  const arms = ['_upperarm_l', '_upperarm_r', '_lowerarm_l', '_lowerarm_r'].map(bone);
  const hands = [bone('_hand_l'), bone('_hand_r')];
  const length = (a, b, c) => {
    const [u, v, w] = [a, b, c].map(o => o.getWorldPosition(new THREE.Vector3()));
    return u.distanceTo(v) + v.distanceTo(w);
  };
  const swRig = {
    pose: [], hip: new THREE.Vector3(), hands, root: bone('_root'),
    palms: hands.map(h => h.getWorldQuaternion(new THREE.Quaternion())),
    handBindInv: hands.map(h => h.quaternion.clone().invert()),
    forearmTwist: [bone('_lowerarm_twist_l'), bone('_lowerarm_twist_r')],
    // Nilkan taivutusakseli säären omassa koordinaatistossa, kengän lepoasennosta.
    ankles: [bone('_ball_l'), bone('_ball_r')].map((toe, i) => {
      const foot = legs[i * 4 + 2];
      const shin = foot.position.clone().normalize();
      const sole = toe.position.clone().applyQuaternion(foot.quaternion);
      return { shin, hinge: sole.cross(shin).normalize() };
    }),
    lengths: [0, 4].map(i => length(legs[i], legs[i+1], legs[i+2])),
    forearms: hands.map((h, i) => h.getWorldPosition(new THREE.Vector3()).distanceTo(arms[i+2].getWorldPosition(new THREE.Vector3()))),
    turn(b, ...args) { rotateBoneAboutSide(b, root, ...args); b.updateMatrixWorld(true); },
  };
  swRig.rootPos = swRig.root.position.clone();
  model.traverse(b => {
    if (b.isBone && !/_(eye|jaw|mouth)/.test(b.name)) swRig.pose.push({ bone: b, bind: b.quaternion.clone(), saved: new THREE.Quaternion() });
  });
  const mixer = new THREE.AnimationMixer(model);
  const action = mixer.clipAction(playerRP.clip);
  action.play();
  const dur = playerRP.clip.duration;
  // Jalkojen ja käsien keskiasento kävelysyklin yli: askelta ja käsien heilahdusta suurennetaan liioittelemalla
  // poikkeamaa tästä (raskas, pitkä askel; juoksussa vielä enemmän). Lantion keskikorkeus keinunnan vahvistamiseen.
  const legKind = legNames.filter((n) => bone(n)).map((n) => /twist/.test(n) ? 'twist' : /upperleg/.test(n) ? 'thigh' : /lowerleg/.test(n) ? 'shin' : 'foot');
  const hip = bone('_hip');
  const avg = [...legs, ...arms].map(() => new THREE.Quaternion(0, 0, 0, 0));
  const hipMean = new THREE.Vector3();
  for (let i = 0; i < 48; i++) {
    mixer.setTime(i / 48 * dur);
    [...legs, ...arms].forEach((b, k) => { const q = b.quaternion, m = avg[k], sgn = (m.x * q.x + m.y * q.y + m.z * q.z + m.w * q.w) < 0 && i > 0 ? -1 : 1;
      m.set(m.x + q.x * sgn, m.y + q.y * sgn, m.z + q.z * sgn, m.w + q.w * sgn); });
    if (hip) hipMean.add(hip.position);
  }
  avg.forEach((m) => m.normalize());
  hipMean.multiplyScalar(1 / 48);
  const legMean = avg.slice(0, legs.length), armMean = avg.slice(legs.length);
  // Lepoasento: kävelyn kohta, jossa jalat ovat lähimpänä toisiaan
  const fl = bone('_foot_l'), fr = bone('_foot_r'), a = new THREE.Vector3(), b = new THREE.Vector3();
  let idleT = 0, best = Infinity;
  for (let i = 0; i < 46; i++) {
    const t = i / 46 * dur; mixer.setTime(t); model.updateMatrixWorld(true);
    const dd = fl && fr ? fl.getWorldPosition(a).distanceTo(fr.getWorldPosition(b)) : 0;
    if (dd < best) { best = dd; idleT = t; }
  }
  mixer.setTime(idleT); model.updateMatrixWorld(true);
  // Lepoasento kaikille luille (kävelyn lepokohta, jalat suorina): pysähtyessä koko asento liukuu tähän pehmeästi
  const all = [];
  let legDims = { L1: 0.47, L2: 0.47, H0: 1.0, ank: 0.08 };
  model.traverse((o) => { if (o.isBone) all.push(o); });
  const idleQ = all.map((bb) => bb.quaternion.clone());
  legs.forEach((bb, k) => { idleQ[all.indexOf(bb)] = legBind[k].clone(); });
  // Seisoma-asento leveämmäksi: reidet hieman ulos (paksut reidet koskettivat toisiaan), jalkaterät oikaistaan
  {
    const save = all.map((bb) => bb.quaternion.clone());
    all.forEach((bb, i) => bb.quaternion.copy(idleQ[i]));
    model.updateMatrixWorld(true);
    // jalan mitat käänteiskinematiikkaa varten (seisoma-asennossa jalat suorina, malli maan tasolla)
    {
      const ul = bone('_upperleg_l'), ll = bone('_lowerleg_l'), ft = bone('_foot_l');
      if (ul && ll && ft) {
        const pu = ul.getWorldPosition(new THREE.Vector3()), pl = ll.getWorldPosition(new THREE.Vector3()), pf = ft.getWorldPosition(new THREE.Vector3());
        legDims = { L1: pu.distanceTo(pl), L2: pl.distanceTo(pf), H0: pu.y, ank: pf.y };
      }
    }
    for (const [th, ft, sg] of [['_upperleg_l', '_foot_l', 1], ['_upperleg_r', '_foot_r', -1]]) {
      const t = bone(th), f = bone(ft);
      if (t) rotateBoneAboutSide(t, model, 0.075 * sg, 0, 0, 1);
      if (f) rotateBoneAboutSide(f, model, -0.075 * sg, 0, 0, 1);
    }
    all.forEach((bb, i) => { idleQ[i] = bb.quaternion.clone(); bb.quaternion.copy(save[i]); });
  }
  swRig.walkRoot = swRig.root.position.clone();
  const idleHip = hip ? hip.position.clone() : null;
  // Juoksun luut: [reisi, sääri, jalkaterä] molemmille puolille, olka- ja kyynärvarret, ylin selkänikama
  const runBones = ['_upperleg_l', '_lowerleg_l', '_foot_l', '_upperleg_r', '_lowerleg_r', '_foot_r',
    '_upperarm_l', '_lowerarm_l', '_upperarm_r', '_lowerarm_r', '_spine_03'].map(bone);
  const runBase = runBones.map((bb) => { const li = legs.indexOf(bb); return li >= 0 ? legBind[li].clone() : idleQ[all.indexOf(bb)].clone(); });
  // (Kirves poistettu kädestä: työkalut tehdään uudelleen omana järjestelmänään)
  const root = new THREE.Group();
  const inner = new THREE.Group();
  inner.position.y = 0.9;
  model.position.y = -0.9;
  inner.add(model);
  root.add(inner);
  return { root, inner, rp: { model, swRig, mixer, action, dur, idleT, upR: bone('_upperarm_r'), loR: bone('_lowerarm_r'), head: bone('_head'),
    upL: bone('_upperarm_l'), sp2: bone('_spine_02'), sp3: bone('_spine_03'), neck: bone('_neck'),
    shL: bone('_shoulder_l'), shR: bone('_shoulder_r'), eyeL: bone('_eye_l'), eyeR: bone('_eye_r'), lidL: bone('_eyelid_l'), lidR: bone('_eyelid_r'), loL: bone('_lowerarm_l'), footR: bone('_foot_r'), legs, legBind, legMean, legKind, arms, armMean,
    hip, hipMean, leg: legDims, idleW: 1, runW: 0, all, idleQ, idleHip, runBones, runBase, runPhase: 0, walkRate: 0, bounce: 0, look: { yaw: 0, pitch: 0, ty: 0, tp: 0, next: 0 } } };
}

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _ax = new THREE.Vector3(), _v3 = new THREE.Vector3();
const _m4 = new THREE.Matrix4(), _m4b = new THREE.Matrix4(), _red = new THREE.Color(0x8a0a10);
// Kierretään luuta hahmon omaan sivuttaisakseliin nähden (riippumatta riggauksen luukohtaisista akseleista)
function rotateBoneAboutSide(boneObj, rootObj, angle, ax = 1, ay = 0, az = 0) {
  rootObj.getWorldQuaternion(_q);
  _ax.set(ax, ay, az).applyQuaternion(_q);
  boneObj.parent.getWorldQuaternion(_q2);
  const qWorld = new THREE.Quaternion().setFromAxisAngle(_ax, angle);
  const qLocal = _q2.clone().invert().multiply(qWorld).multiply(_q2);
  boneObj.quaternion.premultiply(qLocal);
}

// Juoksusykli (vaihe 0..1 = kaksi askelta, vasen jalka; oikea puolen syklin jäljessä). Kulmat radiaaneina hahmon
// sivuttaisakselin ympäri: negatiivinen = eteen. 0 = kantaisku, 0-0,35 tukivaihe, 0,35 ponnistus, sitten lentovaihe
// ja jalan heilautus eteen polvi korkealla. Jalkaterän kulma annetaan maahan nähden (kantapää alas iskussa, varvas ponnistuksessa).
const RUN_THIGH = [[0, -0.55], [0.15, -0.1], [0.35, 0.45], [0.5, 0.15], [0.65, -0.45], [0.85, -0.9]];
const RUN_KNEE = [[0, 0.25], [0.15, 0.62], [0.35, 0.4], [0.5, 1.45], [0.65, 1.9], [0.85, 0.95]];
// Nilkka sääreen nähden (+ = varpaat alas, 0 = jalkaterä kohtisuorassa sääreen). Ennen jalkaterän kulma annettiin
// maahan nähden, jolloin heilahduksessa (sääri vaakana takana) varpaat vääntyivät ~50° kohti säärtä (mahdoton nilkka).
// Kantaisku lähes neutraali, tukivaiheessa jalkaterä maassa (sääri kallistuu yli), ponnistuksessa varpaat ojentuvat,
// heilahduksessa rento ja ennen maahantuloa neutraali.
const RUN_ANKLE = [[0, 0.1], [0.15, -0.5], [0.28, -0.35], [0.4, 0.45], [0.5, 0.35], [0.65, 0.15], [0.8, 0], [0.92, -0.05]];
const clampA = (x, m) => (x < -m ? -m : x > m ? m : x);
let EYELID = 0.6;   // luomen sulkeutumiskulma (rad)
export const setEyelid = (v) => { EYELID = v; };
const sstep01 = (x) => { const k = x < 0 ? 0 : x > 1 ? 1 : x; return k * k * (3 - 2 * k); };
function keyAt(keys, t) {   // avainkohdat [aika, arvo], pehmeä siirtymä välillä
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [t0, a] = keys[i - 1], [t1, b] = keys[i]; return a + (b - a) * sstep01((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
function cyc(keys, p) {   // jaksollinen Catmull-Rom: sulava liike ilman pysähdyksiä avainkohdissa
  const n = keys.length;
  let i = n - 1;
  for (let k = 0; k < n; k++) if (keys[k][0] <= p) i = k;
  const j = (i + 1) % n, t0 = keys[i][0], t1 = j === 0 ? 1 : keys[j][0];
  const t = (p - t0 + (p < t0 ? 1 : 0)) / ((t1 - t0 + 1) % 1 || 1);
  const a = keys[(i - 1 + n) % n][1], b = keys[i][1], c = keys[j][1], d = keys[(j + 1) % n][1];
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
}

// Juoksuasento: jalat ja kädet rakennetaan lepoasennosta proseduraalisesti ja sekoitetaan kävelyyn painolla w
function applyRun(rp, root, w, ph) {
  const B = rp.runBones, walkQ = B.map((b) => b && b.quaternion.clone());
  const rot = (i, ang, ax = 1, ay = 0, az = 0) => { if (B[i]) rotateBoneAboutSide(B[i], root, ang, ax, ay, az); };
  const reset = (i) => { if (B[i]) B[i].quaternion.copy(rp.runBase[i]); };
  for (let side = 0; side < 2; side++) {
    const p = (ph + side * 0.5) % 1, o = side * 3;
    const th = cyc(RUN_THIGH, p), kn = cyc(RUN_KNEE, p), ft = cyc(RUN_ANKLE, p);
    reset(o); rot(o, th); reset(o + 1); rot(o + 1, kn); reset(o + 2); rot(o + 2, ft);
  }
  // Kädet: vastakkain jalkojen kanssa, kyynärpäät koukussa, lähellä kylkiä; eteen tullessa koukistuu lisää (vauhdin otto)
  for (let side = 0; side < 2; side++) {
    const sg = side === 0 ? 1 : -1, o = 6 + side * 2;
    const c = Math.cos(2 * Math.PI * (ph + side * 0.5 - 0.85));
    const arm = 0.85 * Math.sign(c) * Math.pow(Math.abs(c), 0.6);         // + = taakse; terävä, nopea heilahdus ääripäiden välillä
    const fwd = Math.pow(Math.max(0, -Math.cos(2 * Math.PI * (ph + side * 0.5 - 0.895))), 1.3);   // kyynärvarsi seuraa olkavartta pienellä viiveellä
    reset(o); rot(o, (0.1 - 0.12 * fwd) * sg, 0, 0, 1); rot(o, arm + 0.12);   // lähellä kylkiä, eteen tullessa kohti keskilinjaa
    reset(o + 1); rot(o + 1, -1.35 - 0.4 * fwd);
  }
  if (B[10]) { B[10].quaternion.copy(walkQ[10]); rot(10, 0.18 * Math.cos(2 * Math.PI * (ph - 0.86)), 0, 1, 0); }   // hartiat kiertyvät lantiota vastaan
  B.forEach((b, i) => { if (b) { const r = b.quaternion.clone(); b.quaternion.copy(walkQ[i]).slerp(r, w); } });
  // Pystyliike: matalimmillaan tukivaiheen keskellä, korkeimmillaan lentovaiheessa (molemmat jalat ilmassa)
  rp.bounce = -0.02 + 0.04 * Math.cos(4 * Math.PI * (ph - 0.43));
}

// Vapaa asento juoksun luille (jalkaterän kulma maahan nähden = sääri (reisi + polvi) + nilkka; + = varpaat alas): P = { leg: [[reisi, polvi, jalkaterä maahan nähden] x2], arm: [[sivulle, eteen(-), kyynärpää] x2],
// spine }; sekoitetaan nykyiseen asentoon painolla w. Jalat ja kädet rakennetaan lepoasennosta.
const AB_AXIS = [0, 0, 1];
const GUARD_HOLD = 0.3;   // s: nyrkkeilyasento pysyy iskun jälkeen vain hetken ja häipyy sitten
const STANCE_AB = 0.12, STANCE_DIP = 0.06;
const FIGHT_DIP = 0.04;   // lyödessä (nyrkit ja kirves): jalat hieman haarassa ja polvet joustossa   // suojan haara-asento: reiden sivukulma (rad) ja polvijousto (m)
function applyPose(rp, root, w, P) {
  const B = rp.runBones, cur = B.map((b) => b && b.quaternion.clone());
  const rot = (i, ang, ax = 1, ay = 0, az = 0) => { if (B[i]) rotateBoneAboutSide(B[i], root, ang, ax, ay, az); };
  const reset = (i) => { if (B[i]) B[i].quaternion.copy(rp.runBase[i]); };
  for (let side = 0; side < 2; side++) {
    const [th, kn, fa, lab] = P.leg[side], o = side * 3;
    reset(o);
    if (lab) { const ax = P.abAxis || AB_AXIS; rot(o, lab * (side === 0 ? 1 : -1), ax[0], ax[1], ax[2]); }   // reisi sivulle (uinnin potku)
    rot(o, th); reset(o + 1); rot(o + 1, kn); reset(o + 2); rot(o + 2, fa - th - kn);
  }
  for (let side = 0; side < 2 && P.arm; side++) {
    const [ab, fw, el, elIn] = P.arm[side], sg = side === 0 ? 1 : -1, o = 6 + side * 2;
    const ax = P.abAxis || AB_AXIS;
    reset(o); rot(o, ab * sg, ax[0], ax[1], ax[2]); rot(o, fw); reset(o + 1); rot(o + 1, el);
    if (elIn) rot(o + 1, elIn * sg, ax[0], ax[1], ax[2]);   // kyynärvarsi kääntyy sisäänpäin rintakehän tasossa (uinnin sisävetö)
  }
  if (B[10]) { B[10].quaternion.copy(cur[10]); rot(10, P.spine || 0); }
  B.forEach((b, i) => { if (b) { const r = b.quaternion.clone(); b.quaternion.copy(cur[i]).slerp(r, w); } });
}
function mixPose(a, b, t) {
  const m = (x, y) => Array.isArray(x) ? x.map((v, i) => m(v, y[i])) : x + (y - x) * t;
  return { leg: m(a.leg, b.leg), arm: m(a.arm, b.arm), spine: m(a.spine, b.spine) };
}
// Hyppy: jalat yhdessä, toinen polvi nousee hieman enemmän (vuorotellen), kädet ylös eteen; laskeutuessa jalat
// ojentuvat alas kohti maata ja kädet levenevät tasapainoksi; alastulossa polvet joustavat ja selkä taipuu eteen.
const JUMP_RISE = { leg: [[-0.85, 1.55, 0.85], [-0.5, 1.05, 0.7]], arm: [[0.18, -1.35, -0.65], [0.18, -1.35, -0.65]], spine: 0.04 };
const JUMP_FALL = { leg: [[-0.38, 0.6, 0.32], [-0.25, 0.42, 0.27]], arm: [[0.42, -0.75, -0.5], [0.42, -0.75, -0.5]], spine: 0.1 };
// Ponnistus: kyykky ennen hyppyä (kädet heilahtavat taakse, selkä painuu eteen) ja irtoaminen (jalat ojentuvat
// suoriksi, nilkat ponnistavat, kädet nousevat voimalla ylös)
const JUMP_PREP = { leg: [[-0.95, 1.65, 0.05], [-0.95, 1.65, 0.05]], arm: [[0.2, 0.75, -0.35], [0.2, 0.75, -0.35]], spine: 0.42 };
const JUMP_TAKEOFF = { leg: [[0.12, 0.12, 0.84], [0.02, 0.2, 0.82]], arm: [[0.14, -1.7, -0.5], [0.14, -1.7, -0.5]], spine: -0.08 };
const JUMP_PREP_T = 0.22, JUMP_PUSH_T = 0.2, JUMP_DIP = 0.3;   // kyykky, ponnistus (lantio nousee kiihtyen), kyykyn syvyys
// Juoksuloikka: ei pysähdytä kyykkyyn, vaan ponnistetaan askeleesta. Etujalan polvi nousee, takajalka ojentuu taakse,
// kädet vastakkain kuin juostessa (loikka keskellä juoksua, ei tasajalkaa).
const RUN_JUMP_T = 0.12, RUN_JUMP_DIP = 0.1;
// Harppaus juoksusta (ensimmäinen jalka = etujalka, käsi vastakkain): asento [reisi, polvi, jalkaterä], [sivulle, eteen(-), kyynärpää]
// 1. ponnistus: takajalka ojentuu suoraksi taakse varpaat ojossa, etupolvi nousee korkealle, vastakkainen käsi lyö
//    eteen-ylös ja toinen heilahtaa kauas taakse, vartalo nojaa eteen
const LEAP = { leg: [[-1.45, 1.75, 0.4], [0.8, 0.05, 1.45]], arm: [[0.25, 1.05, -0.45], [0.2, -1.95, -0.75]], spine: 0.24 };
// 2. lento: iso haara-asento, etujalka avautuu eteen, takajalan kantapää nousee kohti pakaraa
const LEAP_SPLIT = { leg: [[-1.2, 0.55, -0.5], [0.6, 1.55, 2.45]], arm: [[0.45, 0.75, -0.55], [0.4, -1.55, -0.8]], spine: 0.17 };
// 3. kurotus: etujalka ojentuu kohti maata, takapolvi heilahtaa koukussa eteen alle, kädet kääntyvät
const LEAP_REACH = { leg: [[-0.8, 0.22, -0.63], [-0.1, 1.95, 2.1]], arm: [[0.4, 0.2, -0.8], [0.4, -0.7, -0.9]], spine: 0.12 };
// 4. alastulo = juoksusyklin vaihe 0 (etujalka maahan, takajalka koukussa tulossa eteen), josta juoksu jatkuu suoraan
// (kädet täsmälleen juoksusyklin vaiheen 0 asennossa: etujalan puoleinen käsi takana, toinen edessä)
const LEAP_LAND = { leg: [[-0.55, 0.25, -0.2], [0.15, 1.45, 1.95]], arm: [[0.1, 0.52, -1.35], [0.04, -0.72, -1.55]], spine: 0.1 };
// Hiipiminen (vaaniva kyykkykävely, vrt. "fox walk" ja animaatioiden hiiviskelysykli): lantio matalalla ja polvet
// syvästi koukussa koko ajan (eivät koskaan suoristu), vartalo taittuu vyötäröltä eteen mutta pää on pystyssä ja
// katse eteenpäin. Tukijalka pysyy paikallaan maassa (jalkaterän paikka lasketaan, kulmat käänteiskinematiikalla).
// Askeleessa jalka nousee nopeasti ja polvi korkealle, mutta laskeutuu hitaasti ja varovasti päkiä edellä.
// Kädet koukussa vyötärön korkeudella hieman edessä ja sivuilla (tasapaino), liikkuvat vain vähän.
const SNEAK_DIP = 0.27, SNEAK_STRIDE = 0.74, SNEAK_DUTY = 0.64, SNEAK_LIFT = 0.2;   // m, m, tukivaiheen osuus, m
const SNEAK_LEAN = 0.42;   // rad: koko vartalo kallistuu lantiosta eteen (jalkojen kulmat lasketaan maailmassa ja kompensoidaan)
const SNEAK_CYCLE = SNEAK_STRIDE / SNEAK_DUTY;                                       // m kuljettu / kierros
// jalkaterän paikka lantion suhteen -> [reisi, polvi] (sagittaalitasossa)
function legIK(L, z, y, hipH) {
  const dz = z, dy = hipH - (L.ank + y), D = Math.min(L.L1 + L.L2 - 1e-3, Math.hypot(dz, dy));
  const a = Math.atan2(dz, dy);
  const b = Math.acos(Math.max(-1, Math.min(1, (L.L1 * L.L1 + D * D - L.L2 * L.L2) / (2 * L.L1 * D))));
  const k = Math.acos(Math.max(-1, Math.min(1, (L.L1 * L.L1 + L.L2 * L.L2 - D * D) / (2 * L.L1 * L.L2))));
  return [-(a + b), Math.PI - k];
}
function sneakPose(ph, amp, L, dip, lean = SNEAK_LEAN) {
  const hipH = L.H0 - dip;
  const leg = [0, 1].map((sd) => {
    const p = (ph + sd * 0.5) % 1, S = SNEAK_STRIDE * amp;
    let z, y, fa;
    if (p < SNEAK_DUTY) {                                 // tukivaihe: jalka paikallaan maassa, lantio kulkee yli
      const u = p / SNEAK_DUTY;
      z = S * (0.5 - u); y = 0;
      fa = u < 0.12 ? 0.3 * (1 - u / 0.12) : u > 0.8 ? 0.45 * (u - 0.8) / 0.2 : 0;   // päkiältä kantapäälle, lopussa kanta nousee
    } else {                                              // heilahdus: nopea nosto, hidas varovainen lasku
      const u = (p - SNEAK_DUTY) / (1 - SNEAK_DUTY);
      const e = 1 - Math.pow(1 - u, 2.2);
      z = S * (e - 0.5);
      y = SNEAK_LIFT * amp * (u < 0.3 ? Math.sin(Math.PI / 2 * u / 0.3) : Math.pow(Math.cos(Math.PI / 2 * (u - 0.3) / 0.7), 1.6));
      fa = 0.45 - 0.15 * u;                               // varpaat alaspäin, päkiä koskettaa ensin
    }
    const [th, kn] = legIK(L, z + 0.04, y, hipH);
    return [th - lean, kn, fa - lean];   // kallistettu vartalo: kulmat lantion kannassa
  });
  const arm = [0, 1].map((sd) => {
    const c = Math.sin(2 * Math.PI * (ph + sd * 0.5));
    return [0.32, -0.42 + 0.1 * c * amp, -1.2];
  });
  return { leg, arm, spine: 0.14 };
}
// Polviseisonta (hiipiessä paikallaan): takajalan polvi maassa, reisi lähes pystyssä ja sääri taakse hieman nousten,
// varpaat koukussa maata vasten; etujalka edessä jalkaterä maassa (käänteiskinematiikalla). Vartalo lähes
// pystyssä, etupuolen kyynärvarsi lepää polven päällä, toinen käsi reidellä. Katse eteen.
const KNEEL_LEAN = 0.12;
function kneelDip(L) { return L.H0 - (L.L1 * Math.cos(0.08) + 0.075); }   // polven keskikohta ~7,5 cm maasta
function kneelPose(L, lean, side = 0) {
  const hipH = L.H0 - kneelDip(L);
  const [th, kn] = legIK(L, 0.44, 0, hipH);
  const P = {
    leg: [[th - lean, kn, -lean], [0.08 - lean, 1.8, 0.7 - lean]],
    arm: [[0.1, -0.8, -0.6], [0.14, -0.25, -0.55]], spine: 0.1,
  };
  if (side) { P.leg.reverse(); P.arm.reverse(); }   // vasen polvi maassa (peilikuva)
  return P;
}
// Uinti: src/swim.js (radat ja käänteiskinematiikka)
// Putoaminen: korkeammalta pudotessa kädet huitovat ja jalat polkevat (yritys tulla alas jaloilleen);
// todella korkealta raajat sekoilevat ja vartalo alkaa pyöriä
function fallPose(t, chaos) {
  const arm = [0, 1].map((sd) => {
    const s = sd * Math.PI;
    return chaos ? [1.15 + 0.5 * Math.sin(6.3 * t + sd * 1.7), -1.5 + 1.6 * Math.sin(11 * t + sd * 2.1), -0.4 - 0.5 * Math.max(0, Math.sin(7.7 * t + sd))]
      : [0.85 + 0.25 * Math.sin(6.5 * t + s), -1.25 + 1.05 * Math.sin(9 * t + s), -0.45];
  });
  const leg = [0, 1].map((sd) => {
    const s = sd * Math.PI;
    const L = chaos ? [-0.6 + 0.9 * Math.sin(8.7 * t + sd * 2.6), 0.8 + 0.7 * Math.sin(5.1 * t + sd)]
      : [-0.45 + 0.45 * Math.sin(7 * t + s), 0.65 + 0.4 * Math.sin(7 * t + s + 1)];
    return [L[0], L[1], L[0] + L[1] + 0.2 + 0.25 * Math.sin(6 * t + sd)];   // nilkka rento sääreen nähden
  });
  return { leg, arm, spine: chaos ? 0.15 * Math.sin(4.3 * t) : 0.08 };
}
const LIE = { leg: [[-0.25, 0.35, 0.3], [-0.08, 0.15, 0.3]], arm: [[1.2, -0.25, -0.35], [0.95, -0.45, -0.5]], spine: 0 };
const FALL_FLAIL = 2.8, FALL_TUMBLE = 13;   // m: tästä korkeudesta huitominen, tästä sekoilu ja pyöriminen + maahan tömähdys
const KNOCK_LIE = 1.3, KNOCK_UP = 0.75;     // s maassa makaamista ja ylösnousua
const HEAD_OFF = 0.35;                       // tappavassa pudotuksessa pää irtoaa joka ~kolmannella kerralla
const RAG_AFTER = 0.7;                       // s huitomista ennen kuin pitkä pudotus muuttuu ragdolliksi
const LEAP_KEYS = [[0, LEAP], [0.3, LEAP_SPLIT], [0.72, LEAP_REACH], [1, LEAP_LAND]];
// Loikan asento hetkellä p (0-1): yhtenäinen käyrä kaikkien avainasentojen läpi, joten liike ei pysähdy välivaiheisiin.
// Kaltevuudet rajataan (monotoninen kuutiokäyrä), jotta nivelet eivät mene avainasentojen yli.
const LEAP_CURVES = (() => { const flat = (P) => [P.leg, P.arm, P.spine].flat(3), Y = LEAP_KEYS.map(([, P]) => flat(P)), X = LEAP_KEYS.map(([t]) => t), n = X.length;
  return Y[0].map((_, c) => { const y = Y.map((a) => a[c]), d = y.slice(1).map((v, i) => (v - y[i]) / (X[i + 1] - X[i])); const m = y.map((_, i) => (i === 0 ? d[0] * 0.6 : i === n - 1 ? d[n - 2] * 0.8 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]))); return { y, m }; }); })();
function leapPose(p) {
  let k = 0; while (k < LEAP_KEYS.length - 2 && p > LEAP_KEYS[k + 1][0]) k++;
  const h = LEAP_KEYS[k + 1][0] - LEAP_KEYS[k][0], u = (p - LEAP_KEYS[k][0]) / h, u2 = u * u, u3 = u2 * u;
  const v = LEAP_CURVES.map(({ y, m }) => (2 * u3 - 3 * u2 + 1) * y[k] + (u3 - 2 * u2 + u) * h * m[k] + (3 * u2 - 2 * u3) * y[k + 1] + (u3 - u2) * h * m[k + 1]);
  return { leg: [v.slice(0, 3), v.slice(3, 6)], arm: [v.slice(6, 9), v.slice(9, 12)], spine: v[12] };
}
const LEAP_FLIGHT = 0.66;   // s, loikan lentoaika (4,6 m/s ylös, painovoima 12/20)
const ROCK_STEP = { up: 0.35, slope: 1.0, small: 0.5 };   // askel kiven loivalle osalle (m), suurin kävelykaltevuus, matala kivi   // s kyykyssä ennen irtoamista
const LAND = { leg: [[-0.75, 1.35, 0], [-0.75, 1.35, 0]], arm: [[0.3, -0.45, -0.6], [0.3, -0.45, -0.6]], spine: 0.32 };

export class Player {
  constructor(scene, world) {
    this.world = world;
    this.model = playerRP ? buildRPModel() : playerModel ? buildBlenderModel() : buildModel();
    this.rpTime = this.model.rp ? this.model.rp.idleT : 0;
    scene.add(this.model.root);
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.facing = 0;
    this.onGround = false;
    this.swimming = false;
    this.maxHp = 100; this.hp = 100;
    this.maxSt = 100; this.stamina = 100;
    this.stDelay = 0;
    this.lastHurt = 99;
    this.swingT = -1;
    this.hitDone = false;
    this.walkPhase = 0;
    this.jumpPrep = -1;
    this.time = 0;
    this.alive = true;
  }

  setSneak(v) {
    this.sneak = v;
    document.body.classList.toggle('sneaking', v);
  }

  // Ragdoll: kuollessa ja todella korkealta pudotessa (huitomisen jälkeen) hahmo muuttuu veltoksi nukeksi
  startRagdoll(omega) {
    const m = this.model;
    if (!m.rp || this.rag) return;
    m.root.updateMatrixWorld(true);
    const fw = new THREE.Vector3(0, 0, 1).applyQuaternion(m.inner.getWorldQuaternion(new THREE.Quaternion()));
    this.rag = new Ragdoll(m.rp.model, { terrain: this.world.ground, waterLevel: this.world.caves.inside ? -Infinity : WATER_LEVEL, vel: this.vel.clone(), omega, forward: fw });
    if (this.sneak) this.setSneak(false);
    this.jumpPrep = -1; this.knockT = 0; this.getup = null;
  }

  ragdollTick(dt, game) {
    const R = this.rag, m = this.model;
    if (!R) return;
    R.step(dt);
    // isku maahan: sama pudotusvahinko kuin jaloilleen tullessa
    if (R.groundT > 0 && !R.hitDone) {
      R.hitDone = true;
      if (R.hitV < -17) {
        const was = this.hp;
        this.damage((-R.hitV - 17) * 5, game);   // nuken isku on kovempi kuin jaloilleen tullessa (tappava noin 27 m:stä)
        if (was > 0 && this.hp <= 0) this.splat(game);
      }
    }
    // irronneen pään paikka ja kaulasta suihkuava veri
    if (this.headObj && R.headOff) {
      const hb = this.headObj.bone, I = R.idx;
      this.headObj.root.updateMatrixWorld(true);
      _m4.compose(R.x[I.head], R.byName.head.T, _v3.setScalar(this.headObj.s));
      _m4.premultiply(_m4b.copy(this.headObj.root.matrixWorld).invert());
      _m4.decompose(hb.position, hb.quaternion, hb.scale);
      // muun vartalon kutistuspiste pään sisään (muuten kaulan sekapainotetut verteksit venyivät kauas)
      const top = this.headObj.top; top.parent.updateWorldMatrix(true, false);
      top.position.copy(top.parent.worldToLocal(_v3.copy(R.x[I.head])));   // vanhemman (armatuurin) koordinaatistossa
      const hx = R.x[I.head];
      if (!this.headObj.landed && hx.y < this.world.ground.height(hx.x, hx.z) + 0.16) { this.headObj.landed = true; game.gore?.decal(hx.x, hx.z, 0.4); }   // pää mätkähtää maahan
      if (R.t - this.headObj.t0 < 3.5 && game.particles) {
        const nk = R.x[I.neck], dir = _v3.subVectors(nk, R.x[I.spine_03]).normalize().multiplyScalar(4.5);
        game.particles.emit(nk.x, nk.y, nk.z, 5, 0x9a0812, { speed: 0.8, up: 1, grav: -14, life: 0.7, spread: 0.05, glow: 0.85, vel: [dir.x, dir.y, dir.z] });
      }
    }
    const pv = R.pelvis, g = this.world.ground.height(pv.x, pv.z);
    this.pos.set(pv.x, Math.max(g, pv.y - 0.95), pv.z); this.vel.set(0, 0, 0); this.visY = this.pos.y;
    m.root.position.copy(this.pos); m.root.updateMatrixWorld(true);
    R.apply();
    if (R.headOff && R.byName.head) { R.byName.head.bone.scale.setScalar(1e-3); }   // pää on irti: ruumiista jää vain kaulan tynkä
    // elossa: maassa makaamisen jälkeen ylös
    if (this.alive && R.groundT > 1.3 && (R.restT > 0.3 || R.groundT > 3.5)) this.endRagdoll(true);
  }

  // Tappava pudotus: raajat vääntyvät myttyyn, veri räjähtää, sisälmyksiä lentää ja välillä pää irtoaa
  splat(game) {
    const R = this.rag, m = this.model;
    this.splatted = true;
    R.break();
    game.gore?.splat(R.pelvis, game);
    game.sfx?.splat?.();
    // verinen ukko
    this.tinted = [];
    m.rp.model.traverse((o) => { if (o.isMesh && o.material) for (const mt of [].concat(o.material)) if (mt.color && !this.tinted.some((t) => t[0] === mt)) { this.tinted.push([mt, mt.color.clone()]); mt.color.lerp(_red, 0.5); } });
    if (Math.random() < HEAD_OFF) this.cutHead(game);
  }

  cutHead(game) {
    const R = this.rag, m = this.model;
    R.detachHead();
    // irtopää: kopio hahmosta, josta näkyy vain pää (muut luut kutistettu pisteeksi), pään luu suoraan kopion juureen
    const c = SkeletonUtils.clone(m.rp.model);
    let head = null, top = null;
    c.traverse((o) => { if (o.isBone && /_head$/.test(o.name)) head = o; if (o.isBone && !top) top = o; });
    if (!head || !top) return;
    const root = new THREE.Group(); root.add(c); game.scene.add(root);
    c.position.set(0, 0, 0); c.updateMatrixWorld(true);
    c.add(head);   // irti kaulasta
    top.scale.setScalar(1e-4);
    c.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; } });
    // luun todellinen maailmamittakaava (riggauksen armatuurilla on oma mittakaavansa)
    const ws = R.byName.head.bone.getWorldScale(new THREE.Vector3()).x;
    this.headObj = { root: c, bone: head, top, s: ws, t0: R.t };
    game.gore?.items.push({ obj: root, t: -20, kind: 'head', bone: head, s0: head.scale.x });
  }

  endRagdoll(getUp) {
    const R = this.rag, m = this.model, rp = m.rp;
    if (!R) return;
    this.rag = null; rp.spin = null; rp.lie0 = null; rp.fallW = 0; rp.airW = 0; rp.fallT = 0;
    this.fallMode = 0; this.jumped = false; this.vel.set(0, 0, 0);
    m.inner.rotation.set(0, 0, 0); m.inner.position.y = 0.9;
    if (this.tinted) { for (const [mt, col] of this.tinted) mt.color.copy(col); this.tinted = null; }
    this.headObj = null; this.splatted = false;
    if (!getUp) { R.restore(); this.getup = null; return; }
    // Ylösnousu: hahmo kääntyy niin, että nousu on lyhin kierto makuuasennosta pystyyn (selältä noustaan jalkojen
    // suuntaan, mahalta pään suuntaan); asento liukuu ragdollin asennosta kyykyn kautta seisomaan.
    const hipE = R.byName.hip, hipW = hipE.T.clone(), hipP = R.pelvis.clone();
    const I = R.idx, up = new THREE.Vector3().subVectors(R.x[I.neck], R.x[I.hip]).normalize();
    const fw = R.fwLocal[0].clone().applyQuaternion(hipE.D.clone().multiply(R.F0[0]));
    fw.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(0, 1, 0)));
    this.facing = Math.atan2(fw.x, fw.z);
    m.root.rotation.y = this.facing; m.root.position.copy(this.pos); m.root.updateMatrixWorld(true);
    const hip = hipE.bone;
    hip.parent.updateWorldMatrix(true, false);
    hip.quaternion.copy(hip.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(hipW));
    hip.position.copy(hip.parent.worldToLocal(hipP));
    this.getup = { t: 0, dur: 1.15, q: R.drive.map((e) => [e.bone, e.bone.quaternion.clone()]), hp: hip.position.clone(), hip };
    this.knockT = this.knockDur = this.getup.dur; this.onGround = true;
  }

  // Laverilla (uni.js): L.s = 0 seisoo, 1 istuu, 2 makaa. Muu animaatio odottaa; asento rakennetaan lepoasennosta.
  lepoAlku(S, sivu) {
    const m = this.model, rp = m.rp; if (!rp) return;
    m.root.updateMatrixWorld(true);
    const B = rp.runBones, h = B[0].getWorldPosition(new THREE.Vector3()).add(B[3].getWorldPosition(_v3)).multiplyScalar(0.5), dx = h.x - S.x, dz = h.z - S.z, c = Math.cos(S.r), s = Math.sin(S.r);
    this.lepo = { S, rot: S.r, sivu, s: 0, silma: 0, t: 0, u0: dx * c - dz * s, v0: dx * s + dz * c, h0: h.y - S.y, q: rp.all.map((b) => b.quaternion.clone()), hp: rp.hip.position.clone() };
    this.vel.set(0, 0, 0); this.moving = false;
  }
  lepoTick(dt) {
    const L = this.lepo, m = this.model, rp = m.rp, S = L.S, B = rp.runBones, A = lepoAsento(L, rp.leg, legIK), c = Math.cos(L.rot), s = Math.sin(L.rot);
    L.t += dt; const e = sstep01(L.t / 0.35), hengitys = Math.sin(L.t * 1.75) * Math.min(1, L.t);
    rp.all.forEach((b, i) => b.quaternion.copy(rp.idleQ[i])); rp.hip.position.copy(rp.idleHip);
    m.root.rotation.y = this.facing = A.yaw; m.inner.rotation.set(A.kallistus, 0, 0); m.inner.position.y = 0.9; m.root.updateMatrixWorld(true);
    applyPose(rp, m.root, 1, A.P); rp.sp3?.updateMatrixWorld(true);
    if (rp.sp3) rotateBoneAboutSide(rp.sp3, m.root, -0.025 * hengitys);
    if (rp.loL && A.sisaan) { rp.loL.parent.updateWorldMatrix(true, false); rotateBoneAboutSide(rp.loL, m.root, -A.sisaan, ...A.pitkin); }   // vasen käsi vatsan päälle
    for (const b of [rp.neck, rp.head]) if (b) { b.parent.updateWorldMatrix(true, false); rotateBoneAboutSide(b, m.root, A.ni * 0.5 + 0.008 * hengitys); }
    for (const b of [rp.lidL, rp.lidR]) if (b) { b.parent.updateWorldMatrix(true, false); rotateBoneAboutSide(b, m.root, L.silma * EYELID * 1.7); }
    if (e < 1) { rp.all.forEach((b, i) => { _q.copy(b.quaternion); b.quaternion.copy(L.q[i]).slerp(_q, e); }); rp.hip.position.lerpVectors(L.hp, _v3.copy(rp.hip.position), e); }
    m.root.updateMatrixWorld(true);
    const h = B[0].getWorldPosition(new THREE.Vector3()).add(B[3].getWorldPosition(_v3)).multiplyScalar(0.5);
    m.root.position.x += S.x + A.u * c + A.v * s - h.x; m.root.position.y += S.y + A.h - h.y; m.root.position.z += S.z - A.u * s + A.v * c - h.z;
    m.root.updateMatrixWorld(true);
  }
  // jaloillaan taas: tavallinen animaatio jatkaa laverin asennosta
  lepoLoppu() {
    if (!this.lepo) return; this.lepo = null;
    const m = this.model, rp = m.rp, hip = rp.hip, w = hip.getWorldPosition(new THREE.Vector3()), q = hip.getWorldQuaternion(new THREE.Quaternion());
    m.inner.rotation.set(0, 0, 0); m.inner.position.y = 0.9; m.root.position.copy(this.pos); this.visY = this.pos.y; m.root.updateMatrixWorld(true);
    hip.quaternion.copy(hip.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q)); hip.position.copy(hip.parent.worldToLocal(w));
    this.getup = { t: 0, dur: 0.45, q: rp.all.map((b) => [b, b.quaternion.clone()]), hp: hip.position.clone(), hip }; this.onGround = true;
  }

  // Vasaran isku kohti pistettä; onHit kutsutaan osumahetkellä. Nopea uusi isku jatkaa edellisen asennosta.
  startHammer(x, y, z, onHit) {
    const o = this.hammer, p = this.pos;
    if (o && !o.hit) { o.hit = true; o.onHit(); }
    const q = this.hammer ? hammerPhase(o) : null, d = Math.hypot(x - p.x, z - p.z);
    const pitch = Math.atan2(y - (p.y + 1.45), Math.max(0.8, d)) + 0.42;
    this.hammer = { t: 0, hit: false, onHit, dir: d > 0.3 ? Math.atan2(x - p.x, z - p.z) : this.facing, pitch: Math.max(-0.2, Math.min(0.75, pitch)), from: q?.P, w0: q?.w || 0, b0: q?.body || 0 };
  }

  startPunch(fx, fz, game) {
    const cost = PUNCH_ST * this.weak();
    if (this.stamina < cost) return;
    this.punch = { t: 0, side: this.leftBusy || Math.random() < 0.5 ? 1 : 0, hit: false };   // kumpi käsi iskee: 50/50
    this.stamina -= cost; this.stDelay = 0.6; this.fightT = PUNCH_T / PUNCH_RATE + GUARD_HOLD; this.atkQ = -9;
    this.tahtaa(game, Math.atan2(fx, fz), WEAPONS._nyrkki.reach);
    if (this.sneak) this.setSneak(false);
    game.sfx.huitaisuNyrkki();
  }

  // Lyönnin suunta: kamera tai tähtäysavun kohde (tahtays.js)
  tahtaa(game, dir, reach) { const K = this.maali = A.tahtaysapu ? kohde(game, this.pos, dir, reach) : null; this.swingDir = K ? K.dir : dir; this.camDir = dir; return K; }
  // Isku päästää irti suojaan tai väistöön: noston voi perua kokonaan (kestävyys takaisin), osuman jälkeen palautus menee nopeasti ohi.
  // Animaatio jatkuu samaa reittiä taakse tai eteen, joten kädet eivät hyppää.
  get irrotettavissa() { return this.swingT < 0 || this.hitDone || !!this.irti || this.swingT < PERU_T; }
  irrota() {
    if (this.swingT < 0 || this.irti) return;
    if (this.hitDone) this.irti = 'eteen'; else { this.irti = 'taakse'; this.stamina = Math.min(this.maxSt, this.stamina + (this.swingCost || 0)); this.torchLast = -9; }
  }

  // Sarja ja huti (ohjeet 324 ja 422). combo = perättäiset osumat (nuijan valtti); huti katkaisee sarjan, horjauttaa ja vie lisää kestävyyttä.
  struck(res, W, dir) {
    if (res === 'osuma') { this.sarja = (this.sarja || 0) + 1; this.sarjaT = this.time + (W.t || 0.6) + 0.45; if (this.sarja >= 3) { this.sarja = 0; this.tauko = this.time + (W.t || 0.6) * 0.42 + 0.5; } }
    if (res === 'osuma' && this.heikkoOsuma) { this.heikkoOsuma = false; this.stamina = Math.max(0, this.stamina - (W.st || PUNCH_ST) * 0.5); }   // valmiina oleva vihollinen: isku kimpoaa ja väsyttää, aukkoon osuva ei (ohje 429)
    if (res === 'osuma') { this.kiinni = 0.07 * Math.min(1.2, (W.paino || 0) / 36); this.combo = (this.time > (this.comboEnd ?? -9) ? 0 : this.combo || 0) + 1; this.comboEnd = this.time + Math.max(1.2, (W.t || 1) + 0.4); return; }
    if (res === 'huti') {
      this.stumble = { t: 0, dur: (W.huti || 0.6) * 0.75, dir, amp: Math.min(0.75, (W.huti || 0.6) / 0.8) };
      this.stamina = Math.max(0, this.stamina - (W.st || PUNCH_ST) * 0.5); this.stDelay = Math.max(this.stDelay, 0.9);
      this.torchLast = -9;   // seuraava isku alkaa sarjan alusta
    }
    this.combo = 0;
  }

  // Jousi: nappi alas aloittaa jännityksen, ja nuoli lähtee, kun jousi on täydessä vedossa ja nappi on ylhäällä. Pohjassa pitämällä voi tähdätä.
  // Suoja, väistö, uinti tai esineen vaihto keskeyttää vedon, eikä nuolta kulu.
  updateBow(dt, fx, fz, want, held, game) {
    const B = this.bow, ok = this.heldItem === 'jousi' && !this.swimming && !this.blocking && !this.dodge && !this.stumble && !this.punch && this.alive && !(this.knockT > 0) && !this.getup;
    this.bowPitch = (this.bowPitch || 0) + (Math.max(-0.6, Math.min(0.75, game.aimPitch?.() || 0)) - (this.bowPitch || 0)) * Math.min(1, dt * 14);
    if (!B) {
      if (ok && want && (held ? !this.bowEmpty : true)) { if (game.canDraw?.() ?? true) { this.bow = { t: 0, loose: -1, tuli: game.nuoliNyt?.() === 'tulinuoli' }; if (this.bow.tuli) game.sfx.syty(); this.fightT = 0; this.atkQ = -9; if (this.sneak) this.setSneak(false); } else this.bowEmpty = true; }
      if (!held) this.bowEmpty = false;
      return;
    }
    if (!ok || game.invOpen || game.buildOpen || game.mapOpen) { this.bow = null; return; }
    const d = wrapAngle(Math.atan2(fx, fz) - this.facing);
    this.facing = wrapAngle(this.facing + Math.max(-12 * dt, Math.min(12 * dt, d * Math.min(1, dt * 16))));
    B.t += dt;
    if (B.loose < 0) { if (B.t >= DRAW_T && !held && Math.abs(d) < 0.15) { B.loose = 0; game.shoot?.(); } }
    else if ((B.loose += dt) > LOOSE_T || (held && B.loose > 0.24)) this.bow = null;
  }

  startDodge(mx, mz, len, game) {
    if (this.dodge || !this.irrotettavissa || !this.onGround || this.swimming || this.stamina < DODGE_ST || this.time < (this.dodgeCd || 0) || !this.alive || this.knockT > 0) return;
    let face = this.facing, bd = 7;
    for (const M of [game.hiisi, game.wolves, game.maahiset, game.valvottaja]) for (const o of M?.list || []) {
      const d = o.dead ? 99 : Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z);
      if (d < bd) { bd = d; face = Math.atan2(o.pos.x - this.pos.x, o.pos.z - this.pos.z); }
    }
    const dir = len > 0.05 ? Math.atan2(mx, mz) : face + Math.PI;
    this.dodge = { t: 0, dir, face }; this.dodgeCd = this.time + DODGE_T + 0.2; this.combo = 0; this.stumble = null; if (this.punch) this.punch.hit = true;   // lyöntiliike viedään loppuun ilman osumaa: käsi ei hyppää
    this.dodgeQ = -9; this.irrota();
    if (this.model?.rp) this.model.rp.dg = { t: 0, dir };
    this.stamina -= DODGE_ST; this.stDelay = 0.8;
    if (this.sneak) this.setSneak(false);
    game.sfx.swish(); game.particles.emit(this.pos.x, this.pos.y + 0.08, this.pos.z, 7, 0x8a7a5c, { speed: 1.3, up: 0.8, life: 0.5 });
  }

  weak() { return 1; }   // (nälkä poistettu v0.79)

  // from = hyökkääjän paikka: suojassa edestä tuleva isku vaimenee aseen mukaan (WEAPONS.suoja) ja vie kestävyyttä; hahmo säpsähtää
  // parried = kutsutaan, kun suoja nousi juuri oikealla hetkellä (hyökkääjä horjahtaa)
  // by = (vahinko, x, z) satuttaa hyökkääjää: hirvensarvikilven sarvet (WEAPONS.piikit)
  damage(amount, game, from = null, parried = null, by = null) {
    this.torjuttu = 0; if (!this.alive || game.dev?.god) return;
    if (from && this.dodge && this.dodge.t < DODGE_SAFE) return;   // väistetty
    if (this.blocking && from) {
      const dx = from.x - this.pos.x, dz = from.z - this.pos.z, d = Math.hypot(dx, dz) || 1;
      const kilpi = this.shieldUp, W = WEAPONS[kilpi ? this.shieldK : this.heldItem] || WEAPONS._nyrkki;
      if ((dx * Math.sin(this.facing) + dz * Math.cos(this.facing)) / d > (kilpi ? W.sivu ?? -0.15 : 0.1)) {   // kilpi peittää myös kyljen
        if (W.piikit && by) this.sarvet = () => { osuma.valtti = true; try { by(W.piikit, dx / d * 2.4, dz / d * 2.4); } finally { osuma.valtti = false; } };   // seuraavassa kuvassa, kun hyökkääjän oma vuoro on ohi
        if (this.time - this.blockT <= (W.parry || PARRY_T)) {
          this.parryT = 0; this.stamina = Math.min(this.maxSt, this.stamina + TORJUNTA_ST); this.stDelay = 0; this.heng = 2;   // onnistunut torjunta palkitsee
          this.torjuttu = kilpi ? 5.4 : 4;
          const hx = this.pos.x + dx / d * 0.75, hz = this.pos.z + dz / d * 0.75;
          game.sfx.torju(); if (kilpi) game.sfx.kilpeen(0.8); game.particles.emit(hx, this.pos.y + 1.35, hz, 12, 0xffe6b0, { speed: 3.2, up: 1.6, life: 0.3, glow: 0.8 });
          parried?.(); game.tuntuma?.torjunta();
          return;
        }
        // Torjuttu isku vie kestävyyttä. Kun se ei riitä, suoja pysyy ylhäällä löysänä ja iso osa vahingosta tulee läpi (ohje 522).
        const hinta = W.suojaSt ?? SUOJA_ST, vasynyt = this.stamina < hinta; amount *= vasynyt ? Math.max(W.suoja ?? 0.8, kilpi ? LOYSA[0] : LOYSA[1]) : W.suoja ?? 0.8;
        this.stamina = Math.max(0, this.stamina - hinta); this.stDelay = 0.4; if (vasynyt) this.loysa = true;
        this.torjuttu = kilpi ? (W.piikit ? 3.4 : 4) : 1.6;   // kilpi työntää lyöjän kauemmas kuin ase
        if (this.model?.rp) { this.model.rp.flinch = 1; this.model.rp.taraT = 0; }   // kilpi tai ase antaa periksi ja jää tärisemään
        this.vel.x -= dx / d * (kilpi ? 2.4 : 1.4) * (vasynyt ? 1.5 : 1); this.vel.z -= dz / d * (kilpi ? 2.4 : 1.4) * (vasynyt ? 1.5 : 1);
        if (kilpi) { game.sfx.kilpeen(1); game.particles.emit(this.pos.x + dx / d * 0.65, this.pos.y + 1.25, this.pos.z + dz / d * 0.65, 9, 0xa88658, { speed: 2.4, up: 1.4, life: 0.45 }); }
        else if (GUARDS[this.heldItem]) game.sfx.chop();   // isku kolahtaa puuhun
        game.tuntuma?.suoja(this.sivu(dx / d, dz / d, game)[0], kilpi);
      }
    }
    if (from) amount *= 1 - pukuSuoja(this);   // vaatteet ottavat osansa iskusta, eivät putoamisesta tai hukkumisesta (ohje 524)
    game.nylky?.stop();   // osuma keskeyttää nylkemisen
    this.hp -= amount;
    this.lastHurt = 0;
    if (from && !this.blocking && this.time > (this.sieto2 ?? -9)) {   // suojaamaton osuma katkaisee oman iskun ja horjauttaa hetkeksi
      this.sieto2 = this.time + 1.4; if (this.swingT >= 0 && !this.hitDone) this.irti = 'taakse'; if (this.punch) this.punch.hit = true;
      this.combo = 0; this.torchLast = this.atkQ = -9; this.sarja = 0; this.stumble = { t: 0, dur: 0.5, dir: 0, amp: 0.35 }; this.bow = null;
    }
    const pehmea = this.torjuttu && amount < 5;   // suojaan jäänyt isku ei näytä eikä kuulosta osumalta (ohje 429)
    if (from && !pehmea) {   // vartalo nytkähtää iskun suuntaan ja kamera heilahtaa (tuntuma.js)
      const dx = this.pos.x - from.x, dz = this.pos.z - from.z, d = Math.hypot(dx, dz) || 1;
      nytkayta(this, dx, dz, this.blocking ? 8 : 40); game.tuntuma?.sattui(amount, ...this.sivu(dx / d, dz / d, game));
    }
    if (!pehmea) { game.sfx.hurt(); game.ui.hurt(); }
  }

  // suunta kameran suhteen: [oikealle, eteen]
  sivu(x, z, game) { const s = Math.sin(game.camYaw || 0), c = Math.cos(game.camYaw || 0); return [x * c - z * s, -x * s - z * c]; }

  // Tukan ja parran liike, kun koko vartalon asento on valmis. Irti lyödyn pään hiukset jäävät siihen asentoon, jossa ne olivat.
  karvat(dt) { const m = this.model; if (m.rp) { pueMalli(m.rp.model, this.puku); asetaHattu(this.puku?.paa); } if (!m.rp || this.headObj) return; (m.karvat ||= new Karvat(m.rp.model)).askel(dt, ketjut); }
  update(dt, input, camYaw, game) {
    const T = this.world.ground;
    const pos = this.pos, vel = this.vel;
    this.time += dt;
    this.lastHurt += dt;
    if (this.sarvet) { const f = this.sarvet; this.sarvet = null; f(); }
    if (this.rag) { this.ragdollTick(dt, game); return; }
    if (this.lepo) { this.lepoTick(dt); return; }

    let ix = (input.down('KeyD') ? 1 : 0) - (input.down('KeyA') ? 1 : 0);
    let iz = (input.down('KeyW') ? 1 : 0) - (input.down('KeyS') ? 1 : 0);
    let analog = 1;
    if (!ix && !iz && input.moveMag > 0) { ix = input.moveX; iz = input.moveZ; analog = 0.3 + 0.7 * input.moveMag; }   // kosketustatti
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
    const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    let mx = fx * iz + rx * ix, mz = fz * iz + rz * ix;
    if (this.knockT > 0) { mx = 0; mz = 0; }
    let len = Math.hypot(mx, mz);
    // nylkeminen (nylky.js): ohjaus, isku, hyppy, torjunta tai hiipiminen keskeyttää; muuten kävellään ruhon viereen ja pysytään siinä
    const nyl = game.nylky, busy = (this.model?.rp?.skW || 0) > 0.3;
    if (nyl?.job) {
      if (len > 0.05 || input.lmb || input.rmb && (input.locked || input.noLock) || input.down('Attack') || input.down('Block') || input.down('Space') || input.down('ControlLeft')) nyl.stop();
      else { const s = nyl.steer(this); if (s) { mx = s[0]; mz = s[1]; analog = s[2]; len = 1; } }
    }
    const un = game.uni?.ohjaa(this); if (un) { mx = un[0]; mz = un[1]; analog = un[2]; len = 1; }   // laverin viereen (uni.js)
    if (nyl?.job || busy) { input.consume('Space'); input.consume('Attack'); }
    this.moving = len > 0.05;
    if (len > 0) { mx /= len; mz /= len; }

    // pitkästä pudotuksesta maassa makaaminen: ei liikettä ennen kuin ukko on noussut ylös
    if (this.knockT > 0) { this.knockT -= dt; input.consume('Space'); input.consume('Attack'); }
    // Hiipiminen: Ctrl (tai C, kosketuksella HIIVI) kytkee päälle ja pois
    // Asetuksista myös niin, että hahmo hiipii vain näppäin pohjassa
    if (A.hiivi === 'pito') {
      input.consume('ControlLeft'); if (input.consume('Sneak')) this.setSneak(!this.sneak);
      const h = input.down('ControlLeft') && !this.sprinting;
      if (h !== !!this.hiipi) { this.hiipi = h; if (h !== this.sneak) this.setSneak(h); }
    } else if ((!game.dev?.fly && input.consume('ControlLeft')) || input.consume('Sneak')) this.setSneak(!this.sneak);

    const cave = this.world.caves.refresh(pos), WL = cave ? -1e4 : WATER_LEVEL;   // luola voi olla vedenpinnan alapuolella, mutta se on kuiva
    const ground = T.height(pos.x, pos.z);
    const depth = WL - ground;
    // Veteen hypätessä tai pudotessa hahmo ehtii ensin vajota hetken (ei ala heti uida): uinti alkaa vasta ~0,5 s päästä
    const inWater = depth > 1.3 && pos.y < WL - 0.6;
    if (inWater && !this.swimming && !(this.dive > 0) && !this.divedIn && vel.y < -2) { this.dive = 0.5; this.divedIn = true; }
    if (!inWater) { this.divedIn = false; this.dive = 0; }
    if (this.dive > 0) this.dive -= dt;
    const wasSwim = this.swimming;
    this.swimming = inWater && !(this.dive > 0);
    // Märkyys: vedessä (uiden tai syvällä kahlaten) märkä 3 min; vedestä noustessa hahmo pudistaa päätään ja
    // pyyhkäisee kasvojaan
    // Kahlatessa jalat kastuvat vesirajaan asti (2 min); yli vyötärön (~0,95 m) koko hahmo on märkä kuten uidessa.
    const wd = WL - pos.y;
    if (this.swimming || wd > 0.95) this.wetT = 180;
    else if (this.wetT > 0) this.wetT = Math.max(0, this.wetT - dt);
    if (wd > 0.04 && !this.swimming && !game.dev?.fly) { this.legWetT = 120; this.wetLine = Math.max(this.wetLine || 0, Math.min(1.1, wd + 0.05)); }
    else if (this.legWetT > 0 && (this.legWetT -= dt) <= 0) { this.legWetT = 0; this.wetLine = 0; }
    if (wasSwim && !this.swimming && !inWater) this.shakeDue = 0.6;
    if (this.shakeDue > 0 && (this.shakeDue -= dt) <= 0 && this.model?.rp) this.model.rp.act = { type: 'shake', t: 0, dur: 2.6, force: true };
    const ahti = game.blessed.has('ahti');

    let speed = 3.2;
    // Suojaus: hiiren oikea pohjassa (kosketuksella SUOJAA), ei vasara kädessä (silloin oikea avaa rakentamisen).
    // Kestävyyden loputtua suoja on löysä (LOYSA).
    const held = this.heldItem = nyl && (nyl.job || busy) && this.swingT < 0 ? 'kivipuukko' : game.uni?.t >= 0 ? null : game.ui.selectedItem();
    this.unarmed = !SWING_ITEMS.includes(held) && held !== 'jousi' && held !== 'vasara';
    // vasen käsi (main.js toggleLeft): kilpi on selässä ja soihtu poissa, kun molemmat kädet ovat varatut
    // valittu kilpi on oikeassa kädessä, kunnes F siirtää sen vasempaan (ohje 349)
    const kR0 = isKilpi(held) && !isKilpi(this.left) ? held : null, L = kR0 || this.left, free = !TWO_HANDED.has(held) && !this.swimming && !(game.uni?.t >= 0) && !(nyl && (nyl.job || busy));
    this.shieldK = isKilpi(L) ? L : this.shieldK || 'puukilpi'; this.shieldUp = isKilpi(L) && free; this.shieldBack = isKilpi(L) && !free;
    this.shieldSd = kR0 ? 1 : 0; this.shieldR = this.shieldUp && !!kR0;
    this.shield2 = isKilpi(held) && isKilpi(this.left) && free ? held : null;   // toinen kilpi oikeassa kädessä: vasen suojaa
    this.torchL = isTorch(this.left) && free ? this.left : null; this.leftBusy = (this.shieldUp && !kR0) || !!this.torchL;
    this.loysa = this.stamina < (this.loysa ? LOYSA_ST + 12 : LOYSA_ST);   // väsyneenä suoja roikkuu
    const wasBlock = this.blocking;
    const suojaan = !!((input.rmb && (input.locked || input.noLock)) || input.down('Block'));
    this.blocking = suojaan && held !== 'vasara' && !this.maatyo && !this.swimming && this.alive && !busy
      && !(this.knockT > 0) && !game.invOpen && !game.buildOpen && !game.mapOpen
      && this.irrotettavissa   // itse iskua ei voi keskeyttää, nostoa ja palautusta voi
      && !(this.stumble && this.stumble.t < this.stumble.dur * 0.45) && !this.dodge;
    if (this.blocking) this.irrota();
    if (this.blocking && !wasBlock) this.blockT = this.time - (this.blockEnd ?? -9) > PARRY_GAP ? this.time : -9;
    if (this.blocking || this.dodge) this.blockEnd = this.time;
    // Väistö: suoja pohjassa + hyppy (kosketuksella VÄISTÖ), tai oma väistönäppäin. Suunta liikenapeista, muuten taaksepäin.
    // Liian aikainen painallus jää jonoon. Suoja pohjassa kesken iskun tai horjahduksen: välilyönti on väistö eikä hyppy.
    const vkesken = suojaan && (this.swingT >= 0 || !!this.stumble) && held !== 'vasara' && !this.maatyo;
    if (((this.blocking || vkesken) && input.consume('Vaisto')) || input.consume('Dodge')) { if (this.blocking || vkesken) input.consume('Space'); this.dodgeQ = this.time + JONO; }
    if (this.time < (this.dodgeQ ?? -9)) this.startDodge(mx, mz, len, game);
    if (!len) input.juoksu = false;   // pysähtyminen päättää kytkimellä aloitetun juoksun
    const sprinting = input.down('ShiftLeft') && len > 0 && this.stamina > 0 && !this.swimming && !this.blocking && !this.stumble && !this.dodge && !this.bow;
    this.sprinting = sprinting;
    if (sprinting && !this.punch) this.fightT = 0;   // juostessa kädet laskeutuvat asennosta
    if (sprinting) { speed = 6.2; this.stamina -= 18 * pukuKerroin(this, 'juoksu') * this.weak() * dt; this.stDelay = 1; if (this.sneak) this.setSneak(false); }
    if (this.swimming && this.sneak) this.setSneak(false);
    if (this.sneak) speed = 1.0;                  // hiipiessä hiljaa ja hitaasti (noin 1,7 askelta/s)
    if (this.swimming) {
      // Rintauinnin vauhti sykkii vedon mukana: potkun jälkeen nopein liuku, joka hidastuu; käsien sisäveto antaa
      // toisen työnnön; jalkojen palautuksessa (polvet koukkuun) vauhti melkein pysähtyy. Ei tasaista liukumista.
      speed = (ahti ? 5 : 2.3) * swimSurge(this.model?.rp);
      if (!ahti && len > 0) { this.stamina -= 6 * this.weak() * dt; this.stDelay = 1; }
    }
    if (this.porras?.w) speed *= 1 - (this.porras.d > 0 ? (sprinting ? 0.74 : 0.64) : sprinting ? 0.82 : 0.71) * this.porras.paino;   // portaissa noustaan joka toiselle askelmalle ja tullaan alas askelma kerrallaan
    speed *= analog * (this.bogSlow ?? 1);   // suolla rimmessä kahlataan hitaasti
    if (this.bow || (this.swingT >= 0 && !this.irti)) speed *= this.bow || !(this.swingTorch || this.swingKind === 'keihas' || this.swingKind === 'kilpi') ? 0.5 : 0.75;   // taistelussa voi astua iskun mukana
    if (this.model?.rp?.skW > 0) speed *= 1 - 0.85 * this.model.rp.skW;   // polvilta noustessa ei liu'uta
    if (this.punch) speed *= 0.75;
    if (this.blocking) speed *= this.shieldUp ? 0.55 : 0.4;   // suojassa hiivitään eteenpäin, kilven takana reippaammin
    if (this.dive > 0) speed *= 0.3;
    const dev = game.dev;
    if (dev) speed *= dev.speed * (dev.fly ? 2 : 1);

    const accel = this.swimming ? 5 : this.onGround || dev?.fly ? 10 : 2.5;   // vedessä vauhti hiipuu pehmeästi (vastus)
    const k = Math.min(1, accel * dt);
    if (this.stumble) {   // huti: ylävartalo jatkaa iskun mukana, mutta hahmo ei astu eteenpäin (ohje 348)
      const S = this.stumble; S.t += dt;
      if (S.t >= S.dur || this.swimming || this.knockT > 0 || !this.alive) this.stumble = null;
      else {
        speed *= 0.5 + 0.5 * Math.max(0, S.t / S.dur - 0.4);
      }
    }
    // askel iskuun: vihollista kohti, jos se jää hieman kauas eikä pelaaja ole menossa poispäin
    let sx = 0, sz = 0;
    if (this.swingT > 0.45 && this.swingT < SWING_HIT && !this.irti && this.maali?.vihu && this.onGround && !this.swimming) {
      const o = this.maali.o.pos, ax = o.x - pos.x, az = o.z - pos.z, d = Math.hypot(ax, az) || 1, v = Math.min(2.4, Math.max(0, (d - 1.35) * 4));
      if (mx * ax + mz * az >= 0) { sx = ax / d * v; sz = az / d * v; }
    }
    vel.x += (mx * speed + sx - vel.x) * k;
    vel.z += (mz * speed + sz - vel.z) * k;
    if (this.dodge) {
      const D = this.dodge; D.t += dt;
      if (D.t >= DODGE_T || this.swimming || this.knockT > 0 || !this.alive) this.dodge = null;
      else { const v = DODGE_V * ss01(D.t / 0.07) * (1 - ss01((D.t - 0.19) / 0.24)); vel.x = Math.sin(D.dir) * v; vel.z = Math.cos(D.dir) * v; }
    }

    // Jyrkät rinteet: liuku alas, ei kiipeämistä
    if (this.onGround && !this.swimming && !this.onRock) {
      const n = T.normal(pos.x, pos.z);
      if (n.y < 0.64) {
        const hl = Math.hypot(n.x, n.z) || 1;
        const dx = n.x / hl, dz = n.z / hl;
        const along = vel.x * dx + vel.z * dz;
        if (along < 0) { vel.x -= dx * along; vel.z -= dz * along; }
        vel.x += dx * 14 * dt; vel.z += dz * 14 * dt;
      }
    }

    if (dev?.fly) {
      // Lentotila: ei painovoimaa, välilyönti ylös, Ctrl alas
      const v = (input.down('Space') ? 1 : 0) - (input.down('ControlLeft') ? 1 : 0);
      vel.y += (v * 9 * dev.speed - vel.y) * Math.min(1, dt * 8);
      this.swimming = false;
      input.consume('Space');
    } else if (this.swimming) {
      const targetY = WATER_LEVEL + (this.model?.rp ? swimDepth(this.model.rp) : -1.05);   // polkiessa hartiat pinnalla, uidessa selkä
      vel.y += ((targetY - pos.y) * 10 - vel.y * 4) * dt;
      input.consume('Space');
    } else {
      // nousussa loivempi painovoima: hyppy kohoaa ja kaartuu eikä lähde "kuin tykin suusta"; laskussa normaali
      vel.y -= (this.jumped ? (vel.y > 0 ? 12 : 20) : 25) * dt;
      if (this.dive > 0) vel.y *= Math.max(0, 1 - 7 * dt);   // vesi jarruttaa putoamista
      // Hyppy paikaltaan tai kävellen: kyykky, sitten ponnistus, jossa lantio nousee kiihtyen jalkojen vielä ollessa
      // maassa, ja vasta sitten irtoaminen. Juostessa loikka suoraan askeleesta. Noin 1 m korkea.
      if (input.consume('Space') && this.onGround && this.stamina > 8 && this.jumpPrep < 0 && !(this.jumpWait > 0)) {
        this.stamina -= 8; this.stDelay = 0.8; if (this.sneak) this.setSneak(false);
        const hsp = Math.hypot(vel.x, vel.z);
        this.runJump = hsp > 4.6;
        this.jumpWait = 0;
        if (this.runJump && this.model.rp) {
          // Juostessa ponnistetaan vasta, kun tukijalka on askeleen loppupuolella (vaihe ~0,32): muuten jalat joutuivat
          // heilahtamaan hetkessä väärästä vaiheesta ponnistusasentoon. Odotus on enintään ~0,2 s.
          const q = (this.model.rp.runPhase || 0) % 0.5;
          this.jumpWait = Math.min(0.2, Math.max(0, 0.32 - q) / Math.max(0.5, hsp / 3.8)) + 1e-4;
        } else this.jumpPrep = 0;
      }
      if (this.jumpWait > 0 && (this.jumpWait -= dt) <= 0) {
        this.jumpWait = 0; this.jumpPrep = 0;
        if (this.model.rp) this.jumpLead = (this.model.rp.runPhase || 0) % 1 < 0.5;   // tukivaiheessa oleva jalka ponnistaa, toinen nousee etujalaksi
      }
      if (this.jumpPrep >= 0) {
        const tot = this.runJump ? RUN_JUMP_T : JUMP_PREP_T + JUMP_PUSH_T;
        if (!this.onGround) this.jumpPrep = -1;                       // putosi reunalta kesken kyykyn
        else if ((this.jumpPrep += dt) >= tot) {
          vel.y = this.runJump ? 4.6 : 4.9; this.onGround = false; this.jumpPrep = -1;
          this.jumped = true; this.airT = 0; if (!this.runJump) this.jumpLead = !this.jumpLead;
          if (this.runJump) {
            vel.x *= 1.12; vel.z *= 1.12;   // harppaus kantaa juoksua pidemmälle
            // juoksusykli odottaa lennon ajan alastulon vaiheessa (etujalka maahan): vaihe vaihdetaan nyt, kun loikan asento
            // peittää sen kokonaan, eikä vasta maahan osuessa (silloin hyppäys näkyi häivytyksen alta nykäisynä)
            if (this.model.rp) this.model.rp.runPhase = this.jumpLead ? 0.5 : 0;
          }
        }
      }
    }

    // Nyrkit (ei heilautettavaa työkalua kädessä): nopea suora, käsi arvotaan joka iskulle. Hieman liian aikainen
    // painallus jää jonoon (JONO). Suojassa ei lyödä. Hahmo kääntyy kameran suuntaan lyönnin alussa nopeasti.
    // Aloitettu lyönti viedään loppuun, vaikka esine vaihtuisi kesken (ei nykäystä); uidessa ja kaatuessa se katkeaa.
    // Hiiren vasen pohjassa: iskut toistuvat perätysten (ei kombo), kunnes kestävyys loppuu. Kun kestävyys loppuu,
    // nappi pitää päästää ylös ennen seuraavaa sarjaa, ettei hahmo huitaise aina heti kun kestävyyttä palautuu.
    const atkHeld = this.maatyo ? !!this.maapyynto : !!(input.lmb || (input.down && input.down('Attack')));   // lapio: maasto.js
    if (!atkHeld) this.atkTired = false;
    if (input.consume('Attack')) this.atkQ = this.time + JONO;
    // Sarja on enintään kolme iskua, sitten hengähdys (ohje 426): työiskut ja kiveen tai puuhun hakkaaminen eivät laske sarjaa
    if (this.time > (this.sarjaT ?? -9)) this.sarja = 0;
    const atkWant = !(this.time < (this.tauko ?? -9)) && (this.time < (this.atkQ ?? -9) || atkHeld) && !this.atkTired && !busy && !this.stumble && !this.dodge;
    if (this.unarmed && !this.shieldUp && !this.swimming && this.swingT < 0 && !this.blocking && !this.punch && atkWant) {
      if (this.stamina >= PUNCH_ST * this.weak()) this.startPunch(fx, fz, game); else this.atkTired = true;
    }
    if (this.punch && (this.swimming || this.knockT > 0 || !this.alive)) this.punch = null;
    {
      if (this.punch) {
        const P = this.punch;
        P.t += dt * PUNCH_RATE;
        this.facing = wrapAngle(this.facing + wrapAngle(this.swingDir - this.facing) * Math.min(1, dt * 20));
        if (!P.hit && P.t >= PUNCH_HIT) { P.hit = true; this.struck(game.resolveSwing(true), WEAPONS._nyrkki, P.side ? 1 : -1); }
        if (P.t >= PUNCH_T) this.punch = null;
      }
    }
    if (this.fightT > 0) this.fightT -= dt;

    // Vasaran isku palan asetuksessa: käännytään palaan päin, ja pala ilmestyy osumahetkellä
    if (this.hammer) {
      const H = this.hammer;
      H.t += dt;
      if (H.t < HAMMER_HIT + 0.08) this.facing = wrapAngle(this.facing + wrapAngle(H.dir - this.facing) * Math.min(1, dt * 18));
      if (this.swimming || this.knockT > 0 || !this.alive) this.hammer = null;
      else {
        if (!H.hit && H.t >= HAMMER_HIT) { H.hit = true; H.onHit(); }
        if (H.t >= HAMMER_T) this.hammer = null;
      }
    }

    // Hyökkäys / kirveen isku
    // soihdulla huidotaan: uusi huitaisu voi alkaa ennen kuin edellinen on palautunut
    const heavy = isAxe(this.heldItem) || isPick(this.heldItem), spear = this.heldItem === 'keihas';
    const chain = this.swingT > (isClub(this.heldItem) || heavy ? CLUB_CHAIN : TORCH_CHAIN) && (flowing(this.heldItem) || heavy) && this.swingTorch;
    this.updateBow(dt, fx, fz, atkWant, atkHeld, game);
    const bash = this.unarmed && this.shieldUp;   // pelkkä kilpi: työnnetään sillä
    if ((bash || SWING_ITEMS.includes(this.heldItem)) && (this.swingT < 0 || chain) && !this.swimming && !this.blocking && !this.punch && atkWant) {
      const W = WEAPONS[bash ? this.shieldK : this.heldItem] || {}, cost = (W.st || SWING_ST) * this.weak();
      if (this.stamina < cost) this.atkTired = true;
      else {
        this.hak0 = this.swingT < 0 ? (this.hakC || 0) * (this.hakP || 0) : 0; this.hakC = 0;   // edellisestä hakkuusta jäänyt ote
        this.swingT = 0; this.hitDone = false; this.irti = null; this.kiinni = 0; this.atkQ = -9; this.swingCost = cost;
        const K = this.tahtaa(game, Math.atan2(fx, fz), W.reach || 2.4);   // vihollinen tähtäimessä: aina taisteluisku
        this.turnHold = 0; this.turnV = 0;
        this.swingMir = Math.random() < 0.5;   // vaihtelua: isku oikean tai vasemman olan yli
        const maa = this.maatyo && this.maapyynto || null, dig = isDig(this.heldItem);
        const work = heavy && !K?.vihu && !!game.workTarget?.(Math.atan2(fx, fz)); if (work) { this.maali = null; this.swingDir = this.camDir; }   // puu tai kivi edessä: hidas työisku olan takaa, muuten taisteluisku
        this.swingTorch = flowing(this.heldItem) || (heavy && !work) || (dig && !maa); this.swingKind = bash ? 'kilpi' : (dig && maa) || spear ? this.heldItem : work && isPick(this.heldItem) ? 'louhinta' : null;   // louhinta.js
        if (this.swingKind) this.swingMir = false;
        this.maakohde = maa; if (maa) { this.maatapa = maa.tapa; this.maali = null; this.swingDir = Math.atan2(this.maakohde.x - pos.x, this.maakohde.z - pos.z); }
        if (spear) { this.torchN = this.time - (this.torchLast ?? -9) < 1 ? 1 - ((this.torchN || 0) % 2) : 0; this.torchLast = this.time + (W.t || 1); }
        if (this.swingTorch) {   // oikealta, takaisin vasemmalta, ylhäältä; tauon jälkeen taas oikealta
          this.swingMir = false; this.torchId = (this.torchId || 0) + 1;
          this.torchN = this.swingKind ? 0 : chain || this.time - (this.torchLast ?? -9) < 1 ? ((this.torchN || 0) + 1) % (isPick(this.heldItem) ? 2 : 3) : 0; this.torchLast = this.time + (W.t || 1);
        }
        this.swingLen = maa ? tyokesto(maa.tapa) : W.t || 1; this.swingRate = swingPace(0, this.swingLen);   // jokaisella aseella oma iskunopeus
        this.louhi = work && W.louhi ? W.louhi : 0;
        this.stamina -= cost; this.stDelay = 0.55;   // lyöntisuuntaan käännytään nostovaiheen aikana (ei hetkessä)
        game.sfx.swish();
      }
    }
    if (this.swingT >= 0 && this.irti === 'taakse') {   // peruttu nosto: samaa reittiä takaisin
      this.swingTurn = 0; this.swingT -= dt * 2.6;
      if (this.swingT <= 0 || this.swimming || this.knockT > 0) { this.swingT = -1; this.irti = null; const b = this.model?.rp?.tM?.back; if (b) b.k = Math.max(0, b.k); }
    } else if (this.swingT >= 0 && this.irti === 'eteen') {
      this.swingTurn = 0; this.swingRate = swingPace(this.swingT, this.swingLen) * (this.swingKind === 'kilpi' ? 1.3 : PALUU); this.swingT += dt * this.swingRate; this.hakC = Math.max(0, (this.hakC || 0) - dt / 0.1);
      if (this.swingT > SWING_T || this.swimming || this.knockT > 0) { this.swingT = -1; this.irti = null; }
    } else if (this.swingT >= 0) {
      if (this.maali && this.swingT < 0.7) {   // tähtäysapu seuraa liikkuvaa kohdetta noston ajan
        const W = WEAPONS[this.swingKind === 'kilpi' ? this.shieldK : this.heldItem], K = kohde(game, pos, this.camDir, (W?.reach || 2.4) + 0.4, this.maali.o); if (K?.o === this.maali.o) this.swingDir = K.dir;
      }
      // Kääntyminen lyöntisuuntaan: nopea mutta näkyvä (enintään ~19 rad/s, loppua kohti pehmenevä), ehtii
      // perille ennen osumaa (0,2 s). Isossa käännöksessä vartalo ja pää johtavat liikettä (animaatiossa).
      // Isossa käännöksessä ensin pyörähdetään (pehmeästi kiihtyen ja hidastuen, noin 0,15-0,25 s), ja lyönnin
      // nosto alkaa vasta, kun suunta on lähellä: ei hetkellistä kääntymistä.
      const dA = wrapAngle(this.swingDir - this.facing);
      this.turnV = this.turnV || 0;
      const want = Math.max(-13, Math.min(13, dA * 14));
      this.turnV += (want - this.turnV) * Math.min(1, dt * 22);
      const step = Math.abs(this.turnV * dt) > Math.abs(dA) ? dA : this.turnV * dt;
      this.facing = wrapAngle(this.facing + step);
      this.swingTurn = dA - step;                 // jäljellä oleva käännös: ylävartalo kiertyy sitä kohti
      const turning = Math.abs(dA - step) > 0.45 && this.swingT < 0.04 && (this.turnHold = (this.turnHold || 0) + dt) < 0.35;
      if (!turning) {
        if (this.swingT + dt * this.swingRate > SWING_HIT && this.swingT <= SWING_HIT) this.facing = this.swingDir;   // osumahetkellä suunta täsmälleen
        // louhinta: raskas nosto ja palautus ovat hitaita, itse isku on täysivauhtinen (vauhti vaihtuu, kun hakku on ylhäällä tai kivessä paikallaan)
        this.swingRate = (this.swingTorch ? vetoPace : swingPace)(this.swingT, this.swingLen);
        if (this.kiinni > 0) { this.kiinni -= dt; this.swingRate *= 0.35; }   // ase tarttuu hetkeksi kohteeseen
        if (isDig(this.swingKind)) this.swingRate = SWING_T / this.swingLen;   // maatyössä tasainen vauhti, rytmi on liikkeessä itsessään (kaivu.js)
        if (this.louhi) this.swingRate = this.swingT > 0.66 && this.swingT < 1.2 ? 1.2 : 0.96 / (this.louhi - 0.45);
        this.swingT += dt * this.swingRate;
      }
      if (!this.hitDone && this.swingT > SWING_HIT) { this.hitDone = true; const kb = this.swingKind === 'kilpi' ? this.shieldK : null; this.struck(game.resolveSwing(false, kb), WEAPONS[kb || this.heldItem] || {}, kb ? 0 : this.swingTorch ? [1, -1, 0][this.torchN] : this.swingKind ? 0 : this.swingMir ? -1 : 1); }
      // Hakkaaminen jatkuu (ohje 349): ote pysyy varressa ja terä nousee osumasta suoraan seuraavaan iskuun
      if (!this.swingTorch && (!this.swingKind || this.swingKind === 'louhinta')) {
        this.hakItem = this.heldItem; this.hakKind = this.swingKind; this.hakP = 1;
        const more = this.swingT > 1 && atkWant && this.stamina >= (WEAPONS[this.heldItem]?.st || SWING_ST) * this.weak() && !!game.workTarget?.(this.swingDir);
        if (this.swingT > 1) this.hakC = Math.min(1, Math.max(0, this.hakC + (more ? dt : -dt) / 0.1));
      } else this.hakP = 0;
      if (this.swingT > SWING_T || this.swimming || this.knockT > 0) this.swingT = -1;
    } else if (this.hakP > 0) this.hakP = this.heldItem !== this.hakItem || this.swimming || this.knockT > 0 || this.blocking ? 0 : Math.max(0, this.hakP - dt / 0.45);   // lopetettiin: kädet laskeutuvat

    const px = pos.x, pz = pos.z, py = pos.y;
    pos.addScaledVector(vel, dt);
    this.world.resolveCollisions(pos, 0.4);
    if (this.world.caves.refresh(pos) && !dev?.fly) this.world.caves.collide(pos, vel);
    // Kivet: kupolin loivalle osalle voi astua ja päälle hypätä; jyrkkä kylki on seinä, jota pitkin liu'utaan
    let rock = this.world.rocksAt(pos.x, pos.z, Math.max(pos.y, py), ROCK_STEP);
    if (rock.wall) {
      const W = rock.wall, nx = W.nx, nz = W.nz;
      const dx = pos.x - px, dz = pos.z - pz, inw = dx * nx + dz * nz;
      if (inw < 0) { pos.x -= nx * inw; pos.z -= nz * inw; }   // poistetaan esinettä kohti menevä osa (liu'utaan pitkin)
      rock = this.world.rocksAt(pos.x, pos.z, Math.max(pos.y, py), ROCK_STEP);
      if (rock.wall) {
        if (!this.world.rocksAt(px, pz, Math.max(pos.y, py), ROCK_STEP).wall) { pos.x = px; pos.z = pz; }
        else { const k = W.out - W.l + 0.02; pos.x += nx * k; pos.z += nz * k; }   // jumissa esineen sisällä: ulos lähintä tietä
        rock = this.world.rocksAt(pos.x, pos.z, Math.max(pos.y, py), ROCK_STEP);
      }
    }
    this.onRock = rock.top > -Infinity;
    const rr = Math.hypot(pos.x, pos.z), lim = WORLD_RADIUS * 1.05;
    if (rr > lim) { pos.x *= lim / rr; pos.z *= lim / rr; }

    // Maan korkeus samasta 0,5 m ruudukosta (lähilohkojen tarkkuus) kuin näkyvä maastoverkko (bilineaarinen): tarkka funktio sisältää
    // pienempiä töyssyjä kuin verkko piirtää, mikä nosti ja laski ukkoa koko ajan
    const R = 0.5, gx0 = Math.floor(pos.x / R) * R, gz0 = Math.floor(pos.z / R) * R, tx = (pos.x - gx0) / R, tz = (pos.z - gz0) / R;
    const h00 = T.height(gx0, gz0), h10 = T.height(gx0 + R, gz0), h01 = T.height(gx0, gz0 + R), h11 = T.height(gx0 + R, gz0 + R);
    const btop = game.builds ? game.builds.collide(pos, Math.max(pos.y, py), 0.4) : -Infinity;   // rakennukset: lattiat, portaat, seinät
    const g2 = Math.max((h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz, rock.top, btop);
    // mitä jalkojen alla on (askeleet.js): rakennuspala, kaatunut puu, kanto tai kivi. Muuten maasto.
    this.alusta = btop > -Infinity && btop >= g2 - 0.001 ? game.builds.pintalaji(game.builds.alla) : rock.top > -Infinity && rock.top >= g2 - 0.001 ? (rock.alla?.log || rock.alla?.cyl ? 'hirsi' : 'kivi') : null;
    const portaat = this.alusta === 'portaat' && !this.swimming && !this.sneak && this.alive ? game.builds.alla : null; this.talot = game.builds;
    if (portaat || this.porras?.w) (this.porras ||= new Porraskavely()).update(dt, this, this.onGround ? portaat : null, portaat ? game.builds.askelmia(portaat) : 0);
    const wasGround = this.onGround;
    if (pos.y <= g2) {
      if (!wasGround && vel.y < -17) this.damage((-vel.y - 17) * 4, game);
      if (!wasGround && this.fallMode === 2 && this.alive) { this.knockT = KNOCK_LIE + KNOCK_UP; this.knockDur = this.knockT; }   // tömähdys maahan
      if (!wasGround && this.fallMode === 1) this.landBig = true;
      if (!wasGround && (this.jumped || this.airT > 0.25)) {   // laskeutuminen: polvet joustavat iskun mukaan
        this.landT = 0; this.landAmt = Math.min(1, Math.max(this.landBig ? 0.9 : 0.35, -vel.y / 9)); this.landBig = false;
        // harppauksen jälkeen juoksu jatkuu siitä vaiheesta, johon lento päättyi (etujalka maahan), ilman kyykkyä
        if (this.jumped && this.runJump && this.model.rp) this.landAmt *= 0.25;
      }
      this.jumped = false;
      pos.y = g2; vel.y = 0; this.onGround = true;
    } else if (wasGround && vel.y <= 0 && pos.y - g2 < 0.6 && !this.swimming) {
      pos.y = g2; vel.y = 0; this.onGround = true;
    } else {
      this.onGround = false;
    }
    this.airT = this.onGround ? 0 : (this.airT || 0) + dt;
    // pudotuksen korkeus: korkein kohta ilmassa olon aikana; vedessä ja maassa nollautuu
    if (this.onGround || this.swimming || dev?.fly) { this.fallTop = pos.y; this.fallMode = 0; }
    else {
      this.fallTop = Math.max(this.fallTop ?? pos.y, pos.y);
      const fd = this.fallTop - pos.y;
      if (vel.y < -6 && fd > FALL_TUMBLE) this.fallMode = 2;
      else if (vel.y < -6 && fd > FALL_FLAIL && !this.fallMode) this.fallMode = 1;
      // todella pitkä pudotus: hetken huitomisen jälkeen hahmo menee veltoksi (pyörimisliike jatkuu nukessa)
      const rp = this.model.rp;
      if (rp && this.fallMode === 2 && (rp.fallT || 0) > RAG_AFTER) {
        let om = null;
        if (rp.spin) {
          const k = Math.min(1, rp.fallT / 0.7), q = this.model.root.quaternion;
          om = new THREE.Vector3(1, 0, 0).applyQuaternion(q).multiplyScalar(rp.spin.x * k).addScaledVector(new THREE.Vector3(0, 0, 1).applyQuaternion(q), rp.spin.z * k);
        }
        this.startRagdoll(om);
      }
    }
    // Suo: rimmessä ja matalassa vedessä pinta upottaa (kahlaus hidastaa); harvinaisissa suonsilmissä upottaa syvälle
    // ja rimpuilu kuluttaa kestävyyttä. Kuivalla jänteellä ja mättäällä kulku on normaalia.
    let sinkT = 0;
    this.bogSlow = 1;
    if (this.onGround && !this.swimming && T.bogMask(pos.x, pos.z) > 0.5) {
      const wetness = smooth(0.2, -0.08, g2);
      const eye = T.bogEye(pos.x, pos.z) * smooth(0.12, -0.02, g2);
      sinkT = wetness * 0.2 + eye * 0.45;
      this.bogSlow = 1 - (wetness * 0.45 + eye * 0.3) * pukuKerroin(this, 'suo');
      if (eye > 0.3 && Math.hypot(vel.x, vel.z) > 0.5) { this.stamina -= 7 * eye * dt; this.stDelay = 0.6; }
      if (eye > 0.5 && !this.eyeWarned) { this.eyeWarned = true; game.ui.toast('Suonsilmä! Uppoat, hyppää pois.', 'bad'); }
      if (eye < 0.1) this.eyeWarned = false;
    }
    this.sink = (this.sink || 0) + (sinkT - (this.sink || 0)) * Math.min(1, dt * 3);
    if (this.landT !== undefined) this.landT += dt;

    // Kestävyys ja elinvoima
    if (this.heng > 0) this.heng -= dt;
    if (this.stDelay > 0) this.stDelay -= dt;
    else {
      let regen = 21;
      if (this.blocking) regen *= 0.6;
      if (this.heng > 0) regen *= 1.6;   // torjunnan jälkeen saa vedettyä henkeä (ohje 429)
      if (this.wetT > 0 && !pukuOn(this, 'lammin')) regen *= 0.85;   // märkänä epämukava olo: kestävyys palautuu hieman hitaammin
      if (game.blessed.has('tapio') && game.biome === 2) regen *= 1.5;
      this.stamina += regen * dt;
    }
    this.stamina = Math.min(this.maxSt, Math.max(0, this.stamina));
    // Hukkuminen: elinvoimaa lähtee tasaisin iskuin (5 pistettä sekunnin välein), ei jatkuvasti valuen
    if (this.swimming && this.stamina <= 0) {
      this.drownT = (this.drownT ?? 0.6) + dt;
      if (this.drownT >= 1) { this.drownT = 0; this.damage(5, game); }
    } else this.drownT = 0.6;
    if (this.lastHurt > 6) this.hp += HP_REGEN * dt;   // paranee, kun osumasta on hetki
    // märkä iho ja vaatteet kiiltävät (heikkenee kuivuessa)
    if (playerRP?.mats) { wetify(playerRP.mats); wetU.uWet.value = Math.min(1, (this.wetT || 0) / 60); wetU.uWT.value = this.time; wetU.uLegW.value = Math.min(1, (this.legWetT || 0) / 40); wetU.uLine.value = this.wetLine || 0; wetU.uFeet.value = this.pos.y; }   // märkä pinta: norot, pisarat, tummuus
    this.hp = Math.min(this.maxHp, this.hp);

    // Suunta ja animaatio
    const hs = Math.hypot(vel.x, vel.z);
    if (this.dodge) {   // väistäessä katse pysyy vihollisessa
      this.facing = wrapAngle(this.facing + Math.max(-13 * dt, Math.min(13 * dt, wrapAngle(this.dodge.face - this.facing) * Math.min(1, dt * 14))));
    } else if (this.blocking && !this.stumble) {   // suoja ylhäällä katse seuraa kameraa: näppäimillä astutaan sivulle ja taakse kääntymättä (ohje 430)
      this.facing = wrapAngle(this.facing + Math.max(-14 * dt, Math.min(14 * dt, wrapAngle(Math.atan2(fx, fz) - this.facing) * Math.min(1, dt * 16))));
    } else if ((this.swingT < 0 || this.irti) && !this.bow && len > 0 && hs > 0.3 && !nyl?.job) {
      const target = Math.atan2(vel.x, vel.z);
      const lim = busy || un || (this.model?.rp?.skW || 0) > 0.02 ? 5 * dt : 9;   // polvilta noustessa käännytään rauhallisesti
      this.facing += Math.max(-lim, Math.min(lim, wrapAngle(target - this.facing) * Math.min(1, dt * 12)));
    }
    if (nyl?.job) {   // ruhon viereen kävellessä ja polvistuessa käännytään rauhallisesti
      const d = wrapAngle((nyl.job.phase === 'work' || nyl.job.near ? nyl.job.face : Math.atan2(vel.x, vel.z)) - this.facing);
      this.facing = wrapAngle(this.facing + Math.max(-7 * dt, Math.min(7 * dt, d * Math.min(1, dt * 11))));
    }
    this.nyl = nyl;
    this.calmRate = game.invOpen ? 0.4 : 1;   // repussa hahmo on lähikuvassa: joutilaat pikkuliikkeet rauhallisemmin
    if (isDig(this.heldItem) && this.model?.rp) {   // maan pinta terän kohdalla: iskun jäljiltä se nousee tai laskee, joten seurataan pehmeästi
      const rp = this.model.rp, y = game.world.terrain.height(pos.x + Math.sin(this.facing) * 0.95, pos.z + Math.cos(this.facing) * 0.95) - pos.y;
      rp.maaY = (rp.maaY || 0) + (Math.max(-0.3, Math.min(0.35, y)) - (rp.maaY || 0)) * Math.min(1, dt * 7);
    }
    this.animate(dt, this.dodge ? 0 : hs, sprinting);
  }

  animate(dt, hs, sprinting) {
    this.animDt = dt;
    const m = this.model;
    m.root.position.copy(this.pos);
    // pehmeä pystyliike maassa (ei nykäyksiä pienissä korkeuseroissa); ilmassa ja vedessä suoraan
    if (this.visY === undefined || !this.onGround || this.swimming) this.visY = this.pos.y;
    else if (this.porras?.w) { const S = this.porras, y = S.luiska(this.pos.x, this.pos.z), k = this.alusta === 'portaat' ? 1 : 0; const h = (y * k + this.pos.y * (1 - k) - this.visY) * Math.min(1, dt * 12), r = 45 * dt * dt; S.vy = Math.max((S.vy || 0) * dt - r, Math.min((S.vy || 0) * dt + r, h)) / (dt || 1); this.visY += S.vy * dt; }
    else this.visY += (this.pos.y - this.visY) * Math.min(1, (this.animDt || 0.016) * 18);
    m.root.position.y = this.visY - (this.sink || 0);             // suohon upottaminen
    // jousella ammutaan kylki maaliin päin: paikallaan koko vartalo kääntyy, kävellessä vain selkä
    if (m.rp) { const k = m.rp.idleW || 0; m.rp.bowH = -0.55 * (m.rp.bowW || 0) * k * k * (3 - 2 * k); }
    m.root.rotation.y = this.facing + (m.rp?.bowH || 0);
    if (m.rp) { this.animateRP(dt, hs, sprinting); return; }
    this.walkPhase += dt * hs * 2.2;
    const amp = Math.min(1, hs / 5) * 0.75;
    const s = Math.sin(this.walkPhase);
    const ease = Math.min(1, dt * 10);
    if (this.swimming) {
      m.inner.rotation.x += (1.3 - m.inner.rotation.x) * ease;
      m.inner.position.y = 0.9 + Math.sin(this.time * 2) * 0.05;
      const sw = Math.sin(this.time * 5);
      m.armL.rotation.x = -1.6 + sw * 1.2; m.armR.rotation.x = -1.6 - sw * 1.2;
      m.legL.rotation.x = sw * 0.5; m.legR.rotation.x = -sw * 0.5;
      if (m.shinL) { m.shinL.rotation.x = 0.3 + Math.max(0, sw) * 0.5; m.shinR.rotation.x = 0.3 + Math.max(0, -sw) * 0.5; m.foreL.rotation.x = -0.3; m.foreR.rotation.x = -0.3; }
      return;
    }
    m.inner.rotation.x += ((sprinting ? 0.18 : 0) - m.inner.rotation.x) * ease;
    m.inner.position.y = 0.9 + Math.abs(s) * 0.06 * amp;
    if (!this.onGround) {
      m.legL.rotation.x = -0.5; m.legR.rotation.x = 0.3;
    } else {
      m.legL.rotation.x = s * amp; m.legR.rotation.x = -s * amp;
    }
    m.armL.rotation.x = -s * amp * 0.8;
    let foreR = -0.25;
    if (this.swingT >= 0) {
      const t = Math.min(1, this.swingT / SWING_T);
      m.armR.rotation.x = t < 0.35 ? -0.3 - (t / 0.35) * 2.6 : -2.9 + Math.pow((t - 0.35) / 0.65, 0.5) * 2.5;
      foreR = t < 0.35 ? -0.25 - (t / 0.35) * 0.9 : -1.15 + Math.pow((t - 0.35) / 0.65, 0.5) * 1.0; // kyynärpää koukistuu nostossa
    } else {
      m.armR.rotation.x = s * amp * 0.8 - 0.15;
    }
    // Nivelet: polvi koukistuu, kun jalka liikkuu taaksepäin; kyynärpäät hieman koukussa
    if (m.shinL) {
      const air = !this.onGround;
      m.shinL.rotation.x = air ? 0.9 : Math.max(0, -Math.sin(this.walkPhase - 0.5)) * amp * 1.6 + 0.05;
      m.shinR.rotation.x = air ? 0.4 : Math.max(0, Math.sin(this.walkPhase - 0.5)) * amp * 1.6 + 0.05;
      m.foreL.rotation.x = -0.2 - Math.max(0, s) * amp * 0.6;
      m.foreR.rotation.x = foreR;
      if (m.head) m.head.rotation.x = -m.inner.rotation.x * 0.6;   // katse pysyy eteenpäin juostessa
    }
  }

  // Fotoskannattu hahmo: kävelyanimaation vaihe seuraa liikettä; paikallaan seistään suorin jaloin,
  // hengitetään ja käsiä liikutellaan hieman. Pitkään paikallaan oltua ukko alkaa katsella ympärilleen.
  animateRP(dt, hs, sprinting) {
    const m = this.model, rp = m.rp;
    const moving = (hs > 0.3 && (this.moving || !((rp.tj?.pito > 0) && this.onGround))) || this.swimming;   // iskun oma askel ei käynnistä kävelyä (jalat.js)
    // Kriittisesti vaimennettu jousi: siirtymä kävelystä juoksuun lähtee ja päättyy pehmeästi (ohje 298)
    const spring = (k, to, w) => { const n = Math.max(1, Math.ceil(dt * 60)), h = dt / n; for (let i = 0; i < n; i++) { rp[k + 'V'] = (rp[k + 'V'] || 0) + ((to - (rp[k] || 0)) * w * w - 2 * w * (rp[k + 'V'] || 0)) * h; rp[k] = (rp[k] || 0) + rp[k + 'V'] * h; } return rp[k]; };
    const run = Math.max(0, Math.min(1, spring('runW', sprinting && moving && !this.swimming ? 1 : 0, 9)));
    // Vartalo elää liikkeen mukana: kiihdyttäessä nojataan eteen, jarruttaessa taakse ja käännöksissä kaarteen sisään
    if (dt > 0) {
      const dryLand = this.onGround && !this.swimming ? 1 : 0, dh = hs - (rp.hs0 ?? hs), df = Math.atan2(Math.sin(this.facing - (rp.fc0 ?? this.facing)), Math.cos(this.facing - (rp.fc0 ?? this.facing)));
      rp.hs0 = hs; rp.fc0 = this.facing;
      spring('accL', dryLand * THREE.MathUtils.clamp(dh / dt * 0.011, -0.11, 0.1), 8);
      spring('turnL', dryLand * THREE.MathUtils.clamp(-df / dt * hs * 0.006, -0.13, 0.13), 7);
    }
    // hiipiessä paikallaan laskeudutaan polvelle (hetken viiveellä), liikkeelle lähtiessä noustaan nopeasti
    // paikallaanolo sietää maahan tarttumisen värinää (onGround vaihteli ruuduittain -> ajastin nollautui eikä
    // polvelle koskaan laskeuduttu, ja asento jäi siihen askeleeseen, jossa pysähdyttiin = alempi jalka vaihteli)
    const still = this.sneak && !this.swimming && (this.onGround || (this.airT || 0) < 0.25) && hs < 0.3;
    rp.stillT = still ? (rp.stillT || 0) + dt : 0;
    if (rp.stillT > 0 && rp.stillT - dt <= 0.25 && rp.stillT > 0.25 && (rp.kneelW || 0) < 0.05) rp.kneelSide = Math.random() < 0.5 ? 1 : 0;   // polvi arvotaan joka kerta
    rp.kneelW = (rp.kneelW || 0) + ((rp.stillT > 0.25 ? 1 : 0) - (rp.kneelW || 0)) * Math.min(1, dt * (rp.stillT > 0.25 ? 3.2 : 9));
    const sLean = SNEAK_LEAN + (KNEEL_LEAN - SNEAK_LEAN) * rp.kneelW;
    // Rannalla palataan ensin pystyyn, sitten annetaan jaloille kävelyrytmi.
    const SB = (this.swimming || rp.swimW > 0) ? swimBody(rp, dt, hs, this.swimming && this.moving, !this.swimming) : null;
    // nylkeminen: polvilleen ja takaisin ylös (rp.skW = paino, mitat nylky.js:stä)
    rp.skP = Math.min(1, Math.max(0, (rp.skP || 0) + (this.nyl?.job?.phase === 'work' ? dt / 0.85 : -dt / 0.7)));
    rp.skW = rp.skP * rp.skP * (3 - 2 * rp.skP);
    const skn = rp.skW > 0.001 && this.nyl?.last ? this.nyl.dims(this) : null;
    // maatyö lapiolla ja kuokalla (kaivu.js): paino 0-1 nousee iskussa ja laskee hetken päästä sen jälkeen, joten toistuvat iskut jatkuvat katkotta
    const kaivaa = this.swingT >= 0 && isDig(this.swingKind); if (kaivaa) rp.kaivuT = this.time;
    rp.kaivuP = isDig(this.heldItem) && !this.swimming ? Math.min(1, Math.max(0, (rp.kaivuP || 0) + (kaivaa || this.time - (rp.kaivuT ?? -9) < 0.15 ? dt / 0.26 : -dt / 0.5))) : 0;
    const kaiv = { tapa: this.maatapa, t: kaivaa ? this.swingT : -1, paino: sstep01(rp.kaivuP) };
    const kLean = kaiv.paino > 0 ? kaivuAsento(rp, this.heldItem, kaiv)[12] * 0.5 * kaiv.paino * (this.onGround ? 1 : 0) : 0; const kL0 = rp.kaivuL || 0; rp.kaivuL = kL0 + (kLean - kL0) * Math.min(1, dt * 14);   // kumarrus lantiosta, jalat pysyvät pystyssä
    const lean = 0.12 * run + (skn ? skn.lean * rp.skW : 0) + sLean * (rp.sneakW || 0) + (rp.accL || 0) * 0.45 + THREE.MathUtils.clamp(-this.vel.y * 0.012, -0.07, 0.07) * (this.swimming || this.fallMode ? 0 : rp.airW || 0);
    const ip = m.inner.rotation.x - kL0, dryPitch = ip + (lean - ip) * Math.min(1, dt * 8);
    m.inner.rotation.x = (SB ? THREE.MathUtils.lerp(dryPitch, SB.pitch, rp.swimW) : dryPitch) + rp.kaivuL;
    rp.sneakW = (rp.sneakW || 0) + ((this.sneak && !this.swimming ? 1 : 0) - (rp.sneakW || 0)) * Math.min(1, dt * 7);

    // Kävelyklipin tahti: kierros (neljä askelta) vastaa 5,6 m:ä (3,2 m/s -> noin 2,3 askelta/s, rauhallinen ja raskas). Pysähtyessä klippi hidastuu (ei kelausta taaksepäin),
    // ja koko asento liukuu lepoasentoon.
    if (moving) rp.walkRate = this.swimming ? 0 : Math.min(hs, 9) / 5.6;
    else rp.walkRate *= Math.max(0, 1 - dt * 5);
    // Askel muuhun kuin katseen suuntaan (suoja ylhäällä): lantio ja jalat kääntyvät menosuuntaan, taaksepäin askel kulkee takaperin
    {
      const side = this.blocking && moving && !this.swimming, a = side ? wrapAngle(Math.atan2(this.vel.x, this.vel.z) - this.facing) : 0;
      if (!side) rp.taka = false; else if (Math.abs(a) > (rp.taka ? 1.4 : 1.75)) rp.taka = true; else rp.taka = false;
      rp.askelS = (rp.askelS ?? 1) + Math.max(-9 * dt, Math.min(9 * dt, (rp.taka ? -1 : 1) - (rp.askelS ?? 1)));
      rp.lantioY = (rp.lantioY || 0) + (Math.max(-1.15, Math.min(1.15, rp.taka ? wrapAngle(a + Math.PI) : a)) - (rp.lantioY || 0)) * (1 - Math.exp(-9 * dt));
    }
    const askel = rp.askelS;
    // Ilmassa kävelyn ja juoksun rytmi pysähtyy (muuten lantio keinui ja juoksun pomppu jatkui hypyn alla = tärinä)
    const grounded = this.onGround || this.swimming;
    if (grounded) this.rpTime = (this.rpTime + dt * rp.walkRate * rp.dur * askel + rp.dur) % rp.dur;
    // Juoksusykli: kaksi askelta 3,8 m:llä (6,2 m/s -> noin 3,3 askelta/s)
    if (moving && grounded) rp.runPhase = (rp.runPhase + dt * hs / 3.8) % 1;
    if (grounded && hs > 0.1) rp.sneakPh = ((rp.sneakPh || 0) + dt * hs / SNEAK_CYCLE * askel + 1) % 1;
    rp.idleW += ((moving ? 0 : 1) - rp.idleW) * Math.min(1, dt * 3.5);
    const iw = rp.idleW * rp.idleW * (3 - 2 * rp.idleW);
    this.idleTime = moving || this.swingT >= 0 || this.hammer || rp.skP > 0 || !this.onGround || this.punch || this.blocking || this.stumble || this.fightT > 0 || this.leftBusy ? 0 : (this.idleTime || 0) + dt;
    // Mixer kirjoittaa luun arvon vain, kun se muuttuu: palautetaan ensin animaation oma asento kaikille luille,
    // muuten alla olevat korjaukset kertautuisivat joka ruudulla paikallaan seistessä
    const B = rp.all;
    if (!rp.base) { rp.base = B.map((b) => b.quaternion.clone()); rp.hipBase = rp.hip ? rp.hip.position.clone() : null; }
    else { B.forEach((b, i) => b.quaternion.copy(rp.base[i])); if (rp.hip) rp.hip.position.copy(rp.hipBase); }
    rp.swRig.root.position.copy(rp.swRig.walkRoot);
    rp.mixer.setTime(this.rpTime);
    rp.swRig.walkRoot.copy(rp.swRig.root.position);
    B.forEach((b, i) => rp.base[i].copy(b.quaternion));
    if (rp.hip) rp.hipBase.copy(rp.hip.position);
    const walkW = 1 - iw, rw = run * walkW;
    // Lantio: syvempi keinunta (paino laskeutuu joka askeleella); juoksussa pystyliike tulee juoksusyklistä
    if (rp.hip) {
      const hp = rp.hip.position, hm = rp.hipMean;
      hp.y = hm.y + (hp.y - hm.y) * (1 + 0.9 * walkW);
      hp.lerp(hm, Math.max(run, rp.airW || 0));
    }
    // Kävely: pidempi askel ja laajempi käsien heilahdus (poikkeama syklin keskiasennosta x1,25-1,35)
    const ex = { thigh: 1 + 0.55 * walkW, shin: 1 + 0.45 * walkW, foot: 1 + 0.2 * walkW, twist: 1 };   // pitkä askel, ei liukumista
    rp.legs.forEach((b, i) => b.quaternion.copy(_q.copy(rp.legMean[i]).slerp(b.quaternion, ex[rp.legKind[i]])));
    const ea = [1 + 0.25 * walkW, 1 + 0.25 * walkW, 1 + 0.15 * walkW, 1 + 0.15 * walkW];
    rp.arms.forEach((b, i) => { if (b) b.quaternion.copy(_q.copy(rp.armMean[i]).slerp(b.quaternion, ea[i])); });
    m.root.updateMatrixWorld(true);
    if (run > 0.01) applyRun(rp, m.root, run, rp.runPhase); else rp.bounce = 0;
    // Paikallaan: koko asento lepoasentoon (pehmeä käyrä, ei nykäisyä)
    if (iw > 0.001) {
      B.forEach((b, i) => b.quaternion.slerp(rp.idleQ[i], iw));
      if (rp.hip) rp.hip.position.lerp(rp.idleHip, iw);
    }
    // Hyppy ja alastulo
    const inAir = !this.onGround && !this.swimming && (this.jumped || this.airT > 0.15);
    if (this.jumped && inAir) { rp.airW = 1; rp.airWV = 0; }   // hypyssä asento jatkuu ponnistuksesta suoraan
    else rp.airW = Math.max(0, Math.min(1, spring('airW', inAir ? 1 : 0, inAir ? 30 : 21)));   // maahan tullessa ilma-asento väistyy pehmeästi
    let dip = 0;
    if (rp.sneakW > 0.01) {
      let P = sneakPose(rp.sneakPh || 0, Math.min(1, hs / 0.9), rp.leg, SNEAK_DIP, sLean), d = SNEAK_DIP;
      if (rp.kneelW > 0.01) { const k = rp.kneelW * rp.kneelW * (3 - 2 * rp.kneelW); P = mixPose(P, kneelPose(rp.leg, sLean, rp.kneelSide || 0), k); d += (kneelDip(rp.leg) - SNEAK_DIP) * k; }
      applyPose(rp, m.root, rp.sneakW, P); dip = d * rp.sneakW;
    }
    if (this.porras?.b && this.onGround && !(rp.sneakW > 0.5)) {
      const S = this.porras, o = S.asento(this, this.talot, rp.leg, m.root.position.y, dt, legIK, m.inner.rotation.x, run), w = S.paino * S.paino * (3 - 2 * S.paino);
      if (w > 0.005) { applyPose(rp, m.root, w, o.P); dip = dip * (1 - w) + o.lasku * w; rp.bounce *= 1 - w; }
    }
    const skl = skn && kneelBoth(rp.leg, skn.hipH, skn.lean);
    if (skl) { applyPose(rp, m.root, rp.skW, skl.P); dip += (rp.leg.H0 - skn.hipH - dip) * rp.skW; }
    // Putoaminen korkealta: huitominen tai sekoilu
    const falling = !this.onGround && !this.swimming && this.fallMode > 0;
    rp.fallW = (rp.fallW || 0) + ((falling ? 1 : 0) - (rp.fallW || 0)) * Math.min(1, dt * (falling ? 5 : 14));
    if (!falling && this.onGround) rp.fallT = 0; else if (falling) rp.fallT = (rp.fallT || 0) + dt;
    // Ponnistus: kyykky (paino laskeutuu, kädet taakse), sitten ojentuminen maassa: lantio nousee kiihtyen
    // (korkeus ~ u², joten nopeus kasvaa tasaisesti irtoamisnopeuteen) ja kädet heilahtavat ylös
    const jp = this.jumpPrep;
    if (jp >= 0) {
      let P, w, dp;
      if (this.runJump) {
        const u = Math.min(1, jp / RUN_JUMP_T);
        // kopio: alla oleva reverse() ei saa kääntää jaettua vakiota (käänsi asennon joka ruudulla = raajat heiluivat)
        P = mixPose(LEAP, LEAP, 0); w = u * u * (3 - 2 * u); dp = RUN_JUMP_DIP * Math.sin(Math.PI * u);
        if (this.jumpLead) { P.leg.reverse(); P.arm.reverse(); }
      } else if (jp < JUMP_PREP_T) {
        const u = jp / JUMP_PREP_T, e = u * u * (3 - 2 * u);
        P = JUMP_PREP; w = e; dp = JUMP_DIP * e;
      } else {
        const u = Math.min(1, (jp - JUMP_PREP_T) / JUMP_PUSH_T);
        P = mixPose(JUMP_PREP, JUMP_TAKEOFF, u * u); w = 1;
        // kädet hidastuvat ylhäällä ennen irtoamista (eivät pysähdy kuin seinään)
        P.arm = mixPose(JUMP_PREP, JUMP_TAKEOFF, u * u * (3 - 2 * u)).arm; dp = JUMP_DIP * (1 - u * u);
        if (this.jumpLead) P.leg.reverse();
      }
      applyPose(rp, m.root, w, P); dip = dp; rp.prepW = w;
    } else if (rp.prepW > 0.01 && !this.jumped) {          // kyykky keskeytyi: palataan pehmeästi
      rp.prepW *= Math.max(0, 1 - dt * 12); applyPose(rp, m.root, rp.prepW, JUMP_PREP); dip = JUMP_DIP * rp.prepW;
    } else rp.prepW = 0;
    if (rp.airW > 0.01) {
      let P;
      if (!this.jumped && !inAir && rp.airP) P = rp.airP;   // alastulon jälkeen viimeinen ilma-asento häivytetään (ei vaihtoa toiseen asentoon = ei nykäisyä)
      else if (this.runJump && this.jumped) {
        // loikka: lennon aikana jalat ja kädet liikkuvat läpi koko liikkeen (ponnistus -> saksaus -> alastulo)
        P = leapPose(Math.min(1, this.airT / LEAP_FLIGHT));
        if (this.jumpLead) { P.leg.reverse(); P.arm.reverse(); }
      } else {
        const f = Math.max(-1, Math.min(1, this.vel.y / 4.9));
        P = mixPose(JUMP_FALL, JUMP_RISE, (f + 1) / 2);
        // irtoaminen: ensin jalat suorina ja kädet korkealla, sitten polvet nousevat
        if (this.jumped) { const k = Math.min(1, this.airT / 0.4); P = mixPose(JUMP_TAKEOFF, P, k * k * (3 - 2 * k)); }   // jalat jatkavat ojennuksesta
        if (this.jumpLead) P.leg.reverse();
      }
      if (this.jumped) rp.airP = P; else if (inAir) rp.airP = null;
      applyPose(rp, m.root, rp.airW, P);
    } else rp.airP = null;
    if (rp.fallW > 0.01) applyPose(rp, m.root, rp.fallW, fallPose(rp.fallT || 0, this.fallMode === 2));
    // Maassa makaaminen pitkän pudotuksen jälkeen ja ylösnousu kyykyn kautta
    let lieW = 0, upU = 0;
    if (this.getup) {
      const u = Math.min(1, this.getup.t / this.getup.dur);
      applyPose(rp, m.root, Math.sin(Math.PI * Math.min(1, u * 1.3)) * 0.95, JUMP_PREP);   // nousu kyykyn kautta
    } else if (this.knockT > 0) {
      const el = this.knockDur - this.knockT;
      if (el < KNOCK_LIE) lieW = 1; else { upU = Math.min(1, (el - KNOCK_LIE) / KNOCK_UP); lieW = 1 - upU * upU * (3 - 2 * upU); }
      applyPose(rp, m.root, lieW, LIE);
      if (upU > 0) applyPose(rp, m.root, Math.sin(Math.PI * upU) * 0.9, JUMP_PREP);
    }
    if (this.landT !== undefined && this.landT < 0.75 && this.onGround) {
      const t = this.landT, q = t / 0.095, lw = this.landAmt * q * Math.exp(1 - q);   // polvet joustavat ja oikenevat pehmeästi (vaimennettu jousi, ei kulmia käyrässä)
      if (lw > 0.01) { applyPose(rp, m.root, lw, LAND); dip = 0.15 * lw; }
      rp.landW = Math.max(0, lw);
    } else rp.landW = 0;
    // Suojassa tukeva asento paikallaan: jalat leveämmälle (reidet sivuille), vasen jalka hieman edessä, polvet joustossa
    // Jalkojen taisteluasennot vain, kun jalat ovat vapaina: ei hypyssä (ponnistus, ilma, alastulo), putoamisessa,
    // hiipiessä, uidessa eikä kaatuneena. Paino on liukuva (ei maakosketuksen totuusarvoa -> ei hyppäystä asentoon).
    const legFree = (1 - rp.skW) * (1 - (rp.airW || 0)) * (1 - (rp.prepW || 0)) * (1 - (rp.fallW || 0)) * (1 - (rp.landW || 0)) * (1 - (rp.sneakW || 0)) * (1 - (rp.swimW || 0)) * (this.knockT > 0 || this.getup ? 0 : 1);
    // Jalat nyrkkeilyssä ja kirveen heilautuksessa: asennossa polvet hieman koukussa (tasaisesti, ei heilahdusta).
    // Iskussa paino siirtyy eteen: vartalo liukuu eteen jalkaterien pysyessä maassa, ja lyövän puolen kantapää nousee
    // ja jalkaterä kiertyy päkiän varassa. Kirveen vauhdinotossa paino käy ensin takana.
    let fgw = (rp.guardW || 0) * (1 - (rp.blockW || 0)), drv = 0, ps = -1, amp = 0.07;
    if (this.punch) { drv = Math.max(0, punchDrive(this.punch.t)); ps = this.punch.side; fgw = Math.max(fgw, Math.min(1, this.punch.t / 0.08)); }
    const hC = this.hakC || 0, h0 = this.hak0 || 0, hW = this.swingT < 0 && this.hakP > 0 ? this.hakP * this.hakP * (3 - 2 * this.hakP) * hC : 0;   // hakkaamisen jatko, alkupaino ja jälkipaino
    const sPh = this.swingT >= 0 ? swingPhase(this.swingT, hC, h0) : null, sLeg = sPh && (this.swingKind === 'kilpi' ? bashLegs(this.swingT) : this.swingKind === 'keihas' ? spearLegs(this.swingT) : this.swingKind === 'louhinta' ? mineLegs(this.swingT, hC, h0) : this.swingKind ? kaivuJalat(rp, this.heldItem, kaiv) : this.swingTorch ? isClub(this.heldItem) || isAxe(this.heldItem) || isPick(this.heldItem) || isDig(this.heldItem) ? clubLegs(this.swingT, this.torchN) : torchLegs(this.swingT) : [sPh.w, sPh.drive, sPh.dip]);
    if (sLeg && !(this.swingKind && isDig(this.swingKind)) && this.swingKind !== 'louhinta') sLeg[2] *= 0.55;   // sarjassa lantio ei pumppaa
    const jal = taisteluJalat(rp, sLeg || (this.punch ? [1, drv, 0] : null), this.pos, this.facing, this.vel, iw * legFree, rp.leg, dt);
    if (hW > 0.005) fgw = Math.max(fgw, hW);
    const polje = poljenta(kaiv.tapa, kaiv.t); if (polje > 0) { const o = jal.leg[1], k = polje * kaiv.paino, y = kaivuAsento(rp, this.heldItem, kaiv)[2]; o.z += (0.52 - o.z) * k; o.y += (0.3 + y - o.y) * k; o.kp *= 1 - k; }   // jalka lavan olalle
    if (jal.w > 0.01) { fgw = Math.max(fgw, jal.w * (1 - (rp.blockW || 0))); if (!this.punch) { drv = jal.drive; ps = 1; amp = 0.08; } }   // takajalan kantapää nousee iskun mukana
    if ((rp.bowW || 0) > 0.005 && !sPh) { const b = bowLegs(rp.bowW, rp.bowD || 0); fgw = Math.max(fgw, b[0]); drv = b[1]; }   // jousella haara-asento, paino takajalalla
    if (this.shieldUp && this.shieldK === 'sarvikilpi' && (rp.blockW || 0) > 0.005) { const b = kilpiLegs(rp.blockW); fgw = Math.max(fgw, b[0]); if (!sPh) drv = b[1]; dip += b[2] * iw * legFree; }
    fgw *= iw * legFree;
    const shift = amp * drv * fgw;
    m.inner.position.z = shift + (skl ? skl.fwd * rp.skW : 0);
    if (fgw > 0.01) {
      // raskas, tukeva asento: jalat hieman haarassa (reidet sivuille), vasen jalka aavistuksen edessä, polvet joustossa
      const L = rp.leg, fd = FIGHT_DIP + jal.dip, hipH = L.H0 - fd;
      const leg = [0, 1].map((sd) => {
        const heel = sd === ps ? (this.punch ? Math.max(0, drv) : 0.6 * jal.kanta) : 0, J = jal.leg[sd];
        const [th, kn] = legIK(L, -shift / Math.max(fgw, 0.01) + J.z, 0.04 * heel + J.y, hipH);
        return [th - rp.kaivuL, kn, 0.45 * heel + 0.5 * J.kp - rp.kaivuL, J.ab];
      });
      applyPose(rp, m.root, fgw, { leg });
      if (rp.runBones[2]) rotateBoneAboutSide(rp.runBones[2], m.root, -jal.leg[0].ab * fgw, 0, 0, 1);
      if (rp.runBones[5]) rotateBoneAboutSide(rp.runBones[5], m.root, jal.leg[1].ab * fgw, 0, 0, 1);
      // kantapään kierto ulospäin (päkiä paikallaan)
      if (ps >= 0 && drv > 0.01) { const fb = rp.runBones[ps ? 5 : 2]; if (fb) rotateBoneAboutSide(fb, m.root, (ps ? -1 : 1) * (this.punch ? 0.35 : 0.2) * drv * fgw, 0, 1, 0); }
      dip += fd * fgw;
    }
    // Väistöaskel: ponnistus, matala harppaus jalat levällään väistön suuntaan, ja jousto alastulossa
    let dgW = 0, hop = 0; rp.dgL = null;
    if (rp.dg) {
      const G = rp.dg, a = G.dir - this.facing, f = Math.cos(a), s = Math.sin(a), t = G.t += dt;   // s > 0 = vasemmalle
      dgW = ss01(t / 0.09) * (1 - ss01((t - 0.36) / 0.26)) * legFree;
      const ext = ss01((t - 0.03) / 0.13) * (1 - 0.7 * ss01((t - 0.26) / 0.16)), air = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.07) / 0.25)));
      hop = 0.09 * air * dgW;
      const lab = 0.05 + 0.34 * Math.abs(s) * ext, dp = 0.09 + 0.07 * ss01((t - 0.26) / 0.1) + (1 - Math.cos(lab)) * 0.85, L = rp.leg, lead = f >= 0 ? 0 : 1;
      if (dgW > 0.01) {
        const leg = [0, 1].map((sd) => {
          const near = Math.abs(s) > 0.5 ? (sd === 0) === (s > 0) : sd === lead;   // suuntaan astuva jalka
          const [th, kn] = legIK(L, f * (sd === lead ? 0.27 : -0.24) * ext + (sd ? -0.04 : 0.05), (near ? 0.11 : 0.05) * air, L.H0 - dp);
          return [th, kn, near ? 0 : 0.35 * ext * air, lab];
        });
        applyPose(rp, m.root, dgW, { leg });
        if (rp.runBones[2]) rotateBoneAboutSide(rp.runBones[2], m.root, -lab * dgW, 0, 0, 1);
        if (rp.runBones[5]) rotateBoneAboutSide(rp.runBones[5], m.root, lab * dgW, 0, 0, 1);
      }
      dip = dip * (1 - dgW) + dp * dgW * dgW;   // polvikulman mukana lantio laskee neliöllisesti: jalat eivät painu maahan
      rp.dgL = { f, s, e: ss01(t / 0.1) * (1 - 1.5 * ss01((t - 0.2) / 0.16)) * (1 - ss01((t - 0.38) / 0.26)) };   // nojaus suuntaan, alastulossa vastaan
      if (t > 0.66) rp.dg = null;
    }
    const stW = (rp.blockW || 0) * iw * legFree * (1 - dgW);
    if (stW > 0.01) {
      const L = rp.leg, hipH = L.H0 - STANCE_DIP;
      const [t1, k1] = legIK(L, 0.11, 0, hipH), [t2, k2] = legIK(L, -0.09, 0, hipH);
      applyPose(rp, m.root, stW, { leg: [[t1, k1, 0, STANCE_AB], [t2, k2, 0, STANCE_AB]] });
      // jalkaterät takaisin maan suuntaisiksi (reiden sivukallistus kumotaan nilkasta)
      if (rp.runBones[2]) rotateBoneAboutSide(rp.runBones[2], m.root, -STANCE_AB * stW, 0, 0, 1);
      if (rp.runBones[5]) rotateBoneAboutSide(rp.runBones[5], m.root, STANCE_AB * stW, 0, 0, 1);
      dip = dgW > 0 ? (Math.sqrt(Math.max(0, dip)) * (1 - stW) + Math.sqrt(STANCE_DIP) * stW) ** 2 : dip + STANCE_DIP * stW;
    }
    dip -= hop;
    // juoksussa paino siirtyy tukijalan päälle ja lantio kiertyy askeleen mukana (hartiat kiertyvät vastaan)
    const rk = this.swimming ? 0 : rw * (1 - (rp.airW || 0));
    m.inner.position.x = 0.016 * Math.cos(2 * Math.PI * (rp.runPhase - 0.18)) * rk;
    m.inner.position.y = 0.9 + (this.swimming ? 0 : rp.bounce * rw * (1 - (rp.airW || 0))) - dip;
    const t = this.time, idle = iw;
    const breath = Math.sin(t * 2 * Math.PI / 4.2);           // rauhallinen hengitys, noin 4 s
    m.inner.rotation.z = Math.sin(t * 0.45) * 0.008 * idle + (rp.turnL || 0) * 0.4;   // painonsiirto jalalta toiselle
    // rintauinnissa vartalo ei kierry sivuttain (se kuului kroolaukseen ja teki käsistä epäsymmetriset);
    // sisävedossa hartiat nousevat hieman vedestä ja liu'ussa painuvat
    m.inner.rotation.y = -0.055 * Math.cos(2 * Math.PI * (rp.runPhase - 0.85)) * rk;
    if (SB) {
      // Asennon tukipiste vaihtuu polkemisesta vaakauintiin nopeammin kuin
      // fysiikan kelluntajousi. Tasaa vain normaali syvyysero pinnalla.
      if (this.swimming) rp.swOffset = THREE.MathUtils.clamp(WATER_LEVEL + SB.depth - this.visY, -.37, .37);
      m.inner.position.y += (SB.heave + rp.swOffset) * rp.swimW;
    }
    // korkealta pudotessa vartalo alkaa pyöriä (satunnaiseen suuntaan, kiihtyen): kyljelleen, pää alaspäin...
    if (this.fallMode === 2 && !this.onGround) {
      if (!rp.spin) rp.spin = { x: (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random() * 1.6), z: (Math.random() - 0.5) * 2.4, ax: m.inner.rotation.x, az: 0 };
      const k = Math.min(1, (rp.fallT || 0) / 0.7);
      rp.spin.ax += rp.spin.x * k * dt; rp.spin.az += rp.spin.z * k * dt;
      m.inner.rotation.x = rp.spin.ax; m.inner.rotation.z = rp.spin.az;
    } else if (this.knockT > 0 && !this.getup) {
      // tömähdys selälleen: pyörimiskulmasta lähin vastaava asento, sitten makuulle ja ylös
      const el = this.knockDur - this.knockT, wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
      if (rp.spin) { rp.lie0 = [-1.45 + wrap(rp.spin.ax + 1.45), wrap(rp.spin.az)]; rp.spin = null; }
      const l0 = rp.lie0 || [m.inner.rotation.x, 0], k = Math.min(1, el / 0.12);
      m.inner.rotation.x = (l0[0] + (-1.45 - l0[0]) * k) * lieW;
      m.inner.rotation.z = l0[1] * (1 - k) * lieW;
      m.inner.position.y = 0.9 - 0.72 * lieW - 0.25 * Math.sin(Math.PI * upU);
    } else { rp.spin = null; rp.lie0 = null; }
    // Raskas kävely: ylävartalo keinuu tukijalan päälle lantion sivuliikkeen tahdissa
    const sway = rp.hip ? (rp.hip.position.x - rp.hipMean.x) / 2.4 : 0;
    if (Math.abs(rp.lantioY) > 0.01 && rp.hip && rp.sp2) {   // lantio menosuuntaan, hartiat pysyvät katseen suunnassa
      m.root.updateMatrixWorld(true); const y = rp.lantioY * legFree, h = y * 0.72;
      rotateBoneAboutSide(rp.hip, m.root, h, 0, 1, 0); rp.hip.updateMatrixWorld(true);
      for (const i of [0, 3]) if (rp.runBones[i]) rotateBoneAboutSide(rp.runBones[i], m.root, y - h, 0, 1, 0);
      const S = [rp.sp1, rp.sp2, rp.sp3].filter(Boolean); for (const b of S) { rotateBoneAboutSide(b, m.root, -h / S.length, 0, 1, 0); b.updateMatrixWorld(true); }
    }
    // Raatajan asento: selkä kumarassa eteenpäin, kaula ja pää kompensoivat (katse eteen)
    m.root.updateMatrixWorld(true);
    if (rp.sp2) {
      rotateBoneAboutSide(rp.sp2, m.root, 0.09 + 0.04 * rw + 0.14 * (rp.sneakW || 0) + (rp.accL || 0) * 0.55);   // hiipiessä vyötäröltä eteen
      rotateBoneAboutSide(rp.sp2, m.root, 0.045 * sway * walkW * (1 - 0.6 * run) + (rp.turnL || 0) * 0.6, 0, 0, 1); rp.sp2.updateMatrixWorld(true);
    }
    // askeleen isku tuntuu ylävartalossa hieman jäljessä
    if (rp.sp3) { rotateBoneAboutSide(rp.sp3, m.root, 0.07 - 0.01 * rw - 0.022 * breath * idle - 0.028 * Math.cos(4 * Math.PI * (rp.runPhase - 0.49)) * rk); rp.sp3.updateMatrixWorld(true); }
    if (rp.head && rw > 0.01) { rotateBoneAboutSide(rp.neck, m.root, -0.02 * rw); rp.neck.updateMatrixWorld(true); rotateBoneAboutSide(rp.head, m.root, 0.03 * rw); rp.head.updateMatrixWorld(true); }   // katse eteen, kun vartalo nojaa vähän
    if (rp.shL) { rotateBoneAboutSide(rp.shL, m.root, 0.03 * breath * idle, 0, 0, 1); rp.shL.updateMatrixWorld(true); }
    if (rp.shR) { rotateBoneAboutSide(rp.shR, m.root, -0.03 * breath * idle, 0, 0, 1); rp.shR.updateMatrixWorld(true); }
    // Joutilaana: katse harhailee (pienet nopeat siirtymät ja hento pään keinunta), välillä hahmo vilkuilee
    // kummastuneena ympärilleen tai rapsuttaa käsivarttaan. Mikä tahansa tekeminen keskeyttää.
    const L = rp.look;
    const calm = this.idleTime > 1.5 && this.onGround && !this.swimming && (rp.sneakW || 0) < 0.1 && !this.getup && !(this.knockT > 0) && this.swingT < 0;
    if (calm) {
      const cr = this.calmRate || 1;
      L.next -= dt * cr;
      if (L.next <= 0) {
        const big = this.idleTime > 6 && Math.random() < 0.22;   // välillä pidempi vilkaisu sivulle tai maahan
        L.ty = big ? (Math.random() * 2 - 1) * 0.7 : L.ty * 0.4 + (Math.random() - 0.5) * 0.36;
        L.tp = big && Math.random() < 0.3 ? 0.25 : (Math.random() - 0.55) * 0.14;
        L.fast = !big;
        L.next = big ? 2.2 + Math.random() * 3 : 0.5 + Math.random() * 2.2;
      }
      rp.actCd = (rp.actCd ?? 7 + Math.random() * 5) - dt * cr;
      if (!rp.act && rp.actCd <= 0 && this.idleTime > 5 && this.unarmed) {   // vain tyhjin käsin: työkalu menisi kehosta läpi (ohje 306)
        // vuorottelu: sama liike ei toistu peräkkäin, ja rapsutus tulee vähintään joka toisella kerralla
        // (ennen puhdas arpa: pitkä tympääntyminen saattoi toistua monesti ja rapsutus jäädä näkemättä)
        const prev = rp.lastAct;
        const opts = prev === 'scratch' ? ['look', 'bored'] : ['scratch'];
        const type = opts[(Math.random() * opts.length) | 0];
        rp.lastAct = type;
        const side = Math.random() < 0.5 ? 1 : -1;
        rp.act = type === 'look' ? { type, t: 0, dur: 4.4, side } : type === 'scratch' ? { type, t: 0, dur: 5.2 } : { type, t: 0, dur: 10.5, side };
        rp.actCd = 10 + Math.random() * 10;
      }
    } else {
      L.ty = 0; L.tp = 0; L.next = 0.6 + Math.random(); rp.actCd = null;
      if (rp.act && rp.act.out === undefined && !rp.act.force) rp.act.out = 0;   // liikkeelle lähtiessä joutilas asento häivytetään (ei hetkessä)
    }
    if (!this.unarmed && rp.act && !rp.act.force && !rp.act.quick) { rp.act.quick = true; rp.act.out = Math.max(rp.act.out || 0, 0); }   // työkalu käteen kesken joutoliikkeen: kädet nopeasti vapaiksi
    rp.armedP = Math.min(1, Math.max(0, (rp.armedP || 0) + (this.unarmed ? -dt : dt) / 0.2));
    const le = Math.min(1, dt * (L.fast ? 7 : 2.2) * (this.calmRate || 1));
    L.yaw += (L.ty - L.yaw) * le; L.pitch += (L.tp - L.pitch) * le;
    // pään hento keinunta ja toiminnot: [kierto, nyökkäys, kallistus]
    rp.calmW = (rp.calmW || 0) + ((calm ? 1 : 0) - (rp.calmW || 0)) * Math.min(1, dt * 1.5);
    let aY = (Math.sin(t * 0.37) * 0.035 + Math.sin(t * 0.83 + 1) * 0.015) * rp.calmW;
    let aP = Math.sin(t * 0.29 + 2) * 0.02 * rp.calmW, aR = Math.sin(t * 0.21) * 0.03 * rp.calmW, scr = 0, bor = 0, sky = 0, wipe = 0;
    const A = rp.act;
    if (A) {
      A.t += dt * (A.type !== 'shake' && this.calmRate < 1 ? 0.7 : 1);
      let fo = 1;
      if (A.out !== undefined) { A.out += dt * (A.quick ? 2 : 1); fo = 1 - sstep01(A.out / 0.4); }   // häivytys 0,4 s
      const e = sstep01(A.t / 0.5) * sstep01((A.dur - A.t) / 0.7) * fo;
      if (A.type === 'shake') {   // vedestä noustessa: pää pudistuu nopeasti, sitten käsi pyyhkäisee kasvoja
        const sh = keyAt([[0, 0], [0.2, 1], [0.85, 1], [1.15, 0]], A.t);
        aY += Math.sin(A.t * 19) * 0.36 * sh * (1 - A.t * 0.45); aR += Math.sin(A.t * 19 + 1.2) * 0.1 * sh; aP += 0.12 * sh;   // noin 3 heilautusta/s
        L.ty = 0; L.tp = 0;
        // oikealla, tai vasemmalla, jos oikeassa on työkalu (ohje 508); ei lainkaan, jos molemmat kädet ovat varatut
        if (A.kasi === undefined && A.t > 0.9) A.kasi = this.unarmed && !this.shieldR ? 1 : this.leftBusy || this.shieldUp || this.torchL ? -1 : 0;
        A.varattu = Math.min(1, Math.max(0, (A.varattu || 0) + ((A.kasi === 1 ? !this.unarmed : this.leftBusy || this.shieldUp || this.torchL || this.swingT >= 0) ? dt : -dt) / 0.2));
        wipe = A.kasi >= 0 ? keyAt([[0, 0], [0.95, 0], [1.35, 1], [2.1, 1], [2.55, 0]], A.t) * (1 - sstep01(A.varattu)) : 0;
        aP += 0.18 * wipe;
      } else if (A.type === 'look') {   // kummastunut vilkuilu: sivulle, toiselle sivulle pää kallellaan, takaisin
        const k = keyAt([[0, 0], [0.7, 0.8], [1.5, 0.8], [2.4, -0.85], [3.3, -0.85], [4.0, 0]], A.t) * A.side;
        aY += k * e; aP += -0.07 * e * Math.abs(k); aR += keyAt([[0, 0], [2.2, 0], [2.7, 0.16], [3.3, 0.16], [3.9, 0]], A.t) * A.side * e;
        L.ty = 0; L.tp = 0;
      } else if (A.type === 'bored') {   // tympääntyminen: kädet puuskaan, jalka naputtaa, katse pälyilee taivaalle
        bor = sstep01(A.t / 1.1) * sstep01((A.dur - A.t) / 1.0) * fo;
        // katse nousee hitaasti taivaalle, viipyy, laskee; huokauksen jälkeen pää painuu hetkeksi; lopuksi lyhyt vilkaisu ylös
        sky = keyAt([[0, 0], [2.6, 0], [4.0, -0.5], [5.0, -0.46], [6.0, 0], [6.3, 0.09], [7.2, 0.06], [7.7, 0], [8.7, -0.3], [9.1, -0.3], [9.9, 0]], A.t) * bor;
        aP += sky; aR += sky * -0.16 * A.side + keyAt([[0, 0], [1.2, 0.05], [6.2, 0.05], [7.0, -0.07], [9.5, -0.04], [10.5, 0]], A.t) * A.side * bor;
        aY += keyAt([[0, 0], [2.6, 0], [4.0, 0.18], [5.0, 0.26], [6.0, 0.04], [7.7, 0.02], [8.7, -0.22], [9.1, -0.25], [9.9, 0]], A.t) * A.side * bor;
        L.ty *= 1 - bor; L.tp *= 1 - bor;
      } else {   // käsivarren rapsutus: katse vasempaan kyynärvarteen
        scr = e; aY += 0.32 * e; aP += 0.38 * e; L.ty *= 1 - e; L.tp *= 1 - e;
      }
      if (A.t >= A.dur || (A.out !== undefined && A.out > 0.4)) rp.act = null;
    }
    if (rp.sp3 && Math.abs(aY) > 0.05) { rotateBoneAboutSide(rp.sp3, m.root, aY * 0.18, 0, 1, 0); rp.sp3.updateMatrixWorld(true); }
    if (rp.neck) {
      rotateBoneAboutSide(rp.neck, m.root, -0.1 - 0.05 * rw + L.pitch * 0.4 - (0.3 - 0.22 * (rp.kneelW || 0)) * (rp.sneakW || 0));
      rotateBoneAboutSide(rp.neck, m.root, (L.yaw + aY) * 0.4, 0, 1, 0);
      rotateBoneAboutSide(rp.neck, m.root, aP * 0.4); rp.neck.updateMatrixWorld(true);
    }
    if (rp.head) {
      rotateBoneAboutSide(rp.head, m.root, -0.06 - 0.02 * rw + L.pitch * 0.6 + 0.012 * breath * idle - (0.12 - 0.08 * (rp.kneelW || 0)) * (rp.sneakW || 0));
      rotateBoneAboutSide(rp.head, m.root, (L.yaw + aY) * 0.6, 0, 1, 0);
      rotateBoneAboutSide(rp.head, m.root, aP * 0.6);
      if (Math.abs(aR) > 1e-4) rotateBoneAboutSide(rp.head, m.root, aR, 0, 0, 1);
    }
    // silmät: nopeat katseen hypähdykset (katse johtaa, pää seuraa perässä) ja räpäytykset
    const E = rp.eyes ||= { y: 0, p: 0, ty: 0, tp: 0, next: 0, blink: 3 };
    E.next -= dt;
    if (E.next <= 0) {
      E.ty = clampA((Math.random() - 0.5) * 0.45 * rp.calmW + (L.ty - L.yaw) * 0.7, 0.4);
      E.tp = clampA((Math.random() - 0.5) * 0.18 * rp.calmW + (L.tp - L.pitch) * 0.5 + (scr ? 0.25 : 0) + sky * 0.5, 0.3);
      E.next = 0.3 + Math.random() * 1.9;
    }
    const ek = Math.min(1, dt * 30);
    E.y += (E.ty - E.y) * ek; E.p += (E.tp - E.p) * ek;
    for (const eb of [rp.eyeL, rp.eyeR]) if (eb) { rotateBoneAboutSide(eb, m.root, E.y, 0, 1, 0); rotateBoneAboutSide(eb, m.root, E.p); }
    E.blink -= dt;
    if (E.blink < 0) {
      const bl = Math.sin(Math.min(1, -E.blink / 0.17) * Math.PI);
      for (const lb of [rp.lidL, rp.lidR]) if (lb) rotateBoneAboutSide(lb, m.root, bl * EYELID);
      if (E.blink < -0.17) E.blink = 1.8 + Math.random() * 4.5 - (Math.random() < 0.15 ? 1.6 : 0);
    }
    // Kädet roikkuvat luonnollisesti; kävellessä hieman irti kyljistä. Paikallaan pieni hengityksen tahtinen liike.
    const abd = (0.02 + 0.05 * walkW) * (1 - run);       // juoksun kädet tulevat juoksusyklistä
    const swayL = (Math.sin(t * 0.9) * 0.03 + breath * 0.012) * idle, swayR = (Math.sin(t * 0.9 + 2.1) * 0.03 + breath * 0.012) * idle;
    if (rp.upL) {
      rotateBoneAboutSide(rp.upL, m.root, abd + 0.012 * breath * idle, 0, 0, 1);
      rotateBoneAboutSide(rp.upL, m.root, swayL); rp.upL.updateMatrixWorld(true);
    }
    if (rp.upR && this.swingT < 0) {
      rotateBoneAboutSide(rp.upR, m.root, -abd - 0.012 * breath * idle, 0, 0, 1);
      rotateBoneAboutSide(rp.upR, m.root, swayR);
    }
    // Kyynärpäät: kävellen lähes suorat (juoksussa koukistus tulee juoksusyklistä)
    const elb = -0.12 * walkW * (1 - run);
    if (rp.loL) rotateBoneAboutSide(rp.loL, m.root, elb);
    if (rp.loR && this.swingT < 0) rotateBoneAboutSide(rp.loR, m.root, elb);
    // rapsutus: vasen kyynärvarsi vatsan eteen, oikea käsi hieroo sitä
    // kasvojen pyyhkäisy (oikea käsi nousee kasvoille ja pyyhkäisee sivulle)
    // (IK swim.js:ssä, tehdään animaation lopuksi)
    rp.wipeW = wipe > 0.001 && rp.act ? wipe : 0;
    rp.wipeK = rp.act?.kasi === 0 ? 0 : 1; rp.wipeR = rp.wipeK ? rp.wipeW : 0;
    rp.wipeS = rp.wipeW ? Math.min(1, Math.max(0, (rp.act.t - 1.35) / 0.75)) : 0;
    if (scr > 0.001) {
      const rub = Math.sin(rp.act.t * 9) * 0.55 * sstep01((rp.act.t - 0.6) / 0.3) * sstep01((rp.act.dur - 0.9 - rp.act.t) / 0.3);   // pieni, siisti raapiminen (sormet käsivarrella)
      if (rp.upL) { rotateBoneAboutSide(rp.upL, m.root, -0.18 * scr); rotateBoneAboutSide(rp.upL, m.root, -0.12 * scr, 0, 1, 0); }
      if (rp.loL) { rotateBoneAboutSide(rp.loL, m.root, -1.35 * scr); rotateBoneAboutSide(rp.loL, m.root, -0.35 * scr, 0, 1, 0); }
      if (rp.upR) { rotateBoneAboutSide(rp.upR, m.root, (-0.42 + rub * 0.06) * scr); rotateBoneAboutSide(rp.upR, m.root, (0.45 + rub * 0.1) * scr, 0, 1, 0); }
      if (rp.loR) { rotateBoneAboutSide(rp.loR, m.root, -1.2 * scr); rotateBoneAboutSide(rp.loR, m.root, (1.2 + rub * 0.12) * scr, 0, 1, 0); }
    }
    // Tympääntyminen: kädet puuskassa (vasen kyynärvarsi alla, oikea päällä ja edempänä, kädet vastakkaisilla
    // olkavarsilla), paino vasemmalla jalalla (lantio kallistuu, selkä kaartuu vastakkaiseen suuntaan), oikea jalka
    // rennosti polvesta koukussa naputtaa päkiällä kahdessa jaksossa ja koko vartalo hytkyy tahdissa. Välissä huokaus.
    if (bor > 0.001) {
      const P = [-0.3, 0.04, 0, -1.16, -1.2, -0.36, -0.04, 0, -1.22, 1.28];
      const at = rp.act.t;
      const sigh = keyAt([[0, 0], [5.6, 0], [6.2, 1], [6.5, 1], [7.3, -0.25], [7.8, 0]], at) * bor;
      const burst = sstep01((at - 1.3) / 0.4) * sstep01((4.2 - at) / 0.4) + sstep01((at - 7.2) / 0.4) * sstep01((9.6 - at) / 0.4);
      const tap = Math.pow(Math.max(0, Math.sin(at * 2 * Math.PI * 1.7)), 0.8) * burst * bor;
      const [thR, shnR, ftR] = [rp.runBones[3], rp.runBones[4], rp.runBones[5]];
      // rento oikea jalka: polvi hieman koukussa ja eteen, kantapää maassa
      if (thR) { rotateBoneAboutSide(thR, m.root, (-0.12 - 0.008 * tap) * bor); rotateBoneAboutSide(thR, m.root, -0.05 * bor, 0, 0, 1); thR.updateMatrixWorld(true); }
      if (shnR) { rotateBoneAboutSide(shnR, m.root, (0.2 + 0.008 * tap) * bor); shnR.updateMatrixWorld(true); }
      if (ftR) rotateBoneAboutSide(ftR, m.root, -0.08 * bor - 0.17 * tap);
      m.inner.rotation.z += 0.022 * bor;                          // paino vasemmalle jalalle
      m.inner.position.y -= 0.006 * bor + 0.0015 * tap;            // painon laskeutuminen ja hytkyntä
      if (rp.sp2) { rotateBoneAboutSide(rp.sp2, m.root, (-0.045 + 0.006 * tap) * bor, 0, 0, 1); rotateBoneAboutSide(rp.sp2, m.root, -0.02 * sigh); rp.sp2.updateMatrixWorld(true); }
      if (rp.sp3) { rotateBoneAboutSide(rp.sp3, m.root, -0.04 * sigh); rp.sp3.updateMatrixWorld(true); }
      if (rp.shL) { rotateBoneAboutSide(rp.shL, m.root, 0.13 * sigh, 0, 0, 1); rp.shL.updateMatrixWorld(true); }
      if (rp.shR) { rotateBoneAboutSide(rp.shR, m.root, -0.13 * sigh, 0, 0, 1); rp.shR.updateMatrixWorld(true); }
      if (rp.upL) { rotateBoneAboutSide(rp.upL, m.root, P[0] * bor); rotateBoneAboutSide(rp.upL, m.root, P[1] * bor, 0, 0, 1); rotateBoneAboutSide(rp.upL, m.root, P[2] * bor, 0, 1, 0); rp.upL.updateMatrixWorld(true); }
      if (rp.loL) { rotateBoneAboutSide(rp.loL, m.root, P[3] * bor); rotateBoneAboutSide(rp.loL, m.root, P[4] * bor, 0, 1, 0); }
      if (rp.upR) { rotateBoneAboutSide(rp.upR, m.root, P[5] * bor); rotateBoneAboutSide(rp.upR, m.root, P[6] * bor, 0, 0, 1); rotateBoneAboutSide(rp.upR, m.root, P[7] * bor, 0, 1, 0); rp.upR.updateMatrixWorld(true); }
      if (rp.loR) { rotateBoneAboutSide(rp.loR, m.root, P[8] * bor); rotateBoneAboutSide(rp.loR, m.root, P[9] * bor, 0, 1, 0); }
    }
    // Lyöntiin kääntyessä ylävartalo ja pää johtavat: selkä ja kaula kiertyvät jäljellä olevaa käännöstä kohti
    rp.twist = (rp.twist || 0) + ((this.swingT >= 0 ? Math.max(-1.1, Math.min(1.1, this.swingTurn || 0)) : 0) - (rp.twist || 0)) * Math.min(1, dt * 22);
    if (Math.abs(rp.twist) > 1e-3) {
      m.root.updateMatrixWorld(true);
      for (const [b, k] of [[rp.sp2, 0.3], [rp.sp3, 0.35], [rp.neck, 0.35]]) {
        if (!b) continue;
        rotateBoneAboutSide(b, m.root, rp.twist * k, 0, 1, 0);
        b.updateMatrixWorld(true);
      }
    }
    const NY = horjuAika(this, dt);   // vihollisen osuma nytkäyttää ylävartaloa
    if (NY[0] || NY[1]) { m.root.updateMatrixWorld(true); for (const [b, q] of [[rp.runBones?.[10], 0.35], [rp.sp2, 0.6], [rp.sp3, 0.6], [rp.neck, 0.5]]) if (b) { rotateBoneAboutSide(b, m.root, NY[0] * q); rotateBoneAboutSide(b, m.root, NY[1] * q, 0, 0, 1); b.updateMatrixWorld(true); } }
    // hudin horjahdus: ylävartalo jatkaa iskun suuntaan ja kumartuu, pää yrittää pysyä pystyssä, sitten oikaistaan hitaasti
    const S = this.stumble, se = S ? ss01(S.t / Math.min(0.3, S.dur * 0.4)) * (1 - ss01((S.t - S.dur * 0.42) / (S.dur * 0.58))) * S.amp : 0;
    rp.stW = (rp.stW || 0) + (se - (rp.stW || 0)) * Math.min(1, dt * 20); if (S) rp.stDir = S.dir;
    if (rp.stW > 1e-3) {
      const e = rp.stW * (1 - (rp.blockW || 0)) * (1 - (rp.swimW || 0)), d = rp.stDir || 0;
      m.root.updateMatrixWorld(true);
      for (const [b, ln, tw, si] of [[rp.runBones?.[10], 0.1, 0.1, 0.05], [rp.sp2, 0.17, 0.16, 0.08], [rp.sp3, 0.13, 0.16, 0.07], [rp.neck, -0.14, -0.2, -0.08], [rp.head, -0.08, -0.12, -0.06]]) {
        if (!b) continue;
        rotateBoneAboutSide(b, m.root, tw * d * e, 0, 1, 0); rotateBoneAboutSide(b, m.root, -si * d * e, 0, 0, 1); rotateBoneAboutSide(b, m.root, (ln + (d ? 0 : ln * 0.35)) * e); b.updateMatrixWorld(true);
      }
    }
    // väistön nojaus ja torjunnan työntö eteen
    this.parryT = Math.min(9, (this.parryT ?? 9) + dt);
    const pu = rp.parryW = ss01(this.parryT / 0.14) * (1 - ss01((this.parryT - 0.16) / 0.32)), DL = rp.dgL;
    if (DL || pu > 0.001) {
      m.root.updateMatrixWorld(true);
      const f = (DL ? DL.f * DL.e * 0.3 : 0) + pu * 0.2, s = DL ? DL.s * DL.e * 0.3 : 0;
      for (const [b, k] of [[rp.runBones?.[10], 0.35], [rp.sp2, 0.4], [rp.sp3, 0.3], [rp.neck, -0.35], [rp.head, -0.25]]) {
        if (!b) continue;
        rotateBoneAboutSide(b, m.root, f * k); rotateBoneAboutSide(b, m.root, -s * k, 0, 0, 1); b.updateMatrixWorld(true);
      }
    }
    // ragdollista ylösnousu: animaation asento sekoittuu nuken viimeisestä asennosta
    if (this.getup) {
      const G = this.getup;
      G.t += dt;
      const u = Math.min(1, G.t / G.dur), e = u * u * (3 - 2 * u);
      for (const [b, q] of G.q) { _q.copy(b.quaternion); b.quaternion.copy(q).slerp(_q, e); }
      G.hip.position.lerpVectors(G.hp, _v3.copy(G.hip.position), e);
      if (u >= 1) this.getup = null;
    }
    // Sovita lopuksi käsivarsien asennot ja ratkaise polvien koukistus nilkkojen radoista.
    if ((rp.swimW || 0) > 0.01) {
      m.root.updateMatrixWorld(true);
      swimLimbs(rp, this.facing, rp.swimW);
    }
    if (rp.wipeW > 0.001) { m.root.updateMatrixWorld(true); wipeFace(rp, this.facing, rp.wipeW, rp.wipeS, rp.wipeK, this.time); }
    // Lähitaistelu nyrkein (src/fight.js): nyrkkeilyasento lyönnin jälkeen hetken, suojaus nopeasti kädet kasvoille
    const fighting = this.unarmed && !this.swimming && this.alive && !(this.knockT > 0) && this.swingT < 0;
    // Painot ajastettuina ja pehmeästi (smoothstep): liike alkaa ja päättyy levosta. Eksponentiaalinen lähestyminen
    // heitti käden ensimmäisessä kuvassa 25 cm (nykäys suojan alussa).
    const ramp = (p, on, up, down) => Math.min(1, Math.max(0, (p || 0) + (on ? dt / up : -dt / down)));
    const sm = (x) => x * x * (3 - 2 * x);
    rp.guardP = ramp(rp.guardP, fighting && (this.fightT > 0 || this.punch), 0.3, 0.6);   // asento häipyy iskun jälkeen
    rp.blockP = ramp(rp.blockP, this.blocking || !!this.dodge || pu > 0.05, 0.27 - 0.08 * pu, 0.4);
    rp.guardW = sm(rp.guardP); rp.blockW = sm(rp.blockP); rp.loysaP = ramp(rp.loysaP, !!this.loysa && this.blocking && pu < 0.05, 0.3, 0.3); rp.loysaW = sm(rp.loysaP);
    // Taisteluhengitys: syvempi ja tiheämpi kuin levossa, kiihtyy kun kestävyys on vähissä (rinta ja hartiat nousevat,
    // kädet seuraavat hartioita)
    const exert = 1 - this.stamina / this.maxSt;
    rp.fBreathPh = ((rp.fBreathPh || 0) + dt * 2 * Math.PI / (2.6 - 1.2 * exert)) % (2 * Math.PI);
    rp.fBreath = Math.sin(rp.fBreathPh) * (0.8 + 0.4 * exert);
    rp.flinch = Math.max(0, (rp.flinch || 0) - dt * 3.5);
    rp.hitS = (rp.hitS || 0) + (rp.flinch * rp.flinch - 1.1 * pu - (rp.hitS || 0)) * (1 - Math.exp(-24 * dt));   // osuma suojaan painaa asetta nopeasti mutta ei yhdessä ruudussa
    if (rp.taraT < 0.6) { rp.taraT += dt; rp.tara = rp.taraT < 0.6 ? 0.34 * Math.min(1, rp.taraT / 0.06) * Math.exp(-6 * rp.taraT) * Math.sin(rp.taraT * 40) : 0; }   // jälkitärinä
    // uimaan mentäessä taisteluasennot häipyvät uinnin alle (ei hyppäystä vedenrajassa)
    const dry = 1 - (rp.swimW || 0);
    // esineen oma torjunta-asento (axe.js GUARDS) korvaa nyrkkisuojan
    const guard = this.leftBusy || this.shieldR ? 'vasen' : this.heldItem === 'jousi' ? 'jousi' : oneHand(this.heldItem) ? 'soihtu' : GUARDS[this.heldItem] && this.heldItem; if (guard) rp.itemGuard = guard;
    rp.itemGP = ramp(rp.itemGP, !!guard, 0.12, 0.12);
    const igW = sm(Math.max(0, rp.blockP - 0.3) / 0.7) * sm(rp.itemGP) * dry,   // ensin esine irti olalta, sitten eteen: varsi ei kulje pään läpi
      fistBlock = rp.blockW * (1 - sm(rp.itemGP));
    const P = this.punch && !this.swimming ? this.punch : null;
    const rot = (b, a, x, y, z) => rotateBoneAboutSide(b, m.root, a, x, y, z);
    if (dry > 0.01 && (rp.guardW > 0.01 || rp.blockW > 0.01 || P)) {
      m.root.updateMatrixWorld(true);
      rp.fFacing = this.facing;
      fightBody(rp, rot, rp.guardW * (1 - rp.blockW) * dry, rp.blockW * dry, P, this.time);
      m.root.updateMatrixWorld(true);
      fightArms(rp, this.facing, rp.guardW * dry, fistBlock * dry, P, this.time, rp.flinch - 2.2 * pu);   // paino max(asento, suoja): ei notkahdusta siirtymässä
    }
    m.root.updateMatrixWorld(true); carrySway(rp, this.facing, dt);   // käsivarren oma heilahdus talteen ennen esineen kantoa
    // Kirveen (ja muiden varrellisten) heilautus: vartalo, oikea käsi kaarella ja vasen tasapainona (src/axe.js)
    const kaksin = isKaksin(this.heldItem) && this.swingTorch && this.swingT >= 0;   // kahden käden taisteluisku (kaksin.js)
    const tSwing = this.swingT >= 0 && !!this.swingTorch && !kaksin;   // soihdulla huitominen omalla liikkeellään (torchfight.js)
    const kSwing = this.swingT >= 0 && dry > 0.01 ? (kaksin ? 'kaksin' : this.swingKind) : null; let kM = kSwing === 'kilpi' ? bashMotion(this.swingT, this.shieldK) : kSwing === 'louhinta' ? mineMotion(this.swingT, hC, h0) : null;
    let kItem = kSwing === 'kilpi' ? null : kSwing === 'louhinta' ? 'sarvikuokka' : kSwing;
    if (hW > 0.005 && this.hakKind) { kM = mineMotion(1.5, 1); kM.w = hW; kItem = this.hakItem; }   // viimeisen iskun jälkeen
    // keihäs: pistojen välillä varsi jää hetkeksi valmiiksi eikä laske joka iskun jälkeen
    if (kSwing === 'keihas') { rp.spT = this.time; rp.spN = this.torchN; }
    rp.spearP = this.heldItem === 'keihas' && !this.swimming ? ramp(rp.spearP, kSwing === 'keihas' || this.time - (rp.spT ?? -9) < 0.3, 0.26, 0.42) : 0;
    if (rp.spearP > 0.005) { kM = spearMotion(kSwing === 'keihas' ? this.swingT : -1, rp.spN || 0, curve); kM.w = sm(rp.spearP); kItem = 'keihas'; }
    // kvartsikirves ja sarvihakku: varsi jää samalla tavalla iskujen välissä valmiiksi kaksin käsin
    if (kaksin) rp.kaT = this.time;
    rp.kaksinP = isKaksin(this.heldItem) && !this.swimming && (kaksin || this.swingT < 0) ? ramp(rp.kaksinP, kaksin || this.time - (rp.kaT ?? -9) < 0.12, 0.24, 0.42) : 0;
    if (rp.kaksinP > 0.005 || kaksin) { kM = kaksinMotion(rp, this.heldItem, kaksin ? { id: this.torchId, n: this.torchN, t: this.swingT } : null); kM.w = sm(rp.kaksinP); kItem = this.heldItem; }
    // lapio on aina kahdessa kädessä, kuokka työn ajan; terä seuraa maan pintaa (kaivu.js)
    const lapio = this.heldItem === 'kivilapio';
    rp.lapioP = ramp(rp.lapioP, lapio && !this.swimming && !this.punch && !(this.knockT > 0) && !this.getup && this.alive, 0.25, 0.2);
    const kaivuW = lapio ? sm(rp.lapioP) : isDig(this.heldItem) ? kaiv.paino : 0; let kaivuX = null;
    const lapK = lapio && kM?.K; if (lapK) kM.w = kaivuW;   // isku lähtee suoraan kanto-otteesta
    if (kaivuW > 0.005 && (lapio || !(rp.kaksinP > 0.995))) {
      const x = kaivuX = kaivuAsento(rp, this.heldItem, kaiv);
      if (!(rp.kaksinP > 0.005)) { kM = { G: null, tw: x[11] * kaiv.paino, ln: x[12] * kaiv.paino, w: kaivuW }; kItem = this.heldItem; }
    }
    if (lapio && rp.tools?.kivilapio) { const mu = rp.tools.kivilapio.getObjectByName('multa'); if (mu) mu.visible = lapaTaysi(kaiv.tapa, kaiv.t); }
    // jousi: vartalo kylki edellä, pää kohti maalia
    rp.bowP = ramp(rp.bowP, !!this.bow, 0.2, 0.55); rp.bowW = (this.bow ? sm(rp.bowP) : sm(Math.min(1, rp.bowP / 0.5))) * dry;
    if (this.bow) { rp.bowB = bowPose(this.bow.t, this.bow.loose); rp.bowL = this.bow; }
    else if (rp.bowP > 0.005 && rp.bowL) rp.bowB = bowPose(rp.bowL.t, rp.bowL.loose, sm(Math.max(0, (rp.bowP - 0.4) / 0.6)));   // kädet laskevat vyötärölle samaa reittiä kuin nousivat
    rp.bowD = rp.bowW > 0.005 && rp.bowB ? rp.bowB.d : 0;
    if (rp.bowW > 0.005 && rp.bowB) {
      const hip = rp.bowH || 0, tw = rp.bowB.tw * rp.bowW - hip;   // lantio ja jalat ovat jo kääntyneet (bowH)
      const up = -(this.bowPitch || 0) * 0.45 * rp.bowW;
      if (rp.sp2) { rot(rp.sp2, tw * 0.45, 0, 1, 0); rot(rp.sp2, up * 0.5); rp.sp2.updateMatrixWorld(true); }
      if (rp.sp3) { rot(rp.sp3, tw * 0.55, 0, 1, 0); rot(rp.sp3, up * 0.5); rp.sp3.updateMatrixWorld(true); }
      if (rp.neck) { rot(rp.neck, -(tw + hip) * 0.95, 0, 1, 0); rp.neck.updateMatrixWorld(true); }
    }
    if (kM) {   // kilven työntö, lapio ja kuokka: vartalo mukaan (kilpi.js)
      const tw = kM.tw * kM.w * dry * (kSwing === 'kilpi' && this.shieldSd ? -1 : 1), ln = kM.ln * kM.w * dry;
      if (rp.runBones[10] && kSwing !== 'kilpi') { rot(rp.runBones[10], ln * (kM.G ? 0.3 : 0.1)); rp.runBones[10].updateMatrixWorld(true); }
      if (rp.sp2) { rot(rp.sp2, tw * 0.45, 0, 1, 0); rot(rp.sp2, ln * (kM.G ? 0.55 : 0.32)); rp.sp2.updateMatrixWorld(true); }
      if (rp.sp3) { rot(rp.sp3, tw * 0.55, 0, 1, 0); rot(rp.sp3, ln * (kM.G ? 0.45 : 0.13)); rp.sp3.updateMatrixWorld(true); }
      if (rp.neck) { rot(rp.neck, -tw * 0.8, 0, 1, 0); rot(rp.neck, -ln * 0.45); rp.neck.updateMatrixWorld(true); }
    }
    const hak = hW > 0.005 && !this.hakKind;
    if (((this.swingT >= 0 && !tSwing && !kSwing) || hak) && dry > 0.01) {
      m.root.updateMatrixWorld(true);
      swingBody(rp, rot, hak ? 1.5 : this.swingT, this.swingMir, this.facing, hak ? 1 : hC, h0, hak ? hW : 1);
      m.root.updateMatrixWorld(true);
      bones(rp);   // käsien ja pään luut haetaan kerran
      swingArms(rp, this.facing, hak ? 1.5 : this.swingT, rp.fHand?.[1], rp.fHand?.[0], this.swingMir, this.time, hak ? 1 : hC, h0, hak ? hW : 1);
    } else restoreTools(rp);   // keskeytynyt peilattu isku: kirves takaisin oikeaan käteen
    // vasaran isku: ylävartalo kiertyy noston ja iskun mukana, pää katsoo palaan
    const ham = this.hammer && dry > 0.01 ? hammerPhase(this.hammer) : null;
    if (ham) {
      const tw = (ham.body < 0 ? 0.2 : 0.16) * ham.body * dry, ln = (ham.body < 0 ? 0.05 : 0.13) * ham.body * dry;
      if (rp.sp2) { rot(rp.sp2, tw * 0.45, 0, 1, 0); rot(rp.sp2, ln * 0.55); rp.sp2.updateMatrixWorld(true); }
      if (rp.sp3) { rot(rp.sp3, tw * 0.55, 0, 1, 0); rot(rp.sp3, ln * 0.45); rp.sp3.updateMatrixWorld(true); }
      if (rp.neck) { rot(rp.neck, -tw * 0.85, 0, 1, 0); rot(rp.neck, -ln * 0.5); rp.neck.updateMatrixWorld(true); }
    }
    if (skn) {   // nylkiessä selkä taipuu ruhon ylle ja katse käsiin
      const s = skn.spine * rp.skW * dry;
      for (const [b, a] of [[rp.runBones[10], s * 0.34], [rp.sp2, s * 0.36], [rp.sp3, s * 0.3], [rp.neck, skn.look * 0.5 * rp.skW], [rp.head, skn.look * 0.5 * rp.skW]]) if (b) { rot(b, a); b.updateMatrixWorld(true); }
    }
    // nuija olalla; juostessa, hypätessä ja hiipiessä irti olalta (clubPose). Isku alkaa kannosta ja palaa siihen.
    const clubUp = isClub(this.heldItem) && !this.swimming && !this.punch && !(this.knockT > 0) && !this.getup;
    rp.clubP = ramp(rp.clubP, clubUp, 0.3, 0.15);
    rp.clubRun = run > (rp.clubRun ? 0.2 : 0.5);   // eri rajat: ote ei räpsy, kun vauhti vaihtelee
    rp.clubLow = ramp(rp.clubLow, this.swingT >= 0 || (rp.tM?.l || 0) > 0.35 || this.blocking || rp.blockP > 0.3 || rp.clubRun || (rp.airW || 0) > 0.3 || rp.prepW > 0.2 || (rp.sneakW || 0) > 0.3, this.blocking ? 0.13 : this.swingT >= 0 ? 0.25 : 0.45, 0.6);
    // soihtu: palava kannetaan pystyssä (fight.js torchPose); huitominen, torjunta ja paluu torchfight.js:stä.
    // Vartalo kiertyy huitaisun mukana, pää kääntyy pois liekistä; torjunnassa nojataan taaksepäin.
    const torchHeld = oneHand(this.heldItem), knife = torchHeld && !isTorch(this.heldItem), tBlk = torchHeld && !this.leftBusy ? sm(rp.blockP) : 0, sword = isSword(this.heldItem), heavy = isAxe(this.heldItem) || isPick(this.heldItem), blade = sword || heavy;
    rp.torchP = ramp(rp.torchP, this.heldItem === 'soihtu' && !this.swimming && !this.punch, 0.3, 0.15);
    const club = isClub(this.heldItem);
    if (!(torchHeld || club || blade) || this.swimming) rp.tM = null;
    let torch = null;
    const ready = this.leftBusy && (knife || sword) ? rp.blockW : 0;   // kilven tai soihdun takana ase on kärki edessä valmiina
    if (rp.torchP > 0.01 || tSwing || tBlk > 0.01 || (club && rp.clubP > 0.01) || rp.tM?.back || ((torchHeld || sword) && rp.stW > 0.005) || ready > 0.005) {
      const C = club ? clubPose(rp.carry, sm(rp.clubLow)) : null;   // nuijan isku lähtee olalta ja palaa sinne
      let P = C || (knife || blade ? knifeReady() : torchPose(rp.carry)), w = club ? sm(rp.clubP) : knife || blade ? ready : sm(rp.torchP);
      if (tBlk > 0.005) { const B = (knife ? knifeBlock : torchBlock)(this.time, rp.hitS); P = w > 0.5 ? mixArm(P, B, tBlk) : B; w = Math.max(w, tBlk); }
      torch = torchMotion(rp, tSwing ? { id: this.torchId, kind: this.torchN + (KIND[this.heldItem] ?? (knife ? 3 : 0)), kilpi: this.leftBusy, t: this.swingT, rate: this.swingRate, miss: !!this.stumble } : null, P, w, dt);
      if (C) { torch.P.lepo = C.lepo * (1 - torch.l); torch.P.A = C.A; }
      const b = tBlk * dry, tw = torch.tw * dry - 0.12 * b, ln = torch.ln * dry - 0.13 * b;
      if (Math.abs(tw) + Math.abs(ln) > 1e-3) {
        if (rp.sp2) { rot(rp.sp2, tw * 0.45, 0, 1, 0); rot(rp.sp2, ln * 0.55); rp.sp2.updateMatrixWorld(true); }
        if (rp.sp3) { rot(rp.sp3, tw * 0.55, 0, 1, 0); rot(rp.sp3, ln * 0.45); rp.sp3.updateMatrixWorld(true); }
        if (rp.neck) { rot(rp.neck, -tw * 0.8 + 0.2 * b, 0, 1, 0); rot(rp.neck, -ln * 0.5 - 0.08 * b); rp.neck.updateMatrixWorld(true); }
      }
    } else rp.tM = null;
    // Esine kädessä: kirves näkyy oikeassa kädessä, ja oikea käsi puristaa vartta
    const held = this.heldItem;
    const tool = (SWING_ITEMS.includes(held) || held === 'vasara') && !this.swimming;
    rp.holdP = ramp(rp.holdP, tool, 0.15, 0.2);
    const mk = HELD_MODELS[held];
    if (mk && !rp.tools?.[held]) { let h = null; rp.model.traverse((o) => { if (!h && o.isBone && o.name.endsWith('_hand_r')) h = o; }); if (h) attachTool(rp, h, held, mk); }
    if (rp.tools) for (const k in rp.tools) rp.tools[k].visible = k === held && !this.swimming;
    // kilpi kädessä tai selässä
    if (this.shieldBack && !rp.shieldB?.[this.shieldK] && bones(rp)) {
      (rp.shieldB ||= {})[this.shieldK] = selkaan(rp, SHIELD_MODELS[this.shieldK](), this.shieldK === 'puukilpi' ? 0.35 : 0.1);
    }
    // kilpi kummallekin kädelle erikseen
    const kds = [this.shieldUp && this.shieldK + this.shieldSd, this.shield2 && this.shield2 + 1];
    for (const k of kds) if (k && !rp.shields?.[k] && bones(rp)) { const sd = +k.at(-1), hand = rp.fHand[sd]; hand.updateWorldMatrix(true, false); (rp.shields ||= {})[k] = attachShield(rp, hand, SHIELD_MODELS[k.slice(0, -1)](), 0, sd, 0.12); }
    for (const k in rp.shields) rp.shields[k].visible = kds.includes(k);
    if (this.torchL && !rp.torchLm?.[this.torchL] && bones(rp)) { rp.fHand[0].updateWorldMatrix(true, false); (rp.torchLm ||= {})[this.torchL] = attachShield(rp, rp.fHand[0], makeTorch(this.torchL === 'soihtu'), 0); }
    if (rp.torchLm) for (const k in rp.torchLm) rp.torchLm[k].visible = k === this.torchL;
    for (const k in rp.shieldB) { const b = rp.shieldB[k]; b.visible = k === this.shieldK && !!this.shieldBack; b.position.copy(b.userData.paikat[SELKATUKAT.has(U.tukka) ? 1 : 0]); }
    if (rp.tools?.nuija?.visible) slideGrip(rp.tools.nuija, torch ? torch.two * 0.95 : 0);   // kaksin käsin oikea liukuu ylemmäs ja vasen tarttuu tyveen
    if (torch) {
      m.root.updateMatrixWorld(true);
      carryArm(rp, this.facing, torch.w * dry * (club ? 1 - (rp.wipeR || 0) : 1), rp.tools?.[held], torch.P);
      if (!this.leftBusy) torchLeft(rp, this.facing, Math.max(tBlk, torch.l * 0.8, rp.stW || 0) * dry, tBlk, knife, rp.stW || 0);
      if (torch.two > 0.005) { m.root.updateMatrixWorld(true); leftGrip(rp, this.facing, torch.two * dry, rp.tools?.[held], heavy ? -0.11 : -0.125, this.time); }
    }
    rp.kilpiR = ramp(rp.kilpiR, this.shieldUp && (tSwing || !!this.stumble), 0.18, 0.35);
    const kO = rp.kilpiO ||= [0, 0];   // kantoasento käsittäin, joten käden vaihto ei nykäise
    for (const sd of [0, 1]) {
      const main = this.shieldUp && this.shieldSd === sd, two = sd === 1 && !!this.shield2; kO[sd] = ramp(kO[sd], main || two, 0.25, 0.25);
      if (kO[sd] > 0.005 && bones(rp)) { m.root.updateMatrixWorld(true); shieldPose(rp, this.facing, main ? rp.blockW * dry : 0, main ? sm(rp.kilpiR) * 0.9 * dry : 0, main && kSwing === 'kilpi' ? kM : null, main ? (rp.hitS || 0) + (rp.tara || 0) : 0, this.time, main ? this.shieldK : this.shield2 || this.shieldK, sm(kO[sd]) * dry, sd); }
    }
    rp.torchLP = ramp(rp.torchLP, !!this.torchL, 0.3, 0.2);
    if (rp.torchLP > 0.01 && bones(rp)) { m.root.updateMatrixWorld(true); torchPoseL(rp, this.facing, sm(rp.torchLP) * dry, rp.blockW, rp.hitS || 0, this.time); }
    if (kaivuX && bones(rp) && rp.tools?.[this.heldItem]) {
      m.root.updateMatrixWorld(true); const t = rp.tools[this.heldItem]; rp.slid = t;
      guardArms(rp, this.facing, kaivuW * dry * (lapio ? 1 : 1 - igW), t, kaivuOte(rp, this.heldItem, kaivuX, kaiv.paino, this.pos, this.facing, this.pos.y + (rp.maaY || 0), Math.sin(this.time * 2) * 0.004, lapio ? { K: lapK, iskuP: sm(rp.kaksinP), torju: igW, osuma: rp.hitS || 0 } : undefined), 0, this.time);
    }
    if (kM?.G && kItem && bones(rp) && rp.tools?.[kItem]) { m.root.updateMatrixWorld(true); rp.slid = rp.tools[kItem]; guardArms(rp, this.facing, kM.w * dry, rp.tools[kItem], kM.G, 0, this.time); }
    const clubW = sm(rp.clubP) * dry * (1 - (rp.wipeR || 0));
    if (clubW > 0.01 && !torch) { m.root.updateMatrixWorld(true); carryArm(rp, this.facing, clubW, rp.tools?.nuija, clubPose(rp.carry, sm(rp.clubLow))); }
    if (rp.slid && !(kM && kItem) && (igW <= 0.005 || rp.slid !== rp.tools?.[rp.itemGuard])) { slideGrip(rp.slid, 0); rp.slid = null; }   // torjunta ohi: ote takaisin paikalleen
    if (igW > 0.005 && GUARDS[rp.itemGuard]?.gripR != null) rp.slid = rp.tools?.[rp.itemGuard] || null;
    if (igW > 0.005 && GUARDS[rp.itemGuard] && !(lapio && kaivuX) && bones(rp) && rp.tools?.[rp.itemGuard]) { m.root.updateMatrixWorld(true); guardArms(rp, this.facing, igW, rp.tools[rp.itemGuard], GUARDS[rp.itemGuard], rp.hitS, this.time); }
    // jousi vasemmassa kädessä: tähtäys, torjunta, jänne ja nuoli
    const bowOn = held === 'jousi' && !this.swimming;
    if (bowOn && !rp.bowM && bones(rp)) { rp.fHand[0].updateWorldMatrix(true, false); rp.bowM = attachBow(rp, rp.fHand[0]); }
    if (rp.bowM) {
      rp.bowM.visible = bowOn;
      if (bowOn) {
        const w = rp.bowW * (1 - igW);
        if (w > 0.005 && rp.bowB) { m.root.updateMatrixWorld(true); bowArms(rp, this.facing, w, rp.bowB, this.bowPitch || 0, this.time); }
        if (igW > 0.005 && rp.itemGuard === 'jousi') { m.root.updateMatrixWorld(true); bowBlock(rp, this.facing, igW, rp.hitS || 0, this.time); }
        rp.bowM.updateWorldMatrix(true, false);
        const h = rp.fHand[1]; updateBow(rp.bowM, this.bow ? h.localToWorld(new THREE.Vector3(-8.6, -3.2, 0.2)) : null, this.bow ? rp.bowD : 0, !!this.bow && !!rp.bowB?.arrow, dt, !!this.bow?.tuli);
      }
    }
    if (ham && ham.w > 0.01) { m.root.updateMatrixWorld(true); carryArm(rp, this.facing, ham.w * dry, rp.tools?.vasara, ham.P); }
    if (skn) { m.root.updateMatrixWorld(true); this.nyl.arms(this, rp, rp.skW * dry, rp.tools?.kivipuukko); } else if (rp.skP <= 0) this.nyl?.end();
    const fw = Math.max(rp.guardW, rp.blockW * 0.85) * dry;
    const sw = this.leftBusy || bowOn ? 1 : kM ? kM.w : this.swingT >= 0 && !tSwing && !this.swimming ? sPh.wL : hak ? hW : 0;   // heilautuksessa myös vasen puristaa vartta (päästää irti palautuksessa)
    const kR = VARSI[held] || 0, kL = held === 'keihas' ? kR + 0.45 : held === 'nuija' && igW > 0.3 ? 3.7 : kR, kiinni = (w) => sstep01((w - 0.6) / 0.4), both = Math.max(sw && !this.leftBusy ? 1 : 0, torch ? torch.two : 0, igW) > 0.3;
    const pyy = [rp.wipeK ? 0 : 1, rp.wipeK ? 1 : 0].map((k) => k * Math.min(1, (rp.wipeW || 0) * 2)), auki = Math.min(1, rp.swimW || 0);   // kasvoja pyyhkivä käsi on avoinna
    sormet(rp, [(1 - pyy[0]) * Math.max(fw * (1 - 0.75 * tBlk), this.leftBusy || bowOn ? 1 : kiinni(sw), rp.skW * 0.8 * dry, torch ? kiinni(torch.two) * dry : 0), (1 - pyy[1]) * Math.max(fw, sm(rp.holdP), bowOn ? rp.bowW : 0, this.shieldR || this.shield2 ? 1 : 0)],
      [this.leftBusy ? VARSI[this.torchL || this.shieldK] : bowOn ? kR : both && !torchHeld ? kL : 0, tool || this.shieldR || this.shield2 ? kR : 0], pyy.map((k) => Math.max(auki, k)), dt, held === 'puumiekka' && !this.leftBusy ? sm(igW) : 0, [this.leftBusy, this.shieldR || this.shield2]);
    // olkapään iho ei kierry ohueksi, kun käsiä ohjataan IK:lla (nyrkkeily, suoja, heilautus)
    twistSplit(rp, Math.max(kM ? kM.w : this.leftBusy ? 0 : sw, (rp.guardW || 0) * dry, (rp.blockW || 0) * dry, this.punch ? 1 : 0, ham ? ham.w * dry : 0, rp.skW * dry, torch ? torch.l * dry : 0));
  }
}
