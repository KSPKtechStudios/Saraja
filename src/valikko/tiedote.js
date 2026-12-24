// Uutisikkuna päävalikon rivien vieressä: päivitykset, kirjoitukset ja ilmoitukset vuorotellen. Sisältö tulee koonnista
// (tools/lue-uutiset.mjs). Osoitin ikkunan päällä pysäyttää vaihtumisen.
import { A } from '../asetukset.js';
import { linjaan, fontsReady } from '../menu.js';
import { paneeli, fitUnit, onSkin, installSkin } from '../uiskin.js';
import { osa } from './lista.js';

export const UUTISET = __UUTISET__;   // eslint-disable-line no-undef
const VAIHTO = 14, IKKUNASSA = 6;     // sekuntia yhtä juttua kohden ja montako uusinta juttua kiertää
const kappale = ([alku, teksti]) => (alku ? osa('p', '', osa('b', '', alku), ' ' + teksti) : osa('p', '', teksti));
const tieto = (u) => `${u.laji} ${u.pvm}`;

// yksi juttu kokonaan (Uutiset-sivulla)
export const juttu = (u) => osa('article', '', linjaan(osa('h3', '', u.nimi)), osa('p', 'tieto', tieto(u)), ...u.osat.map(kappale));

export class Tiedote {
  constructor(aani) {
    this.i = 0; this.t = 0; this.n = Math.min(IKKUNASSA, UUTISET.length); this.tieto = osa('p', 'tieto'); this.nimi = osa('h3'); this.teksti = osa('div', 'teksti'); this.luku = osa('span', 'luku');
    const nuoli = (merkki, nimi, k) => { const b = osa('button', 'nuoli', merkki); b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-label', nimi); b.addEventListener('pointerdown', (e) => e.preventDefault()); b.addEventListener('pointerenter', aani.selaa); b.addEventListener('click', () => { aani.paina(); this.selaa(k); }); return b; };
    this.ali = osa('div', 'tali'); this.sisus = osa('div', 'tsis', this.tieto, this.nimi, this.teksti);
    this.el = osa('aside', 'tiedote', this.sisus, osa('div', 'tala', this.ali, osa('div', 'selaus', nuoli('‹', 'Edellinen', -1), this.luku, nuoli('›', 'Seuraava', 1)))); this.el.setAttribute('aria-label', 'Uutiset');
    this.el.addEventListener('pointerenter', () => { this.paalla = true; }); this.el.addEventListener('pointerleave', () => { this.paalla = false; this.t = 0; });
    installSkin(); onSkin(() => this.pohja()); fontsReady.then(() => this.mitoita()); addEventListener('resize', () => this.pohja()); this.nayta();
  }
  get nyt() { return this.i; }
  pohja() { this.mitoita(); const sc = fitUnit(); if (this.el.offsetWidth) paneeli(this.el, this.el.offsetWidth / sc, this.el.offsetHeight / sc, sc, [], 0); }
  mitoita() { const t = this.teksti; t.classList.toggle('jatkuu', t.scrollHeight > t.clientHeight + 2); }   // liian pitkä teksti häipyy alareunasta
  nayta() {
    const u = UUTISET[this.i]; this.t = 0; this.tieto.textContent = tieto(u); linjaan(this.nimi, u.nimi).textContent = u.nimi; this.luku.textContent = `${this.i + 1} / ${this.n}`;
    this.teksti.replaceChildren(...u.osat.map(kappale)); this.mitoita();
  }
  selaa(k) {
    this.i = (this.i + k + this.n) % this.n; this.t = 0; clearTimeout(this.vaihtuu); this.sisus.classList.add('pois'); this.vaihtuu = setTimeout(() => { this.nayta(); this.sisus.classList.remove('pois'); }, 160);
  }
  // valikon silmukka: seuraava juttu, kun edellinen on ollut esillä tarpeeksi kauan
  kay(dt) { if (!this.paalla && !A.rauha && this.n > 1 && (this.t += Math.min(dt, 0.25)) > VAIHTO) this.selaa(1); }
}
