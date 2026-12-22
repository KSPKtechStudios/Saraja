// Lähitaistelu ilman työkalua: nyrkkeilyasento, nopeat suorat lyönnit (käsi arvotaan joka iskulle) ja
// suojaus (kyynärvarret pystyssä rinnakkain kasvojen edessä, ryhti pystyssä).
// Kädet viedään kohteisiinsa kahden luun käänteiskinematiikalla (armIK) hartioiden suhteen, joten
// nyrkit ovat oikeasti leuan edessä ja lyönti ojentuu suoraan eteen, eivätkä asennot riipu arvatuista nivelkulmista.
import * as THREE from 'three';

export const PUNCH_T = 0.44;    // yhden lyönnin kesto (s): isku, hetken pito ja rauhallisempi palautus
export const PUNCH_HIT = 0.15;  // osumahetki: käsi lähes suorana
export const PUNCH_RATE = 0.85; // lyönnin toistonopeus: koko liike (isku, pito ja palautus) noin 15 % hitaammin

const _H = new THREE.Vector3(), _SL = new THREE.Vector3(), _SR = new THREE.Vector3(), _T = new THREE.Vector3();
const _F = new THREE.Vector3(), _U = new THREE.Vector3(0, 1, 0), _side = new THREE.Vector3(), _pole = new THREE.Vector3();
const ss = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

// Lyönnin ojennus 0-1 ajan mukaan: nopea suora ulos, hetki ojennettuna, palautus suojaan
export function punchExt(t) {
  if (t < 0) return 0;
  if (t < PUNCH_HIT) return ss(t / PUNCH_HIT) ** 0.8;
  if (t < PUNCH_HIT + 0.05) return 1;
  return 1 - ss((t - PUNCH_HIT - 0.05) / (PUNCH_T - PUNCH_HIT - 0.05));
}

export function bones(rp) {
  if (!rp.fHand) {
    const f = (n) => { let r = null; rp.model.traverse((o) => { if (!r && o.isBone && o.name.endsWith(n)) r = o; }); return r; };
    rp.fHand = [f('_hand_l'), f('_hand_r')];
    rp.fHead = f('_head');
    // sormiketjut nyrkkiä varten: [01, 02, 03] kullekin sormelle, peukalo erikseen
    rp.fFing = ['l', 'r'].map((sd) => ['index', 'middle', 'ring', 'pinky', 'thumb'].map((n) => [1, 2, 3].map((i) => f(`_${n}_0${i}_${sd}`))));
  }
  return rp.fHand[0] && rp.fHand[1] && rp.fHead;
}

// Vartalo ennen käsiä: lyönnissä ylävartalo kiertyy lyövän käden mukana (oikea suora enemmän), suojassa selkä
// köyristyy ja leuka painuu. rot(bone, ang, ax, ay, az) = player.js:n rotateBoneAboutSide hahmon juuren suhteen.
// Vartalon voimankäyttö lyönnissä (0 = asento, 1 = täysi kierto iskuun): ensin pieni vastakierto (vauhdinotto),
// sitten kierto iskuun hieman ennen kättä, pito osuman yli ja palautuksessa pieni ylijousto ennen asentoa.
export function punchDrive(t) {
  if (t < 0) return 0;
  if (t < 0.06) return -0.28 * ss(t / 0.06);
  if (t < 0.16) return -0.28 + 1.28 * ss((t - 0.06) / 0.1);
  if (t < 0.22) return 1;
  if (t < 0.37) return 1 - 1.14 * ss((t - 0.22) / 0.15);
  return -0.14 * (1 - ss((t - 0.37) / (PUNCH_T - 0.37)));
}

