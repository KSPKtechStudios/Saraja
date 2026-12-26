// Rintauinti ja paikallaan polkeminen. Kädet seuraavat kolmesta suunnasta
// sovitettuja asentoja, jalkojen nivelkulmat ratkaistaan nilkkojen radoista.
import * as THREE from 'three';

const _S = new THREE.Vector3(), _E = new THREE.Vector3(), _W = new THREE.Vector3(), _T = new THREE.Vector3(), _P = new THREE.Vector3();
const _d = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _v = new THREE.Vector3(), _o = new THREE.Vector3();
const _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _pqi = new THREE.Quaternion();

// Kolme synkronoitua mallinäkymää (edestä, sivulta, päältä), ruudut 0–23.
// Kohta 24 sulkee 1,68 sekunnin mittaisen kierroksen.
const FRAMES = 24;
const FRAME_TIME = .07;
const mix = THREE.MathUtils.lerp;

// Täydennä puuttuvat ruudut vain kerran. Jaksollinen kuutiollinen B-splini
// pitää sekä nopeuden että kiihtyvyyden jatkuvina myös kierroksen rajalla.
function cycle(keys) {
  let i = 0;
  return Array.from({ length: FRAMES }, (_, f) => {
    while (keys[i + 1][0] < f) i++;
    const a = keys[i], b = keys[i + 1];
    return a.map((v, j) => mix(v, b[j], (f - a[0]) / (b[0] - a[0])));
  });
}

function sample(path, frame, j) {
  const i = Math.floor(frame), u = frame - i, v = 1 - u;
  const a = path[(i + FRAMES - 1) % FRAMES][j], b = path[i % FRAMES][j];
  const c = path[(i + 1) % FRAMES][j], d = path[(i + 2) % FRAMES][j];
  return (a*v*v*v + b*(4 - 6*u*u + 3*u*u*u) + c*(4 - 6*v*v + 3*v*v*v) + d*u*u*u) / 6;
}

// Olkavarren suunta (eteen, sivulle, ylös), kyynärvarren kaltevuus asteina,
// ranteen etäisyys keskilinjasta metreinä, solisluun kierto (rad) ja kämmenen kierto (°).
// Sisävedossa kyynärpäät palaavat kylkiin ennen kuin kädet ojentuvat.
// Seuraava ote alkaa jo potkun sulkeutuessa. Kädet palaavat pään
// eteen hieman erillään, kyynärpäät pysyvät pehmeästi koukussa.
const ARM = cycle([
  [ 0,  .95,  .19, -.32, -15, .326, -.17, -19],
  [ 2,  .87,  .38, -.34, -18, .432, -.18, -25],
  [ 4,  .74,  .54, -.37, -23, .520, -.20, -23],
  [ 5,  .62,  .65, -.41, -31, .579, -.21, -19],
  [ 6,  .50,  .69, -.46, -43, .592, -.23, -10],
  [ 7,  .30,  .71, -.54, -56, .551, -.25,  -2],
  [ 8,  .07,  .68, -.67, -63, .469, -.26,   5],
  [ 9, -.12,  .54, -.80, -52, .356, -.26,  14],
  [10, -.23,  .30, -.92, -32, .254, -.25,  27],
  [11, -.23,  .06, -.98,  -9, .193, -.24,  42],
  [12, -.15, -.11, -.98,   9, .150, -.23,  53],
  [13,  .05, -.13, -.99,  14, .139, -.22,  54],
  [14,  .32, -.08, -.94,  12, .144, -.21,  47],
  [15,  .56, -.03, -.81,   8, .151, -.20,  37],
  [16,  .75,  .01, -.66,   4, .159, -.19,  25],
  [17,  .84,  .02, -.53,   0, .165, -.18,  15],
  [18,  .90,  .00, -.42,  -4, .164, -.17,   7],
  [19,  .94, -.05, -.34,  -8, .158, -.16,   2],
  [20,  .95, -.08, -.30, -10, .161, -.16,  -3],
  [21,  .96, -.05, -.30, -11, .185, -.16,  -8],
  [22,  .96,  .02, -.30, -12, .227, -.16, -12],
  [24,  .95,  .19, -.32, -15, .326, -.17, -19],
]);

