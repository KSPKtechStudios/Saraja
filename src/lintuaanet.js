// Lintujen äänimaisema (ohje 471): hiljainen taustasilmukka sekä silloin tällöin kauempaa yksi säe tai jonkin alueen linnun ääni.
// Näkyvät linnut ääntelevät itse (wildbirds.js). Rankkasateella ja luolassa on hiljaista. Yöllä kuuluu vain tuuli, silloin tällöin susien
// ulvonta kaukaa ja hyvin harvoin korppi (ohje 626).
// Aarnimetsässä ei ole linnunlaulua, vain korppien ja varisten raakuntaa kaukaa ja kaikuen (ohje 573). Hiiden lähellä sekin loppuu.
import { BIOME } from './terrain.js';

// [taustan voimakkuus, laulun todennäköisyys, kaukaiset huudot painoineen]. Harakka ja varis kuuluvat melkein kaikkialla (ohje 478).
const ALUE = {
  [BIOME.LEHTO]: [1, 1, { harakka: 4, varis: 3 }], [BIOME.HAVU]: [0.7, 0.7, { varis: 3, harakka: 2, kuukkeli: 3, korppi: 1.5 }], [BIOME.NIITTY]: [0.65, 0.8, { harakka: 4, varis: 4 }],
  [BIOME.VAARA]: [0.5, 0.4, { korppi: 3, kuukkeli: 2, varis: 1.5 }], [BIOME.RANTA]: [0.45, 0.4, { varis: 5, harakka: 2 }], [BIOME.SUO]: [0.35, 0.3, { korppi: 2, varis: 3 }], [BIOME.TUNTURI]: [0.08, 0, { korppi: 1 }],
  [BIOME.AARNI]: [0, 0, { korppi: 5, varis: 1.5 }],
};
const TAUSTA = 0.16, rnd = (a, b) => a + Math.random() * (b - a);

export class LintuAanet {
  constructor(sfx) { this.sfx = sfx; this.t = 8; this.tH = 14; this.vanha = null; this.tU = 60; this.tK = rnd(300, 1300); }
  /** Yö alkaa: ensimmäinen ulvonta kuuluu pian. */
  iltaan() { this.tU = rnd(15, 50); }
  yo(dt, rauha, sade, P, lauma) {
    const v = rauha * (1 - 0.6 * sade); if (v < 0.4) return;   // hiiden lähellä on aivan hiljaista
    if ((this.tU -= dt) <= 0) {
      this.tU = rnd(100, 230); if (lauma) return;   // lähellä oleva lauma ulvoo itse (wolves.js)
      const a = rnd(0, 6.28), d = rnd(70, 110), pos = { x: P.x + Math.sin(a) * d, y: P.y, z: P.z + Math.cos(a) * d }, n = (Math.random() * 4) | 0, S = this.sfx.paikasta(pos); S.ulvonta(rnd(0.3, 0.55) * v, n);
      if (Math.random() < 0.4) this.vastaus = [rnd(2.5, 5), pos, n + 1, rnd(0.2, 0.4) * v];
    }
    const V = this.vastaus; if (V && (V[0] -= dt) <= 0) { this.vastaus = null; this.sfx.paikasta(V[1]).ulvonta(V[3], V[2]); }
    if ((this.tK -= dt) <= 0) { this.tK = rnd(600, 1700); this.sfx.lintu('korppi', rnd(0.3, 0.5) * v, rnd(-1, 1), true, true); }
  }
  // paiva 0-1, sade 0-1, rauha 0-1 (hiisi lähellä tai luola = 0)
  update(dt, biome, paiva, sade, rauha, P, lauma) {
    const [taso, laulu, huudot] = ALUE[biome] || [0, 0, null], olot = paiva * rauha * (1 - Math.min(1, sade * 1.4));
    this.sfx.setLinnut(taso * olot * TAUSTA);
    if (dt > 0 && paiva < 0.3 && P) this.yo(dt, rauha, sade, P, lauma);
    if (biome !== this.vanha) { this.vanha = biome; if (biome === BIOME.AARNI) this.tH = Math.min(this.tH, rnd(3, 7)); }   // metsään astuttaessa kuuluu pian ensimmäinen raakaisu
    if (dt <= 0 || !huudot || olot < 0.25) return;
    if ((this.t -= dt) <= 0) { this.t = rnd(18, 45); if (Math.random() < laulu) this.sfx.lintu('laulu', rnd(0.3, 0.5) * olot, rnd(-1, 1), true); }
    if ((this.tH -= dt) > 0) return;
    const aarni = biome === BIOME.AARNI; this.tH = aarni ? rnd(9, 24) : rnd(15, 45);
    let q = Math.random() * Object.values(huudot).reduce((s, n) => s + n, 0);
    for (const k in huudot) if ((q -= huudot[k]) <= 0) { this.sfx.lintu(k, rnd(0.42, 0.75) * (0.5 + 0.5 * olot), rnd(-1, 1), true, aarni); return; }
  }
}
