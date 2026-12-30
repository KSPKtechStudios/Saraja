// Vilahdus (ohje 649): ukkosmyrskyn yönä salama paljastaa kaukana hahmon, joka seisoo paikallaan ja katsoo pelaajaa. Seuraavassa salamassa
// se on lähempänä, ja lopulta poissa. Hahmo näkyy vain välähdyksen ajan. Se on pelkkä näky: siihen ei voi osua, eikä se hyökkää.
import { makeHiisi } from './hiisi.js';
import { TYPES } from './world.js';
import { A } from './asetukset.js';
const rnd = (a, b) => a + Math.random() * (b - a), ETAISYYS = [21, 14, 9];

export class Vilahdus {
  constructor(game) { this.g = game; this.t = rnd(25, 60); this.i = 0; this.nakyy = false; this.h = null; this.a = 0; this.ennen = 0; }
  // Avoin paikka kameran edestä: ei puuta edessä, ei tulen valossa eikä vedessä
  paikka(d) {
    const g = this.g, p = g.player.pos, T = g.world.terrain, e = g.camera.matrixWorld.elements, eteen = Math.atan2(-e[8], -e[10]);
    for (let k = 0; k < 14; k++) {
      const a = eteen + rnd(0.1, 0.5) * (Math.random() < 0.5 ? -1 : 1), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, y = T.height(x, z); if (y < 0.3 || Math.abs(y - p.y) > d * 0.3) continue;
      if (g.builds?.near(x, z, 6).length || g.campfires.lit.some((f) => Math.hypot(f.x - x, f.z - z) < 12)) continue;
      let vapaa = true; for (let s = 3; s <= d + 1 && vapaa; s += 3) { const X = p.x + Math.sin(a) * s, Z = p.z + Math.cos(a) * s; if (T.height(X, Z) > p.y + (y - p.y) * s / d + 1 || g.world.nearbyItems(X, Z, 1.6).some((it) => TYPES[it.type]?.tree || it.sy > 1)) vapaa = false; }
      if (vapaa) return { x, y, z };
    }
    return null;
  }
  update(dt) {
    const g = this.g, S = g.sky, P = g.player, k = S.salama?.k || 0, uusi = k > this.ennen + 0.1; this.ennen = k;
    if (this.nakyy && (k < 0.05 * (A.valahdykset ? 1 : 0.3) || !P.alive)) { this.h.group.visible = false; this.nakyy = false; }
    if (this.nakyy) this.h.skin.emissive.setRGB(2.6, 3.1, 4).multiplyScalar(Math.min(1, k * 1.6 / (A.valahdykset ? 1 : 0.3)));
    if (dt <= 0 || S.night < 0.8 || g.weather.cur.synk < 0.5 || !P.alive || g.world.caves?.inside || g.dev?.noFoes) return;
    if (!this.h) { this.h = makeHiisi(); this.h.group.visible = false; this.h.group.scale.setScalar(1.15); const s = this.h.skin; s.emissiveMap = s.map; s.emissiveIntensity = 1;   // sateen kastelema iho kiiltää salamassa, muuten hahmo hukkuisi pimeään maahan
      g.scene.add(this.h.group); }
    if ((this.t -= dt) > 0 || this.nakyy || !uusi || k < 0.3 * (A.valahdykset ? 1 : 0.3)) return;
    const p = P.pos, uhka = g.hiisi.list.some((h) => !h.dead && h.noticed && !(h.lost > 0) && Math.hypot(h.pos.x - p.x, h.pos.z - p.z) < 30);
    if (uhka || g.builds?.roofed(p.x, p.y + 1, p.z)) return;
    const q = this.paikka(ETAISYYS[this.i]); if (!q) return;
    const m = this.h.group; m.position.set(q.x, q.y, q.z); m.rotation.y = Math.atan2(p.x - q.x, p.z - q.z); this.h.mixer.update(rnd(0.1, 1)); m.visible = this.nakyy = true; this.h.skin.emissive.setRGB(2.6, 3.1, 4).multiplyScalar(0.6);
    if (++this.i < ETAISYYS.length && Math.random() < 0.8) { this.t = 1.5; return; }
    // viimeisen jälkeen hiljenee hetkeksi, ja jokin liikkuu selän takana
    const lahella = this.i === ETAISYYS.length; this.i = 0; this.t = rnd(70, 170); if (lahella) g.rasahdukset?.saikayta(2);
  }
}
