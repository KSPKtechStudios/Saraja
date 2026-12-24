// Päävalikon elävät taustakuvat: hidas työntözoomi ja liuku kuten GTA:n latausruuduissa, ja kuva vaihtuu 11 s välein.
import kuvaHirvi from '../../assets/menu/hirvi.webp';
import kuvaSudet from '../../assets/menu/sudet.webp';
import kuvaHiisi from '../../assets/menu/hiisi.webp';
import kuvaPylvas from '../../assets/menu/pylvas.webp';
import kuvaUkko from '../../assets/menu/ukko.webp';
import kuvaPirtti from '../../assets/menu/pirtti.webp';
import { A } from '../asetukset.js';

// Taustakuvat, niiden nimet ja yksi nippelitieto kuvasta (alapalkissa). Kuvat on otettu pelin sisältä
// (tools/menukuvat): tapahtumat ovat oikealla, koska valikko on vasemmalla.
export const KUVAT = [
  { src: kuvaHirvi, pos: '85% 50%', name: 'Hirvi aamulla',
    fact: 'Hirvi oli kivikauden tärkeimpiä riistaeläimiä, ja sen kuvia on maalattu järvenrantojen kallioihin. Huittisista löytynyt vuolukivinen hirvenpää on yli 8000 vuotta vanha.' },
  { src: kuvaSudet, pos: '75% 50%', name: 'Susien saarto',
    fact: 'Suden nimeä vältettiin metsässä, koska sen uskottiin kutsuvan eläimen paikalle. Siksi puhuttiin hukasta.' },
  { src: kuvaHiisi, pos: '75% 50%', name: 'Hiisi aarnimetsässä',
    fact: 'Hiisi tarkoitti ensin pyhää lehtoa tai kalmistoa. Kristinuskon tultua sana alkoi merkitä pahaa olentoa ja sen asuinpaikkaa.' },
  { src: kuvaPylvas, pos: '80% 50%', name: 'Maailmanpylväs',
    fact: 'Taivaankannen uskottiin lepäävän pylvään varassa ja kiertävän Pohjannaulaa, jonka tunnemme Pohjantähtenä.' },
  { src: kuvaUkko, pos: '80% 50%', name: 'Ukon ilma',
    fact: 'Ukko oli ukkosen ja sateen jumala, joka iski salamat kirveellään tai vasarallaan. Maasta löytyneitä kivikirveitä pidettiin salaman jälkinä ja kutsuttiin ukonvaajoiksi.' },
  { src: kuvaPirtti, pos: '85% 50%', name: 'Pirtti järven rannalla',
    fact: 'Savupirtissä ei ollut piippua, vaan savu päästettiin ulos räppänästä. Itä-Suomessa sellaisissa asuttiin vielä 1800-luvulla.' },
];

const NAKYY = 11;    // s / kuva
const VAIHTO = 1.8;  // ristihäivytys

export class Kuvaesitys {
  constructor(kerrokset, vaihtui) {
    this.kerrokset = kerrokset; this.vaihtui = vaihtui;
    this.pakka = []; this.nyt = -1; this.paalla = 0; this.kello = null; this.kaynnissa = false;
    for (const k of KUVAT) { const im = new Image(); im.src = k.src; }   // esilataus
  }

  // Kuvat sekoitetaan pakaksi: jokainen näytetään kerran ennen toistoa, ja uusi kierros ei ala samalla kuvalla
  // kuin edellinen päättyi. Ensimmäistäkään kuvaa ei tiedä etukäteen.
  nosta() {
    if (!this.pakka.length) {
      const b = KUVAT.map((_, i) => i);
      for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
      if (b.length > 1 && b[b.length - 1] === this.nyt) [b[0], b[b.length - 1]] = [b[b.length - 1], b[0]];
      this.pakka = b;
    }
    return this.pakka.pop();
  }

  kayntiin() {
    if (this.kaynnissa) return;
    this.kaynnissa = true;
    for (const e of this.kerrokset) { e.getAnimations().forEach((a) => a.cancel()); e.style.opacity = 0; }
    this.seuraava(true);
  }
  seis() {
    this.kaynnissa = false; clearTimeout(this.kello);
    this.kerrokset.forEach((e) => e.getAnimations().forEach((a) => a.cancel()));
  }

  // Päällimmäinen kerros häivytetään esiin, ja kuva liikkuu koko näyttöajan: aina sisään ja selvästi yhteen suuntaan
  seuraava(eka = false) {
    if (!this.kaynnissa) return;
    this.nyt = this.nosta();
    const k = KUVAT[this.nyt], e = this.kerrokset[this.paalla], ed = this.kerrokset[1 - this.paalla];
    e.style.backgroundImage = `url(${k.src})`; e.style.backgroundPosition = k.pos;
    e.style.zIndex = 2; ed.style.zIndex = 1;
    const a = Math.random() * Math.PI * 2, x = Math.cos(a) * 2.6, y = Math.sin(a) * 1.56;
    e.getAnimations().forEach((q) => q.cancel());
    e.animate(A.rauha ? [{ transform: 'scale(1.02)' }, { transform: 'scale(1.02)' }]
      : [{ transform: `scale(1.04) translate(${x.toFixed(2)}%, ${y.toFixed(2)}%)` }, { transform: `scale(1.17) translate(${(-x).toFixed(2)}%, ${(-y).toFixed(2)}%)` }],
    { duration: (NAKYY + VAIHTO * 2) * 1000, easing: 'linear', fill: 'forwards' });
    e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: (eka ? 0.4 : VAIHTO) * 1000, easing: 'ease-in-out', fill: 'forwards' });
    if (!eka) ed.animate([{ opacity: 1 }, { opacity: 0 }], { duration: VAIHTO * 1000, delay: VAIHTO * 600, easing: 'ease-in', fill: 'forwards' });
    this.paalla = 1 - this.paalla;
    this.vaihtui(KUVAT[this.nyt]);
    this.kello = setTimeout(() => this.seuraava(), NAKYY * 1000);
  }
}
