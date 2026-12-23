// Reppu: 32 paikkaa. Paikat 0–7 ovat pikavalikko (repun alarivi), 8–31 repun kolme riviä.
// Jokainen paikka on null tai { k: esineen tunniste, n: määrä, f?: astian sisältö (FILLS) }. Esineet pinoutuvat esinekohtaiseen enimmäismäärään.

import { VALTIT } from './valtti.js';
import { TYOKALUT, tylsa } from './tyokalut.js';
export const HOTBAR_N = 8;
export const INV_N = 32;
export const CHEST_N = 24;   // kirstu: kokonainen repullinen (6 × 4)

export const ITEMS = {
  puu: { tag: 'Kaiken rakentamisen alku.', kind: 'Materiaali', name: 'Puu', stack: 50, desc: 'Kuusta, leppää, risuja ja nuorta puuta. Pehmeää ja lahoaa ulkona pian: kelpaa alkuun, polttopuuksi ja työkalujen varsiin.' },
  ydinpuu: { tag: 'Petäjän punainen sydän.', kind: 'Materiaali', name: 'Hirsipuu', stack: 30, desc: 'Vanhan hongan ja kelon pihkainen sydänpuu. Lujaa ja lahoa kestävää: kunnon hirsirakenteisiin. Kova puu vaatii paremman kirveen kuin kivikirveen.' },
  jalopuu: { tag: 'Tiivistä, sitkeää ja kaunista.', kind: 'Materiaali', name: 'Jalopuu', stack: 30, desc: 'Koivusta Höyläpenkillä veistetty tiivis ja luja puu (3 puuta ja 1 tuohi). Hienoihin työkaluihin, huonekaluihin ja koristeisiin; ulkona se lahoaa.' },
  kivi: { tag: 'Kova, raskas ja joka paikassa.', kind: 'Materiaali', name: 'Kivi', stack: 50, desc: 'Louhittua kiveä työkalujen teriin ja nuotiokehään.' },
  mustikka: { tag: 'Siniset sormet ja kevyt askel.', kind: 'Ruoka', name: 'Mustikka', stack: 30, desc: 'Kevyt välipala. Pidentää kestävyyspalkkia +15 neljäksi minuutiksi.' },
  vadelma: { tag: 'Makea palkinto piikkien keskeltä.', kind: 'Ruoka', name: 'Vadelma', stack: 30, desc: 'Villivadelmat koivulehdosta. Pidentää kestävyyspalkkia +15 neljäksi minuutiksi.' },
  lakka: { tag: 'Suon kultaa, harvinaista herkkua.', kind: 'Ruoka', name: 'Lakka', stack: 30, desc: 'Suon kulta. Pidentää kestävyyspalkkia +30 neljäksi minuutiksi.' },
  paisti: { tag: 'Nuotion lämpö vatsan pohjalla.', kind: 'Ruoka', name: 'Riistapaisti', stack: 20, desc: 'Nuotiolla paistettua hirveä tai peuraa. Pidentää elinvoimapalkkia +30 neljäksi minuutiksi.' },
  paistettuliha: { tag: 'Pitää nälän loitolla, vaan ei kauaa.', kind: 'Ruoka', name: 'Paistettu liha', stack: 20, desc: 'Paistettua jänistä tai lintua. Pidentää elinvoimapalkkia +10 kahdeksi minuutiksi. Vaikuttaa yhtä aikaa riistapaistin kanssa.' },
  raakaliha: { tag: 'Ei vielä ruokaa. Tuli tekee siitä sellaista.', kind: 'Materiaali', name: 'Riistaliha', stack: 20, desc: 'Hirven ja peuran ruokaisaa lihaa. Paista nuotiolla (E nuotion vieressä) riistapaistiksi.' },
  liha: { tag: 'Enemmän luuta kuin lihaa.', kind: 'Materiaali', name: 'Liha', stack: 20, desc: 'Jäniksen ja lintujen vähäistä lihaa. Kypsyy nuotiolla nopeasti (E nuotion vieressä).' },
  nahka: { tag: 'Lämmin, sitkeä ja aina tarpeen.', kind: 'Materiaali', name: 'Nahka', stack: 20, desc: 'Saaliseläimen nahka. Jousen jänteisiin ja vaatteisiin.' },
  hoyhen: { tag: 'Kevyt kuin lupaus.', kind: 'Materiaali', name: 'Höyhen', stack: 50, desc: 'Linnun siipisulka. Pitää nuolen suorassa lennossa.' },
  luu: { tag: 'Mikään saaliista ei mene hukkaan.', kind: 'Materiaali', name: 'Luu', stack: 30, desc: 'Luusta tehdään kärkiä ja työkaluja.' },
  sieni: { tag: 'Tunne sienesi ennen kuin syöt.', kind: 'Ruoka', name: 'Sieni', stack: 30, desc: 'Metsän sieniä. Parantaa heti 15 elinvoimaa.' },
  tuohi: { tag: 'Syttyy märkänäkin.', kind: 'Materiaali', name: 'Tuohi', stack: 40, desc: 'Koivun kuorta. Sytyke, katteet ja soihdut.' },
  pihka: { tag: 'Puun kultainen veri.', kind: 'Materiaali', name: 'Pihka', stack: 30, desc: 'Havupuun pihkaa. Palaa kauan: soihtuihin ja liimaksi.' },
  soihtu: { tag: 'Pieni tuli pitää pimeän loitolla.', kind: 'Työkalu', name: 'Soihtu', stack: 1, desc: 'Valaisee kädessä yön pimeyttä. Käy myös vasempaan käteen (F). Sammuu veteen.' },
  sammunutsoihtu: { tag: 'Tervas syttyy vielä.', kind: 'Työkalu', name: 'Sammunut soihtu', stack: 1, desc: 'Vesi sammutti soihdun. Sytytä se uudelleen nuotiosta.' },
  keihas: { tag: 'Pidä peto keihään mitan päässä.', kind: 'Ase', name: 'Keihäs', stack: 1, desc: 'Pitkä varsi ja kivikärki. Pitää pedon mitan päässä.' },
  jousi: { tag: 'Hiljainen kuolema kaukaa.', kind: 'Ase', name: 'Jousi', stack: 1, desc: 'Ampuu puunuolia. Hiiren vasen jännittää, ja pohjassa pitämällä voit tähdätä.' },
  kivipuukko: { tag: 'Ilman puukkoa saalis on vain ruho.', kind: 'Ase', name: 'Kivipuukko', stack: 1, desc: 'Lohkottu kiviterä koivukahvassa. Vain puukolla voi nylkeä saaliin (E ruhon vieressä).' },
  kivikirves: { tag: 'Alkukantainen, mutta ajaa asiansa.', kind: 'Työkalu', name: 'Kivikirves', stack: 1, desc: 'Terä on lohkottu kivestä. Kaataa nuoret ja pienet puut, mutta kimpoaa järeistä.' },
  nuija: { tag: 'Yksinkertainen kuin kivi, ja yhtä vakuuttava.', kind: 'Ase', name: 'Nuija', stack: 1, desc: 'Raskas puinen nuija, vuoltu hieman kieroon kasvaneesta puusta.' },
  puumiekka: { tag: 'Ei leikkaa, mutta ehtii väliin.', kind: 'Ase', name: 'Puumiekka', stack: 1, desc: 'Tulessa karkaistu koivumiekka. Ajoitettuun torjuntaan on enemmän aikaa kuin muilla aseilla.' },
  puukilpi: { tag: 'Viisi lautaa sinun ja hampaiden välissä.', kind: 'Suoja', name: 'Puukilpi', stack: 1, desc: 'Vasempaan käteen (F tai hiiren oikea repussa). Paljain käsin sillä voi myös työntää.' },
  sarvikilpi: { tag: 'Lyö vain. Sarvet lyövät takaisin.', kind: 'Suoja', name: 'Hirvensarvikilpi', stack: 1, desc: 'Sarvet ristissä raskaan tornikilven edessä. Vasempaan käteen (F).' },
  kivilapio: { tag: 'Maa antaa periksi, kivi ei.', kind: 'Työkalu', name: 'Kivilapio', stack: 1, desc: 'Ohut liuskelaatta halkaistussa varressa, sidottu nahalla.' },
  kivikuokka: { tag: 'Ensin kuokka, sitten leipä.', kind: 'Työkalu', name: 'Kivikuokka', stack: 1, desc: 'Koivun koukkuhaara, johon on sidottu leveä kiviterä.' },
  vasara: { tag: 'Kivi kepin päässä. Rakentajan paras ystävä.', kind: 'Työkalu', name: 'Vasara', stack: 1, desc: 'Uurrettu rantakivi vitsalla ja nahkahihnalla varressa. Rakentamiseen.' },
  puunuoli: { tag: 'Suora varsi, terävä pää.', kind: 'Ammus', name: 'Puunuoli', stack: 40, desc: 'Suora varsi ja kivikärki.' },
  // Kvartsiketju (taso 2): suoni kalliossa -> tulenteko (nuotio + vesi tuohiastiasta) -> sarvihakku (avain sarvikuokka) -> kvartsi -> kvartsikirves (avain hiottukirves)
  sarvi: { tag: 'Metsän kuninkaan kruunu.', kind: 'Materiaali', name: 'Hirvensarvi', stack: 10, desc: 'Irtoaa kaadetusta hirvestä ehjänä vain harvoin. Sitkeää ja kovaa: siitä tehdään kilpi ja sarvihakku, jolla haljennutta kalliota väännetään irti.' },
  kvartsi: { tag: 'Valkoista kuin jää, kovempaa kuin kivi.', kind: 'Materiaali', name: 'Kvartsi', stack: 30, desc: 'Maitokvartsia kallion suonesta. Kivityökalu ei siihen pysty: kallio haljaistaan tulella ja vedellä ja kvartsi väännetään irti sarvihakulla. Murskatusta kvartsista tulee hiomahiekkaa.' },
  tuohiastia: { tag: 'Kevyt, tiivis ja aina mukana.', kind: 'Työkalu', name: 'Tuohiastia', stack: 1, desc: 'Pihkalla tiivistetty tuohirove. Täytä se vedellä rannassa (E veden äärellä).' },
  sarvikuokka: { tag: 'Siitä, mihin kivi ei pysty.', kind: 'Työkalu', name: 'Sarvihakku', stack: 1, desc: 'Hirvensarvesta tehty hakku. Vääntää tulella haljenneen kvartsin irti kalliosta.' },
  hiottukirves: { tag: 'Kärsivällisyyden terä.', kind: 'Työkalu', name: 'Kvartsikirves', stack: 1, desc: 'Hiottu kvartsiterä. Kaataa myös järeät puut, hongat ja kelot.' },
};