// Jalat jäävät vähän lantiota syvemmälle. Potkun lopussa polvet
// joustavat, ja kantapäät alkavat pian nousta uutta potkua varten.
const LEG = cycle([
  [ 0, -.958, -.037, -.209, .10, .05],
  [ 3, -.937, -.021, -.232, .14, .06],
  [ 6, -.933, -.016, -.209, .15, .06],
  [ 9, -.944, -.025, -.164, .11, .05],
  [11, -.938, -.031, -.134, .10, .05],
  [12, -.903, -.030, -.112, .10, .05],
  [13, -.837, -.018, -.085, .11, .05],
  [14, -.749, -.003, -.053, .16, .06],
  [15, -.646,  .009, -.021, .24, .06],
  [16, -.545,  .021,  .011, .38, .07],
  [17, -.445,  .046,  .036, .66, .08],
  [18, -.397,  .088,  .048, .91, .08],
  [19, -.508,  .152,  .003, .94, .06],
  [20, -.768,  .216, -.124, .67, .04],
  [21, -.921,  .109, -.202, .32, .03],
  [22, -.966,  .011, -.207, .14, .04],
  [23, -.969, -.027, -.196, .09, .04],
  [24, -.958, -.037, -.209, .10, .05],
]);

// Rintakehä nousee heti käsivedossa. Lantio jää alemmas ja katse eteen.
const BODY = cycle([
  [ 0, 1.229, -.099, .14, .94],
  [ 3, 1.207, -.104, .14, .93],
  [ 5, 1.194, -.101, .14, .92],
  [ 7, 1.157, -.084, .15, .90],
  [ 9, 1.091, -.069, .16, .86],
  [10, 1.071, -.066, .16, .83],
  [11, 1.079, -.074, .16, .84],
  [13, 1.123, -.095, .15, .87],
  [15, 1.183, -.108, .14, .90],
  [17, 1.218, -.103, .14, .94],
  [19, 1.224, -.098, .14, .96],
  [21, 1.249, -.088, .15, .98],
  [22, 1.251, -.087, .15, .97],
  [24, 1.229, -.099, .14, .94],
]);

// avainkehysten lineaarinen-pehmeä interpolointi; arvot vektoreina [f, s, u]
const sst = (x) => x * x * (3 - 2 * x);
function keys(K, t) {
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) {
    const [t0, a] = K[i - 1], [t1, b] = K[i], u = sst((t - t0) / Math.max(1e-6, t1 - t0));
    return Array.isArray(a) ? a.map((x, j) => x + (b[j] - x) * u) : a + (b - a) * u;
  }
  return K[K.length - 1][1];
}

const SURGE = [[0, 1.25], [0.18, 0.85], [0.44, 1.2], [0.6, 0.45], [0.72, 1.75], [0.86, 1.4], [1, 1.25]];

export function swimSurge(rp) { const k = rp?.swStroke || 0; return 1 + (keys(SURGE, rp?.swPh || 0) - 1) * k; }
// pystyasennossa hartiat ovat pinnalla, vaakatasossa selkä pinnan tasalla
export function swimDepth(rp) { const k = rp?.swStroke || 0; return -1.42 + 0.42 * k; }

export function swimBody(rp, dt, hs, moving, leaving) {
  // Pelin eteneminen ja kellunta säilyttävät oman rytminsä animaation tahdista riippumatta.
  if (!leaving) {
    const want = hs > 0.45 ? 1 : 0;
    rp.swStroke = (rp.swStroke || 0) + (want - (rp.swStroke || 0)) * Math.min(1, dt * 2.2);
    rp.swPh = ((rp.swPh || 0) + dt * (0.35 + 0.42 * rp.swStroke)) % 1;
  }
  rp.swEntry = THREE.MathUtils.clamp((rp.swEntry || 0) + dt * (leaving ? -2 : 3.2), 0, 1);
  rp.swimW = rp.swEntry ** 2 * (3 - 2*rp.swEntry);
  // Polkemisesta aloitetaan käsien avauksella. Hidas palautus ei katkaise uintia.
  if (!rp.swPose && moving) rp.swCycle = 0;
  rp.swBlend = THREE.MathUtils.clamp((rp.swBlend || 0) + dt * (moving ? 1.8 : leaving ? -2.6 : -1.65), 0, 1);
  const k = rp.swPose = rp.swBlend ** 2 * (3 - 2 * rp.swBlend);
  rp.swCycle = ((rp.swCycle || 0) + dt * k / (FRAMES * FRAME_TIME)) % 1;
  rp.swT = (rp.swT || 0) + dt;
  const frame = rp.swCycle * FRAMES;
  return {
    depth: mix(-1.42, -1.05, k),
    pitch: mix(.18, sample(BODY, frame, 1), k),
    // Lantio siirtyy kaarta pitkin polkemisesta vaakauintiin.
    heave: mix(-.13 + Math.sin(rp.swT * 2.4) * .026, sample(BODY, frame, 2), k) - .29 * k * (1 - k),
  };
}

