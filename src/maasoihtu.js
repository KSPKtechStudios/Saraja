// Maasoihtu: pihalle tai tupaan pystytetty kolmijalkainen soihtu. Low poly ja soihdun kanssa sama 64 x 64 px tekstuuri (torch.js).
//
// Keskellä on kuorellinen männynrunko, jonka latvaan on sidottu paksu nippu tervaspäreitä. Kolme oksaa nojaa runkoon
// ja pitää sen pystyssä myös lattialla; ne on köytetty siihen tuohinarulla. Jalat jatkuvat 10 cm maan alle, joten rinne ei jätä rakoa.
// Liekki lisätään erikseen (liekki), koska maasoihtu pystytetään sammuneena ja siihen kannetaan tuli.
import * as THREE from 'three';
import { flatGeo, prism, xf, hash, bent } from './axe.js';
import { torchTexture } from './torch.js';
import { makeFlame } from './flame.js';

const U = (px) => px / 64, V = (px) => 1 - px / 64, TAU = Math.PI * 2;
export const LIEKKI_Y = 1.62;   // liekin tyvi
let _g = null, _m = null;

function muoto() {
  const T = [], v = new THREE.Vector3();
  // runko: vähän kiero, ylhäältä noen mustaama
  T.push(...bent([[0, -0.1, 0, 0.046], [0.006, 0.3, -0.004, 0.05], [-0.008, 0.72, 0.006, 0.047], [0.004, 1.1, 0.002, 0.045], [0, 1.42, 0, 0.046]], 7, U(0), U(32), V(64), V(0), 0.3, 0.1, 11));
  // jalat: eri paksuisia oksia, kukin nojaa runkoon hieman eri korkeudella
  for (const [i, a, r, h] of [[0, 0.3, 0.34, 0.66], [1, 2.45, 0.3, 0.6], [2, 4.4, 0.36, 0.7]]) {
    const c = Math.cos(a), s = Math.sin(a), p = (q, y, w) => [c * q, y, s * q, w];
    T.push(...bent([p(r + 0.05, -0.1, 0.024), p(r * 0.62 + 0.02, h * 0.42, 0.027), p(0.062, h, 0.023), p(0.03, h + 0.1, 0.021)], 6, U(i * 5), U(i * 5 + 16), V(63), V(24), 0.4 + i, 0.14, 20 + i));
  }
  // köytös jalkojen ja rungon ympärillä
  for (const [y, r, rz] of [[0.565, 0.087, 0.07], [0.6, 0.083, -0.06], [0.637, 0.08, 0.03]]) T.push(...xf(prism([[-0.017, r * 0.96], [0, r], [0.017, r * 0.96]], 9, U(32), U(64), V(32), V(48), 0.2), { rz, t: [0, y, 0] }));
  // tervaspäreet: umpinainen ydin ja sen ympärillä kaksitoista leveää sälettä, latvat eri korkeudella ja hiiltyneet
  T.push(...prism([[1.3, 0.05], [1.42, 0.06], [1.6, 0.068], [1.625, 0.05]], 9, U(32), U(64), V(0), V(32), 0.1));
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU + hash(i, 90) * 0.14, L = 0.35 + hash(i, 91) * 0.09, kalt = 0.05 + hash(i, 92) * 0.07;
    const R = new THREE.Matrix4().makeRotationY(-a + Math.PI / 2), K = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), -kalt), O = new THREE.Vector3(Math.cos(a) * 0.052, 1.27 + hash(i, 93) * 0.03, Math.sin(a) * 0.052);
    T.push(...prism([[0, 0.022], [L, 0.024]], 4, U(33 + (i % 3) * 3), U(52 + (i % 4) * 3), V(0), V(32), Math.PI / 4).map((t) => t.map((q) => ({ p: v.set(q.p[0] * 1.15, q.p[1], q.p[2] * 0.55).applyMatrix4(R).applyMatrix4(K).add(O).toArray(), uv: q.uv }))));
  }
  for (const [y, r, rz] of [[1.35, 0.073, 0.05], [1.385, 0.076, -0.04], [1.5, 0.083, 0.03]]) T.push(...xf(prism([[-0.015, r * 0.97], [0, r], [0.015, r * 0.97]], 12, U(32), U(64), V(32), V(48), 0.5), { rz, t: [0, y, 0] }));
  // pihkaa valunut nipusta runkoon
  for (const [a, L] of [[0.9, 0.12], [2.9, 0.07], [5, 0.17]]) T.push(...xf(prism([[-L, 0.006], [-L * 0.55, 0.01], [0, 0.012]], 5, U(32), U(64), V(48), V(64)), { t: [Math.cos(a) * 0.043, 1.29, Math.sin(a) * 0.043] }));
  return flatGeo(T);
}

export function makeMaasoihtu() {
  _g ||= muoto(); _m ||= new THREE.MeshLambertMaterial({ map: torchTexture(), side: THREE.DoubleSide, color: new THREE.Color(1.45, 1.4, 1.35) });
  const m = new THREE.Mesh(_g, _m); m.castShadow = m.receiveShadow = true; m.name = 'maasoihtu'; return m;
}
export function maasoihdunLiekki() { const f = makeFlame(0.4, 0.72, { bright: 1.05 }); f.position.y = LIEKKI_Y - 0.06; return f; }
