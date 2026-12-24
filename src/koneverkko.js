// Koneiden laskenta (ohje 447). Jokaisella laitteella on voima F (kg) ja asento e: 1 = vetänyt köyden luokseen, 0 = muut vetivät sen ulos.
// Köysi ei veny, joten saman köyden laitteista vain yksi voi olla asennossa 1. Väkipyörä yhdistää köydet samaksi verkoksi.
// Lopputulos on se, jossa vetävien laitteiden voimien summa on suurin: painavampi puoli voittaa, ja kaksi kevyttä voittaa yhden raskaan.
//   JA  = raskas portti, jonka nostamiseen tarvitaan kaksi vetäjää      TAI = kevyt portti, jonka kumpikin nostaa yksin
//   EI  = vastapaino pitää portin auki, ja vetäjä nostaa vastapainon    MUISTI = salpa pitää nostetun painon ylhäällä
const PITO = 2;   // kitka: nykyinen asento voittaa tasapelin (kg)

// laitteet: [{ F, e, lukko }], verkot: [[laitteen indeksi, ...]] -> tavoitteet (0/1)
export function tasapaino(L, verkot) {
  const n = L.length, naap = L.map(() => new Set()), tav = new Array(n).fill(0), nahty = new Array(n).fill(false);
  for (const v of verkot) for (const a of v) for (const b of v) if (a !== b) naap[a].add(b);
  const W = L.map((d) => d.lukko || d.F <= 0 ? -1 : d.F + (d.e > 0.5 ? PITO : 0));
  for (let s = 0; s < n; s++) {
    if (nahty[s] || W[s] < 0) continue;
    const osa = [], pino = [s]; nahty[s] = true;
    while (pino.length) { const a = pino.pop(); osa.push(a); for (const b of naap[a]) if (!nahty[b] && W[b] >= 0) { nahty[b] = true; pino.push(b); } }
    // suurin yhteispaino, jossa mitkään kaksi eivät ole samassa köydessä
    osa.sort((a, b) => W[b] - W[a] || a - b);
    const loput = new Array(osa.length + 1).fill(0); for (let i = osa.length - 1; i >= 0; i--) loput[i] = loput[i + 1] + W[osa[i]];
    let paras = -1, valinta = [], askel = 0; const v = [];
    const hae = (i, summa) => {
      if (summa > paras) { paras = summa; valinta = v.slice(); }
      if (i >= osa.length || summa + loput[i] <= paras || ++askel > 20000) return;   // raja: valtava verkko saa hyvän, ei välttämättä parhaan
      const a = osa[i];
      if (!v.some((b) => naap[a].has(b))) { v.push(a); hae(i + 1, summa + W[a]); v.pop(); }
      hae(i + 1, summa);
    };
    hae(0, 0); for (const a of valinta) tav[a] = 1;
  }
  return tav;
}
// Asennot kohti tavoitetta. Palauttaa true, jos jokin liikkui.
export function liikuta(L, verkot, tav, dt) {
  let liike = false; const vastus = L.map(() => 0);
  for (const v of verkot) for (const a of v) if (tav[a]) for (const b of v) if (a !== b && !L[b].lukko) vastus[a] += Math.max(0, L[b].F);
  const aseta = (d, e) => { if (Math.abs(d.e - e) > 1e-5) { d.e = e; liike = true; } };
  L.forEach((d, i) => {
    if (tav[i]) { const ylivoima = Math.max(0, d.F - vastus[i]) / (d.F + vastus[i] + 1); aseta(d, Math.min(1, d.e + (0.6 + 1.9 * ylivoima) * dt)); }
    else if (d.F <= 0 && !d.lukko) aseta(d, Math.max(0, d.e - 2.5 * dt));   // jousi palauttaa
  });
  for (const v of verkot) for (const a of v) if (tav[a]) for (const b of v) if (a !== b && L[b].e > 1 - L[a].e) aseta(L[b], Math.max(0, 1 - L[a].e));
  return liike;
}
