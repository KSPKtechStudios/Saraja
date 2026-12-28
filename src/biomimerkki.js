// Uuden biomin merkki (ohje 554): biomin nimi sen omasta aineesta veistettynä, ilman taustaa, ympärillä musta sumennus. Kuvat tekee tools/piirra_biomikyltit.cjs.
import { BIOME, BIOME_NAMES } from './terrain.js';
import lehto from '../assets/biomit/lehto.png';
import havu from '../assets/biomit/havu.png';
import aarni from '../assets/biomit/aarni.png';
import suo from '../assets/biomit/suo.png';
import vaara from '../assets/biomit/vaara.png';
import tunturi from '../assets/biomit/tunturi.png';
const KYLTTI = { [BIOME.LEHTO]: lehto, [BIOME.HAVU]: havu, [BIOME.AARNI]: aarni, [BIOME.SUO]: suo, [BIOME.VAARA]: vaara, [BIOME.TUNTURI]: tunturi };
// nimen takana hehkuvan soikion sävy (r, g, b)
const HEHKU = { [BIOME.LEHTO]: '236,226,170', [BIOME.HAVU]: '120,190,150', [BIOME.AARNI]: '176,196,96', [BIOME.SUO]: '232,160,72', [BIOME.VAARA]: '236,196,178', [BIOME.TUNTURI]: '170,214,240' };

export class Biomimerkki {
  constructor() { const e = this.el = document.createElement('div'); e.id = 'biomi'; e.className = 'hidden'; document.body.append(e); }
  get esilla() { return !this.el.classList.contains('hidden'); }
  async nayta(b) {
    const e = this.el, k = new Image(); clearTimeout(this.t); k.src = KYLTTI[b]; k.alt = BIOME_NAMES[b]; e.style.setProperty('--hehku', HEHKU[b]); e.replaceChildren(k); e.classList.remove('hidden', 'pois', 'in');
    const oma = this.kuva = k; await k.decode().catch(() => {}); if (oma !== this.kuva) return;
    // kokonainen määrä näytön pikseleitä jokaiselle taidepikselille, noin 2 x 2 pistettä 1080p-ruudulla
    const d = devicePixelRatio || 1; k.style.width = k.naturalWidth * Math.max(1, Math.round(Math.min(innerHeight / 1080, innerWidth / 1920) * 2 * d)) / d + 'px';
    void e.offsetWidth; e.classList.add('in'); this.t = setTimeout(() => { e.classList.add('pois'); this.t = setTimeout(() => this.piilota(), 900); }, 5200);
  }
  piilota() { clearTimeout(this.t); this.kuva = null; this.el.classList.add('hidden'); this.el.classList.remove('in', 'pois'); }
}
