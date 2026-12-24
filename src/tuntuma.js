// Osuman tuntu (ohje 425): lyhyt pysäys osumassa ja kameran tärähdys. Voima tulee aseen painosta (WEAPONS.paino) ja kohteen koosta.
import { A } from './asetukset.js';
const KOKO = { hare: 0.5, bird: 0.4, maahinen: 0.8 }, HIDAS = 0.06, KATTO = 0.11;   // HIDAS = ajan vauhti pysäyksessä
const JOUSI = 26, VAIMENNUS = 13;   // kameran jousi: heilahtaa kerran ja asettuu noin 0,25 sekunnissa
export class Tuntuma {
  constructor() { this.seis = 0; this.x = [0, 0, 0]; this.v = [0, 0, 0]; }   // kallistus [ylös-alas, sivulle, kierto] (rad)
  // pelin aika pysäyksen aikana; kamera ja äänet kulkevat koko ajan
  aika(dt) { if (this.seis <= 0) return dt; const s = Math.min(dt, this.seis); this.seis -= s; return dt - s * (1 - HIDAS); }
  pysay(s) { this.seis = Math.min(KATTO, Math.max(this.seis, s)); }
  tonaise(p, y, r) { if (!A.tarahdys || A.rauha) return; this.v[0] += p; this.v[1] += y; this.v[2] += r; }
  // oma isku osui: puoli = mistä isku tuli (1 oikealta, -1 vasemmalta, 0 ylhäältä tai suoraan), kova = horjahdus tai kaatuminen
  osui(paino, laji, puoli, kova) {
    const k = Math.min(1.2, paino / 36) * (KOKO[laji] || 1);
    this.pysay((0.02 + 0.045 * k) * (kova ? 1.45 : 1));
    const f = (0.2 + 0.44 * k) * (kova ? 1.4 : 1);
    this.tonaise(puoli ? -f * 0.35 : -f, puoli * f * 0.8, puoli * f * 0.5);
  }
  // pelaajaan osui: kamera heilahtaa iskun suuntaan. sivu ja eteen = iskun suunta kameran suhteen (-1..1)
  sattui(maara, sivu, eteen) { const f = 0.45 + 0.6 * Math.min(1, maara / 15); this.pysay(0.03); this.tonaise(eteen * f * 0.7, -sivu * f, -sivu * f * 0.9); }
  suoja(sivu, kilpi) { const f = kilpi ? 0.42 : 0.26; if (kilpi) this.pysay(0.05); this.tonaise(f, -sivu * f, -sivu * f * 0.5); }
  torjunta() { this.pysay(0.075); this.tonaise(0.3, 0, 0.22); }
  kamera(cam, dt) {
    const { x, v } = this; if (!(Math.abs(x[0]) + Math.abs(x[1]) + Math.abs(x[2]) + Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]) > 1e-4)) return;
    for (let n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; n--;) for (let i = 0; i < 3; i++) { v[i] += (-JOUSI * JOUSI * x[i] - 2 * VAIMENNUS * v[i]) * h; x[i] += v[i] * h; }
    cam.rotateX(x[0]); cam.rotateY(x[1]); cam.rotateZ(x[2]);
  }
}
