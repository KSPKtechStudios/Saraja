// Rakennuspalojen yhteinen puutavara: yksi 128 x 256 px tekstuuri (lankut, kuorittu ja kuorellinen riuku, päätypuu, vitsas,
// oljet ja tuohi) ja apurit, joilla siitä tehdään palkkeja ja riukuja. Low poly, 50 px / m, syyt aina pituussuuntaan.
import * as THREE from 'three';
import { hash, flatGeo } from './axe.js';
import { canvasTex } from './textures.js';
import { ulos } from './tyopoyta.js';
import { PAL } from './tolppa.js';

const TW = 128, TH = 256, V = PAL.v;
const KUORI = [[38, 30, 25], [58, 46, 37], [80, 65, 52], [102, 86, 70], [124, 108, 90]];
const OLKI = [[104, 80, 40], [138, 110, 56], [170, 140, 76], [198, 170, 102], [220, 196, 134]];
const TUOHI = [[70, 52, 40], [150, 124, 96], [186, 164, 134], [208, 192, 166], [222, 210, 190]];
// kaistat: [ylin rivi, rivejä]
export const KAISTA = { p0: [0, 14], p1: [14, 14], p2: [28, 14], p3: [42, 14], p4: [56, 14], p5: [70, 14], k0: [84, 16], k1: [100, 16], b0: [116, 16], b1: [132, 16], vitsas: [148, 16], olki: [164, 64], tuohi: [228, 28] };
const SAVY = [3, 2, 4, 3, 2, 3];

