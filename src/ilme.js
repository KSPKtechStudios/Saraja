// Hahmon eleet Hahmo-näkymässä (ohje 500, 501): räpäytykset, katseen pienet siirtymät, niiskaus ja kiinnostus lähellä liikkuvaan kursoriin.
// Nenällä ja kulmakarvoilla ei ole luita, joten ne liikkuvat muotoina (morph), jotka lasketaan mallin pisteistä.
import * as THREE from 'three';

const { sin, cos, PI, min, max, abs, exp, random, hypot, atan2 } = Math, va = (a, b) => a + random() * (b - a), raja = (v, m) => max(-m, min(m, v)), ss = (x) => { const t = max(0, min(1, x)); return t * t * (3 - 2 * t); };

const LUOMI = 0.6;   // luomi kiinni (rad), sama kuin pelissä
// Muodot: 0 nenä nyrpistyy (sieraimet ylös ja auki, ylähuuli vähän mukana), 1 kulmat nousevat
export function lisaaMuodot(mesh) {
  const g = mesh.geometry.clone(), P = g.attributes.position, n = P.count, A = new Float32Array(n * 3), B = new Float32Array(n * 3); let kz = 0, ky = 0;
  for (let i = 0; i < n; i++) if (abs(P.getX(i)) < 0.012 && P.getY(i) > 1.665 && P.getY(i) < 1.73 && P.getZ(i) > kz) { kz = P.getZ(i); ky = P.getY(i); }
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (z < 0.07 || y < 1.62) continue;
    const w = ss(1.35 - hypot(x / 0.024, (y - ky + 0.004) / 0.026, (z - kz + 0.012) / 0.034)); A[i * 3] = Math.sign(x) * min(1, abs(x) / 0.01) * 0.0022 * w; A[i * 3 + 1] = 0.0052 * w; A[i * 3 + 2] = -0.0012 * w;
    const k = ss(1.5 - hypot((abs(x) - 0.031) / 0.034, (y - 1.748) / 0.013)); B[i * 3 + 1] = 0.0055 * k;
  }
  g.morphAttributes.position = [new THREE.Float32BufferAttribute(A, 3), new THREE.Float32BufferAttribute(B, 3)]; g.morphTargetsRelative = true; mesh.geometry = g; mesh.updateMorphTargets();
}

