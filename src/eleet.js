// Hirven ja peuran eleet: mitä eläin tekee, kun se ei ole pakenemassa, ja miten sen keho reagoi osumaan.
//
// Rauhallinen hirvi elää omaa päiväänsä: se kulkee pajupuskalta toiselle ja riuhtoo lehtiä oksista, syö varpuja ja
// heinää maasta etujalat harallaan (kaula on lyhyt, turpa ei muuten yllä), märehtii, vilkuilee ympärilleen, pysähtyy
// kuuntelemaan, haistelee tuulta, ravistelee, nuolee kylkeään, polkaisee, hankaa sarviaan puunrunkoon, kahlaa juomaan ja
// käy makuulle. Turpa viedään oikeasti siihen kohtaan, josta syödään: puskan mallista haetaan lehden paikka, ja kaulan
// kulmat ratkaistaan niin, että suu osuu siihen (reach). Purtaessa oksa taipuu, ja irrotessa se ponnahtaa takaisin.
//
// Peura syö enemmän maasta kuin puskista: se kuopii etusorkallaan esiin syötävää, rapsuttaa takasorkalla niskaansa,
// käy nuuhkimassa lajitovereitaan ja seuraa johtajaansa. Lajien erot ovat taulukossa LIFE.
//
// Osuma (hitReact): keho nytkähtää iskusta, eläin parkaisee ja nousee takajaloilleen tai potkaisee taakse, ja lähtee
// paniikissa. Paniikin aikana (a.panic) se mutkittelee holtittomasti, loikkii ja kompuroi, ja ontuu haavaansa.
//
// Rakenne: think (animals.js) hoitaa havaitsemisen ja paon; täällä calm() valitsee paikan ja eleen (a.act), ACTS[k]
// kertoo joka ruudulla tavoiteasennon (a.tp), ja pose() vie luut siihen pehmeillä jousilla.
import * as THREE from 'three';
import { windState } from './materials.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rnd = (a, b) => a + Math.random() * (b - a);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();

const LOW = new Set(['mustikka', 'varpu', 'lakka', 'horsma', 'tupas', 'matas', 'sieni']);
const TRUNK = new Set(['koivu', 'hieskoivu', 'ohutkoivu', 'tervaleppa', 'manty', 'kuusi', 'suomanty']);
const LEAF = { pajupuska: 0x6f9440, pensas: 0x6b9038, suomanty: 0x4a6a38, manty: 0x4a6a38, kataja: 0x4c6a44, taimi: 0x2f5230, vadelma: 0x5f8f3a, horsma: 0x5c843a, koivu: 0x7ea040, haarakoivu: 0x7ea040 };

// Lajien mitat ja tavat. Mitat mallin yksiköissä: N1 = niskan juuri (eteen, ylös), A1-A3 = nivelvälit siitä suuhun,
// k = eleiden koko hirveen verrattuna, r = suun luonteva etäisyys niskasta [maassa, vaakasuoraan] ja uMid, uHi, uMax
// korkeudet, joilla se muuttuu; drop = etupään lasku syödessä matalalta [raja, kerroin, enintään].
// browse = puskat ja oksat (paino = kuinka mieluinen), pB = kuinka usein seuraava ruokapaikka on puska.
const LIFE = {
  hirvi: {
    k: 1, N1: [0.26, 1.17], A: [[0.071, 0.071], [0.132, 0.297], [0.66, -0.43]], LIM: [[-0.95, 1.45], [-0.5, 0.7], [-0.8, 0.95]], h0: 1.1, mouth: [0.02, 1.075, 1.1],
    r: [0.62, 0.86], uMid: 0.9, uHi: 1.3, uMax: 1.95, eat: [0.35, 1.8, 1.1], ground: [0.46, 0.69], drop: [0.42, 0.62, 0.24], lie: [0.93, 0.92], rub: 0.9, wade: -0.7,
    browse: { pajupuska: 5, pensas: 4, suomanty: 2.5, vadelma: 2, horsma: 2.5, koivu: 2, haarakoivu: 2, manty: 1.5, kataja: 0.6, taimi: 0.4 }, pB: 0.78, pRub: 0.16, pMate: 0,
    act: { maa: 3, marehdi: 1.5, katso: 1.7, kuuntele: 0.7, haista: 0.8, ravista: 0.35, kylki: 0.6, polje: 0.45, lepaa: 0.45 },
  },
  peura: {
    k: 0.6, N1: [0.188, 0.769], A: [[0.074, 0.069], [0.137, 0.259], [0.271, 0.003]], LIM: [[-0.95, 1.55], [-0.5, 0.75], [-0.8, 0.95]], h0: 1.1, mouth: [0.012, 1.1, 0.67],
    r: [0.3, 0.46], uMid: 0.6, uHi: 1.1, uMax: 1.38, eat: [0.12, 1.25, 0.7], ground: [0.2, 0.33], drop: [0.36, 0.5, 0.165], lie: [0.56, 0.55], rub: 0.62, wade: -0.35,
    browse: { pajupuska: 3, pensas: 3, vadelma: 3, horsma: 4, koivu: 1.5, haarakoivu: 1.5, taimi: 0.3 }, pB: 0.42, pRub: 0.1, pMate: 0.14,
    act: { maa: 3.6, kuopii: 1.4, marehdi: 1.3, katso: 1.9, kuuntele: 0.8, haista: 0.6, ravista: 0.4, kylki: 0.6, rapsuttaa: 0.7, polje: 0.3, lepaa: 0.5 },
  },
};
LIFE.valkoporo = LIFE.peura;
const lateral = (N, u) => (u > N.uHi ? N.r[1] - (u - N.uHi) * 0.45 : lerp(N.r[0], N.r[1], clamp(u / N.uMid, 0, 1)));

function mouthAt(p, out, N) {
  let q = 0, f = 0, u = N.N1[1];
  for (let i = 0; i < 3; i++) { const v = N.A[i]; q += p[i]; const c = Math.cos(q), s = Math.sin(q); f += v[0] * c + v[1] * s; u += v[1] * c - v[0] * s; }
  out[0] = f; out[1] = u;
  return out;
}

// Kaulan kulmat, joilla suu osuu kohtaan (r eteenpäin niskasta, u ylös). Pienimmän neliösumman ratkaisu, joka pysyy
// lähellä luontevaa asentoa: alas kaula kaartuu tasaisesti, ylös pää ojentuu.
const _p = [0, 0, 0], _a = [0, 0], _b = [0, 0];
export function reach(r, u, N = LIFE.hirvi) {
  const LIM = N.LIM, low = clamp((N.h0 - u) / N.h0, -0.9, 1), pref = low > 0 ? [1.0 * low, 0.35 * low, 0.15 * low] : [0.75 * low, 0.3 * low, 0.15 * low];
  const p = _p; p[0] = pref[0]; p[1] = pref[1]; p[2] = pref[2];
  for (let it = 0; it < 10; it++) {
    mouthAt(p, _a, N);
    const e = [r - _a[0], u - _a[1]], J = [];
    for (let k = 0; k < 3; k++) { p[k] += 1e-3; mouthAt(p, _b, N); p[k] -= 1e-3; J.push([(_b[0] - _a[0]) * 1e3, (_b[1] - _a[1]) * 1e3]); }
    // (JJᵀ + λ) y = e - J(p - pref) -> p = pref + Jᵀ y (vaimennettu ratkaisu)
    const W = [1, 0.6, 1.1];
    let a = 0.004, b = 0, c = 0.004, g0 = e[0], g1 = e[1];
    for (let k = 0; k < 3; k++) { a += W[k] * J[k][0] ** 2; b += W[k] * J[k][0] * J[k][1]; c += W[k] * J[k][1] ** 2; const d = p[k] - pref[k]; g0 += J[k][0] * d; g1 += J[k][1] * d; }
    const D = a * c - b * b, y0 = (c * g0 - b * g1) / D, y1 = (a * g1 - b * g0) / D;
    for (let k = 0; k < 3; k++) p[k] = clamp(lerp(p[k], pref[k] + W[k] * (J[k][0] * y0 + J[k][1] * y1), 0.7), LIM[k][0], LIM[k][1]);
  }
  return p;
}

