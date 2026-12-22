// Hiiden kävely, hiipivä lönkytys (Prowl) ja juoksu (ohje 287). Mallin omissa askelluksissa kädet harittivat metrin päähän
// vartalosta ja askel oli niin lyhyt, että jalat naputtivat. Nämä lasketaan mallin latautuessa: tukijalka pysyy maassa
// (kahden luun IK), kädet roikkuvat raskaina vartalon vieressä ja keinuvat vain eteen ja taakse, pää pysyy vakaana.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

const D = Math.PI / 180, TAU = Math.PI * 2, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
// S = tukijalan matka kehon alla (m, mallin mitoissa), duty = tukivaiheen osuus, dur = kierron kesto, y = lantion korkeus, lift = jalan nosto,
// off = kannan nousu työnnössä, bob/sway/yaw/roll = lantion liike, lean = etunoja, jaw = kita auki. Kädet: arm = perusasento, swing = heilahdus, bend = kyynärpää, flex = sen eläminen.
export const GAITS = {
  Walk: { S: 0.86, duty: 0.63, dur: 1.6, y: 0.925, lift: 0.13, off: 34, bob: 0.028, sway: 0.055, yaw: 9, roll: 4, lean: 5, arm: -3, swing: 15, bend: 24, flex: 8, out: 9 },
  Prowl: { S: 0.92, duty: 0.5, dur: 0.86, y: 0.88, lift: 0.17, off: 40, bob: 0.03, sway: 0.045, yaw: 11, roll: 4, lean: 14, arm: 4, swing: 20, bend: 52, flex: 12, out: 10, jaw: 7 },
  Run: { S: 0.96, duty: 0.31, dur: 0.6, y: 0.87, lift: 0.3, off: 48, bob: 0.055, sway: 0.025, yaw: 13, roll: 3, lean: 20, arm: 8, swing: 38, bend: 62, flex: 16, out: 12, jaw: 20 },
};
for (const k in GAITS) { const o = GAITS[k]; o.v = o.S / (o.duty * o.dur); }   // vauhti m/s, kun mallin koko = 1

const _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const rot = (axis, a) => new THREE.Quaternion().setFromAxisAngle(axis, a);
const smooth = (t) => t * t * (3 - 2 * t);
// kiertää luuta mallin koordinaatistossa
export function turn(b, q) { b.parent.getWorldQuaternion(_p); b.quaternion.premultiply(_q.copy(_p).invert().multiply(q).multiply(_p)); b.updateMatrixWorld(true); }
function aim(b, child, dir) { b.getWorldPosition(_a); child.getWorldPosition(_b).sub(_a).normalize(); turn(b, new THREE.Quaternion().setFromUnitVectors(_b, _c.copy(dir).normalize())); }
function face(b, q) { b.parent.getWorldQuaternion(_p); b.quaternion.copy(_p.invert().multiply(q)); b.updateMatrixWorld(true); }

