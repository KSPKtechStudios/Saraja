// Reppu: 32 paikkaa. Paikat 0–7 ovat pikavalikko (repun alarivi), 8–31 repun kolme riviä.
// Jokainen paikka on null tai { k: esineen tunniste, n: määrä, f?: astian sisältö (FILLS) }. Esineet pinoutuvat esinekohtaiseen enimmäismäärään.

import { VALTIT } from './valtti.js';
import { TYOKALUT, tylsa } from './tyokalut.js';
import { VAATTEET, OSAT } from './vaatteet.js';
import { KEHI } from './kehitys.js';
export const HOTBAR_N = 8;
export const INV_N = 32;
export const CHEST_N = 24;   // kirstu: kokonainen repullinen (6 × 4)

export const ITEMS = {
  puu: { kind: 'Materiaali', name: 'Puu', stack: 50, desc: 'Tavallista metsäpuuta. Tikkuja saa kaupan päälle.' },
  ydinpuu: { kind: 'Materiaali', name: 'Hirsipuu', stack: 30, desc: 'Vanhan hongan pihkaista sydänpuuta. Kestää pidempään kuin rakentajansa.' },
  jalopuu: { kind: 'Materiaali', name: 'Jalopuu', stack: 30, desc: 'Työpöydällä siloteltua koivua. Liian hienoa polttopuuksi.' },
  kivi: { kind: 'Materiaali', name: 'Kivi', stack: 50, desc: 'Kova, painava ja aina tiellä.' },
  mustikka: { kind: 'Ruoka', name: 'Mustikka', stack: 30, desc: 'Maukkaita metsämarjoja, jotka tahraavat tehokkaasti vaatteet.' },
  vadelma: { kind: 'Ruoka', name: 'Vadelma', stack: 30, desc: 'Makeita marjoja koivulehdosta. Piikit kuuluvat hintaan.' },
  lakka: { kind: 'Ruoka', name: 'Lakka', stack: 30, desc: 'Suon kultaa.' },
  paisti: { kind: 'Ruoka', name: 'Riistapaisti', stack: 20, desc: 'Kunnon pala hirveä tai peuraa. Tällä jaksaa.' },
  paistettuliha: { kind: 'Ruoka', name: 'Paistettu liha', stack: 20, desc: 'Pieni mutta mureva suupala.' },
  raakaliha: { kind: 'Materiaali', name: 'Riistaliha', stack: 20, desc: 'Komea kimpale hirveä tai peuraa. Kaipaa vielä nuotiota.' },
  liha: { kind: 'Materiaali', name: 'Liha', stack: 20, desc: 'Jäniksestä tai linnusta. Tällä ei suurta väkeä ruokita.' },
  nahka: { kind: 'Materiaali', name: 'Nahka', stack: 20, desc: 'Sitkeää nahkaa. Haisee vielä vähän entiselle omistajalleen.' },
  hoyhen: { kind: 'Materiaali', name: 'Höyhen', stack: 50, desc: 'Kevyt sulka, joka lähtee ensimmäisen tuulen mukaan.' },
  luu: { kind: 'Materiaali', name: 'Luu', stack: 30, desc: 'Tukeva luu. Koirakin olisi kateellinen.' },
  sieni: { kind: 'Ruoka', name: 'Sieni', stack: 30, desc: 'Metsän antimia. Tämä on niitä syötäviä, luultavasti.' },
  tuohi: { kind: 'Materiaali', name: 'Tuohi', stack: 40, desc: 'Koivun kuorta, joka syttyy vaikka sateessa.' },
  pihka: { kind: 'Materiaali', name: 'Pihka', stack: 30, desc: 'Tahmeaa havupuun pihkaa. Lähtee käsistä ehkä ensi viikolla.' },
  soihtu: { kind: 'Työkalu', name: 'Soihtu', stack: 1, desc: 'Tuohta ja pihkaa kepin nokassa. Näyttää tien ja pitää sudet kauempana.' },
  sammunutsoihtu: { kind: 'Työkalu', name: 'Sammunut soihtu', stack: 1, desc: 'Märkä keppi. Nuotiolla siitä saa taas soihdun.' },
  keihas: { kind: 'Ase', name: 'Keihäs', stack: 1, desc: 'Pitkä varsi ja terävä kivikärki. Mitä kauempana peto pysyy, sitä parempi.' },
  jousi: { kind: 'Ase', name: 'Jousi', stack: 1, desc: 'Taipuisaa puuta ja nahkajänne. Hiljainen metsästäjän ase.' },
  kivipuukko: { kind: 'Ase', name: 'Kivipuukko', stack: 1, desc: 'Pieni mutta terävä. Ilman tätä saalis jää nylkemättä.' },
  kivikirves: { kind: 'Työkalu', name: 'Kivikirves', stack: 1, desc: 'Ei mikään laadukkain työkalu, mutta ajaa asiansa.' },
  nuija: { kind: 'Ase', name: 'Nuija', stack: 1, desc: 'Alkeellinen mutta ajaton ase.' },
  puumiekka: { kind: 'Ase', name: 'Puumiekka', stack: 1, desc: 'Tylsä kuin mikä, mutta nopea kädessä. Iskun ehtii torjua sillä helpommin kuin muilla aseilla.' },
  puukilpi: { kind: 'Suoja', name: 'Puukilpi', stack: 1, desc: 'Viisi lautaa ja nahkareunus. Kevyt kantaa, ja sillä voi myös tönäistä.' },
  sarvikilpi: { kind: 'Suoja', name: 'Hirvensarvikilpi', stack: 1, desc: 'Raskas tornikilpi, jonka edessä on kaksi hirvensarvea ristissä. Lyöjä katuu.' },
  nahkahattu: { kind: 'Vaate', name: 'Nahkakypärä', stack: 1, desc: 'Paksua vuotaa kahdessa kerroksessa. Kulmalevy suojaa nenää, joka on murtunut jo kerran.' },
  nahkatakki: { kind: 'Vaate', name: 'Nahkatakki', stack: 1, desc: 'Kahdesta eri vuodasta ommeltu takki, joka menee kiinni luunapeilla. Helma jäi suoristamatta.' },
  nahkahousut: { kind: 'Vaate', name: 'Nahkahousut', stack: 1, desc: 'Pehmeäksi hangatut housut, joissa on jo kaksi paikkaa. Sääskikin joutuu yrittämään.' },
  nahkasaappaat: { kind: 'Vaate', name: 'Nahkasaappaat', stack: 1, desc: 'Vuota kääritty jalan ympäri ja sidottu narulla. Hiertävät ensimmäisen viikon.' },
  tuohihattu: { kind: 'Vaate', name: 'Tuohihattu', stack: 1, desc: 'Kulkijan hattu punotusta tuohesta. Sade valuu lieriltä taakse eikä niskaan.' },
  tuohivirsut: { kind: 'Vaate', name: 'Tuohivirsut', stack: 1, desc: 'Tuohisuikaleista punotut jalkineet, jotka pysyvät paikoillaan nahkapauloilla. Vedenpitäviksi niitä ei voi väittää.' },
  kivilapio: { kind: 'Työkalu', name: 'Kivilapio', stack: 1, desc: 'Litteä kivi kepin päässä. Kuoppa kerrallaan.' },
  kivikuokka: { kind: 'Työkalu', name: 'Kivikuokka', stack: 1, desc: 'Kankea kuokka kovaan maahan. Selkä ei kiitä.' },
  vasara: { kind: 'Työkalu', name: 'Vasara', stack: 1, desc: 'Kivi, keppi ja nahkahihna. Näillä on rakennettu kokonaisia kyliä.' },
  puunuoli: { kind: 'Ammus', name: 'Puunuoli', stack: 40, desc: 'Suora tikku, jossa on kivikärki. Kannattaa kerätä talteen.' },
  tulinuoli: { kind: 'Ammus', name: 'Tulinuoli', stack: 40, desc: 'Puunuoli, jonka kärjen takana on pihkaan kastettua tuohta. Tuulella kannattaa katsoa, mitä on takana.' },
  // Kvartsiketju (taso 2): suoni kalliossa -> tulenteko (nuotio + vesi tuohiastiasta) -> sarvihakku (avain sarvikuokka) -> kvartsi -> kvartsikirves (avain hiottukirves)
  sarvi: { kind: 'Materiaali', name: 'Hirvensarvi', stack: 10, desc: 'Hirven lujat ja komeat sarvet. Painavat enemmän kuin luulisi.' },
  kvartsi: { kind: 'Materiaali', name: 'Kvartsi', stack: 30, desc: 'Maidonvalkoista ja kiveäkin kovempaa. Särmät viiltävät varomattoman sormet.' },
  // taso 3, tulossa: ei vielä löydettävissä, joten Löydöt-sivu ei laske sitä mukaan
  rauta: { kind: 'Materiaali', name: 'Rauta', stack: 20, tulossa: true, desc: 'Suomalmista sulatettu ja kangeksi taottu. Ruostuu, jos sen unohtaa sateeseen.' },
  tuohiastia: { kind: 'Työkalu', name: 'Tuohiastia', stack: 1, desc: 'Pihkalla tiivistetty tuohirove. Ei vuoda, ainakaan paljon.' },
  sarvikuokka: { kind: 'Työkalu', name: 'Sarvihakku', stack: 1, desc: 'Hirven komeat sarvet kepin päässä. Tämä hakku halkaisee kovemmatkin kivet.' },
  hiottukirves: { kind: 'Työkalu', name: 'Kvartsikirves', stack: 1, desc: 'Hiottu kvartsiterä ja tukeva varsi. Vanhatkin hongat kaatuvat.' },
};