// ---------- Kasvit: lehden paikka ja heilunta ----------
const leafCache = new Map();
// mallin lehtikärjet (harvennettuna) mallin omissa mitoissa
function leavesOf(mesh) {
  const geo = mesh.userData.hi || mesh.geometry;
  let L = leafCache.get(geo);
  if (L) return L;
  const P = geo.attributes.position, G = geo.groups.length > 1 ? geo.groups[1] : { start: 0, count: P.count };
  L = [];
  const step = Math.max(3, Math.floor(G.count / 2400 / 3) * 3);
  for (let i = G.start; i + 2 < G.start + G.count; i += step) {   // kolmion keskipiste
    const j = [0, 1, 2].map((k) => (geo.index ? geo.index.getX(i + k) : i + k));
    L.push([(P.getX(j[0]) + P.getX(j[1]) + P.getX(j[2])) / 3, (P.getY(j[0]) + P.getY(j[1]) + P.getY(j[2])) / 3, (P.getZ(j[0]) + P.getZ(j[1]) + P.getZ(j[2])) / 3]);
  }
  leafCache.set(geo, L);
  return L;
}
const usable = (it) => it.alive && it.mesh && it.mesh.parent && it.index != null;

// satunnainen lehti, joka kelpaa (ok(v) maailman pisteelle); null jos ei löydy
function findLeaf(M, it, ok, tries = 60) {
  if (!usable(it)) return null;
  const L = leavesOf(it.mesh), sh = M.shakes.get(it);
  if (sh) _m.copy(sh.base); else it.mesh.getMatrixAt(it.index, _m);
  _m.premultiply(it.mesh.matrixWorld);
  let best = null, bs = 0;
  for (let i = 0; i < tries; i++) {
    const p = L[(Math.random() * L.length) | 0];
    const v = _w.set(p[0], p[1], p[2]).applyMatrix4(_m), s = ok(v);
    if (s > bs) { bs = s; best = (best || new THREE.Vector3()).copy(v); }
  }
  return best;
}

// Oksan heilunta: koko kasvi kallistuu tyvestään vaimennettuna jousena. Vain mallin oma instanssimatriisi muuttuu.
export function shake(M, it, fx, fz, amp) {
  if (!usable(it)) return;
  let s = M.shakes.get(it);
  if (!s) {
    s = { base: new THREE.Matrix4(), mesh: it.mesh, x: 0, z: 0, vx: 0, vz: 0, fx: 0, fz: 0 };
    it.mesh.getMatrixAt(it.index, s.base);
    M.shakes.set(it, s);
  }
  s.fx = fx * amp; s.fz = fz * amp;                        // pitävä veto (nollataan, kun oksa irtoaa)
}
export function updateShakes(M, dt) {
  const n = Math.ceil(dt / 0.016), h = Math.min(dt / n, 0.02);
  for (const [it, s] of M.shakes) {
    if (!usable(it) || it.mesh !== s.mesh) { M.shakes.delete(it); continue; }
    for (let k = 0; k < n; k++) {
      s.vx += ((s.fx - s.x) * 130 - s.vx * 5) * h; s.vz += ((s.fz - s.z) * 130 - s.vz * 5) * h;
      s.x += s.vx * h; s.z += s.vz * h;
    }
    const still = !s.fx && !s.fz && Math.hypot(s.x, s.z) < 4e-4 && Math.hypot(s.vx, s.vz) < 4e-3;
    if (still) { _m.copy(s.base); M.shakes.delete(it); }
    else {
      const e = s.base.elements, a = Math.hypot(s.x, s.z);
      _w.set(s.z / (a || 1), 0, -s.x / (a || 1));           // akseli kohtisuoraan vetoa vastaan
      _m.makeTranslation(e[12], e[13], e[14]).multiply(_m2.makeRotationAxis(_w, a)).multiply(_m2.makeTranslation(-e[12], -e[13], -e[14])).multiply(s.base);
    }
    it.mesh.setMatrixAt(it.index, _m);
    it.mesh.instanceMatrix.needsUpdate = true;
  }
}
const stiff = (it) => ({ koivu: 0.012, haarakoivu: 0.012, hieskoivu: 0.012, manty: 0.015, kuusi: 0.01, tervaleppa: 0.012, ohutkoivu: 0.03, suomanty: 0.05 }[it.type] ?? 0.1);

// lehtitupsu suussa pureskellessa
let sprigGeo = null, sprigMat = null;
export function makeSprig(head, kind) {
  if (!sprigGeo) {
    const p = [], c = [], quad = (a, b, d, e, col) => { for (const v of [a, b, d, a, d, e]) { p.push(...v); c.push(...col); } };
    quad([0, 0, 0], [0.012, 0, 0], [0.012, -0.03, 0.2], [0, -0.03, 0.2], [0.35, 0.26, 0.16]);
    for (const [x, y, z, s, g] of [[0.05, 0, 0.07, 1, 1], [-0.05, -0.01, 0.1, 1, 0.86], [0.045, -0.03, 0.15, -1, 0.92], [-0.03, -0.03, 0.18, 1, 1.06], [0.01, -0.05, 0.22, -1, 0.96]])
      quad([x - 0.035, y, z], [x, y + 0.02 * s, z - 0.05], [x + 0.035, y, z], [x, y - 0.03, z + 0.055], [0.42 * g, 0.58 * g, 0.22 * g]);
    sprigGeo = new THREE.BufferGeometry();
    sprigGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    sprigGeo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    sprigGeo.computeVertexNormals();
    sprigMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  }
  const m = new THREE.Mesh(sprigGeo, sprigMat);
  head.add(m); m.visible = false;                           // suupieli lepoasennossa (eläin on vielä origossa)
  m.position.copy(head.worldToLocal(new THREE.Vector3(...LIFE[kind].mouth)));
  m.quaternion.copy(head.getWorldQuaternion(new THREE.Quaternion()).invert());
  return m;
}

// ---------- Eleiden apurit ----------
const newPose = () => ({ n: [0, 0, 0], yaw: 0, roll: 0, om: 5, mouth: null, so: [0, 0, 0, 0], up: [0, 0, 0, 0], fx: [0, 0, 0, 0], dropF: 0, dropH: 0, sway: 0, ear: 'vapaa', chew: 0, low: 0 });
const POS = {                                              // pään asennot: kaulan ja pään kulmat (+ = alas)
  lepo: [0.04, 0.02, 0.04], syo: [0.34, 0.12, 0.1], valpas: [-0.34, -0.18, 0.28], haistelu: [-0.3, -0.2, -0.22], alas: [0.85, 0.3, 0.05], hankaus: [0.34, 0.16, 0.72],
};
export function initLife(a) {
  a.L = LIFE[a.kind]; a.act = null; a.tp = newPose(); a.tp.k = a.L.k;
  a.fr = a.fv = 0; a.panic = 0; a.limp = null;                // osuman nytkähdys, paniikki ja ontuminen
  a.gp = { so: a.tp.so, up: a.tp.up, fx: a.tp.fx, dropF: 0, dropH: 0, kF: 0, kH: 0, sway: 0 };
  a.np = [0, 0, 0, 0, 0]; a.nv = [0, 0, 0, 0, 0]; a.lie = 0; a.clock = Math.random() * 50;
  a.gaze = { y: 0, t: 1, p: 0 }; a.earS = [0, 1].map(() => ({ y: 0, p: 0, ty: 0, tp: 0, t: rnd(0.5, 3), fl: 0 }));
  a.sprigT = 0; a.lookYaw = 0;
}
const say = (a, M, name, r = 24) => { const k = 1 - (a.pd ?? 99) / r; if (k > 0) M.game?.sfx?.paikasta(a.pos)[name]?.(k * k); };
const puff = (a, M, x, y, z, n, col, o) => { if ((a.pd ?? 99) < 55) M.game?.particles?.emit(x, y, z, n, col, o); };
const toWorld = (a, x, f, h, M) => { const c = Math.cos(a.facing), s = Math.sin(a.facing), wx = a.pos.x + (x * c + f * s) * a.s, wz = a.pos.z + (-x * s + f * c) * a.s; return new THREE.Vector3(wx, M.T.height(wx, wz) + h * a.s, wz); };
const local = (a, v) => { const c = Math.cos(a.facing), s = Math.sin(a.facing), dx = (v.x - a.pos.x) / a.s, dz = (v.z - a.pos.z) / a.s; return [dx * c - dz * s, (v.y - a.pos.y) / a.s, dx * s + dz * c]; };
// kuinka hyvin piste on suun ulottuvilla paikaltaan (0 = ei yllä)
function reachScore(a, v) {
  const [x, u, f] = local(a, v), N = a.L, r = Math.hypot(x, f - N.N1[0]), yaw = Math.abs(Math.atan2(x, f - N.N1[0]));
  if (yaw > 0.75 || u < 0.03 || u > N.uMax) return 0;
  const off = Math.abs(r - lateral(N, u)) / (0.35 + 0.65 * N.k);
  return off > 0.26 ? 0 : 1.3 - off * 4 - yaw * 0.6;
}
function stance(P, k) {                                    // jalkojen kotipaikat [vasen etu, oikea etu, vasen taka, oikea taka]
  const T = { tasan: [0, 0, 0, 0], hara: [0.2, -0.13, 0.03, -0.05], harb: [-0.13, 0.2, -0.05, 0.03], lepA: [0.03, -0.04, 0.12, -0.05], lepB: [-0.04, 0.03, -0.05, 0.12], juoma: [0.2, 0.12, -0.04, 0.03], veny: [0.3, 0.27, 0, 0] }[k];
  for (let i = 0; i < 4; i++) P.so[i] = T[i] * P.k;
}
// vilkuilu: katse hyppää kohteesta toiseen ja pysyy siinä hetken
function glance(a, dt, A, wide = 0.9, lo = 1, hi = 3) {
  A.gt = (A.gt ?? 0) - dt;
  if (A.gt <= 0) { A.gt = rnd(lo, hi); const y = rnd(0.15, wide); A.gy = (A.gy || (Math.random() < 0.5 ? 1 : -1)) > 0 ? -y : y; if (Math.random() < 0.3) A.gy *= 0.2; A.gp = rnd(-0.08, 0.06); }
  return A.gy;
}

