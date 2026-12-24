// Päävalikon uutiset: päivitykset, kirjoitukset ja ilmoitukset. Sisältö tulee koonnista (tools/lue-uutiset.mjs).
// Oikeassa yläkulmassa vuorottelevat kuvan teksti ja lyhyt uutinen (valikko.js), ja Uutiset-sivulla jutut ovat kokonaan.
import { linjaan } from '../menu.js';
import { osa } from './lista.js';

export const UUTISET = __UUTISET__;   // eslint-disable-line no-undef
export const KIERTAA = Math.min(6, UUTISET.length);   // montako ensimmäistä juttua näkyy vuorollaan yläkulmassa
const PITUUS = 130;                                   // yläkulman tekstin enimmäispituus merkkeinä
const tieto = (u) => `${u.laji} ${u.pvm}`;

// yksi juttu kokonaan (Uutiset-sivulla)
export const juttu = (u) => osa('article', '', linjaan(osa('h3', '', u.nimi)), osa('p', 'tieto', tieto(u)), ...u.osat.map(([alku, t]) => (alku ? osa('p', '', osa('b', '', alku), ' ' + t) : osa('p', '', t))));

// yläkulmaan: päivityksestä muutosten nimet, kirjoituksesta ensimmäiset virkkeet, jotka mahtuvat
function lyhyt(u) {
  const nimet = u.osat.map(([a]) => a.replace(/:$/, '')).filter(Boolean);
  if (nimet.length) {
    let s = '', n = 0; for (const x of nimet) { const y = n ? `${s}, ${x[0].toLowerCase()}${x.slice(1)}` : x; if (n && y.length > PITUUS - 12) break; s = y; n++; }
    return s + (n < nimet.length ? ' ja muuta.' : '.');
  }
  let s = ''; for (const v of u.osat[0][1].split(/(?<=[.!?])\s+/)) { if (s && s.length + v.length > PITUUS) break; s += (s ? ' ' : '') + v; }
  return s;
}
export const nosto = (i) => { const u = UUTISET[i]; return [linjaan(osa('b', '', u.nimi)), osa('p', '', lyhyt(u)), osa('p', 'tieto', tieto(u))]; };
