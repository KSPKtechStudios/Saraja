// Rakennuspalat (vasaran rakennusvalikko). Valikko kuvaa palat niiden omista 3D-malleista (buildui.js).

export const BUILD_CATS = ['Perustus', 'Seinät', 'Katto', 'Sisusta', 'Piha'];
// Puulaadut (v0.73): palan puulaatu = sen kalleimman puuaineen laatu (kivi, jos ei puuta).
//   v/h = kantavuuden menetys liitosta kohden pysty- ja sivusuunnassa (ks. builds.js), tint = materiaalin sävy.
//   Pohjana todelliset puulajit (EN 350 -lahonkestävyys): männyn sydänpuu on kotimaisista ainoa luontaisesti
//   lahoa kestävä; kuusi kestää heikosti; koivu ja leppä lahoavat ulkona nopeasti, mutta koivu on lujaa ja sitkeää.
export const WOOD = {
  puu: { name: 'Puu', v: 0.14, h: 0.24, tint: null },
  ydinpuu: { name: 'Hirsipuu', v: 0.08, h: 0.15, tint: [0.98, 0.7, 0.52] },   // punertava, pihkainen männyn sydänpuu
  jalopuu: { name: 'Jalopuu', v: 0.1, h: 0.18, tint: [1, 1, 1, 0.6] },          // vaalea, tiivis koivu
  kivi: { name: 'Kivi', v: 0.05, h: 0.4, tint: null },
};
export function pieceWood(p) {
  const c = p?.cost || {};
  return c.ydinpuu ? 'ydinpuu' : c.jalopuu ? 'jalopuu' : c.puu ? 'puu' : c.kivi ? 'kivi' : 'puu';
}
// desc: luonnehdinta rakennusvalikon tekniseen korttiin.
// spec: kanto = kantokyky (kg), saa = sään kesto 1–5, luja = lujuus iskuja vastaan 1–5, ika = käyttöikä.
//   (Sään kesto ja käyttöikä ovat vielä tietoa; kuluminen ja tervaus tulevat myöhemmin.)
export const PIECES = [
  { id: 'lattia', cat: 0, name: 'Lankkulattia', cost: { puu: 2 }, desc: 'Lankkulattia, jolla kelpaa tanssia. Pidä kuivana, niin kestää.', spec: { kanto: 300, saa: 2, luja: 2, ika: 'Kohtalainen' } },
  { id: 'kivilattia', cat: 0, name: 'Kiveys', cost: { kivi: 3 }, desc: 'Ei lahoa, ei pala eikä narise. Kylmä se on paljaille jaloille.', spec: { kanto: 1500, saa: 5, luja: 4, ika: 'Vuosisatoja' } },
  { id: 'portaat', cat: 0, name: 'Portaat', cost: { puu: 3 }, desc: 'Veistetyt askelmat kerrokselta toiselle. Narisevat, mutta kantavat.', spec: { kanto: 250, saa: 2, luja: 2, ika: 'Kohtalainen' } },
  { id: 'pylvas', cat: 0, name: 'Tukipylväs', cost: { puu: 2 }, desc: 'Puupylväs, joka ajaa asiansa. Turha kuitenkaan odottaa pitkää käyttöikää.', spec: { kanto: 600, saa: 2, luja: 2, ika: 'Lyhyt' } },
  { id: 'palkki', cat: 0, name: 'Orsi', cost: { puu: 1 }, desc: 'Orsi sitoo pylväät yhteen. Hyvä paikka myös kuivattaa kalaa.', spec: { kanto: 400, saa: 2, luja: 2, ika: 'Lyhyt' } },
  { id: 'honkapylvas', base: 'pylvas', cat: 0, name: 'Honkapylväs', cost: { ydinpuu: 2 }, desc: 'Vanhan petäjän pihkainen sydänpuu. Tämä pylväs seisoo vielä, kun rakentaja ei.', spec: { kanto: 1500, saa: 4, luja: 4, ika: 'Pitkä' } },
  { id: 'honkaorsi', base: 'palkki', cat: 0, name: 'Honkaorsi', cost: { ydinpuu: 1 }, desc: 'Hidaskasvuisesta hongasta veistetty orsi. Ei notku, ei narise.', spec: { kanto: 1000, saa: 4, luja: 4, ika: 'Pitkä' } },
  { id: 'seina', cat: 1, name: 'Hirsiseinä', cost: { puu: 2 }, desc: 'Nurkista salvottu hirsikerta. Raot tilkitään sammaleella, ja tuuli jää ulos. Alimmat kerrat lahoavat ensin.', spec: { kanto: 500, saa: 2, luja: 3, ika: 'Kohtalainen' } },
  { id: 'honkaseina', base: 'seina', cat: 1, name: 'Honkahirsiseinä', cost: { ydinpuu: 3 }, desc: 'Kelohongista salvottu seinä. Tällaisia aittoja seisoo vieläkin.', spec: { kanto: 1200, saa: 4, luja: 4, ika: 'Satoja vuosia' } },
  { id: 'ikkuna', cat: 1, name: 'Akkunaseinä', cost: { puu: 2 }, desc: 'Luukullinen akkuna päästää valon sisään ja savun ulos.', spec: { kanto: 350, saa: 2, luja: 2, ika: 'Kohtalainen' } },
  { id: 'ovi', cat: 1, name: 'Lankkuovi', cost: { puu: 4 }, desc: 'Saranoitu lankkuovi. Kynnyksen yli ei paha pääse.', spec: { kanto: 200, saa: 3, luja: 2, ika: 'Kohtalainen' } },
  { id: 'kiviseina', cat: 1, name: 'Kivimuuri', cost: { kivi: 4 }, desc: 'Raskas latoa, mutta seisoo vielä lastenlastenkin aikaan.', spec: { kanto: 2000, saa: 5, luja: 5, ika: 'Vuosisatoja' } },
  { id: 'katto', cat: 2, name: 'Turvekatto', cost: { puu: 2 }, desc: 'Tuohi ja turve pitävät sateen ulkona ja lämmön sisällä.', spec: { kanto: 120, saa: 4, luja: 1, ika: 'Kohtalainen' } },
  { id: 'harja', cat: 2, name: 'Harjahirsi', cost: { puu: 2 }, desc: 'Kun harjahirsi nousee, on aika juoda harjakaiset.', spec: { kanto: 150, saa: 4, luja: 1, ika: 'Kohtalainen' } },
  { id: 'tyopenkki', cat: 3, name: 'Höyläpenkki', cost: { puu: 10 }, desc: 'Puusepän penkki. Täällä koivusta veistetään jalopuuta (E), ja myöhemmin se avaa uudet työkalut.', spec: { saa: 1, luja: 3, ika: 'Pitkä' } },
  { id: 'arkku', cat: 3, name: 'Kirstu', cost: { jalopuu: 3, puu: 5 }, desc: 'Raudoitettu jalopuukirstu tavaroiden säilytykseen. Visainen kansi on isännän ylpeys.', spec: { saa: 2, luja: 3, ika: 'Pitkä' } },
  { id: 'vuode', cat: 3, name: 'Laveri', cost: { puu: 8 }, desc: 'Olkipatja puulavalla. Täältä herätään, kun Tuoni päästää takaisin.', spec: { saa: 1, luja: 2, ika: 'Kohtalainen' } },
  { id: 'nuotio', cat: 4, name: 'Nuotio', cost: { puu: 5, kivi: 3 }, desc: 'Kivikehä ja tuli: lämpöä, valoa ja suoja hiisiltä. Palaa yhden yön, joten lisää puuta (E). Katto suojaa sateelta.', spec: { saa: 3, luja: 4, ika: 'Pitkä' } },
  { id: 'aita', cat: 4, name: 'Riukuaita', cost: { puu: 1 }, desc: 'Vinoista riu\'uista punottu. Pitää lehmät sisällä, hiisiä ei.', spec: { kanto: 50, saa: 2, luja: 1, ika: 'Lyhyt' } },
];
// Vanhan kansan rakentamisuskomuksia (vaihtuvat rakennusvalikon alareunassa)
export const BUILD_LORE = [
  'Nurkkakiven alle pantiin hopearaha, jotta talon onni pysyisi.',
  'Talon haltija asettuu taloon, kun ensimmäinen tuli sytytetään liesiin.',
  'Hirret kaadettiin talvella vanhalla kuulla: silloin puu ei halkeile eikä lahoa.',
  'Kynnyksen alle haudattiin teräsesine, ettei paha pääse sisään.',
  'Uuteen tupaan vietiin ensin leipä, suola ja kissa.',
  'Ukkosen kaatamaa puuta ei pantu seinään, ettei salama löytäisi taloa.',
  'Harjannostajaisissa juotiin harjakaiset, jotta talo seisoisi pystyssä.',
  'Oma tupa, oma lupa.',
];