// Aseiden ja työkalujen arvot (main.js käyttää näitä osumissa; tietoruutu näyttää ne).
// dmg = vahinko eläimiin, foe = vahinko hiisiin, reach = ulottuvuus (m), chop/mine = puunkaadon / louhinnan teho
// (iskun vähentämät kestopisteet; ilman axe-merkintää puihin osuu vain pehmeisiin taimiin), t = iskun kesto (s), tier = työkalutaso: kovat puut (honka, kelo) vaativat
// tason 2 kirveen (rautakausi, tulossa). Kivikauden välineet ovat tasoa 1.
export const WEAPONS = {
  // Yhteiset mittarit (ohje 333): dmg = vahinko (sama kaikkiin kohteisiin), t = yhden iskun kesto (s), reach = ulottuvuus (m),
  // suoja = torjunnasta läpi tuleva osuus vahingosta. Vain kilpi pysäyttää iskun: muilla läpi tulee 62-85 % (ohje 523). Jokaisen aseen oma etu on valtti.js:ssä.
  // paino = kuinka paljon osuma täyttää vihollisen horjahdusmittaria (horjahdus.js)
  // huti = hudin horjahdus osumahetkestä (s, oletus 0,6; pelissä 75 %), jona ei voi lyödä. Huti maksaa puolet lisää kestävyyttä (player.js struck)
  // tree = vahinko isoon puuhun muulla kuin kirveellä (naarmu; taimet ja suopuut kaatuvat chop-arvolla)
  _nyrkki: { dmg: 9, paino: 11, reach: 2.4, suoja: 0.85, chop: 1, mine: 1, t: 0.55, tier: 1, tree: 0.02, huti: 0.35 },
  // puukko: nopea ja lyhyt, vähän voimaa iskua kohti
  kivipuukko: { dmg: 13, paino: 13, reach: 2.0, suoja: 0.8, chop: 1, mine: 1, t: 0.48, st: 7, tree: 0.01, huti: 0.35 },
  kivikirves: { dmg: 26, paino: 32, reach: 2.4, suoja: 0.72, chop: 2, mine: 1, t: 0.98, huti: 0.6, st: 17, tier: 1, axe: true },
  nuija: { dmg: 24, paino: 44, reach: 2.4, suoja: 0.68, chop: 1, mine: 1, t: 0.68, st: 14, tree: 0.08, huti: 0.55 },   // nopea taisteluase: st = iskun kestävyys (oletus 18)
  // puumiekka: parry = ajoitetun torjunnan aika (s, muilla 0,17, player.js PARRY_T; tiukennettu ohjeessa 536)
  puumiekka: { dmg: 21, paino: 24, reach: 2.7, suoja: 0.62, chop: 1, mine: 1, t: 0.54, st: 10, tree: 0.01, huti: 0.42, parry: 0.24 },
  // puukilpi: työntö paljain käsin (push = kuinka paljon kauemmas kohde lentää);
  // suojaSt = torjutun iskun kestävyys (muilla 10, player.js SUOJA_ST)
  puukilpi: { dmg: 8, paino: 40, reach: 2.2, chop: 1, mine: 1, t: 0.58, st: 13, tree: 0.01, huti: 0.4, push: 2.4, suoja: 0.08, suojaSt: 9, parry: 0.22 },
  // hirvensarvikilpi: raskas ja hidas; piikit = vahinko lyöjälle, kun isku osuu kilpeen; sivu = kuinka sivulta kilpi vielä peittää
  sarvikilpi: { dmg: 14, paino: 46, reach: 2.3, chop: 1, mine: 1, t: 0.8, st: 17, tree: 0.02, huti: 0.55, push: 1.5, suoja: 0.1, suojaSt: 11, parry: 0.18, piikit: 10, sivu: -0.35 },
  // dig = maan työkalu: isku maahan ei ole huti
  kivilapio: { dmg: 14, paino: 26, reach: 2.6, suoja: 0.72, chop: 1, mine: 1, t: 0.86, huti: 0.6, st: 7, tree: 0.02, dig: true },
  kivikuokka: { dmg: 18, paino: 28, reach: 2.5, suoja: 0.75, chop: 1, mine: 1, t: 0.88, huti: 0.6, st: 8, tree: 0.03, dig: true },
  keihas: { dmg: 28, paino: 26, reach: 3.3, suoja: 0.68, chop: 1, mine: 1, t: 0.8, huti: 0.55, st: 17, tree: 0.02 },
  // soihtu ei ole ase: pieni vahinko ja nopea huitominen, mutta palava soihtu sytyttää osuman saaneen (palo.js)
  soihtu: { dmg: 8, paino: 10, reach: 2.4, suoja: 0.82, chop: 1, mine: 1, t: 0.56, st: 8, tree: 0.01, huti: 0.45 },
  sammunutsoihtu: { dmg: 8, paino: 10, reach: 2.4, suoja: 0.82, chop: 1, mine: 1, t: 0.56, st: 8, tree: 0.01, huti: 0.45 },
  vasara: { dmg: 9, paino: 14, reach: 2.4, suoja: 0.8, chop: 1, mine: 2, t: 0.55, tree: 0.06 },
  // louhi = louhintaiskun kesto (s): hidas isku olan takaa kiveen; taisteluisku on nopeampi (t)
  sarvikuokka: { dmg: 23, paino: 32, reach: 2.4, suoja: 0.72, chop: 1, mine: 2, t: 0.84, huti: 0.6, st: 18, tree: 0.04, pry: true, louhi: 1.45 },
  hiottukirves: { dmg: 31, paino: 36, reach: 2.4, suoja: 0.7, chop: 3, mine: 1, t: 0.98, huti: 0.6, st: 17, tier: 2, axe: true },
  // jousi: vahinko nuolta kohti (arrows.js), t = veto + laukaisu (bowfight.js); ei lyö, joten isku ei koskaan tule tätä kautta
  jousi: { dmg: 30, paino: 22, reach: 40, suoja: 0.85, chop: 1, mine: 1, t: 0.88 },
};