export function fightBody(rp, rot, guardW, blockW, punch, t) {
  const e = punch ? punchExt(punch.t) : 0, d = punch ? punchDrive(punch.t) : 0, sgn = punch ? (punch.side ? -1 : 1) : 0;   // side 1 = oikea käsi
  const tw = d * sgn * 0.62;
  const lean = 0.17 * Math.max(0, d) - 0.03 * Math.min(0, d);   // nojaus iskuun, vauhdinotossa hieman taakse
  // suojassa ryhti pysyy pystyssä (vain hento nojaus eteen ja leuka hieman alas): kädet tuodaan eteen, ei kyyristytä
  if (rp.sp2) { rot(rp.sp2, tw * 0.45, 0, 1, 0); rot(rp.sp2, 0.08 * guardW + 0.13 * blockW + lean); rp.sp2.updateMatrixWorld(true); }
  // hengitys (rp.fBreath, player.js): sisäänhengityksessä rinta nousee ja hartiat kohoavat; kädet seuraavat hartioita
  const fw = Math.max(guardW, blockW), br = (rp.fBreath || 0) * fw;
  if (rp.sp3) { rot(rp.sp3, tw * 0.55, 0, 1, 0); rot(rp.sp3, -0.065 * br + 0.05 * Math.max(0, d)); rp.sp3.updateMatrixWorld(true); }
  if (rp.shL) { rot(rp.shL, 0.11 * br, 0, 0, 1); rp.shL.updateMatrixWorld(true); }
  if (rp.shR) { rot(rp.shR, -0.11 * br, 0, 0, 1); rp.shR.updateMatrixWorld(true); }
  // lyövä olkapää työntyy eteen (solisluu pystyakselin ympäri); kiertosuunta mitataan kerran: kumpi vie olkavarren eteen
  if (punch && d > 0) {
    const sh = punch.side ? rp.shR : rp.shL, up = rp.runBones[punch.side ? 8 : 6];
    if (sh && up) {
      if (rp.protSign == null || rp.protSign[punch.side] == null) {
        rp.protSign = rp.protSign || [];
        const q = sh.quaternion.clone(), a = up.getWorldPosition(new THREE.Vector3());
        rot(sh, 0.2, 0, 1, 0); sh.updateMatrixWorld(true);
        const b = up.getWorldPosition(new THREE.Vector3()), f = new THREE.Vector3(Math.sin(rp.fFacing || 0), 0, Math.cos(rp.fFacing || 0));
        rp.protSign[punch.side] = b.sub(a).dot(f) >= 0 ? 1 : -1;
        sh.quaternion.copy(q); sh.updateMatrixWorld(true);
      }
      rot(sh, 0.24 * d * rp.protSign[punch.side], 0, 1, 0); sh.updateMatrixWorld(true);
    }
  }
  if (rp.neck) {
    // katse pysyy eteenpäin (kumoaa lyönnin kierron ja nojauksen)
    rot(rp.neck, -tw * 0.8, 0, 1, 0);
    rot(rp.neck, 0.12 * guardW * (1 - blockW) + 0.06 * blockW - 0.08 * e - 0.12 * Math.max(0, d) + 0.045 * br); rp.neck.updateMatrixWorld(true);
  }
}

