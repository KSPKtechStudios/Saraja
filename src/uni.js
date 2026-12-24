// Nukkuminen (ohje 402): laverilla voi nukkua illasta aamuun. Silmäluomet painuvat kiinni, aika hyppää aamuun ja kaikki, mikä yössä
// kuluu (nuotiot, lahoaminen, ruokien vaikutukset), kuluu myös nukkuessa. Samat luomet räpsähtävät valvottajan haukotuksesta.
const KIINNI = 1.1, PIMEA = 0.9, AUKI = 1.5, RAPAYS = 1.7;   // s
const AAMU = 0.249;                                            // juuri ennen auringonnousua: päivä vaihtuu itse (sky.js)
const pehmea = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

export class Uni {
  constructor(game) {
    this.g = game; this.t = -1; this.r = -1;
    this.el = document.createElement('div'); this.el.id = 'luomet'; this.el.innerHTML = '<i></i><i></i>'; document.body.appendChild(this.el);
  }
  alku(paiva) { this.t = this.r = -1; this.nukuttu = false; this.paiva = paiva; this.luomet(0); }

  get vasynyt() { const t = this.g.sky.t; return t > 0.74 || t < 0.21; }
  luomet(k) { this.el.style.visibility = k > 0.001 ? 'visible' : 'hidden'; for (const [i, e] of [...this.el.children].entries()) e.style.transform = `translateY(${(i ? -1 : 1) * k * 100}%)`; }
  rapayta() { if (this.t < 0) this.r = 0; }

  // Laverin E: true, jos uni alkoi
  nukahda() {
    const g = this.g, p = g.player.pos;
    if (this.t >= 0) return true;
    if (!this.vasynyt) { g.ui.toast('Heräät nyt tästä. Nukkua voi illalla.', 'good'); return false; }
    const lahi = (L, r) => (L?.list || []).some((o) => !o.dead && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < r);
    if (lahi(g.hiisi, 16) || lahi(g.wolves, 16) || lahi(g.valvottaja, 9)) { g.ui.toast('Et saa unta, kun jokin vaanii näin lähellä.', 'bad'); return false; }
    this.t = 0; this.r = -1; this.hp = g.player.hp; this.nukkui = false; return true;
  }

  yli() {
    const g = this.g, d = (AAMU - g.sky.t + 1) % 1, s = d * g.sky.dayLength, p = g.player, W = g.weather.cur;
    g.sky.t = AAMU; this.nukuttu = true;
    for (const f of g.campfires.list) if (f.fuel > 0) f.fuel = Math.max(0.05, f.fuel - s);
    if (g.builds) { g.builds.pv += d; g.builds.sade += d * Math.min(1, W.rain); }
    for (const b of p.buffs || []) b.t = Math.max(0.05, b.t - s);
    p.hp = p.maxHp; p.stamina = p.maxSt;
    g.hiisi.clearAll(); g.wolves.clear(); g.valvottaja.clear();
  }

  update(dt) {
    const g = this.g;
    if (g.sky.day !== this.paiva) { this.paiva = g.sky.day; g.valvottaja.aamu(this.nukuttu, g); this.nukuttu = false; g.save(); }
    if (this.t >= 0) {
      this.t += dt;
      if (!this.nukkui && (g.player.hp < this.hp || !g.player.alive)) { this.t = -1; this.luomet(0); return; }   // osuma herättää
      if (!this.nukkui && this.t >= KIINNI + PIMEA * 0.4) { this.nukkui = true; this.yli(); }
      const k = this.t < KIINNI ? pehmea(this.t / KIINNI) : 1 - pehmea((this.t - KIINNI - PIMEA) / AUKI);
      this.luomet(k); if (this.t > KIINNI + PIMEA + AUKI) { this.t = -1; this.luomet(0); }
    } else if (this.r >= 0) {
      // raskas räpäytys: melkein kiinni, raolleen, uudestaan ja hitaasti auki
      this.r += dt; const q = this.r / RAPAYS;
      this.luomet(q < 0.25 ? 0.86 * pehmea(q / 0.25) : q < 0.45 ? 0.86 - 0.4 * pehmea((q - 0.25) / 0.2) : q < 0.6 ? 0.46 + 0.42 * pehmea((q - 0.45) / 0.15) : 0.88 * (1 - pehmea((q - 0.6) / 0.4)));
      if (q >= 1) { this.r = -1; this.luomet(0); }
    }
  }
}
