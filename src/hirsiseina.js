// Hirsiseinä: kahdeksan päällekkäin ladottua hirttä, saumoissa sammaltilke. Low poly, 50 px / m.
//
// Hirsien korkeudet ovat samat joka seinässä ja poikkileikkaus on ruudun reunalla aina sama, joten vierekkäiset seinät jatkuvat
// saumatta. Päät jatkuvat vähän kavennettuina yli ruudun: suorassa seinässä ne jäävät naapurin sisään, nurkassa hirret menevät ristiin.
import * as THREE from 'three';
import { flatGeo, hash } from './axe.js';
import { canvasTex } from './textures.js';
import { PAL } from './tolppa.js';

const TW = 128, TH = 256, PX = 50, R = 14, X0 = 7;   // R = hirren rivit tekstuurissa, X0 = seinän vasen reuna (px)
const KORK = [0.27, 0.24, 0.26, 0.23, 0.25, 0.26, 0.24, 0.25];   // hirret alhaalta ylös, yhteensä 2 m
const V = PAL.v, K = PAL.k, SAMMAL = [[46, 50, 28], [68, 76, 38], [92, 100, 52]];
// puolikkaan hirren poikkileikkaus alhaalta ylös: [z, osuus korkeudesta]; paksuin kohta 11 cm keskeltä
const LEIKKAUS = [[0.092, 0], [0.108, 0.22], [0.113, 0.68], [0.092, 1]];
const SAVY = [3, 4, 3, 2, 3, 3, 4, 3];   // samat joka seinässä, joten hirsi näyttää jatkuvan palasta toiseen
const YLI = [0.13, 0.15, 0.12, 0.14, 0.15, 0.12, 0.14, 0.13];
const OKSAT = [[[31, 2, 6], [84, 0, 8], [58, 5, 7], [97, 6, 6], [18, 4, 8], [73, 3, 7]], [[45, 1, 7], [90, 4, 6], [24, 6, 8], [66, 7, 6], [12, 0, 7], [79, 2, 8]]];   // [x, hirsi, rivi]
const RAOT = [[[40, 0, 9, 34], [8, 3, 8, 26], [62, 4, 9, 40], [20, 6, 8, 30]], [[14, 2, 9, 38], [70, 0, 8, 30], [50, 5, 9, 28], [30, 7, 8, 44]]];   // [x, hirsi, rivi, pituus]
const KUORI = [[[74, 1, 26], [10, 5, 18], [48, 7, 22]], [[22, 3, 24], [80, 6, 20], [54, 1, 16]]];   // [x, hirsi, pituus]: kuorta, joka jäi hirren alapintaan

