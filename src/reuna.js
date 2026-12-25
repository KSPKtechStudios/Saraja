// Pehmeät biomirajat (ohje 464): biomi luetaan 4 m ruudukosta ja sekoitetaan naapureihin, joten jokaisella paikalla on
// biomien osuudet (summa 1). Maan väri liukuu osuuksien mukaan, ruoho ja puut arvotaan niiden mukaan sekaisin.
// Pelin säännöt (nimi, viholliset, sää) käyttävät yhä tarkkaa rajaa (terrain.biome).
import { BIOME } from './terrain.js';

const S = 4, R = 3, N = 12, LOHKOJA = 900;   // ruudun koko (m), sekoituksen säde (ruutua), ruutuja lohkossa, lohkoja muistissa
const K = [];
for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const w = 1 - Math.hypot(i, j) / (R + 0.7); if (w > 0) K.push([i, j, w]); }
const SUMMA = K.reduce((s, k) => s + k[2], 0);
export const NB = 10;
export const MAA = new Set([BIOME.NIITTY, BIOME.HAVU, BIOME.SUO, BIOME.AARNI, BIOME.LEHTO, BIOME.VAARA]);   // näiden välillä raja liukuu

export class Reuna {
  constructor(T) { this.T = T; this.raaka = new Map(); this.osuus = new Map(); this.ulos = new Float32Array(NB); this.mx = this.mz = NaN; }
  lohko(m, i, j, uusi) {
    const bi = Math.floor(i / N), bj = Math.floor(j / N), k = bi * 65536 + bj;
    let b = m.get(k);
    if (!b) { if (m.size > LOHKOJA) m.clear(); m.set(k, b = uusi()); }
    this.n = (j - bj * N) * N + (i - bi * N);
    return b;
  }
  biomi(i, j) {   // ruudun biomi ilman vesiä ja rantoja (korkeus 2 m)
    const b = this.lohko(this.raaka, i, j, () => new Uint8Array(N * N).fill(255)), n = this.n;
    return b[n] === 255 ? (b[n] = this.T.biome(i * S, j * S, 2)) : b[n];
  }
  ruutu(i, j) {
    const b = this.lohko(this.osuus, i, j, () => new Array(N * N)), n = this.n;
    if (b[n]) return b[n];
    const o = new Float32Array(NB);
    for (const [a, c, w] of K) o[this.biomi(i + a, j + c)] += w / SUMMA;
    return (b[n] = o);
  }
  // biomien osuudet paikassa; palautettu taulukko on voimassa seuraavaan kutsuun asti
  osuudet(x, z) {
    const o = this.ulos;
    if (x === this.mx && z === this.mz) return o;
    this.mx = x; this.mz = z;
    const T = this.T, u = (x + T.nDetail(x * 0.09 + 7, z * 0.09) * 3.5) / S, v = (z + T.nDetail(x * 0.09, z * 0.09 - 13) * 3.5) / S;   // reuna elää eikä ole tasainen nauha
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
    const a = this.ruutu(i, j), b = this.ruutu(i + 1, j), c = this.ruutu(i, j + 1), d = this.ruutu(i + 1, j + 1);
    for (let k = 0; k < NB; k++) o[k] = (a[k] * (1 - fu) + b[k] * fu) * (1 - fv) + (c[k] * (1 - fu) + d[k] * fu) * fv;
    return o;
  }
  // yhden kasvin biomi: arvotaan osuuksien mukaan (r 0-1). suo = false: suon omat kasvit pysyvät suolla.
  arvo(b, x, z, r, suo = true) {
    if (!MAA.has(b) || (!suo && b === BIOME.SUO)) return b;
    const o = this.osuudet(x, z);
    for (let k = 0; k < NB; k++) { r -= o[k]; if (r < 0) return MAA.has(k) && (suo || k !== BIOME.SUO) ? k : b; }
    return b;
  }
}
