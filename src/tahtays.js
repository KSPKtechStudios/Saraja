// Tähtäysapu (ohje 422): lyönti kääntyy lähimpään kohteeseen, joka on lähes ulottuvilla ja vain vähän sivussa kameran suunnasta.
// Piilossa olevaa ei paljasteta: mättäänä oleva maahinen ja latvoissa kulkeva Valvottaja ohitetaan.
const PIILO = new Set(['mound', 'hide', 'dive']), KEILA = 0.68, VARA = 1.1;   // rad (noin 39°), m ulottuvuuden yli
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Palauttaa kohteen { o, dir, vihu } tai null. nyt = jo valittu kohde: siitä pidetään kiinni hieman leveämmällä keilalla.
export function kohde(game, p, dir, reach, nyt = null) {
  let best = null, paras = 1e9;
  const kay = (M, vihu, h) => {
    for (const o of M?.list || []) {
      if (o.dead || PIILO.has(o.st) || Math.abs(o.pos.y - p.y) > 2.2) continue;
      const dx = o.pos.x - p.x, dz = o.pos.z - p.z, d = Math.hypot(dx, dz) - (o.S?.r ? o.S.r * (o.s || 1) : 0);
      if (d > reach + (vihu ? VARA : 0.3) || Math.hypot(dx, dz) < 0.05) continue;
      const a = Math.abs(wrap(Math.atan2(dx, dz) - dir)); if (a > (o === nyt ? KEILA * 1.5 : KEILA)) continue;
      const k = a * 2 + d * 0.5 + (vihu ? 0 : 1.5) - (o === nyt ? 1 : 0);
      if (k < paras && !game.builds?.wallBetween?.(p, o.pos, 1.1, h)) { paras = k; best = { o, dir: Math.atan2(dx, dz), vihu }; }
    }
  };
  kay(game.hiisi, true, 1.2); kay(game.wolves, true, 0.7); kay(game.maahiset, true, 0.6); kay(game.valvottaja, true, 1.2); kay(game.pyoveli, true, 1.2);
  kay(game.animals, false, 1); kay(game.hares, false, 0.4);
  return best;
}
