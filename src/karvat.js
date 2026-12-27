// Pitkän tukan ja parran liike (ohje 510). Jokainen suortuvaketju on jono pisteitä, joiden tyvi seuraa päätä. Muut pisteet jäävät jälkeen
// vauhdissa, heilahtavat käännöksissä ja hypyissä ja roikkuvat alaspäin, kun pää kallistuu. Pystyssä paikallaan ketju on tasan lepomuodossaan.
// Ketjut tulevat hiukset.js:stä. Niiden luut ovat pään lapsia, joten irtopää ja muut hahmon kopiot toimivat ilman tätä laskentaa.
import * as THREE from 'three';

export const LUITA = 21;   // 15 tukalle ja 6 parralle
// Hius on jäykkä ja vaimenee nopeasti (ohje 533): JAYK kertoo ketjun palautusvoiman, VAIM on vaimennus (1 = ei heilahda yli), YHT = kuinka paljon
// pätkä kulkee edellisen pätkän mukana, RAJA = suurin poikkeama levosta suhteessa etäisyyteen tyvestä
const JAYK = 2.6, VAIM = 0.85, YHT = 0.6, RAJA = 0.34;
const H = 1 / 90, { min, max, exp } = Math;
const _m = new THREE.Matrix4(), _h = new THREE.Matrix4(), _q = new THREE.Quaternion(), _hq = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), YKSI = new THREE.Vector3(1, 1, 1);

/** Lisää tukan verkolle omat luut (kerran, ennen kuin mallia kopioidaan). */
export function lisaaLuut(mesh) {
  const S = mesh.skeleton, i = S.bones.findIndex((b) => /_head$/.test(b.name)), head = S.bones[i], B = [head], I = [S.boneInverses[i].clone()];
  for (let k = 0; k < LUITA; k++) { const b = new THREE.Bone(); b.name = 'karva_' + k; head.add(b); B.push(b); I.push(new THREE.Matrix4()); }
  mesh.bind(new THREE.Skeleton(B, I), mesh.bindMatrix);
}
/** Ketjujen lepoasento luiden käänteismatriiseihin. Ne ovat yhteiset kaikille hahmon kopioille. */
export function asetaKetjut(mesh, ketjut) { const I = mesh.skeleton.boneInverses; for (let k = 1; k < I.length; k++) I[k].copy(I[0]); for (const K of ketjut) K.S.slice(0, -1).forEach((p, k) => I[1 + K.b0 + k].makeTranslation(-p[0], -p[1], -p[2])); }

// lähin kohta janalta a-b pisteeseen p -> out, palauttaa etäisyyden
const jana = (p, a, b, out) => { _e.subVectors(b, a); const t = max(0, min(1, out.subVectors(p, a).dot(_e) / _e.lengthSq())); out.copy(a).addScaledVector(_e, t); return out.distanceTo(p); };

