// Lankkulattia: kuusi eri levyistä veistettyä lankkua, jotka on lyöty puutapeilla kolmeen niskaan. Samaa puuta kuin pylväs ja
// portaat. Low poly, 50 px / m. Yläpinta on maalattu kokonaan (100 x 100 px), joten tapit ja sahasaumat osuvat niskojen kohdalle.
//
// Kaksi eri lattiaa on vierekkäin samassa tekstuurissa (256 x 192), ja niiden alla 1 m:n lattiat. Paikka ratkaisee lattian ja sen peilauksen, joten isokaan
// lattia ei toista samaa kuviota. Lankut jatkuvat ruudusta toiseen.
import * as THREE from 'three';
import { flatGeo, hash } from './axe.js';
import { canvasTex } from './textures.js';
import { ulos } from './tyopoyta.js';
import { PAL } from './tolppa.js';

const V = PAL.v, TW = 256, TH = 192;
// n = sivu pikseleinä (2 cm), w = lankkujen leveydet, savy, sauma = lankku kahdesta palasta keskiniskan päällä, niskat x, oksat [x, y], raot [x, y, pituus]
const LATTIAT = [
  { ox: 0, oy: 0, n: 100, w: [18, 15, 20, 14, 17, 16], savy: [3, 4, 3, 2, 4, 3], sauma: [0, 50, 0, 0, 50, 0], niskat: [6, 50, 93], oksat: [[27, 9], [71, 42], [20, 76]], raot: [[0, 24, 17], [76, 61, 24], [58, 92, 15]] },
  { ox: 128, oy: 0, n: 100, w: [16, 21, 14, 18, 13, 18], savy: [4, 3, 2, 4, 3, 3], sauma: [50, 0, 0, 50, 0, 0], niskat: [6, 50, 93], oksat: [[66, 8], [30, 26], [80, 60], [38, 91]], raot: [[0, 44, 20], [82, 28, 18], [18, 74, 16]] },
  { ox: 0, oy: 130, n: 50, w: [17, 14, 19], savy: [3, 4, 3], sauma: [0, 0, 0], niskat: [6, 43], oksat: [[29, 8], [18, 40]], raot: [[0, 24, 14]] },
  { ox: 128, oy: 130, n: 50, w: [15, 19, 16], savy: [4, 3, 2], sauma: [0, 0, 0], niskat: [6, 43], oksat: [[21, 25]], raot: [[34, 8, 16], [0, 42, 12]] },
];