// Jousen nuolet (arrows.js): v = lähtönopeus (m/s). Tulinuoli on kärkipainoinen ja heikompi osumassa, mutta sytyttää kohteen (palo.js).
export const NUOLET = { puunuoli: { dmg: 30, v: 36 }, tulinuoli: { dmg: 22, v: 32, palo: 30 } };

// Tietoruudun speksit: [nimi, arvo tekstinä, palkin täyttö 0-1 tai null]
export function itemStats(k, foods, s = null) {
  const W = WEAPONS[k], out = [], pil = (n, d) => n.toFixed(d).replace('.', ',');
  const Y = TYOKALUT[k];
  if (Y) {   // työkalu: tehokkuus, työtahti, kestävyys ja työhön liittyvä valtti
    if (Y.kesto) {
      const power = W.axe ? W.chop : W.mine, w = Math.min(Y.kesto, s?.w || 0), rate = 1 / (W.louhi || W.t);
      out.push(['Tehokkuus', tylsa(s) ? '×' + pil(power / 2, 1) : '×' + power, power / (tylsa(s) ? 2 : 1) / 3], ['Työtahti', pil(rate, 1) + ' / s', rate]);
      out.push(['Kestävyys', `${Y.kesto - w} / ${Y.kesto}`, 1 - w / Y.kesto]);
    }
    out.push([Y.valtti[0], Y.valtti[1], 'valtti', Y.valtti[2]]);
    if (Y.kesto && s?.w > 0) out.push([`Teroita (1 ${ITEMS[Y.hoito].name.toLowerCase()})`, '', 'nappi']);
  } else if (W) {   // ase: kaikille samat neljä, sitten oma valtti
    out.push(['Vahinko', String(W.dmg), W.dmg / 36], ['Nopeus', pil(1 / W.t, 1) + ' / s', 1 / W.t / 2.1]);
    out.push(['Ulottuvuus', W.reach > 9 ? 'kauas' : pil(W.reach, 1) + ' m', W.reach / 3.5], ['Torjunta', Math.round((1 - W.suoja) * 100) + ' %', 1 - W.suoja]);
    const V = VALTIT[k];
    if (V) out.push([V.nimi, V.n ? '+' + V.n : V.arvo, 'valtti', V.ehto]);
  } else if (VAATTEET[k]) {   // vaate: suoja, paikka ja valtti
    const V = VAATTEET[k];
    out.push(['Suoja', Math.round(V.suoja * 100) + ' %', V.suoja / 0.2], ['Pukeutuu', OSAT[V.osa], null]);
    if (V.valtti) out.push([V.valtti[0], V.valtti[1], 'valtti', V.valtti[2]]);
  } else if (foods[k]) {
    const f = foods[k];
    out.push(['Parantaa heti', '+' + Math.round((f.heal || 0) + f.fill * 0.25), ((f.heal || 0) + f.fill * 0.25) / 30]);
    if (f.st) out.push(['Kestävyysbonus', '+' + f.st + ` (${(f.dur || 240) / 60} min)`, f.st / 30]);
    if (f.hp) out.push(['Elinvoimabonus', '+' + f.hp + ` (${(f.dur || 240) / 60} min)`, f.hp / 30]);
  }
  const it = ITEMS[k];
  if (it.stack > 1) out.push(['Pinoutuu', String(it.stack), null]);
  return out;
}