// Kaksiluinen IK, jossa olkavarren kierto on määrätty: lähtö aina perusasennosta (ei periydy kävelyn heilahduksesta),
// kyynärpää paikalleen napasuunnan mukaan, sitten olkavartta kierretään oman akselinsa ympäri niin, että kyynärnivelen
// sarana (olkavarren paikallinen -Z, mitattu perusasennosta molemmille käsille) on taivutustason normaalin suuntainen.
// Näin kyynärpää taipuu vain luonnolliseen suuntaansa eikä olkapää tai kyynärvarsi vääntyile.
const _S = new THREE.Vector3(), _E = new THREE.Vector3(), _W = new THREE.Vector3(), _d = new THREE.Vector3(), _bn = new THREE.Vector3();
const _n = new THREE.Vector3(), _h = new THREE.Vector3(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
const _rq = new THREE.Quaternion(), _pw = new THREE.Quaternion(), _pwi = new THREE.Quaternion(), _wq = new THREE.Quaternion();
const HINGE = new THREE.Vector3(0, 0, -1);
// Olkavarren kierron jako: IK kiertää olkavartta oman akselinsa (paikallinen X) ympäri, ja koko kierto
// kohdistui olkapään juuren ihoon (kiertoluu on vasta olkavarren puolivälissä), jolloin olkapää ja kainalo
// kiertyivät ohueksi kuin karkkipaperi. Osa kierrosta (k) siirretään pois olkavarresta ja annetaan takaisin
// lapsiluille (kiertoluu ja kyynärvarsi): kyynärvarren ja käden asento maailmassa ei muutu, mutta olkapään juuri
// kiertyy vain osan. Kierto mitataan perusasennosta (runBase).
const _tq = new THREE.Quaternion(), _tc = new THREE.Quaternion(), _X = new THREE.Vector3(1, 0, 0);
export function twistSplit(rp, w, k = 0.7) {
  if (w < 0.01) return;
  if (!rp.uaTw) { const f = (n) => { let b = null; rp.model.traverse((o) => { if (!b && o.isBone && o.name.endsWith(n)) b = o; }); return b; }; rp.uaTw = [f('_upperarm_twist_l'), f('_upperarm_twist_r')]; }
  for (const h of [0, 1]) {
    const up = rp.runBones[h ? 8 : 6], lo = rp.runBones[h ? 9 : 7], tw = rp.uaTw[h], base = rp.runBase[h ? 8 : 6];
    if (!up || !lo || !base) continue;
    _tq.copy(base).invert().multiply(up.quaternion);
    if (_tq.w < 0) { _tq.x = -_tq.x; _tq.y = -_tq.y; _tq.z = -_tq.z; _tq.w = -_tq.w; }
    // kierto ±180° kohdalla kulma hyppää puolelta toiselle: jako häivytetään pois rajan läheltä, ettei käsi pyörähdä kuvassa
    const th = 2 * Math.atan2(_tq.x, _tq.w), m = Math.min(1, Math.max(0, (Math.PI - Math.abs(th)) / 0.9));
    const a = -k * w * th * m * m * (3 - 2 * m);
    up.quaternion.multiply(_tc.setFromAxisAngle(_X, a));
    _tc.setFromAxisAngle(_X, -a);
    lo.quaternion.premultiply(_tc);
    if (tw) tw.quaternion.premultiply(_tc);
    up.updateMatrixWorld(true);
  }
}

// Solisluu mukaan: kun käsi nousee pään korkeudelle, olkapää kohoaa, ja kun käsi ojentuu eteen, olkapää työntyy eteen.
// Ilman tätä hartian iho venyi ja painui kasaan. Kiertosuunnat mitataan kerran (kumpi vie olkavarren ylös / eteen).
// Kutsutaan ennen käden IK:ta, joten IK huomioi uuden olkapään paikan.
export function clavicle(rp, h, F, lift, fwd) {
  const sh = h ? rp.shR : rp.shL, up = rp.runBones[h ? 8 : 6];
  if (!sh || !up || (lift < 0.01 && fwd < 0.01)) return;
  rp.clavSign = rp.clavSign || [];
  if (!rp.clavSign[h]) {
    const q = sh.quaternion.clone(), a = up.getWorldPosition(new THREE.Vector3());
    rotW(sh, _tq.setFromAxisAngle(F.FB, 0.2)); const b = up.getWorldPosition(new THREE.Vector3()).sub(a);
    sh.quaternion.copy(q); sh.updateMatrixWorld(true);
    rotW(sh, _tq.setFromAxisAngle(F.U, 0.2)); const c = up.getWorldPosition(new THREE.Vector3()).sub(a);
    sh.quaternion.copy(q); sh.updateMatrixWorld(true);
    rp.clavSign[h] = [b.dot(F.U) >= 0 ? 1 : -1, c.dot(F.FB) >= 0 ? 1 : -1];
  }
  const [se, sp] = rp.clavSign[h];
  if (lift > 0.01) rotW(sh, _tq.setFromAxisAngle(F.FB, se * 0.75 * lift));
  if (fwd > 0.01) rotW(sh, _tq.setFromAxisAngle(F.U, sp * 0.35 * fwd));
}

export function rotW(bone, q) {
  bone.parent.getWorldQuaternion(_pw); _pwi.copy(_pw).invert();
  bone.quaternion.premultiply(_pwi.multiply(q).multiply(_pw));
  bone.updateMatrixWorld(true);
}
export function armIK(up, lo, hand, target, pole) {
  up.getWorldPosition(_S); lo.getWorldPosition(_E); hand.getWorldPosition(_W);
  const la = _S.distanceTo(_E), lb = _E.distanceTo(_W);
  _d.copy(target).sub(_S);
  const dist = Math.min(Math.max(_d.length(), Math.abs(la - lb) + 0.02), (la + lb) * 0.998); _d.normalize();
  const cosA = (la * la + dist * dist - lb * lb) / (2 * la * dist), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  _bn.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_bn.lengthSq() < 1e-8) _bn.set(0, -1, 0); _bn.normalize();
  // olkavarsi kyynärpään suuntaan
  _v2.copy(_d).multiplyScalar(cosA).addScaledVector(_bn, sinA).normalize();
  _v1.copy(_E).sub(_S).normalize();
  rotW(up, _rq.setFromUnitVectors(_v1, _v2));
  // kierto olkavarren ympäri: sarana -> taivutustason normaali (cross(bn, d) = cross(olkavarsi, kyynärvarsi))
  _n.crossVectors(_bn, _d).normalize();
  up.getWorldQuaternion(_wq); _h.copy(HINGE).applyQuaternion(_wq);
  _h.addScaledVector(_v2, -_h.dot(_v2)).normalize(); _n.addScaledVector(_v2, -_n.dot(_v2)).normalize();
  const ang = Math.atan2(_v1.crossVectors(_h, _n).dot(_v2), _h.dot(_n));
  rotW(up, _rq.setFromAxisAngle(_v2, ang));
  // kyynärvarsi ranteen kohteeseen
  lo.getWorldPosition(_E); hand.getWorldPosition(_W);
  _v1.copy(_W).sub(_E).normalize();
  _v2.copy(_S).addScaledVector(_d, dist).sub(_E).normalize();
  rotW(lo, _rq.setFromUnitVectors(_v1, _v2));
}

