// Kasvojen pyyhintä vedestä noustessa (ohjeet 508 ja 519). Kämmen asetetaan pään omaan koordinaatistoon: kämmenpohja kasvoja vasten,
// sormet vinosti ylös ja sisään. Se painuu otsalta leualle kasvojen muotoa seuraten. Käsivarsi, kyynärpää ja ranne ratkaistaan samalla
// tavalla kuin kilpikädessä (axe.js shieldArm), joten ranne ja kyynärvarren kierto pysyvät ihmisen rajoissa.
import * as THREE from 'three';
import { bones, bodyFrame } from './fight.js';
import { shieldArm, leftAxes, RAX } from './axe.js';

const V = () => new THREE.Vector3(), MAAILMA = { FB: new THREE.Vector3(1, 0, 0), side: new THREE.Vector3(0, 1, 0), U: new THREE.Vector3(0, 0, 1) };
function kasvot(rp) {   // pään kierto mallin lepoasennosta: siitä saadaan kasvojen suunta, kun pää nyökkää tai pudistuu
  let mesh = null, head = null; rp.model.traverse((o) => { if (!mesh && o.isSkinnedMesh && o.name === 'vartalo') mesh = o; if (!head && o.isBone && /_head$/.test(o.name)) head = o; });
  const i = mesh ? mesh.skeleton.bones.indexOf(head) : -1; if (i < 0) return null;
  return { head, lepo: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(mesh.skeleton.boneInverses[i])) };
}
// w = käden nousu 0-1, s = pyyhkäisyn kohta 0-1, k: 1 = oikea, 0 = vasen käsi
export function wipeFace(rp, facing, w, s, k, clock) {
  if (w < 0.001 || !bones(rp) || !rp.eyeL || !rp.eyeR) return;
  const K = rp.kasvot === undefined ? (rp.kasvot = kasvot(rp)) : rp.kasvot, hand = rp.fHand?.[k], ax = k ? RAX : hand && leftAxes(rp, hand); if (!K || !ax) return;
  const Q = K.head.getWorldQuaternion(new THREE.Quaternion()).multiply(K.lepo), F = V().set(0, 0, 1).applyQuaternion(Q), U = V().set(0, 1, 0).applyQuaternion(Q), S = V().set(k ? -1 : 1, 0, 0).applyQuaternion(Q);
  const silmat = rp.eyeL.getWorldPosition(V()).add(rp.eyeR.getWorldPosition(V())).multiplyScalar(0.5), t = s * s * (3 - 2 * s);
  // kämmenen keskikohta: silmien korkeudelta leualle ja vähän omalle puolelle; nenän kohdalla kauempana kasvoista
  const g = silmat.addScaledVector(U, 0.02 - 0.115 * t).addScaledVector(S, 0.012 + 0.028 * t).addScaledVector(F, 0.046 + 0.008 * Math.sin(Math.PI * t));
  const f = V().addScaledVector(U, 0.8).addScaledVector(S, -0.6).normalize(), n = F.clone().negate(), h = k ? V().crossVectors(f, n) : V().crossVectors(n, f);
  // nousu ja lasku: ote kulkee nykyisestä paikastaan kasvoille pienessä kaaressa vartalon edestä, asento kääntyy samalla
  const e = w * w * (3 - 2 * w), hs = hand.getWorldScale(V()).x, q0 = hand.getWorldQuaternion(new THREE.Quaternion()), g0 = ax.grip.clone().multiplyScalar(hs).applyQuaternion(q0).add(hand.getWorldPosition(V()));
  const M = (a, b) => new THREE.Matrix4().makeBasis(a, b, V().crossVectors(a, b)), q1 = new THREE.Quaternion().setFromRotationMatrix(M(f, h).multiply(M(ax.f, ax.k).transpose()));
  if (q0.dot(q1) < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w); q0.slerp(q1, e); g0.lerp(g, e).addScaledVector(V().set(Math.sin(facing), 0, Math.cos(facing)), 0.13 * Math.sin(e * Math.PI));
  const B = bodyFrame(rp, facing), a = (v) => [v.x, v.y, v.z], p = g0.sub(B.M), kp = V().copy(B.U).negate().addScaledVector(B.side, k ? 0.55 : -0.55).addScaledVector(B.FB, 0.25);
  shieldArm(rp, facing, Math.min(1, w * 5), { p: a(p), f: a(ax.f.clone().applyQuaternion(q0)), h: a(ax.k.clone().applyQuaternion(q0)), k: a(kp) }, clock, k, MAAILMA);
}
