// Eläimet: hirvi ja peura (metsäpeura) metsissä ja koivulehdoissa, peuroja toisinaan myös niityillä (ohje 465).
// Mallit tehdään Blenderissä (tools/blender/make_animals.py): sileä skin-modifier-vartalo, luuranko, pikselitekstuuri.
// Liike on proseduraalista: askellajit (käynti, ravi, laukka) jalkojen IK:lla (gait.js), eleet, pään liikkeet ja
// osumareaktiot (eleet.js). Osumasta eläin joutuu paniikkiin (a.panic) ja koko lauma hajoaa pakoon.
// Käyttäytyminen mukailee hirven ja peuran luonnollista pakokäytöstä: sorkkaeläin huomaa liikkeen (paikallaan olija on
// lähes näkymätön), kuulee askeleet ja haistaa myötätuuleen kauas. Pakoetäisyys kasvaa, kun uhka lähestyy nopeasti.
// Paossa on lyhyt ryntäys, sitten tasainen vauhti, ja muutaman kymmenen tai sadan metrin jälkeen eläin pysähtyy
// katsomaan taakse. Peura mutkittelee ja hakeutuu suojaan, hirvi ravaa tasaisesti ja poistuu usein vain kävellen.
// Havaitseminen: tarkkaavaisuus (0..1) kasvaa, kun pelaaja on näkö- tai kuuloetäisyydellä. Etäisyys riippuu
// pelaajan liikkeestä (juoksu kuuluu kauas, hiipiminen tuskin lainkaan), katseen suunnasta (sivuilta ja takaa
// vain kuulo) ja siitä, onko eläimen pää maassa laiduntamassa. Kun tarkkaavaisuus täyttyy, eläin on nähnyt
// pelaajan: se jähmettyy tuijottamaan, ja jos pelaaja on liian lähellä tai tulee lähemmäs, se pakenee (lauma mukana).
// Kun pelaaja katsoo eläintä läheltä, sen päälle tulee nimi ja havainnon silmä.
import { pukuKerroin } from './vaatteet.js';
import { vihjeSana } from './nappaimet.js';
import * as THREE from 'three';
import { floatDamage } from './plates.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { BIOME } from './terrain.js';
import { hash2 } from './noise.js';
import { windState } from './materials.js';
import { buildLegRig, animateIK } from './gait.js';
import { initLife, makeSprig, calm, planLife, bodyPose, headPose, stopAct, updateShakes, hitReact } from './eleet.js';
import { teeValkoporo, lisaaHohto, hohda } from './valkoporo.js';
import hirviGlb from '../assets/models/hirvi.glb';
import peuraGlb from '../assets/models/peura.glb';

// legLen = lavan korkeus maasta (askelpituuden laskentaan), r = törmäyssäde, half = puolet rungon pituudesta,
// labelY = nimen korkeus (vanha), plateY = nimikyltin korkeus mittakaavalla 1 (luurangon yläpää + vähän), sight/hear = havaintoetäisyydet, fleeDist = pakoetäisyys nähtynä
export const SPECIES = {
  hirvi: {
    // hirvi: suuri ja raskas; käynti hidas ja pitkin askelin, pakoon raskas ravi polvet korkealla.
    // Peura: kevyempi, pakenee laukaten ja välillä loikaten (bound = loikkien väli s). cry = parkaisu osumasta (audio.js)
    name: 'Hirvi', cry: 'hirviparka', glb: hirviGlb, herd: [1, 2], scale: [1.25, 1.42], walk: 0.95, trot: 4.2, flee: 5.6, cruise: 4.3, hp: 165, loot: { raakaliha: 5, nahka: 2, luu: 2 }, rare: { sarvi: [2, 1] },
    legLen: 1.32, r: 0.55, half: 0.95, labelY: 2.45, plateY: 1.6, sight: 44, hear: 1.0, smell: 70, fleeDist: 24, run: [70, 170], turn: 1.7, zig: 0.08, antler: 0.55,
    weight: 0.6, jaksaa: 100,   // s pakoa täyteen väsymykseen
    // jalkojen IK-askellajit (gait.js); pituudet mallin yksiköissä (lavan korkeus 1,32), kulmat radiaaneina.
    // Luvut [käynti, ravi, laukka]. k = mitat hirveen verrattuna, galF = laukan askeltiheys (vain laukkaavilla), low = kehon lisäpainuma.
    // tip = sorkan kärki vuohisesta Blender-solmuina ja säären pituus solmuina.
    ik: {
      tip: { f: [0.08, -0.115, 0.4305], b: [0.07, -0.115, 0.4925] },
      walkF: 0.69, trotF: 1.5, duty: [0.66, 0.4, 0.35], crouch: 0.1,
      liftF: [0.08, 0.16], liftB: [0.09, 0.19], foldF: [0.62, 0.92], foldB: [0.28, 0.4], reachF: 0.32, reachB: 0.3,
      bulgeF: [0.06, 0.2], bulgeB: [0.03, 0.09], bob: [0.024, 0.055], roll: [0.035, 0.012], nod: [0.07, 0.02],
    },
  },
  peura: {
    name: 'Peura', cry: 'peuraparka', glb: peuraGlb, herd: [2, 4], scale: [0.88, 1.06], walk: 0.9, trot: 3.2, flee: 7.4, cruise: 5.0, bound: [1.6, 3.4], hp: 82, loot: { raakaliha: 3, nahka: 1, luu: 1 },
    legLen: 0.8, r: 0.38, half: 0.62, labelY: 1.62, plateY: 1.15, sight: 52, hear: 1.25, smell: 50, fleeDist: 32, run: [40, 110], turn: 3.0, zig: 0.4, antler: 0.85,
    weight: 0.55, jaksaa: 120,
    ik: {
      tip: { f: [0.06, -0.065, 0.2402], b: [0.06, -0.065, 0.2828] }, k: 0.6, galF: 2.8,
      walkF: 1.1, trotF: 2.24, duty: [0.65, 0.4, 0.36, 0.22], crouch: 0.085, low: [0.015, 0.024, 0.07],
      liftF: [0.05, 0.1, 0.14], liftB: [0.05, 0.11, 0.13], foldF: [0.6, 0.95, 1.15], foldB: [0.28, 0.42, 0.55], reachF: 0.3, reachB: 0.28,
      bulgeF: [0.035, 0.11, 0.12], bulgeB: [0.02, 0.05, 0.08], bob: [0.013, 0.03, 0.05], roll: [0.03, 0.012], nod: [0.06, 0.02],
    },
  },
};