// Kädet: guardW = nyrkkeilyasento, blockW = suojaus, punch = { t, side }. Kohteet hartioiden keskipisteen M ja vartalon
// suuntien (sivu, eteen) suhteen, korkeus pään korkeudesta (pään luu ~0,18 m hartioiden yläpuolella).
export function fightArms(rp, facing, guardW, blockW, punch, t, flinch) {
  const w = Math.max(guardW, blockW, punch ? 1 : 0);
  if (w < 0.01 || !bones(rp)) return;
  const B = rp.runBones, arms = [[B[6], B[7], rp.fHand[0]], [B[8], B[9], rp.fHand[1]]];
  if (!B[6] || !B[7] || !B[8] || !B[9]) return;
  const save = arms.map((a) => a.map((b) => b.quaternion.clone()));
  for (const i of [6, 7, 8, 9]) B[i].quaternion.copy(rp.runBase[i]);
  B[6].parent.updateMatrixWorld(true); B[8].parent.updateMatrixWorld(true);
  B[6].getWorldPosition(_SL); B[8].getWorldPosition(_SR);
  const M = new THREE.Vector3().addVectors(_SL, _SR).multiplyScalar(0.5);
  const sideR = new THREE.Vector3().subVectors(_SR, _SL).setY(0).normalize();
  _F.set(Math.sin(facing), 0, Math.cos(facing));                       // lyönnin suunta (kamera)
  const FB = new THREE.Vector3().crossVectors(sideR, _U);                // vartalon eteen
  if (FB.dot(_F) < 0) FB.negate();
  const ext = punch ? punchExt(punch.t) : 0;
  for (let s = 0; s < 2; s++) {
    const [up, lo, hand] = arms[s];
    const sg = s ? 1 : -1;                                   // -1 vasen, +1 oikea
    _side.copy(sideR).multiplyScalar(sg);
    const sh = s ? _SR : _SL;
    // nyrkkeilyasento: ranteet leuan alla edessä, vasen edempänä; kyynärpäät alas ja hieman ulos
    const G = new THREE.Vector3().copy(M).addScaledVector(FB, s ? 0.24 : 0.3).addScaledVector(_side, 0.12).addScaledVector(_U, 0.03);
    const GP = new THREE.Vector3().copy(_U).multiplyScalar(-1).addScaledVector(_side, 0.35).addScaledVector(FB, 0.15);
    // suojaus: kyynärvarret pystyssä rinnakkain kasvojen edessä, kyynärpäät rinnan edessä, nyrkit otsalla.
    // Säpsähdys painaa käsiä kasvoja vasten ja hieman ylös.
    const E = new THREE.Vector3().copy(M).addScaledVector(FB, 0.25 - 0.02 * flinch).addScaledVector(_side, 0.085).addScaledVector(_U, -0.16);
    const K = new THREE.Vector3().copy(E).addScaledVector(_U, 0.25).addScaledVector(FB, 0.05).addScaledVector(_side, -0.005);
    K.addScaledVector(_U, 0.03 * flinch);
    const KP = new THREE.Vector3().subVectors(E, sh).normalize();
    _T.copy(G).lerp(K, blockW);
    _pole.copy(GP).lerp(KP, blockW);
    let wa = Math.max(guardW, blockW);
    if (punch && punch.side === s) {
      // suora: nyrkki olkapäästä suoraan kameran suuntaan leuan korkeudelle, kyynärpää ulos-alas
      const reach = (up.getWorldPosition(_v1).distanceTo(lo.getWorldPosition(_v2)) + lo.getWorldPosition(_v2).distanceTo(hand.getWorldPosition(_v1))) * 1.05;
      const P = new THREE.Vector3().copy(sh).addScaledVector(_F, reach).addScaledVector(_side, -0.1 - 0.06 * s).addScaledVector(_U, 0.05);
      _T.lerp(P, ext);
      _pole.lerp(new THREE.Vector3().copy(_side).addScaledVector(_U, -0.8), ext);
      wa = Math.max(wa, Math.min(1, ext * 1.5));   // levosta lyötäessä käsi ei hyppää ensin asentoon
    }
    armIK(up, lo, hand, _T, _pole);
    // nyrkki suoraan kyynärvarren jatkeena (ei velttona roikkuvaa eikä taaksepäin taittunutta rannetta)
    hand.quaternion.copy(save[s][2]);
    hand.updateMatrixWorld(true);
    if (rp.fFing?.[s]?.[1]?.[0]) {
      lo.getWorldPosition(_a); hand.getWorldPosition(_b); rp.fFing[s][1][0].getWorldPosition(_v1);
      _v2.copy(_b).sub(_a).normalize(); _v1.sub(_b).normalize();
      rotW(hand, _rq.setFromUnitVectors(_v1, _v2));
    }
    const k = Math.min(1, wa * w / Math.max(w, 1e-3));
    arms[s].forEach((b, i) => { const r = b.quaternion.clone(); b.quaternion.copy(save[s][i]).slerp(r, k); });
    up.updateMatrixWorld(true);
  }
}

