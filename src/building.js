// Rakennuspalat (vasaran rakennusvalikko). Valikko kuvaa palat niiden omista 3D-malleista (buildui.js).

export const BUILD_CATS = ['Rakennuspalat', 'Kalusteet', 'Mekaniikka'];
// Puulaadut (v0.73): palan puulaatu = sen kalleimman puuaineen laatu (kivi, jos ei puuta).
//   v/h = kantavuuden menetys liitosta kohden pysty- ja sivusuunnassa (ks. builds.js), tint = materiaalin sävy.
//   Pohjana todelliset puulajit (EN 350 -lahonkestävyys): männyn sydänpuu on kotimaisista ainoa luontaisesti
//   lahoa kestävä; kuusi kestää heikosti; koivu ja leppä lahoavat ulkona nopeasti, mutta koivu on lujaa ja sitkeää.
export const WOOD = {
  puu: { name: 'Puu', v: 0.14, h: 0.24, tint: null },
  ydinpuu: { name: 'Hirsipuu', v: 0.08, h: 0.15, tint: [0.98, 0.7, 0.52] },   // punertava, pihkainen männyn sydänpuu
  jalopuu: { name: 'Jalopuu', v: 0.1, h: 0.18, tint: [1, 1, 1, 0.6] },          // vaalea, tiivis koivu
  kivi: { name: 'Kivi', v: 0.05, h: 0.4, tint: null },
  rauta: { name: 'Rauta', v: 0.05, h: 0.2, tint: null },
};
export function pieceWood(p) {
  const c = p?.cost || {};
  return c.rauta ? 'rauta' : c.ydinpuu ? 'ydinpuu' : c.jalopuu ? 'jalopuu' : c.puu ? 'puu' : c.kivi ? 'kivi' : 'puu';
}
// desc: luonnehdinta rakennusvalikon tekniseen korttiin.
// spec: kanto = kantokyky (kg), saa = sään kesto 1–5, luja = lujuus iskuja vastaan 1–5, ika = käyttöikä.
//   (Sään kesto ja käyttöikä ovat vielä tietoa; kuluminen ja tervaus tulevat myöhemmin.)
export const PIECES = [
  { id: 'lattia', cat: 0, name: 'Lankkulattia', cost: { puu: 2 }, desc: 'Tukevaa lankkua jalkojen alle. Parempi kuin sammal.', spec: { kanto: 300, saa: 2, luja: 2, ika: 'Kohtalainen' } },
  { id: 'kivilattia', cat: 0, name: 'Kiveys', cost: { kivi: 3 }, desc: 'Tasaiseksi ladottua kiveä. Kestää mitä vain, mutta varpaita palelee.', spec: { kanto: 1500, saa: 5, luja: 4, ika: 'Vuosisatoja' } },
  { id: 'portaat', cat: 0, name: 'Portaat', cost: { puu: 3 }, desc: 'Narisevat joka askeleella.', spec: { kanto: 250, saa: 2, luja: 2, ika: 'Kohtalainen' } },
  { id: 'pylvas', cat: 0, name: 'Tukipylväs', cost: { puu: 2 }, desc: 'Puukolla kuorittu ohut runko. Pitää katon ylhäällä, kun ei pyydä liikoja.', spec: { kanto: 600, saa: 2, luja: 2, ika: 'Lyhyt' } },
  { id: 'palkki', cat: 0, name: 'Orsi', cost: { puu: 1 }, desc: 'Sitoo pylväät yhteen.', spec: { kanto: 400, saa: 2, luja: 2, ika: 'Lyhyt' } },
  { id: 'honkapylvas', base: 'pylvas', cat: 0, name: 'Honkapylväs', cost: { ydinpuu: 2 }, desc: 'Järeä pylväs vanhasta hongasta. Tämä ei heti notkahda.', spec: { kanto: 1500, saa: 4, luja: 4, ika: 'Pitkä' } },
  { id: 'honkaorsi', base: 'palkki', cat: 0, name: 'Honkaorsi', cost: { ydinpuu: 1 }, desc: 'Honkaa päästä päähän. Kantaa isommankin katon.', spec: { kanto: 1000, saa: 4, luja: 4, ika: 'Pitkä' } },
  { id: 'seina', cat: 0, name: 'Puuseinä', cost: { puu: 2 }, desc: 'Veistettyjä lautoja kahdessa kerroksessa. Sade jää ulos, veto ei aina.', spec: { kanto: 500, saa: 2, luja: 3, ika: 'Kohtalainen' } },
  { id: 'honkaseina', base: 'seina', cat: 0, name: 'Honkahirsiseinä', cost: { ydinpuu: 3 }, desc: 'Paksua honkahirttä. Näiden takana nukkuu hyvin.', spec: { kanto: 1200, saa: 4, luja: 4, ika: 'Satoja vuosia' } },
  // metri: pala on 1 m leveä; muoto: valikosta piilossa, valitaan viereisen seinän mukaan (builds.js oikeaMuoto)
  { id: 'ikkuna', cat: 0, metri: true, name: 'Akkunaseinä', cost: { puu: 1 }, desc: 'Metrin levyinen seinä, josta näkee ulos. Ja josta näkee sisään. Laudasta, hirrestä tai kivestä sen mukaan, mitä viereinen seinä on.', spec: { kanto: 350, saa: 2, luja: 2, ika: 'Kohtalainen' } },
  { id: 'honkaikkuna', cat: 0, metri: true, muoto: 'ikkuna', name: 'Honka-akkuna', cost: { ydinpuu: 1 }, desc: 'Honkahirsiseinä, jossa on akkuna.', spec: { kanto: 900, saa: 4, luja: 3, ika: 'Pitkä' } },
  { id: 'kiviikkuna', cat: 0, metri: true, muoto: 'ikkuna', name: 'Muurin akkuna', cost: { kivi: 2 }, desc: 'Kivimuuri, jossa on akkuna.', spec: { kanto: 1500, saa: 5, luja: 4, ika: 'Vuosisatoja' } },
  { id: 'matala', cat: 0, name: 'Matala puuseinä', cost: { puu: 1 }, desc: 'Puolikas seinä kaiteeksi tai leveän talon päätyyn.', spec: { kanto: 400, saa: 2, luja: 2, ika: 'Kohtalainen' } },
  { id: 'ovi', cat: 0, metri: true, name: 'Lankkuovi', cost: { puu: 2 }, desc: 'Metrin levyinen ovi karmeineen. Kaksi vierekkäin on pariovi. Kannattaa muistaa sulkea.', spec: { kanto: 200, saa: 3, luja: 2, ika: 'Kohtalainen' } },
  { id: 'kiviseina', cat: 0, name: 'Kivimuuri', cost: { kivi: 4 }, desc: 'Raskas latoa, vielä raskaampi kaataa.', spec: { kanto: 2000, saa: 5, luja: 5, ika: 'Vuosisatoja' } },
  { id: 'katto', cat: 0, name: 'Turvekatto', cost: { puu: 2 }, desc: 'Tuohta ja turvetta. Pitää sateen poissa ja kasvaa vähän heinää.', spec: { kanto: 120, saa: 4, luja: 1, ika: 'Kohtalainen' } },
  { id: 'harja', cat: 0, name: 'Harjahirsi', cost: { puu: 2 }, desc: 'Katon viimeinen pala. Tämän jälkeen saa jo juhlia.', spec: { kanto: 150, saa: 4, luja: 1, ika: 'Kohtalainen' } },
  { id: 'paaty', cat: 0, name: 'Päätykolmio', cost: { puu: 1 }, desc: 'Tukkii katon päädyn. Lintujen mielestä turha keksintö.', spec: { kanto: 100, saa: 2, luja: 2, ika: 'Kohtalainen' } },
  { id: 'harjapaaty', cat: 0, name: 'Harjakolmio', cost: { puu: 1 }, desc: 'Pieni kolmio harjan alle. Viimeinenkin veto jää ulos.', spec: { kanto: 100, saa: 2, luja: 2, ika: 'Kohtalainen' } },
  { id: 'aita', cat: 0, name: 'Riukuaita', cost: { puu: 1 }, desc: 'Vinoon ladottuja riukuja. Pitää lehmät pihassa, hiisiä ei.', spec: { kanto: 50, saa: 2, luja: 1, ika: 'Lyhyt' } },
  { id: 'tyopenkki', cat: 1, name: 'Työpöytä', cost: { puu: 10 }, desc: 'Puusepän paras kaveri. Täällä syntyvät kaikki vähän vaativammat esineet.', spec: { saa: 1, luja: 3, ika: 'Pitkä' } },
  { id: 'arkku', cat: 1, name: 'Arkku', cost: { jalopuu: 3, puu: 5 }, desc: 'Tukeva arkku kaikelle, mitä ei jaksa kantaa mukana.', spec: { saa: 2, luja: 3, ika: 'Pitkä' } },
  { id: 'vuode', cat: 1, name: 'Laveri', cost: { puu: 8 }, desc: 'Olkia lautojen päällä. Kovassa väsymyksessä melkein pehmeä.', spec: { saa: 1, luja: 2, ika: 'Kohtalainen' } },
  { id: 'nuotio', cat: 1, name: 'Nuotio', cost: { puu: 5, kivi: 3 }, desc: 'Lämmin, valoisa ja hiisien inhoama. Palaa yhden yön, jos puita riittää.', spec: { saa: 3, luja: 4, ika: 'Pitkä' } },
  { id: 'maasoihtu', cat: 1, name: 'Maasoihtu', cost: { puu: 3, tuohi: 1, pihka: 1 }, desc: 'Nippu tervaspäreitä kolmella jalalla. Ei syty itsestään, mutta palaa sitten, kunnes myrsky sen sammuttaa.', spec: { saa: 3, luja: 2, ika: 'Pitkä' } },
  // taso 3 (ohje 538): rautaa ei vielä saa mistään, joten nämä pysyvät tuntemattomina
  { id: 'seinasoihtu', cat: 1, name: 'Seinäsoihtu', cost: { rauta: 1, puu: 1, pihka: 1 }, desc: 'Taottu teline ja tukku tervaspäreitä. Seinä nokeentuu, mutta illalla näkee syödä.', spec: { saa: 3, luja: 4, ika: 'Pitkä' } },
  { id: 'kattokruunu', cat: 1, name: 'Kattokruunu', cost: { rauta: 6, pihka: 3 }, desc: 'Rautavanne ja kuusi pihkakuppia ketjun varassa. Riipukset helisevät, kun ovi paukahtaa.', spec: { saa: 3, luja: 4, ika: 'Pitkä' } },
  { id: 'koysi', cat: 2, name: 'Köysi', cost: { tuohi: 1 }, desc: 'Tuohesta punottu. Yhdistää kaksi konetta: kun toinen vetää, toinen antaa periksi.', spec: { saa: 3, luja: 2, ika: 'Pitkä' } },
  { id: 'vakipyora', cat: 2, name: 'Väkipyörä', cost: { puu: 2 }, desc: 'Kääntää köyden suunnan ja kannattelee pitkää linjaa. Kiinnittyy seinään, pylvääseen tai orteen.', spec: { saa: 3, luja: 3, ika: 'Pitkä' } },
  { id: 'vipu', cat: 2, name: 'Vipu', cost: { puu: 3 }, desc: 'Vetää köyttä 50 kilon voimalla ja jää siihen asentoon, johon sen jättää.', spec: { saa: 3, luja: 3, ika: 'Pitkä' } },
  { id: 'astinlauta', cat: 2, name: 'Astinlauta', cost: { puu: 3 }, desc: 'Vetää köydestä, kun joku astuu päälle. Kivillä säädetään, kuka painaa tarpeeksi.', spec: { saa: 2, luja: 3, ika: 'Pitkä' } },
  { id: 'kivikori', cat: 2, name: 'Kivikori', cost: { puu: 3 }, desc: 'Vastapaino. Tyhjänä viisi kiloa, ja jokainen kivi tuo kymmenen lisää.', spec: { saa: 3, luja: 2, ika: 'Pitkä' } },
  { id: 'salpa', cat: 2, name: 'Salpa', cost: { puu: 2 }, desc: 'Pitää nostetun painon ylhäällä, kunnes toinen köysi vetää kielen syrjään.', spec: { saa: 3, luja: 3, ika: 'Pitkä' } },
  { id: 'portti', cat: 2, name: 'Nostoportti', cost: { puu: 8 }, desc: 'Neljäkymmentä kiloa riukua. Kivillä siitä tulee raskaampi nostaa.', spec: { kanto: 300, saa: 3, luja: 4, ika: 'Pitkä' } },
  { id: 'tukki', cat: 2, name: 'Pudotustukki', cost: { puu: 9 }, desc: 'Odottaa kärsivällisesti kahden metrin korkeudessa. Ei erota ystävää vihollisesta.', spec: { saa: 3, luja: 4, ika: 'Pitkä' } },
];
// Lyhyet versiot (1 m) samoista paloista: tunnus on pitkän palan tunnus + 1. Valikossa ne ovat samassa kortissa pituusvalinnan takana.
for (const [id, name] of [['lattia', 'Pieni lankkulattia'], ['kivilattia', 'Pieni kiveys'], ['portaat', 'Lyhyet portaat'], ['pylvas', 'Lyhyt tukipylväs'], ['palkki', 'Lyhyt orsi'], ['honkapylvas', 'Lyhyt honkapylväs'],
  ['honkaorsi', 'Lyhyt honkaorsi'], ['seina', 'Kapea puuseinä'], ['honkaseina', 'Kapea honkahirsiseinä'], ['kiviseina', 'Kapea kivimuuri'], ['aita', 'Lyhyt riukuaita']]) {
  const p = PIECES.find((q) => q.id === id); PIECES.push({ ...p, id: id + '1', base: undefined, lyhyt: id, name, cost: Object.fromEntries(Object.entries(p.cost).map(([k, n]) => [k, Math.ceil(n / 2)])) });
}
// sama pala toisessa pituudessa, tai null
export const toinenPituus = (id) => { const p = PIECES.find((q) => q.id === id); return p?.lyhyt || PIECES.find((q) => q.lyhyt === id)?.id || null; };
// Vanhan kansan rakentamisuskomuksia (vaihtuvat rakennusvalikon alareunassa)
export const BUILD_LORE = [
  'Nurkkakiven alle pantiin hopearaha. Toi onnea taloon.',
  'Tonttu muutti taloon, kun tuli sytytettiin ensimmäisen kerran.',
  'Hirret kaadettiin talvella, vanhan kuun aikaan.',
  'Kynnyksen alle haudattiin puukko pahan varalta.',
  'Uuteen taloon vietiin ensin leipä, suola ja kissa.',
  'Salaman kaatamaa puuta ei pantu seinään.',
  'Kun katto oli pystyssä, juotiin harjakaiset.',
  'Oma tupa, oma lupa.',
];