// valkoinen poro: peuran runko ja liike, oma pinta, harja ja sarvet (valkoporo.js). Ei kuulu tavallisiin laumoihin.
SPECIES.valkoporo = { ...SPECIES.peura, name: 'Valkoinen poro', glb: null, pohja: 'peura', herd: [1, 1], scale: [1.16, 1.16], antler: 1 };

const models = {};
export async function loadAnimalModels() {
  const loader = new GLTFLoader();
  for (const [k, S] of Object.entries(SPECIES)) {
    if (S.pohja) { const scene = SkeletonUtils.clone(models[S.pohja].scene); models[k] = { scene, ...teeValkoporo(scene) }; continue; }
    const b = S.glb;
    const g = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
    let map = null;
    g.scene.traverse((o) => { if (o.isMesh && o.material.map) map = o.material.map; });
    if (map) { map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestMipmapLinearFilter; map.needsUpdate = true; }
    models[k] = { scene: g.scene, mat: new THREE.MeshLambertMaterial({ map }) };
  }
}

// näkösuoja: pensaat ja taimikko (peittävät tämän korkeuden alle jäävän näkölinjan)
const COVER = { pensas: 1.4, kataja: 1.6, vadelma: 1.1, pajupuska: 1.6, horsma: 1.2, taimi: 1.8, ruoko: 1.6, osmankaami: 1.3 };
const hashA = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
const LEGS = [['fuL', 'flL', 'fcL', 'fhL', 1], ['fuR', 'flR', 'fcR', 'fhR', 1], ['buL', 'blL', 'bcL', 'bhL', 0], ['buR', 'blR', 'bcR', 'bhR', 0]];

const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _ndc = new THREE.Vector3();
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const rnd = (a, b) => a + Math.random() * (b - a);

export function makeAnimal(kind) {
  const M = models[kind];
  const root = SkeletonUtils.clone(M.scene);
  let antlers = null;
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.name === 'harja' ? M.harjaMat : M.mat; o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
    if (/antler/i.test(o.name) || /antler/i.test(o.parent?.name || '')) antlers = o;
  });
  const group = new THREE.Group(), inner = new THREE.Group();
  group.add(inner); inner.add(root);
  root.updateMatrixWorld(true);
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), B = {};
  root.traverse((o) => {
    if (!o.isBone) return;
    const iq = o.getWorldQuaternion(new THREE.Quaternion()).invert();
    B[o.name] = { b: o, q0: o.quaternion.clone(), ax: X.clone().applyQuaternion(iq), ay: Y.clone().applyQuaternion(iq), az: Z.clone().applyQuaternion(iq), p0: o.position.clone(), w0: o.getWorldPosition(new THREE.Vector3()) };
  });
  const rig = buildLegRig(B, LEGS, SPECIES[kind].ik.tip);
  const hohto = M.hohtaa ? lisaaHohto(group, M) : null;
  return { group, inner, root, B, antlers, rig, hohto, sprig: makeSprig(B.head.b, kind) };
}

// luun kierto lepoasennosta: ax = mallin sivuakselin ympäri (+ = eteen/alas tai jalka taakse), ay = pystyakselin ympäri
function rot(c, ax, ay = 0) {
  if (!c) return;
  c.b.quaternion.copy(c.q0);
  if (ax) c.b.quaternion.multiply(_q.setFromAxisAngle(c.ax, ax));
  if (ay) c.b.quaternion.multiply(_q.setFromAxisAngle(c.ay, ay));
}

export class AnimalManager {
  constructor(scene, world) {
    this.scene = scene; this.world = world; this.T = world.terrain;
    this.list = []; this.spawnT = 1; this.herdId = 0; this.wind = windState;
    this.shakes = new Map();                                   // heiluvat puskat ja puut (eleet.js)
  }

  // Valkoisen poron pinnat valmistuvat jo latauksessa, jotta ensikohtaaminen ei nykäise peliä (main.js lammitys)
  lammitin() { return makeAnimal('valkoporo').group; }

  clear() {
    for (const a of this.list) this.scene.remove(a.group);
    this.list = [];
    for (const s of this.shakes.values()) s.fx = s.fz = 0;
  }

  okSpot(x, z, kind = 'peura') {
    const T = this.T, h = T.height(x, z);
    if (h < 0.6) return false;
    const b = T.biome(x, z, h);
    const alku = T.startArea(x, z);
    if (b === BIOME.HAVU || b === BIOME.AARNI || b === BIOME.VAARA || b === BIOME.LEHTO) return alku < 0.05;
    return b === BIOME.NIITTY && kind === 'peura' && alku < 0.7;   // niityllä vain peuroja, ei aivan aloituspaikalla
  }

