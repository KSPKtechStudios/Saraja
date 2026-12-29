// Muinaissuomalainen mytologia: seitakivien jumalat, loitsut ja siunaukset.
// Säkeet ovat Sarajaa varten kirjoitettuja, Kalevala-mittaa mukailevia.

export const INTRO =
  'Pohjolan rajamailla lepää Saraja, saari jonka seitakivissä vanhat jumalat nukkuvat. ' +
  'Sampo on vaiennut, ja pimeän tullen hiidet nousevat korvesta. ' +
  'Etsi viisi seitaa, herätä niiden haltijat ja anna Sammon jauhaa jälleen.';

export const GODS = [
  {
    id: 'ukko', name: 'Ukko', title: 'Ylijumala, ukkosen herra', color: 0x9cc4ff,
    verse: ['Ukko ylinen ukkoinen,', 'pilven päällä istuvainen,', 'anna vasama tulinen,', 'salama sininen säihky!'],
    blessing: 'Iskusi hiisiin kovenevat, ja öisin Ukko auttaa salamalla.',
  },
  {
    id: 'tapio', name: 'Tapio', title: 'Salon isäntä, metsän kuningas', color: 0x7fe08a,
    verse: ['Tapio, salon isäntä,', 'korven kuulu kuningas,', 'anna askel ahavainen,', 'jalka kevyt kuusikossa.'],
    blessing: 'Metsän eläimet eivät säiky hiipijää. Pääset niiden viereen, jos et juokse.',
  },
  {
    id: 'ahti', name: 'Ahti', title: 'Aaltojen valtias', color: 0x6fd6e8,
    verse: ['Ahti, aaltojen urohoinen,', 'veen syvän vartijainen,', 'kanna kaislan kaunihisti,', 'uita uupumatta poikaa.'],
    blessing: 'Uit kuin hauki etkä väsy.',
  },
  {
    id: 'mielikki', name: 'Mielikki', title: 'Metsän emäntä', color: 0xf0b8e0,
    verse: ['Mielikki, metsän emäntä,', 'hunajainen huoltajani,', 'mesimarjat makeuta,', 'veret vahvaksi valmista.'],
    blessing: 'Elinvoima +30, ja liha maistuu neljänneksen paremmalta.',
  },
  {
    id: 'vainamoinen', name: 'Väinämöinen', title: 'Tietäjä iänikuinen', color: 0xffe08a,
    verse: ['Vaka vanha Väinämöinen,', 'tietäjä iänikuinen,', 'lainaa laulu suulleni,', 'sanat suuret, syntysanat.'],
    blessing: 'Laula lähellä olevat hiidet suohon ({laulu}). Ääni palautuu 40 sekunnissa.',
  },
];

export const ITEM_NAMES = { puu: 'puuta', ydinpuu: 'hirsipuuta', jalopuu: 'jalopuuta', kivi: 'kiveä', mustikka: 'mustikkaa', lakka: 'lakkaa', vadelma: 'vadelmaa', paisti: 'riistapaistia', paistettuliha: 'paistettua lihaa', raakaliha: 'riistalihaa', liha: 'lihaa', nahka: 'nahkaa', hoyhen: 'höyhentä', luu: 'luuta', puumiekka: 'puumiekka', puukilpi: 'puukilpi', sarvikilpi: 'hirvensarvikilpi', kivilapio: 'kivilapio', kivikuokka: 'kivikuokka', keihas: 'keihäs', jousi: 'jousi', puunuoli: 'puunuolta', tulinuoli: 'tulinuolta', sieni: 'sieniä', tuohi: 'tuohta', pihka: 'pihkaa', soihtu: 'soihtu', sammunutsoihtu: 'sammunut soihtu', sarvi: 'hirvensarvi', kvartsi: 'kvartsia', rauta: 'rautaa', tuohiastia: 'tuohiastia', sarvikuokka: 'sarvihakku', kivipuukko: 'kivipuukko', hiottukirves: 'kvartsikirves' };