// Kahden luun IK maailmassa: a = ylempi luu (olka/reisi), b = alempi (kyynärvarsi/sääri), c = pää (ranne/nilkka)
function rotateWorld(bone, from, to) {
  _q.setFromUnitVectors(from, to);
  bone.parent.getWorldQuaternion(_pq); _pqi.copy(_pq).invert();
  bone.quaternion.premultiply(_pqi.multiply(_q).multiply(_pq));
  bone.updateMatrixWorld(true);
}
export function ik2(a, b, c, target, pole) {
  a.getWorldPosition(_S); b.getWorldPosition(_E); c.getWorldPosition(_W);
  const la = _S.distanceTo(_E), lb = _E.distanceTo(_W);
  _d.copy(target).sub(_S); const dist = Math.min(Math.max(_d.length(), 0.05), (la + lb) * 0.999); _d.normalize();
  const cosA = (la * la + dist * dist - lb * lb) / (2 * la * dist), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  _b.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_b.lengthSq() < 1e-8) _b.set(0, 1, 0); _b.normalize();
  _P.copy(_S).addScaledVector(_d, la * cosA).addScaledVector(_b, la * sinA);           // kyynärpään / polven paikka
  rotateWorld(a, _v.copy(_E).sub(_S).normalize(), _o.copy(_P).sub(_S).normalize());
  b.getWorldPosition(_E); c.getWorldPosition(_W);
  _c.copy(_S).addScaledVector(_d, dist);
  rotateWorld(b, _v.copy(_W).sub(_E).normalize(), _o.copy(_c).sub(_E).normalize());
}

// Ohjataan ensin olkavartta ja vasta sitten kyynärvartta. Kämmen seuraa
// kyynärvartta myös palautuksessa, kun sormet kääntyvät kohti menosuuntaa.
const _basis = new THREE.Matrix4(), _roll = new THREE.Matrix4();
const _U = new THREE.Vector3(0, 1, 0), _F = new THREE.Vector3(), _side = new THREE.Vector3();
const _hip = new THREE.Vector3(), _pole = new THREE.Vector3();
const _armAxis = new THREE.Vector3(1, 0, 0);
const RAD = Math.PI / 180;

function aim(bone, end, direction) {
  bone.getWorldPosition(_S);
  end.getWorldPosition(_E);
  rotateWorld(bone, _v.subVectors(_E, _S).normalize(), direction);
}

