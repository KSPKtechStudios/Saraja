// Suden lisäliikkeet (ohje 299): mallissa on seisonta, kävely, ravi, murina ja puraisu. Laukka, ulvonta, osuma ja kaatuminen
// lasketaan tässä mallin latautuessa. Luiden lepoasento on suora (ei kiertoja), joten jalat ratkaistaan sivutasossa (y, z):
// tassun paikka ja kämmenen kulma annetaan, ja kaksi ylempää luuta etsivät asentonsa (IK). Tukijalka pysyy maassa.
import * as THREE from 'three';

const D = Math.PI / 180, TAU = Math.PI * 2, PAW_Y = 0.058;
const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => a + (b - a) * k;
const ang = (v) => Math.atan2(v[1], v[0]);                                     // v = [y, z]
const spin = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
const LEG = { F: ['Shoulder', 'Elbow', 'Carpus', 'ForePaw'], H: ['Thigh', 'Knee', 'Hock', 'HindPaw'] };

// S = tassun matka maassa kehon alla (m), duty = tukivaiheen osuus, dur = kierron kesto, land = tassujen osumahetket
export const GALLOP = { S: 0.78, duty: 0.235, dur: 0.5, H: [0.2, 0.17], bend: 1, land: { HL: 0, HR: 0.1, FL: 0.42, FR: 0.53 } };
export const LOPE = { S: 0.62, duty: 0.36, dur: 0.56, H: [0.13, 0.11], bend: 0.7, land: { FL: 0.46, HR: 0.48, FR: 0.96, HL: 0.98 } };
for (const G of [GALLOP, LOPE]) G.v = G.S / (G.duty * G.dur);                              // m/s, kun mallin koko = 1

