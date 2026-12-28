// Lintujen äänimaisema (ohje 471): hiljainen taustasilmukka sekä silloin tällöin kauempaa yksi säe tai jonkin alueen linnun ääni.
// Näkyvät linnut ääntelevät itse (wildbirds.js). Yöllä, rankkasateella ja luolassa on hiljaista.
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
  constructor(sfx) { this.sfx = sfx; this.t = 8; this.tH = 14; this.vanha = null; }
  // paiva 0-1, sade 0-1, rauha 0-1 (hiisi lähellä tai luola = 0)
  update(dt, biome, paiva, sade, rauha) {
    const [taso, laulu, huudot] = ALUE[biome] || [0, 0, null], olot = paiva * rauha * (1 - Math.min(1, sade * 1.4));
    this.sfx.setLinnut(taso * olot * TAUSTA);
    if (biome !== this.vanha) { this.vanha = biome; if (biome === BIOME.AARNI) this.tH = Math.min(this.tH, rnd(3, 7)); }   // metsään astuttaessa kuuluu pian ensimmäinen raakaisu
    if (dt <= 0 || !huudot || olot < 0.25) return;
    if ((this.t -= dt) <= 0) { this.t = rnd(18, 45); if (Math.random() < laulu) this.sfx.lintu('laulu', rnd(0.3, 0.5) * olot, rnd(-1, 1), true); }
    if ((this.tH -= dt) > 0) return;
    const aarni = biome === BIOME.AARNI; this.tH = aarni ? rnd(9, 24) : rnd(15, 45);
    let q = Math.random() * Object.values(huudot).reduce((s, n) => s + n, 0);
    for (const k in huudot) if ((q -= huudot[k]) <= 0) { this.sfx.lintu(k, rnd(0.42, 0.75) * (0.5 + 0.5 * olot), rnd(-1, 1), true, aarni); return; }
  }
}