export class Karvat {
  constructor(model) { this.mesh = model.getObjectByName('tukka'); const B = this.mesh.skeleton.bones, l = (n) => { let f = null; model.traverse((o) => { if (o.isBone && o.name.endsWith(n)) f = o; }); return f; }; this.head = B[0]; this.B = B.slice(1); this.kaula = l('_neck'); this.rinta = l('_spine_03'); this.K = null; }
  /** Luut lepoasentoon pään mukana */
  lepo(ketjut) {
    const I = this.mesh.skeleton.boneInverses; for (const b of this.B) { b.position.set(0, 0, 0); b.quaternion.identity(); b.scale.set(1, 1, 1); }
    for (const K of ketjut) for (let k = 0; k < K.S.length - 1; k++) { const b = this.B[K.b0 + k]; _m.makeTranslation(...K.S[k]).premultiply(I[0]).decompose(b.position, b.quaternion, b.scale); }
    this.head.updateMatrixWorld(true);
  }
  alusta(ketjut) {
    this.lahde = ketjut; const a = new THREE.Vector3(0, 1.2, 0), b = new THREE.Vector3(0, 1.5419, 0), c = new THREE.Vector3(0, 1.75, 0.012);
    // dv ja dp: vartalon ja pään pinta, edessä enintään lepoetäisyys, selässä hieman yli
    this.K = ketjut.map((K) => ({ b0: K.b0, jaykkyys: K.j * JAYK, S: K.S.map((p, i) => { const q = new THREE.Vector3(...p); return { q, x: null, v: new THREE.Vector3(), r: new THREE.Vector3(), rv: new THREE.Vector3(), dv: q.z < 0 ? jana(q, a, b, _c) + (0.012 + 0.24 * Math.abs(q.x)) * min(1, i / 1.5) : min(jana(q, a, b, _c) * 0.97, K.r[i]), dp: min(0.115, q.distanceTo(c) * 0.97) }; }) }));
    for (const K of this.K) K.S.forEach((s, i) => { s.L = i ? s.q.distanceTo(K.S[i - 1].q) : 0; s.pit = i ? K.S[i - 1].pit + s.L : 0; });
    this.lepo(ketjut);
  }
  askel(dt, ketjut) {
    if (ketjut !== this.lahde) this.alusta(ketjut);
    if (!this.K.length) return;
    this.rinta.updateWorldMatrix(true, false); this.kaula.updateWorldMatrix(true, false); this.head.updateWorldMatrix(true, false);
    _h.multiplyMatrices(this.head.matrixWorld, this.mesh.skeleton.boneInverses[0]).decompose(_p, _hq, _s); const s = _s.x;
    if (!(s > 0.1)) return;
    // vartalo: jana rinnasta kaulaan ja siitä jatkettuna alas; pää: pallo
    _b.setFromMatrixPosition(this.kaula.matrixWorld); _a.setFromMatrixPosition(this.rinta.matrixWorld).sub(_b).multiplyScalar(2.29).add(_b); const paa = this.paaP ||= new THREE.Vector3(); paa.set(0, 1.75, 0.012).applyMatrix4(_h);
    const n = min(8, max(1, Math.round(min(0.1, dt) / H))), h = min(0.1, dt) / n;
    // roikkuu maata kohti: pään kallistuksesta oikaistaan suurin osa
    const oik = this.oik ||= new THREE.Quaternion(); oik.setFromUnitVectors(_d.set(0, -1, 0).applyQuaternion(_hq), _e.set(0, -1, 0)); _q.identity().slerp(oik, 0.85); oik.copy(_q);
    for (const K of this.K) {
      const juuri = K.S[0]; _c.copy(juuri.q).applyMatrix4(_h);
      if (!juuri.x || juuri.x.distanceTo(_c) > 1.2) for (const p of K.S) { p.x = p.q.clone().applyMatrix4(_h); p.r.copy(p.x); p.v.set(0, 0, 0); }
      for (const p of K.S) { p.r0 = (p.r0 || new THREE.Vector3()).copy(p.r); p.r.copy(p.q).applyMatrix4(_h); if (p !== juuri) p.r.sub(juuri.r).applyQuaternion(oik).add(juuri.r); }
      if (dt > 0) for (let i = 1; i <= n; i++) {
        const t = i / n, j = K.jaykkyys, vr = _d.subVectors(juuri.r, juuri.r0).divideScalar(h * n), k1 = 1 - exp(-2 * VAIM * Math.sqrt(j) * h), k2 = 1 - exp(-0.9 * h);
        juuri.x.lerpVectors(juuri.r0, juuri.r, t);
        for (let k = 1; k < K.S.length; k++) {
          const p = K.S[k], y = K.S[k - 1], x0x = p.x.x, x0y = p.x.y, x0z = p.x.z; _p.lerpVectors(p.r0, p.r, t); if (k > 1) { _p.addScaledVector(y.x, YHT).addScaledVector(_c.lerpVectors(y.r0, y.r, t), -YHT); }
          p.v.x += ((_p.x - p.x.x) * j) * h; p.v.y += ((_p.y - p.x.y) * j) * h; p.v.z += ((_p.z - p.x.z) * j) * h;
          p.v.x += (vr.x - p.v.x) * k1; p.v.y += (vr.y - p.v.y) * k1; p.v.z += (vr.z - p.v.z) * k1; p.v.multiplyScalar(1 - k2);   // vaimennus pään ja ilmanvastus ilman suhteen
          p.x.addScaledVector(p.v, h);
          for (let q = 0; q < 2; q++) {
            _c.subVectors(p.x, y.x).setLength(p.L * s); p.x.copy(y.x).add(_c);
            const ero = p.x.distanceTo(_p), raja = p.pit * s * RAJA; if (ero > raja) p.x.lerp(_p, 1 - raja / ero);   // ei nouse vaakaan
            const d = jana(p.x, _a, _b, _c), R = p.dv * s; if (d < R) { _c.subVectors(p.x, _c).setLength(R - d); p.x.add(_c); }
            const e = p.x.distanceTo(paa), P = p.dp * s; if (e < P) { _c.subVectors(p.x, paa).setLength(P - e); p.x.add(_c); }
          }
          _c.set(p.x.x - x0x, p.x.y - x0y, p.x.z - x0z).divideScalar(h).sub(vr).clampLength(0, 5); p.v.copy(_c).add(vr);
        }
      }
      _m.copy(this.head.matrixWorld).invert();
      for (let k = 0; k < K.S.length - 1; k++) {
        const A = K.S[k], B = K.S[k + 1], b = this.B[K.b0 + k]; _c.subVectors(B.q, A.q).applyQuaternion(_hq).normalize(); _p.subVectors(B.x, A.x).normalize(); _q.setFromUnitVectors(_c, _p).multiply(_hq);
        b.matrix.compose(A.x, _q, _s).premultiply(_m).decompose(b.position, b.quaternion, b.scale);
      }
    }
    this.head.updateMatrixWorld(true);
  }
}