// Nyrkki: sormet koukkuun rystyslinjan (etusormen tyvestä pikkusormen tyveen) ympäri, peukalo sormien päälle.
// Sekoittimen ulkopuoliset sormiluut eivät nollaudu joka kuvassa, joten edellisen kuvan käännös perutaan ensin
// (jos luu on yhä siinä asennossa, johon se jätettiin), ettei käyristys kasaannu.
const _q = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _ax = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
const CURL = [1.35, 1.6, 1.1], TCURL = [0.25, 0.7, 0.8];
export function fists(rp, wIn) {
  const W2 = Array.isArray(wIn) ? wIn : [wIn, wIn], wm = Math.max(W2[0], W2[1]);
  if (!rp.fFing) { if (wm < 0.01 || !bones(rp)) return; }
  const S = rp.fFistSave || (rp.fFistSave = new Map());
  for (const [b, v] of S) if (b.quaternion.equals(v.post)) b.quaternion.copy(v.pre);
  if (wm < 0.01) { S.clear(); return; }
  for (let h = 0; h < 2; h++) {
    const w = W2[h];
    if (w < 0.01) continue;
    const F = rp.fFing[h], hand = rp.fHand[h];
    if (!F[0][0] || !F[3][0]) continue;
    hand.updateMatrixWorld(true);
    F[0][0].getWorldPosition(_a); F[3][0].getWorldPosition(_b);
    const line = new THREE.Vector3().subVectors(_b, _a).normalize();
    for (let fi = 0; fi < 5; fi++) {
      const chain = F[fi], thumb = fi === 4;
      for (let i = 0; i < 3; i++) {
        const bn = chain[i]; if (!bn) continue;
        if (!S.has(bn)) S.set(bn, { pre: new THREE.Quaternion(), post: new THREE.Quaternion() });
        const sv = S.get(bn); sv.pre.copy(bn.quaternion);
        _ax.copy(line).multiplyScalar(h ? -1 : 1);
        if (thumb) { chain[0].parent.getWorldPosition(_a); F[1][0].getWorldPosition(_b); _ax.subVectors(_b, _a).normalize().multiplyScalar(h ? -1 : 1); }
        bn.parent.getWorldQuaternion(_qp).invert();
        _ax.applyQuaternion(_qp).normalize();
        _q.setFromAxisAngle(_ax, (thumb ? TCURL[i] : CURL[i]) * w);
        bn.quaternion.premultiply(_q);
        bn.updateMatrixWorld(true);
        sv.post.copy(bn.quaternion);
      }
    }
  }
}

