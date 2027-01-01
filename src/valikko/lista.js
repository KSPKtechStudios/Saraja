// Valintalista päävalikkoon ja tauolle. Valittu rivi on kohdistettu painike ja oranssi.
// Hiiri, nuolet, W ja S sekä Tab siirtävät samaa valintaa. Enter ja välilyönti avaavat, Esc palaa.
import { linjaan } from '../menu.js';

export const osa = (tag, luokka, ...sisalto) => { const e = document.createElement(tag); if (luokka) e.className = luokka; e.append(...sisalto.filter((x) => x != null)); return e; };

export class Lista {
  // kohdat: [{ id, nimi, ala (lisätieto toisella palstalla), aja, luokka, kentta (syöttökenttä painikkeen tilalla), paikka (alarivi, johon rivi lisätään),
  //   kuva ja laatikko (kuvalaatta nimen tilalla ja ruudukko, johon se lisätään) }]. sarakkeita: kuvalaattojen määrä rivillä
  // esc: Esc-näppäimen toiminto; paalla(): kuunteleeko lista näppäimiä juuri nyt; aani: { selaa, paina }
  constructor({ kohdat, alku, esc, paalla, aani, nimi }) {
    Object.assign(this, { esc, paalla, aani }); this.el = osa('nav', 'lista'); this.el.setAttribute('aria-label', nimi); this.avattu = performance.now(); this.valittu = null;
    this.rivit = kohdat.map((k) => {
      const t = k.kentta ? osa('span', 't', k.nimi) : linjaan(osa('span', 't', k.nimi)), b = k.kentta || osa('button', '', t), e = k.kentta ? osa('label', 'rivi kentta', t, b) : b;
      if (!k.kentta) { b.type = 'button'; b.classList.add('rivi'); if (k.ala) b.append(osa('span', 'ala', k.ala)); b.addEventListener('click', () => this.aja(r)); }
      if (k.kuva) { t.replaceWith(k.kuva); b.setAttribute('aria-label', k.nimi); }
      if (k.luokka) e.classList.add(k.luokka);
      (k.paikka || k.laatikko || this.el).append(e);
      const r = { ...k, b, e, t };
      e.addEventListener('pointermove', (q) => { if (q.pointerType === 'mouse' && !k.kentta) this.valitse(r); }); b.addEventListener('focus', () => this.valitse(r, false));
      return r;
    });
    this.nappain = this.nappain.bind(this); addEventListener('keydown', this.nappain);
    this.valitse(this.rivit.find((r) => r.id === alku) || this.rivit[0], false);
  }
  valitse(r, aani = true) {
    if (r === this.valittu) return; const v = this.valittu; this.valittu = r;
    for (const q of this.rivit) { q.e.classList.toggle('on', q === r); if (!q.kentta) q.b.tabIndex = q === r ? 0 : -1; }
    if (v) r.b.focus({ preventScroll: true }); if (v && aani) this.aani.selaa(); this.muuttui?.(r);
  }
  kohdista() { this.valittu.b.focus({ preventScroll: true }); }
  aja(r) {   // listan avannut painallus (esim. kaksoisnapsautus) ei saa osua heti uuteen riviin
    if (!r?.aja || performance.now() - this.avattu < 250) return; this.valitse(r, false); this.aani.paina(); r.aja(r);
  }
  nappain(e) {
    if (!this.paalla() || e.ctrlKey || e.metaKey || e.altKey) return;
    const l = this.rivit, i = l.indexOf(this.valittu), c = e.code, kirjoittaa = this.valittu.kentta;
    const askel = c === 'ArrowDown' || (c === 'KeyS' && !kirjoittaa) || (c === 'Tab' && !e.shiftKey) ? 1 : c === 'ArrowUp' || (c === 'KeyW' && !kirjoittaa) || (c === 'Tab' && e.shiftKey) ? -1 : 0;
    const sivulle = this.valittu.paikka && !kirjoittaa ? (c === 'ArrowRight' ? 1 : c === 'ArrowLeft' ? -1 : 0) : 0;   // alarivin painikkeet ovat vierekkäin
    if (this.sarakkeita && (askel || c === 'ArrowRight' || c === 'ArrowLeft' || c === 'KeyA' || c === 'KeyD') && c !== 'Tab') return this.ruudukossa(c, e);
    if (askel && this.vierita) this.vierita.scrollBy({ top: askel * innerHeight * 0.18, behavior: 'smooth' });   // pitkä teksti: nuolet vierittävät
    else if (sivulle) { if (l[i + sivulle]?.paikka) this.valitse(l[i + sivulle]); } else if (askel) this.valitse(l[(i + askel + l.length) % l.length]);
    else if (c === 'Enter' || c === 'NumpadEnter' || (c === 'Space' && !kirjoittaa)) { if (!e.repeat) this.aja(this.valittu); }
    else if (c === 'Escape' && this.esc) { if (!e.repeat) { this.aani.paina(); this.esc(); } }
    else return;
    e.preventDefault();
  }
  // Kuvalaatat: nuolet liikkuvat ruudukossa, ja alimman rivin alla on alarivi
  ruudukossa(c, e) {
    e.preventDefault(); const l = this.rivit, n = l.filter((r) => r.laatikko).length, s = this.sarakkeita, i = l.indexOf(this.valittu), sivu = c === 'ArrowRight' || c === 'KeyD' ? 1 : c === 'ArrowLeft' || c === 'KeyA' ? -1 : 0, alas = c === 'ArrowDown' || c === 'KeyS';
    let j = i + sivu;
    if (!sivu && i >= n) j = alas ? i : Math.min(n - 1, Math.floor((n - 1) / s) * s + i - n);
    else if (!sivu) j = alas ? (Math.floor(i / s) === Math.floor((n - 1) / s) ? n : Math.min(n - 1, i + s)) : i - s;
    if (j >= 0 && j < l.length && (!sivu || (i < n) === (j < n))) this.valitse(l[j]);
  }
  pois() { removeEventListener('keydown', this.nappain); for (const r of this.rivit) r.e.remove(); this.el.remove(); }
}