// Valmistus: yksinkertaiset esineet tehdään käsin repussa, `penkki`-reseptit vain työpöydällä (ohje 344).
// `vain`: aineeksi käy juuri tämä puulaatu (muuten puun tilalle käy mikä tahansa puu)
export const RECIPES = [
  { out: 'kivipuukko', n: 1, need: { puu: 1, kivi: 2 } },
  { out: 'kivikirves', n: 1, need: { puu: 3, kivi: 2 } },
  { out: 'nuija', n: 1, need: { puu: 4 } },
  { out: 'puumiekka', n: 1, need: { puu: 5 } },
  { out: 'puukilpi', n: 1, penkki: true, need: { puu: 6, nahka: 1 } },
  { out: 'sarvikilpi', n: 1, penkki: true, need: { puu: 4, sarvi: 2 } },
  { out: 'kivilapio', n: 1, penkki: true, need: { puu: 3, kivi: 2 } },
  { out: 'kivikuokka', n: 1, penkki: true, need: { puu: 3, kivi: 3 } },
  { out: 'vasara', n: 1, need: { puu: 2, kivi: 3 } },
  { out: 'puunuoli', n: 10, need: { puu: 2, kivi: 1 } },
  { out: 'tulinuoli', n: 5, penkki: true, need: { puunuoli: 5, tuohi: 1, pihka: 1 } },
  { out: 'keihas', n: 1, penkki: true, need: { puu: 3, kivi: 2 } },
  { out: 'jousi', n: 1, need: { puu: 6, nahka: 1 } },
  { out: 'soihtu', n: 1, need: { puu: 1, tuohi: 1, pihka: 1 } },
  { out: 'tuohiastia', n: 1, need: { tuohi: 2, pihka: 1 } },
  { out: 'sarvikuokka', n: 1, penkki: true, need: { sarvi: 1, puu: 2, nahka: 1 } },
  { out: 'nahkahattu', n: 1, penkki: true, need: { nahka: 2 } },
  { out: 'nahkatakki', n: 1, penkki: true, need: { nahka: 5, luu: 1 } },
  { out: 'nahkahousut', n: 1, penkki: true, need: { nahka: 3, luu: 1 } },
  { out: 'nahkasaappaat', n: 1, penkki: true, need: { nahka: 3, pihka: 2 } },
  { out: 'tuohihattu', n: 1, penkki: true, need: { tuohi: 8 } },
  { out: 'tuohivirsut', n: 1, penkki: true, need: { tuohi: 6, nahka: 1 } },
  { out: 'jalopuu', n: 2, penkki: true, vain: true, need: { puu: 2, tuohi: 4 } },
  { out: 'hiottukirves', n: 1, penkki: true, need: { puu: 3, kivi: 2, kvartsi: 2, nahka: 1 } },
];

