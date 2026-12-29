// Lintujen äänimaisema (ohje 471): hiljainen taustasilmukka sekä silloin tällöin kauempaa yksi säe tai jonkin alueen linnun ääni.
// Näkyvät linnut ääntelevät itse (wildbirds.js). Rankkasateella ja luolassa on hiljaista. Yöllä kuuluu vain tuuli, susien ulvonta ja haukunta
// kaukaa ja korppi kerran tai pari yössä (ohjeet 626 ja 628).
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
  constructor(sfx) { this.sfx = sfx; this.t = 8; this.tH = 14; this.vanha = null; this.tB = rnd(40, 120); this.iltaan(); }
  /** Yö alkaa: ensimmäinen ulvonta kuuluu pian, ja korpin huudoille arvotaan hetket (yksi tai kaksi kertaa yössä). */
  iltaan() { this.tU = rnd(12, 35); this.korpit = [rnd(40, 270)]; if (Math.random() < 0.5) this.korpit.push(this.korpit[0] + rnd(70, 210)); this.yoT = 0; }
  // Yön äänet kuuluvat myös silloin, kun hiisi on lähellä (ohje 628)
  yo(dt, luola, sade, P, lauma) {
    const v = (1 - luola) * (1 - 0.5 * sade), S = this.sfx; if (v < 0.3) return;
    const kaukaa = () => { const a = rnd(0, 6.28), d = rnd(70, 110); return { x: P.x + Math.sin(a) * d, y: P.y, z: P.z + Math.cos(a) * d }; }, n = (Math.random() * 4) | 0;
    this.jono = (this.jono || []).filter((q) => (q[0] -= dt) > 0 || q[1]());
    if ((this.tU -= dt) <= 0) {   // lähellä oleva lauma ulvoo ja haukkuu myös itse (wolves.js)
      this.tU = lauma ? rnd(80, 150) : rnd(45, 105); const pos = kaukaa(); S.paikasta(pos).ulvonta(rnd(0.3, 0.55) * v, n);
      if (Math.random() < 0.45) this.jono.push([rnd(2.5, 5), () => { S.paikasta(pos).ulvonta(rnd(0.2, 0.4) * v, n + 1); }]);
    }
    if ((this.tB -= dt) <= 0) { this.tB = rnd(90, 220); const pos = kaukaa(); let t = 0.01; for (let k = 2 + ((Math.random() * 4) | 0); k--; t += rnd(0.38, 0.8)) this.jono.push([t, () => { S.paikasta(pos).haukku(rnd(0.3, 0.5) * v, n); }]); }
    this.yoT += dt; if (this.korpit.length && this.yoT > this.korpit[0]) { this.korpit.shift(); S.lintu('korppi', rnd(0.35, 0.55) * v, rnd(-1, 1), true, true); }
  }
  // paiva 0-1, sade 0-1, rauha 0-1 (hiisi lähellä tai luola = 0)
  update(dt, biome, paiva, sade, rauha, P, lauma, luola = 0) {
    const [taso, laulu, huudot] = ALUE[biome] || [0, 0, null], olot = paiva * rauha * (1 - Math.min(1, sade * 1.4));
    this.sfx.setLinnut(taso * olot * TAUSTA);
    if (dt > 0 && paiva < 0.3 && P) this.yo(dt, luola, sade, P, lauma);
    if (biome !== this.vanha) { this.vanha = biome; if (biome === BIOME.AARNI) this.tH = Math.min(this.tH, rnd(3, 7)); }   // metsään astuttaessa kuuluu pian ensimmäinen raakaisu
    if (dt <= 0 || !huudot || olot < 0.25) return;
    if ((this.t -= dt) <= 0) { this.t = rnd(18, 45); if (Math.random() < laulu) this.sfx.lintu('laulu', rnd(0.3, 0.5) * olot, rnd(-1, 1), true); }
    if ((this.tH -= dt) > 0) return;
    const aarni = biome === BIOME.AARNI; this.tH = aarni ? rnd(9, 24) : rnd(15, 45);
    let q = Math.random() * Object.values(huudot).reduce((s, n) => s + n, 0);
    for (const k in huudot) if ((q -= huudot[k]) <= 0) { this.sfx.lintu(k, rnd(0.42, 0.75) * (0.5 + 0.5 * olot), rnd(-1, 1), true, aarni); return; }
  }
}