// ---------- Eleet. Palauttaa true, kun ele on valmis. A.t = eleen kesto, A.* = eleen oma muisti ----------
export const ACTS = {
  // syö maasta: nyppii muutaman suupalan, nostaa pään puoliväliin ja pureskelee, jatkaa vierestä
  maa(a, A, dt, M) {
    const P = a.tp, N = a.L;
    if (!A.init) { A.init = 1; A.rounds = 2 + (Math.random() * 3 | 0); A.mode = 'syo'; A.n = 0; A.st = Math.random() < 0.5 ? 'hara' : 'harb'; A.x = 0; }
    P.low = 1;
    if (A.mode === 'syo') {
      if (!A.p) {
        // lähin matala kasvi ulottuvilla, muuten ruoho edessä
        const near = M.world.nearbyItems(a.pos.x + Math.sin(a.facing) * a.s, a.pos.z + Math.cos(a.facing) * a.s, 1.3).filter((it) => LOW.has(it.type));
        const it = near.length && near[(Math.random() * near.length) | 0];
        A.p = it && findLeaf(M, it, (v) => (local(a, v)[1] > 0.6 * N.h0 ? 0 : reachScore(a, v)), 40);
        A.it = A.p ? it : null;
        if (!A.p) { A.x = clamp(A.x + rnd(-0.22, 0.22), -0.3, 0.3); A.p = toWorld(a, A.x * N.k, N.N1[0] + rnd(N.ground[0], N.ground[1]), 0.035, M); }
        A.bt = 0; A.bd = rnd(0.9, 1.6) + (A.n ? 0 : 0.8);
      }
      const u = local(a, A.p)[1];
      stance(P, u < N.drop[0] * 0.85 ? A.st : 'tasan');
      P.dropF = dropAt(N, u);
      A.bt += dt;
      const e = A.bt - A.bd + 0.35;                          // lopussa nykäisy taakse ja sivulle
      const tug = e > 0 ? Math.sin(clamp(e / 0.35, 0, 1) * Math.PI) : 0;
      P.mouth = A.p; P.lift = tug * 0.1 * N.k; P.roll = tug * 0.12 * (A.x > 0 ? 1 : -1); P.om = 6 + tug * 8;
      P.chew = tug ? 0 : 0.7;                                // huulet hamuavat
      if (e > 0 && !A.cut) {
        A.cut = 1; say(a, M, 'nyhto');
        puff(a, M, A.p.x, A.p.y + 0.05, A.p.z, 3, 0x6d8c3a, { speed: 0.5, up: 0.7, grav: -3, life: 0.6, spread: 0.15 });
        if (A.it) { shake(M, A.it, -Math.sin(a.facing), -Math.cos(a.facing), 0.1); }
      }
      if (e > 0.35) {
        if (A.it) shake(M, A.it, 0, 0, 0);
        A.p = null; A.cut = 0;
        if (++A.n >= 3 + (Math.random() * 4 | 0)) { A.mode = 'pure'; A.n = 0; A.mt = rnd(2.2, 4.5); A.up = Math.random() < 0.4; a.sprigT = 1.6; }
      }
    } else if (A.mode === 'pure') {
      setN(P, A.up ? POS.lepo : POS.syo); P.chew = 1; P.dropF = 0.03 * N.k; P.low = A.up ? 0.2 : 0.6;
      if (A.up) P.yaw = glance(a, dt, A, 0.8, 0.8, 2);
      if ((A.mt -= dt) <= 0) { if (--A.rounds <= 0) return true; A.mode = Math.random() < 0.6 ? 'askel' : 'syo'; A.mt = rnd(0.9, 1.8); }
    } else {                                                 // pari askelta eteen pää alhaalla
      setN(P, POS.alas); P.dropF = 0.03 * N.k; stance(P, 'tasan'); a.creep = 0.42;
      if ((A.mt -= dt) <= 0 || a.stuck) { a.creep = 0; a.stuck = false; A.mode = 'syo'; }
    }
    return false;
  },
  // syö oksista ja puskasta: turpa lehteen, ote, riuhtaisu, oksa ponnahtaa, pureskelu
  oksa(a, A, dt, M) {
    const P = a.tp, it = A.it;
    if (!A.init) { A.init = 1; A.left = 3 + (Math.random() * 5 | 0); A.mode = 'hae'; A.miss = 0; }
    if (!usable(it)) return true;
    if (A.mode === 'hae') {
      const e = a.eatAt || it, turn = Math.abs(wrap(Math.atan2(e.x - a.pos.x, e.z - a.pos.z) - a.facing));
      if (turn > 0.3 && A.t < 6) { setN(P, POS.lepo); return false; }   // kääntyy ensin puskaan päin
      A.p = findLeaf(M, it, (v) => reachScore(a, v), 220);
      if (!A.p) {                                            // ei yllä: astuu lähemmäs ja yrittää uudelleen
        setN(P, POS.lepo); A.wait = (A.wait || 0) - dt;
        if (A.wait <= 0) { A.wait = 0.5; A.miss++; }
        a.creep = near(a, it.x, it.z) > 0.9 * a.s ? 0.4 : 0;
        return A.miss > 5;
      }
      a.creep = 0; A.wait = 0;
      A.mode = 'vie'; A.mt = 0; A.side = Math.random() < 0.5 ? 1 : -1;
    }
    const N = a.L, u = local(a, A.p)[1];
    P.low = u < 0.64 * N.h0 ? 0.6 : 0;
    P.dropF = dropAt(N, u) * 0.85;
    stance(P, u < N.drop[0] * 0.6 ? 'hara' : 'tasan');
    A.mt += dt;
    const back = [-Math.sin(a.facing) + Math.cos(a.facing) * 0.5 * A.side, -Math.cos(a.facing) - Math.sin(a.facing) * 0.5 * A.side];
    if (A.mode === 'vie') {
      P.mouth = A.p; P.om = 4.5; P.chew = 0.5;
      if (A.mt > 1.15) { A.mode = 'veto'; A.mt = 0; A.pp = A.p.clone(); A.pull = rnd(0.45, 0.8); }
    } else if (A.mode === 'veto') {                          // ote pitää ja oksa taipuu mukana
      const k = sstep(0, A.pull, A.mt);
      A.pp.copy(A.p).add(_v.set(back[0] * 0.24 * N.k * k, -0.06 * k, back[1] * 0.24 * N.k * k)); P.mouth = A.pp;
      P.roll = 0.22 * k * A.side; P.om = 9;
      shake(M, it, back[0], back[1], stiff(it) * k * 0.9);
      if (A.mt > A.pull) {
        A.mode = 'pure'; A.mt = 0; A.ct = rnd(1.6, 3.4); a.sprigT = A.ct * 0.75;
        shake(M, it, 0, 0, 0); say(a, M, 'oksa');
        puff(a, M, A.p.x, A.p.y, A.p.z, 7, LEAF[it.type] || 0x6f9440, { speed: 0.8, up: 0.6, grav: -1.6, life: 1.5, spread: 0.35 });
        A.look = Math.random() < 0.3 ? rnd(-0.9, 0.9) : 0;
      }
    } else {                                                 // pureskelee turpa irti lehvistä, joskus katsoo muualle
      const c = clamp((u - N.h0) * 0.35 / N.k, -0.2, 0.3);
      setN(P, [POS.lepo[0] - c, POS.lepo[1] - c * 0.4, POS.lepo[2] + 0.08]); P.yaw = A.look; P.chew = 1; P.om = 4;
      if (A.mt > A.ct) { if (--A.left <= 0) return true; A.mode = 'hae'; A.miss = 0; }
    }
    return false;
  },
  // märehtii seisten, paino toisella takajalalla
  marehdi(a, A, dt) {
    const P = a.tp;
    if (!A.init) { A.init = 1; A.dur = rnd(8, 18); A.leg = Math.random() < 0.5 ? 'lepA' : 'lepB'; A.sw = A.dur * rnd(0.4, 0.6); }
    if (A.t > A.sw) { A.sw = 1e9; A.leg = A.leg === 'lepA' ? 'lepB' : 'lepA'; }
    stance(P, A.leg); P.sway = A.leg === 'lepA' ? -0.022 : 0.022; P.dropH = 0.012 * P.k;
    setN(P, POS.lepo); P.chew = 1; P.om = 3; P.yaw = glance(a, dt, A, 0.6, 2, 5);
    return A.t > A.dur;
  },
  // katselee ympärilleen, joskus kääntyy itsekin katsomaan
  katso(a, A, dt) {
    const P = a.tp;
    if (!A.init) { A.init = 1; A.dur = rnd(5, 11); if (Math.random() < 0.35) a.faceTo = wrap(a.facing + rnd(0.5, 1.3) * (Math.random() < 0.5 ? 1 : -1)); }
    setN(P, POS.lepo, POS.valpas, 0.45); P.yaw = glance(a, dt, A, 1.15, 0.9, 2.6); P.om = 6.5; P.n[0] += A.gp || 0;
    return A.t > A.dur;
  },
  // jähmettyy kuuntelemaan: pää pystyssä, vain korvat kääntyilevät. src = äänen suunta
  kuuntele(a, A) {
    const P = a.tp;
    if (!A.init) { A.init = 1; A.dur = rnd(2.4, 5); A.y = A.src ? clamp(wrap(Math.atan2(A.src.x - a.pos.x, A.src.z - a.pos.z) - a.facing), -1.2, 1.2) : rnd(-0.8, 0.8); }
    setN(P, POS.valpas); P.yaw = A.y; P.om = 8; P.ear = A.src ? 'uhka' : 'kuulo';
    return A.t > A.dur;
  },
  // haistelee tuulta turpa koholla
  haista(a, A) {
    const P = a.tp;
    if (!A.init) { A.init = 1; A.dur = rnd(2.5, 4.5); const W = windState.value; A.y = clamp(wrap(Math.atan2(-W.x, -W.y) - a.facing), -0.8, 0.8); }
    setN(P, POS.haistelu); P.n[2] += Math.sin(A.t * 9) * 0.035 * (Math.sin(A.t * 1.7) > -0.3 ? 1 : 0); P.yaw = A.y + Math.sin(A.t * 0.9) * 0.15; P.om = 8;
    return A.t > A.dur;
  },
  // ravistaa päätä ja koko kehoa, korvat läpsyvät
  ravista(a, A, dt, M) {
    const P = a.tp, e = Math.sin(clamp((A.t - 0.35) / 1.25, 0, 1) * Math.PI);
    stance(P, 'tasan'); setN(P, POS.lepo); P.n[0] += 0.12;
    P.roll = Math.sin(A.t * 27) * 0.42 * e; P.sway = Math.sin(A.t * 27 - 1.4) * 0.028 * e; P.om = 30; P.earFlap = Math.sin(A.t * 27 - 0.8) * 0.7 * e;
    if (e > 0.5 && !A.s) { A.s = 1; say(a, M, 'ravistus'); }
    if (e > 0.4 && a.wet > 0 && Math.random() < dt * 60) puff(a, M, a.pos.x, a.pos.y + 1.1 * a.S.legLen * a.s, a.pos.z, 3, 0xcfe0e8, { speed: 2.6, up: 1.5, grav: -8, life: 0.7, spread: 1 });
    if (A.t > 1.8) { a.wet = 0; return true; }
    return false;
  },
  // kääntää pään taakse ja nuolee kylkeään
  kylki(a, A) {
    const P = a.tp;
    if (!A.init) { A.init = 1; A.dur = rnd(3.5, 6); A.side = Math.random() < 0.5 ? 1 : -1; }
    const k = Math.sin(A.t * 5.2);
    setN(P, [0.3 + k * 0.035, 0.2, 0.18 + k * 0.05]); P.yaw = A.side * (2.15 + Math.sin(A.t * 0.7) * 0.12); P.om = 4; P.roll = -A.side * 0.12; P.sway = A.side * 0.015;
    return A.t > A.dur;
  },
  // polkaisee etujalalla (paarmat, hermostuneisuus)
  polje(a, A, dt, M) {
    const P = a.tp;
    if (!A.init) { A.init = 1; A.leg = Math.random() < 0.5 ? 0 : 1; A.n = 1 + (Math.random() * 3 | 0); A.t0 = 0.5; }
    setN(P, POS.lepo); P.om = 5; stance(P, 'tasan'); P.yaw = A.leg ? -0.2 : 0.2;
    const u = A.t - A.t0;                                    // nosto 0,45 s, hetki ilmassa, isku 0,1 s
    P.up[0] = P.up[1] = 0;
    if (u > 0) P.up[A.leg] = 0.17 * P.k * (u < 0.45 ? sstep(0, 0.45, u) : 1 - sstep(0.62, 0.72, u));
    if (u > 0.72) {
      say(a, M, 'tomahdys');
      const f = toWorld(a, (A.leg ? -0.23 : 0.23) * P.k, 0.2 * P.k, 0.03, M);
      puff(a, M, f.x, f.y, f.z, 6, 0x7d6a4a, { speed: 1, up: 0.8, grav: -5, life: 0.5, spread: 0.2 });
      A.t0 = A.t + rnd(0.15, 0.5); if (--A.n <= 0) return true;
    }
    return false;
  },
  // hankaa sarviaan (tai naaras kaulaansa) puunrunkoon: runko tärisee ja kaarnaa irtoaa
  hankaa(a, A, dt, M) {
    const P = a.tp, it = A.it;
    if (!A.init) { A.init = 1; A.dur = rnd(5, 10); }
    if (!usable(it)) return true;
    const on = sstep(0.6, 1.2, A.t) * (1 - sstep(A.dur - 0.7, A.dur - 0.2, A.t)) * (Math.sin(A.t * 0.95) > -0.55 ? 1 : 0.15), k = Math.sin(A.t * 7);
    stance(P, 'hara'); setN(P, POS.hankaus); P.n[0] += k * 0.09 * on; P.yaw = k * 0.2 * on; P.roll = Math.sin(A.t * 7 + 1.1) * 0.32 * on; P.om = 14; P.dropF = 0.05 * P.k; P.sway = k * 0.012 * on;
    const sd = Math.cos(a.facing), cd = -Math.sin(a.facing);
    shake(M, it, sd * k, cd * k, stiff(it) * 0.5 * on);
    if (on > 0.5 && k > 0.9 && !A.s) { A.s = 1; say(a, M, 'hankaus'); const p = toWorld(a, 0, 1.25 * (P.k + 0.1), a.S.legLen * 0.8, M); puff(a, M, lerp(p.x, it.x, 0.5), p.y, lerp(p.z, it.z, 0.5), 3, 0x8a7356, { speed: 0.8, up: 0.5, grav: -6, life: 0.9, spread: 0.3 }); }
    if (k < 0) A.s = 0;
    if (A.t > A.dur) { shake(M, it, 0, 0, 0); return true; }
    return false;
  },
  // juo vedestä kahlaten: turpa pintaan, imee, nostaa pään ja vesi tippuu
  juo(a, A, dt, M) {
    const P = a.tp;
    if (!A.init) { A.init = 1; A.n = 2 + (Math.random() * 2 | 0); A.mode = 0; A.mt = 0; A.len = rnd(4, 7); }
    a.wet = 1; A.mt += dt;
    if (!A.mode) {
      const N = a.L; A.p = toWorld(a, 0, N.N1[0] + (N.ground[0] + N.ground[1]) * 0.57, 0, M); A.p.y = 0.03; P.mouth = A.p; P.om = 4; P.low = 1; P.chew = A.mt > 1.5 ? 0.6 : 0;
      const u = (0.03 - a.pos.y) / a.s; stance(P, u < N.drop[0] * 0.85 ? 'juoma' : 'tasan'); P.dropF = dropAt(N, u);
      if (A.mt > 1.6 && (A.sp = (A.sp || 0) - dt) < 0) { A.sp = 0.5; puff(a, M, A.p.x, 0.05, A.p.z, 1, 0xbfd6de, { speed: 0.4, up: 0.8, grav: -6, life: 0.4, spread: 0.2 }); if (Math.random() < 0.4) say(a, M, 'juonti', 14); }
      if (A.mt > A.len) { A.mode = 1; A.mt = 0; A.hd = rnd(2, 4); }
    } else {
      setN(P, POS.lepo); P.yaw = glance(a, dt, A, 0.8, 0.8, 2); P.dropF = 0; stance(P, 'juoma');
      if (A.mt < 2 && Math.random() < dt * 9) { a.B.head.b.getWorldPosition(_v); const c = a.facing + (a.lookYaw || 0); puff(a, M, _v.x + Math.sin(c) * 0.8 * P.k, _v.y - 0.45 * P.k, _v.z + Math.cos(c) * 0.8 * P.k, 1, 0xcfe0e8, { speed: 0.1, up: 0, grav: -9, life: 0.5, spread: 0.08 }); }
      if (A.mt > A.hd) { if (--A.n <= 0) { a.leaveWater = true; return true; } A.mode = 0; A.mt = 0; A.len = rnd(3, 6); }
    }
    return false;
  },
  // käy makuulle (etupolvet ensin), märehtii ja torkkuu, nousee (takapää ensin) ja venyttelee
  lepaa(a, A, dt) {
    const P = a.tp;
    if (!A.init) { A.init = 1; A.dur = a.night ? rnd(60, 160) : rnd(30, 80); A.nap = rnd(10, 25); }
    if (A.t < A.dur) {
      a.lieT = 1; P.ear = 'vapaa';
      if (a.lie < 0.9) { setN(P, a.lie < 0.4 ? [0.3, 0.1, 0] : [-0.2, -0.1, 0.1]); return false; }
      if (A.t > A.nap && A.t < A.nap + 14) {                 // torkahtaa pää kylkeä vasten maassa
        setN(P, [-0.02, 0.12, 0.05]); P.yaw = 1.5 * (A.sd ||= Math.random() < 0.5 ? 1 : -1); P.om = 1.6; P.ear = 'uni';
      } else { if (A.t > A.nap + 14) { A.nap = A.t + rnd(12, 30); A.sd = 0; } setN(P, [-0.5, -0.22, 0.3]); P.chew = 1; P.om = 3; P.yaw = glance(a, dt, A, 0.9, 2, 5.5); }
      return false;
    }
    a.lieT = 0; setN(P, a.lie > 0.5 ? [0.25, 0.1, 0] : POS.lepo);
    if (a.lie > 0.01) { A.up = A.t; return false; }
    const u = A.t - (A.up ?? A.t);                           // venytys: etujalat eteen, rinta alas, kaula ojossa
    if (u < 1) stance(P, 'tasan');
    else if (u < 3.4) { stance(P, 'veny'); const k = Math.sin(clamp((u - 1.4) / 2, 0, 1) * Math.PI); P.dropF = 0.13 * P.k * k; setN(P, [0.12 * k, -0.15 * k, -0.35 * k]); P.om = 4; }
    else { stance(P, 'tasan'); return u > 4; }
    return false;
  },
};
// kuopii etusorkalla maata: sorkka nousee ja kurottaa eteen, raapaisee taaksepäin, multaa lentää; sitten syö löytönsä
ACTS.kuopii = (a, A, dt, M) => {
  const P = a.tp, N = a.L;
  if (!A.init) { A.init = 1; A.leg = Math.random() < 0.5 ? 0 : 1; A.n = 3 + (Math.random() * 4 | 0); A.t0 = 0.8; }
  const T = 0.62, u = (A.t - A.t0) / T, q = u - Math.floor(u);
  setN(P, [0.92, 0.34, 0.12]); P.low = 0.8; P.om = 5; P.yaw = A.leg ? -0.12 : 0.12; stance(P, 'tasan'); P.dropF = 0.02 * N.k;
  P.up.fill(0); P.fx.fill(0);
  if (u > 0 && u < A.n) {
    const go = sstep(0, 0.42, q), back = sstep(0.42, 0.95, q);
    P.fx[A.leg] = (0.3 * go - 0.3 * back - 0.06 * Math.sin(Math.PI * back)) * N.k;
    P.up[A.leg] = 0.17 * N.k * Math.sin(Math.PI * clamp(q / 0.5, 0, 1));
    P.dropF += 0.018 * N.k * Math.sin(Math.PI * back); P.sway = (A.leg ? 0.012 : -0.012);
    if (q > 0.6 && A.sk !== Math.floor(u)) {
      A.sk = Math.floor(u); say(a, M, 'nyhto'); const f = toWorld(a, (A.leg ? -0.17 : 0.17) * N.k, a.rig[A.leg].H.f + 0.05, 0.03, M);
      puff(a, M, f.x, f.y, f.z, 5, A.sk % 2 ? 0x6a5638 : 0x5c6d34, { speed: 1.2, up: 1.1, grav: -7, life: 0.55, spread: 0.15 });
    }
  }
  if (u < A.n + 0.3) return false;
  P.fx.fill(0); P.up.fill(0); a.nextAct = 'maa';
  return true;
};
// rapsuttaa takasorkalla niskaansa: pää kääntyy ja painuu taakse, takajalka kurottaa eteen ja raapii nopeasti
ACTS.rapsuttaa = (a, A) => {
  const P = a.tp;
  if (!A.init) { A.init = 1; A.leg ??= Math.random() < 0.5 ? 2 : 3; A.dur = rnd(2.6, 4.2); }
  const sd = A.leg === 2 ? 1 : -1, k = sstep(0.45, 1.1, A.t) * (1 - sstep(A.dur - 0.6, A.dur, A.t)), on = Math.sin(A.t * 2.1) > -0.6 ? 1 : 0.1, w = Math.sin(A.t * 34) * on;
  setN(P, [0.5, 0.3, 0.3]); P.yaw = sd * 1.75; P.roll = -sd * 0.35 + w * 0.03 * k; P.om = 5; P.ear = 'uni'; stance(P, 'tasan'); P.sway = sd * -0.05 * k; P.dropH = 0.03 * P.k * k;
  P.scr = { i: A.leg, k, a: [-1.5 + w * 0.05, -0.1 + w * 0.1, 0.2 - w * 0.16, 0.5] };
  return A.t > A.dur + 0.3;
};
// tervehtii lajitoveria: turvat yhteen, nuuhkii kaulaa. b = toinen eläin, joka vastaa samalla eleellä
ACTS.kaveri = (a, A, dt, M) => {
  const P = a.tp, b = A.b;
  if (!A.init) { A.init = 1; A.dur ??= rnd(3.5, 6.5); }
  if (!b || b.dead || b.state !== 'graze' || b.lie > 0.1 || near(a, b.pos.x, b.pos.z) > 3.2 * a.s) return true;
  a.faceTo = Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z);
  if (!A.back && b.act?.k !== 'kaveri') startAct(b, 'kaveri', { b: a, dur: A.dur - 0.4, back: 1 });
  if (Math.abs(wrap(a.faceTo - a.facing)) > 0.5) { setN(P, POS.lepo); return A.t > A.dur; }
  // turpa kohti toisen turpaa, välillä poskea ja kaulaa pitkin
  A.p ||= new THREE.Vector3(); a.B.head.b.getWorldPosition(A.p); b.B.head.b.getWorldPosition(_v); A.p.lerp(_v, 0.5 + 0.03 * Math.sin(A.t * 2.4));
  A.p.y += -0.03 + 0.09 * a.s * Math.sin(A.t * 1.3 + (A.back ? 1 : 0)); const sd = 0.07 * a.s * Math.sin(A.t * 0.9 + (A.back ? 0.4 : 0));
  A.p.x += Math.cos(a.facing) * sd; A.p.z -= Math.sin(a.facing) * sd;
  P.mouth = A.p; P.om = 3.5; P.chew = 0.3; P.ear = 'kuulo'; stance(P, 'tasan');
  return A.t > A.dur;
};
const dropAt = (N, u) => clamp((N.drop[0] - u) * N.drop[1], 0, N.drop[2]);
function setN(P, A, B, k) { for (let i = 0; i < 3; i++) P.n[i] = B ? lerp(A[i], B[i], k) : A[i]; }

