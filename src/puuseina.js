// Puuseinä: veistettyjä lautoja pystyssä kahdessa kerroksessa. Alemmat jättävät raot, ja kapeammat pintalaudat peittävät ne.
// Laudat on lyöty puutapeilla kahteen poikkipuuhun, jotka näkyvät seinän takana. Low poly, 50 px / m.
import * as THREE from 'three';
import { flatGeo, hash } from './axe.js';
import { canvasTex } from './textures.js';
import { PAL } from './tolppa.js';

const TW = 128, TH = 256, X0 = 8, V = PAL.v, K = PAL.k;
const RA = 13, RP = 9, VALI = 6 * RA + 5 * RP;   // alalaudan ja pintalaudan rivit, yhden muodon korkeus tekstuurissa (laudat makaavat, tyvi vasemmalla)
const POIKKI = [0.42, 1.5];                       // poikkipuiden korkeudet (m)
const SAVY = [[3, 2, 3, 4, 3, 2, 4, 3, 4, 3, 4], [2, 3, 4, 3, 2, 3, 3, 4, 4, 3, 4]];   // 6 alalautaa, 5 pintalautaa
const OKSAT = [[[30, 0, 6], [78, 2, 5], [55, 4, 7], [40, 6, 4], [86, 8, 5], [22, 9, 4]], [[66, 1, 6], [24, 3, 7], [90, 5, 5], [58, 7, 4], [34, 9, 5], [80, 10, 4]]];   // [x, lauta, rivi]
const RAOT = [[[70, 1, 7, 30], [0, 3, 5, 22], [62, 5, 8, 24], [74, 7, 5, 26], [0, 10, 4, 18]], [[0, 0, 6, 26], [60, 2, 8, 28], [76, 4, 5, 24], [0, 6, 4, 20], [70, 8, 5, 30]]];   // [x, lauta, rivi, pituus]
const KUORI = [[[12, 6, 34], [50, 9, 40]], [[44, 6, 30], [6, 8, 28]]];   // [x, lauta, pituus]: kuorta pintalaudan vajaassa särmässä

