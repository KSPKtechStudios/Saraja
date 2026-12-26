// Kvartsi: esineen sirpale (katkennut vuorikide) ja kallion kvartsisuoni kideryppäineen. Molemmat samaa kidettä:
// kuusitahkoinen särmiö, epäkeskinen kärki, juuressa maito ja kärjessä kirkas. Low poly, tasasävyiset pikselitahkot, ei kohinaa.
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo } from './axe.js';
import { makeRng } from './noise.js';

const S = [[150, 160, 178], [178, 188, 204], [204, 212, 224], [226, 231, 238], [242, 245, 248], [255, 255, 255]];   // kylmä varjo -> valo
const RU = [[112, 62, 34], [156, 92, 50], [196, 134, 84]];   // rautasaostuma murtopinnassa
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// yksi tahko tekstuuriin: w x h px, y = 0 kärjen puolella. Vaalea särmä, maitopilvi juuressa, kasvuviirut ja sisäinen halkeama.
function tahko(put, x0, y0, w, h, i, savy) {
  const maito = Math.round(h * (0.45 + 0.13 * (i % 3))), viiru = [Math.round(h * 0.2) + (i % 3) * 2, Math.round(h * 0.34) + (i % 2) * 3];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let k = savy;
    if (y > maito + Math.abs(x - (i % 2 ? 1 : w - 2)) * 1.5) k += 1;                       // maitopilven porrastettu reuna
    if (viiru.includes(y) && x > 0 && x < w - 1 - (i % 2)) k -= 1;                          // kasvuviiru
    if (i % 3 === 1 && y > h * 0.4 && y < h * 0.7 && x === Math.round((y - h * 0.4) * 0.4) + 1) k -= 1;   // halkeama
    if (x === 0) k += 2;                                                                    // särmä kiiltää
    put(x0 + x, y0 + y, S[Math.max(0, Math.min(5, k))]);
  }
}
const piirra = (W, H, f) => canvasTex(W, H, (g) => {
  const im = g.createImageData(W, H); f((x, y, c) => { const i = (y * W + x) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255; }); g.putImageData(im, 0, 0);
}, { mip: false });

// Kide: juuri p, suunta d, pituus L, säde R. uvSivu(i, a, b) = i:s kylki, a leveydessä 0-1, b 0 = kärki, 1 = juuri. Palauttaa kolmiot.
function kide(p, d, L, R, r, uvSivu, { olka = 0.72, lit = 1, pohja = null } = {}) {
  const u = V3(0, 1, 0).cross(d); if (u.length() < 0.1) u.set(1, 0, 0).cross(d); u.normalize(); const v = d.clone().cross(u), T = [];
  const k0 = r() * 6.28, sade = Array.from({ length: 6 }, (_, i) => R * (i % 2 ? 0.86 : 1.08) * (0.94 + r() * 0.12));
  const P = (i, t, s, x = 0, y = 0) => { const a = k0 + (i % 6) / 6 * Math.PI * 2, q = sade[i % 6] * s; return p.clone().addScaledVector(d, t).addScaledVector(u, Math.cos(a) * q + x).addScaledVector(v, Math.sin(a) * q * lit + y); };
  const kx = (r() - 0.5) * R * 0.7, ky = (r() - 0.5) * R * 0.7, karki = P(0, L, 0, kx, ky);
  const olat = Array.from({ length: 6 }, (_, i) => L * (olka + (i % 2 ? 0.06 : -0.05) + (r() - 0.5) * 0.05)), alat = sade.map((_, i) => (pohja ? L * 0.07 * [0.2, 1, 0.5, 1.2, 0.6, 0.1][i] : 0));
  const c = (q, w) => ({ p: [q.x, q.y, q.z], uv: w });
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6, a = P(i, alat[i], 0.9), b = P(j, alat[j], 0.9), e = P(j, olat[j], 1), f = P(i, olat[i], 1), y = (t) => 1 - t / L;
    const A = c(a, uvSivu(i, 0, y(alat[i]))), B = c(b, uvSivu(i, 1, y(alat[j]))), E = c(e, uvSivu(i, 1, y(olat[j]))), F = c(f, uvSivu(i, 0, y(olat[i])));
    T.push([A, B, E], [A, E, F], [c(f, uvSivu(i + 6, 0, 1)), c(e, uvSivu(i + 6, 1, 1)), c(karki, uvSivu(i + 6, 0.5, 0))]);
    if (pohja) T.push([c(b, pohja(i, 1)), c(a, pohja(i, 0)), c(P(0, -L * 0.03, 0), pohja(i, 2))]);
  }
  return T;
}