function swimArm(rp, s, frame, k, t) {
  const B = rp.runBones, rig = rp.swRig, sign = s ? -1 : 1;
  const up = B[6+s*2], lo = B[7+s*2], hand = rig.hands[s];
  const wave = t * 3.4 + s * Math.PI;
  rig.turn(s ? rp.shR : rp.shL, sign * mix(-.14, sample(ARM, frame, 6), k), 0, 0, 1);
  _d.copy(_F).multiplyScalar(mix(.08 + .18*Math.sin(wave), sample(ARM, frame, 1), k))
    .addScaledVector(_side, mix(.85, sample(ARM, frame, 2), k))
    .addScaledVector(_U, mix(-.46, sample(ARM, frame, 3), k)).normalize();
  aim(up, lo, _d);

  // Ranteen sivusuunta kyynärpäästä ja kyynärvarren todellisesta pituudesta.
  const width = lo.getWorldPosition(_E).sub(_hip).dot(_side);
  const tilt = mix(-.24 + .13*Math.cos(wave), sample(ARM, frame, 4) * RAD, k);
  const across = (sample(ARM, frame, 5) - width) / rig.forearms[s];
  const side = THREE.MathUtils.clamp(mix(-.15 + .35*Math.sin(2*wave), across, k), -.88, .88);
  const reach = Math.sqrt(1 - side * side);
  _d.copy(_F).multiplyScalar(reach * Math.cos(tilt)).addScaledVector(_side, side)
    .addScaledVector(_U, reach * Math.sin(tilt));
  aim(lo, hand, _d);

  // Lähestyessä keskilinjaa peukalot tulevat vierekkäin. Salli vain pieni
  // poikkeama kyynärvarren jatkeesta, muu liike tulee kyynärpäästä.
  const wrist = hand.getWorldPosition(_W).sub(_hip).dot(_side);
  const limit = Math.max(0, (wrist - .058) / .22);
  _d.addScaledVector(_side, THREE.MathUtils.clamp(-limit - side, 0, .20)).normalize();
  _d.multiplyScalar(sign);
  _c.crossVectors(_d, _U).normalize();
  _b.crossVectors(_c, _d);
  _basis.makeBasis(_d, _b, _c).multiply(_roll.makeRotationX(-sample(ARM, frame, 7) * RAD * k));
  lo.getWorldQuaternion(_pq);
  hand.quaternion.setFromRotationMatrix(_basis).multiply(rig.palms[s]).premultiply(_pq.invert());

  // Mallin käsivarren pituusakseli on paikallinen X. Jaa kämmenen kierto
  // koko käsivarrelle, jotta iho ei kuroudu ranteesta. Vastakierto lapsiluussa
  // säilyttää kyynärpään, ranteen ja sormien sijainnit.
  _q.copy(hand.quaternion).multiply(rig.handBindInv[s]);
  const roll = 2 * Math.atan2(_q.w < 0 ? -_q.x : _q.x, Math.abs(_q.w));
  _q.setFromAxisAngle(_armAxis, .42 * roll);
  up.quaternion.multiply(_q);
  lo.quaternion.premultiply(_q.invert());
  _q.setFromAxisAngle(_armAxis, .74 * roll);
  lo.quaternion.multiply(_q);
  hand.quaternion.premultiply(_q.invert());
  rig.forearmTwist[s].rotateX(.16 * roll);
}

export function swimLimbs(rp, facing, w) {
  const B = rp.runBones, rig = rp.swRig, k = rp.swPose || 0, ph = (rp.swCycle || 0) * FRAMES, t = rp.swT || 0;
  // Katkaise kävelyklipin lantion kierto ja koko käsiketjun heiluri.
  rig.hip.copy(rp.hip.position);
  rig.root.position.lerp(rig.rootPos, w);
  rp.hip.position.copy(rp.hipMean);
  for (const { bone, bind, saved } of rig.pose) {
    saved.copy(bone.quaternion);
    bone.quaternion.copy(bind);
  }
  rp.model.updateMatrixWorld(true);
  _F.set(Math.sin(facing), 0, Math.cos(facing));
  rp.hip.getWorldPosition(_hip);
  const lean = sample(BODY, ph, 3) * k, look = sample(BODY, ph, 4) * k;
  rig.turn(rp.sp2, -lean * .45);
  rig.turn(rp.sp3, -lean * .55);
  rig.turn(rp.neck, -look * .55);
  rig.turn(rp.head, -look * .45);

  for (let s = 0; s < 2; s++) {
    const sign = s ? -1 : 1;
    _side.set(_F.z * sign, 0, -_F.x * sign);
    // Kädet ovat samassa vedossa, toinen hakee otteen hiukan edellä.
    swimArm(rp, s, (ph + FRAMES + sign * .32) % FRAMES, k, t);

    const th = B[s*3], sn = B[s*3+1], ft = B[s*3+2];
    const eb = t * 4.2 + s * Math.PI, L = rig.lengths[s];
    th.getWorldPosition(_T);
    _T.addScaledVector(_F, L * mix(.12 + .16*Math.cos(eb), sample(LEG, ph, 1), k))
      .addScaledVector(_side, L * mix(.32 + .08*Math.sin(eb), sample(LEG, ph, 2), k))
      .addScaledVector(_U, L * mix(-.78 + .10*Math.sin(eb), sample(LEG, ph, 3), k));
    _pole.copy(_side).multiplyScalar(mix(.6, sample(LEG, ph, 5), k)).addScaledVector(_U, -k).addScaledVector(_F, .9*(1-k));
    ik2(th, sn, ft, _T, _pole);
    // Jalkaterä seuraa säärtä koko potkun ajan. Päkiä kääntyy ulos
    // säären mukana polven koukistuessa. Nilkka vain koukistuu ja ojentuu.
    const { shin, hinge } = rig.ankles[s];
    const flex = sample(LEG, ph, 4);
    sn.rotateOnAxis(shin, -sign * 8 * RAD * flex * k);
    _q.setFromAxisAngle(hinge, (48 - 64 * flex) * RAD * k);
    ft.quaternion.premultiply(_q);
  }
  rp.hip.position.lerp(rig.hip, 1-w);
  for (const { bone, saved } of rig.pose) bone.quaternion.slerp(saved, 1-w);
}

