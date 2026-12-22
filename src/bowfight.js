// Jousi (ohje 332): jousi vasemmassa kädessä, nuolen jännitys ja laukaisu sekä suojautuminen kaaren takana.
// Tähdätessä asennot ovat katseen suunnissa [eteen, oikealle, ylös] hartioiden keskeltä, kallistettuna tähtäyksen mukaan.
import * as THREE from 'three';
import { shieldArm, faceFrame, leftAxes } from './axe.js';
import { bowParts, makeArrow, BOW_X } from './bow.js';

export const DRAW_T = 0.62, LOOSE_T = 0.42;   // jännitys täyteen ja laukaisun jälkeinen pito (s)
const cl = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { const t = cl(x); return t * t * (3 - 2 * t); }, m1 = (a, b, k) => a + (b - a) * k;
const V = () => new THREE.Vector3(), _a = V(), _b = V(), _n = V();

// Jousi käteen: kaaren selkä rystysten suuntaan, ylempi kaari peukalon puolelle. Jänne on kaksi erillistä pätkää.
export function attachBow(rp, hand) {
  const ax = leftAxes(rp, hand); if (!ax) return null;
  const P = bowParts(), s = hand.getWorldScale(V()).x, x = ax.f.clone().negate(), m = new THREE.Group();
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, ax.k, V().crossVectors(x, ax.k)));
  m.scale.setScalar(1 / s); m.position.copy(ax.grip).addScaledVector(x, -BOW_X / s);
  const arrow = makeArrow(); arrow.visible = false;
  m.add(P.limbs, ...P.strings, arrow); m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  m.userData = { ...P, arrow, ring: 0, nock: V() };
  hand.add(m); return m;
}
// Jänne kulkee kärjestä nuolen kannan kautta toiseen kärkeen; kaaret taipuvat vedon mukana.
// hand = oikean nyrkin paikka maailmassa tai null, k = veto 0-1, arrow = nuoli jänteellä
export function updateBow(m, hand, k, arrow, dt) {
  const U = m.userData, flex = 1 + 0.42 * k;
  U.limbs.scale.set(flex, 1 - 0.05 * k, 1); U.limbs.position.x = BOW_X * (1 - flex);
  const tip = (T) => V().set(T[0] * flex + U.limbs.position.x, T[1] * (1 - 0.05 * k), T[2]), A = tip(U.A), B = tip(U.B), rest = _a.copy(A).lerp(B, 0.5);
  if (hand && k > 0.01) { _n.copy(hand); m.worldToLocal(_n); _n.y = m1(rest.y, _n.y, cl(k * 3)); if (_n.x < rest.x) _n.copy(rest); U.nock.lerpVectors(rest, _n, cl(k * 6)); U.ring = 1; U.t = 0; }
  else {   // laukaistu jänne jää hetkeksi värähtelemään
    U.t = (U.t || 0) + dt; U.ring *= Math.exp(-9 * dt);
    U.nock.copy(rest); U.nock.x -= 0.03 * U.ring * Math.sin(U.t * 95);
  }
  [[A, U.strings[0]], [B, U.strings[1]]].forEach(([T, s]) => { _b.subVectors(T, U.nock); s.position.copy(U.nock); s.scale.set(1, _b.length(), 1); s.quaternion.setFromUnitVectors(_a.set(0, 1, 0), _b.normalize()); });
  U.arrow.visible = arrow;
  if (arrow) { const L = Math.max(0.35, U.nock.x - BOW_X); _b.set(-1, (0.04 - U.nock.y) / L, (0.012 - U.nock.z) / L).normalize(); U.arrow.quaternion.setFromUnitVectors(_a.set(0, 1, 0), _b); U.arrow.position.copy(U.nock).addScaledVector(_b, 0.355); }
}

// ---------- Tähtäys ----------
// t = aika jännityksen alusta, loose = aika laukaisusta (< 0 = ei vielä). Vartalo kylki edellä, vasen käsi suorana, oikea leualle.
export function bowPose(t, loose) {
  const up = ease(t / 0.24), d = ease((t - 0.2) / (DRAW_T - 0.2)), r = loose >= 0 ? ease(loose / 0.1) : 0;
  const L = { p: [m1(0.36, 0.54, up), -0.04, m1(-0.24, 0.05, up)], f: [1, 0.06, 0.02], h: [0.02, 0.1, 1] };
  const nock = [L.p[0] + BOW_X + 0.01, L.p[1], L.p[2]];
  const R = { p: [m1(nock[0], 0.06, d) - 0.07 * r, m1(nock[1], 0.05, d) + 0.05 * r, m1(nock[2], 0.07, d) - 0.01 * r], f: [m1(0.75, 0.9, d), m1(-0.6, -0.34, d), 0.06], h: [0, 0.1, 1] };
  return { L, R, d: loose >= 0 ? 0 : d, tw: -0.72 * up, arrow: loose < 0 && t > 0.16 };
}
export const bowLegs = (w, d) => [w, -0.35 * d * w, 0.03 * w];
export function bowArms(rp, facing, w, P, pitch, clock) {
  const D = faceFrame(facing, pitch), s = Math.sin(clock * 2.3) * 0.003;
  P.L.p[2] += s; P.R.p[2] += s;
  shieldArm(rp, facing, w, P.L, clock, 0, D);
  shieldArm(rp, facing, w, P.R, clock, 1, D);
}

// ---------- Torjunta ----------
// Kaari vinosti kasvojen ja rinnan edessä, oikea käsi tukee alempaa kaarta
export function bowBlock(rp, facing, w, hit, clock) {
  const s = Math.sin(clock * 1.5) * 0.012, b = -0.1 * hit;
  shieldArm(rp, facing, w, { p: [0.44 + b, -0.02, 0.02 + s - 0.04 * hit], f: [0.5, 0.86, 0.12], h: [0.1, -0.42, 0.9] }, clock, 0);
  shieldArm(rp, facing, w, { p: [0.4 + b, 0.17, -0.2 + s], f: [0.7, -0.6, 0.35], h: [0.1, -0.35, 0.93] }, clock, 1);
}
