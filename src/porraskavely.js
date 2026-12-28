// Portaissa kulkeminen (ohje 549): ukko astuu joka toiselle askelmalle. Fysiikka nousee edelleen askelma kerrallaan, mutta näkyvä vartalo
// ja kamera liukuvat portaiden kaltevuutta pitkin, ja jalat lasketaan askelmille käänteiskinematiikalla. Askelma on 0,25 m syvä ja korkea.
import { sisaan, ulos } from './liitos.js';
const A = 0.25, TUKI = 0.58;   // askelma (m), tukivaiheen osuus
const KIERTO = { 1: 1, [-1]: 0.5 };   // jalan kierros (m): ylös harpataan joka toiselle askelmalle, alas tullaan askelma kerrallaan
const ETU = { 1: 0.38, [-1]: 0.14 };   // kuinka pitkälle eteen jalka laskeutuu: ylös mennessä eteen, alas lähelle vartaloa
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, osa = (x) => x - Math.floor(x);

export class Porraskavely {
  constructor() { this.w = 0; this.m = 0; this.b = null; this.d = 1; this.kaanne = 1; this.jalat = null; this.osui = 0; this.siirto = 0; }
  // b = portaat, joilla seistään (tai null), n = askelmien määrä. Palauttaa vauhdin kertoimen.
  update(dt, p, b, n) {
    if (b) {   // seuraava porraspala: askeltahti jatkuu samasta kohdasta (siirto on askelman monikerta)
      if (this.b && this.b !== b && Math.abs(((b.rot - this.b.rot) % 360 + 540) % 360 - 180) < 1) this.siirto += Math.round((sisaan(this.b, p.pos.x, p.pos.z)[1] - sisaan(b, p.pos.x, p.pos.z)[1]) * this.d / A) * A; else if (this.b !== b) this.siirto = 0;
      this.b = b; this.n = n;
    }
    this.w = Math.max(0, Math.min(1, this.w + (b ? dt / 0.18 : -dt / 0.22))); if (!this.w) { this.b = null; this.jalat = null; return; }
    const hs = Math.hypot(p.vel.x, p.vel.z), [ax, az] = ulos({ x: 0, z: 0, rot: this.b.rot }, 0, 1);
    this.m = Math.max(0, Math.min(1, this.m + (hs > 0.3 ? dt : -dt) / 0.2));
    const c = Math.sin(p.facing) * ax + Math.cos(p.facing) * az; this.pitkin = ss(0.45, 0.8, Math.abs(c)); this.cos = Math.max(0.6, Math.abs(c)); this.vino = Math.cos(p.facing) * ax - Math.sin(p.facing) * az;
    const d = c > 0.15 ? 1 : c < -0.15 ? -1 : this.d; if (d !== this.d) { this.d = d; this.kaanne = 0; this.vanhat = this.jalat; } this.kaanne = Math.min(1, this.kaanne + dt / 0.2);
  }
  get paino() { return this.w * (this.pitkin || 0); }
  /** Portaiden kalteva pinta pelaajan kohdalla (näkyvän vartalon korkeus) */
  luiska(x, z) { const v = sisaan(this.b, x, z)[1] + this.n * A / 2; return this.b.y + Math.max(0, Math.min(this.n * A, v + A / 2)); }
  // Pinnan korkeus kohdassa v portaiden suunnassa: omat askelmat, niiden ulkopuolella viereiset palat tai maa
  pinta(v, u, B) {
    const k = Math.floor((v + this.n * A / 2) / A + 1e-6); if (k >= 0 && k < this.n) return this.b.y + (k + 1) * A;
    const [x, z] = ulos(this.b, u, v), raja = this.b.y + (k < 0 ? 0.3 : (k + 1) * A + 0.1); let y = B.T.height(x, z);
    for (const q of B.near(x, z, 1.5)) if (q !== this.b) for (const K of q.boxes) { if (K.lehti || K.y1 > raja || K.y1 < y || x < K.x0 || x > K.x1 || z < K.z0 || z > K.z1) continue; if (K.l) { const [a, c] = sisaan(q, x, z); if (a < K.l[0] || a > K.l[2] || c < K.l[1] || c > K.l[3]) continue; }
      // viereisen portaan ylin törmäyslaatikko on askelmaansa syvempi, joten korkeus lasketaan askelman mukaan
      if (q.id.startsWith('portaat')) { const m = B.askelmia(q), e = Math.floor((sisaan(q, x, z)[1] + m * A / 2) / A + 1e-6); y = Math.max(y, q.y + (Math.max(0, Math.min(m - 1, e)) + 1) * A); } else y = K.y1; }
    return Math.max(y, this.b.y + (k < 0 ? (k + 1) * A - 0.35 : this.n * A));   // yläpäässä vähintään ylimmän askelman tasolla
  }
  /** Jalkojen paikat lantion suhteen ja lantion lasku. juuri = näkyvän vartalon korkeus. */
  asento(p, B, L, juuri, dt, legIK, kallistus, juoksu) {
    const [u, v] = sisaan(this.b, p.pos.x, p.pos.z), d = this.d, C = KIERTO[d], a = ETU[d], x = v * d, alku = A / 2 - a, ed = this.vaihe, R = (L.L1 + L.L2) * 0.985; let hip = L.H0 - 0.03;
    this.vaihe = (x - alku + this.siirto) / C;
    const jalat = [0, 1].map((i) => {
      const f = osa(this.vaihe + i / 2), X0 = x - f * C + a, y0 = this.pinta(X0 * d, u, B); let X = X0, y = y0, k = 0, nosto = 0;
      if (f < TUKI) k = 0.5 * ss(0.36, TUKI, f) + (d < 0 ? 0.3 * (1 - ss(0, 0.1, f)) : 0);   // kanta nousee lopussa, alas mennessä päkiä osuu ensin
      else {
        const q = (f - TUKI) / (1 - TUKI), y1 = this.pinta((X0 + C) * d, u, B); X = X0 + C * q * q * (3 - 2 * q); y = mix(y0, y1, d > 0 ? ss(0, 0.9, q) : ss(0.12, 1, q)); nosto = (d > 0 ? 0.17 : 0.1) * Math.sin(Math.PI * q);   // jalkaterä kulkee portaiden suuntaisesti juuri askelmien reunojen yli
        k = mix(0.5, d < 0 ? 0.3 : 0, ss(0, 0.7, q)); hip = Math.min(hip, 9);
      }
      const vapaa = f < TUKI ? 0 : (f - TUKI) * 2; let J = { z: (X - x - (i ? -1 : 1) * 0.09 * this.vino * d) / this.cos + (d > 0 ? -0.05 * (1 - k) : 0.04), y: y - juuri + nosto + 0.17 * k, k, vapaa };
      // paikallaan: jalat vierekkäisille askelmille
      if (this.m < 1) { const S = (Math.floor((x + 0.12) / A) + (i === (this.etu || 0) ? 0.5 : -0.5)) * A, e = this.m * this.m * (3 - 2 * this.m); J = { z: mix(S - x - 0.05, J.z, e), y: mix(this.pinta(S * d, u, B) - juuri, J.y, e), k: k * e, vapaa: vapaa * e }; }
      if (this.kaanne < 1 && this.vanhat) { const V = this.vanhat[i], e = ss(0, 1, this.kaanne); for (const q in J) J[q] = mix(V[q], J[q], e); }
      return J;
    });
    if (this.m > 0.95) this.etu = jalat[0].z > jalat[1].z ? 0 : 1;
    if (ed !== undefined && this.m > 0.5) for (const i of [0, 1]) if (Math.floor(this.vaihe + i / 2) > Math.floor(ed + i / 2)) this.osui = 1;   // askeleet.js: ääni
    for (const J of jalat) hip = Math.min(hip, J.y + L.ank + Math.sqrt(Math.max(0.01, (R + J.vapaa) ** 2 - J.z * J.z)));
    this.hip = this.jalat ? this.hip + (hip - this.hip) * Math.min(1, dt * 16) : hip; this.jalat = jalat;
    const keinu = Math.sin(2 * Math.PI * (this.vaihe + 0.05)) * this.m, laaja = 0.3 + 0.25 * juoksu, ky = -0.45 - 0.75 * juoksu;
    return { lasku: L.H0 - this.hip, P: { leg: jalat.map((J) => { const [th, kn] = legIK(L, J.z, J.y, this.hip); return [th - kallistus, kn, J.k - kallistus]; }),
      arm: [1, -1].map((s) => [0.12, s * keinu * laaja - 0.08 * this.m, ky * this.m - 0.12]), spine: (d > 0 ? 0.26 + 0.08 * juoksu : 0.05) * this.m } };
  }
}
