// Nelijalkaisen proseduraalinen käynti ja ravi jalkojen käänteiskinematiikalla (IK). Käytössä hirvellä.
//
// Ajatus: sorkka on tukivaiheessa paikallaan maassa (ei liukumista) ja keho kulkee sen yli; heilahduksessa jalka
// nousee ja taittuu kuin oikealla sorkkaeläimellä ja ojentuu eteen ennen laskeutumista. Kaikki lasketaan mallin
// sivutasossa (eteen f, ylös u), koska jalkojen nivelet kääntyvät vain sivuakselin ympäri.
//
// Hirven liike (lähteet: Dagg 1973 "Gaits in mammals"; sorkkaeläinten askellajit yleisesti):
// - Käynti on sivuttainen nelitahti (vasen taka, vasen etu, oikea taka, oikea etu), jalka on maassa noin 2/3 ajasta.
//   Keho nousee tukijalan päällä (käänteinen heiluri) ja painuu kaksoistuessa; lantio keinuu tukijalan puolelle,
//   ja pää nyökkää alas aina kun etujalka ottaa painon.
// - Ravi on hirven pakoaskellaji (laukka on harvinainen): ristikkäiset jalkaparit liikkuvat yhdessä, ja nopeassa
//   ravissa kaikki jalat ovat välillä ilmassa. Keho painuu tukivaiheessa (jousi) ja nousee leijuntavaiheessa, selkä
//   pysyy lähes vaakasuorassa ja pää ojossa tasaisena.
// - Hirvi nostaa jalkansa korkealle: etujalka taittuu ranteesta niin, että sorkka nousee kyynärvarren alle, ja
//   ojentuu sitten pitkälle eteen. Takajalassa kinner nousee ja sorkka heilahtaa ensin taakse ylös, sitten eteen.
// - Sorkka kääntyy kärkensä yli ennen irtoamista (kantapää nousee) ja roikkuu heilahduksessa taipuneena.
// - Jokainen askel on hieman erilainen (nosto, taitto, rytmi), joten liike ei ole koneellisen tasainen.
import * as THREE from 'three';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const angOf = (df, du) => Math.atan2(-df, -du);   // luun suunta suoraan alaspäin mitattuna, + = kärki taaksepäin
const hash = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };

const smax = (a, b, k) => { const d = a - b; return (a + b + Math.sqrt(d * d + k * k)) / 2; };   // pehmeä maksimi

// Catmull-Rom -käyrä avainkohtien [t, arvo] läpi. s0 ja s1 = nopeus alussa ja lopussa (jatkuu tukivaiheesta saumatta)
function spline(K, t, s0, s1) {
  let i = 0;
  while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const [t0, v0] = K[i], [t1, v1] = K[i + 1];
  const u = clamp((t - t0) / (t1 - t0), 0, 1);
  const vm = i > 0 ? K[i - 1] : [t0 - (t1 - t0), v0 - (v1 - v0)];
  const vp = i + 2 < K.length ? K[i + 2] : [t1 + (t1 - t0), v1 + (v1 - v0)];
  const m0 = (i === 0 ? s0 : (v1 - vm[1]) / (t1 - vm[0])) * (t1 - t0);
  const m1 = (i + 2 >= K.length ? s1 : (vp[1] - v0) / (vp[0] - t0)) * (t1 - t0);
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * v1 + (u3 - u2) * m1;
}