// ---------- Esine: katkennut kide, noin 21 cm. Tekstuuri 64 x 64: kyljet y 0-39, kärjen tahkot y 40-55, murtopinta y 56-63 ----------
const SAVY = [3, 2, 1, 2, 3, 1];
export const sirpaleTex = () => piirra(64, 64, (put) => {
  for (let i = 0; i < 6; i++) {
    tahko(put, i * 10, 0, 10, 40, i, SAVY[i]);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 10; x++) put(i * 10 + x, 40 + y, S[Math.min(5, [4, 3, 2, 5, 3, 2][i] + (Math.abs(x - 4.5) > y * 0.3 - 0.6 ? 1 : 0))]);
  }
  for (let y = 56; y < 64; y++) for (let x = 0; x < 64; x++) { const k = (x >> 2) + (y >> 1); put(x, y, k % 5 === 0 ? RU[0] : k % 5 === 1 ? RU[1] : k % 5 === 2 ? RU[2] : S[k % 2 + 1]); }
});
export function sirpaleGeo() {
  const T = kide(V3(-0.105, 0, 0), V3(1, 0, 0), 0.215, 0.04, makeRng(18), (i, a, b) => (i < 6 ? [(i * 10 + 0.2 + a * 9.6) / 64, 1 - (0.3 + b * 39.4) / 64] : [((i - 6) * 10 + 0.4 + a * 9.2) / 64, 1 - (40.4 + b * 15.2) / 64]),
    { olka: 0.6, lit: 0.85, pohja: (i, k) => [(4 + i * 9 + [0, 8, 4][k]) / 64, 1 - (k === 2 ? 57 : 63) / 64] });
  return flatGeo(T);
}

// ---------- Suoni: x = juonen suunta (noin 1,9 m), y = leveys, z = ulos kalliosta. Tekstuuri 128 x 64: juoni y 0-31, kiteiden tahkot y 32-63 ----------
export const suoniTex = () => piirra(128, 64, (put) => {
  for (let y = 0; y < 32; y++) for (let x = 0; x < 128; x++) {   // maitokvartsi: vinot kerrokset ja rautaviiru
    const k = Math.floor((x + y * 2 + (y >> 2) * 3) / 9) % 7, rauta = (x * 3 + y * 5) % 97 < 5 && y % 16 > 8;
    put(x, y, rauta ? RU[2] : S[[4, 3, 4, 5, 3, 4, 2][k]]);
  }
  for (let i = 0; i < 16; i++) tahko(put, i * 8, 32, 8, 32, i, [4, 3, 5, 2, 4, 3][i % 6]);
});
export function suoniGeo() {
  const r = makeRng(4711), T = [];
  const reuna = (n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1, w = 0.175 * Math.pow(1 - t * t * 0.96, 0.6); return { x: t * 0.95, y: Math.sin(i * 1.4) * 0.04, w: w * (0.75 + r() * 0.5), z: 0.07 + r() * 0.05 }; });
  const R = reuna(9), uv = (q) => [0.5 + q.x * 0.5, 1 - (16 - q.y * 55) / 64], c = (x, y, z) => { const q = V3(x, y, z); return { p: [x, y, z], uv: uv(q) }; };
  // juoni: särmikäs harjanne, joka uppoaa reunoiltaan kallioon
  for (let i = 0; i < R.length - 1; i++) {
    const a = R[i], b = R[i + 1], Q = (q) => [c(q.x, q.y - q.w, -0.2), c(q.x, q.y - q.w * 0.55, q.z * 0.75), c(q.x + 0.02, q.y + q.w * 0.3, q.z), c(q.x, q.y + q.w, -0.2)], A = Q(a), B = Q(b);
    for (let k = 0; k < 3; k++) if (i % 2) T.push([A[k], B[k], B[k + 1]], [A[k], B[k + 1], A[k + 1]]); else T.push([A[k], B[k], A[k + 1]], [B[k], B[k + 1], A[k + 1]]);
  }
  // kolme kiderypästä: iso kide keskellä, pienemmät kallistuvat siitä poispäin
  const cell = (o) => (i, a, b) => [(((i + o) % 16) * 8 + 0.3 + a * 5.4) / 128, 1 - (32.3 + b * 31) / 64];
  for (const [x, y, s, n] of [[-0.5, 0.0, 0.85, 5], [0.08, 0.0, 1.25, 7], [0.45, 0.0, 0.7, 4]]) for (let i = 0; i < n; i++) {
    const a = i * 2.4 + x * 5, e = i ? 0.4 + (i % 3) * 0.14 : 0.12, d = V3(Math.cos(a) * e * 1.2, Math.sin(a) * e, 1).normalize(), m = i ? 0.55 + r() * 0.3 : 1;
    T.push(...kide(V3(x + Math.cos(a) * (i ? 0.06 : 0) * s, y + Math.sin((x / 0.95 + 1) * 6.3) * 0.04 + Math.sin(a) * (i ? 0.045 : 0) * s, -0.06), d, 0.36 * s * m, 0.052 * s * (i ? 0.75 : 1), r, cell(i * 5)));
  }
  const g = flatGeo(T); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g;
}