// Aseiden ja työkalujen arvot (main.js käyttää näitä osumissa; tietoruutu näyttää ne).
// dmg = vahinko eläimiin, foe = vahinko hiisiin, reach = ulottuvuus (m), chop/mine = puunkaadon / louhinnan teho
// (iskun vähentämät kestopisteet; ilman axe-merkintää puihin osuu vain pehmeisiin taimiin), t = iskun kesto (s), tier = työkalutaso: kovat puut (honka, kelo) vaativat
// tason 2 kirveen (rautakausi, tulossa). Kivikauden välineet ovat tasoa 1.
// Sarja (ohje 324): jokainen perättäinen osuma sarja-aseella tai nyrkillä maksaa kestävyyttä edellistä enemmän (kerroin osumien määrän mukaan)
export const COMBO_ST = [1, 1.4, 1.9, 2.5, 3.2];
export const WEAPONS = {
  // Yhteiset mittarit (ohje 333): dmg = vahinko (sama kaikkiin kohteisiin), t = yhden iskun kesto (s), reach = ulottuvuus (m),
  // suoja = torjunnasta läpi tuleva osuus vahingosta. Jokaisen aseen oma etu on valtti.js:ssä.
  // huti = horjahduksen kesto osumahetkestä (s, oletus 1,15), jona ei voi lyödä
  // tree = vahinko isoon puuhun muulla kuin kirveellä (naarmu; taimet ja suopuut kaatuvat chop-arvolla)
  _nyrkki: { dmg: 9, reach: 2.4, suoja: 0.5, chop: 1, mine: 1, t: 0.55, tier: 1, tree: 0.02, huti: 0.6 },
  // puukko: nopea ja lyhyt, vähän voimaa iskua kohti
  kivipuukko: { dmg: 11, reach: 2.0, suoja: 0.55, chop: 1, mine: 1, t: 0.56, st: 6, tree: 0.01, huti: 0.65 },
  kivikirves: { dmg: 25, reach: 2.4, suoja: 0.3, chop: 2, mine: 1, t: 1.25, tier: 1, axe: true },
  nuija: { dmg: 25, reach: 2.4, suoja: 0.25, chop: 1, mine: 1, t: 0.92, st: 13, tree: 0.08, huti: 1.1 },   // nopea taisteluase: st = iskun kestävyys (oletus 18)
  // puumiekka: parry = ajoitetun torjunnan aika (s, muilla 0,25, player.js PARRY_T)
  puumiekka: { dmg: 17, reach: 2.7, suoja: 0.2, chop: 1, mine: 1, t: 0.72, st: 9, tree: 0.01, huti: 0.8, parry: 0.36 },
  // puukilpi: työntö paljain käsin (push = kuinka paljon kauemmas kohde lentää);
  // suojaSt = torjutun iskun kestävyys (muilla 14)
  puukilpi: { dmg: 8, reach: 2.2, chop: 1, mine: 1, t: 0.75, st: 12, tree: 0.01, huti: 0.7, push: 2.4, suoja: 0.08, suojaSt: 7 },
  // hirvensarvikilpi: raskas ja hidas; piikit = vahinko lyöjälle, kun isku osuu kilpeen; sivu = kuinka sivulta kilpi vielä peittää
  sarvikilpi: { dmg: 14, reach: 2.3, chop: 1, mine: 1, t: 1.05, st: 17, tree: 0.02, huti: 0.95, push: 1.5, suoja: 0.1, suojaSt: 11, parry: 0.2, piikit: 10, sivu: -0.35 },
  // dig = maan työkalu: isku maahan ei ole huti
  kivilapio: { dmg: 14, reach: 2.6, suoja: 0.28, chop: 1, mine: 1, t: 1.2, st: 14, tree: 0.02, dig: true },
  kivikuokka: { dmg: 18, reach: 2.5, suoja: 0.35, chop: 1, mine: 1, t: 1.25, st: 16, tree: 0.03, dig: true },
  keihas: { dmg: 34, reach: 3.3, suoja: 0.25, chop: 1, mine: 1, t: 1.25, tree: 0.02 },
  // soihtu ei ole ase: pieni vahinko ja nopea huitominen, mutta palava soihtu sytyttää osuman saaneen (palo.js)
  soihtu: { dmg: 8, reach: 2.4, suoja: 0.45, chop: 1, mine: 1, t: 0.84, st: 10, tree: 0.01, huti: 0.85 },
  sammunutsoihtu: { dmg: 8, reach: 2.4, suoja: 0.45, chop: 1, mine: 1, t: 0.84, st: 10, tree: 0.01, huti: 0.85 },
  vasara: { dmg: 9, reach: 2.4, suoja: 0.45, chop: 1, mine: 2, t: 0.55, tree: 0.06 },
  // louhi = louhintaiskun kesto (s): hidas isku olan takaa kiveen; taisteluisku on nopeampi (t)
  sarvikuokka: { dmg: 22, reach: 2.4, suoja: 0.3, chop: 1, mine: 2, t: 1.25, tree: 0.04, pry: true, louhi: 1.9 },
  hiottukirves: { dmg: 30, reach: 2.4, suoja: 0.27, chop: 3, mine: 1, t: 1.25, tier: 2, axe: true },
  // jousi: vahinko nuolta kohti (arrows.js), t = veto + laukaisu (bowfight.js); ei lyö, joten isku ei koskaan tule tätä kautta
  jousi: { dmg: 30, reach: 40, suoja: 0.5, chop: 1, mine: 1, t: 1.04 },
};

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
    out.push(['Vahinko', String(W.dmg), W.dmg / 36], ['Nopeus', pil(1 / W.t, 1) + ' / s', 1 / W.t / 1.9]);
    out.push(['Ulottuvuus', W.reach > 9 ? 'kauas' : pil(W.reach, 1) + ' m', W.reach / 3.5], ['Torjunta', Math.round((1 - W.suoja) * 100) + ' %', 1 - W.suoja]);
    const V = VALTIT[k];
    if (V) out.push([V.nimi, V.n ? '+' + V.n : V.arvo, 'valtti', V.ehto]);
  } else if (foods[k]) {
    const f = foods[k];
    out.push(['Parantaa heti', '+' + Math.round((f.heal || 0) + f.fill * 0.25), ((f.heal || 0) + f.fill * 0.25) / 30]);
    if (f.st) out.push(['Kestävyysbonus', '+' + f.st + ` (${(f.dur || 240) / 60} min)`, f.st / 30]);
    if (f.hp) out.push(['Elinvoimabonus', '+' + f.hp + ` (${(f.dur || 240) / 60} min)`, f.hp / 30]);
  }
  const it = ITEMS[k];
  if (it.stack > 1) out.push(['Pinoutuu', String(it.stack), null]);
  const uses = RECIPES.filter((r) => r.need[k]).map((r) => ITEMS[r.out].name);
  if (uses.length) out.push(['Käytetään', uses.join(', '), null]);
  return out;
}

