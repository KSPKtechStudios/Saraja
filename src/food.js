// Syöminen: ruokabonukset (nälkäpalkki poistettu v0.79, Valheimin tapaan syöminen on palkinto, ei pakko).
// - Bonuksia on kaksi lajia: kestävyys (marjat) ja elinvoima (paisti). Kumpaakin yksi kerrallaan, uusi korvaa vanhan.
//   Bonus pidentää palkkia: enimmäisarvo nousee eikä palkki näytä vajaalta ilman ruokaa.
// aani = syömisääni (audio.js eat), fill = syödessä heti palautuva elinvoima ×0,25
export const FOODS = {
  mustikka: { aani: 'marja', fill: 12, st: 15, name: 'mustikoita' },
  vadelma: { aani: 'marja', fill: 12, st: 15, name: 'vadelmia' },
  lakka: { aani: 'marja', fill: 18, st: 30, name: 'lakkoja' },
  paisti: { aani: 'liha', fill: 40, hp: 30, name: 'riistapaistia' },
  paistettuliha: { aani: 'liha', fill: 16, hp: 10, dur: 120, name: 'paistettua lihaa' },   // jäniksestä ja linnuista: pieni ja lyhyt bonus (ohje 290)
  sieni: { aani: 'sieni', fill: 10, heal: 15, name: 'sieniä' },
};
export const BASE_HP = 50, BASE_ST = 75;
export const FOOD_MAX = 3;          // enintään 3 eri ruokaa vaikuttaa kerrallaan; samaa ruokaa vain kerran
export const BONUS_T = 240;          // bonuksen kesto (s), täysi koko ajan (ruoan oma dur korvaa)
export const foodTime = (k) => FOODS[k]?.dur || BONUS_T;
// Nuotiolla paistettavat: raaka -> [kypsä, paistoaika s]. Järjestys = kumpi paistetaan ensin, jos kumpikaan ei ole valittuna.
export const COOKS = { raakaliha: ['paisti', 6], liha: ['paistettuliha', 3] };
export const HP_REGEN = 1.5;         // elinvoiman palautuminen (/s), kun osumasta on yli 6 s
