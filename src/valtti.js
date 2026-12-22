// Aseiden valttikortit (ohje 333): kaikilla aseilla on samat neljä mittaria (vahinko, nopeus, ulottuvuus, torjunta),
// ja jokaisella on lisäksi yksi oma etu, jota muilla ei ole. n = lisävahinko, ehto = milloin se tulee, arvo = teksti
// luvun sijaan silloin, kun etu on muuta kuin lisävahinkoa.
const COMBO = 3, COUNTER = 2.5;   // nuija: joka kolmas osuma; puumiekka: aika (s) onnistuneesta torjunnasta

export const VALTIT = {
  kivipuukko: { nimi: 'Selkäisku', n: 7, ehto: 'kohde on selin sinuun' },
  kivikirves: { nimi: 'Avausisku', n: 10, ehto: 'kohde on vahingoittumaton' },
  hiottukirves: { nimi: 'Viimeistely', n: 15, ehto: 'kohteella on alle kolmannes elinvoimasta' },
  nuija: { nimi: 'Kolmas isku', n: 12, ehto: 'joka kolmas perättäinen osuma' },
  puumiekka: { nimi: 'Vastaisku', n: 12, ehto: 'heti ajoitetun torjunnan jälkeen' },
  keihas: { nimi: 'Kärjen mitta', n: 9, ehto: 'kohde on yli 2,2 metrin päässä' },
  jousi: { nimi: 'Yllätys', n: 15, ehto: 'kohde ei ole huomannut sinua' },
  sarvikuokka: { nimi: 'Väliinisku', n: 12, ehto: 'kohde on juuri lyömässä' },
  kivikuokka: { nimi: 'Koukkaus', n: 10, ehto: 'kohde on karkaamassa' },
  kivilapio: { nimi: 'Kaari-isku', arvo: 'kaikki', ehto: 'osuu jokaiseen edessä olevaan' },
  puukilpi: { nimi: 'Tönäisy', arvo: '×2,4', ehto: 'kohde lentää kauemmas' },
  soihtu: { nimi: 'Tulenpurema', arvo: '4 / s', ehto: 'osuma sytyttää kohteen palamaan' },
  sammunutsoihtu: { nimi: 'Kytevä terva', arvo: '', ehto: 'syttyy uudelleen nuotiosta' },
  vasara: { nimi: 'Rakentaja', arvo: '', ehto: 'rakentaa ja purkaa' },
};

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Onko olento selin pelaajaan (katsesuunta enintään noin 75 astetta pois päin osoittavasta)
const away = (o, p) => Math.abs(wrap(Math.atan2(o.pos.x - p.x, o.pos.z - p.z) - (o.facing ?? 1e3))) < 1.3;
const attacking = (kind, o) => !!o.atk || (kind === 'maahinen' && o.st === 'whack');
const unaware = (kind, o) => ({
  hiisi: !o.noticed, wolf: o.pack?.mood === 'roam', animal: o.state !== 'flee' && !o.seen,
  hare: o.state !== 'flee', bird: o.state === 'ground', maahinen: o.st === 'mound',
})[kind];

// Lisävahinko tästä osumasta (0 = valtti ei osunut kohdalleen). d = etäisyys vaakasuunnassa (m)
export function valtti(wpn, kind, o, player, d) {
  const V = VALTIT[wpn], p = player.pos;
  if (!V?.n || o.dead) return 0;
  const ok = {
    kivipuukko: () => away(o, p),
    kivikirves: () => o.maxHp && o.hp >= o.maxHp,
    hiottukirves: () => o.maxHp && o.hp < o.maxHp / 3,
    nuija: () => player.time <= (player.comboEnd ?? -9) && (player.combo || 0) % COMBO === COMBO - 1,
    puumiekka: () => (player.parryT ?? 9) < COUNTER,
    keihas: () => d > 2.2,
    jousi: () => unaware(kind, o),
    sarvikuokka: () => attacking(kind, o),
    kivikuokka: () => away(o, p) && (o.speed || 0) > 1.2,
  }[wpn];
  return ok?.() ? V.n : 0;
}