// Vartalon kehys: hartioiden keskipiste M, sivu (vasemmasta oikeaan, vaakataso), eteen (katseen puolelle), ylös
export function bodyFrame(rp, facing) {
  const B = rp.runBones, L = B[6].getWorldPosition(new THREE.Vector3()), R = B[8].getWorldPosition(new THREE.Vector3());
  const M = new THREE.Vector3().addVectors(L, R).multiplyScalar(0.5);
  const side = new THREE.Vector3().subVectors(R, L).setY(0).normalize();
  const U = new THREE.Vector3(0, 1, 0), FB = new THREE.Vector3().crossVectors(side, U);
  if (FB.dot(new THREE.Vector3(Math.sin(facing), 0, Math.cos(facing))) < 0) FB.negate();
  return { M, side, FB, U };
}

// ---------- Esineen kanto (soihtu, nuija) ----------
// Kantava käsi ohjataan IK:lla, mutta se ei ole jäykkä: animaation oma käsivarren heilahdus (kävely, juoksu, hyppy,
// alastulo) mitataan ennen ohjausta ja siirtyy pehmeän jousen kautta kantoasentoon. Raskas esine seuraa siis kehoa
// hieman jäljessä, ja varren pää jää heilahduksesta jälkeen.
// Kutsutaan ennen heilautusta ja kantoa. rp.carry = { f: eteen (+) / taakse, u: ylös, vf, vu, hand: ranteen perusasento }.
const _cF = new THREE.Vector3(), _cS = new THREE.Vector3();
function carryFrame(rp, facing) {
  const B = rp.runBones;
  B[6].getWorldPosition(_SL); B[8].getWorldPosition(_SR);
  _cS.subVectors(_SR, _SL).setY(0).normalize();
  _cF.crossVectors(_cS, _U);
  _F.set(Math.sin(facing), 0, Math.cos(facing));
  if (_cF.dot(_F) < 0) _cF.negate();
}
export function carrySway(rp, facing, dt) {
  if (!bones(rp) || !rp.runBones[6] || !rp.runBones[8] || !rp.runBones[9]) return;
  carryFrame(rp, facing);
  const C = rp.carry ||= { f: 0, u: 0, vf: 0, vu: 0, hand: new THREE.Quaternion() };
  rp.runBones[9].getWorldPosition(_v1).sub(_SR).normalize();
  const tf = Math.max(-1, Math.min(1, _v1.dot(_cF))), tu = Math.min(1.3, 1 + _v1.y);
  for (let n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n; n > 0; n--) {   // lyhyet askeleet: vakaa hitaallakin koneella
    C.vf += ((tf - C.f) * 380 - C.vf * 27) * h; C.f += C.vf * h;
    C.vu += ((tu - C.u) * 260 - C.vu * 21) * h; C.u += C.vu * h;
  }
  C.hand.copy(rp.fHand[1].quaternion); C.dt = dt;
}

