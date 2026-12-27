// Reseptien ja rakennuspalojen avautuminen (ohje 474). Resepti tai pala tulee tutuksi, kun kaikki sen aineet on joskus löydetty
// (inv.found). Uudesta kerrotaan ilmoituksella, ja valikossa sillä on vihreä merkki, kunnes sitä on tarkasteltu (inv.nahty).
import { RECIPES, ITEMS } from './inventory.js';
import { PIECES } from './building.js';
import { itemIcon } from './itemicons.js';
import { ikkuna } from './uiskin.js';
import { KEHI } from './kehitys.js';

const KERAA = 1.4, ESILLA = 5200;   // samaan ilmoitukseen kootaan 1,4 s sisällä löytyneet
const tunnettu = (inv, p) => Object.keys(p.cost).every((k) => inv.found.has(k));
export const palaTuttu = (inv, p) => KEHI.auki || tunnettu(inv, p);
const palat = PIECES.filter((p) => !p.lyhyt && !p.muoto);

export class Avaus {
  constructor(game) { this.g = game; this.uudet = []; this.t = 0; this.el = document.getElementById('uutta'); }
  tutut() {
    const inv = this.g.inv;
    return [...RECIPES.filter((r) => inv.tuntee(r)).map((r) => 'r:' + r.out), ...palat.filter((p) => tunnettu(inv, p)).map((p) => 'p:' + p.id)];
  }
  uusi(id) { return !KEHI.auki && !!this.g.inv.nahty && !this.g.inv.nahty.has(id); }
  katso(id) { const n = this.g.inv.nahty; if (KEHI.auki || !n || n.has(id)) return false; n.add(id); return true; }

  update(dt) {
    const inv = this.g.inv, F = inv.found;
    if (F !== this.F) {   // peli alkoi tai tallennus ladattiin: jo tutut eivät ole uutisia
      this.F = F; this.n = F.size; this.ennen = new Set(this.tutut()); this.uudet = [];
      inv.nahty ||= new Set(this.ennen);   // vanhassa tallennuksessa ei ole merkintöjä
    } else if (F.size !== this.n) {
      this.n = F.size;
      for (const id of this.tutut()) if (!this.ennen.has(id)) { this.ennen.add(id); this.uudet.push(id); this.t = KERAA; }
    }
    if (this.uudet.length && (this.t -= dt) <= 0 && !this.g.ach.busy) this.ilmoita();
  }

  // Sama paikka kuin saavutuksella, joten ne odottavat toisiaan
  ilmoita() {
    const U = this.uudet.splice(0), res = U.filter((x) => x[0] === 'r').map((x) => x.slice(2)), pal = U.filter((x) => x[0] === 'p').map((x) => PIECES.find((p) => p.id === x.slice(2)).name), ach = this.g.ach, el = this.el;
    const nimet = (L) => (L.length > 4 ? `${L.slice(0, 3).join(', ')} ja ${L.length - 3} muuta` : L.length > 1 ? `${L.slice(0, -1).join(', ')} ja ${L.at(-1)}` : L[0]), iso = res.length ? res.map((k) => ITEMS[k].name) : pal;
    el.querySelector('.ots').textContent = res.length ? (res.length > 1 ? 'Uusia reseptejä löydetty' : 'Uusi resepti löydetty') : pal.length > 1 ? 'Uusia rakennuspaloja löydetty' : 'Uusi rakennuspala löydetty';
    el.querySelector('b').textContent = nimet(iso);
    el.querySelector('.lisa').textContent = res.length && pal.length ? `Rakennuspaloja: ${pal.length > 2 ? pal.length + ' uutta' : nimet(pal)}` : '';
    const px = Math.round(parseFloat(getComputedStyle(el.querySelector('.kuva')).width) * (window.devicePixelRatio || 1));
    el.querySelector('.kuva').replaceChildren(...[res.length ? itemIcon(res[0], px) : null].filter(Boolean));
    el.classList.toggle('kuvaton', !res.length); el.classList.remove('hidden', 'out'); ikkuna(el); el.classList.add('in');
    const sfx = this.g.sfx; sfx.asUi(() => { sfx.tone(587, 0.16, 'triangle', 0.09); sfx.tone(880, 0.3, 'triangle', 0.07, null, 0.11); });
    ach.busy = true;
    setTimeout(() => { el.classList.replace('in', 'out'); setTimeout(() => { el.classList.add('hidden'); ach.next(); }, 700); }, ESILLA);
  }
}

// Merkki poistuu painamalla tai kun osoitin viipyy rivillä hetken
export function tarkastelu(el, id, avaus, valmis) {
  let t = 0; const nyt = () => { clearTimeout(t); if (avaus()?.katso(id)) valmis(); };
  el.addEventListener('pointerdown', nyt); el.addEventListener('pointerenter', () => { clearTimeout(t); t = setTimeout(nyt, 600); }); el.addEventListener('pointerleave', () => clearTimeout(t));
}