export function startAct(a, k, extra) { stopAct(a); a.act = { k, t: 0, ...extra }; }
export function stopAct(a, M) { if (a.act?.it && M?.shakes.has(a.act.it)) shake(M, a.act.it, 0, 0, 0); a.act = null; a.creep = 0; a.faceTo = null; a.eatAt = null; }

// ---------- Rauhallinen elämä: minne mennään ja mitä tehdään ----------
const near = (a, x, z) => Math.hypot(x - a.pos.x, z - a.pos.z);
function clear(a, M, x, z, skip) {
  const h = M.T.height(x, z);
  if (Math.abs(h - a.pos.y) > 3 || h < 0.3) return false;
  return !M.world.nearbyItems(x, z, 0.75 * a.s).some((it) => it !== skip && it.r > 0.1 && !it.log && !it.pass);
}
// seuraava paikka: puska, puunrunko (hankaus), vesi (juonti) tai pelkkä siirtymä (false -> animals.pickTarget)
export function planLife(a, M) {
  a.plan = null; const N = a.L;
  a.thirst = (a.thirst ?? rnd(0, 0.8)) + 0.12;
  if (a.thirst > 1 && Math.random() < 0.6) {                  // lähin ranta: matala kahluupaikka
    let best = null, bd = 34;
    for (let k = 0; k < 16; k++) for (let d = 5; d < bd; d += 2.5) {
      const an = (k / 16) * Math.PI * 2, x = a.pos.x + Math.sin(an) * d, z = a.pos.z + Math.cos(an) * d, h = M.T.height(x, z);
      if (h < -0.02) { let lo = d - 2.5, hi = d; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (M.T.height(a.pos.x + Math.sin(an) * m, a.pos.z + Math.cos(an) * m) < 0.02) hi = m; else lo = m; } bd = d; best = { x: a.pos.x + Math.sin(an) * hi, z: a.pos.z + Math.cos(an) * hi, an }; break; }
    }
    a.thirst = best ? 0 : 0.4;
    if (best) { a.plan = { k: 'juo' }; a.target = { x: best.x, z: best.z }; return true; }
  }
  const items = M.world.nearbyItems(a.pos.x, a.pos.z, 20);
  if (N.pMate && Math.random() < N.pMate) {                    // tervehtimään lajitoveria
    const F = M.list.filter((b) => b !== a && !b.dead && b.kind === a.kind && b.state === 'graze' && !(b.lie > 0) && b.act?.k !== 'oksa' && near(a, b.pos.x, b.pos.z) < 14);
    const b = F[(Math.random() * F.length) | 0];
    if (b) {
      const d = (N.N1[0] + N.r[1]) * (a.s + b.s) * 0.98, x = b.pos.x + Math.sin(b.facing) * d, z = b.pos.z + Math.cos(b.facing) * d;
      if (clear(a, M, x, z)) { a.plan = { k: 'kaveri', b, face: b.pos }; a.target = { x, z }; return true; }
    }
  }
  if (a.antlerOn && Math.random() < N.pRub) {
    const T = items.filter((it) => TRUNK.has(it.type) && it.r > 0.09 && it.r < 0.5 && usable(it));
    for (let n = 0; n < 6 && T.length; n++) {
      const it = T[(Math.random() * T.length) | 0], an = Math.atan2(a.pos.x - it.x, a.pos.z - it.z) + rnd(-0.7, 0.7), d = it.r + N.rub * a.s, x = it.x + Math.sin(an) * d, z = it.z + Math.cos(an) * d;
      if (clear(a, M, x, z, it)) { a.plan = { k: 'hankaa', it }; a.target = { x, z }; return true; }
    }
  }
  if (Math.random() < N.pB) {
    const F = items.filter((it) => N.browse[it.type] && it !== a.lastFood && usable(it) && near(a, it.x, it.z) > 1);
    for (let n = 0; n < 8 && F.length; n++) {
      let it = null, bs = -1;                                // painotettu arvonta: herkku ja lähellä
      for (const f of F) { const s = Math.random() * N.browse[f.type] / (4 + near(a, f.x, f.z)); if (s > bs) { bs = s; it = f; } }
      const v = findLeaf(M, it, (p) => { const u = (p.y - M.T.height(p.x, p.z)) / a.s; return u > N.eat[0] && u < N.eat[1] ? 1 + Math.random() - Math.abs(u - N.eat[2]) * 0.5 : 0; });
      if (!v) { F.splice(F.indexOf(it), 1); continue; }
      const u = (v.y - M.T.height(v.x, v.z)) / a.s, an = (Math.hypot(v.x - it.x, v.z - it.z) > 0.15 ? Math.atan2(v.x - it.x, v.z - it.z) : Math.atan2(a.pos.x - it.x, a.pos.z - it.z)) + rnd(-0.3, 0.3);
      const d = (N.N1[0] + lateral(N, u)) * a.s, x = v.x + Math.sin(an) * d, z = v.z + Math.cos(an) * d;
      if (clear(a, M, x, z, it)) { a.plan = { k: 'oksa', it, face: { x: v.x, z: v.z } }; a.lastFood = it; a.target = { x, z }; return true; }
    }
  }
  return false;
}
function chooseAct(a, M) {
  if (a.leaveWater) { a.leaveWater = false; return null; }
  if (a.nextAct) { const k = a.nextAct; a.nextAct = null; return k; }
  const W = { ...a.L.act };
  if (a.night) { W.lepaa = 1.6; W.maa *= 0.55; }
  if (a.wet) W.ravista = 8;
  const L = 0.9 * a.s, T = M.T, tilt = Math.max(Math.abs(T.height(a.pos.x + L, a.pos.z) - a.pos.y), Math.abs(T.height(a.pos.x, a.pos.z + L) - a.pos.y));
  if (tilt > 0.22 || a.pos.y < 0.7 || (a.acts || 0) < 3 || (a.pd ?? 99) < 14 || M.world.nearbyItems(a.pos.x, a.pos.z, 1.1 * a.s).some((it) => it.r > 0.1)) W.lepaa = 0;
  if (a.pos.y < 0.15) return null;                            // vedessä ei syödä ruohoa
  delete W[a.lastAct];
  let sum = 0; for (const k in W) sum += W[k];
  let r = Math.random() * sum;
  for (const k in W) if ((r -= W[k]) <= 0) return k;
  return 'katso';
}

