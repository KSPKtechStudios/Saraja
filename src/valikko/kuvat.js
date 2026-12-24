// Päävalikon kuvat, niiden nimet ja yksi nippelitieto kuvasta. Kuvat on otettu pelin sisältä kerroksina (tools/menukuvat), ja
// maisema.js herättää ne eloon. Tapahtumat ovat oikealla, koska valikko on vasemmalla.
import hirvi from '../../assets/menu/hirvi.webp'; import hirviT from '../../assets/menu/hirvi_t.webp'; import hirviS from '../../assets/menu/hirvi_s.webp'; import hirviP from '../../assets/menu/hirvi_p.webp'; import hirviH from '../../assets/menu/hirvi_h.webp'; import hirviJ from '../../assets/menu/hirvi.json';
import sudet from '../../assets/menu/sudet.webp'; import sudetT from '../../assets/menu/sudet_t.webp'; import sudetS from '../../assets/menu/sudet_s.webp'; import sudetP from '../../assets/menu/sudet_p.webp'; import sudetH from '../../assets/menu/sudet_h.webp'; import sudetJ from '../../assets/menu/sudet.json';
import hiisi from '../../assets/menu/hiisi.webp'; import hiisiT from '../../assets/menu/hiisi_t.webp'; import hiisiS from '../../assets/menu/hiisi_s.webp'; import hiisiP from '../../assets/menu/hiisi_p.webp'; import hiisiH from '../../assets/menu/hiisi_h.webp'; import hiisiJ from '../../assets/menu/hiisi.json';
import pylvas from '../../assets/menu/pylvas.webp'; import pylvasT from '../../assets/menu/pylvas_t.webp'; import pylvasS from '../../assets/menu/pylvas_s.webp'; import pylvasP from '../../assets/menu/pylvas_p.webp'; import pylvasH from '../../assets/menu/pylvas_h.webp'; import pylvasJ from '../../assets/menu/pylvas.json';
import ukko from '../../assets/menu/ukko.webp'; import ukkoI from '../../assets/menu/ukko_i.webp'; import ukkoS from '../../assets/menu/ukko_s.webp'; import ukkoP from '../../assets/menu/ukko_p.webp'; import ukkoH from '../../assets/menu/ukko_h.webp'; import ukkoJ from '../../assets/menu/ukko.json';
import pirtti from '../../assets/menu/pirtti.webp'; import pirttiT from '../../assets/menu/pirtti_t.webp'; import pirttiS from '../../assets/menu/pirtti_s.webp'; import pirttiP from '../../assets/menu/pirtti_p.webp'; import pirttiH from '../../assets/menu/pirtti_h.webp'; import pirttiJ from '../../assets/menu/pirtti.json';

const K = (kuva, syvyys, taivas, hahmot, tuli, isku) => ({ kuva, syvyys, taivas, hahmot, tuli, isku });
// Säädöt: aallot, huojunta (kasvit), pilvet (nopeus), revontulet, sade, varjo (tekstin tausta), liike (kameran alku ja loppu),
// etaisyys (m, jolla kuva pysyy paikallaan) ja tahtays (kohteen paikka kapeassa ikkunassa, 0-1)
export const KUVAT = [
  { kerrokset: K(hirvi, hirviS, hirviP, hirviH, hirviT), tiedot: hirviJ, nimi: 'Hirvi aamulla', aallot: 0.5, etaisyys: 8.6, tahtays: 0.84,
    tieto: 'Huittisista löytynyt vuolukivinen hirvenpää on yli 8000 vuotta vanha. Hirvi oli kivikauden tärkeimpiä riistaeläimiä.' },
  { kerrokset: K(sudet, sudetS, sudetP, sudetH, sudetT), tiedot: sudetJ, nimi: 'Susien saarto', tahtays: 0.72,
    tieto: 'Suden nimeä vältettiin metsässä, koska sen uskottiin kutsuvan eläimen paikalle. Siksi puhuttiin hukasta.' },
  { kerrokset: K(hiisi, hiisiS, hiisiP, hiisiH, hiisiT), tiedot: hiisiJ, nimi: 'Hiisi aarnimetsässä', tahtays: 0.76, huojunta: 0.0017, varjo: 0.45,
    tieto: 'Hiisi tarkoitti ensin pyhää lehtoa tai kalmistoa. Vasta kristinuskon tultua sana alkoi merkitä pahaa olentoa.' },
  { kerrokset: K(pylvas, pylvasS, pylvasP, pylvasH, pylvasT), tiedot: pylvasJ, nimi: 'Maailmanpylväs', revontulet: true, aallot: 0.34, etaisyys: 9, tahtays: 0.8, liike: { b: [0.012, -0.004, 0.045] },
    tieto: 'Taivaankannen uskottiin lepäävän pylvään varassa ja kiertävän Pohjannaulaa, jonka tunnemme Pohjantähtenä.' },
  { kerrokset: K(ukko, ukkoS, ukkoP, ukkoH, null, ukkoI), tiedot: ukkoJ, nimi: 'Ukon ilma', sade: 1, huojunta: 0.0042, pilvet: 1.5, etaisyys: 9, tahtays: 0.8,
    tieto: 'Maasta löytyneitä kivikirveitä pidettiin salaman jälkinä. Niitä kutsuttiin ukonvaajoiksi ja säilytettiin suojana ukkoselta.' },
  { kerrokset: K(pirtti, pirttiS, pirttiP, pirttiH, pirttiT), tiedot: pirttiJ, nimi: 'Pirtti järven rannalla', aallot: 0.36, tahtays: 0.86,
    tieto: 'Savupirtissä ei ollut piippua, vaan savu päästettiin ulos räppänästä. Itä-Suomessa sellaisissa asuttiin vielä 1800-luvulla.' },
];