  // Mikä lauma paikkaan syntyy (tai null): metsässä hirviä 60 %, koivulehdossa 30 %. Niityllä peuralaumoja on noin kahtena päivänä kolmesta (ohje 590), ei joka
  // paikassa (arvotaan 240 m ruudulle päivää kohti).
  laji(x, z, paiva) {
    if (!this.okSpot(x, z)) return null;
    const b = this.T.biome(x, z), kpl = (q) => { let n = 0; for (const a of this.list) if (!a.dead && this.T.biome(a.pos.x, a.pos.z) === q) n++; return n; };
    if (b === BIOME.NIITTY) return hash2(Math.floor(x / 240), Math.floor(z / 240), this.world.seed + 4650 + paiva) < 0.65 && kpl(b) < 5 ? 'peura' : null;
    if (b === BIOME.LEHTO) return kpl(b) > 7 ? null : Math.random() < 0.3 ? 'hirvi' : 'peura';
    return Math.random() < SPECIES.hirvi.weight ? 'hirvi' : 'peura';
  }

  spawnHerd(kind, x, z) {
    if (!models[kind]) return;
    const S = SPECIES[kind], n = S.herd[0] + Math.floor(Math.random() * (S.herd[1] - S.herd[0] + 1)), id = ++this.herdId;
    let lead = null;
    for (let i = 0; i < n; i++) {
      const px = x + (i ? rnd(-5, 5) : 0), pz = z + (i ? rnd(-5, 5) : 0);
      if (!this.okSpot(px, pz, kind)) continue;
      const m = makeAnimal(kind);
      const s = rnd(S.scale[0], S.scale[1]) * (i && Math.random() < 0.4 ? 0.85 : 1);
      const male = Math.random() < S.antler;
      if (m.antlers) { m.antlers.visible = kind === 'peura' || male; if (kind === 'peura' && !male) m.antlers.scale.setScalar(0.6); }
      m.group.scale.setScalar(s);
      this.scene.add(m.group);
      const a = {
        ...m, kind, S, s, herd: id, lead, pos: new THREE.Vector3(px, this.T.height(px, pz), pz), facing: rnd(-Math.PI, Math.PI),
        speed: 0, tgtSpeed: 0, state: 'graze', t: rnd(2, 10), target: null, aw: 0, seen: false, phase: Math.random(),
        graze: 1, alert: 0, look: 0, lookYaw: 0, pitch: 0, 
        tail: 0, fleeT: 0, alarmT: -1, lastD: 999, yawRate: 0, hp: S.hp * (0.8 + s * 0.2), maxHp: S.hp * (0.8 + s * 0.2),
      };
      m.antlers && (a.antlerOn = m.antlers.visible);
      initLife(a);
      if (!lead) lead = a;
      this.list.push(a);
    }
  }

  // yksi eläin täsmälleen annettuun paikkaan
  luo(kind, x, z) { const ok = this.okSpot; this.okSpot = () => true; const n = this.list.length; this.spawnHerd(kind, x, z); this.okSpot = ok; for (const b of this.list.splice(n + 1)) this.scene.remove(b.group); return this.list[n]; }
  poista(a) { const i = this.list.indexOf(a); if (i < 0) return; stopAct(a, this); this.scene.remove(a.group); this.list.splice(i, 1); }

  // eläin pelaajan lähellä (kehitystyökaluille ja testeille)
  spawnNear(kind, x, z) { this.spawnHerd(kind, x, z); return this.list[this.list.length - 1]; }