export function maalaa(put) {
  const v = (x, y, k) => put(x, y, V[Math.max(0, Math.min(5, k))]);
  for (let b = 0; b < 6; b++) {   // lankut
    const ox = 20 + (b * 47) % 90, or = 4 + (b * 5) % 6, ra = (b * 61 + 30) % 80;
    for (let y = 0; y < 14; y++) for (let x = 0; x < TW; x++) {
      const dx = Math.abs(x - ox), dy = y - or, yy = dx < 10 && dy && Math.abs(dy) < 5 ? y - Math.sign(dy) * Math.round((1 - dx / 10) * 1.7) : y;
      const e = (x + Math.floor(hash(yy + b * 17, 140) * 128)) % 128, L = 30 + hash(yy, 141 + b) * 50, t = SAVY[b];
      let k = t; if (yy % 3 === 1 && e < L) k--; else if (yy % 4 === 2 && e < L * 0.45) k++;
      if (y === 0) k = t + 2; else if (y === 13) k = t - 2;
      const d = Math.hypot(dx / 1.4, dy); if (d < 2.1) k = d < 0.8 ? 0 : d < 1.5 ? 1 : 2;
      if (x > ra && x < ra + 26 && y === 9 + (x > ra + 14 ? 1 : 0)) k = x < ra + 5 || x > ra + 21 ? 1 : 0;
      v(x, b * 14 + y, k);
    }
  }
  for (let q = 0; q < 4; q++) for (let y = 0; y < 16; y++) for (let x = 0; x < TW; x++) {   // riu'ut: valo ylhäältä, kaista kiertää riu'un kerran
    const e = (x + Math.floor(hash(y + q * 9, 150) * 128)) % 128, val = y < 4 ? 1 : y > 10 ? -1 : 0, laikku = hash((x >> 3) + q * 40, 151 + (y >> 2)), pala = q === 3 && hash((x + y * 3) >> 5, 152 + (y >> 2)) > 0.72;   // kuori irronnut kapeina suikaleina
    if (q < 2 || pala) { let k = (q === 1 ? 2 : 3) + val; if (y % 3 === 1 && e < 50) k--; if ((x + q * 31) % 47 < 3 && y > 5 && y < 9) k = 1; v(x, 84 + q * 16 + y, k); }
    else { let k = 2 + val; if (laikku > 0.7) k++; else if (laikku < 0.25) k--; if (y % 4 === 1 && e < 36) k--; if (x % 29 === (q * 7 + (y >> 2)) % 29) k = 0; put(x, 84 + q * 16 + y, KUORI[Math.max(0, Math.min(4, k))]); }
  }
  for (let y = 0; y < 16; y++) for (let x = 0; x < TW; x++) {
    if (x < 32) { const d = Math.hypot((x % 16) - 7.5 - (x > 15 ? 1 : -0.6), y - 7.5), r = Math.round(d); put(x, 148 + y, d > 7.4 ? V[1] : V[d < 1 ? 1 : r % 2 ? 3 : 4]); }   // päätypuu
    else if (x < 48) v(x, 148 + y, (y + (x >> 3)) % 4 === 0 ? 2 : 4);
    else put(x, 148 + y, [[74, 48, 30], [106, 70, 42], [138, 96, 58]][(x + y * 2) % 6 < 2 ? 0 : (x + y * 2) % 6 < 4 ? 1 : 2]);   // vitsas: kierretty oksa
  }
  for (let y = 0; y < 64; y++) for (let x = 0; x < TW; x++) {   // oljet: eri pituisia korsia
    const j = Math.floor((x + hash(y, 160) * 128) / 32), t = hash(j, 161 + y), reuna = Math.floor(x + hash(y, 160) * 128) % 32 === 0;
    put(x, 164 + y, OLKI[reuna ? 0 : t < 0.06 ? 0 : t < 0.3 ? 1 : t < 0.68 ? 2 : t < 0.93 ? 3 : 4]);
  }
  for (let y = 0; y < 28; y++) for (let x = 0; x < TW; x++) {   // tuohi: vaakaviirut
    const j = Math.floor((x + hash(y, 170) * 128) / 13), t = hash(j, 171 + y); put(x, 228 + y, TUOHI[y === 0 || y === 27 ? 1 : t > 0.86 ? 0 : t > 0.72 ? 1 : t < 0.3 ? 4 : hash(x >> 4, 172 + (y >> 3)) > 0.5 ? 3 : 2]);
  }
}
// Pikselitekstuurista materiaali
export function kartta(w, h, piirra) {
  const map = canvasTex(w, h, (g) => { const im = g.createImageData(w, h); piirra((x, y, c) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255; }); g.putImageData(im, 0, 0); });
  return new THREE.MeshLambertMaterial({ map });
}
// Joka palalla on oma puulajinsa: [harmaannus 0-1, punainen, vihreä, sininen kerroin]. Oljet ja tuohi pysyvät omissa väreissään.
const LAJI = { manty: [0, 1, 1, 1], leppa: [0.3, 0.84, 0.66, 0.54], tumma: [0.15, 0.62, 0.54, 0.47], koivu: [0.12, 1.24, 1.2, 1.1], harmaa: [0.6, 1.34, 1.3, 1.24] }, _m = {};
export const puuaine = (laji = 'manty') => (_m[laji] ||= kartta(TW, TH, (put) => maalaa((x, y, c) => {
  if (y >= 164 || laji === 'manty' || (y >= 148 && x >= 48)) return put(x, y, c);
  const [h, ...k] = LAJI[laji], v = c[0] * 0.35 + c[1] * 0.5 + c[2] * 0.15; put(x, y, c.map((a, i) => Math.min(255, Math.round((a + (v - a) * h) * k[i]))));
})));
const P = (p, u, w) => ({ p, uv: [u / TW, 1 - w / TH] });
const TAHKOT = [[0, 1, 3, 2], [5, 4, 6, 7], [2, 3, 7, 6], [1, 0, 4, 5], [4, 0, 2, 6], [1, 5, 7, 3]];   // z0 z1 y1 y0 x0 x1
// särmiö: L = pituussuunta (0 x, 1 y, 2 z), kaista, u0 = tekstuurin alku; muoto siirtää kulmia (p, i) => p
export function palkki(T, [x0, y0, z0], [x1, y1, z1], L, kaista, u0 = 0, muoto = null) {
  const lo = [x0, y0, z0], hi = [x1, y1, z1], [k, R] = KAISTA[kaista], O = [], c = Array.from({ length: 8 }, (_, i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]);
  TAHKOT.forEach((f, t) => {
    const N = t < 2 ? 2 : t < 4 ? 1 : 0, a = [0, 1, 2].filter((j) => j !== N && j !== L), q = f.map((i) => {
      const p = c[i], s = (j) => (p[j] - lo[j]) / (hi[j] - lo[j] || 1), m = muoto ? muoto(p, i) : p;
      if (N === L) return P(m, 33 + s(a[0]) * 13, 149 + s(a[1]) * 13);
      const lev = Math.min(R - 0.6, (hi[a[0]] - lo[a[0]]) * 50), r = a[0] === 1 ? 1 - s(1) : s(a[0]);   // kapea syrjä ottaa vain leveytensä verran rivejä
      return P(m, u0 + (p[L] - lo[L]) * 50, k + 0.3 + r * lev);
    });
    O.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]);
  });
  T.push(...ulos(O));
}
// riuku pisteiden kautta: pts [[x, y, z], säde], n särmää
export function riuku(T, pts, n, kaista, u0 = 0, paat = true) {
  const [k, R] = KAISTA[kaista], A = pts.map(([p]) => new THREE.Vector3(...p)), O = []; let len = 0, X0 = null;
  const ren = pts.map(([, r], i) => {
    const D = A[Math.min(A.length - 1, i + 1)].clone().sub(A[Math.max(0, i - 1)]).normalize(), X = X0 ? X0.clone().addScaledVector(D, -X0.dot(D)) : new THREE.Vector3(0, 1, 0).cross(D); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize(); X0 = X;   // suunta periytyy renkaasta toiseen, joten pystypuu ei kierry
    const Y = D.clone().cross(X); if (i) len += A[i].distanceTo(A[i - 1]);
    return { u: u0 + len * 50, p: Array.from({ length: n }, (_, j) => { const a = (j + 0.5) / n * Math.PI * 2; return A[i].clone().addScaledVector(Y, Math.cos(a) * r).addScaledVector(X, Math.sin(a) * r).toArray(); }) };
  });
  for (let i = 0; i < ren.length - 1; i++) for (let j = 0; j < n; j++) {
    const m = (j + 1) % n, w0 = k + 0.3 + j / n * (R - 0.6), w1 = k + 0.3 + (j + 1) / n * (R - 0.6), a = P(ren[i].p[j], ren[i].u, w0), b = P(ren[i].p[m], ren[i].u, w1), c = P(ren[i + 1].p[m], ren[i + 1].u, w1), d = P(ren[i + 1].p[j], ren[i + 1].u, w0);
    O.push([a, b, c], [a, c, d]);
  }
  if (paat) for (const [r, s] of [[ren[0], 1], [ren[ren.length - 1], -1]]) for (let j = 1; j < n - 1; j++) { const q = [0, j, j + 1].map((m) => P(r.p[m], 7.5 + Math.cos(m / n * 6.283) * 7, 155.5 + Math.sin(m / n * 6.283) * 7)); O.push(s > 0 ? [q[0], q[2], q[1]] : q); }
  T.push(...ulos(O));
}
export function verkko(T, aine, nimi, osat = []) { const m = new THREE.Mesh(Array.isArray(T) ? flatGeo(T) : T, aine); m.castShadow = m.receiveShadow = true; m.name = nimi; m.userData.osat = osat; return m; }