// Inventaarion oma pieni valmistus: vain yksinkertaisimmat esineet (työpöytä tulee erikseen)
export const RECIPES = [
  { out: 'kivipuukko', n: 1, need: { puu: 1, kivi: 2 } },
  { out: 'kivikirves', n: 1, need: { puu: 3, kivi: 2 } },
  { out: 'nuija', n: 1, need: { puu: 4 } },
  { out: 'puumiekka', n: 1, need: { puu: 5 } },
  { out: 'puukilpi', n: 1, need: { puu: 6, nahka: 1 } },
  { out: 'sarvikilpi', n: 1, need: { puu: 4, sarvi: 2 } },
  { out: 'kivilapio', n: 1, need: { puu: 3, kivi: 2 } },
  { out: 'kivikuokka', n: 1, need: { puu: 3, kivi: 3 } },
  { out: 'vasara', n: 1, need: { puu: 2, kivi: 3 } },
  { out: 'puunuoli', n: 10, need: { puu: 2, kivi: 1 } },
  { out: 'keihas', n: 1, need: { puu: 3, kivi: 2 } },
  { out: 'jousi', n: 1, need: { puu: 6, nahka: 1 } },
  { out: 'soihtu', n: 1, need: { puu: 1, tuohi: 1, pihka: 1 } },
  { out: 'tuohiastia', n: 1, need: { tuohi: 2, pihka: 1 } },
  { out: 'sarvikuokka', n: 1, need: { sarvi: 1, puu: 2, nahka: 1 } },
  { out: 'hiottukirves', n: 1, need: { puu: 3, kivi: 2, kvartsi: 2, nahka: 1 } },
];

