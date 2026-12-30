// Rasahdukset pimeässä metsässä (ohjeet 626–627 ja 632–633): oksan napsahdus tai lehtien kahina pelaajan selän takana. Usein siellä ei ole
// mitään, joten pelaaja ei voi olla varma. Harvoin tulee säikäytys: musiikki ja tuuli vaimenevat hetkeksi, ja sitten jotain tapahtuu aivan selän takana.
const rnd = (a, b) => a + Math.random() * (b - a);

export class Rasahdukset {
  constructor(game) { this.g = game; this.t = rnd(20, 60); this.tS = 6; this.tY = rnd(120, 260); this.jono = []; this.vika = -1; }
  // Paikka selän takana, d m päässä (kameran +z osoittaa taakse)
  takana(d, k = 0.7) { const p = this.g.player.pos, e = this.g.camera.matrixWorld.elements, a = Math.atan2(e[8], e[10]) + rnd(-k, k); return { x: p.x + Math.sin(a) * d, y: p.y, z: p.z + Math.cos(a) * d }; }
  update(dt) {
    const g = this.g, P = g.player, p = P.pos; if (dt <= 0) return;
    if (!P.alive || g.world.caves?.inside) { this.jono.length = 0; return; }
    if (this.jono.length) this.jono = this.jono.filter((q) => (q[0] -= dt) > 0 || q[1]());
    if (g.sky.night < 0.6) return;
    const vali = (o) => Math.hypot(o.pos.x - p.x, o.pos.z - p.z); let lahin = null, ld = 34; for (const w of g.wolves.list) if (!w.dead) { const d = vali(w); if (d < ld) { ld = d; lahin = w; } }
    if (lahin) {   // hiipivä susi
      if ((this.tS -= dt) <= 0) { this.tS = rnd(5, 13); if (lahin.pack.mood === 'stalk' && lahin.speed > 0.3 && ld > 6) g.sfx.paikasta(lahin.pos)[Math.random() < 0.7 ? 'kahina' : 'rasahdus'](Math.max(0.25, 0.9 - ld / 40)); }
      return;
    }
    const my = g.sky.myrskyYo || 0; dt *= 1 + 0.9 * my;   // ukkosmyrskyn yönä useammin ja myös avomaalla (ohje 649)
    if ((g.sky.forest < 0.15 && my < 0.5) || g.hiisi.list.some((h) => !h.dead && h.noticed && !(h.lost > 0) && vali(h) < 30)) return;   // jahti käynnissä: ei tekaistuja. Vaaniva hiisi ei estä.
    if (g.campfires.lit.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 9) || g.builds?.roofed(p.x, p.y + 1, p.z)) return;   // tulen ääressä ja katon alla on rauha
    if ((this.tY -= dt) <= 0) { this.tY = rnd(170, 420); this.t = Math.max(this.t, rnd(30, 60)); this.saikayta(); return; }
    if ((this.t -= dt) > 0) return; this.t = rnd(40, 120);
    const pos = this.takana(rnd(7, 13)), v = rnd(0.55, 0.9) * (1 + 0.3 * my);
    if (Math.random() < 0.5) g.sfx.paikasta(pos).rasahdus(v); else { g.sfx.paikasta(pos).kahina(v); if (Math.random() < 0.5) this.jono.push([rnd(1, 2.4), () => { g.sfx.paikasta(pos).rasahdus(v); }]); }
  }
  // 0 = paksu oksa katkeaa aivan takana, 1 = jokin ryntää kohti pensaikossa ja pysähtyy, 2 = napsahdus ja murahdus. Sama ei tule kahdesti peräkkäin.
  saikayta(k = (this.vika + 1 + ((Math.random() * 2) | 0)) % 3) {
    this.vika = k; const S = this.g.sfx, J = this.jono, t0 = rnd(1.6, 3), soi = (t, pos, f) => J.push([t0 + t, () => { f(S.paikasta(pos())); }]); S.hiljenna(t0 + 3.5);
    if (k === 0) { let q; const pos = () => (q ||= this.takana(rnd(3, 4.5), 0.5)); soi(0, pos, (s) => s.katkeaa(1)); soi(rnd(0.5, 0.8), pos, (s) => s.kahina(0.7)); }
    else if (k === 1) { const a = rnd(-0.5, 0.5), n = 6; for (let i = 0; i < n; i++) soi(i * 0.17, () => { const q = this.takana(11 - i * 1.6, 0); const p = this.g.player.pos, x = q.x - p.x, z = q.z - p.z; return { x: p.x + x * Math.cos(a) + z * Math.sin(a), y: p.y, z: p.z + z * Math.cos(a) - x * Math.sin(a) }; }, (s) => s.ryntays(0.45 + i * 0.11)); soi(n * 0.17 + 0.05, () => this.takana(2.8, 0.3), (s) => s.katkeaa(0.75)); }
    else { let q; const pos = () => (q ||= this.takana(rnd(4, 6), 0.6)); soi(0, pos, (s) => s.rasahdus(1.4)); soi(rnd(0.7, 1.1), pos, (s) => { s.hiisimurina(0.8, 1); }); }
  }
}
