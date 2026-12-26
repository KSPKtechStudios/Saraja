// Puunkaato (ohje 481): kirves tekee runkoon oikean loven siihen, mihin osuu. Kun runko antaa periksi, puu kaatuu fysiikalla
// ja jää maahan pilkottavaksi. Mallin leikkaaminen on puumalli.js:ssä. Kannot, rungot ja kesken jääneet lovet tallentuvat.
import * as THREE from 'three';
import { TYPES, CHUNK } from './world.js';
import { Puumalli } from './puumalli.js';
import { hash2 } from './noise.js';
import { windState } from './materials.js';
import { kartta } from './puutavara.js';

const G = 9.8, DT = 1 / 120, RUNKOJA = 30, KANTOJA = 150, NAKYY = 170, NAKYY_KANTO = 80;
const YLOS = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), PYSTY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);   // rungon oma x-akseli = puun y
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), YKSI = new THREE.Vector3(1, 1, 1);
const rnd = (a, b) => a + Math.random() * (b - a), p2 = (v) => +v.toFixed(2), p3 = (v) => +v.toFixed(3);
export const kaatuu = (type) => { const d = TYPES[type]; return !!d && (!!d.tree || type === 'taimi' || type === 'pokkelo' || type === 'konkelo'); };

// Tuore hakkuupinta: vaalea puu, jossa näkyvät syyt ja terän porrastama jälki
let _lastu = null;
const lastuaine = () => { if (!_lastu) { const C = [[150, 104, 60], [186, 138, 84], [212, 168, 108], [230, 194, 136]]; const t = kartta(32, 32, (put) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const j = (y + ((x >> 3) % 2) * 3) % 8, k = j === 0 ? 0 : j === 1 ? 3 : (x * 5 + (y >> 3) * 7) % 11 === 0 ? 1 : 2; put(x, y, C[k]); } }).map; t.wrapS = t.wrapT = THREE.RepeatWrapping; _lastu = new THREE.MeshLambertMaterial({ map: t, vertexColors: true }); } return _lastu; };

export class Puunkaato {
  constructor(g) { this.g = g; this.W = g.world; this.scene = g.scene; this.rungot = []; this.kannot = []; this.lovet = new Map(); this.W.lisat = []; this.W.haavat = this.lovet; this.W.kaato = this; this.kuoret = {}; this.t = 0; }
  // ---------- mallit ----------
  aineet(type, runko) {
    const M = this.W.mats, L = TYPES[type].mats.map((m, i) => (runko && !i ? this.kuoret[m] ||= new THREE.MeshLambertMaterial({ map: M[m].map, vertexColors: true }) : M[m]));   // kaatuneella ilman tyvisammalta, joka seuraisi puun paikkaa
    return [...L, lastuaine(), M.stumpTop];
  }
  malli(type, s, sy) { return new Puumalli(this.W.geos[TYPES[type].geo], s, sy); }
  verkko(geo, aineet, savy) { const im = new THREE.InstancedMesh(geo, aineet, 1); im.setColorAt(0, savy); im.castShadow = im.receiveShadow = true; this.scene.add(im); return im; }
  pois(im) { this.scene.remove(im); im.geometry.dispose(); im.dispose(); }

