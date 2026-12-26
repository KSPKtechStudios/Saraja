// Sormet (ohje 349): käden asento lasketaan suoraan luurangon perusasennosta, ei animaation päälle. Ennen koukistus lisättiin
// animaation valmiiksi koukkuisiin sormiin, joten ne taittuivat kahteen kertaan ja nimetön ja pikkurilli olivat levossa solmussa.
// Sormet kiertyvät varren ympäri sen paksuuden mukaan, ja peukalo tulee toiselta puolelta niiden päälle.
import * as THREE from 'three';
import { bones } from './fight.js';
import { leftAxes, RAX } from './axe.js';

const cl = (x, a, b) => Math.max(a, Math.min(b, x));
const CM = 1 / 1.07, IHO = 0.8 * CM;   // käden luun yksikkö on 1,07 cm; IHO = sormen paksuuden puolikas
// varren säde (cm) otteen kohdalla
export const VARSI = { kivipuukko: 1.95, kivikirves: 2.1, hiottukirves: 2.1, sarvikuokka: 2.1, nuija: 2.4, keihas: 1.5, soihtu: 1.85, sammunutsoihtu: 1.85,
  puumiekka: 1.85, kivilapio: 2.0, kivikuokka: 2.1, vasara: 2.05, jousi: 1.7, puukilpi: 1.85, sarvikilpi: 1.85 };
// rento käsi: koukku kasvaa etusormesta pikkusormeen [tyvi, keski, kärki]
const RENTO = [[0.2, 0.32, 0.18], [0.27, 0.38, 0.2], [0.33, 0.44, 0.22], [0.38, 0.5, 0.24]];
const RAJA = [1.6, 1.85, 1.3];
// peukalo [sormien suunta, etusormen puoli, kämmenen puoli]
const PEUKALO = [[0.8, 0.42, 0.42], [0.93, 0.2, 0.3], [0.97, 0.05, 0.22]];