function maalaa(put) {
  for (let v = 0; v < 2; v++) for (let b = 0; b < 11; b++) {
    const pinta = b > 5, R = pinta ? RP : RA, oy = v * VALI + (pinta ? 6 * RA + (b - 6) * RP : b * RA), t = SAVY[v][b], oks = OKSAT[v].filter((o) => o[1] === b);
    const P = (x, y, k) => { if (x >= 0 && x < TW && y >= 0 && y < R) put(x, oy + y, Array.isArray(k) ? k : V[Math.max(0, Math.min(5, k))]); };
    for (let y = 0; y < R; y++) for (let x = 0; x < TW; x++) {
      let yy = y; for (const [ox, , or] of oks) { const dx = Math.abs(x - X0 - ox), dy = y - or; if (dx < 10 && dy && Math.abs(dy) < 4) yy -= Math.sign(dy) * Math.round((1 - dx / 10) * 1.6); }
      const s = Math.floor(hash(yy + b * 17, 40 + v) * 128), L = 30 + hash(yy, 41 + b) * 50, e = (x + s) % 128;
      let k = t; if (yy % 3 === 1 && e < L) k--; else if (yy % 4 === 2 && e < L * 0.45) k++;
      const veisto = (x + b * 29 + (y >> 1)) % 59; if (veisto === 0 && y > 1 && y < R - 3) k--;
      if (y === 0) k = t + 2; else if (y === R - 1) k = t - 2;
      const m = x - X0; if (m < 2 + hash(y + b * 3, 42 + v) * 7) k--;   // tyvi on kastunut maan rajassa
      P(x, y, k);
    }
    for (const [x, j, n] of KUORI[v]) if (j === b) for (let a = 0; a < n; a++) for (let y = 0; y < (a < 3 || a > n - 4 ? 1 : a % 9 === 0 ? 3 : 2); y++) P(X0 + x + a, R - 1 - y, K[y === 0 ? 0 : a % 5 === 2 ? 1 : 2]);
    for (const [ox, , or] of oks) for (let q = -2; q <= 2; q++) for (let a = -3; a <= 3; a++) { const d = Math.hypot(a / 1.4, q); if (d < 2.1) P(X0 + ox + a, or + q, d < 0.8 ? 0 : d < 1.5 ? 1 : 2); }
    for (const [x, j, y, n] of RAOT[v]) if (j === b) for (let a = 0; a < n; a++) { const q = y + (a > n * 0.55 ? 1 : 0); P(X0 + x + a, q, a < 4 || a > n - 5 ? 1 : 0); P(X0 + x + a, q + 1, t + 1); }
    if (pinta) for (const h of POIKKI) for (let j = -1; j < 3; j++) for (let i = -1; i < 3; i++) {   // puutapit
      const x = X0 + Math.round((h + 0.05) * 50) + i, y = 3 + j, ulko = i < 0 || j < 0 || i > 1 || j > 1; if (!ulko || (i > 1 || j > 1) && i >= 0 && j >= 0) P(x, y, ulko ? 0 : i + j === 0 ? 5 : 4);
    }
  }
  for (let y = 0; y < 10; y++) for (let x = 0; x < TW; x++) {   // poikkipuu
    const e = (x + Math.floor(hash(y, 44) * 128)) % 128; put(x, 246 + y, V[y === 0 ? 4 : y === 9 ? 0 : y % 3 === 1 && e < 60 ? 1 : y > 6 ? 1 : 2]);
  }
}
const Q = (p, u, w) => ({ p, uv: [u / TW, 1 - w / TH] });
// lautojen paikat: [x0, x1, z takaa, z edestä, rivi, rivejä]
function laudat(L, v) {
  const n = 3 * L, E = L / 2, wa = 0.26, rako = (L - n * wa) / (n - 1), out = [];
  const o = L < 2 ? v * 3 : 0;   // 1 m:n seinä ottaa puolet laudoista
  for (let i = 0; i < n; i++) { const x = -E + i * (wa + rako), h = (k) => (hash(i * 5 + k, 45 + v + L) - 0.5); out.push([i ? x + h(1) * 0.016 : -E, i < n - 1 ? x + wa + h(2) * 0.016 : E, -0.042, -0.006 + h(3) * 0.004, (i + o) % 6 * RA, RA]); }
  for (let i = 0; i < n - 1; i++) { const c = -E + (i + 1) * (wa + rako) - rako / 2, h = (k) => (hash(i * 7 + k, 46 + v + L) - 0.5), w = 0.084 + h(1) * 0.016; out.push([c - w, c + w, -0.007, 0.028 + h(3) * 0.008, 6 * RA + (i + o) % 5 * RP, RP]); }
  return out;
}
function geo(L, v) {
  const T = [], E = L / 2;
  const nelio = (a, b, c, d) => T.push([a, b, c], [a, c, d]);
  laudat(L, v).forEach(([x0, x1, z0, z1, rivi, R], b) => {
    const h = (k) => hash(b * 11 + k, 47 + v + L * 3) - 0.5, w0 = v * VALI + rivi + 0.2, w1 = w0 + R - 0.4, reuna = (x) => Math.abs(Math.abs(x) - E) < 1e-6, my = 0.85 + h(1) * 0.7;
    // vajaat särmät: laudan leveys elää hieman tyvestä latvaan
    const Y = [0, my, 2], a = Y.map((_, i) => reuna(x0) ? x0 : x0 + h(2 + i) * 0.018), c = Y.map((_, i) => reuna(x1) ? x1 : x1 + h(6 + i) * 0.018), zz = [z1, z1 + h(10) * 0.008, z1];
    for (let i = 0; i < 2; i++) {
      const [ya, yb] = [Y[i], Y[i + 1]], ua = X0 + ya * 50, ub = X0 + yb * 50;
      nelio(Q([a[i], ya, zz[i]], ua, w0), Q([c[i], ya, zz[i]], ua, w1), Q([c[i + 1], yb, zz[i + 1]], ub, w1), Q([a[i + 1], yb, zz[i + 1]], ub, w0));          // etu
      nelio(Q([c[i], ya, z0], ua, w1), Q([a[i], ya, z0], ua, w0), Q([a[i + 1], yb, z0], ub, w0), Q([c[i + 1], yb, z0], ub, w1));                              // taka
      nelio(Q([c[i], ya, zz[i]], ua, w1 - 2), Q([c[i], ya, z0], ua, w1), Q([c[i + 1], yb, z0], ub, w1), Q([c[i + 1], yb, zz[i + 1]], ub, w1 - 2));            // syrjät
      nelio(Q([a[i], ya, z0], ua, w0 + 2.6), Q([a[i], ya, zz[i]], ua, w0 + 1), Q([a[i + 1], yb, zz[i + 1]], ub, w0 + 1), Q([a[i + 1], yb, z0], ub, w0 + 2.6));
    }
    nelio(Q([a[2], 2, z1], 104, w0 + 1), Q([c[2], 2, z1], 104, w1 - 1), Q([c[2], 2, z0], 106, w1 - 1), Q([a[2], 2, z0], 106, w0 + 1));   // latva
    nelio(Q([a[0], 0, z0], 4, w0 + 1), Q([c[0], 0, z0], 4, w1 - 1), Q([c[0], 0, z1], 6, w1 - 1), Q([a[0], 0, z1], 6, w0 + 1));
  });
  for (const y of POIKKI) {   // poikkipuut takana, ulkosärmät viistetty
    const K2 = [[y, -0.04], [y, -0.085], [y + 0.02, -0.1], [y + 0.12, -0.1], [y + 0.14, -0.085], [y + 0.14, -0.04]], W = [255.6, 254, 253, 248.5, 247, 246.4], u = (x) => 12 + (x + E) * 50 + y * 3;
    for (let k = 0; k < 5; k++) { const [p, q] = [K2[k], K2[k + 1]]; nelio(Q([-E, p[0], p[1]], u(-E), W[k]), Q([-E, q[0], q[1]], u(-E), W[k + 1]), Q([E, q[0], q[1]], u(E), W[k + 1]), Q([E, p[0], p[1]], u(E), W[k])); }
    for (const s of [-1, 1]) for (let k = 1; k < 5; k++) { const f = [K2[0], K2[k], K2[k + 1]].map((p) => Q([s * E, p[0], p[1]], 20 + (p[1] + 0.1) * 60, 247 + (y + 0.14 - p[0]) * 50)); T.push(s > 0 ? f : [f[0], f[2], f[1]]); }
  }
  return flatGeo(T);
}
let _g = null, _m = null;
// L = 2 tai 1 m
export function makePuuseina(L = 2) {
  if (!_g) {
    _g = { 2: [geo(2, 0), geo(2, 1)], 1: [geo(1, 0), geo(1, 1)] };
    const map = canvasTex(TW, TH, (g) => { const im = g.createImageData(TW, TH); maalaa((x, y, c) => { const i = (y * TW + x) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255; }); g.putImageData(im, 0, 0); });
    _m = new THREE.MeshLambertMaterial({ map });
  }
  const m = new THREE.Mesh(_g[L][0], _m), E = L / 2; m.castShadow = m.receiveShadow = true; m.name = 'puuseina'; m.userData.muodot = _g[L];
  m.userData.osat = laudat(L, 0).map(([a, b, z0, z1]) => [a, 0, z0, b, 2, z1]).concat(POIKKI.map((y) => [-E, y, -0.1, E, y + 0.14, -0.042]));
  return m;
}
// Paikka valitsee muodon. Seinää ei käännetä, koska etu- ja takapuoli ovat erilaiset: suunta on pelaajan valittavissa.
export function asetaPuuseina(o, x, y, z) {
  const m = o.getObjectByName('puuseina'); m.geometry = m.userData.muodot[hash(Math.round(x * 4) + 1179, Math.round(z * 4) + Math.round(y) * 57) > 0.5 ? 1 : 0];
}
