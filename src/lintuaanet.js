// Lintujen äänimaisema (ohje 471): hiljainen taustasilmukka sekä silloin tällöin kauempaa yksi säe tai jonkin alueen linnun ääni.
// Näkyvät linnut ääntelevät itse (wildbirds.js). Yöllä, rankkasateella, luolassa ja aarnimetsässä on hiljaista.
import { BIOME } from './terrain.js';

// [taustan voimakkuus, kaukaiset äänet painoineen]
const ALUE = {
  [BIOME.LEHTO]: [1, { laulu: 6, varis: 1, harakka: 1 }], [BIOME.HAVU]: [0.7, { laulu: 3, kuukkeli: 2, korppi: 1 }], [BIOME.NIITTY]: [0.65, { laulu: 4, varis: 2, harakka: 2 }],
  [BIOME.VAARA]: [0.5, { laulu: 1, kuukkeli: 2, korppi: 2 }], [BIOME.RANTA]: [0.45, { laulu: 1, varis: 3, harakka: 1 }], [BIOME.SUO]: [0.35, { korppi: 2, varis: 1, laulu: 1 }], [BIOME.TUNTURI]: [0.08, { korppi: 1 }],
};
const TAUSTA = 0.16;

export class LintuAanet {
  constructor(sfx) { this.sfx = sfx; this.t = 8; }
  // paiva 0-1, sade 0-1, rauha 0-1 (hiisi lähellä tai luola = 0)
  update(dt, biome, paiva, sade, rauha) {
    const [taso, lajit] = ALUE[biome] || [0, null], v = taso * paiva * rauha * (1 - Math.min(1, sade * 1.4));
    this.sfx.setLinnut(v * TAUSTA);
    if (dt <= 0 || !lajit || v < 0.04 || (this.t -= dt) > 0) return;
    this.t = 14 + Math.random() * 26;
    let q = Math.random() * Object.values(lajit).reduce((s, n) => s + n, 0);
    for (const k in lajit) if ((q -= lajit[k]) <= 0) { this.sfx.lintu(k, (0.2 + Math.random() * 0.25) * (0.5 + 0.5 * paiva * rauha), Math.random() * 2 - 1, true); return; }
  }
}