// Kutsutaan think:stä, kun mikään ei uhkaa. go() lähtee kävelemään (animals.pickTarget).
export function calm(a, dt, M) {
  const faint = a.aw > 0.16 && a.tx != null;                  // jokin kuului tai vilahti: korvat ensin, sitten pää
  a.notice = faint ? 1 : 0;
  if (a.state === 'walk') {
    const d = a.target ? near(a, a.target.x, a.target.z) : 0, P = a.plan;
    if (P?.it && !usable(P.it)) a.plan = null;
    // hidastaa perille tullessa ja pysähtyy tarkasti (muuten turpa ei osu oksaan)
    if (a.plan) a.tgtSpeed = clamp(0.22 + d * 0.55, 0.22, a.S.walk);
    const over = a.plan && d < 0.7 && a.lastTd != null && d > a.lastTd + 1e-4;   // meni jo ohi
    a.lastTd = d;
    if (!a.target || d < (a.plan ? 0.16 : 1.2) || over || a.t < 0 || a.stuck) {
      const arrived = a.plan && d < 0.9; a.stuck = false; a.leaving = false; a.state = 'graze'; a.t = 1e9; a.tgtSpeed = 0; a.lastTd = null; a.acts = 0;
      if (arrived) { startAct(a, P.k, { it: P.it, b: P.b }); if (P.it) a.eatAt = P.face || { x: P.it.x, z: P.it.z }; a.acts = 1; }
      a.plan = null;
    } else if ((a.pauseT = (a.pauseT ?? rnd(6, 14)) - dt) < 0 && d > 3 && !a.leaving) {   // pysähtyy kesken matkan
      a.pauseT = rnd(7, 18); a.resume = { target: a.target, plan: a.plan, t: a.t }; a.state = 'graze'; a.t = 1e9; a.tgtSpeed = 0;
      startAct(a, Math.random() < 0.5 ? 'kuuntele' : Math.random() < 0.6 ? 'katso' : 'haista');
    }
    return;
  }
  a.state = 'graze'; a.leaving = false;
  if (faint && a.aw > 0.24 && a.act?.k !== 'kuuntele' && a.lie < 0.05 && a.lieT < 1) { a.resume = null; stopAct(a, M); startAct(a, 'kuuntele', { src: { x: a.tx, z: a.tz } }); }
  if (!a.act && a.lie > 0.5) startAct(a, 'lepaa');               // valpastui makuulla, vaara meni ohi: jää makaamaan
  if (!a.act) {
    const R = a.resume; a.resume = null;
    if (R && near(a, R.target.x, R.target.z) < 40) { a.state = 'walk'; a.target = R.target; a.plan = R.plan; a.t = Math.max(R.t, 6); a.tgtSpeed = a.S.walk; return; }
    const k = !a.nextAct && Math.random() < Math.min(0.75, (a.acts || 0) * 0.36) ? null : chooseAct(a, M);
    if (!k) { a.state = 'walk'; a.t = rnd(14, 30); a.acts = 0; a.lastAct = null; M.pickTarget(a, null, false); if (a.state !== 'walk') a.t = 1e9; return; }
    startAct(a, k);
  }
  a.tgtSpeed = a.creep || 0;
}