export const ANY_WOOD = ['puu', 'jalopuu', 'ydinpuu'];
const ADD_ORDER = Array.from({ length: INV_N }, (_, i) => i);                 // pikavalikko ensin, sitten reppu
const TAKE_ORDER = [...Array.from({ length: INV_N - HOTBAR_N }, (_, i) => INV_N - 1 - i), ...Array.from({ length: HOTBAR_N }, (_, i) => HOTBAR_N - 1 - i)];

// Täyttö: astia on yksi esine, jonka paikalla voi olla sisältö f (paikka { k, n, f }). Sisältöjä voi lisätä
// tähän tauluun (nimi, tunnuslause ja kuvaus korvaavat esineen omat). Kuvake ja malli: avain "k.f" (vkey).
export const FILLS = {
  tuohiastia: {
    vesi: { name: 'Tuohiastia (vettä)', desc: 'Rantavettä tuohirovessa. Kuuma kallio halkeaa tästä.' },
  },
};
export const FILL_KEYS = Object.entries(FILLS).flatMap(([k, o]) => Object.keys(o).map((f) => `${k}.${f}`));
export const vkey = (s) => (s ? (s.f ? `${s.k}.${s.f}` : s.k) : undefined);
export const itemInfo = (s) => ({ ...ITEMS[s.k], ...(s.f ? FILLS[s.k]?.[s.f] : null) });
export const itemInfoKey = (key) => { const [k, f] = (key || '').split('.'); return itemInfo({ k, f }); };
const same = (a, b) => a.k === b.k && (a.f || null) === (b.f || null);
const cell = (s) => (s ? (s.w ? [s.k, s.n, s.f || 0, s.w] : s.f ? [s.k, s.n, s.f] : [s.k, s.n]) : 0);
// sama esine toiseen ruutuun: f = astian sisältö, w = työkalun kuluma (tyokalut.js)
export const cellOf = (h, n = h.n) => ({ k: h.k, n, ...(h.f ? { f: h.f } : null), ...(h.w ? { w: h.w } : null) });
// tallennuksesta: vanha "vesiastia" oli oma esineensä (v0.91.7 asti) -> tuohiastia, jossa on vettä
export function readCell(s) {
  if (!s) return null;
  if (s[0] === 'vesiastia') return { k: 'tuohiastia', n: s[1], f: 'vesi' };
  if (!ITEMS[s[0]]) return null;
  const c = { k: s[0], n: s[1] };
  if (s[2] && FILLS[s[0]]?.[s[2]]) c.f = s[2];
  if (s[3] > 0 && TYOKALUT[s[0]]?.kesto) c.w = +s[3];
  return c;
}
export const writeCell = cell;

