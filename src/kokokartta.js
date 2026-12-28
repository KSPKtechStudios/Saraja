// Kehittäjätyökalujen "Näytä koko kartta" (ohje 577): maasto lasketaan suoraan maailmasta näkymän tarkkuudella ja vain näkyvältä alueelta.
// Pelaajan omat löydöt (map.fog) eivät muutu, joten kytkin on turvallinen. Ruudut: PX x PX pikseliä, pikseli 1,5 m * 2^taso.
import { WORLD_RADIUS } from './terrain.js';
const PX = 64, TASOT = 7, MUISTI = 900, BUDJETTI = 8;   // ruutuja muistissa, ms kuvaa kohden

export class KokoKartta {
  constructor(map) { this.map = map; this.ruudut = new Map(); this.kesken = null; }
  taso(m) { return Math.max(0, Math.min(TASOT - 1, Math.round(Math.log2(m / 1.5)))); }
  // ruudut, jotka näkymä (x0..x1, z0..z1 metreinä) tarvitsee tasolla t, keskeltä alkaen
  tarve(t, x0, z0, x1, z1) {
    const s = PX * 1.5 * 2 ** t, n = Math.ceil(WORLD_RADIUS * 2 / s), f = (v) => Math.max(0, Math.min(n - 1, Math.floor((v + WORLD_RADIUS) / s))), L = [];
    const cx = ((x0 + x1) / 2 + WORLD_RADIUS) / s - 0.5, cz = ((z0 + z1) / 2 + WORLD_RADIUS) / s - 0.5;
    if (x1 < -WORLD_RADIUS || z1 < -WORLD_RADIUS || x0 > WORLD_RADIUS || z0 > WORLD_RADIUS) return L;
    for (let j = f(z0); j <= f(z1); j++) for (let i = f(x0); i <= f(x1); i++) L.push([t, i, j, (i - cx) ** 2 + (j - cz) ** 2]);
    return L.sort((a, b) => a[3] - b[3]);
  }
  // Laskee puuttuvia ruutuja: ensin karkea kuva koko näkymästä, sitten tarkka. Palauttaa true, kun jotain valmistui.
  tyosta(x0, z0, x1, z1, m) {
    const loppu = performance.now() + BUDJETTI, t = this.taso(m); let uutta = false;
    while (performance.now() < loppu) {
      if (!this.kesken) {
        const r = [Math.min(TASOT - 1, t + 2), t].flatMap((q, i, a) => (i && q === a[0] ? [] : this.tarve(q, x0, z0, x1, z1))).find(([q, i, j]) => !this.ruudut.has(`${q},${i},${j}`));
        if (!r) break;
        const cv = document.createElement('canvas'); cv.width = cv.height = PX; this.kesken = { r, cv, rivi: 0, H: [], im: new ImageData(PX, PX) };
      }
      const K = this.kesken; this.laske(K);
      if (K.rivi === PX) {
        K.cv.getContext('2d').putImageData(K.im, 0, 0); this.ruudut.set(K.r.slice(0, 3).join(), K.cv); this.kesken = null; uutta = true;
        if (this.ruudut.size > MUISTI) this.ruudut.delete(this.ruudut.keys().next().value);
      }
    }
    return uutta;
  }
  // yksi pikselirivi
  laske(K) {
    const [t, i, j] = K.r, T = this.map.g.world.terrain, s = 1.5 * 2 ** t, X = i * PX, Z = j * PX, H = K.H, d = K.im.data;
    const rivi = (b) => { const R = new Float32Array(PX + 1); for (let a = 0; a <= PX; a++) R[a] = T.height((X + a + 0.5) * s - WORLD_RADIUS, (Z + b + 0.5) * s - WORLD_RADIUS); return R; };
    const b = K.rivi++, A = H[0] || rivi(b), B = rivi(b + 1), k = 1 / 2 ** t; K.H = [B];
    for (let a = 0, o = b * PX * 4; a < PX; a++, o += 4) {
      const h = A[a], raja = (q) => ((q < 0) !== (h < 0) ? q : h + (q - h) * k);   // rinteen jyrkkyys samaksi kuin tarkassa kuvassa, rantaviiva säilyy
      const c = this.map.cellColor(T, (X + a + 0.5) * s - WORLD_RADIUS, (Z + b + 0.5) * s - WORLD_RADIUS, h, raja(A[a + 1]), raja(B[a]), X + a, Z + b);
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
    }
  }
  // g:n origo on (ox, oz) taidepikseleinä, m = metriä taidepikseliä kohden
  piirra(g, ox, oz, w, h, m) {
    const t = this.taso(m), x0 = ox * m, z0 = oz * m, x1 = (ox + w) * m, z1 = (oz + h) * m;
    for (let q = TASOT - 1; q >= t; q--) for (const [, i, j] of this.tarve(q, x0, z0, x1, z1)) {
      const cv = this.ruudut.get(`${q},${i},${j}`); if (!cv) continue;
      const s = PX * 1.5 * 2 ** q, a = Math.round((i * s - WORLD_RADIUS) / m - ox), b = Math.round((j * s - WORLD_RADIUS) / m - oz);
      g.drawImage(cv, a, b, Math.round(((i + 1) * s - WORLD_RADIUS) / m - ox) - a, Math.round(((j + 1) * s - WORLD_RADIUS) / m - oz) - b);
    }
  }
}