export const ANY_WOOD = ['puu', 'jalopuu', 'ydinpuu'];
const ADD_ORDER = Array.from({ length: INV_N }, (_, i) => i);                 // pikavalikko ensin, sitten reppu
const TAKE_ORDER = [...Array.from({ length: INV_N - HOTBAR_N }, (_, i) => INV_N - 1 - i), ...Array.from({ length: HOTBAR_N }, (_, i) => HOTBAR_N - 1 - i)];

// Täyttö: astia on yksi esine, jonka paikalla voi olla sisältö f (paikka { k, n, f }). Sisältöjä voi lisätä
// tähän tauluun (nimi, tunnuslause ja kuvaus korvaavat esineen omat). Kuvake ja malli: avain "k.f" (vkey).
export const FILLS = {
  tuohiastia: {
    vesi: { tag: 'Kylmää vettä kuumalle kivelle.', name: 'Tuohiastia (vettä)', desc: 'Vedellä täytetty tuohiastia. Tulella kuumennettuun kallioon kaadettuna vesi halkaisee kiven.' },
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
  knows(r) { return Object.keys(r.need).every((k) => this.found.has(k)); }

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

  hasAll(need) { return Object.entries(need).every(([k, n]) => this.need(k) >= n); }
  // voiko reseptin valmistaa: aineet riittävät ja tulos mahtuu, kun aineet on ensin otettu
  canCraft(r) {
    if (!this.hasAll(r.need)) return false;
    const sim = this.slots.map((s) => (s ? { ...s } : null));
    for (const [k, n] of Object.entries(r.need)) this.takeNeed(k, n, sim);
    return this.add(r.out, r.n, sim) === 0;
  }
  craft(r) {
    if (!this.canCraft(r)) return -1;
    for (const [k, n] of Object.entries(r.need)) this.takeNeed(k, n);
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

  toJSON() { return { slots: this.slots.map(cell), found: [...this.found] }; }
  load(data) {
    this.slots.fill(null);
    this.found = new Set(((data && data.found) || []).filter((k) => ITEMS[k]));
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