export class Inventory {
  constructor() {
    this.slots = new Array(INV_N).fill(null);
    this.found = new Set();   // löydetyt materiaalit ja esineet (Löydöt-sivu, reseptien avautuminen)
    this.nahty = null;        // tarkastellut reseptit ja rakennuspalat (avaus.js)
    this.ver = 0;   // kasvaa jokaisesta muutoksesta (käyttöliittymä piirtää uudelleen)
    this.ext = null;   // avoimen kirstun paikat: indeksit INV_N.. viittaavat niihin (siirrot, pikasiirto)
  }

  changed() { this.ver++; }
  // Askartelun "puu" = mikä tahansa puu: halvin kuluu ensin (rakennuspalat vaativat oman puulaatunsa: count/remove)
  need(k) { return k === 'puu' ? ANY_WOOD.reduce((n, w) => n + this.count(w), 0) : this.count(k); }
  takeNeed(k, n, slots = this.slots) {
    if (k !== 'puu') return this.remove(k, n, slots);
    for (const w of ANY_WOOD) { const m = Math.min(n, this.countIn(slots, w)); if (m > 0) { this.remove(w, m, slots); n -= m; } }
    return n <= 0;
  }
  count(k) { let n = 0; for (const s of this.slots) if (s && s.k === k) n += s.n; return n; }
  // astioiden määrä, joissa on sisältö f (null = tyhjä)
  countFill(k, f = null) { let n = 0; for (const s of this.slots) if (s && s.k === k && (s.f || null) === f) n += s.n; return n; }
  // vaihtaa yhden astian sisällön from -> to (null = tyhjä); palauttaa false, jos sopivaa astiaa ei ollut
  setFill(k, from, to) {
    for (const i of TAKE_ORDER) {
      const s = this.slots[i];
      if (!s || s.k !== k || (s.f || null) !== from) continue;
      if (to) s.f = to; else delete s.f;
      this.changed();
      return true;
    }
    return false;
  }