// Asennot vartalon suunnissa [eteen, oikealle, ylös]: olka = olkavarren suunta, kyyn = kyynärvarren suunta, varsi = esineen
// varren suunta. Kun käsi heilahtaa eteen, kyynärpää nousee eteen ja kyynärvarsi koukistuu, kuten juoksussa muutenkin.
// Soihtu: nyrkki olan edessä leuan korkeudella, varsi pystyssä pään sivulla.
export function torchPose(C) {
  return { olka: [0.45 + 0.5 * C.f, 0.32, -0.83 + 0.4 * C.u], kyyn: [0.72 + 0.1 * C.f, -0.08, 0.69 + 0.3 * C.f + 0.15 * C.u], varsi: [0.1 - 0.03 * C.vf, 0.04 * C.f, 1] };
}
// Nuija: rauhassa ja kävellessä painava pää lepää oikealla olalla. Juostessa, hypätessä ja hiipiessä (low = 1) nuija on
// irti olalta käden varassa, varsi viistosti eteen ja ylös, ja käsi pumppaa vauhtia.
export function clubPose(C, low, block = 0) {
  const s = Math.max(-0.35, Math.min(0.35, C.f));
  const A = { olka: [0.3 + 0.25 * s, 0.24, -0.92], kyyn: [0.42 + 0.2 * s, -0.22, 0.88], varsi: [-0.85, -0.06, 0.52 + 0.12 * s] };
  const B = { olka: [0.05 + 0.75 * C.f, 0.34, -0.92 + 0.3 * C.u], kyyn: [0.86, 0.04, 0.32 + 0.45 * C.f + 0.15 * C.u], varsi: [0.42 - 0.03 * C.vf, 0.3, 0.85] };
  // suojassa nuija on vinosti kasvojen edessä iskua vastaanottamassa
  const D = { olka: [0.62, 0.3, -0.62], kyyn: [0.72, -0.1, 0.62], varsi: [0.3, -0.72, 0.62] };
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), P = {};
  for (const k in A) P[k] = mix(mix(A[k], B[k], low), D[k], block);
  P.lepo = (1 - low) * (1 - block); P.A = A;
  return P;
}

// Olan iho: hartian ja niskan sivun verteksit, joihin olalla lepäävä varsi voi nojata (haetaan kerran).
function shoulderSkin(rp) {
  if (rp.olka) return rp.olka;
  const out = [], v = new THREE.Vector3(), S = rp.runBones[8].getWorldPosition(new THREE.Vector3());
  rp.model.traverse((m) => {
    if (!m.isSkinnedMesh) return;
    const { skinIndex: SI, skinWeight: SW, position } = m.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld);
      if (v.distanceTo(S) > 0.24 || v.y < S.y - 0.05) continue;
      let w = 0;
      for (let k = 0; k < 4; k++) if (/lowerarm|hand|index|middle|ring|pinky|thumb|head|jaw|eye/.test(m.skeleton.bones[SI.getComponent(i, k)].name)) w += SW.getComponent(i, k);
      if (w < 0.2) out.push([m, i]);
    }
  });
  return rp.olka = out;
}
// Pienin rako varren pinnan ja olan ihon välillä (m, - = sisällä)
const _im = new THREE.Matrix4(), _sv = new THREE.Vector3();
function restGap(rp, tool) {
  tool.updateWorldMatrix(true, false);
  const s = tool.getWorldScale(_sv).x; _im.copy(tool.matrixWorld).invert();
  let g = 1;
  for (const [m, i] of shoulderSkin(rp)) {
    m.getVertexPosition(i, _sv).applyMatrix4(m.matrixWorld).applyMatrix4(_im);
    if (_sv.y > 0.03 && _sv.y < 0.5) g = Math.min(g, Math.hypot(_sv.x, _sv.z) - tool.userData.radius(_sv.y));
  }
  return g * s;
}