// ---------- Asento luille ----------
function rot3(c, ax, ay, az) {                              // kierrot mallin akselien ympäri: ensin nyökkäys, sitten sivulle
  if (!c) return;
  c.b.quaternion.copy(c.q0).multiply(_q.setFromAxisAngle(c.ay, ay)).multiply(_q.setFromAxisAngle(c.ax, ax));
  if (az) c.b.quaternion.multiply(_q.setFromAxisAngle(c.az, az));
}

// eleen eteneminen ja rungon asento gait.js:lle (ennen jalkoja)
export function bodyPose(a, dt, M) {
  const P = a.tp, g = a.gp, calmNow = a.state === 'graze';
  a.clock += dt;
  P.n[0] = P.n[1] = P.n[2] = 0; P.mouth = null; P.yaw = 0; P.roll = 0; P.sway = 0; P.dropF = P.dropH = 0; P.chew = 0; P.low = 0; P.om = 4; P.ear = 'vapaa'; P.earFlap = 0; P.lift = 0; P.scr = null;
  if (!calmNow && a.act) stopAct(a, M);
  if (!calmNow) { stance(P, 'tasan'); P.up.fill(0); P.fx.fill(0); }
  if (calmNow && a.act) {
    a.act.t += dt;
    if (ACTS[a.act.k](a, a.act, dt, M)) { const k = a.act.k; stopAct(a, M); a.lastAct = k; a.acts = (a.acts || 0) + 1; P.up.fill(0); P.fx.fill(0); }
  } else if (calmNow) setN(P, POS.lepo);
  if (a.act?.k !== 'polje' && a.act?.k !== 'kuopii') { P.up.fill(0); P.fx.fill(0); }
  // makuulle ja ylös: etupää laskee ensin polvilleen, sitten takapää; noustessa takapää ensin. Vaarassa ylös nopeasti.
  if (a.act?.k !== 'lepaa' && a.state !== 'alert') a.lieT = 0;
  const alarm = !calmNow, tl = a.lieT ? 1 : 0;
  a.lie = clamp((a.lie || 0) + (tl > a.lie ? dt / 3 : tl < a.lie ? -dt / (a.panic > 0 ? 0.65 : alarm ? 1.1 : 2.6) : 0), 0, 1);
  const up = !tl, l = a.lie, qF = up ? sstep(0.05, 0.62, l) : sstep(0, 0.6, l), qH = up ? sstep(0.42, 1, l) : sstep(0.4, 1, l);
  const k = Math.min(1, dt * 5);
  a.dF = (a.dF || 0) + (P.dropF - (a.dF || 0)) * k; a.dH = (a.dH || 0) + (P.dropH - (a.dH || 0)) * k;
  g.dropF = a.dF * (1 - qF) + qF * a.L.lie[0]; g.dropH = a.dH * (1 - qH) + qH * a.L.lie[1];
  g.kF = sstep(0.25, 0.85, qF); g.kH = sstep(0.25, 0.85, qH);
  a.sw0 = (a.sw0 || 0) + (P.sway - (a.sw0 || 0)) * Math.min(1, dt * (a.act?.k === 'ravista' ? 40 : 2.5));
  g.scr = P.scr;
  panicPose(a, dt, M, g);
}