function maalaa(put) {
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) put(x, y, V[2]);
  LATTIAT.forEach((D, v) => {
    const P = (x, y, k) => { if (x >= 0 && x < D.n && y >= 0 && y < D.n) put(D.ox + x, D.oy + y, V[Math.max(0, Math.min(5, k))]); };
    let y0 = 0;
    D.w.forEach((w, b) => {
      for (let y = 0; y < w; y++) for (let x = 0; x < D.n; x++) {
        let yy = y0 + y; for (const [ox, oy] of D.oksat) { const dx = Math.abs(x - ox), dy = yy - oy; if (dx < 11 && Math.abs(dy) < 6 && dy) yy -= Math.sign(dy) * Math.round((1 - dx / 11) * 1.8); }   // syyt väistävät oksaa
        const osa = D.sauma[b] && x >= 50 ? 1 : 0, s = Math.floor(hash(yy, 70 + v + osa * 5) * 100), L = 26 + hash(yy, 75 + v) * 44, t = D.savy[b] - (osa && D.savy[b] > 3 ? 1 : 0);
        let k = t; if (yy % 3 === 1 && (x + s) % 100 < L) k = t - 1; else if (yy % 3 === 0 && (x + s) % 100 < L * 0.5) k = t + 1;
        const lyonti = (x + b * 23 + (y >> 2)) % 33; if (lyonti === 0 && y % 5 < 3) k = t - 1; else if (lyonti === 1 && y % 5 < 3) k = t + 1;   // kirveen jälki
        if (y === 0) k = t + 1; else if (y === w - 1) k = 0; else if (y === w - 2) k = t - 1;
        if (D.sauma[b] && x === 50) k = 0;
        P(x, y0 + y, k);
      }
      for (const nx of D.niskat) for (const ty of w > 17 ? [4, w - 6] : [w >> 1]) for (const sx of D.sauma[b] && nx === 50 ? [46, 53] : [nx]) {   // puutapit
        for (let j = -1; j < 3; j++) for (let i = -1; i < 3; i++) { const ulko = i < 0 || j < 0 || i > 1 || j > 1; if (!ulko || (i > 1 || j > 1) && i >= 0 && j >= 0) P(sx + i, y0 + ty + j, ulko ? 0 : i + j === 0 ? 5 : 4); }
      }
      y0 += w;
    });
    for (const [ox, oy] of D.oksat) for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) { const d = Math.hypot(i / 1.4, j); if (d < 2.1) P(ox + i, oy + j, d < 0.8 ? 0 : d < 1.5 ? 1 : 2); }
    for (const [x, y, n] of D.raot) for (let i = 0; i < n; i++) P(x + i, y + (i > n * 0.6 ? 1 : 0), x === 0 ? (i > n - 5 ? 1 : 0) : i < 5 ? 1 : 0);
  });
  for (let v = 0; v < 2; v++) {
    for (let x = 0; x < 128; x++) for (let y = 100; y < 118; y++) {   // lankun syrjä 100-107, niska 108-117
      const o = y < 108 ? 100 : 108, h = y < 108 ? 8 : 10, j = y - o, syy = (x + Math.floor(hash(y, 90) * 128)) % 128 < 60;
      put(v * 128 + x, y, V[j === 0 ? 4 : j === h - 1 ? 0 : j % 3 === 1 && syy ? 1 : y < 108 ? 3 : 2]);
    }
    for (let x = 0; x < 128; x++) for (let y = 118; y < 128; y++) { const r = Math.round(Math.hypot((x % 21) - 10, y - 134)); put(v * 128 + x, y, V[y === 118 ? 4 : y === 127 ? 1 : r % 3 === 0 ? 2 : 3]); }   // päätypuu
  }
}
const P = (p, u, w) => ({ p, uv: [u / TW, 1 - w / TH] });
// särmiö kulmista c[0-7] (bitit x, y, z); uv(p, tahko) antaa pikselin
function sarmio(c, uv) {
  const T = [];
  [[0, 1, 3, 2], [5, 4, 6, 7], [2, 3, 7, 6], [1, 0, 4, 5], [4, 0, 2, 6], [1, 5, 7, 3]].forEach((f, t) => { const Q = f.map((i) => P(c[i], ...uv(c[i], t))); T.push([Q[0], Q[1], Q[2]], [Q[0], Q[2], Q[3]]); });
  return ulos(T);
}
function geo(v) {
  const D = LATTIAT[v], T = [], o = D.ox, A = D.n / 100; let y0 = 0;   // A = puolet sivusta (m)
  D.w.forEach((w, b) => {   // lankut vähän eri korkeudella ja kierossa, päissä millien ero
    const h = (i) => hash(b * 9 + i, 80 + v), za = -A + y0 / 50, zb = za + w / 50, x0 = -A + h(1) * 0.008, x1 = A - h(2) * 0.008, d = h(3) * 0.006;
    const c = Array.from({ length: 8 }, (_, i) => [i & 1 ? x1 : x0, i & 2 ? 0.2 - d - h(4 + (i & 1) + (i >> 1 & 2)) * 0.004 : 0.115, i & 4 ? zb - 0.004 : za]);
    T.push(...sarmio(c, (p, t) => t === 2 || t === 3 ? [o + (p[0] + A) * 50, D.oy + 0.2 + (p[2] + A) * 49.8] : t < 2 ? [o + (p[0] + A) * 50 + 9, p[1] > 0.15 ? 100.3 : 107.6] : [o + 2 + b * 21 + (p[2] - za) * 48, p[1] > 0.15 ? 118.3 : 127.4]));
    y0 += w;
  });
  for (const x of niskat(A)) {   // niskat lankkujen alla
    const c = Array.from({ length: 8 }, (_, i) => [x + (i & 1 ? 0.08 : -0.08), i & 2 ? 0.118 : 0, (i & 4 ? 1 : -1) * (A - 0.003)]);
    T.push(...sarmio(c, (p, t) => t < 2 ? [o + 24 + (p[0] - x) * 50, p[1] > 0.05 ? 118.3 : 126] : t < 4 ? [o + (p[2] + A) * 50, 108.3 + (p[0] - x + 0.08) * 55] : [o + (p[2] + A) * 50 + 14, p[1] > 0.05 ? 108.3 : 114]));
  }
  return flatGeo(T);
}
const niskat = (A) => A < 1 ? [-0.41, 0.41] : [-0.91, 0, 0.91];
let _g = null, _m = null;
// sivu = 2 tai 1 m
export function makeLattia(sivu = 2) {
  if (!_g) {
    _g = { 2: [geo(0), geo(1)], 1: [geo(2), geo(3)] };
    const map = canvasTex(TW, TH, (g) => { const im = g.createImageData(TW, TH); maalaa((x, y, c) => { const i = (y * TW + x) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255; }); g.putImageData(im, 0, 0); });
    _m = new THREE.MeshLambertMaterial({ map });
  }
  const m = new THREE.Mesh(_g[sivu][0], _m), A = sivu / 2; m.castShadow = m.receiveShadow = true; m.name = 'lattia'; m.userData.muodot = _g[sivu];
  let z = -A; m.userData.osat = LATTIAT[sivu === 2 ? 0 : 2].w.map((w) => { const a = z; z += w / 50; return [-A, 0.115, a, A, 0.2, z]; }).concat(niskat(A).map((x) => [x - 0.08, 0, -A, x + 0.08, 0.115, A]));
  return m;
}
export function asetaLattia(o, x, y, z) {
  const m = o.getObjectByName('lattia'), h = (i) => hash(Math.round(x * 4) + i * 131, Math.round(z * 4) + Math.round(y) * 57) > 0.5; m.geometry = m.userData.muodot[h(6) ? 1 : 0]; m.scale.set(h(7) ? 1 : -1, 1, h(8) ? 1 : -1);
}
