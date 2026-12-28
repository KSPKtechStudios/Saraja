// Saavutukset: avataan kerran (tallessa selaimessa), avautuessa ruudun yläreunaan liukuu ilmoitus ja soi ääni.
import { ikkuna } from './uiskin.js';
import { saavutusKuva, lukkoAukeaa } from './valikko/ikonit.js';
import { A } from './asetukset.js';

export const ACHIEVEMENTS = [
  { id: 'tervetuloa', name: 'Tervetuloa Sarajaan', desc: 'Saavuit saarelle tyhjin käsin.' },
  { id: 'muinaismuistoja', name: 'Muinaismuistoja', desc: 'Löysit kalliomaalauksen tuhansien vuosien takaa.' },
  { id: 'kvartsi', name: 'Kiveä kovempi', desc: 'Mursit kallion tulella ja vedellä ja irrotit siitä kvartsin.' },
  { id: 'pelto', name: 'Ensimmäinen pelto', desc: 'Raivasit metsän maasta oman viljelymaan.' },
  { id: 'saarenkiertaja', name: 'Saaren tuntija', desc: 'Löysit saaren kaikki erilaiset maisemat.' },
];
const KEY = 'saraja-saavutukset';
const SHOW_MS = 5200;

export class Achievements {
  constructor(game) {
    this.g = game;
    try { this.got = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { this.got = {}; }
    this.queue = [];
    this.el = document.getElementById('ach');
  }
  has(id) { return !!this.got[id]; }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.got)); } catch { /* ei tallennustilaa */ } }
  reset() { this.got = {}; this.save(); }

  unlock(id) {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a || this.has(id)) return false;
    this.got[id] = Date.now();
    this.save();
    this.queue.push(a);
    if (!this.busy) this.next();
    return true;
  }

  // Ilmoitukset yksi kerrallaan: liukuu alas, pysyy hetken ja nousee pois
  next() {
    if (this.queue.length && this.g.biomimerkki?.esilla) { this.busy = true; setTimeout(() => this.next(), 400); return; }   // biomin merkki on samassa kohdassa: odotetaan
    const a = this.queue.shift();
    if (!a) { this.busy = false; return; }
    this.busy = true;
    this.el.querySelector('.ach-icon').replaceChildren(A.rauha ? saavutusKuva(a.id, true) : lukkoAukeaa(a.id));
    this.el.querySelector('.ach-name').textContent = a.name;
    this.el.querySelector('.ach-desc').textContent = a.desc;
    this.el.classList.remove('hidden', 'out');
    ikkuna(this.el);
    this.el.classList.add('in');
    this.g.sfx.uiSound('saavutus', this.g.sfx.ACH_VOL);
    setTimeout(() => {
      this.el.classList.replace('in', 'out');
      setTimeout(() => { this.el.classList.add('hidden'); this.next(); }, 700);
    }, SHOW_MS);
  }
}
