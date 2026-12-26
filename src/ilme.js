// Hahmon eleet Hahmo-näkymässä (ohje 500, 501, 504): räpäytykset, katseen pienet siirtymät, niiskaus ja kiinnostus lähellä liikkuvaan kursoriin.
// Nenällä ja kulmakarvoilla ei ole luita, joten ne liikkuvat muotoina (morph), jotka lasketaan mallin pisteistä.
import * as THREE from 'three';

const { sin, cos, PI, min, max, abs, exp, random, hypot, atan2 } = Math, va = (a, b) => a + random() * (b - a), raja = (v, m) => max(-m, min(m, v)), ss = (x) => { const t = max(0, min(1, x)); return t * t * (3 - 2 * t); };

const LUOMI = 0.6;   // luomi kiinni (rad), sama kuin pelissä
// Muodot: 0 nenä nyrpistyy (sieraimet ylös ja auki, huuli pysyy paikallaan), 1 kulmat nousevat
export function lisaaMuodot(mesh) {
  const g = mesh.geometry.clone(), P = g.attributes.position, n = P.count, A = new Float32Array(n * 3), B = new Float32Array(n * 3); let kz = 0, ky = 0;
  for (let i = 0; i < n; i++) if (abs(P.getX(i)) < 0.012 && P.getY(i) > 1.665 && P.getY(i) < 1.73 && P.getZ(i) > kz) { kz = P.getZ(i); ky = P.getY(i); }
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (z < 0.07 || y < 1.62) continue;
    const w = ss(1.35 - hypot(x / 0.024, (y - ky + 0.004) / 0.026, (z - kz + 0.012) / 0.034)) * ss((y - ky + 0.021) / 0.008); A[i * 3] = Math.sign(x) * min(1, abs(x) / 0.01) * 0.0022 * w; A[i * 3 + 1] = 0.0042 * w; A[i * 3 + 2] = -0.0012 * w;
    const k = ss(1.5 - hypot((abs(x) - 0.031) / 0.034, (y - 1.748) / 0.013)); B[i * 3 + 1] = 0.0055 * k;
  }
  g.morphAttributes.position = [new THREE.Float32BufferAttribute(A, 3), new THREE.Float32BufferAttribute(B, 3)]; g.morphTargetsRelative = true; mesh.geometry = g; mesh.updateMorphTargets();
}

