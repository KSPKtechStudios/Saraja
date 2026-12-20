// Syöminen: ruokabonukset (nälkäpalkki poistettu v0.79, Valheimin tapaan syöminen on palkinto, ei pakko).
// - Bonuksia on kaksi lajia: kestävyys (marjat) ja elinvoima (paisti). Kumpaakin yksi kerrallaan, uusi korvaa vanhan.
//   Bonus pidentää palkkia: enimmäisarvo nousee eikä palkki näytä vajaalta ilman ruokaa.
// fill = syödessä heti palautuva elinvoima ×0,25
export const FOODS = {
  mustikka: { fill: 12, st: 15, name: 'mustikoita' },
  vadelma: { fill: 12, st: 15, name: 'vadelmia' },
  lakka: { fill: 18, st: 30, name: 'lakkoja' },
  paisti: { fill: 40, hp: 30, name: 'paistia' },
  sieni: { fill: 10, heal: 15, name: 'sieniä' },
};
export const BASE_HP = 50, BASE_ST = 60;
export const FOOD_MAX = 3;          // enintään 3 eri ruokaa vaikuttaa kerrallaan; samaa ruokaa vain kerran
export const BONUS_T = 240;          // bonuksen kesto (s), täysi koko ajan
export const HP_REGEN = 1.5;         // elinvoiman palautuminen (/s), kun osumasta on yli 6 s
