// Yksittäinen valikkorivi pelin näkymiin (Sulje, Valmista, Rakenna): sama teksti ja pikseliliekki kuin valintalistassa (lista.js),
// mutta riviä käytetään hiirellä. vaihtui(v): osoitin tuli riville tai lähti siltä.
import { Liekki } from './liekki.js';
import { linjaan } from '../menu.js';

export function rivi(nimi, { luokka = '', aja, vaihtui, perassa } = {}) {
  const b = document.createElement('button'), t = document.createElement('span'), l = new Liekki();
  b.type = 'button'; b.className = 'rivi ' + luokka; t.className = 't'; b.append(l.cv, t); if (perassa) b.append(perassa);
  b.nimea = (s) => { if (t.textContent !== s) { t.textContent = s; linjaan(t); } }; b.nimea(nimi);
  const v = (on) => { on = on && !b.disabled; if (on === b.classList.contains('on')) return; b.classList.toggle('on', on); l.palaa(on); vaihtui?.(on); };
  b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') v(true); }); b.addEventListener('pointerleave', () => v(false));
  b.addEventListener('focus', () => { if (b.matches(':focus-visible')) v(true); }); b.addEventListener('blur', () => v(false));
  b.addEventListener('click', () => { l.leimahda(); aja?.(); });
  b.sammu = () => v(false);
  return b;
}