export function bakeHiisiGaits(scene, idle) {
  const rig = SkeletonUtils.clone(scene), B = {}, bones = [];
  rig.updateMatrixWorld(true); rig.traverse((o) => { if (o.isBone) { B[o.name] = o; bones.push(o); } });
  const mixer = new THREE.AnimationMixer(rig); mixer.clipAction(idle).play();
  const len = (a, b) => B[a].getWorldPosition(new THREE.Vector3()).distanceTo(B[b].getWorldPosition(new THREE.Vector3()));
  const L1 = len('thighL', 'shinL'), L2 = len('shinL', 'footL'), at = (t) => { mixer.setTime(t); rig.updateMatrixWorld(true); };
  at(0.001);
  const base = bones.map((b) => b.quaternion.clone()), hip0 = B.hips.position.clone(), wq = (n) => B[n].getWorldQuaternion(new THREE.Quaternion());
  const F = { L: wq('footL'), R: wq('footR') }, T = { L: wq('toeL'), R: wq('toeR') }, H = wq('head');
  const out = {};
  const record = (name, dur, N, pose) => {
    const times = [], Q = bones.map(() => []), P = [], prev = [];
    for (let i = 0; i <= N; i++) {
      pose(i / N); times.push(i / N * dur);
      bones.forEach((b, k) => { const q = b.quaternion; if (prev[k] && prev[k].dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); prev[k] = q.clone(); Q[k].push(q.x, q.y, q.z, q.w); });
      P.push(...B.hips.position.toArray());
    }
    out[name] = new THREE.AnimationClip(name, dur, [...bones.map((b, k) => new THREE.QuaternionKeyframeTrack(`${b.name}.quaternion`, times, Q[k])), new THREE.VectorKeyframeTrack('hips.position', times, P)]);
  };

  for (const name in GAITS) {
    const o = GAITS[name], mid = o.duty / 2;
    record(name, o.dur, 32, (u) => {
      bones.forEach((b, i) => b.quaternion.copy(base[i]));
      const w = Math.cos(TAU * (u - mid)), st = Math.cos(TAU * u);          // w: paino vasemmalla jalalla, st: vasen jalka edessä
      const bob = name === 'Run' ? -Math.cos(2 * TAU * (u - mid)) : Math.cos(2 * TAU * (u - mid));
      B.hips.position.set(hip0.x + o.sway * w, o.y + o.bob * bob, hip0.z); rig.updateMatrixWorld(true);
      turn(B.hips, rot(X, o.lean * 0.35 * D).multiply(rot(Y, -o.yaw * D * st)).multiply(rot(Z, o.roll * D * w)));
      turn(B.spine, rot(X, o.lean * 0.35 * D).multiply(rot(Y, o.yaw * 0.9 * D * st)).multiply(rot(Z, -o.roll * 0.8 * D * w)));
      turn(B.chest, rot(X, o.lean * 0.3 * D).multiply(rot(Y, o.yaw * 0.8 * D * Math.cos(TAU * (u - 0.04)))).multiply(rot(Z, -o.roll * 0.6 * D * Math.cos(TAU * (u - mid - 0.06)))));
      // pää vakaana, pieni raskas nyökkäys askelten tahdissa
      face(B.head, rot(Z, 2.5 * D * Math.cos(TAU * (u - mid - 0.12))).multiply(rot(X, (o.lean * 0.25 - 2 * bob) * D)).multiply(H));
      if (o.jaw) turn(B.jaw, rot(X, (o.jaw + 2 * bob) * D));
      for (const s of ['L', 'R']) {
        const m = s === 'L' ? 1 : -1, ph = s === 'L' ? u % 1 : (u + 0.5) % 1;
        // jalka: päkiän paikka z ja korkeus, kannan nousu a (asteina)
        let z, y = 0, a;
        if (ph < o.duty) { const k = ph / o.duty; z = o.S * (0.5 - k); a = k < 0.12 ? -10 * (1 - k / 0.12) : o.off * smooth(Math.max(0, (k - 0.62) / 0.38)); }
        else { const k = (ph - o.duty) / (1 - o.duty); z = o.S * (smooth(k) - 0.5) + Math.sin(k * Math.PI) * 0.03; y = o.lift * Math.sin(Math.PI * Math.pow(k, 0.8)); a = o.off * (1 - smooth(Math.min(1, k / 0.75))) - 10 * smooth(Math.max(0, (k - 0.6) / 0.4)); }
        const r = a * D, p = Math.max(0, r), toe = new THREE.Vector3(m * 0.2, 0.05 + y, z + 0.17);
        const ankle = new THREE.Vector3(toe.x - m * 0.02, toe.y + 0.25 * Math.sin(p) + 0.12 * Math.cos(p), toe.z - 0.25 * Math.cos(p) + 0.12 * Math.sin(p));
        const th = B['thigh' + s], sh = B['shin' + s], ft = B['foot' + s], A = th.getWorldPosition(new THREE.Vector3()), v = ankle.clone().sub(A), d = Math.min(v.length(), (L1 + L2) * 0.995);
        v.normalize();
        const c = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), pole = new THREE.Vector3(m * 0.16, 0, 1); pole.addScaledVector(v, -pole.dot(v)).normalize();
        const knee = A.clone().addScaledVector(v, L1 * c).addScaledVector(pole, L1 * Math.sqrt(Math.max(0, 1 - c * c)));
        aim(th, sh, knee.clone().sub(A)); aim(sh, ft, A.clone().addScaledVector(v, d).sub(knee));
        face(ft, rot(X, r).multiply(F[s])); face(B['toe' + s], rot(X, r > 0 ? (y > 0 ? r * 0.5 : 0) : r).multiply(T[s]));
        // käsi: vastakkaisen jalan tahdissa, kyynärvarsi laahaa hieman perässä
        const sw = -m * Math.cos(TAU * (u - 0.05)), lag = -m * Math.cos(TAU * (u - 0.14)), ua = (o.arm + o.swing * sw) * D, fa = ua + (o.bend + o.flex * lag) * D, e = o.out * D;
        aim(B['upper_arm' + s], B['forearm' + s], _c.set(m * Math.sin(e), -Math.cos(ua) * Math.cos(e), Math.sin(ua) * Math.cos(e)).clone());
        aim(B['forearm' + s], B['hand' + s], new THREE.Vector3(-m * 0.05, -Math.cos(fa), Math.sin(fa)));
      }
      const fw = Math.abs(st);
      turn(B.cloth_f, rot(X, (-o.lean * 0.6 - 7 * fw) * D)); turn(B.cloth_b, rot(X, (o.lean * 0.3 + 6 * fw) * D));
    });
  }
  // Seisonta: mallin oma, mutta kädet lähempänä vartaloa, jotta siirtymä kävelyyn ei huitaise niitä sivulta
  record('Idle', idle.duration, 30, (u) => {
    at(Math.min(u * idle.duration, idle.duration - 0.001));
    for (const s of ['L', 'R']) for (const [a, b, k] of [['upper_arm', 'forearm', 0.5], ['forearm', 'hand', 0.1]]) {
      const v = B[b + s].getWorldPosition(new THREE.Vector3()).sub(B[a + s].getWorldPosition(_b)); v.x *= k; aim(B[a + s], B[b + s], v);
    }
  });
  return out;
}