// Vie oikean käden kantoasentoon. P.lepo (0-1): varsi lasketaan olan ihoa vasten. w = paino (0-1), tool = kädessä oleva malli (varsi +Y), P = asento.
export function carryArm(rp, facing, w, tool, P) {
  if (w < 0.01 || !bones(rp) || !rp.carry) return;
  const B = rp.runBones, up = B[8], lo = B[9], hand = rp.fHand[1];
  if (!up || !lo || !hand || !B[6]) return;
  const save = [up, lo, hand].map((b) => b.quaternion.clone());
  up.quaternion.copy(rp.runBase[8]); lo.quaternion.copy(rp.runBase[9]);
  up.parent.updateMatrixWorld(true);
  carryFrame(rp, facing);
  const dir = (a) => new THREE.Vector3().addScaledVector(_cF, a[0]).addScaledVector(_cS, a[1]).addScaledVector(_U, a[2]).normalize();
  const la = up.getWorldPosition(_v1).distanceTo(lo.getWorldPosition(_v2)), lb = _v2.distanceTo(hand.getWorldPosition(_v1));
  const S0 = _SR.clone(), target = (Q) => S0.clone().addScaledVector(dir(Q.olka), la).addScaledVector(dir(Q.kyyn), lb);
  const start = [up.quaternion.clone(), lo.quaternion.clone()];
  const solve = (Q, T) => {
    const pole = dir(Q.olka).addScaledVector(_cF, -0.3);
    up.quaternion.copy(start[0]); lo.quaternion.copy(start[1]); up.updateMatrixWorld(true);
    armIK(up, lo, hand, T, pole);
    hand.quaternion.copy(rp.carry.hand); hand.updateMatrixWorld(true);
    if (tool) {
      const want = dir(Q.varsi);
      // 1) kyynärvarren kierto (pronaatio) oman akselinsa ympäri: varsi niin lähelle tavoitetta kuin kierrolla pääsee
      lo.getWorldPosition(_SL); hand.getWorldPosition(_SR);
      const ax = new THREE.Vector3().subVectors(_SR, _SL).normalize();
      tool.updateMatrixWorld(true);
      _v1.set(0, 1, 0).transformDirection(tool.matrixWorld);
      const p1 = _v1.clone().addScaledVector(ax, -_v1.dot(ax)), p2 = want.clone().addScaledVector(ax, -want.dot(ax));
      if (p1.lengthSq() > 1e-6 && p2.lengthSq() > 1e-6) {
        p1.normalize(); p2.normalize();
        rotW(lo, _rq.setFromAxisAngle(ax, Math.atan2(_F.crossVectors(p1, p2).dot(ax), p1.dot(p2))));
      }
      // 2) loppu pienenä ranteen taivutuksena
      tool.updateMatrixWorld(true);
      _v1.set(0, 1, 0).transformDirection(tool.matrixWorld);
      rotW(hand, _rq.setFromUnitVectors(_v1, want));
    }
  };
  const T1 = target(P);
  if (tool && P.lepo > 0.01 && tool.userData.radius) {
    // kosketus olkaan ratkaistaan aina lepoasennossa ja sen siirtymä häivytetään: välivaiheessa varsi on pystyssä,
    // jolloin laskusuuntaa ei ole ja käsi singahteli
    const A = P.A || P, T = target(A), T0 = T.clone(), d = dir(A.varsi), down = d.clone().multiplyScalar(d.y).sub(_U).normalize();
    solve(A, T);
    for (let n = 0; n < 4; n++) {
      const g = restGap(rp, tool) + 0.003;   // iho antaa hieman periksi
      if (Math.abs(g) < 0.0015) break;
      T.addScaledVector(down, Math.max(-0.08, Math.min(0.08, g))); solve(A, T);
    }
    // kosketuskohta voi vaihtua ihon kohdasta toiseen: laskun määrä seuraa pehmeästi eikä hyppää
    const C = rp.carry, g = T.sub(T0).dot(down);
    C.lepo = C.lepo == null ? g : C.lepo + (g - C.lepo) * (1 - Math.exp(-14 * (C.dt || 0)));
    T1.addScaledVector(down, C.lepo * P.lepo);
  } else if (P.A) rp.carry.lepo = null;
  solve(P, T1);
  [up, lo, hand].forEach((b, i) => { const r = b.quaternion.clone(); b.quaternion.copy(save[i]).slerp(r, w); });
  up.updateMatrixWorld(true);
}