  // lisää ruudullisen { k, n, f } (myös täytetty astia); palauttaa määrän, joka ei mahtunut
  addCell({ k, n, f, w }) {
    if (!f && !w) return this.add(k, n);
    for (const i of ADD_ORDER) if (n > 0 && !this.slots[i]) { this.slots[i] = cellOf({ k, n, f, w }); n = 0; this.found.add(k); }
    this.changed();
    return n;
  }

  // lisää esineitä; palauttaa määrän, joka ei mahtunut
  add(k, n, slots = this.slots) {
    const max = ITEMS[k]?.stack || 1;
    for (const i of ADD_ORDER) {
      const s = slots[i];
      if (n <= 0) break;
      if (s && s.k === k && !s.f && s.n < max) { const m = Math.min(n, max - s.n); s.n += m; n -= m; }
    }
    for (const i of ADD_ORDER) {
      if (n <= 0) break;
      if (!slots[i]) { const m = Math.min(n, max); slots[i] = { k, n: m }; n -= m; }
    }
    if (slots === this.slots) { this.found.add(k); this.changed(); }
    return n;
  }

  // resepti on tiedossa, kun kaikki sen aineet on joskus löydetty
  tuntee(r) { return Object.keys(r.need).every((k) => this.found.has(k)); }
  knows(r) { return KEHI.auki || this.tuntee(r); }
  // rakennuspalojen aineet: kehittäjän ilmainen rakentaminen ei vaadi eikä kuluta mitään
  riittaa(k, n) { return KEHI.ilmainen || this.count(k) >= n; }
  kuluta(k, n) { if (!KEHI.ilmainen) this.remove(k, n); }

  // poistaa esineitä (repusta ensin, sitten pikavalikosta); palauttaa false jos ei ollut tarpeeksi
  remove(k, n, slots = this.slots) {
    if (this.countIn(slots, k) < n) return false;
    for (const i of TAKE_ORDER) {
      const s = slots[i];
      if (n <= 0) break;
      if (!s || s.k !== k) continue;
      const m = Math.min(n, s.n); s.n -= m; n -= m;
      if (s.n <= 0) slots[i] = null;
    }
    if (slots === this.slots) this.changed();
    return true;
  }
  countIn(slots, k) { let n = 0; for (const s of slots) if (s && s.k === k) n += s.n; return n; }

  // poistaa paikasta i yhden (esim. syöty marja)
  takeAt(i, n = 1) {
    const s = this.slots[i];
    if (!s || s.n < n) return false;
    s.n -= n; if (s.n <= 0) this.slots[i] = null;
    this.changed();
    return true;
  }

