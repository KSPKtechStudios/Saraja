// Biomien löytäminen ja aarnimetsän musiikki (ohje 553).
// Merkki näytetään kerran jokaisesta uudesta biomista (ei niitystä, josta aloitetaan, eikä vesistä), kun siellä on oltu hetki.
// Musiikki: ensimmäisellä käynnillä kappale alkaa 7 sekunnin jälkeen ja soi niin kauan kuin metsässä ollaan. Myöhemmin se soi
// kerran läpi silloin tällöin; odotusaika kuluu vain aarnimetsässä.
import { BIOME } from './terrain.js';
import { MENU_VOL } from './audio.js';
import { Biomimerkki } from './biomimerkki.js';
const LOYDOT = new Set([BIOME.LEHTO, BIOME.HAVU, BIOME.SUO, BIOME.AARNI, BIOME.VAARA, BIOME.TUNTURI]);
const KAIKKI = 5;   // maailmassa on joko vaaroja (uudet) tai tuntureita (vanhat), ei molempia
const VIIVE = 1.5, ALKU = 7, POISSA = 4;                       // s: ennen merkkiä, ennen ensimmäistä soittoa, metsän ulkona ennen hiljenemistä
const odotus = (a, b) => (a + Math.random() * (b - a)) * 60;   // minuutteja -> s

export class Biomit {
  constructor(g, save) {
    this.g = g; this.merkki = g.biomimerkki ||= new Biomimerkki(); this.merkki.piilota();
    this.tunnetut = new Set(save?.biomit || [BIOME.NIITTY]); this.vanha = !!save && !save.biomit;   // vanha tallennus: nykyinen biomi on jo tuttu
    this.kuultu = !!save?.aarnisoitto; this.t = 0; this.metsassa = 0; this.poissa = 0; this.seuraava = odotus(3, 9);
  }
  toJSON() { return [...this.tunnetut]; }
  // kehittäjätyökalut: biomit ovat taas löytämättä, ja aarnimetsän kappale soi kuin ensikäynnillä (ohje 575)
  nollaa() { this.tunnetut = new Set([BIOME.NIITTY]); this.vanha = this.kuultu = false; this.t = this.metsassa = 0; this.merkki.piilota(); this.g.save(); }
  update(dt, biomi, luolassa, valikko) {
    const g = this.g, sfx = g.sfx;
    if (this.tutki !== false && dt > 0) { this.tutki = false; if ([...LOYDOT].filter((b) => this.tunnetut.has(b)).length >= KAIKKI) g.ach?.unlock('saarenkiertaja'); }   // latauksen jälkeen ja jokaisesta löydöstä
    if (this.vanha) { this.vanha = false; this.tunnetut.add(BIOME.NIITTY); this.tunnetut.add(biomi); }
    if (luolassa || !LOYDOT.has(biomi) || this.tunnetut.has(biomi)) this.t = 0;
    else if (!valikko && !g.ach?.busy && !this.merkki.esilla && (this.t += dt) > VIIVE) { this.t = 0; this.tunnetut.add(biomi); this.merkki.nayta(biomi); this.tutki = true; sfx.uiSound('uusiAlue', MENU_VOL.alue); g.save(); }
    const taalla = biomi === BIOME.AARNI && !luolassa;
    if (taalla) { this.metsassa += dt; this.poissa = 0; } else if ((this.poissa += dt) > POISSA) this.metsassa = 0;
    if (!sfx.taustaSoi) {
      if (this.oma) { this.oma = false; this.seuraava = odotus(5, 14); }   // kappale loppui
      if (!taalla) return;
      if (!this.kuultu) { if (this.metsassa >= ALKU) this.oma = sfx.taustaMusiikki(true, true); }
      else if ((this.seuraava -= dt) < 0) this.oma = sfx.taustaMusiikki(true, false);
    } else if (this.poissa > POISSA) { if (!this.kuultu) { this.kuultu = true; g.save(); } sfx.taustaMusiikki(false); }
  }
}