// Jalkojen lepotiedot luista (kutsutaan mallin luonnin yhteydessä, kun eläin on vielä origossa).
// tip: { f: [df, du, säären pituus mallin solmuissa], b: [...] } = sorkan kärki vuohisesta (Blender-solmujen mitoissa)
export function buildLegRig(B, LEGS, tip) {
  const v = new THREE.Vector3(), o = new THREE.Vector3();
  return LEGS.map(([n1, n2, n3, n4, front]) => {
    const P = [n1, n2, n3, n4].map((n) => { B[n].b.getWorldPosition(v); return { x: v.x, f: v.z, u: v.y }; });
    const [T, E, M, F] = P;
    const [tf, tu, nodeL] = front ? tip.f : tip.b;
    const l3 = Math.hypot(F.f - M.f, F.u - M.u), k = l3 / nodeL;
    const H = { f: F.f + tf * k, u: F.u + tu * k };
    const l = [Math.hypot(E.f - T.f, E.u - T.u), Math.hypot(M.f - E.f, M.u - E.u), l3, Math.hypot(H.f - F.f, H.u - F.u)];
    const p0 = [angOf(E.f - T.f, E.u - T.u), angOf(M.f - E.f, M.u - E.u), angOf(F.f - M.f, F.u - M.u), angOf(H.f - F.f, H.u - F.u)];
    // mallin eteen-suunta ylimmän luun vanhemman koordinaatistossa (lavan ja lantion liuku)
    const b0 = B[n1].b, fwd = b0.parent.worldToLocal(v.set(0, 0, 1)).sub(b0.parent.worldToLocal(o.set(0, 0, 0))).clone();
    return {
      b0, pos0: b0.position.clone(), fwd, M0: M.f, len: Math.hypot(H.f - T.f, H.u - T.u),
      front: !!front, side: Math.sign(T.x) || 1, x: F.x, T, H, l, p0,
      // mallin luut ovat levossa lähes suorassa linjassa, joten suuntaa ei voi lukea luista luotettavasti
      bend: front ? 1 : -1,   // etujalassa kyynärpää taakse, takajalassa polvi eteen
      line0: angOf(F.f - T.f, F.u - T.u),
      bones: [B[n1], B[n2], B[n3], B[n4]],
    };
  });
}

// kaksinivelinen IK yläpäästä (Tf, T.u) keskiniveleen M (etujalassa ranne, takajalassa kinner). Lähellä suoraa jalkaa
// etäisyys saturoituu pehmeästi, joten nivel ei napsahda suoraksi.
function ik2(L, Tf, Mf, Mu, out) {
  const Tu = L.T.u, [l1, l2] = L.l, df = Mf - Tf, du = Mu - Tu, max = (l1 + l2) * 0.9995, soft = max * 0.035;
  let d = Math.max(Math.hypot(df, du), Math.abs(l1 - l2) + 0.02);
  if (d > max - soft) d = max - soft * Math.exp(-(d - max + soft) / soft);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const line = angOf(df, du), p1 = line + L.bend * A;
  const Ef = Tf - Math.sin(p1) * l1, Eu = Tu - Math.cos(p1) * l1;
  out.f = Tf - Math.sin(line) * d; out.u = Tu - Math.cos(line) * d;      // toteutunut keskinivel
  out.p1 = p1; out.p2 = angOf(out.f - Ef, out.u - Eu);
}

// Tukivaiheen asento, kun sorkan kärki on kohdassa tf (eteen). p = tukivaiheen vaihe (0 = osuu maahan, 1 = irtoaa),
// up = sorkan nosto paikallaan seistessä (polkaisu)
function stancePose(L, tf, p, w, gd, out, up = 0) {
  const tu = L.H.u + gd + up;
  const bo = sstep(0.74, 1.0, p) * w;                       // kantapää nousee, sorkka kääntyy kärjen yli
  const sink = Math.sin(Math.PI * p) * 0.14 * w;            // vuohinen joustaa painon alla
  const p4 = L.p0[3] + bo * 0.62 - sink + up * 3.2;
  const Ff = tf + Math.sin(p4) * L.l[3], Fu = tu + Math.cos(p4) * L.l[3];
  const line = angOf(Ff - L.T.f, Fu - L.T.u) - L.line0;
  const p3 = L.p0[2] + line * (L.front ? 0.85 : 0.55) + (L.front ? up * 3.4 : bo * 0.18 + up * 1.2);
  out.Mf = Ff + Math.sin(p3) * L.l[2]; out.Mu = Fu + Math.cos(p3) * L.l[2]; out.p3 = p3; out.p4 = p4;
  return out;
}

const _A = {}, _B = {}, _C = {}, _ik = {}, _v = new THREE.Vector3(), _m = new THREE.Matrix4();

// maaston poikkeama sorkan kohdalla rungon tasosta (mallin yksiköissä)
function groundDelta(a, T, x, f) {
  const s = a.s, c = Math.cos(a.facing), sn = Math.sin(a.facing);
  const wx = a.group.position.x + (x * c + f * sn) * s, wz = a.group.position.z + (-x * sn + f * c) * s;
  const plane = a.group.position.y - f * s * Math.sin(a.pitch);
  return clamp((T.height(wx, wz) - plane) / s, -0.3, 0.3);
}

const LIE_F = [0.55, -1.42, 1.5, 1.35], LIE_B = [-1.15, 1.32, -1.42, -1.5];   // jalat taitettuna makuulla (etu, taka)

