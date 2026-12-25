// Honkahirsiseinä: kuusi järeää, pyöreää honkahirttä päällekkäin, saumoissa sammaltilke. Low poly, 50 px / m.
//
// Hirsien korkeudet ovat samat joka seinässä ja poikkileikkaus on ruudun reunalla aina sama, joten vierekkäiset seinät jatkuvat
// saumatta. Päät jatkuvat vähän kavennettuina yli ruudun: suorassa seinässä ne jäävät naapurin sisään, nurkassa hirret menevät ristiin.
import * as THREE from 'three';
import { flatGeo, hash } from './axe.js';
import { canvasTex } from './textures.js';

const TW = 128, TH = 256, PX = 50, R = 18, X0 = 10;   // R = hirren rivit tekstuurissa, X0 = seinän vasen reuna (px)
const KORK = [0.35, 0.33, 0.32, 0.34, 0.33, 0.33], N = 6;   // hirret alhaalta ylös, yhteensä 2 m
// sydänpuu: tiivistä, pihkan punaamaa honkaa. Pintapuu on vaaleampaa, ja sitä on jäljellä vain ohuelti hirren päissä.
export const V = [[54, 35, 25], [86, 56, 38], [116, 78, 52], [142, 99, 66], [166, 121, 83], [189, 146, 103]], MANTO = [[150, 116, 76], [182, 147, 101], [204, 172, 124]], PIHKA = [[112, 58, 20], [186, 112, 34], [226, 164, 66]], K = [[40, 26, 20]], SAMMAL = [[46, 50, 28], [68, 76, 38], [92, 100, 52]];
// puolikkaan hirren poikkileikkaus alhaalta ylös: [z, osuus korkeudesta, osuus kaaresta]. Hirsi on pyöreä, ja päällekkäiset
// hirret koskettavat vain kapealta varaukselta, joten sauma jää syväksi uraksi.
const KY = 8, KAARI = 1.33, SADE = 0.163, LEIKKAUS = Array.from({ length: KY + 1 }, (_, k) => { const a = (k / KY * 2 - 1) * KAARI; return [Math.cos(a) * SADE, 0.5 + Math.sin(a) / Math.sin(KAARI) / 2, k / KY]; });
const SAVY = [3, 2, 3, 3, 2, 3];   // samat joka seinässä, joten hirsi näyttää jatkuvan palasta toiseen
const YLI = [0.17, 0.19, 0.16, 0.18, 0.19, 0.16];
const OKSAT = [[[34, 1, 8], [88, 0, 10], [62, 3, 9], [101, 5, 8], [22, 4, 10]], [[49, 2, 9], [94, 3, 8], [28, 5, 10], [70, 0, 8], [83, 4, 9]]];   // [x, hirsi, rivi]
const RAOT = [[[44, 0, 9, 46], [12, 2, 8, 38], [64, 4, 9, 44], [26, 5, 8, 34]], [[18, 1, 9, 50], [60, 3, 10, 36], [10, 4, 8, 40], [52, 5, 9, 46]]];   // [x, hirsi, rivi, pituus]: pitkät kuivumishalkeamat
const VALUMAT = [[[36, 1, 11, 4], [103, 5, 11, 5]], [[51, 2, 12, 4], [72, 0, 11, 5]]];   // [x, hirsi, rivi, pituus]: pihkaa oksien alla

