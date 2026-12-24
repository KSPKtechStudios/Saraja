// Turvekatto ja harja: lankkujen päällä tuohta ja paksu turve, räystäällä turvetta pidättävä riuku. Low poly, 50 px / m.
//
// Kaltevuus on 0,55 m / m kummassakin, joten lappeet jatkuvat ruudusta toiseen. Räystäs ja sivut jatkuvat yli ruudun hieman ohuempina:
// naapurin kohdalla ne jäävät sen turpeen sisään, reunalla niistä tulee räystäs.
import { flatGeo, hash } from './axe.js';
import { kartta, puuaine, palkki, riuku, verkko } from './puutavara.js';

export const KALTEVUUS = 0.55;
const TW = 256, TH = 128, PAKSUUS = 0.18, YLI = 0.12;
const N = [[46, 58, 28], [64, 80, 35], [84, 102, 44], [106, 122, 56], [130, 142, 72]], KUIVA = [[120, 110, 62], [156, 144, 88]], MAA = [[38, 30, 22], [56, 43, 31], [76, 59, 41], [98, 78, 55]];

function maalaa(put) {
  // turve: mättäitä riveissä, tumma tyvi ja vaaleat latvat
  for (let y = 0; y < TH; y++) for (let x = 0; x < 128; x++) put(x, y, N[1]);
  for (let r = 0; r < 34; r++) for (let i = 0; i < 20; i++) {
    const h = (k) => hash(i * 13 + k, 200 + r), cx = Math.round(i * 6.6 + (r % 2) * 3.3 + h(1) * 4 - 2), cy = r * 4 + Math.round(h(2) * 2), kuiva = h(3) > 0.9, t = h(4) > 0.72 ? 1 : h(4) < 0.2 ? -1 : 0;
    for (let a = -3; a <= 3; a++) { const kork = 4 - Math.abs(a) + (h(5 + a + 3) > 0.5 ? 1 : 0); for (let b = 0; b < kork; b++) put(((cx + a) % 128 + 128) % 128, (cy - b + TH) % TH, b === 0 ? N[0] : kuiva && b > 1 ? KUIVA[b === kork - 1 ? 1 : 0] : N[Math.max(0, Math.min(4, (b === kork - 1 ? 3 : 2) + t))]); }
  }
  // leikkaus: ruoho roikkuu multaan, juuria ja kiviä, alla tuohen reuna
  for (let y = 0; y < 16; y++) for (let x = 128; x < TW; x++) {
    const roikku = 2 + Math.floor(hash(x >> 1, 210) * 4), k = hash(x >> 2, 211 + (y >> 1)); let c = MAA[y > 11 ? 0 : k > 0.75 ? 3 : k > 0.35 ? 2 : 1];
    if (y < roikku) c = N[y === 0 ? 3 : y === roikku - 1 ? 1 : 2]; if (y > 13) c = (x >> 2) % 5 === 0 ? [140, 116, 90] : [204, 188, 160]; put(x, y, c);
  }
  for (let y = 16; y < TH; y++) for (let x = 128; x < TW; x++) put(x, y, y < 40 ? [N[2], N[3], N[4], KUIVA[1]][Math.min(3, (x - 128) >> 5)] : N[1]);   // heinänkorret
}
let _m = null;
const aine = () => (_m ||= kartta(TW, TH, maalaa));
const P = (p, u, w) => ({ p, uv: [u / TW, 1 - w / TH] });