// ---------- Osuma ja paniikki ----------
// Osuma: keho nytkähtää poispäin iskusta, eläin parkaisee; takaa osuessa potkaisee, edestä osuessa nousee takajaloilleen
// ja heittäytyy ympäri. Jokin jalka jää kipeäksi, ja ontuminen paranee hitaasti.
export function hitReact(a, fromX, fromZ, amount, M) {
  const rel = wrap(Math.atan2(fromX - a.pos.x, fromZ - a.pos.z) - a.facing), side = Math.sin(rel) > 0 ? 1 : -1, hurt = clamp(amount / a.maxHp, 0.1, 0.6);
  a.fv += side * (1.4 + hurt * 3.5); a.panic = Math.max(a.panic, rnd(6, 9) + hurt * 6); a.wary = 120;
  if (Math.cos(rel) < -0.2) { a.kick = { t: 0, dur: 0.5 }; a.rear = null; } else if (a.speed < 2.5 && a.lie < 0.3) a.rear = { t: 0, dur: 0.75 };
  a.stumT = rnd(1.5, 4); a.kickT = rnd(2, 5);
  const i = a.limp && Math.random() < 0.7 ? a.limp.i : (Math.cos(rel) > 0 ? 0 : 2) + (side > 0 ? 0 : 1);
  a.limp = { i, k: Math.min(1, (a.limp?.k || 0) * 0.6 + 0.25 + hurt * 1.3) };
  say(a, M, a.S.cry, 60);
  puff(a, M, a.pos.x, a.pos.y + 0.1, a.pos.z, 8, 0x7d6a4a, { speed: 1.8, up: 1, grav: -5, life: 0.6, spread: 0.6 });
}
const bell = (o) => (o ? Math.sin(Math.PI * clamp(o.t / o.dur, 0, 1)) : 0);
function panicPose(a, dt, M, g) {
  const S = a.S, k1 = a.L.k, flee = a.state === 'flee';
  if (a.panic > 0) a.panic -= dt * (flee ? 1 : 3);
  if (a.wary > 0) a.wary -= dt;
  if (a.limp && (a.limp.k -= dt / 200) <= 0) a.limp = null;
  for (let r = Math.min(dt, 0.1); r > 0; r -= 0.016) { const h = Math.min(r, 0.016); a.fv += (-a.fr * 150 - a.fv * 9) * h; a.fr += a.fv * h; }
  for (const n of ['rear', 'kick', 'stum', 'leap']) if (a[n] && (a[n].t += dt) >= a[n].dur) a[n] = null;
  if (flee && a.speed > S.trot * 0.8 && !a.leap) {
    if (a.panic > 0) {                                       // hädissään: kompuroi ja potkii välillä juostessaan
      if ((a.stumT -= dt) < 0) { a.stumT = rnd(3, 7); a.stum = { t: 0, dur: 0.6 }; }
      if ((a.kickT -= dt) < 0 && !a.stum) { a.kickT = rnd(3, 6); a.kick = { t: 0, dur: 0.45 }; }
    }
    // peuran loikka: ponnistaa, kun takajalat ovat maassa
    if (S.bound && a.gq > 0.7 && a.speed > S.trot * 1.2 && (a.boundT -= dt * (a.panic > 0 ? 1.8 : 1)) <= 0 && a.phase > 0.06 && a.phase < 0.24 && !a.stum && !a.kick) {
      a.leap = { t: 0, dur: 0.62, h: rnd(0.75, 1.1) }; a.boundT = rnd(S.bound[0], S.bound[1]);
    }
  }
  const rr = bell(a.rear), kk = bell(a.kick), ss = bell(a.stum), lw = bell(a.leap), lu = a.leap ? a.leap.t / a.leap.dur : 0;
  g.rear = rr; g.kick = kk; g.stum = ss;
  g.dropF += (-0.36 * rr + 0.06 * kk + 0.2 * ss) * k1; g.dropH += (0.06 * rr - 0.17 * kk) * k1;
  g.leap = a.leap ? { h: lw * 0.55 * a.leap.h, u: lu, w: lw, f: 1.25 / a.leap.dur } : null;
  if (a.leap) { const c = Math.cos(Math.PI * lu) * Math.min(1, lw * 2); g.dropF -= 0.075 * c; g.dropH += 0.075 * c; }
  g.sway = a.sw0 + a.fr;
  g.limp = a.limp;
}