function maalaa(put) {
  for (let y = 216; y < TH; y++) for (let x = 0; x < TW; x++) put(x, y, V[1]);
  for (let v = 0; v < 2; v++) for (let i = 0; i < N; i++) {
    const oy = v * N * R + i * R, t = SAVY[i], P = (x, y, c) => { if (x >= 0 && x < TW && y >= 0 && y < R) put(x, oy + y, c); }, W = (k) => V[Math.max(0, Math.min(5, k))];
    const oks = OKSAT[v].filter((o) => o[1] === i);
    for (let y = 0; y < R; y++) for (let x = 0; x < TW; x++) {
      let yy = y; for (const [ox, , or] of oks) { const dx = Math.abs(x - ox), dy = y - or; if (dx < 13 && dy && Math.abs(dy) < 7) yy -= Math.sign(dy) * Math.round((1 - dx / 13) * 2.4); }   // syyt kiertävät oksan
      // tiheä syy: tummat kesäpuun juovat ja pitkät vaaleammat kaistat
      const s = Math.floor(hash(yy + i * 19, 60 + v) * 128), L = 46 + hash(yy, 61 + i) * 60, e = (x + s) % 128;
      let k = t + (y < 5 ? 1 : y > 12 ? -1 : 0);   // pyöreys: valo ylhäältä
      if (yy % 2 === 1 && e < L) k--; else if (yy % 4 === 2 && e < L * 0.6) k++;
      if (y === 1) k = t + 2; if (y === 15) k = Math.min(k, 1); if (y === 16) k = 0;
      let c = W(k);
      if (y === 0 || y === R - 1) { const m = hash((x >> 1) + i * 71, 62 + v), tupsu = hash(x >> 3, 63 + i + v * 9); c = tupsu > 0.4 ? SAMMAL[m > 0.7 ? 2 : m > 0.3 ? 1 : 0] : K[0]; }   // tilke
      P(x, y, c);
    }
    for (const [ox, , or] of oks) for (let b = -3; b <= 3; b++) for (let a = -4; a <= 4; a++) { const d = Math.hypot(a / 1.35, b); if (d < 3) P(ox + a, or + b, W(d < 0.9 ? 0 : d < 1.6 ? 2 : d < 2.4 ? 1 : 2)); }
    for (const [x, j, y, n] of RAOT[v]) if (j === i) for (let a = 0; a < n; a++) { const q = y - 1 + (a > n * 0.4 ? 1 : 0) + (a > n * 0.75 ? 1 : 0), ohut = a < 6 || a > n - 7; P(x + a, q, W(ohut ? 1 : 0)); if (!ohut && a > n * 0.25 && a < n * 0.7) P(x + a, q + 1, W(0)); else P(x + a, q + 1, W(t + 1)); }
    for (const [x, j, y, n] of VALUMAT[v]) if (j === i) for (let a = 0; a < n; a++) { P(x, y + a, PIHKA[a === n - 1 ? 2 : 1]); if (a < n - 2) P(x + 1, y + a, PIHKA[0]); }
  }
  // päät: neljä vuosirengaskuvaa, 32 x 32. Tumma sydän täyttää melkein koko hirren, ja ympärillä on ohut vaalea pintapuu.
  for (let q = 0; q < 4; q++) for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const dx = x - 15.5 - (q % 2 ? 1.6 : -0.8), dy = y - 15.5 - (q > 1 ? 1.6 : -1.4), d = Math.hypot(dx, dy * 1.04), r = Math.round(d), manto = Math.hypot(x - 15.5, y - 15.5) > 13;
    let c = manto ? MANTO[r % 2 ? 1 : 2] : V[r % 2 ? 3 : r % 4 === 0 ? 1 : 2]; if (!manto && Math.hypot(x - 15.5, y - 15.5) > 12) c = V[1];
    if (d < 1.4) c = V[0]; const a = Math.atan2(dy, dx) - q * 1.3;
    for (const [suunta, pit] of [[0, 14], [2.3, 7], [4.1, 9]]) if (d > 1 && d < pit && Math.abs(Math.sin(a - suunta)) * d < 0.6 && Math.cos(a - suunta) > 0) c = V[0];   // kuivumishalkeamat sydämestä ulos
    put(q * 32 + x, 224 + y, c);
  }
}
const P = (p, u, w) => ({ p, uv: [u / TW, 1 - w / TH] });
// L = pituus (m), v = muoto, aukko = [x0, x1, alin, ylin katkaistu hirsi] (akkuna)
function geo(L, v, aukko = null) {
  const E = L / 2, T = []; let y0 = 0;
  KORK.forEach((H, i) => {
    const h = (k) => hash(i * 7 + k, 81 + v + L * 3), yli = YLI[(i + v * 2) % N], pienene = 0.95;
    for (const [a0, a1, y0li, y1li] of aukko && i >= aukko[2] && i <= aukko[3] ? [[-E, aukko[0], yli, 0], [aukko[1], E, 0, yli]] : [[-E, E, yli, yli]]) {
    const O = [], kesk = (a0 + a1) / 2;
    // renkaat: [x, sivusiirto, koko]; reunalla siirto 0 ja koko 1
    const M = [[a0 - y0li, 0, pienene, 1], [a0, 0, 1], [kesk + (h(1) - 0.5) * (a1 - a0) * 0.35, (h(2) - 0.5) * 0.008, 0.985 + h(3) * 0.02], [a1, 0, 1], [a1 + y1li, 0, pienene, 1]];
    const piste = ([x, dz, s, paa], [z, q], sivu) => [x, y0 + H * (0.5 + (q - 0.5) * (paa ? s : 1)), dz + sivu * z * (q > 0 && q < 1 || s < 0.9 ? s : 1)];
    const alku = L < 2 ? (i * 23 + v * 11) % 50 : 0;   // lyhyt seinä ottaa eri kohdan joka hirrestä
    for (const sivu of [1, -1]) {
      const rivi = ((sivu > 0) === (v === 0) ? 0 : N * R) + (N - 1 - i) * R, u = (x) => X0 + alku + (sivu > 0 ? x + E : E - x) * PX, w = (q) => rivi + 0.3 + (1 - q) * (R - 0.6);
      for (let r = 0; r < M.length - 1; r++) for (let k = 0; k < KY; k++) {
        const a = P(piste(M[r], LEIKKAUS[k], sivu), u(M[r][0]), w(LEIKKAUS[k][2])), b = P(piste(M[r + 1], LEIKKAUS[k], sivu), u(M[r + 1][0]), w(LEIKKAUS[k][2]));
        const c = P(piste(M[r + 1], LEIKKAUS[k + 1], sivu), u(M[r + 1][0]), w(LEIKKAUS[k + 1][2])), d = P(piste(M[r], LEIKKAUS[k + 1], sivu), u(M[r][0]), w(LEIKKAUS[k + 1][2]));
        O.push([a, b, c], [a, c, d]); if (sivu < 0) { const n = O.length; O[n - 2] = [a, c, b]; O[n - 1] = [a, d, c]; }
      }
    }
    for (const paa of [0, 4]) {   // pään leikkauspinta, ja päiden ylä- ja alapinnat, jotka näkyvät vain nurkan ulkopuolella
      const q = (i + (paa ? 2 : 0) + v) % 4, K2 = [...LEIKKAUS.map((l) => piste(M[paa], l, 1)), ...LEIKKAUS.slice().reverse().map((l) => piste(M[paa], l, -1))].map((p) => P(p, q * 32 + 16 + p[2] * 93, 240 - (p[1] - y0 - H / 2) * 93));
      for (let k = 1; k < K2.length - 1; k++) O.push(paa ? [K2[0], K2[k + 1], K2[k]] : [K2[0], K2[k], K2[k + 1]]);
      const s = M[paa], e = M[paa ? 3 : 1];
      for (const j of [0, KY]) {
        const f = [piste(s, LEIKKAUS[j], 1), piste(e, LEIKKAUS[j], 1), piste(e, LEIKKAUS[j], -1), piste(s, LEIKKAUS[j], -1)].map((p) => P(p, 20 + Math.abs(p[0]) * 40, (N - 1 - i) * R + (j ? 2 : 12) + (p[2] > 0 ? 1.5 : 0)));
        const kaanna = (paa === 4) === (j === KY); O.push(...(kaanna ? [[f[0], f[1], f[2]], [f[0], f[2], f[3]]] : [[f[0], f[2], f[1]], [f[0], f[3], f[2]]]));
      }
    }
    T.push(...O);
    }
    y0 += H;
  });
  // ylimmän hirren päällinen ja alimman pohja
  for (const y of [0, 2]) { const q = LEIKKAUS[y ? KY : 0][0], f = [[-E, y, q], [E, y, q], [E, y, -q], [-E, y, -q]].map((p) => P(p, X0 + (p[0] + E) * PX, (p[2] > 0 ? 11.5 : 4))); T.push(...(y ? [[f[0], f[1], f[2]], [f[0], f[2], f[3]]] : [[f[0], f[2], f[1]], [f[0], f[3], f[2]]])); }
  return flatGeo(T);
}
let _g = null, _m = null;
// L = 2 tai 1 m; aukko: metrin akkunaseinä, jossa kaksi hirttä on katkaistu (aukko 1,00-1,67 m)
export function makeSeina(L = 2, aukko = false) {
  if (!_g) {
    _g = { 2: [geo(2, 0), geo(2, 1)], 1: [geo(1, 0), geo(1, 1)], a: [geo(1, 0, [-0.28, 0.28, 3, 4])] };
    const map = canvasTex(TW, TH, (g) => { const im = g.createImageData(TW, TH); maalaa((x, y, c) => { const i = (y * TW + x) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255; }); g.putImageData(im, 0, 0); });
    _m = new THREE.MeshLambertMaterial({ map });
  }
  const m = new THREE.Mesh(_g[aukko ? 'a' : L][0], _m); m.castShadow = m.receiveShadow = true; m.name = 'hirsiseina'; m.userData.muodot = _g[aukko ? 'a' : L];
  let y = 0; m.userData.osat = KORK.flatMap((H, i) => { const a = y; y += H; return aukko && (i === 3 || i === 4) ? [[-0.5, a, -0.15, -0.28, y, 0.15], [0.28, a, -0.15, 0.5, y, 0.15]] : [[-L / 2, a, -0.15, L / 2, y, 0.15]]; });
  return m;
}
export function asetaSeina(o, x, y, z) {
  const m = o.getObjectByName('hirsiseina'), h = (i) => hash(Math.round(x * 4) + i * 131, Math.round(z * 4) + Math.round(y) * 57) > 0.5; m.geometry = m.userData.muodot[h(9) ? 1 : 0]; m.rotation.y = h(10) ? Math.PI : 0;
}