function maalaa(put) {
  for (let v = 0; v < 2; v++) for (let i = 0; i < 8; i++) {
    const oy = v * 112 + i * R, t = SAVY[i], P = (x, y, c) => { if (x >= 0 && x < TW && y >= 0 && y < R) put(x, oy + y, c); };
    const oks = OKSAT[v].filter((o) => o[1] === i);
    for (let y = 0; y < R; y++) for (let x = 0; x < TW; x++) {
      let yy = y; for (const [ox, , or] of oks) { const dx = Math.abs(x - ox), dy = y - or; if (dx < 10 && dy && Math.abs(dy) < 5) yy -= Math.sign(dy) * Math.round((1 - dx / 10) * 1.7); }
      const s = Math.floor(hash(yy + i * 17, 60 + v) * 128), L = 30 + hash(yy, 61 + i) * 50, e = (x + s) % 128;
      let k = t + (y < 3 ? 1 : y > 9 ? -1 : 0);   // pyöreys: valo ylhäältä
      if (yy % 3 === 1 && e < L) k--; else if (yy % 4 === 2 && e < L * 0.45) k++;
      const veisto = (x + i * 37 + (y >> 1)) % 43; if (veisto === 0 && y > 2 && y < 10) k--; else if (veisto === 1 && y > 2 && y < 10) k++;   // kirveen jälki
      if (y === 1) k = t + 2; if (y === 12) k = 0;
      let c = V[Math.max(0, Math.min(5, k))];
      if (y === 0 || y === 13) { const m = hash((x >> 1) + i * 71, 62 + v), tupsu = hash(x >> 3, 63 + i + v * 9); c = tupsu > 0.35 ? SAMMAL[m > 0.7 ? 2 : m > 0.3 ? 1 : 0] : K[0]; }   // tilke
      else if ((y === 1 || y === 12) && hash(x >> 1, 64 + i * 3 + v) > 0.86) c = SAMMAL[y === 1 ? 2 : 0];
      P(x, y, c);
    }
    for (const [x, j, n] of KUORI[v]) if (j === i) for (let a = 0; a < n; a++) for (let y = 9 + (a < 3 || a > n - 4 ? 2 : a % 7 === 0 ? 1 : 0); y < 13; y++) P(x + a, y, K[y === 12 ? 0 : a % 5 === 2 ? 1 : y === 9 ? 3 : 2]);
    for (const [ox, , or] of oks) for (let b = -2; b <= 2; b++) for (let a = -3; a <= 3; a++) { const d = Math.hypot(a / 1.4, b); if (d < 2.1) P(ox + a, or + b, V[d < 0.8 ? 0 : d < 1.5 ? 1 : 2]); }
    for (const [x, j, y, n] of RAOT[v]) if (j === i) for (let a = 0; a < n; a++) { const q = y - 3 + (a > n * 0.55 ? 1 : 0); P(x + a, q, V[a < 5 || a > n - 5 ? 1 : 0]); P(x + a, q + 1, V[Math.min(5, t + 1)]); }
  }
  // päät: neljä erilaista vuosirengaskuvaa, 32 x 32
  for (let q = 0; q < 4; q++) for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const dx = x - 15.5 - (q % 2 ? 2 : -1), dy = y - 15.5 - (q > 1 ? 2 : -2), d = Math.hypot(dx, dy * 1.05), r = Math.round(d); let k = r % 3 === 0 ? 2 : r % 3 === 1 ? 3 : 4;
    if (d < 1.6) k = 1; const a = Math.atan2(dy, dx) - q * 1.3; if (d > 2 && d < 12 && Math.abs(Math.sin(a)) * d < 0.7 && Math.cos(a) > 0) k = 0;   // kuivumishalkeama
    put(q * 32 + x, 224 + y, V[k]);
  }
}
const P = (p, u, w) => ({ p, uv: [u / TW, 1 - w / TH] });
// L = pituus (m), v = muoto
function geo(L, v) {
  const E = L / 2, T = []; let y0 = 0;
  KORK.forEach((H, i) => {
    const h = (k) => hash(i * 7 + k, 81 + v + L * 3), yli = YLI[(i + v * 3) % 8], pienene = 0.88, O = [];
    // renkaat: [x, sivusiirto, koko]; reunalla siirto 0 ja koko 1
    const M = [[-E - yli, 0, pienene], [-E, 0, 1], [(h(1) - 0.5) * E * 0.7, (h(2) - 0.5) * 0.018, 0.97 + h(3) * 0.05], [E, 0, 1], [E + yli, 0, pienene]];
    const piste = ([x, dz, s], [z, q], sivu) => [x, y0 + H * (0.5 + (q - 0.5) * (Math.abs(x) > E ? s : 1)), dz + sivu * z * (q > 0 && q < 1 || s < 0.9 ? s : 1)];
    const alku = L < 2 ? (i * 23 + v * 11) % 50 : 0;   // lyhyt seinä ottaa eri kohdan joka hirrestä
    for (const sivu of [1, -1]) {
      const rivi = ((sivu > 0) === (v === 0) ? 0 : 112) + (7 - i) * R, u = (x) => X0 + alku + (sivu > 0 ? x + E : E - x) * PX, w = (q) => rivi + 0.3 + (1 - q) * (R - 0.6);
      for (let r = 0; r < M.length - 1; r++) for (let k = 0; k < 3; k++) {
        const a = P(piste(M[r], LEIKKAUS[k], sivu), u(M[r][0]), w(LEIKKAUS[k][1])), b = P(piste(M[r + 1], LEIKKAUS[k], sivu), u(M[r + 1][0]), w(LEIKKAUS[k][1]));
        const c = P(piste(M[r + 1], LEIKKAUS[k + 1], sivu), u(M[r + 1][0]), w(LEIKKAUS[k + 1][1])), d = P(piste(M[r], LEIKKAUS[k + 1], sivu), u(M[r][0]), w(LEIKKAUS[k + 1][1]));
        O.push([a, b, c], [a, c, d]); if (sivu < 0) { const n = O.length; O[n - 2] = [a, c, b]; O[n - 1] = [a, d, c]; }
      }
    }
    for (const paa of [0, 4]) {   // pään leikkauspinta, ja päiden ylä- ja alapinnat, jotka näkyvät vain nurkan ulkopuolella
      const q = (i + (paa ? 2 : 0) + v) % 4, K2 = [...LEIKKAUS.map((l) => piste(M[paa], l, 1)), ...LEIKKAUS.slice().reverse().map((l) => piste(M[paa], l, -1))].map((p) => P(p, q * 32 + 16 + p[2] * 118, 240 - (p[1] - y0 - H / 2) * 108));
      for (let k = 1; k < K2.length - 1; k++) O.push(paa ? [K2[0], K2[k + 1], K2[k]] : [K2[0], K2[k], K2[k + 1]]);
      const s = M[paa], e = M[paa ? 3 : 1];
      for (const j of [0, 3]) {
        const f = [piste(s, LEIKKAUS[j], 1), piste(e, LEIKKAUS[j], 1), piste(e, LEIKKAUS[j], -1), piste(s, LEIKKAUS[j], -1)].map((p) => P(p, 20 + Math.abs(p[0]) * 40, (7 - i) * R + (j ? 2 : 10) + (p[2] > 0 ? 1.5 : 0)));
        const kaanna = (paa === 4) === (j === 3); O.push(...(kaanna ? [[f[0], f[1], f[2]], [f[0], f[2], f[3]]] : [[f[0], f[2], f[1]], [f[0], f[3], f[2]]]));
      }
    }
    T.push(...O); y0 += H;
  });
  // ylimmän hirren päällinen ja alimman pohja
  for (const y of [0, 2]) { const q = LEIKKAUS[y ? 3 : 0][0], f = [[-E, y, q], [E, y, q], [E, y, -q], [-E, y, -q]].map((p) => P(p, X0 + (p[0] + E) * PX, (p[2] > 0 ? 9.5 : 3))); T.push(...(y ? [[f[0], f[1], f[2]], [f[0], f[2], f[3]]] : [[f[0], f[2], f[1]], [f[0], f[3], f[2]]])); }
  return flatGeo(T);
}
let _g = null, _m = null;
// L = 2 tai 1 m
export function makeSeina(L = 2) {
  if (!_g) {
    _g = { 2: [geo(2, 0), geo(2, 1)], 1: [geo(1, 0), geo(1, 1)] };
    const map = canvasTex(TW, TH, (g) => { const im = g.createImageData(TW, TH); maalaa((x, y, c) => { const i = (y * TW + x) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255; }); g.putImageData(im, 0, 0); });
    _m = new THREE.MeshLambertMaterial({ map });
  }
  const m = new THREE.Mesh(_g[L][0], _m); m.castShadow = m.receiveShadow = true; m.name = 'hirsiseina'; m.userData.muodot = _g[L];
  let y = 0; m.userData.osat = KORK.map((H) => { const a = y; y += H; return [-L / 2, a, -0.11, L / 2, y, 0.11]; });
  return m;
}
export function asetaSeina(o, x, y, z) {
  const m = o.getObjectByName('hirsiseina'), h = (i) => hash(Math.round(x * 4) + i * 131, Math.round(z * 4) + Math.round(y) * 57) > 0.5; m.geometry = m.userData.muodot[h(9) ? 1 : 0]; m.rotation.y = h(10) ? Math.PI : 0;
}