// Jalat ja runko. Palauttaa tiedot pään ja kaulan liikettä varten.
// Sorkka lukittuu maahan osuessaan (L.ff = kärjen paikka rungon suhteen) ja irtoaa vasta omalla vuorollaan, joten se
// ei liu'u myöskään kiihdyttäessä, pysähtyessä eikä paikallaan seistessä. Seisova eläin astelee jalkansa kotipaikkoihin
// yksi kerrallaan. a.gp = asento eleiltä (eleet.js): so = jalkojen kotipaikan siirtymät eteen, up = sorkan nosto,
// dropF ja dropH = etu- ja takapään lasku, kF ja kH = jalat taitettuna makuulla 0..1, sway = painonsiirto.
const NOPOSE = { so: [0, 0, 0, 0], up: [0, 0, 0, 0], dropF: 0, dropH: 0, kF: 0, kH: 0, sway: 0 };
export function animateIK(a, dt, T, rot) {
  const S = a.S, K = S.ik, R = a.rig, v = a.speed, G = a.gp || NOPOSE;
  // askellaji: käynti 0 … ravi 1 (hystereesi, siirtymä kestää hetken: välissä on luonnollinen "amble")
  const gT = v > S.walk * 1.75 ? 1 : v < S.walk * 1.35 ? 0 : (a.gk ?? 0) > 0.5 ? 1 : 0;
  a.gk = (a.gk ?? 0) + (gT - (a.gk ?? 0)) * Math.min(1, dt * 3.5);
  const g = sstep(0, 1, a.gk);
  const turning = Math.abs(a.yawRate) > 0.25 && v < 0.5;
  // seistessä askelletaan vain, jos jokin jalka on poissa kotipaikaltaan
  const lying = G.kF > 0.02 || G.kH > 0.02;
  const off0 = R.some((L, i) => L.ff != null && (L.sw || Math.abs(L.ff - L.H.f - G.so[i]) > 0.045));
  const step = v > 0.04 || turning || (off0 && !lying);
  a.tw = (a.tw ?? 0) + ((step && v < 0.45 ? 0.45 : 0) - (a.tw ?? 0)) * Math.min(1, dt * (step ? 7 : 4));
  const vv = Math.max(v, a.tw);
  const w = sstep(0.02, 0.4, vv);                           // liikkeen määrä (0 = seisoo)
  const fw = K.walkF * Math.sqrt(Math.max(vv, 0.25) / S.walk);
  const ft = K.trotF * Math.pow(Math.max(vv, 1) / S.trot, 0.42);
  a.fjs = (a.fjs ?? 1) + ((a.fjit || 1) - (a.fjs ?? 1)) * Math.min(1, dt * 3);
  const f = lerp(fw, ft, g) * a.fjs;
  const fast = sstep(S.trot, S.flee, v);
  const duty = lerp(lerp(0.8, K.duty[0], sstep(0.15, 0.7, v)), lerp(K.duty[1], K.duty[2], fast), g);
  if (step) a.phase += f * dt;                              // paikallaan ollessa askelsykli seisoo
  if (a.phase >= 1) { a.phase -= 1; a.cycle = (a.cycle || 0) + 1; a.fjit = 1 + (hash(a.cycle, a.herd) - 0.5) * 0.07; }
  const Sm = (v * duty) / f / a.s;
  const off = [0.25 + 0.25 * g, 0.75 + 0.25 * g, 0, 0.5];   // [vasen etu, oikea etu, vasen taka, oikea taka]

  // rungon liike: käynnissä keho nousee tukijalan päällä, ravissa painuu (jousi); lantio keinuu tukijalan puolelle
  let fb = 0, hb = 0, roll = 0, nod = 0;
  const st = [];
  for (let i = 0; i < 4; i++) {
    const L = R[i], ph = (a.phase + off[i]) % 1, inSt = ph < duty || !step && !L.sw, p = Math.min(1, ph < duty ? ph / duty : inSt ? 1 : (ph - duty) / (1 - duty));
    st.push([ph, inSt, p]);
    const home = L.H.f + G.so[i] + Sm * 0.5;
    if (L.ff == null) L.ff = L.H.f + G.so[i] + Sm * (0.5 - (inSt ? p : 1));
    if (inSt) {
      if (L.sw) { L.ff = home - Sm * p; L.sw = false; }      // sorkka osui maahan
      else L.ff -= (v * dt) / a.s;
      if (Math.abs(L.ff - L.H.f - G.so[i]) > 0.62) L.ff += (home - Sm * p - L.ff) * Math.min(1, dt * 6);
    } else if (!L.sw) {                                       // irtoaa: matka ratkaisee, kuinka korkealle jalka nousee
      L.sw = true; L.ws = Math.max(sstep(0.05, 0.4, v), turning ? 0.8 : 0, sstep(0.02, 0.16, Math.abs(home - L.ff)) * 0.75);
    }
    if (!inSt) continue;
    const s = Math.sin(Math.PI * p) ** 2, bump = lerp(s, -s, g);
    if (R[i].front) { fb += bump; nod += Math.sin(Math.PI * clamp(p / 0.6, 0, 1)) ** 2; } else hb += bump;
    roll += R[i].side * s;
  }
  const mean = lerp(1, -1, g) * duty;        // tukivaiheiden keskiarvo (nolla-keskiarvoinen keinunta)
  const amp = lerp(K.bob[0], K.bob[1], g) * w;
  const br = Math.sin((a.brT = (a.brT || a.herd * 2) + dt * (1.5 + g * 3))) * 0.004;           // hengitys
  const shY = (fb - mean) * amp * 0.5 + br - G.dropF, hpY = (hb - mean) * amp * 0.5 + br * 0.4 - G.dropH;
  const bodyLen = R[0].T.f - R[2].T.f;
  const lean = clamp(-a.yawRate * v * 0.02, -0.12, 0.12);
  // keho painuu juuri sen verran, että jalat yltävät askeleen päihin
  const half = (Sm / 2) * 0.86, need = (L) => (L.T.u - L.H.u) - Math.sqrt(Math.max(0.5, (L.len * 0.985) ** 2 - half * half));
  const crouch = 0.012 + clamp(Math.max(need(R[0]), need(R[2])), 0, K.crouch) * w * lerp(0.7, 1, g);
  const root = a.root;
  // kallistus niin, että lapa ja lonkka päätyvät omiin korkeuksiinsa (kierto juuren ympäri kompensoidaan)
  const th = Math.asin(clamp((hpY - shY) / bodyLen, -0.7, 0.7)), T0 = R[0].T, ct = Math.cos(th), sn = Math.sin(th);
  const rl = roll * lerp(K.roll[0], K.roll[1], g) * w;
  root.position.set(rl * 0.5, T0.u + shY - crouch * (1 - G.kF) - (T0.u * ct - T0.f * sn), T0.f - (T0.u * sn + T0.f * ct));
  root.rotation.set(th, 0, rl + lean + G.sway);
  root.updateMatrix();
  _m.copy(root.matrix).invert();

  // jalat
  for (let i = 0; i < 4; i++) {
    const L = R[i], [ph, inSt, p] = st[i];
    const n = Math.floor(a.phase + off[i] - duty) + (a.cycle || 0);
    const jit = hash(n * 4 + i, a.herd);                     // askelkohtainen vaihtelu
    let Mf, Mu, p3, p4;
    if (inSt) {
      stancePose(L, L.ff, p, w, groundDelta(a, T, L.x, L.ff), _A, G.up[i]);
      ({ Mf, Mu, p3, p4 } = _A);
    } else {
      const t = p;
      const sw = (v * (1 - duty)) / f / a.s;                 // rungon matka heilahduksen aikana
      const hm = L.H.f + G.so[i] + Sm * 0.5, wl = L.ws ?? w;
      stancePose(L, L.ff, 1, w, groundDelta(a, T, L.x, L.ff - sw * t), _A);          // irtoaminen
      stancePose(L, hm, 0, w, groundDelta(a, T, L.x, hm + sw * (1 - t)), _B);        // seuraava osuma
      const lift = (L.front ? lerp(K.liftF[0], K.liftF[1], g) : lerp(K.liftB[0], K.liftB[1], g)) * wl * (0.86 + 0.28 * jit);
      const fold = (L.front ? lerp(K.foldF[0], K.foldF[1], g) : lerp(K.foldB[0], K.foldB[1], g)) * wl * (0.9 + 0.2 * jit);
      const reach = (L.front ? K.reachF : K.reachB) * wl * (0.5 + 0.5 * g);
      // nopeudet tukivaiheen lopussa ja alussa: heilahdus jatkaa niistä, eikä jalka pysähdy irrotessaan tai osuessaan
      const kr = (1 - duty) / duty / 0.04, d0 = {}, d1 = {};
      stancePose(L, L.ff + Sm * 0.04, 0.96, w, 0, _C); stancePose(L, L.ff, 1, w, 0, d0);
      for (const q in d0) d0[q] = (d0[q] - _C[q]) * kr;
      stancePose(L, hm, 0, w, 0, _C); stancePose(L, hm - Sm * 0.04, 0.04, w, 0, d1);
      for (const q in d1) d1[q] = (d1[q] - _C[q]) * kr;
      const bulge = L.front ? lerp(K.bulgeF[0], K.bulgeF[1], g) : lerp(K.bulgeB[0], K.bulgeB[1], g);
      const t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = 1 - h0, h3 = t3 - t2;
      Mf = h0 * _A.Mf + h1 * d0.Mf + h2 * _B.Mf + h3 * d1.Mf + bulge * wl * Math.sin(Math.PI * Math.pow(t, L.front ? 0.8 : 1)) ** 2;
      Mu = h0 * _A.Mu + h1 * d0.Mu + h2 * _B.Mu + h3 * d1.Mu + lift * Math.sin(Math.PI * Math.pow(t, L.front ? 0.78 : 0.85)) ** 1.6;
      p3 = L.front
        ? spline([[0, _A.p3], [0.3, _A.p3 + fold], [0.6, _A.p3 + fold * 0.6], [0.86, _B.p3 - reach], [1, _B.p3]], t, d0.p3, d1.p3)
        : spline([[0, _A.p3], [0.22, _A.p3 + fold], [0.6, _B.p3 - reach * 0.6], [0.85, _B.p3 - reach], [1, _B.p3]], t, d0.p3, d1.p3);
      const r0 = _A.p4 - _A.p3, r1 = _B.p4 - _B.p3;
      p4 = p3 + spline([[0, r0], [0.3, r0 + 0.3 * wl], [0.78, r1 - 0.2 * wl], [1, r1]], t, d0.p4 - d0.p3, d1.p4 - d1.p3);
    }
    // kohteet rungon (keinuvan juuren) koordinaatistoon; juuren kallistus kääntää myös säären ja sorkan kulmia
    _v.set(L.x, Mu, Mf).applyMatrix4(_m);
    const bodyRot = -root.rotation.x;
    p3 += bodyRot; p4 += bodyRot;
    const Ff = _v.z - Math.sin(p3) * L.l[2], Fu = _v.y - Math.cos(p3) * L.l[2];
    const Hf = Ff - Math.sin(p4) * L.l[3], Hu = Fu - Math.cos(p4) * L.l[3];
    // lapa (ja vähemmän lantio) liukuu askeleen mukana, mikä pidentää askelta
    const gl = 0.09 * Math.tanh(((L.front ? 0.34 : 0.2) * (_v.z - L.M0)) / 0.09) * w;
    L.b0.position.copy(L.pos0).addScaledVector(L.fwd, gl);
    ik2(L, L.T.f + gl, _v.z, _v.y, _ik);
    const p1 = _ik.p1, p2 = _ik.p2;
    // jos jalka ei aivan yllä, sääri ja vuohinen paikkaavat eron, jotta sorkka pysyy paikallaan
    p3 = angOf(Ff - _ik.f, Fu - _ik.u);
    if (L.front) p3 = smax(p3, p2 - 0.06, 0.05);            // ranne ei ojennu yli suoran
    else p3 = -smax(-p3, -(p2 - 0.1), 0.05);                // kinner ei ojennu yli
    p4 = angOf(Hf - (_ik.f - Math.sin(p3) * L.l[2]), Hu - (_ik.u - Math.cos(p3) * L.l[2]));
    let d1 = p1 - L.p0[0], d2 = p2 - L.p0[1], d3 = p3 - L.p0[2], d4 = p4 - L.p0[3];
    const kl = L.front ? G.kF : G.kH;
    if (kl > 0) { const Q = L.front ? LIE_F : LIE_B; d1 = lerp(d1, Q[0] + bodyRot, kl); d2 = lerp(d2, Q[1] + bodyRot, kl); d3 = lerp(d3, Q[2] + bodyRot, kl); d4 = lerp(d4, Q[3] + bodyRot, kl); }
    rot(L.bones[0], d1); rot(L.bones[1], d2 - d1); rot(L.bones[2], d3 - d2); rot(L.bones[3], d4 - d3);
  }
  const nodMean = 2 * duty * 0.6 * 0.5;
  return { g, w, shY, pitch: root.rotation.x, nod: (nod - nodMean) * w, phase: a.phase };
}