  update(dt, player, camera, game) {
    if (dt <= 0) return;
    const T = this.T;
    this.game = game;
    updateShakes(this, dt);
    // ilmestyminen: laumoja 70–130 m päähän metsään, poisto kaukana
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = 2.5;
      if (this.list.length < 14) {
        for (let tries = 0; tries < 6; tries++) {
          const ang = Math.random() * Math.PI * 2, d = rnd(70, 130);
          const x = player.pos.x + Math.cos(ang) * d, z = player.pos.z + Math.sin(ang) * d;
          const laji = this.laji(x, z, game?.sky?.day || 0);
          if (!laji) continue;
          this.spawnHerd(laji, x, z);
          break;
        }
      }
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const a = this.list[i];
      if (Math.hypot(a.pos.x - player.pos.x, a.pos.z - player.pos.z) > 200) { stopAct(a, this); this.scene.remove(a.group); this.list.splice(i, 1); }
    }
    for (let i = this.list.length - 1; i >= 0; i--) {   // raadot katoavat 6 min jälkeen
      const a = this.list[i];
      if (a.dead && (a.deadT += dt) > 360) { stopAct(a, this); this.scene.remove(a.group); this.list.splice(i, 1); }
    }
    for (const a of this.list) if (!a.dead) this.think(a, dt, player, game);
    for (const a of this.list) if (!a.dead) this.move(a, dt, player);
    for (const a of this.list) if (a.dead) this.animateDead(a, dt); else this.animate(a, dt);
    this.updateLabel(player, camera, dt);
  }

  // ---------- Havaitseminen ----------
  // Näköyhteys eläimen silmistä pelaajaan: maasto (mäet, kuopat) katkaisee kokonaan, puunrungot ja kivet peittävät
  // osittain, pensaat ja taimikko peittävät matalaa (kyykyssä hiipivää) pelaajaa. 0 = piilossa, 1 = näkyvissä.
  los(a, player) {
    const T = this.T, ex = a.pos.x, ez = a.pos.z, ey = a.pos.y + a.S.legLen * a.s * (a.graze > 0.5 ? 0.9 : 1.7);
    const px = player.pos.x, pz = player.pos.z, py = player.pos.y + (player.sneak ? 0.85 : 1.45);
    const dx = px - ex, dz = pz - ez, d = Math.hypot(dx, dz);
    if (d < 2) return 1;
    const n = Math.min(24, Math.ceil(d / 2.5)), seen = new Set();
    let vis = 1;
    for (let i = 1; i < n; i++) {
      const u = i / n, x = ex + dx * u, z = ez + dz * u, y = ey + (py - ey) * u, above = y - T.height(x, z);
      if (above < 0.15) return 0;                       // mäki välissä
      for (const it of this.world.nearbyItems(x, z, 1.3)) {
        if (seen.has(it) || it.log) continue;
        // kohtisuora etäisyys näkölinjasta
        const qx = it.x - ex, qz = it.z - ez, t = (qx * dx + qz * dz) / (d * d);
        if (t <= 0.02 || t >= 0.98) continue;
        const off = Math.abs(qx * dz - qz * dx) / d;
        if (it.r > 0.1 && !it.s && !it.cyl) { if (off < it.r + 0.3) { seen.add(it); vis *= 0.42; } }          // runko
        else if (it.r > 0.3) { if (off < it.r && above < 1.1) { seen.add(it); vis *= 0.2; } }             // kivi, kanto, juurakko
        else if (COVER[it.type] && off < 1.0 && above < COVER[it.type]) { seen.add(it); vis *= 0.5; }      // pensas
      }
      if (vis < 0.05) return 0;
    }
    return vis;
  }

  // havaitseminen ja päätökset
  think(a, dt, player, game) {
    if (a.ohjattu) { a.pd = Math.hypot(player.pos.x - a.pos.x, player.pos.z - a.pos.z); a.night = game?.sky?.isNight; return; }   // valkoista poroa ohjaa ilmestykset.js
    const S = a.S, dx = player.pos.x - a.pos.x, dz = player.pos.z - a.pos.z, d = Math.hypot(dx, dz) || 1e-3;
    const hs = Math.hypot(player.vel.x, player.vel.z);
    const night = game?.sky?.isNight;
    a.sense = 0; a.pd = d; a.night = night;
    if (player.alive !== false && d < 110) {
      // näkö: sorkkaeläimet huomaavat liikkeen, eivät paikallaan olijaa. Näkökenttä lähes ympäri (takana sokea kaista).
      if ((a.losT -= dt) <= 0 || a.vis == null) { a.losT = 0.2 + Math.random() * 0.1; a.vis = d < 80 ? this.los(a, player) : 0; }
      const toP = Math.atan2(dx, dz), off = Math.abs(wrap(toP - (a.facing + a.lookYaw)));
      const motion = hs < 0.15 ? 0.14 : hs < 1.3 ? 0.38 + 0.2 * hs : hs < 3.6 ? 0.72 : 1;      // paikallaan / hiipien / kävellen / juosten
      const tapio = player.sneak && game?.blessed?.has('tapio');   // Tapion suoma askel: hiipijää ei huomata kuin läheltä
      let sight = off < 2.55 ? S.sight * motion * (player.sneak ? 0.75 : 1) * a.vis : 0;
      sight *= (1 - 0.45 * a.graze) * (night ? 0.5 : 1) * (off > 1.6 ? 0.6 : 1);
      // kuulo: askelten ääni nopeuden mukaan; hiipien hidas liike tuskin kuuluu. Esteet vaimentavat hieman.
      let hear = hs > 5 ? 40 : hs > 2.6 ? 26 : hs > 0.3 ? (player.sneak ? 3 + hs * 1.5 : 12) : 0; hear *= pukuKerroin(player, 'kahina');
      hear *= S.hear * (0.75 + 0.25 * a.vis);
      if (player.swimming) hear = Math.max(hear, 14);    // loiskinta
      if (tapio) { sight *= 0.5; hear *= 0.35; }
      // haju: tuuli kuljettaa hajun myötätuuleen. Kun eläin on pelaajasta tuulen alapuolella, se haistaa kaukaa.
      const W = windState.value, wl = Math.hypot(W.x, W.y) || 1, align = -(dx * W.x + dz * W.y) / (d * wl);
      const smell = S.smell * (align > 0.55 ? (0.45 + 0.55 * Math.min(1, W.z * 3)) * (align - 0.55) / 0.45 : 0) + 7;
      const stim = (R, k) => (d < R ? (0.15 + 2.6 * (1 - d / R) ** 2) * k : 0);
      const gs = stim(sight, 1), gh = stim(hear, 0.8), gm = stim(tapio ? smell * 0.45 : smell, 0.7);
      const gain = Math.max(gs, gh, gm);
      if (gain > 0) { a.aw += gain * dt; a.sense = gs >= gh && gs >= gm ? 1 : gm > gh ? 3 : 2; a.tx = player.pos.x; a.tz = player.pos.z; a.lostT = 0; }
      else { a.aw -= (a.state === 'flee' ? 0.04 : a.state === 'alert' ? 0.07 : 0.1) * dt; a.lostT = (a.lostT || 0) + dt; }
      if (d < (tapio ? 1.3 : player.sneak ? 2.2 : 4.5)) { a.aw += 3 * dt; a.tx = player.pos.x; a.tz = player.pos.z; }
      if (a.sense === 3 && a.aw > 0.6) a.smelled = true;
    } else a.aw -= 0.2 * dt;
    a.aw = Math.max(0, Math.min(1.2, a.aw));
    if (a.aw >= 1 && !a.seen) a.seen = true;
    if (a.seen && a.aw < 0.45) { a.seen = false; a.smelled = false; }
    const approaching = d < a.lastD - 0.02 * dt * 60;
    a.lastD = d;
    if (a.alarmT >= 0 && (a.alarmT -= dt) < 0) { a.aw = 1.1; a.seen = true; this.flee(a, a.alarmFrom || player.pos); }
    a.t -= dt;
    // Pakoetäisyys: kasvaa, kun pelaaja lähestyy nopeasti, ja pienenee hitaasti hiipien (tutkimuksissa peura
    // pakenee, kun uhka on noin 4-5 s päässä). Tuoksu ilman näköä riittää peuralle pakoon, hirvi poistuu ravaten.
    const fid = (player.sneak && game?.blessed?.has('tapio') ? 0.5 : 1) * S.fleeDist * (0.45 + 0.55 * Math.min(1, hs / 3.2)) + (approaching ? hs * 4.5 : 0) + (a.wary > 0 ? 6 : 0);   // osuman jälkeen varuillaan
    const threat = a.seen && (a.sense === 1 || a.sense === 2 || d < 6);
    const src = { x: a.tx ?? player.pos.x, z: a.tz ?? player.pos.z };
    switch (a.state) {
      case 'startle':
        a.tgtSpeed = 0;
        if ((a.startleT -= dt) <= 0) this.bolt(a);
        break;
      case 'flee': this.fleeThink(a, dt, d, threat, approaching, src); break;
      case 'lookback':
        // pysähtyy katsomaan taakse: jos uhka yhä lähestyy tai on liian lähellä, pako jatkuu
        a.tgtSpeed = 0;
        if (threat && (d < fid * 1.2 || (approaching && hs > 0.5))) { a.state = 'idle'; this.flee(a, src, true); }
        else if (a.t < 0) { if (a.seen) { a.state = 'walk'; a.leaving = true; a.t = 20; this.pickTarget(a, src, true); } else { a.state = 'graze'; a.t = rnd(4, 9); } }
        break;
      case 'alert':
        a.tgtSpeed = 0;
        if (a.seen && ((threat && d < fid) || hs > 5 && d < 60)) this.flee(a, src);
        else if (a.smelled && !threat) { a.smelled = false; if (a.kind === 'peura' || d < 35) this.flee(a, src); else { a.state = 'walk'; a.leaving = true; a.t = 20; this.pickTarget(a, src, true); a.tgtSpeed = S.trot * 0.8; } }
        else if (!a.seen && a.aw < 0.2) { a.state = 'graze'; a.t = rnd(3, 8); }
        else if (a.seen && a.t < 0 && d > fid * 1.3) { a.state = 'walk'; a.leaving = true; a.t = 20; this.pickTarget(a, src, true); }   // poistuu rauhassa
        break;
      default:
        if (a.leaving) { if (threat && d < fid) { a.leaving = false; this.flee(a, src); break; } }
        else if (a.aw > 0.35 || a.seen) { a.state = 'alert'; a.t = rnd(4, 8); a.tgtSpeed = 0; if (threat && d < fid * 0.7) this.flee(a, src); break; }
        calm(a, dt, this);                                    // oma arki (eleet.js)
    }
  }

  // Paon kulku: alkuryntäys (1,5-2,5 s), sitten tasainen ravi/laukka, ja kun matkaa on kertynyt, hidastus ja
  // pysähdys katsomaan taakse. Suunta suunnitellaan uudelleen välillä (poispäin uhasta, kohti suojaa, vettä ja
  // jyrkänteitä vältellen), peura mutkittelee.
  fleeThink(a, dt, d, threat, approaching, src) {
    const S = a.S;
    a.fleeT += dt;
    a.ran += a.speed * dt;
    const panic = a.panic > 0, lame = 1 - 0.25 * (a.limp?.k || 0);      // haavoittunut ontuu eikä jaksa täyttä vauhtia
    a.vasy = Math.min(1, (a.vasy || 0) + dt / S.jaksaa);                 // pitkä pako väsyttää, lepo palauttaa (move)
    const vire = 1 - 0.25 * a.vasy;   // mitä pitempi takaa-ajo, sitä hitaampi meno (ohje 477)
    if (panic) a.tgtSpeed = S.flee * 1.08 * a.spd * (1 - 0.15 * a.vasy); else if (a.fleeT > a.burst) a.tgtSpeed = S.cruise * a.spd * lame * vire;
    if ((a.planT -= dt) <= 0) {
      a.planT = panic ? rnd(0.35, 0.9) : rnd(0.8, 1.5); a.fleeBase = this.planFlee(a, src);
      if (panic) a.fleeBase += rnd(-0.75, 0.75);                          // paniikissa sinne tänne, mutta aina poispäin
    }
    a.zigP += dt * rnd(1.8, 2.6) * (panic ? 1.6 : 1);
    a.fleeDir = a.fleeBase + Math.sin(a.zigP) * (panic ? Math.max(0.3, S.zig * 1.3) : S.zig);
    const far = !panic && a.ran > a.runDist || (d > 75 && a.fleeT > 4);
    if (far && !(threat && approaching && d < S.fleeDist * 1.4)) {
      a.tgtSpeed = Math.min(a.tgtSpeed, S.walk * 1.2);
      if (a.speed < S.walk * 1.6) { a.state = 'lookback'; a.t = rnd(3, 7); a.tgtSpeed = 0; a.lookAt = { x: src.x, z: src.z }; a.aw = Math.min(a.aw, 0.9); }
    }
  }

  // Pakosuunta: 16 ehdokasta pisteytetään
  planFlee(a, src) {
    const T = this.T, away = Math.atan2(a.pos.x - src.x, a.pos.z - src.z);
    let best = away, bs = -1e9;
    for (let k = 0; k < 16; k++) {
      const ang = away + (k / 16 - 0.5) * Math.PI * 1.7;
      let sc = Math.cos(wrap(ang - away)) * 2.2 + Math.cos(wrap(ang - (a.fleeBase ?? a.facing))) * 0.8;
      let trees = 0, bad = 0;
      for (const r of [5, 10, 16]) {
        const x = a.pos.x + Math.sin(ang) * r, z = a.pos.z + Math.cos(ang) * r, h = T.height(x, z);
        if (h < 0.5) bad += 3;                                         // vesi
        if (Math.abs(h - a.pos.y) > r * 0.6) bad += 2;                  // jyrkänne
        for (const it of this.world.nearbyItems(x, z, 2.2)) if (it.r > 0.1 && !it.log) trees++;
      }
      sc += Math.min(trees, 6) * 0.12 - Math.max(0, trees - 9) * 0.25 - bad;   // suojaa mutta ei ryteikköä
      sc += (hashA(a.herd, k) - 0.5) * 0.4;
      if (sc > bs) { bs = sc; best = ang; }
    }
    return best;
  }

  // Säikähdys: eläin nostaa ensin pään pystyyn ja jähmettyy hetkeksi (korvat eteen, katse uhkaan), ja vasta sitten
  // lähtee pakoon (startle -> flee). Lauma saa hälytyksen heti säikähdyksestä. src = uhan paikka {x, z}.
  flee(a, src, again = false) {
    if (a.ohjattu) { if (a.ohjattu.poro) a.ohjattu.poro.saikahti = true; return; }
    if (a.state === 'flee' || a.state === 'startle') return;
    const hurt = a.alarmHurt; a.alarmHurt = false;
    a.state = 'startle'; a.startleT = hurt ? rnd(0.1, 0.3) : again ? 0.15 : a.kind === 'hirvi' ? rnd(0.8, 1.4) : rnd(0.4, 0.9); a.seen = true; a.aw = Math.max(a.aw, 1);
    a.tgtSpeed = 0;
    a.fleeSrc = { x: src.x, z: src.z };
    a.fleeBase = undefined; a.fleeBase = this.planFlee(a, src); a.fleeDir = a.fleeBase;
    if (hurt) a.panic = rnd(2.5, 5);                          // lajitoveriin osui: koko lauma hajoaa hädissään
    a.runDist = rnd(a.S.run[0], a.S.run[1]) * (again ? 0.7 : 1);
    for (const b of this.list) {
      if (b !== a && b.herd === a.herd && b.state !== 'flee' && b.state !== 'startle' && b.alarmT < 0) { b.alarmT = rnd(0.15, 0.6); b.alarmFrom = a.fleeSrc; }
    }
  }

  // Osuma (lyönti tai nuoli): verta, ja eläin pakenee heti (ei jähmettymistä); lauma hälytetään
  damage(a, amount, fromX, fromZ, game) {
    if (a.dead) return;
    if (a.ohjattu) { a.ohjattu.osui(a); return; }
    a.hp -= amount;
    game?.sfx.paikasta(a.pos).hit();
    const hy = a.pos.y + a.S.legLen * a.s * 1.1;
    floatDamage('animal', a, a.pos.x, a.pos.y + a.S.labelY * a.s * 0.8, a.pos.z, amount);
    game?.particles.emit(a.pos.x, hy, a.pos.z, 10, 0x7a1414, { speed: 2.5, up: 1.5, grav: -9, life: 0.8 });
    if (a.hp <= 0) { this.kill(a, game); return; }
    a.seen = true; a.aw = 1.2;
    hitReact(a, fromX, fromZ, amount, this);
    const src = { x: fromX, z: fromZ };
    if (a.state !== 'flee') { a.state = 'idle'; this.flee(a, src); this.bolt(a); a.burst = rnd(3, 4.5); a.planT = rnd(0.7, 1.1); }
    else { a.fleeBase = this.planFlee(a, src); a.planT = rnd(0.4, 0.8); a.ran *= 0.5; }
    a.runDist += 40;
    this.alarm(a, 0.05, 0.3);
  }

  // koko lauma säikähtää, kun yksi sai osuman tai kaatui
  alarm(a, t0, t1) {
    for (const b of this.list) if (b !== a && !b.dead && b.herd === a.herd && b.state !== 'flee') { if (b.state === 'startle') b.startleT = Math.min(b.startleT, 0.2); b.alarmT = rnd(t0, t1); b.alarmFrom = a.fleeSrc || { x: a.pos.x, z: a.pos.z }; b.alarmHurt = true; }
  }

  // äkillinen ääni läheltä (nuoli tömähtää maahan tai puuhun): lähellä olevat säikähtävät pakoon
  scare(x, z, r = 9) {
    for (const a of this.list) if (!a.dead && a.state !== 'flee' && a.state !== 'startle' && Math.hypot(a.pos.x - x, a.pos.z - z) < r) { a.tx = x; a.tz = z; this.flee(a, { x, z }); }
  }

  kill(a, game) {
    stopAct(a, this); a.sprig.visible = false;
    a.dead = true; a.deadT = 0; a.state = 'dead'; a.speed = 0; a.tgtSpeed = 0;
    a.fallSide = Math.random() < 0.5 ? 1 : -1;
    a.fleeSrc = null; this.alarm(a, 0.05, 0.3);
    game?.ui.toast(`${a.S.name} kaatui. Nylje se (${vihjeSana('kayta')}).`, 'good');
  }

  // kuollut eläin kaatuu kyljelleen ja jää makaamaan
  animateDead(a, dt) {
    const u = Math.min(1, a.deadT / 0.7), e = u * u * (3 - 2 * u);
    a.inner.rotation.z = a.fallSide * 1.45 * e;
    a.root.position.y = -0.05 * e;
    a.group.position.set(a.pos.x, a.pos.y + a.S.legLen * a.s * 0.25 * e, a.pos.z);
  }

  // Raato pelaajan lähellä (nylkeminen)
  carcassNear(x, z, r = 2.6) {
    let best = null, bd = r;
    for (const a of this.list) {
      if (!a.dead || a.looted) continue;
      const d = Math.hypot(a.pos.x - x, a.pos.z - z) - a.S.half * a.s * 0.6;
      if (d < bd) { bd = d; best = a; }
    }
    return best;
  }

  bolt(a) {
    a.state = 'flee'; a.fleeT = 0; a.ran = 0; a.planT = rnd(0.8, 1.5); a.zigP = Math.random() * 6;
    a.spd = rnd(0.9, 1.05); a.burst = rnd(1.5, 2.5);
    a.tgtSpeed = a.S.flee * a.spd;
    if (a.S.bound) a.boundT = rnd(0.6, 1.4);
  }

  pickTarget(a, src, away) {
    a.eatAt = null; a.plan = null;
    {
      const lost = a.lead && a.lead !== a && !a.lead.dead && this.list.includes(a.lead) && Math.hypot(a.lead.pos.x - a.pos.x, a.lead.pos.z - a.pos.z) > (a.kind === 'peura' ? 11 : 16);   // peuralauma pysyy tiiviinä
      if (!away && !lost && planLife(a, this)) { a.state = 'walk'; a.tgtSpeed = a.S.walk; return; }
    }
    const L = a.lead && this.list.includes(a.lead) && a.lead.state !== 'flee' ? a.lead : null;
    for (let tries = 0; tries < 8; tries++) {
      let x, z;
      if (L && !away) { x = L.pos.x + rnd(-6, 6); z = L.pos.z + rnd(-6, 6); }
      else {
        let ang = rnd(-Math.PI, Math.PI);
        if (away && src) ang = Math.atan2(a.pos.x - src.x, a.pos.z - src.z) + rnd(-0.6, 0.6);
        const d = away ? rnd(20, 35) : rnd(6, 22);
        x = a.pos.x + Math.sin(ang) * d; z = a.pos.z + Math.cos(ang) * d;
      }
      if (this.okSpot(x, z, a.kind) || away) { a.target = { x, z }; a.tgtSpeed = a.S.walk * rnd(0.85, 1.1); return; }
    }
    a.target = null; a.state = 'graze'; a.t = rnd(3, 6); a.tgtSpeed = 0;
  }

  move(a, dt, player) {
    const T = this.T, S = a.S;
    let want = a.facing;
    if (a.state === 'flee') want = a.fleeDir;
    else if (a.state === 'walk' && a.target) want = Math.atan2(a.target.x - a.pos.x, a.target.z - a.pos.z);
    else if ((a.state === 'alert' && a.seen) || a.state === 'startle') want = a.facing;
    else if (a.state === 'lookback' && a.lookAt) {   // kääntyy kylki uhkaan päin ja katsoo olan yli
      const to = Math.atan2(a.lookAt.x - a.pos.x, a.lookAt.z - a.pos.z), side = wrap(a.facing - to) > 0 ? 1 : -1;
      want = to + side * 1.15;
    }
    else if (a.state === 'graze' && a.faceTo != null) want = a.faceTo;
    else if (a.state === 'graze' && a.eatAt) want = Math.atan2(a.eatAt.x - a.pos.x, a.eatAt.z - a.pos.z);   // kääntyy ruokaa kohti   // jähmettyy; katse kääntyy kaulasta
    // Esteiden ja veden kierto: tunnustellaan eteenpäin kahdella etäisyydellä rungot, kivet, vesi ja jyrkät
    // kohdat, ja valitaan lähin vapaa suunta. Paetessa vapaa suunta jää uudeksi pakosuunnaksi.
    if (a.speed > 0.2 || a.tgtSpeed > 0.2) {
      const rad = S.r * a.s, look = 1.2 + a.speed * 0.55;
      const shore = a.plan?.k === 'juo' ? a.L.wade : Math.min(0.4, a.pos.y - 0.02);   // kahlaa juomaan; vedestä pääsee aina ylöspäin
      const blocked = (ang) => {
        const sx = Math.sin(ang), cz = Math.cos(ang);
        for (const L of [look * 0.5, look]) {
          const x = a.pos.x + sx * L, z = a.pos.z + cz * L, h = T.height(x, z);
          if (h < shore || Math.abs(h - a.pos.y) > L * 0.75) return true;
        }
        for (const it of this.world.nearbyItems(a.pos.x + sx * look * 0.5, a.pos.z + cz * look * 0.5, look * 0.5 + rad)) {
          if (!it.r || it.log || it.pass || it === a.plan?.it) continue;
          const qx = it.x - a.pos.x, qz = it.z - a.pos.z, t = qx * sx + qz * cz;
          if (t < 0 || t > look + it.r) continue;
          if (Math.abs(qx * cz - qz * sx) < it.r + rad * 0.9) return true;
        }
        return false;
      };
      if (blocked(want)) {
        for (const off of [0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 3]) {
          const o2 = a.state === 'flee' && Math.cos(wrap(want + off - a.fleeBase)) < -0.2 ? null : off;   // ei kohti uhkaa
          if (o2 != null && !blocked(want + o2)) { want += o2; break; }
        }
      }
      // jumiutuminen: jos eläin ei etene, käännytään selvästi sivuun hetkeksi
      a.progT = (a.progT || 0) + dt;
      if (a.progT > 0.8) {
        const moved = Math.hypot(a.pos.x - (a.progX ?? a.pos.x), a.pos.z - (a.progZ ?? a.pos.z));
        if (a.progX != null && moved < 0.3 * Math.max(a.speed, 0.4) * a.progT) {
          a.unstuckT = 1.2; a.unstuckDir = wrap(a.facing + (Math.random() < 0.5 ? 1 : -1) * rnd(1.4, 2.2));
          if (a.state === 'walk') a.stuck = true;
          if (a.state === 'flee') a.planT = 1.2;
        }
        a.progT = 0; a.progX = a.pos.x; a.progZ = a.pos.z;
      }
      if (a.unstuckT > 0) { a.unstuckT -= dt; want = a.unstuckDir; }
    }
    // Kääntyminen kulmakiihtyvyydellä: käännös alkaa ja loppuu pehmeästi (ei vakionopeudella nykien).
    // Kävellessä reitti kaartelee hieman (eläin ei kulje viivasuoraan).
    if (a.state === 'walk' && !a.leaving && !(a.plan && a.tgtSpeed < a.S.walk * 0.98)) want += Math.sin(performance.now() * 0.00031 + a.herd * 2.1 + a.s * 9) * 0.16;
    const flee = a.state === 'flee';
    if (!flee && a.vasy > 0) a.vasy = Math.max(0, a.vasy - dt / 60);
    const pn = flee && a.panic > 0, maxRate = flee ? S.turn * (pn ? 1.7 : 1) : 1.3, err = wrap(want - a.facing);
    const desired = Math.max(-maxRate, Math.min(maxRate, err * (flee ? 3.2 : 2.2)));
    const yAcc = (pn ? 15 : flee ? 7 : 2.6) * dt;
    a.yawVel = (a.yawVel || 0) + Math.max(-yAcc, Math.min(yAcc, desired - (a.yawVel || 0)));
    const f0 = a.facing;
    a.facing = wrap(a.facing + a.yawVel * dt);
    a.yawRate = a.yawVel;
    // hidastus jyrkässä käännöksessä
    const turnSlow = Math.abs(wrap(want - a.facing)) > 1.2 ? (pn ? 0.12 : 0.35) : 1, trip = 1 - 0.5 * (a.gp.stum || 0) - 0.75 * (a.gp.rear || 0);
    const acc = a.state === 'flee' || a.state === 'startle' ? 7 : 1.6;
    const ts = a.tgtSpeed * turnSlow * trip * (flee ? 1 : 1 - 0.3 * (a.limp?.k || 0));
    if (a.lie > 0.12) { a.speed = 0; a.yawVel = a.yawRate = 0; a.facing = f0; return this.settle(a); }   // makaa: ensin ylös
    a.speed += Math.max(-acc * 1.5 * dt, Math.min(acc * dt, (ts - a.speed) * Math.min(1, dt * (pn ? 4.5 : 3))));   // pehmeä lähtö ja pysähdys
    if (a.speed > 0.01) {
      a.pos.x += Math.sin(a.facing) * a.speed * dt;
      a.pos.z += Math.cos(a.facing) * a.speed * dt;
      this.world.resolveCollisions(a.pos, S.r * a.s);
      for (const it of this.world.nearbyItems(a.pos.x, a.pos.z, S.r * a.s)) {   // kivet kierretään
        if ((!it.s && !it.cyl) || !it.r) continue;   // kivet ja kannot kierretään (maapuiden yli astutaan)
        const dx = a.pos.x - it.x, dz = a.pos.z - it.z, dd = Math.hypot(dx, dz), mn = S.r * a.s + it.r * 0.9;
        if (dd < mn && dd > 1e-4) { a.pos.x = it.x + dx / dd * mn; a.pos.z = it.z + dz / dd * mn; }
      }
    }
    // laumatoverit eivät mene päällekkäin
    for (const b of this.list) {
      if (b === a) continue;
      const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z, dd = Math.hypot(dx, dz), mn = (S.r * a.s + b.S.r * b.s) * 1.6;
      if (dd < mn && dd > 1e-4) { const k = (mn - dd) / dd * 0.5; a.pos.x += dx * k * dt * 4; a.pos.z += dz * k * dt * 4; }
    }
    // pelaaja ei kävele eläimen läpi (runko kahtena ympyränä)
    if (player.alive !== false) {
      for (const off of [-0.55, 0.55]) {
        const cx = a.pos.x + Math.sin(a.facing) * S.half * off * a.s, cz = a.pos.z + Math.cos(a.facing) * S.half * off * a.s;
        const dx = player.pos.x - cx, dz = player.pos.z - cz, dd = Math.hypot(dx, dz), mn = S.r * a.s + 0.4;
        if (dd < mn && dd > 1e-4 && player.pos.y < a.pos.y + S.legLen * a.s * 1.4) { player.pos.x = cx + dx / dd * mn; player.pos.z = cz + dz / dd * mn; }
      }
    }
    this.settle(a, dt);
  }

  // korkeus ja rungon kallistus rinteen mukaan
  settle(a, dt = 0.016) {
    const T = this.T, S = a.S;
    a.pos.y = T.height(a.pos.x, a.pos.z);
    const L = S.half * a.s, fx = Math.sin(a.facing) * L, fz = Math.cos(a.facing) * L;
    const hf = T.height(a.pos.x + fx, a.pos.z + fz), hb = T.height(a.pos.x - fx, a.pos.z - fz);
    const pitch = Math.max(-0.4, Math.min(0.4, Math.atan2(hb - hf, 2 * L)));
    a.pitch += (pitch - a.pitch) * Math.min(1, dt * 6);
    a.group.position.set(a.pos.x, (hf + hb) * 0.5, a.pos.z);   // kallistus vie sorkat etu- ja takapään maahan
    a.group.rotation.y = a.facing;
    a.inner.rotation.x = a.pitch;
  }

  // jalat IK:lla (gait.js): sorkat pysyvät maassa, runko keinuu ja pää nyökkää askelten tahdissa; eleet eleet.js:stä
  animate(a, dt) {
    if (a.hohto) hohda(a.hohto, dt, this.game?.sky?.night ?? 0);
    bodyPose(a, dt, this);
    const gi = animateIK(a, dt, this.T, rot);
    headPose(a, dt, this, gi.w, gi);
  }

  // nimikyltti on siirretty plates.js:ään (kaikki olennot); tässä vain pelaajan sijainti talteen
  updateLabel(player) { this.playerPos = player.pos; }
}