export class Ilme {
  constructor(rp, mesh) {
    this.mesh = mesh; lisaaMuodot(mesh); this.luut = [rp.sp2, rp.sp3, rp.neck, rp.head, rp.eyeL, rp.eyeR, rp.lidL, rp.lidR].map((b) => [b, b.quaternion.clone()]); this.alusta();
  }
  alusta() {
    this.t = 0; this.rapays = 1.5; this.lk = 0; this.silma = { y: 0, p: 0, ty: 0, tp: 0, t: va(0.8, 2) }; this.paa = { y: 0, p: 0, r: 0, ay: 0, ap: 0, ty: 0, tp: 0, t: va(3, 6) };
    this.niiskuT = va(7, 16); this.niisku = -1; this.kulmat = 0; this.into = null; this.tauko = 1.2; this.lahella = 0;
  }
  // K = kursori hahmon suhteen: { y, p } kulmat kasvoista katsottuna, lahi 0-1, liike = nopeus ruudun korkeutta/s; null = ei kursoria tai hahmoa pyöritetään
  askel(dt, K) {
    this.t += dt; const S = this.silma, P = this.paa, e = (n) => 1 - exp(-dt * n);
    // kiinnostus: herää vain osalla kerroista ja loppuu itsestään, joten hahmo ei seuraa kursoria koko ajan
    this.tauko -= dt; const nakyy = K && abs(K.y) < 1.15;
    if (this.into) { this.into.t -= dt; if (!nakyy || this.into.t < 0 || (K.lahi <= 0 && (this.into.t -= dt * 2) < 0)) { this.into = null; this.tauko = va(2.5, 7); S.t = 0.1; P.t = 0.2; P.ty = P.tp = 0; } }
    else if (nakyy && K.lahi > 0 && K.liike > 0.05 && this.tauko < 0) { this.lahella += dt; if (this.lahella > 0.25) { this.lahella = 0; const r = random(); if (r < 0.3) this.into = { laji: 'seuraa', t: va(1.6, 3.8) }; else if (r < 0.55) { this.into = { laji: 'ihme', t: va(1.8, 3), puoli: random() < 0.5 ? -1 : 1 }; this.rapays = min(this.rapays, 0.6); } else this.tauko = va(1, 3); } }
    let kulmat = 0, kallistus = 0;
    if (this.into) {
      const ih = this.into.laji === 'ihme'; if (this.into.y == null || !ih || hypot(K.y - this.into.y, K.p - this.into.p) > 0.12) { this.into.y = K.y; this.into.p = K.p; }   // ihmetellessä katse siirtyy nykäyksittäin
      const y = this.into.y, p = this.into.p; P.ty = raja(y * 0.55, 0.5); P.tp = raja(p * 0.45, 0.24); S.ty = raja(y - P.y, 0.42); S.tp = raja(p - P.p, 0.24); if (ih) { kulmat = 1; kallistus = 0.11 * this.into.puoli; }
    } else {
      if ((S.t -= dt) < 0) { const iso = random() < 0.25; S.t = va(0.5, 2.6); S.ty = random() < 0.35 ? 0 : va(-1, 1) * (iso ? 0.3 : 0.12); S.tp = va(-1, 1) * (iso ? 0.1 : 0.045); if (iso && random() < 0.6) this.rapays = min(this.rapays, 0.16); }
      if ((P.t -= dt) < 0) { P.t = va(3, 7); P.ty = random() < 0.4 ? 0 : va(-0.13, 0.13); P.tp = va(-0.03, 0.04); }
    }
    S.y += (S.ty - S.y) * e(28); S.p += (S.tp - S.p) * e(28); const h = this.into ? 5.5 : 2.2; P.ay += (P.ty - P.ay) * e(h * 2); P.ap += (P.tp - P.ap) * e(h * 2); P.y += (P.ay - P.y) * e(h * 1.6); P.p += (P.ap - P.p) * e(h * 1.6); P.r += (kallistus - P.r) * e(4); this.kulmat += (kulmat - this.kulmat) * e(9);
    this.rapays -= dt; this.lk = this.rapays < 0.16 ? sin(PI * max(0, this.rapays) / 0.16) : 0; if (this.rapays <= 0) this.rapays = random() < 0.18 ? 0.3 : va(1.8, 5.5);   // joskus kaksi peräkkäin
    // niiskaus: kaksi tai kolme nopeaa nykäystä
    let n = 0; if (this.niisku >= 0) { this.niisku += dt; const q = this.niisku / 0.19; if (q >= this.kerrat) { this.niisku = -1; this.niiskuT = va(12, 32); } else n = sin(PI * (q % 1)) ** 0.7 * (q < 1 ? 1 : 0.75); } else if ((this.niiskuT -= dt) < 0) { this.niisku = 0; this.kerrat = random() < 0.35 ? 3 : 2; }
    this.asento(n);
  }
  asento(n) {
    const h = sin(this.t * 1.5), S = this.silma, P = this.paa, L = this.luut, M = this.mesh.morphTargetInfluences; for (const [b, q] of L) b.quaternion.copy(q);
    M[0] = n; M[1] = this.kulmat - 0.35 * n;
    kierra(L[0][0], X, 0.007 * h); kierra(L[1][0], X, 0.009 * h - 0.012 * n);
    kierra(L[2][0], Y, P.y * 0.4); kierra(L[2][0], X, P.p * 0.4 - 0.006 * h); kierra(L[3][0], Y, P.y * 0.6); kierra(L[3][0], X, P.p * 0.6 - 0.05 - 0.008 * h - 0.028 * n); kierra(L[3][0], Z, P.r);
    for (const i of [4, 5]) { kierra(L[i][0], Y, S.y); kierra(L[i][0], X, S.p); }
    for (const i of [6, 7]) kierra(L[i][0], X, max(this.lk * LUOMI, 0.14 * n) + (1 - this.lk) * (max(0, S.p) * 0.6 - 0.1 * this.kulmat));
  }
}
const _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
// luu kiertyy hahmon omien akselien ympäri (juuren kierto on silloin nolla)
function kierra(b, ak, k) { if (!k) return; b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(_p); _q.setFromAxisAngle(ak, k); b.quaternion.premultiply(_p.clone().invert().multiply(_q).multiply(_p)); }