// Kasvojen pyyhkäisy (vedestä noustessa): vapaa kämmen viedään IK:lla kasvojen eteen ja vedetään otsalta leualle.
// sw = pyyhkäisyn edistyminen 0-1, w = paino. Käytetään samaa IK:ta kuin uinnissa, joten käsi osuu kasvoille
// hahmon asennosta riippumatta (ennen nivelkulmat arvattiin ja käsi pyyhki ilmaa kasvojen sivulla).
const _H = new THREE.Vector3(), _R = new THREE.Vector3(), _Lp = new THREE.Vector3();
export function wipeFace(rp, facing, w, sw, k = 1) {   // k: 1 = oikea, 0 = vasen käsi
  if (w < 0.01) return;
  const B = rp.runBones, up = B[6 + 2 * k], lo = B[7 + 2 * k];
  rp.swHand ||= ['_hand_l', '_hand_r'].map((n) => { let r = null; rp.model.traverse((o) => { if (!r && o.isBone && o.name.endsWith(n)) r = o; }); return r; });
  if (!rp.wfHead) rp.model.traverse((o) => { if (!rp.wfHead && o.isBone && /_head$/.test(o.name)) rp.wfHead = o; });
  const hand = rp.swHand[k], head = rp.wfHead;
  if (!up || !lo || !hand || !head) return;
  const s0 = up.quaternion.clone(), s1 = lo.quaternion.clone(), s2 = hand.quaternion.clone();
  head.getWorldPosition(_H); up.getWorldPosition(_R); B[8 - 2 * k].getWorldPosition(_Lp);
  const F = new THREE.Vector3(Math.sin(facing), 0, Math.cos(facing)), U = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3().subVectors(_R, _Lp).setY(0).normalize();          // käden puolelle
  // ranne kasvojen alla ja edessä (kämmen ja sormet kasvoilla); kulkee otsalta leualle ja hieman sivulle
  _T.copy(_H).addScaledVector(F, 0.16).addScaledVector(side, 0.035 - 0.05 * sw).addScaledVector(U, 0.0 - 0.13 * sw);
  // nosto ja lasku: kohde kulkee käden nykyisestä paikasta kasvoille (ei kiertojen sekoitusta, joka heilautti käden ensin
  // eteen ilmaan); sekoituspaino nousee nopeasti täyteen
  hand.getWorldPosition(_W);
  const e = w * w * (3 - 2 * w);
  _T.lerpVectors(_W.addScaledVector(F, 0.12 * Math.sin(e * Math.PI)), _T, e);
  const pole = new THREE.Vector3().copy(side).multiplyScalar(0.7).addScaledVector(U, -1).addScaledVector(F, 0.15);
  ik2(up, lo, hand, _T.clone(), pole);
  w = Math.min(1, w * 5);
  // kämmen kohti kasvoja: sormet ylös ja hieman sisään
  hand.getWorldPosition(_W);
  const fingers = new THREE.Vector3().copy(U).multiplyScalar(0.9).addScaledVector(side, -0.35).addScaledVector(F, -0.15).normalize();
  const tip = (rp.wfTip ||= [])[k] ||= hand.children.find((c) => c.isBone) || null;
  if (tip) { tip.getWorldPosition(_E); rotateWorld(hand, _v.copy(_E).sub(_W).normalize(), fingers); }
  for (const [b, s] of [[up, s0], [lo, s1], [hand, s2]]) { const r = b.quaternion.clone(); b.quaternion.copy(s).slerp(r, w); }
  up.updateMatrixWorld(true);
}