export class Ilme {
  constructor(rp, mesh) {
    this.mesh = mesh; lisaaMuodot(mesh); this.luut = [rp.sp2, rp.sp3, rp.neck, rp.head, rp.eyeL, rp.eyeR, rp.lidL, rp.lidR].map((b) => [b, b.quaternion.clone()]); this.alusta();
  }
  alusta() {
    this.t = 0; this.rapays = 1.5; this.lk = 0; this.silma = { y: 0, p: 0 }; this.paa = { y: 0, p: 0, r: 0, ay: 0, ap: 0 };
    this.katse = { y: 0, p: 0, t: va(1, 2.2), my: 0, mp: 0, mt: 0.5 };   // mihin katsotaan (kulmat vartalosta), mt = silmien pienet nykäykset
    this.niiskuT = va(8, 18); this.niisku = -1; this.kulmat = 0; this.into = null; this.tauko = 0.8; this.lahella = 0; this.irti = 0;
  }
  // K = kursori hahmon suhteen: { y, p } kulmat kasvoista katsottuna, lahi 0-1, liike = nopeus ruudun korkeutta/s; null = ei kursoria tai hahmoa pyöritetään
  askel(dt, K) {
    this.t += dt; const S = this.silma, P = this.paa, G = this.katse, e = (n) => 1 - exp(-dt * n), nakyy = K && abs(K.y) < 1.2;
    // kiinnostus: herää vain osalla kerroista, kestää useita sekunteja ja sammuu vähitellen
    this.tauko -= dt; let kulmat = 0, kallistus = 0;
    if (!this.into && nakyy && K.lahi > 0 && K.liike > 0.05 && this.tauko < 0 && (this.lahella += dt) > 0.25) {
      this.lahella = 0; const r = random(); if (r < 0.42) this.into = { laji: 'seuraa', t: va(6, 14) }; else if (r < 0.65) { this.into = { laji: 'ihme', t: va(4, 8), puoli: random() < 0.5 ? -1 : 1 }; this.rapays = min(this.rapays, 0.6); } else this.tauko = va(1, 3);
    }
    if (this.into) {
      const N = this.into, ih = N.laji === 'ihme'; N.t -= dt * (nakyy && K.lahi > 0 ? 1 : 4);
      if (N.t < 0 || !K) { this.into = null; this.tauko = va(3, 7); G.t = va(0.7, 1.8); this.irti = 3.5; }   // katse jää hetkeksi siihen, missä kursori oli
      else if (nakyy) {
        const d = hypot(K.y - G.y, K.p - G.p); if (ih ? d > 0.12 : d > 0.02) { G.y = raja(K.y, 0.95); G.p = raja(K.p, 0.45); }   // ihmetellessä katse siirtyy nykäyksittäin
        if (ih && N.t > 0.8) { kulmat = 1; kallistus = 0.11 * N.puoli; }
      }
    } else if ((G.t -= dt) < 0) {
      // vapaa katselu: uusi kohde lähtee edellisestä, joten katse vaeltaa eikä palaa aina suoraan eteen
      const r = random(), y0 = G.y; G.t = va(1.1, 4.2); if (r < 0.22) { G.y = va(-0.08, 0.08); G.p = va(-0.03, 0.03); } else { G.y = raja(G.y * 0.55 + va(-0.38, 0.38), 0.6); G.p = raja(G.p * 0.4 + va(-0.09, 0.11), 0.2); }
      if (abs(G.y - y0) > 0.3 && random() < 0.6) this.rapays = min(this.rapays, 0.16);
    }
    if ((G.mt -= dt) < 0) { G.mt = va(0.35, 1.5); G.my = va(-0.035, 0.035); G.mp = va(-0.018, 0.018); }
    // pää kääntyy osan matkasta ja perässä, silmät tekevät loput
    this.irti = max(0, this.irti - dt); const h = this.into ? 4.5 : this.irti > 0 ? 1.5 : 2; P.ay += (raja(G.y * 0.55, 0.5) - P.ay) * e(h * 2); P.ap += (raja(G.p * 0.45, 0.24) - P.ap) * e(h * 2); P.y += (P.ay - P.y) * e(h * 1.6); P.p += (P.ap - P.p) * e(h * 1.6);
    S.y += (raja(G.y - P.y + G.my, 0.42) - S.y) * e(26); S.p += (raja(G.p - P.p + G.mp, 0.24) - S.p) * e(26); P.r += (kallistus - P.r) * e(this.into ? 3.5 : 1.6); this.kulmat += (kulmat - this.kulmat) * e(kulmat ? 8 : 3);
    this.rapays -= dt; this.lk = this.rapays < 0.16 ? sin(PI * max(0, this.rapays) / 0.16) : 0; if (this.rapays <= 0) this.rapays = random() < 0.18 ? 0.3 : va(1.8, 5.5);   // joskus kaksi peräkkäin
    // niiskutus: vain nenä nyrpistyy rauhallisesti kerran tai kahdesti
    let n = 0; if (this.niisku >= 0) { this.niisku += dt; const q = this.niisku / 0.55; if (q >= this.kerrat) { this.niisku = -1; this.niiskuT = va(14, 34); } else n = sin(PI * (q % 1)) ** 2 * (q < 1 ? 1 : 0.7); } else if ((this.niiskuT -= dt) < 0) { this.niisku = 0; this.kerrat = random() < 0.4 ? 1 : 2; }
    this.asento(n);
  }
  asento(n) {
    const h = sin(this.t * 1.5), S = this.silma, P = this.paa, L = this.luut, M = this.mesh.morphTargetInfluences; for (const [b, q] of L) b.quaternion.copy(q);
    M[0] = n; M[1] = this.kulmat;
    kierra(L[0][0], X, 0.007 * h); kierra(L[1][0], X, 0.009 * h);
    kierra(L[2][0], Y, P.y * 0.4); kierra(L[2][0], X, P.p * 0.4 - 0.006 * h); kierra(L[3][0], Y, P.y * 0.6); kierra(L[3][0], X, P.p * 0.6 - 0.05 - 0.008 * h); kierra(L[3][0], Z, P.r);
    for (const i of [4, 5]) { kierra(L[i][0], Y, S.y); kierra(L[i][0], X, S.p); }
    for (const i of [6, 7]) kierra(L[i][0], X, this.lk * LUOMI + (1 - this.lk) * (max(0, S.p) * 0.6 - 0.1 * this.kulmat));
  }
}
const _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
// luu kiertyy hahmon omien akselien ympäri (juuren kierto on silloin nolla)
function kierra(b, ak, k) { if (!k) return; b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(_p); _q.setFromAxisAngle(ak, k); b.quaternion.premultiply(_p.clone().invert().multiply(_q).multiply(_p)); }
