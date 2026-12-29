// Rasahdukset pimeässä metsässä (ohjeet 626–627): oksan napsahdus tai lehtien kahina pelaajan selän takana. Usein siellä ei ole mitään, joten
// pelaaja ei voi olla varma. Kun petoja on oikeasti lähellä, tekaistuja ääniä ei tule: silloin kuuluvat hiiden (hiisi.js) ja hiipivien susien omat.
const rnd = (a, b) => a + Math.random() * (b - a);

export class Rasahdukset {
  constructor(game) { this.g = game; this.t = rnd(40, 120); this.tS = 6; this.jatko = null; }
  update(dt) {
    const g = this.g, P = g.player, p = P.pos; if (dt <= 0 || !P.alive || g.world.caves?.inside) return;
    if (this.jatko && (this.jatko.t -= dt) <= 0) { const j = this.jatko; this.jatko = null; g.sfx.paikasta(j.pos).rasahdus(j.v); }
    if (g.sky.night < 0.6) return;
    let lahin = null, ld = 34; for (const w of g.wolves.list) if (!w.dead) { const d = Math.hypot(w.pos.x - p.x, w.pos.z - p.z); if (d < ld) { ld = d; lahin = w; } }
    if (lahin) {   // hiipivä susi
      if ((this.tS -= dt) <= 0) { this.tS = rnd(5, 13); if (lahin.pack.mood === 'stalk' && lahin.speed > 0.3 && ld > 6) g.sfx.paikasta(lahin.pos)[Math.random() < 0.7 ? 'kahina' : 'rasahdus'](Math.max(0.2, 0.9 - ld / 40)); }
      return;
    }
    if (g.sky.forest < 0.3 || g.hiisi.dread > 0.1 || g.hiisi.list.some((h) => !h.dead && Math.hypot(h.pos.x - p.x, h.pos.z - p.z) < 34)) return;
    if ((this.t -= dt) > 0) return; this.t = rnd(100, 280);
    if (g.campfires.lit.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 9) || g.builds?.roofed(p.x, p.y + 1, p.z)) return;   // tulen ääressä ja katon alla on rauha
    const e = g.camera.matrixWorld.elements, a = Math.atan2(e[8], e[10]) + rnd(-0.7, 0.7), d = rnd(8, 15), pos = { x: p.x + Math.sin(a) * d, y: p.y, z: p.z + Math.cos(a) * d }, v = rnd(0.4, 0.75);   // kameran +z osoittaa taakse
    if (Math.random() < 0.5) g.sfx.paikasta(pos).rasahdus(v); else { g.sfx.paikasta(pos).kahina(v); if (Math.random() < 0.5) this.jatko = { t: rnd(1, 2.4), pos, v }; }
  }
}