// avoin kämmen terän lappeella: sormien kulmat [tyvi, keski, kärki] (reunan yli kaartuen) ja peukalo terän suuntaan
const LAPE = [[0.1, 0.62, 1.1], [0.06, 0.55, 1.05], [0.08, 0.62, 1.12], [0.12, 0.72, 1.2]], LAPE_P = [[0.62, 0.78, 0.1], [0.5, 0.86, -0.02], [0.45, 0.89, 0.02]];

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _ax = new THREE.Vector3(), _s = new THREE.Vector3();
function mittaa(rp) {   // sormien perusasento käden luun suhteen
  let mesh = null; rp.model.traverse((o) => { if (!mesh && o.isSkinnedMesh && rp.fFing[0][0][0] && o.skeleton.bones.includes(rp.fFing[0][0][0])) mesh = o; });
  if (!mesh) return null;
  const sk = mesh.skeleton, S = [0, 1].map((h) => {
    const inv = (b) => sk.boneInverses[sk.bones.indexOf(b)], H = inv(rp.fHand[h]), ax = h ? RAX : leftAxes(rp, rp.fHand[h]);
    const F = rp.fFing[h].map((ch) => {
      if (ch.some((b) => !b || !inv(b))) return null;
      const L = ch.map((b) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(); _m.multiplyMatrices(H, inv(b).clone().invert()).decompose(p, q, _s); return { b, p, q }; });
      L.forEach((l, i) => { l.len = i < 2 ? L[i + 1].p.distanceTo(l.p) : L[1].p.distanceTo(L[2].p) * 0.8; l.d = (i < 2 ? L[i + 1].p.clone().sub(l.p) : L[2].p.clone().sub(L[1].p)).normalize(); l.x = l.p.dot(ax.f); l.y = l.p.dot(ax.palm); l.k = l.p.dot(ax.k); });
      return L;
    });
    return F.every(Boolean) ? { F, ax, hinge: new THREE.Vector3().crossVectors(ax.f, ax.palm).normalize() } : null;
  });
  S.forEach((A, h) => A && iho(mesh, A, rp.fHand[h]));
  return S;
}
// Mallin sormissa on niin vähän kärkipisteitä, että nyrkissä nivelten kohdalle jäi teräviä piikkejä: pisteet nivelen takana
// kuuluivat jo seuraavaan luuhun. Painot jaetaan uudestaan nivelen molemmin puolin ja sormenpään yksittäinen kärki lyhennetään.
function iho(mesh, A, hand) {
  const g = mesh.geometry, P = g.attributes.position, I = g.attributes.skinIndex, G = g.attributes.skinWeight, B = mesh.skeleton.bones;
  const M = new THREE.Matrix4().multiplyMatrices(mesh.skeleton.boneInverses[B.indexOf(hand)], mesh.bindMatrix), Mi = M.clone().invert(), p = new THREE.Vector3();
  const sm = (x) => { const t = cl(x, 0, 1); return t * t * (3 - 2 * t); };
  for (const L of A.F) {
    const id = L.map((l) => B.indexOf(l.b)), tip = [];
    for (let v = 0; v < P.count; v++) {
      let sum = 0; for (let k = 0; k < 4; k++) if (id.includes(I.getComponent(v, k))) sum += G.getComponent(v, k);
      if (sum < 0.85) continue;
      p.fromBufferAttribute(P, v).applyMatrix4(M);
      const s1 = p.clone().sub(L[1].p).dot(L[1].d), s2 = p.clone().sub(L[2].p).dot(L[2].d), b = sm(s1 / 1.3 + 0.5), c = sm(s2 / 1.1 + 0.5);
      [1 - b, b * (1 - c), b * c, 0].forEach((w, k) => { I.setComponent(v, k, id[Math.min(2, k)]); G.setComponent(v, k, w); });
      if (s2 > 0) tip.push([s2, v]);
    }
    tip.sort((a, b) => b[0] - a[0]); const ref = tip.find(([s]) => s < tip[0][0] - 0.02)?.[0];   // päällekkäiset kärjet (uv-saumat) yhdessä
    if (ref != null) for (const [s, v] of tip) if (s > ref + 0.2) { p.fromBufferAttribute(P, v).applyMatrix4(M).addScaledVector(L[2].d, ref + 0.2 - s).applyMatrix4(Mi); P.setXYZ(v, p.x, p.y, p.z); }
  }
  P.needsUpdate = I.needsUpdate = G.needsUpdate = true;
}
const T = [0, 1, 2].map(() => new THREE.Quaternion());
// w = [vasen, oikea] puristus 0-1, r = [vasen, oikea] varren säde cm (0 = tyhjä nyrkki), auki = [vasen, oikea] suorat sormet (uinti, kasvojen pyyhintä), lape = vasen kämmen avoinna terän lappeella 0-1, suora = [vasen, oikea] varsi on kohtisuorassa kättä vastaan (kilpi, vasemman käden soihtu) eikä vinossa kuten työkaluissa
export function sormet(rp, w, r, auki, dt, lape = 0, suora = [0, 0]) {
  if (!bones(rp)) return;
  const S = rp.sormet === undefined ? (rp.sormet = mittaa(rp)) : rp.sormet; if (!S) return;
  const R = rp.sormiR ||= [...r], kk = 1 - Math.exp(-14 * (dt || 0));
  for (let h = 0; h < 2; h++) {
    const A = S[h]; if (!A) continue;
    const W = cl(w[h], 0, 1), la = h ? 0 : lape; R[h] = W < 0.02 ? r[h] : R[h] + (r[h] - R[h]) * kk;
    const nyrkki = cl(1 - R[h] / 1.2, 0, 1), rad = Math.max(0.35, R[h]) * CM + IHO, { ax, F, hinge } = A, tk = ax.tk;
    const kesk = (k) => { const s = (k - ax.grip.dot(ax.k)) / tk.dot(ax.k); return [ax.grip.dot(ax.f) + tk.dot(ax.f) * s * (1 - nyrkki) * (suora[h] ? 0 : 1), ax.grip.dot(ax.palm) - 1.1 * nyrkki]; };
    for (let n = 0; n < 5; n++) {
      const L = F[n];
      if (n < 4) {
        const ohut = !h && n === 1 && suora[0] ? 0.55 : 0;   // vasemman keskisormi on mallissa muita ohuempi: varsi näkyisi sen läpi
        const [cx, cy] = kesk(L[0].k); let x = L[0].x, y = L[0].y, a = 0;
        for (let i = 0; i < 3; i++) {   // jokainen nivel kääntyy, kunnes luu sivuaa vartta
          const dx = cx - x, dy = cy - y, d = Math.hypot(dx, dy); let t = Math.atan2(dy, dx); if (t < a - 1) t += Math.PI * 2;
          t -= Math.asin(Math.min(1, (rad + ohut) / d)); if (i === 2) t += 0.5 * (1 - nyrkki); const g = a + cl(t - a, 0, RAJA[i]); a = g;
          x += Math.cos(a) * L[i].len; y += Math.sin(a) * L[i].len;
          L[i].a = a + (LAPE[n][i] - a) * la;
        }
        let lepo = 0;
        for (let i = 0; i < 3; i++) { lepo += RENTO[n][i] * (1 - 0.85 * auki[h]); T[i].setFromAxisAngle(hinge, lepo + (L[i].a - lepo) * W).multiply(L[i].q); }
      } else {
        let x = L[0].x, y = L[0].y, z = L[0].k, a = -0.3;
        for (let i = 0; i < 3; i++) {   // peukalo kiertää varren ranteen puolelta ja painuu vinosti etu- ja keskisormen päälle
          const [cx, cy] = kesk(z + 0.8 * nyrkki), dx = cx - x, dy = cy - y, d = Math.hypot(dx, dy), vali = [0.3, 0.55, 0.75][i] * (1 - nyrkki) + 0.35 * nyrkki;
          const t = Math.atan2(dy, dx) + Math.asin(Math.min(1, (rad + vali) / d));
          a = i ? cl(t, a - (0.95 + 0.35 * (1 - nyrkki)), a + 0.2) : cl(t, 0.35, 1.25 + 0.15 * (1 - nyrkki));
          const P = PEUKALO[i], c = Math.cos(a), s = Math.sin(a), side = ([0.12, -0.12, -0.3][i] - 0.25) * nyrkki + [0, -0.35, -0.9][i] * (1 - nyrkki);
          const v = (j, g) => P[j] + (g + (LAPE_P[i][j] - g) * la - P[j]) * W;
          _v.set(0, 0, 0).addScaledVector(ax.f, v(0, c)).addScaledVector(ax.k, v(1, side)).addScaledVector(ax.palm, v(2, s)).normalize();
          T[i].setFromUnitVectors(L[i].d, _v).multiply(L[i].q);
          const l = L[i].len / Math.hypot(1, side); x += c * l; y += s * l; z += side * l;
        }
      }
      for (let i = 0; i < 3; i++) { const b = L[i].b; if (i) b.quaternion.copy(_q.copy(T[i - 1]).invert()).multiply(T[i]); else b.quaternion.copy(T[0]); }
      L[0].b.updateMatrixWorld(true);
    }
  }
}
