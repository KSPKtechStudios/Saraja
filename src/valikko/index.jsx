// Päävalikko (React ja Tailwind CSS): tausta, äänet ja yhteys peliin. Näkymät ovat Valikko.jsx:ssä.
// Kerrokset alhaalta ylös: #mbg (taustakuvat, kuvat.js), #msavu (savun reuna ja hiillos, savu.js), #mui (React).
import { createRoot } from 'react-dom/client';
import { MENU_VOL } from '../audio.js';
import { BIOME_NAMES } from '../terrain.js';
import { onAsetus } from '../asetukset.js';
import { pxDev } from '../logo.js';
import { fontsReady } from '../menu.js';
import { Kuvaesitys } from './kuvat.js';
import { Savu } from './savu.js';
import { Valikko } from './Valikko.jsx';

export class Menu {
  constructor(game) {
    this.g = game; this.active = false;
    const $ = (id) => document.getElementById(id);
    this.juuri = $('menu'); this.versio = $('versio').textContent.replace('versio ', '');
    this.tila = { esilla: false, tallennus: null, kuva: null, mitta: 0 };
    this.kuulijat = new Set();
    this.tilaa = (f) => { this.kuulijat.add(f); return () => this.kuulijat.delete(f); };
    this.tilanne = () => this.tila;
    this.mitat();
    this.savu = new Savu($('msavu'), this.pikseli);
    this.esitys = new Kuvaesitys([...this.juuri.querySelectorAll('#mbg .slide')], (kuva) => {
      clearTimeout(this.kuvaT); this.kuvaT = setTimeout(() => this.aseta({ kuva }), this.tila.kuva ? 900 : 0);   // nimi vaihtuu ristihäivytyksen puolivälissä
    });
    createRoot($('mui')).render(<Valikko menu={this} />);
    // Selaimet sallivat äänen vasta ensimmäisen painalluksen jälkeen, joten äänikonteksti avataan silloin (ilman maailman ääniä)
    const heraa = () => { if (this.active) { game.sfx.init(false); game.sfx.menuMusic(true); } };
    addEventListener('pointerdown', heraa, true); addEventListener('keydown', heraa, true);
    const uusiksi = () => { this.mitat(); this.savu.koko(this.pikseli); this.aseta({ mitta: this.tila.mitta + 1 }); };
    addEventListener('resize', uusiksi);
    fontsReady.then(uusiksi);      // logo Cinzelillä heti, kun fontti on ladattu
    onAsetus(() => { if (this.active) this.aseta({}); });
  }
  // Taidepikseli laitepikseleinä: 2, kun näyttö on 1920 x 1080, ja isommalla näytöllä samassa suhteessa. Logo, kuvakkeet ja
  // savu käyttävät samaa kokoa.
  mitat() {
    const dpr = devicePixelRatio || 1;
    this.pikseli = Math.max(pxDev(), Math.round(dpr * Math.min(innerHeight / 540, innerWidth / 960)));
    this.juuri.style.setProperty('--px', this.pikseli / dpr + 'px');
  }
  aseta(o) { this.tila = { ...this.tila, ...o }; this.kuulijat.forEach((f) => f()); }

  // Tallennuksesta näytettävät tiedot. Maailma on ladattu jo valikon taakse, joten maasto on käytettävissä.
  tallennus() {
    const g = this.g, s = g.loadSave(), p = g.player;
    if (!s) return null;
    return { paiva: s.day ?? 1, aika: g.sky.timeName.call({ t: s.t ?? 0.3 }).toLowerCase(), paikka: BIOME_NAMES[g.world.terrain.biome(p.pos.x, p.pos.z, p.pos.y)],
      elo: `${Math.round(p.hp)} / ${p.maxHp}`, seidat: g.blessed.size };
  }

  // Selausääni: vieno, ja nopeasti peräkkäin ylitetyistä riveistä soi enintään yksi 90 ms välein
  hoverSound() {
    const t = performance.now();
    if (t - (this.lastHover || 0) < 90) return;
    this.lastHover = t;
    this.g.sfx.uiSound('naps', MENU_VOL.hover);
  }
  painallus() { this.g.sfx.uiSound('klikkaus', MENU_VOL.press); }

  // Selain sallii sulkea vain skriptin avaaman ikkunan: muuten näytetään hyvästelyruutu
  poistu(jai) {
    try { window.close(); } catch { /* selain ei salli */ }
    setTimeout(() => { if (!window.closed) jai(); }, 150);
  }

  setActive(v) {
    if (v === this.active) return;
    this.active = v;
    this.g.sfx.menuMusic(v);           // takaisin valikkoon: musiikki jatkuu (jos ääni on jo sallittu)
    this.aseta({ esilla: v, tallennus: v ? this.tallennus() : null });
    if (v) { this.esitys.kayntiin(); this.savu.kayntiin(); } else { this.esitys.seis(); this.savu.seis(); }
  }
}