// Y = pohjan korkeus z:ssa, zs = verkon rivit; keski = pinnan lisäkorkeus ruudun sisällä
function turve(Y, zs, siemen, harja) {
  const xs = [-1 - YLI, -1, -0.5, 0, 0.5, 1, 1 + YLI], T = [], nx = xs.length, nz = zs.length;
  const reunaX = (i) => i === 0 || i === nx - 1, reunaZ = (j) => Math.abs(zs[j]) > 1;
  const top = zs.map((z, j) => xs.map((x, i) => [x, Y(z) + (reunaX(i) || reunaZ(j) ? PAKSUUS - 0.016 : PAKSUUS + (Math.abs(x) < 1 && Math.abs(z) < 1 ? hash(i * 7 + j, siemen) * 0.055 : 0)) + (harja && z === 0 ? -0.03 : 0), z + (Math.abs(x) < 1 && Math.abs(z) < 0.9 && z ? (hash(i + j * 9, siemen + 1) - 0.5) * 0.14 : 0)]));
  const ala = (i, j) => [xs[i], Y(zs[j]) + (reunaX(i) || reunaZ(j) ? 0.012 : 0), zs[j]], uv = (p) => P(p, (p[0] + 1 + YLI) * 50 + 1, harja ? 62 + p[2] * 54 : 3 + (1 - p[2]) * 57);
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = uv(top[j][i]), b = uv(top[j + 1][i]), c = uv(top[j + 1][i + 1]), d = uv(top[j][i + 1]);
    if ((i + j) % 2) T.push([a, b, c], [a, c, d]); else T.push([a, b, d], [b, c, d]);
  }
  const syrja = (p, q, r, s, u, l) => { const A = P(p, u, 0.4), B = P(q, u + l, 0.4), C = P(r, u + l, 15.6), D = P(s, u, 15.6); T.push([A, C, B], [A, D, C]); };
  for (let i = 0; i < nx - 1; i++) { syrja(top[0][i + 1], top[0][i], ala(i, 0), ala(i + 1, 0), 130 + i * 17, 16); syrja(top[nz - 1][i], top[nz - 1][i + 1], ala(i + 1, nz - 1), ala(i, nz - 1), 134 + i * 17, 16); }
  for (let j = 0; j < nz - 1; j++) { syrja(top[j][0], top[j + 1][0], ala(0, j + 1), ala(0, j), 130 + j * 20, 20); syrja(top[j + 1][nx - 1], top[j][nx - 1], ala(nx - 1, j), ala(nx - 1, j + 1), 132 + j * 20, 20); }
  for (let k = 0; k < 13; k++) {   // heinätupsut
    const h = (q) => hash(k * 11 + q, siemen + 3), x = (h(1) - 0.5) * 1.8, z = (h(2) - 0.5) * 1.8, y = Y(z) + PAKSUUS - 0.01, u = 130 + Math.floor(h(3) * 4) * 32;
    for (let q = 0; q < 3; q++) { const a = h(4 + q) * 6.28, w = 0.022, H = 0.12 + h(7 + q) * 0.13, dx = Math.cos(a), dz = Math.sin(a), A = P([x - dz * w, y, z + dx * w], u, 38), B = P([x + dz * w, y, z - dx * w], u + 8, 38), C = P([x + dx * 0.07, y + H, z + dz * 0.07], u + 4, 18); T.push([A, B, C], [A, C, B]); }
  }
  return flatGeo(T);
}
// puuosat: lankutus alla, kannattajat, tuohen reuna ja räystäsriuku. s = lappeen suunta (1: nousee +z:aan)
function lape(T, z0, z1, Y, s) {
  const k = (p) => [p[0], p[1] + Y(p[2]), p[2]];
  for (let i = 0; i < 8; i++) palkki(T, [-1 + i * 0.25, 0, z0], [-0.752 + i * 0.25, 0.03, z1], 2, 'p' + (i * 5 + 1) % 6, i * 9 % 20, k);
  const r = s > 0 ? z0 : z1, u = r - s * 0.2;
  for (const x of [-0.5, 0.5]) palkki(T, [x - 0.05, -0.09, Math.min(u, s > 0 ? z1 : z0)], [x + 0.05, 0.001, Math.max(u, s > 0 ? z1 : z0)], 2, 'p2', 6, k);
  palkki(T, [-1 - YLI, 0.012, Math.min(r, r - s * 0.27)], [1 + YLI, 0.03, Math.max(r, r - s * 0.27)], 0, 'tuohi', 3, k);
  const z = r - s * 0.17, y = Y(z) + 0.1; riuku(T, [[[-1.2, y, z], 0.056], [[-1, y, z], 0.066], [[0.1, y + 0.006, z], 0.07], [[1, y, z], 0.066], [[1.2, y, z], 0.056]], 6, 'b1', 4);
}
let _g = null;
function osat() {
  if (_g) return _g;
  const K = (z) => KALTEVUUS * (z + 1), H = (z) => KALTEVUUS * (1 - Math.abs(z)), a = [], b = [];
  lape(a, -1, 1, K, 1);
  lape(b, -1, 0, H, 1); lape(b, 0, 1, H, -1);
  riuku(b, [[[-1.2, 0.47, 0], 0.075], [[-1, 0.47, 0], 0.085], [[1, 0.47, 0], 0.085], [[1.2, 0.47, 0], 0.075]], 6, 'k1', 2);    // harjahirsi sisällä
  riuku(b, [[[-1.22, 0.755, 0], 0.056], [[-1, 0.755, 0], 0.064], [[0, 0.762, 0], 0.07], [[1, 0.755, 0], 0.064], [[1.22, 0.755, 0], 0.056]], 6, 'b0', 6);   // painoriuku harjalla
  return (_g = { katto: [turve(K, [-1.1, -1, -0.5, 0, 0.5, 1], 220, false), flatGeo(a)], harja: [turve(H, [-1.1, -1, -0.5, 0, 0.5, 1, 1.1], 230, true), flatGeo(b)] });
}
export const makeKatto = (id) => { const [t, p] = osat()[id], y = id === 'katto' ? 1.1 : 0.55; return [verkko(t, aine(), 'turve', [[-1, 0, -1, 1, y + PAKSUUS, 1]]), verkko(p, puuaine('tumma'), 'kattopuu')]; };
export function asetaKatto(o, x, y, z) { o.getObjectByName('turve').scale.x = hash(Math.round(x * 4) + 917, Math.round(z * 4) + Math.round(y) * 57) > 0.5 ? 1 : -1; }