  // Pieni malliverkko, jolla kaatuneen rungon varjostin valmistuu jo pelin alussa (main.js lammitys)
  lammitin() { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lastuaine(), 1); m.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(72).fill(1), 3)); m.setMatrixAt(0, new THREE.Matrix4()); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.castShadow = m.receiveShadow = true; return m; }

  // ---------- pystypuun lovet ----------
  // Puun lohko on (uudelleen) rakennettu: piirretään lovettu puu oman verkkonsa kautta (world.js genChunk)
  kiinni(it) { const h = this.lovet.get(it.id); it.hp = Math.min(it.hp, h.hp); if (h.im) this.pois(h.im); h.im = null; h.it = it; this.piirra(h); }
  avaa(it) {
    let h = this.lovet.get(it.id); if (h?.it === it) return h;
    h = { it, hp: it.hp, L: [], sx: 0, sz: 0, max: it.small ? it.hp : TYPES[it.type].hp }; this.lovet.set(it.id, h); return h;
  }
  piirra(h) {
    const it = h.it;
    if (!h.im) {
      const q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(1, 1, 1); it.mesh.getMatrixAt(it.index, _m); _m.decompose(p, q, s); if (it.mesh.instanceColor) it.mesh.getColorAt(it.index, c);
      h.p = p; h.q = q; h.s = s.x; h.sy = s.y; h.c = c; h.M = this.malli(it.type, s.x, s.y); h.mat = _m.clone();
      it.mesh.setMatrixAt(it.index, ZERO); it.mesh.instanceMatrix.needsUpdate = true;
      h.im = this.verkko(new THREE.BufferGeometry(), this.aineet(it.type, false), c); h.im.setMatrixAt(0, h.mat); it.mesh = h.im; it.index = 0;
    }
    const vanha = h.im.geometry; h.im.geometry = h.M.rakenna({ lovet: h.L, karsi: h.L.length ? [[0, h.y + 1.1]] : [] }); vanha.dispose(); h.im.boundingSphere = null;
  }
  // suunta puun omassa avaruudessa (rad) maailman suunnasta (x, z)
  kulma(q, x, z) { _v.set(x, 0, z).applyQuaternion(_q.copy(q).invert()); return Math.atan2(_v.z, _v.x); }
  // Kirveen osuma: teho = iskun osuus, p = lyöjän paikka
  isku(it, teho, p) {
    if (it.type === 'runko') return this.iskuRunkoon(it, teho, p);
    if (it.type === 'kaatokanto') return this.iskuKantoon(it, teho, p);
    const h = this.avaa(it), eka = !h.L.length; if (!h.im) this.piirra(h);
    const dx = p.x - it.x, dz = p.z - it.z, l = Math.hypot(dx, dz) || 1, a = this.kulma(h.q, dx / l, dz / l);
    h.y ??= (it.y - h.p.y + (it.r < 0.2 ? 0.55 : 0.72)) / 1; h.hp = it.hp; h.sx -= dx / l * teho; h.sz -= dz / l * teho;
    this.lovi(h.M, h.L, a, h.y, teho / h.max, 1.45); this.piirra(h);
    if (eka && ['kuusi', 'aarnikuusi', 'taimi'].includes(it.type)) this.g.particles.emit(it.x, it.y + 1.2, it.z, 14, 0x24452a, { speed: 2, up: 1, spread: 1.2, life: 1, grav: -4 });   // alaoksat putoavat
    return _v.set(it.x + dx / l * it.r, h.p.y + h.y, it.z + dz / l * it.r).clone();
  }
  // Syventää samasta suunnasta lyötyä lovea tai aloittaa uuden, ja jättää viereen pienen kirveenjäljen
  lovi(M, L, a, y, osuus, taysi) {
    const R = M.siivu(y).r, ero = (b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    let N = L.find((n) => n[4] && ero(n[0]) < 0.7 && Math.abs(n[1] - y) < 0.12); if (!N && L.filter((n) => n[4]).length < 4) L.push(N = [p2(a), p3(y), 0, 0, 1]); N ||= L.find((n) => n[4]);
    N[2] = p3(Math.min(R * 1.4, N[2] + Math.max(R * 0.22, osuus * R * taysi))); N[3] = p3(0.03 + N[2] * 0.42);
    if (L.length < 9) L.push([p2(a + rnd(-0.55, 0.55)), p3(y + (Math.random() < 0.5 ? -1 : 1) * (N[3] + rnd(0.02, 0.09))), p3(R * rnd(0.1, 0.2)), p3(rnd(0.012, 0.022)), 0]);
  }

  // ---------- kaatuminen ----------
  kaada(it, saalis, W) {
    const g = this.g, h = this.avaa(it); if (!h.im) this.piirra(h); h.y ??= it.y - h.p.y + 0.6;
    const { type, small } = it, def = TYPES[type], M = h.M, y = h.y, T = this.W.terrain, S = Math.sign;
    // Suunta: iskut työntävät poispäin, mutta puun oma kallistus, rinne ja tuuli ratkaisevat loput
    const ka = hash2(Math.round(it.x * 9), Math.round(it.z * 9), 480) * 6.283, km = hash2(Math.round(it.x * 9), Math.round(it.z * 9), 481) * 1.25, hl = Math.hypot(h.sx, h.sz) || 1, e = 1.5, w = windState.value;
    const rx = (T.height(it.x - e, it.z) - T.height(it.x + e, it.z)) / (2 * e), rz = (T.height(it.x, it.z - e) - T.height(it.x, it.z + e)) / (2 * e);
    const D = new THREE.Vector3(h.sx / hl + Math.cos(ka) * km + rx * 1.8 + w.x * w.z * 0.7, 0, h.sz / hl + Math.sin(ka) * km + rz * 1.8 + w.y * w.z * 0.7); if (D.lengthSq() < 0.01) D.set(1, 0, 0); D.normalize();
    // pätkät ja niiden osuus saaliista: tyvestä eniten
    const H = M.ylin - y, pehmea = !!def.soft || H < 3.4, K = pehmea ? 1 : H < 8.5 || M.siivu(y).r < 0.2 ? 2 : H < 15 ? 3 : 4, segs = [];
    for (let i = 0; i < K; i++) segs.push({ y0: p3(y + H * i / K), y1: p3(i === K - 1 ? M.ylin + 0.5 : y + H * (i + 1) / K), hp: pehmea ? 0.5 : (it.tier ?? def.tier ?? 1) > 1 ? 7 : 4, saalis: {} });
    for (const k in saalis) for (let n = 0; n < saalis[k]; n++) { const q = segs[n % K].saalis; q[k] = (q[k] || 0) + 1; }
    const lovet = h.L.map((n) => [...n]), kanta = { type, s: p3(h.s), sy: p3(h.sy), c: h.c, tier: it.tier ?? def.tier ?? 1, pehmea, lovet };
    this.W.removeItem(it); this.pois(h.im); this.lovet.delete(it.id);
    if (it.r > 0.05 && type !== 'suomanty') this.kanto({ ...kanta, p: h.p, q: h.q, y, r: Math.max(it.r * 0.8, M.siivu(y).r) });
    const b = this.runko({ ...kanta, M, segs, q: h.q.clone().multiply(PYSTY), p: new THREE.Vector3(0, y + (Math.min(segs[K - 1].y1, M.ylin) - y) / 2, 0).applyQuaternion(h.q).add(h.p), murtunut: true });
    b.sarana = b.P[0].clone(); b.saranaT = 0; b.suunta = D; b.kaatuu = true;
    for (const [i, q] of b.P.entries()) b.V[i].copy(q).addScaledVector(D, -(b.S[i] - b.S[0]) / (b.S[b.S.length - 1] - b.S[0]) * 0.4 * Math.sqrt(H / 9) * DT * 2.2);
    g.sfx.hajoaa(0.45); return b;
  }
  runko(o) {
    const b = { ...o, hereilla: true, lepo: 0, t: 0, osuneet: new Set(), nopeus: 0 }; b.M ||= this.malli(o.type, o.s, o.sy);
    const y0 = b.segs[0].y0, y1 = Math.min(b.segs[b.segs.length - 1].y1, b.M.ylin); b.y0 = y0; b.y1 = y1; b.keski = (y0 + y1) / 2; b.L = y1 - y0;
    b.im = this.verkko(new THREE.BufferGeometry(), this.aineet(b.type, true), b.c); this.muotoile(b);
    const n = Math.max(3, Math.min(9, Math.round(b.L / 1.1) + 1)); b.S = []; b.R = []; b.m = []; b.P = []; b.V = [];
    const a = X.clone().applyQuaternion(b.q); let mm = 0, ms = 0;
    for (let i = 0; i < n; i++) { const y = y0 + b.L * (i + 0.02) / (n - 0.96), r = b.M.siivu(Math.min(y, y1 - 0.05)).r, m = r * r + 0.004; b.S.push(y - b.keski); b.R.push(r + (b.lehtia && i > n * 0.3 ? 0.06 + r * 0.7 : 0)); b.m.push(m); mm += m; ms += m * (y - b.keski); }
    b.mm = mm; b.sm = ms / mm; for (const s of b.S) { const q = b.p.clone().addScaledVector(a, s); b.P.push(q); b.V.push(q.clone()); }
    b.it = { type: 'runko', runko: b, x: b.p.x, y: b.p.y, z: b.p.z, r: 0, qr: b.L / 2 + 0.4, hp: 1, tier: b.tier, soft: b.pehmea, id: 'runko', alive: true, log: { ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, rad: b.M.siivu(y0 + 0.1).r, taper: 0 } };
    b.it.log.taper = 1 - Math.min(1, b.M.siivu(y1 - 0.1).r / b.it.log.rad); this.W.lisat.push(b.it); this.rungot.push(b); this.asento(b);
    if (this.rungot.length > RUNKOJA) { const P = this.g.player?.pos || b.p, e = (q) => (q === b || q.hereilla ? -1 : Math.hypot(q.p.x - P.x, q.p.z - P.z)); this.poistaRunko(this.rungot.reduce((x, q) => (e(q) > e(x) ? q : x))); }   // kaukaisin lahoaa pois
    return b;
  }
  muotoile(b) { const vanha = b.im.geometry; b.im.geometry = b.M.rakenna({ lovet: b.lovet, y0: b.y0, y1: b.segs[b.segs.length - 1].y1 > b.M.ylin ? null : b.y1, salot0: b.murtunut, akseli: b.keski, karsi: b.segs.filter((s) => s.karsittu).map((s) => [s.y0, s.y1]) }); b.lehtia = b.im.geometry.userData.lehtia; vanha.dispose(); b.im.boundingSphere = null; }
  poistaRunko(b) { this.pois(b.im); this.rungot = this.rungot.filter((q) => q !== b); b.it.alive = false; this.W.lisat = this.W.lisat.filter((q) => q !== b.it); }
  asento(b) {
    b.im.setMatrixAt(0, _m.compose(b.p, b.q, YKSI)); b.im.instanceMatrix.needsUpdate = true; b.im.boundingSphere = null;
    const a = _v.copy(X).applyQuaternion(b.q), h = b.L / 2, L = b.it.log; L.ax = b.p.x - a.x * h; L.ay = b.p.y - a.y * h; L.az = b.p.z - a.z * h; L.bx = b.p.x + a.x * h; L.by = b.p.y + a.y * h; L.bz = b.p.z + a.z * h;
    b.it.x = b.p.x; b.it.y = b.p.y; b.it.z = b.p.z; b.it.alive = Math.abs(a.y) < 0.75 && !b.sarana;
  }
  // Runko on jäykkä sauva, jonka pisteet putoavat, törmäävät ja sovitetaan takaisin suoraksi
  askel(b, esteet, laatikot) {
    const T = this.W.terrain, n = b.P.length, a0 = _v.copy(X).applyQuaternion(b.q).clone(), C = new THREE.Vector3(), A = new THREE.Vector3(), v = new THREE.Vector3(), poik = new THREE.Vector3(); let vyor = 0, koski = 0, nop = 0;
    for (let i = 0; i < n; i++) {
      const p = b.P[i], q = b.V[i]; v.copy(p).sub(q).multiplyScalar(b.lehtia ? 0.9992 : 0.9998); if (v.lengthSq() > 0.09) v.setLength(0.3); q.copy(p); p.add(v); p.y -= G * DT * DT;
      const ala = p.y - b.R[i]; if (ala < 0 && T.height(p.x, p.z) < -0.2) { p.y += G * DT * DT * Math.min(1.6, -ala / b.R[i]); p.x -= v.x * 0.012; p.y -= v.y * 0.03; p.z -= v.z * 0.012; }   // puu kelluu
    }
    for (let i = 0; i < n; i++) {
      const p = b.P[i], q = b.V[i], r = b.R[i]; let h = T.height(p.x, p.z);
      for (const it of esteet) if (it.s || it.cyl || it.log) { if (Math.abs(it.x - p.x) > (it.qr ?? it.r) + 1 || Math.abs(it.z - p.z) > (it.qr ?? it.r) + 1) continue; const S = this.W.solidAt(it, p.x, p.z, 0); if (S && S.h > h && p.y > S.h - 0.45) h = S.h; }
      for (const B of laatikot) if (p.x > B.x0 && p.x < B.x1 && p.z > B.z0 && p.z < B.z1 && B.y1 > h && p.y > B.y1 - 0.5) h = B.y1;
      if (p.y - r < h) {
        const isku = q.y - p.y; p.y += Math.min(h + r - p.y, 0.05 + isku); koski++; if (isku / DT > 2 && !b.jysahti) this.jysays(b, isku / DT);
        v.set(p.x - q.x, 0, p.z - q.z); const pit = v.dot(a0) / Math.max(0.05, 1 - a0.y * a0.y); poik.set(v.x - a0.x * pit, 0, v.z - a0.z * pit); const kp = 0.3, ks = b.lehtia ? 0.2 : 0.012;
        p.x -= a0.x * pit * kp + poik.x * ks; p.z -= a0.z * pit * kp + poik.z * ks; vyor += (poik.x * -a0.z + poik.z * a0.x) / r;
      }
    }
    // pystyssä olevat rungot työntävät sivuun
    for (const it of esteet) if (it.r > 0.05 && !it.s && !it.cyl && !it.log && !it.pass) {
      const P0 = b.P[0], P1 = b.P[n - 1], ex = P1.x - P0.x, ez = P1.z - P0.z, l2 = ex * ex + ez * ez; if (l2 < 0.3) continue;
      const t = Math.max(0, Math.min(1, ((it.x - P0.x) * ex + (it.z - P0.z) * ez) / l2)), dx = P0.x + ex * t - it.x, dz = P0.z + ez * t - it.z, d = Math.hypot(dx, dz) || 1e-3, R = it.r + b.R[Math.round(t * (n - 1))] * 0.8;
      if (d > R || P0.y + (P1.y - P0.y) * t > it.y + (TYPES[it.type]?.top || 3) * 0.9) continue; const k = Math.min(0.03, R - d);
      for (let i = 0; i < n; i++) { const w = Math.max(0, 1 - Math.abs(i / (n - 1) - t) * 1.6); b.P[i].x += dx / d * k * w; b.P[i].z += dz / d * k * w; }
    }
    // sovitus jäykäksi
    if (b.sarana) { for (let i = 1; i < n; i++) A.addScaledVector(v.copy(b.P[i]).sub(b.sarana), b.m[i] * (b.S[i] - b.S[0])); A.normalize(); C.copy(b.sarana).addScaledVector(A, -b.S[0]); } else {
      for (let i = 0; i < n; i++) C.addScaledVector(b.P[i], b.m[i] / b.mm); for (let i = 0; i < n; i++) A.addScaledVector(v.copy(b.P[i]).sub(C), b.m[i] * (b.S[i] - b.sm)); A.normalize(); C.addScaledVector(A, -b.sm);
    }
    for (let i = 0; i < n; i++) { b.P[i].copy(C).addScaledVector(A, b.S[i]); nop = Math.max(nop, b.P[i].distanceTo(b.V[i]) / DT); }
    b.p.copy(C); b.q.premultiply(_q.setFromUnitVectors(a0, A)); if (koski && vyor) b.q.premultiply(_q.setFromAxisAngle(A, Math.max(-0.1, Math.min(0.1, vyor / koski)))); b.q.normalize(); b.nopeus = nop;
    if (b.sarana && ((b.saranaT += DT) > 7 || A.y < 0.4)) { b.sarana = null; for (const [i, q] of b.V.entries()) q.addScaledVector(b.suunta, -0.7 * DT * (1 - i / n)); }
  }
  jysays(b, v) {
    b.jysahti = true; const g = this.g, p = g.player.pos, d = Math.hypot(b.p.x - p.x, b.p.z - p.z), k = Math.max(0, 1 - d / 60) * Math.min(1, b.L / 7);
    if (k > 0.05) { if (k > 0.25) g.sfx.fell(); g.sfx.hajoaa(k); }
    const lehti = TYPES[b.type].birch ? 0x74a03c : TYPES[b.type].dark ? 0x3c6a2c : 0x24452a;
    b.P.forEach((q, i) => { const y = this.W.terrain.height(q.x, q.z); g.particles.emit(q.x, y + 0.1, q.z, 5, 0x7a6a4c, { speed: 2.4, up: 1.4, spread: 0.6, life: 0.8 }); if (b.lehtia && i > 1) g.particles.emit(q.x, q.y + 0.4, q.z, 9, lehti, { speed: 2.4, up: 2.2, spread: 1.4, life: 1.3, grav: -4 }); });
  }
  // Kaatuva puu osuu siihen, mikä jää alle
  osumat(b) {
    const g = this.g, n = b.P.length, voima = Math.min(1, b.L / 8) * Math.min(1.3, b.it.log.rad / 0.25), D = b.suunta || X;
    const osuu = (p, kork, r) => { for (let i = 1; i < n; i++) { const A = b.P[i - 1], B = b.P[i], dx = B.x - A.x, dz = B.z - A.z, t = Math.max(0, Math.min(1, ((p.x - A.x) * dx + (p.z - A.z) * dz) / (dx * dx + dz * dz || 1))), y = A.y + (B.y - A.y) * t, v = b.P[i].distanceTo(b.V[i]) / DT; if (v > 2.5 && y > p.y - 0.3 && y < p.y + kork + 0.2 && Math.hypot(A.x + dx * t - p.x, A.z + dz * t - p.z) < r + b.R[i]) return v; } return 0; };
    const kaikki = (lista, kork, r, f) => { for (const o of [...lista]) { if (o.dead || b.osuneet.has(o) || Math.abs(o.pos.x - b.p.x) > b.L || Math.abs(o.pos.z - b.p.z) > b.L) continue; const v = osuu(o.pos, kork, r); if (v) { b.osuneet.add(o); f(o, Math.round(Math.min(120, v * 14 * voima))); } } };
    kaikki(g.hiisi.list, 2, 0.4, (o, n) => g.hiisi.damage(o, n, D.x, D.z)); kaikki(g.wolves.list, 0.9, 0.4, (o, n) => g.wolves.damage(o, n, D.x, D.z, g)); kaikki(g.maahiset.list, 1, 0.3, (o, n) => g.maahiset.damage(o, Math.min(60, n), D.x, D.z, g));
    kaikki(g.animals.list, 1.5, 0.5, (o, n) => g.animals.damage(o, n, b.p.x, b.p.z, g)); kaikki(g.hares.list, 0.3, 0.2, (o, n) => g.hares.damage(o, n, b.p.x, b.p.z, g));
    const P = g.player; if (P.alive && !b.osuneet.has(P)) { const v = osuu(P.pos, 1.7, 0.25); if (v) { b.osuneet.add(P); P.damage(Math.round(Math.min(45, v * 5 * voima)), g, { x: P.pos.x - D.x, z: P.pos.z - D.z }); } }
  }
  update(dt) {
    const g = this.g, pp = g.player.pos; dt = Math.min(dt, 0.05); this.t += dt; const hitaasti = this.t > 0.4; if (hitaasti) this.t = 0;
    for (const b of this.rungot) {
      const d = Math.hypot(b.p.x - pp.x, b.p.z - pp.z); if (hitaasti || b.hereilla) b.im.visible = d < NAKYY && !this.W.caves.inside;
      if (!b.hereilla || d > 90) continue; b.t += dt;
      if (!b.esteet || b.t - b.esteT > 0.35) { b.esteT = b.t; b.esteet = this.W.nearbyItems(b.p.x, b.p.z, b.L / 2 + 1).filter((q) => q !== b.it && (q.r || q.log)); b.laatikot = (g.builds?.near(b.p.x, b.p.z, b.L / 2 + 2) || []).flatMap((q) => q.boxes); }
      b.jaa = (b.jaa || 0) + dt; let n = 0; while (b.jaa > DT && n++ < 7) { b.jaa -= DT; this.askel(b, b.esteet, b.laatikot); } if (n >= 7) b.jaa = 0;
      if (b.kaatuu && b.nopeus > 2.5) this.osumat(b); this.asento(b);
      b.lepo = b.nopeus < 0.12 && !b.sarana ? b.lepo + dt : 0; if (b.lepo > 0.7 || (b.t > 25 && b.nopeus < 0.6)) { b.hereilla = false; b.kaatuu = false; b.esteet = b.laatikot = null; for (const [i, q] of b.V.entries()) q.copy(b.P[i]); g.save(); }
    }
    if (hitaasti) {
      for (const k of this.kannot) { const n = Math.hypot(k.p.x - pp.x, k.p.z - pp.z) < NAKYY_KANTO && !this.W.caves.inside; if (n && !k.im) this.piirraKanto(k); else if (!n && k.im) { this.pois(k.im); k.im = null; } }
      for (const h of this.lovet.values()) if (h.im) { const c = this.W.chunks.get(this.W.key(Math.floor(h.it.x / CHUNK), Math.floor(h.it.z / CHUNK))); if (!c?.items.includes(h.it)) { this.pois(h.im); h.im = null; } }
    }
  }
  heraa(b) { b.hereilla = true; b.lepo = 0; b.t = 0; b.esteet = null; }

  // ---------- pilkkominen ----------
  iskuRunkoon(it, teho, p) {
    const b = it.runko, L = it.log, dx = L.bx - L.ax, dz = L.bz - L.az, fx = p.x + Math.sin(this.g.player.facing) * 1.1, fz = p.z + Math.cos(this.g.player.facing) * 1.1;
    const t = Math.max(0.04, Math.min(0.96, ((fx - L.ax) * dx + (fz - L.az) * dz) / (dx * dx + dz * dz || 1))), y = b.y0 + b.L * t, i = Math.max(0, b.segs.findIndex((s) => y < s.y1)), S = b.segs[i], w = new THREE.Vector3(L.ax + dx * t, L.ay + (L.by - L.ay) * t, L.az + dz * t);
    if (!S.karsittu) { S.karsittu = 1; for (let k = 0; k < 5; k++) { const u = (S.y0 + (S.y1 - S.y0) * (k + 0.5) / 5 - b.y0) / b.L; if (b.lehtia && u < 1) this.g.particles.emit(L.ax + dx * u, L.ay + (L.by - L.ay) * u + 0.5, L.az + dz * u, 7, TYPES[b.type].birch ? 0x74a03c : 0x24452a, { speed: 2, up: 1.8, spread: 1.2, life: 1.2, grav: -4 }); } this.heraa(b); }   // ensimmäinen isku karsii oksat pätkästä
    S.hp -= teho; const n = _v.set(p.x - w.x, 1.1, p.z - w.z).applyQuaternion(_q.copy(b.q).multiply(PYSTY.clone().invert()).invert()), a = Math.atan2(n.z, n.x);
    if (S.hp > 0) { this.lovi(b.M, b.lovet, a, y, 0.35, 1.3); this.muotoile(b); return w; }
    // pätkä irtoaa: loput palat jäävät omiksi rungoikseen ja asettuvat uudelleen
    const g = this.g; g.sfx.hajoaa(0.55); for (const k in S.saalis) g.gain(k, S.saalis[k]);
    const ka = X.clone().applyQuaternion(b.q); for (let k = 0; k < 6; k++) { const q = b.p.clone().addScaledVector(ka, S.y0 - b.keski + (Math.min(S.y1, b.M.ylin) - S.y0) * (k + 0.5) / 6); g.particles.emit(q.x, q.y + 0.1, q.z, 6, 0xc9a26b, { speed: 2.6, up: 2.4, spread: 0.4, life: 0.8 }); if (b.lehtia) g.particles.emit(q.x, q.y + 0.4, q.z, 5, TYPES[b.type].birch ? 0x74a03c : 0x24452a, { speed: 2, up: 1.6, spread: 1, life: 1.2, grav: -4 }); }
    const osat = [b.segs.slice(0, i), b.segs.slice(i + 1)]; this.poistaRunko(b);
    osat.forEach((segs, k) => { if (!segs.length) return; const y0 = segs[0].y0, y1 = Math.min(segs[segs.length - 1].y1, b.M.ylin); this.runko({ type: b.type, s: b.s, sy: b.sy, c: b.c, tier: b.tier, pehmea: b.pehmea, M: b.M, lovet: b.lovet.filter((n) => n[1] > y0 && n[1] < y1), segs, q: b.q.clone(), p: b.p.clone().addScaledVector(ka, (y0 + y1) / 2 - b.keski), murtunut: b.murtunut && !k }).jysahti = true; });
    for (const q of this.rungot) if (Math.hypot(q.p.x - b.p.x, q.p.z - b.p.z) < (q.L + b.L) / 2 + 1) this.heraa(q);
    g.save(); return w;
  }

  // ---------- kannot ----------
  // Kannon kesto paksuuden mukaan: ohut 5, tavallinen 8-9, aarnipuu 10
  kanto(o) {
    const k = { ...o }; k.hp ??= k.pehmea ? 2 : k.r < 0.18 ? 5 : Math.min(10, Math.round(6 + k.r * 6)); k.it = { type: 'kaatokanto', kanto: k, x: k.p.x, y: this.W.terrain.height(k.p.x, k.p.z), z: k.p.z, r: k.r, hp: k.hp, tier: k.tier, soft: k.pehmea, id: 'kanto', alive: true, cyl: { R: k.r, top: k.p.y + k.y - 0.03 } };
    this.kannot.push(k); this.W.lisat.push(k.it); this.piirraKanto(k); if (this.kannot.length > KANTOJA) this.poistaKanto(this.kannot[0]); return k;
  }
  piirraKanto(k) {
    const M = this.malli(k.type, k.s, k.sy), geo = M.rakenna({ lovet: k.lovet, y1: k.y, salot1: true, karsi: [[0, 1e9]] }); if (k.im) this.pois(k.im);
    k.im = this.verkko(geo, this.aineet(k.type, false), k.c); k.im.setMatrixAt(0, _m.compose(k.p, k.q, _s.set(k.s, k.sy, k.s)));
  }
  poistaKanto(k) { if (k.im) this.pois(k.im); k.it.alive = false; this.kannot = this.kannot.filter((q) => q !== k); this.W.lisat = this.W.lisat.filter((q) => q !== k.it); }
  iskuKantoon(it, teho, p) {
    const k = it.kanto, dx = p.x - it.x, dz = p.z - it.z, l = Math.hypot(dx, dz) || 1, w = new THREE.Vector3(it.x + dx / l * k.r, k.p.y + k.y - 0.1, it.z + dz / l * k.r); k.hp -= teho;
    if (k.hp > 0) { if (k.lovet.length < 11) k.lovet.push([p2(this.kulma(k.q, dx / l, dz / l)), p3(k.y - 0.2), p3(k.r * 0.45), p3(0.03 + k.r * 0.18), 1]); this.piirraKanto(k); return w; }
    this.poistaKanto(k); this.g.sfx.hajoaa(0.4); this.g.particles.emit(it.x, it.y + 0.3, it.z, 22, 0x8a6a44, { speed: 3, up: 3, spread: 0.6 }); this.g.gain('puu', 1);
    for (const q of this.rungot) if (Math.hypot(q.p.x - it.x, q.p.z - it.z) < q.L / 2 + 1) this.heraa(q);
    this.g.save(); return w;
  }

  // ---------- tallennus ----------
  toJSON() {
    const c = (c) => [p2(c.r), p2(c.g), p2(c.b)], v = (v) => v.toArray().map(p3), pohja = (o) => ({ t: o.type, s: o.s, h: o.sy, c: c(o.c), a: o.tier, e: +!!o.pehmea, l: o.lovet, p: v(o.p), q: v(o.q) });
    return { r: this.rungot.map((b) => ({ ...pohja(b), g: b.segs.map((s) => [s.y0, s.y1, +s.hp.toFixed(1), s.saalis, s.karsittu || 0]), m: +!!b.murtunut })), k: this.kannot.map((k) => ({ ...pohja(k), y: p3(k.y), r: p3(k.r), n: k.hp, u: 1 })), l: [...this.lovet].map(([id, h]) => [id, +h.hp.toFixed(2), h.max, h.L, h.y && p3(h.y), p2(h.sx), p2(h.sz)]) };
  }
  load(o) {
    const pohja = (d) => ({ type: d.t, s: d.s, sy: d.h, c: new THREE.Color(...d.c), tier: d.a, pehmea: !!d.e, lovet: d.l, p: new THREE.Vector3(...d.p), q: new THREE.Quaternion(...d.q) });
    for (const d of o?.k || []) if (TYPES[d.t]) { const k = this.kanto({ ...pohja(d), y: d.y, r: d.r, hp: d.u ? d.n : undefined }); this.pois(k.im); k.im = null; }
    for (const d of o?.r || []) if (TYPES[d.t]) this.runko({ ...pohja(d), segs: d.g.map(([y0, y1, hp, saalis, karsittu]) => ({ y0, y1, hp, saalis, karsittu })), murtunut: !!d.m }).jysahti = true;
    for (const [id, hp, max, L, y, sx, sz] of o?.l || []) this.lovet.set(id, { hp, max, L, y: y ?? undefined, sx, sz, it: null });
  }
}