export function bakeWolf(scene, idle) {
  const B = {}, rest = {};
  scene.updateMatrixWorld(true);
  scene.traverse((o) => { if (o.isBone) B[o.name] = o; });
  for (const n in B) rest[n] = [B[n].position.y, B[n].position.z];
  const names = Object.keys(B), len = (v) => Math.hypot(v[0], v[1]);
  // seisonnan ensimmäinen asento: ulvonta ja osuma alkavat siitä ja palaavat siihen
  const q0 = {};
  for (const t of idle.tracks) if (t.name.endsWith('.quaternion')) q0[t.name.split('.')[0]] = new THREE.Quaternion().fromArray(t.values, 0);

  // Asento: y/z = lantion siirtymä, P = luiden kierrot sivutasossa (maailman kulma vartalolle, muille paikallinen), paw = tassujen paikat
  function solve(o) {
    const L = {}, W = { Root: 0 };                                             // L = paikallinen kulma, W = maailman kulma
    const pos = { Hips: [rest.Hips[0] + (o.y || 0), rest.Hips[1] + (o.z || 0)] };
    const put = (n, par, w) => { W[n] = w; L[n] = w - W[par]; };
    put('Hips', 'Root', o.hips || 0); put('Spine', 'Hips', o.spine || 0); put('Chest', 'Spine', o.chest || 0);
    const at = (n, par) => { const r = spin(rest[n], W[par]); pos[n] = [pos[par][0] + r[0], pos[par][1] + r[1]]; };
    at('Spine', 'Hips'); at('Chest', 'Spine');
    put('Neck', 'Chest', o.neck || 0); put('Head', 'Neck', o.head || 0);
    for (const n of ['Jaw', 'Lip', 'EarL', 'EarR', 'Tail0', 'Tail1', 'Tail2', 'Tail3']) L[n] = o[n] || 0;
    for (const s of ['L', 'R']) for (const k of ['F', 'H']) {
      const p = o.paw?.[k + s]; if (!p) continue;
      const [a, b, c, d] = LEG[k].map((n) => n + s), base = k === 'F' ? 'Chest' : 'Hips';
      at(a, base);
      const w3 = p.a, r3 = spin(rest[d], w3), J = pos[a], t = [p.y - r3[0] - J[0], p.z - r3[1] - J[1]];   // ranne / kinner suhteessa lonkkaan
      const l1 = len(rest[b]), l2 = len(rest[c]), dist = Math.max(0.12, Math.min(len(t), (l1 + l2) * 0.995));
      const base2 = ang(t), h = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist))));
      // polvi taipuu eteen, kyynärpää taakse
      const th = base2 + (k === 'F' ? 1 : -1) * h, kn = [l1 * Math.cos(th), l1 * Math.sin(th)], e = [dist * Math.cos(base2) - kn[0], dist * Math.sin(base2) - kn[1]];
      put(a, base, th - ang(rest[b])); put(b, a, ang(e) - ang(rest[c])); put(c, b, w3); put(d, c, p.f ?? 0);
    }
    return L;
  }
  const zPaw = { F: 0, H: 0 };                                         // tassujen paikat lepoasennossa
  { let z = rest.Hips[1]; zPaw.H = z + rest.ThighL[1] + rest.KneeL[1] + rest.HockL[1] + rest.HindPawL[1]; z += rest.Spine[1] + rest.Chest[1]; zPaw.F = z + rest.ShoulderL[1] + rest.ElbowL[1] + rest.CarpusL[1] + rest.ForePawL[1]; }
  const zHip = rest.Hips[1], zSho = rest.Hips[1] + rest.Spine[1] + rest.Chest[1] + rest.ShoulderL[1];
  const stand = () => ({ FL: { y: PAW_Y, z: zPaw.F, a: 0 }, FR: { y: PAW_Y, z: zPaw.F, a: 0 }, HL: { y: PAW_Y, z: zPaw.H, a: 0 }, HR: { y: PAW_Y, z: zPaw.H, a: 0 } });

  const q = new THREE.Quaternion(), e = new THREE.Euler();
  // frame(u) palauttaa { L: kulmat, y, z, root: {x, y, roll}, side: {luu: [y-kierto, z-kierto]}, k: osuus seisonnan asennosta }
  function record(name, dur, N, frame) {
    const times = [], Q = names.map(() => []), HP = [], RP = [];
    for (let i = 0; i <= N; i++) {
      const o = frame(i / N), L = solve(o); times.push(i / N * dur);
      names.forEach((n, m) => {
        const sd = o.side?.[n] || [0, 0]; q.setFromEuler(e.set(L[n] || 0, sd[0], sd[1], 'YZX'));
        if (o.k > 0 && q0[n]) q.slerp(q0[n], o.k);
        const A = Q[m], l = A.length; if (l && A[l - 4] * q.x + A[l - 3] * q.y + A[l - 2] * q.z + A[l - 1] * q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
        A.push(q.x, q.y, q.z, q.w);
      });
      HP.push(B.Hips.position.x, rest.Hips[0] + (o.y || 0), rest.Hips[1] + (o.z || 0)); RP.push(o.root?.x || 0, o.root?.y || 0, 0);
    }
    return new THREE.AnimationClip(name, dur, [...names.map((n, m) => new THREE.QuaternionKeyframeTrack(`${n}.quaternion`, times, Q[m])),
      new THREE.VectorKeyframeTrack('Hips.position', times, HP), new THREE.VectorKeyframeTrack('Root.position', times, RP)]);
  }
  const out = {};

  // Tassujen radat: tukivaiheessa tasaista vauhtia taaksepäin, sitten koukistettuna eteen. H = nostokorkeudet (etu, taka), bend = koukistuksen määrä.
  function paws(G, u) {
    const paw = {};
    for (const k in G.land) {
      const F = k[0] === 'F', ph = (u - G.land[k] + 2) % 1, z0 = F ? zSho - 0.02 : zHip + 0.07, S = G.S, B = G.bend;
      let z, y = PAW_Y, a, f;
      if (ph < G.duty) {
        const t = ph / G.duty, off = smooth((t - 0.55) / 0.45);
        z = z0 + S * (0.5 - t); a = mix(F ? -14 : 4, F ? 12 : 10, t) * D + off * (F ? 42 : 34) * D; y += off * 0.03; f = off * 30 * D;
      } else {
        const t = (ph - G.duty) / (1 - G.duty), s = smooth(t);
        z = z0 + S * (s - 0.5) + (F ? 0.07 : 0.05) * Math.sin(Math.PI * t) * (t - 0.4); y += 0.03 * (1 - s) + (F ? G.H[0] : G.H[1]) * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.9)), 1.2);
        const fold = Math.sin(Math.PI * Math.pow(t, 0.75));
        a = mix(F ? 54 : 44, F ? -14 : 4, smooth(t * 1.05)) * D + fold * (F ? 62 : 40) * B * D; f = mix(30, 0, s) * D + a * 0.55 * fold;
      }
      paw[k] = { y, z, a, f };
    }
    return paw;
  }

  // Pitkä ravi: mallin oma ravi on lyhytaskelinen, ja kovassa vauhdissa jalat vispasivat 3-4 kertaa sekunnissa (ohje 305).
  // Tässä vastakkaiset jalat kulkevat pareittain ja askel on lähes kaksi kertaa pidempi. Selkä pysyy suorana.
  out.Lope = record('Lope', LOPE.dur, 28, (u) => {
    const b = Math.cos(2 * TAU * (u - LOPE.duty / 2 - LOPE.land.FL)), s = Math.sin(TAU * (u - LOPE.land.FL)), c2 = Math.cos(2 * TAU * (u - 0.2));
    return {
      y: -0.05 - 0.018 * b, z: 0, paw: paws(LOPE, u), hips: 1.5 * D * c2, spine: 0.5 * D * c2, chest: -1 * D * c2,
      neck: (15 + 1.5 * b) * D, head: (2 - 1.5 * b) * D, Jaw: 6 * D, EarL: -14 * D, EarR: -14 * D,
      Tail0: (16 + 4 * b) * D, Tail1: (14 + 4 * c2) * D, Tail2: (6 + 4 * c2) * D, Tail3: 0,
      side: { Hips: [3 * D * s, 0], Chest: [-5 * D * s, 0], Tail0: [-4 * D * s, 0], Tail1: [-6 * D * Math.sin(TAU * (u - LOPE.land.FL - 0.1)), 0] },
    };
  });

  // Laukka: takajalat iskevät peräkkäin, selkä ojentuu, etujalat ottavat vastaan, ja vartalo kerääntyy ilmaan
  out.Gallop = record('Gallop', GALLOP.dur, 28, (u) => {
    const G = GALLOP, g = Math.cos(TAU * (u - 0.88)), lift = Math.cos(2 * TAU * (u - 0.9)), pitch = -5 * D * Math.cos(TAU * (u - 0.3));
    const paw = paws(G, u);
    const wave = Math.sin(TAU * (u - 0.1));
    return {
      y: -0.045 + 0.028 * lift, z: 0, paw, hips: pitch - 13 * D * g, spine: pitch - 1 * D * g, chest: pitch + 11 * D * g,
      neck: (20 + 5 * g) * D, head: (6 - 3 * lift) * D, Jaw: (9 + 3 * lift) * D, EarL: -38 * D, EarR: -38 * D,
      Tail0: (26 + 9 * wave) * D, Tail1: (22 + 9 * Math.sin(TAU * (u - 0.22))) * D, Tail2: (8 + 10 * Math.sin(TAU * (u - 0.34))) * D, Tail3: 10 * D * Math.sin(TAU * (u - 0.46)),
    };
  });

  // Ulvonta: pää nousee taivasta kohti ja laskee lopuksi
  out.Howl = record('Howl', 4.2, 48, (u) => {
    const t = u * 4.2, k = smooth(t / 0.9) * (1 - smooth((t - 3.3) / 0.9)), w = Math.sin(t * 2.1) * 2 * D * k, open = smooth((t - 0.6) / 0.4) * (1 - smooth((t - 2.9) / 0.5));
    return { y: -0.02 * k, paw: stand(), hips: -2 * D * k, spine: -4 * D * k, chest: -7 * D * k, neck: -40 * D * k + w, head: -58 * D * k + w * 1.4, Jaw: 15 * D * open, EarL: -34 * D * k, EarR: -34 * D * k, Tail0: -6 * D * k, k: 1 - smooth(t / 0.4) * (1 - smooth((t - 3.8) / 0.4)) };
  });

  // Osuma: säpsähtää kasaan ja sivulle
  out.Hit = record('Hit', 0.5, 16, (u) => {
    const k = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.55)), 1.3);
    return { y: -0.07 * k, z: -0.05 * k, paw: stand(), hips: -5 * D * k, spine: 2 * D * k, chest: 9 * D * k, neck: 24 * D * k, head: 6 * D * k, Jaw: 16 * D * k, EarL: -40 * D * k, EarR: -40 * D * k, Tail0: 4 * D * k, Tail1: 10 * D * k, Tail2: 8 * D * k, side: { Neck: [16 * D * k, 0], Head: [12 * D * k, 8 * D * k], Chest: [6 * D * k, 0] }, k: 1 - smooth(u / 0.15) * (1 - smooth((u - 0.8) / 0.2)) };
  });

  // Kaatuminen: etujalat pettävät, vartalo kellahtaa kyljelleen ja jalat rentoutuvat
  const lie = { FL: { y: 0.13, z: zPaw.F + 0.1, a: 42 * D, f: 30 * D }, FR: { y: 0.09, z: zPaw.F - 0.02, a: 58 * D, f: 34 * D }, HL: { y: 0.1, z: zPaw.H + 0.2, a: 24 * D, f: 20 * D }, HR: { y: 0.08, z: zPaw.H + 0.06, a: 34 * D, f: 24 * D } };
  out.Death = record('Death', 1.25, 40, (u) => {
    const t = u * 1.25, buckle = smooth(t / 0.36), r = Math.max(0, Math.min(1, (t - 0.2) / 0.5)), fall = r * r * (2.2 - 1.2 * r), after = smooth((t - 0.62) / 0.5);
    const bounce = t > 0.7 ? Math.exp(-(t - 0.7) * 11) * Math.sin((t - 0.7) * 24) : 0, roll = (84 * fall - 3 * bounce) * D, s0 = stand(), paw = {};
    for (const k in s0) { const a = s0[k], b = lie[k], m = smooth(fall * 1.1); paw[k] = { y: mix(a.y, b.y, m), z: mix(a.z, b.z, m), a: mix(0, b.a, m) + (k[0] === 'F' ? 26 * D * buckle * (1 - m) : 0), f: mix(0, b.f, m) }; }
    const drop = 0.17 * buckle * (1 - 0.65 * fall), c = 0.6, h = mix(c, 0.205, fall) + 0.11 * Math.sin(Math.PI * fall);   // kellahtaessa jalat eivät painu maan läpi
    return {
      y: -drop, paw, hips: 5 * D * buckle * (1 - fall), spine: 7 * D * buckle * (1 - fall) + 4 * D * after, chest: 14 * D * buckle * (1 - fall) + 8 * D * after,
      neck: mix(26 * buckle, 12, after) * D, head: mix(16 * buckle, 20, after) * D, Jaw: (6 * buckle + 7 * after) * D, EarL: -30 * D * buckle, EarR: -30 * D * buckle,
      Tail0: mix(24 * buckle, 14, after) * D, Tail1: mix(18 * buckle, 20, after) * D, Tail2: mix(0, 16, after) * D,
      root: { x: Math.sin(roll) * 0.4, y: h - c * Math.cos(roll) },
      side: { Root: [0, roll], Neck: [0, 10 * D * after], Head: [0, 6 * D * after] }, k: 1 - smooth(t / 0.15),
    };
  });
  return out;
}