  have(k, vain) { return vain ? this.count(k) : this.need(k); }
  hasAll(need, vain) { return KEHI.ilmainen || Object.entries(need).every(([k, n]) => this.have(k, vain) >= n); }
  // voiko reseptin valmistaa: aineet riittävät ja tulos mahtuu, kun aineet on ensin otettu
  canCraft(r) {
    if (!this.hasAll(r.need, r.vain)) return false;
    const sim = this.slots.map((s) => (s ? { ...s } : null));
    if (!KEHI.ilmainen) for (const [k, n] of Object.entries(r.need)) r.vain ? this.remove(k, n, sim) : this.takeNeed(k, n, sim);
    return this.add(r.out, r.n, sim) === 0;
  }
  craft(r) {
    if (!this.canCraft(r)) return -1;
    if (!KEHI.ilmainen) for (const [k, n] of Object.entries(r.need)) r.vain ? this.remove(k, n) : this.takeNeed(k, n);
    const amount = (s) => (s && s.k === r.out ? s.n : 0);
    const before = this.slots.map(amount);
    this.add(r.out, r.n);
    // paikka, johon tulos meni (animaatiota varten)
    return this.slots.findIndex((s, i) => amount(s) > before[i]);
  }

  // siirto paikasta a paikkaan b: tyhjään siirtyy, samaan esineeseen pinoutuu, muuten vaihtaa paikkaa.
  // Palauttaa paikat, joihin tuli muutos.
  at(i) { return i < INV_N ? this.slots[i] : this.ext?.[i - INV_N] ?? null; }
  put(i, v) { if (i < INV_N) this.slots[i] = v; else if (this.ext) this.ext[i - INV_N] = v; }
  move(a, b) {
    if (a === b || (!this.ext && Math.max(a, b) >= INV_N)) return [];
    const A = this.at(a), B = this.at(b);
    if (!A) return [];
    if (B && same(B, A)) {
      const max = ITEMS[A.k]?.stack || 1, m = Math.min(A.n, max - B.n);
      if (m <= 0) { this.put(a, B); this.put(b, A); }
      else { B.n += m; A.n -= m; if (A.n <= 0) this.put(a, null); }
    } else { this.put(a, B); this.put(b, A); }
    this.changed();
    return [a, b];
  }

  // pikasiirto pikavalikon ja repun välillä (Shift+klikkaus); palauttaa paikat, joihin esine meni
  // kirstu auki: reppu <-> kirstu; muuten pikavalikko <-> reppu
  quick(i) {
    const s = this.at(i);
    if (!s) return [];
    const bagIdx = [...Array(INV_N - HOTBAR_N).keys()].map((x) => x + HOTBAR_N), hbIdx = [...Array(HOTBAR_N).keys()];
    const target = this.ext ? (i >= INV_N ? [...bagIdx, ...hbIdx] : this.ext.map((_, j) => INV_N + j)) : i < HOTBAR_N ? bagIdx : hbIdx;
    const max = ITEMS[s.k]?.stack || 1, hit = [];
    for (const j of target) {
      const t = this.at(j);
      if (s.n <= 0) break;
      if (t && same(t, s) && t.n < max) { const m = Math.min(s.n, max - t.n); t.n += m; s.n -= m; hit.push(j); }
    }
    for (const j of target) {
      if (s.n <= 0) break;
      if (!this.at(j)) { this.put(j, cellOf(s)); s.n = 0; hit.push(j); }
    }
    if (s.n <= 0) this.put(i, null);
    if (hit.length) this.changed();
    return hit;
  }

  toJSON() { return { slots: this.slots.map(cell), found: [...this.found], ...(this.nahty ? { nahty: [...this.nahty] } : null) }; }
  load(data) {
    this.slots.fill(null);
    this.found = new Set(((data && data.found) || []).filter((k) => ITEMS[k]));
    this.nahty = data && Array.isArray(data.nahty) ? new Set(data.nahty) : null;
    if (data && Array.isArray(data.slots)) {
      // v0.37.0:n risut olivat oma esineensä; nyt risusta saa puuta
      data.slots.forEach((s) => { if (s && s[0] === 'risu') s[0] = 'puu'; });
      data.slots.forEach((s, i) => { const c = readCell(s); if (c && i < INV_N) { this.slots[i] = c; this.found.add(c.k); } });
    } else if (data) {
      // vanha tallennus: { puu: 12, kivi: 3, ... } -> pinotaan paikkoihin
      for (const k of ['puu', 'kivi', 'mustikka', 'lakka']) if (data[k] > 0) this.add(k, data[k]);
    }
    this.changed();
  }
}