export function headPose(a, dt, M, moveW, gi) {
  const P = a.tp, B = a.B, S = a.S, K = S.ik, st = a.state;
  const tense = st === 'alert' || st === 'startle' || st === 'lookback';
  const face = (p) => clamp(wrap(Math.atan2(p.x - a.pos.x, p.z - a.pos.z) - a.facing), -1.35, 1.35);
  let om = P.om, nodEx = 0;
  if (tense) {
    setN(P, POS.valpas); P.n[0] -= 0.16 * a.lie; om = st === 'startle' ? 14 : 8; P.ear = 'uhka';
    const p = st === 'lookback' && a.lookAt ? a.lookAt : a.tx != null ? { x: a.tx, z: a.tz } : null;
    if (p) P.yaw = face(p);
    if (st === 'alert') {                                    // nuuhkaisee ja nyökäyttää päätään nähdäkseen paremmin
      const c = a.clock % 5.3; if (c < 1.1) P.n[0] += Math.sin(c / 1.1 * Math.PI * 2) * 0.1;
    }
  } else if (st === 'flee') {
    setN(P, [-0.3, -0.09, 0.14]); P.ear = 'pako'; om = 7;
    if (a.panic > 0) { setN(P, [-0.44, -0.17, 0.16]); P.yaw = Math.sin(a.clock * 4.3) * 0.2 + Math.sin(a.clock * 1.7) * 0.25; P.roll = Math.sin(a.clock * 5.9) * 0.08; om = 9; }
    P.n[0] += 0.55 * a.gp.stum + 0.45 * a.gp.kick - 0.12 * a.gp.rear;
  }
  else if (st === 'walk') {
    // kävellessä pää elää: vilkaisee sivuille, välillä kulkee turpa maassa jälkiä nuuhkien
    const w = (a.wk ||= { t: rnd(2, 5), m: 0, y: 0 });
    if ((w.t -= dt) < 0) { const r = Math.random(); w.m = w.m ? 0 : r < 0.5 ? 1 : r < 0.72 && !a.plan ? 2 : 0; w.t = w.m === 1 ? rnd(0.9, 2.2) : w.m === 2 ? rnd(2, 4.5) : rnd(2.5, 7); w.y = rnd(0.35, 0.95) * (Math.random() < 0.5 ? 1 : -1); w.p = rnd(-0.12, 0.14); }
    setN(P, w.m === 2 && !a.leaving ? [0.78, 0.26, 0.02] : [0.06 + (w.p || 0), 0.02, 0.05]);
    if (w.m === 1) P.yaw = w.y; if (w.m === 2) { P.yaw = Math.sin(a.clock * 1.1) * 0.22; P.low = 0.7; }
    om = 4;
  }
  // epävarma havainto: korvat kääntyvät ääntä kohti ja pureskelu taukoaa, vaikka pää vielä syö
  if (!tense && a.notice && a.tx != null) { P.ear = 'uhka'; P.chew *= 0.15; }

  // turpa kohteeseen
  let yaw = P.yaw, spread = 0;
  if (P.mouth) {
    a.root.updateWorldMatrix(true, false);
    const v = a.root.worldToLocal(_v.copy(P.mouth)), f = v.z - a.L.N1[0];
    yaw = clamp(Math.atan2(v.x, f), -0.95, 0.95);
    const p = reach(Math.hypot(v.x, f) - (P.lift || 0) * 0.7, v.y + (P.lift || 0), a.L);
    P.n[0] = p[0]; P.n[1] = p[1]; P.n[2] = p[2]; spread = 1;
  }
  if (P.chew) {                                              // leuka jauhaa: pää kiertää pientä kehää, tauko nielaistessa
    const c = a.clock * 7.6, on = P.chew * (Math.sin(a.clock * 0.8 + a.herd) > -0.85 ? 1 : 0);
    P.n[2] += Math.sin(c) * 0.03 * on; P.roll += Math.cos(c) * 0.035 * on; nodEx = Math.sin(c) * 0.008 * on;
  }
  // jouset (kriittisesti vaimennettu): eri eleillä eri nopeus
  const T = [P.n[0], P.n[1], P.n[2], yaw, P.roll], n = Math.max(1, Math.ceil(dt * om / 0.25)), h = dt / n;
  for (let i = 0; i < 5; i++) {
    const o = i === 3 ? Math.min(om, 9) * 0.85 : om;
    for (let j = 0; j < n; j++) { a.nv[i] += ((T[i] - a.np[i]) * o * o - 2 * o * a.nv[i]) * h; a.np[i] += a.nv[i] * h; }
  }
  // askelten mukana elävä pää: jää jälkeen rungon liikkeestä, nyökkää käynnissä, pysyy tasaisena ravissa
  a.hy = a.hy ?? 0; a.hv = a.hv ?? 0;
  const shY = gi.shY + a.gp.dropF;
  a.hv += ((shY - a.hy) * 90 - a.hv * 11) * Math.min(dt, 0.05); a.hy += a.hv * Math.min(dt, 0.05);
  const walkish = 1 - clamp(a.np[0], 0, 1) * 0.6;
  const nod = (gi.nod * lerp(K.nod[0], K.nod[1], gi.g) + (st !== 'flee' ? Math.sin(a.phase * Math.PI * 2 + a.herd) * 0.015 * moveW : 0)) * walkish + (a.hy - shY) * 2.2 * gi.g + nodEx;
  const level = P.mouth ? 0 : -gi.pitch * (a.lie > 0.05 ? 1 : 0.7);
  a.turnLook = (a.turnLook || 0) + (clamp(a.yawRate, -1, 1) * 0.35 - (a.turnLook || 0)) * Math.min(1, dt * 4);
  const y = a.np[3] + a.turnLook * (P.mouth ? 0 : 1), r = a.np[4], down = clamp(a.np[0] + a.np[1], 0, 1);
  const s1 = lerp(0.42, spread ? 0.8 : 0.6, down), s2 = (1 - s1) * 0.55, s3 = 1 - s1 - s2;
  rot3(B.neck1, a.np[0] + nod + level, y * s1, r * 0.2);
  rot3(B.neck2, a.np[1] - nod * 0.3, y * s2, r * 0.3);
  rot3(B.head, a.np[2] - nod * 0.4, y * s3, r * 0.5);
  a.lookYaw = a.np[3];
  a.graze += (P.low - a.graze) * Math.min(1, dt * 2.5);        // pää alhaalla: huomaa huonommin (think)
  a.alert += ((tense ? 1 : 0) - a.alert) * Math.min(1, dt * 4);
  ears(a, dt, face);
  // lehtitupsu suussa kutistuu pureskellessa
  a.sprigT -= dt;
  a.sprig.visible = a.sprigT > 0;
  if (a.sprigT > 0) a.sprig.scale.setScalar(clamp(a.sprigT / 1.2, 0.15, 1) * (0.4 + 0.6 * a.L.k));
  // häntä: lepää, huiskaisee välillä; pakoon lähtiessä pystyssä
  a.tailT = (a.tailT ?? 2) - dt; if (a.tailT < 0) { a.tailT = rnd(3, 11); a.tw2 = 1; }
  a.tw2 = Math.max(0, (a.tw2 || 0) - dt * 1.1);
  a.tail += ((st === 'flee' ? -0.7 : tense ? -0.25 : 0) - a.tail) * Math.min(1, dt * 5);
  rot3(B.tail, a.tail, Math.sin(a.tw2 * 22) * 0.4 * a.tw2, 0);
}

// Korvat kääntyvät toisistaan riippumatta. t: 'vapaa' harhailevat, 'kuulo' etsivät, 'uhka' kohti ääntä, 'pako' taakse, 'uni' veltot
function ears(a, dt, face) {
  const m = a.tp.ear, flap = a.tp.earFlap || 0;
  a.earS.forEach((e, i) => {
    const sd = i ? -1 : 1;                                     // vasen +x
    if ((e.t -= dt) < 0) {
      e.t = m === 'kuulo' ? rnd(0.35, 1.1) : rnd(1.2, 4.5);
      if (m !== 'uhka' && Math.random() < 0.3) e.fl = 1;        // läpsäisee (paarma)
      e.ty = m === 'kuulo' ? rnd(-0.75, 0.95) : rnd(-0.3, 0.6); e.tp = m === 'kuulo' ? rnd(-0.5, -0.15) : rnd(-0.2, 0.25);
    }
    let ty = e.ty * sd, tp = e.tp;
    if (m === 'uhka') { const f = clamp(a.tx != null ? face({ x: a.tx, z: a.tz }) - a.np[3] : 0, -1, 1); ty = f * 0.8 - sd * 0.3; tp = -0.4; }
    else if (m === 'pako') { ty = sd * 0.75; tp = 0.45; } else if (m === 'uni') { ty = sd * 0.35; tp = 0.4; }
    e.fl = Math.max(0, e.fl - dt * 2.6);
    e.y += (ty - e.y) * Math.min(1, dt * 9); e.p += (tp - e.p) * Math.min(1, dt * 9);
    const fl = Math.sin(e.fl * Math.PI * 4) * e.fl * 0.5;
    rot3(i ? a.B.earR : a.B.earL, e.p + fl + flap * sd, e.y, 0);
  });
}
