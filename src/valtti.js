// Aseiden valttikortit (ohjeet 333 ja 335; työkalujen omat: tyokalut.js): kaikilla aseilla on samat neljä mittaria (vahinko, nopeus, ulottuvuus, torjunta),
// ja jokaisella on lisäksi yksi oma etu, jota muilla ei ole. n = lisävahinko, ehto = milloin se tulee, arvo = teksti
// luvun sijaan silloin, kun etu on muuta kuin lisävahinkoa.
const COMBO = 3, COUNTER = 2.5;   // nuija: joka kolmas osuma; puumiekka: aika (s) väistöstä tai kilven ajoitetusta torjunnasta

export const VALTIT = {
  kivipuukko: { nimi: 'Selkäisku', n: 7, ehto: 'kohde on selin sinuun' },
  nuija: { nimi: 'Kolmas isku', n: 12, ehto: 'joka kolmas osuma putkeen' },
  puumiekka: { nimi: 'Vastaisku', n: 12, ehto: 'heti väistön tai kilven ajoitetun torjunnan jälkeen' },
  keihas: { nimi: 'Pitkä varsi', n: 9, ehto: 'kohde yli 2,2 m päässä' },
  jousi: { nimi: 'Yllätys', n: 15, ehto: 'kohde ei ole huomannut sinua' },
  sarvikilpi: { nimi: 'Sarvet vastassa', n: 10, ehto: 'lyöjä saa sarvista, kun torjut' },
  puukilpi: { nimi: 'Tönäisy', arvo: '×2,4', ehto: 'kohde lentää kauemmas' },
};

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Onko olento selin pelaajaan (katsesuunta enintään noin 75 astetta pois päin osoittavasta)
const away = (o, p) => Math.abs(wrap(Math.atan2(o.pos.x - p.x, o.pos.z - p.z) - (o.facing ?? 1e3))) < 1.3;
const unaware = (kind, o) => ({
  hiisi: !o.noticed, wolf: o.pack?.mood === 'roam', animal: o.state !== 'flee' && !o.seen,
  hare: o.state !== 'flee', bird: o.state === 'ground', maahinen: o.st === 'mound', pyoveli: !o.noticed,
})[kind];

// Lisävahinko tästä osumasta (0 = valtti ei osunut kohdalleen). d = etäisyys vaakasuunnassa (m)
export function valtti(wpn, kind, o, player, d) {
  const V = VALTIT[wpn], p = player.pos;
  if (!V?.n || o.dead) return 0;
  const ok = {
    kivipuukko: () => away(o, p),
    nuija: () => player.time <= (player.comboEnd ?? -9) && (player.combo || 0) % COMBO === COMBO - 1,
    puumiekka: () => (player.parryT ?? 9) < COUNTER || player.time - (player.vaistoT ?? -9) < COUNTER,
    keihas: () => d > 2.2,
    jousi: () => unaware(kind, o),
  }[wpn];
  return ok?.() ? V.n : 0;
}
