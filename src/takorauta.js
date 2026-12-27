// Taottu rauta: yksi 64 x 64 px tekstuuri ja apurit, joilla siitä taivutetaan tankoja, vanteita ja levyjä (seinäsoihtu, kattokruunu, rautakanki).
// Low poly, tasavarjostus. Valo tulee vasemmalta ylhäältä, ja vasaran jäljet ovat säännöllisiä lovia, eivät kohinaa.
import * as THREE from 'three';
import { hash, flatGeo } from './axe.js';
import { kartta } from './puutavara.js';

const F = [[24, 25, 29], [38, 40, 46], [55, 58, 66], [76, 80, 90], [106, 111, 121], [146, 150, 158]], RU = [[70, 44, 32], [98, 60, 38]], PI = [[58, 26, 10], [112, 54, 16], [176, 98, 28], [226, 158, 62]];
// alueet [x0, x1, y0, y1] pikseleinä
const ALUE = { levy: [0, 32, 0, 32], kierre: [32, 64, 0, 32], vanne: [0, 64, 32, 48], noki: [0, 32, 48, 64], pihka: [32, 48, 48, 64], reuna: [48, 64, 48, 64] };

function piirra(put) {
  // levy: limittäiset vasaran lovet, kukin valoisa vasemmasta yläreunasta ja tumma alhaalta oikealta; syvimmissä vähän ruostetta
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const r = Math.floor(y / 5.34), X = (x + (r % 2) * 4) % 32, i = X >> 3, u = X % 8, v = y - Math.round(r * 5.34), h = hash(i + r * 7, 401);
    let k = h > 0.7 ? 3 : 2; if ((u <= 1 && v < 4) || (v === 0 && u < 5)) k++; if (u >= 6 && v > 1 || v >= 4 && u > 2) k--; if (u === 2 && v === 1) k++;
    put(x, y, h < 0.14 && u > 2 && u < 6 && v > 1 && v < 4 ? RU[(u + v) & 1] : F[k]);
  }
  // kierretty tanko: vinot harjanteet
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) put(32 + x, y, F[[4, 5, 3, 2, 2, 1, 0, 2][(x + y) % 8]]);
  // vanne: kirkkaaksi kuluneet reunat ja niiden välissä taltalla lyöty sahalaita ja pisteet
  for (let y = 0; y < 16; y++) for (let x = 0; x < 64; x++) {
    const m = x % 16, z = 4 + Math.abs(m - 8), d = y - z; let k = hash(x >> 3, 410 + (y >> 2)) > 0.6 ? 3 : 2;
    if (y === 0) k = 5; else if (y === 1) k = 3; else if (y === 14) k = 4; else if (y === 15) k = 1;
    else if (d === 0) k = 0; else if (d === 1) k = 4; else if ((m === 8 && (y === 9 || y === 10)) || (m === 0 && (y === 5 || y === 6))) k = y % 5 === 4 || y === 5 ? 0 : 4;
    put(x, 32 + y, F[k]);
  }
  for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) put(x, 48 + y, F[(x + y * 3) % 11 === 0 ? 2 : hash(x >> 2, 420 + (y >> 2)) > 0.5 ? 1 : 0]);   // noki
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5), g = Math.hypot(x - 5, y - 5); put(32 + x, 48 + y, PI[d > 7 ? 0 : g < 1.6 ? 3 : g < 4 ? 2 : 1]); }   // kuppi täynnä pihkaa
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) put(48 + x, 48 + y, F[y < 2 ? 5 : y < 6 ? 4 : y > 12 ? 2 : 3]);   // syrjä
}
let _m = null;
export const rautaAine = () => { if (!_m) { _m = kartta(64, 64, piirra); _m.side = THREE.DoubleSide; } return _m; };

const uv = (a, s, t) => { const [x0, x1, y0, y1] = ALUE[a]; return [(x0 + 0.3 + (x1 - x0 - 0.6) * s) / 64, 1 - (y0 + 0.3 + (y1 - y0 - 0.6) * t) / 64]; };
const K = (p, a, s, t) => ({ p, uv: uv(a, s, t) }), nelio = (T, a, b, c, d) => T.push([a, b, c], [a, c, d]);
const V = (p) => new THREE.Vector3(p[0], p[1], p[2]);

// Tanko pisteiden [x, y, z, säde] kautta. ref = suunta, joka ei ole missään kohdassa tangon suuntainen; kiinni = päät yhdistyvät (ketjun lenkki)
export function tanko(T, P, n, alue, ref = [1, 0, 0], { kiinni = false, rot = Math.PI / 4, toista = 1 } = {}) {
  const N = P.length, R = V(ref), ren = P.map((p, i) => {
    const D = V(P[kiinni ? (i + 1) % N : Math.min(N - 1, i + 1)]).sub(V(P[kiinni ? (i + N - 1) % N : Math.max(0, i - 1)])).normalize(), X = new THREE.Vector3().crossVectors(D, R).normalize(), Y = new THREE.Vector3().crossVectors(X, D), O = V(p);
    return Array.from({ length: n }, (_, k) => { const a = rot + k / n * Math.PI * 2; return O.clone().addScaledVector(X, Math.cos(a) * p[3]).addScaledVector(Y, Math.sin(a) * p[3]).toArray(); });
  });
  const M = kiinni ? N : N - 1; let l = 0;
  for (let i = 0; i < M; i++) {
    const q = (i + 1) % N, d = V(P[i]).distanceTo(V(P[q])) * 100 / 32 * toista, t0 = l % 1, t1 = Math.min(1, t0 + d); l = t1 >= 1 ? 0 : t1;
    for (let k = 0; k < n; k++) { const j = (k + 1) % n; nelio(T, K(ren[i][k], alue, k / n, t0), K(ren[i][j], alue, (k + 1) / n, t0), K(ren[q][j], alue, (k + 1) / n, t1), K(ren[q][k], alue, k / n, t1)); }
  }
  if (!kiinni) for (const r of [ren[0], ren[N - 1]]) for (let k = 1; k < n - 1; k++) T.push([K(r[0], 'reuna', 0, 0.2), K(r[k], 'reuna', 1, 0.5), K(r[k + 1], 'reuna', 0, 0.8)]);
}
// Pyörähdyskappale y-akselin ympäri kohdassa o: renkaat [säde, y], alueet väleittäin
export function sorvi(T, o, R, n, alueet, rot = 0) {
  const p = (r, k) => { const a = rot + k / n * Math.PI * 2; return [o[0] + Math.cos(a) * r[0], o[1] + r[1], o[2] + Math.sin(a) * r[0]]; };
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < n; k++) {
    const a = alueet[i] || alueet[0], P = a === 'pihka' ? (r, j) => { const w = rot + j / n * Math.PI * 2, m = r[0] / Math.max(R[i][0], R[i + 1][0], 1e-4) * 0.5; return K(p(r, j), a, 0.5 + Math.cos(w) * m, 0.5 + Math.sin(w) * m); } : (r, j, t) => K(p(r, j), a, (j % 2 ? 1 : 0), t);
    const A = P(R[i], k, 1), B = P(R[i], k + 1, 1), C = P(R[i + 1], k + 1, 0), D = P(R[i + 1], k, 0);
    if (R[i][0] < 1e-4) T.push([A, C, D]); else if (R[i + 1][0] < 1e-4) T.push([A, B, C]); else nelio(T, A, B, C, D);
  }
}
// Taottu levy xy-tasossa: ääriviiva, paksuus z0-z1 ja viistottu etureuna
export function levy(T, piste, z0, z1, viiste = 0.82, px = 100) {
  const n = piste.length, c = [0, 1].map((a) => piste.reduce((s, p) => s + p[a], 0) / n), zk = z0 + (z1 - z0) * 0.45;
  const ulko = (z) => piste.map(([x, y]) => [x, y, z]), etu = piste.map(([x, y]) => [c[0] + (x - c[0]) * viiste, c[1] + (y - c[1]) * (1 - (1 - viiste) * 0.4), z1]), a = ulko(z0), b = ulko(zk);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n; nelio(T, K(a[i], 'reuna', 0, 1), K(a[j], 'reuna', 1, 1), K(b[j], 'reuna', 1, 0.5), K(b[i], 'reuna', 0, 0.5));
    nelio(T, K(b[i], 'reuna', 0, 0.45), K(b[j], 'reuna', 1, 0.45), K(etu[j], 'reuna', 1, 0), K(etu[i], 'reuna', 0, 0));
    // etupinta kaistoina keskiviivasta, jotta tekstuuri ei veny: pisteet ovat pareittain vastakkain
    const q = Math.abs(etu[i][1] - etu[j][1]) * px / 32, s = Math.abs(etu[i][0] - c[0]) * px / 32, w = Math.abs(etu[j][0] - c[0]) * px / 32, t = Math.min(1, q);
    const mi = [c[0], etu[i][1], z1], mj = [c[0], etu[j][1], z1]; nelio(T, K(mi, 'levy', 0, 0), K(etu[i], 'levy', Math.min(1, s), 0), K(etu[j], 'levy', Math.min(1, w), t), K(mj, 'levy', 0, t));
  }
}
// Vanne: pystypinta, jossa sahalaitakuvio, ja paksuus sisäänpäin
export function vanne(T, r, y0, y1, paksu, n, kierroksia) {
  const p = (R, k, y) => { const a = k / n * Math.PI * 2; return [Math.cos(a) * R, y, Math.sin(a) * R]; }, k1 = n / kierroksia;
  for (let k = 0; k < n; k++) {
    const u = (k % k1) / k1, w = u + 1 / k1;
    nelio(T, K(p(r, k, y0), 'vanne', u, 1), K(p(r, k + 1, y0), 'vanne', w, 1), K(p(r, k + 1, y1), 'vanne', w, 0), K(p(r, k, y1), 'vanne', u, 0));
    const q = r - paksu; nelio(T, K(p(q, k + 1, y0), 'levy', u, 0.5), K(p(q, k, y0), 'levy', w % 1 || 1, 0.5), K(p(q, k, y1), 'levy', w % 1 || 1, 0), K(p(q, k + 1, y1), 'levy', u, 0));
    for (const [y, t] of [[y1, 0], [y0, 0.9]]) nelio(T, K(p(r, k, y), 'reuna', 0, t), K(p(r, k + 1, y), 'reuna', 1, t), K(p(q, k + 1, y), 'reuna', 1, t + 0.1), K(p(q, k, y), 'reuna', 0, t + 0.1));
  }
}
export const siirra = (T, f) => T.map((t) => t.map((q) => ({ p: f(q.p), uv: q.uv })));
export const rautaverkko = (T, nimi, osat = []) => { const m = new THREE.Mesh(T.isBufferGeometry ? T : flatGeo(T), rautaAine()); m.castShadow = m.receiveShadow = true; m.name = nimi; m.userData.osat = osat; return m; };

// Rautakanki (materiaali): paksusta keskeltä kohti suippoja päitä taottu, vähän vino
let _k = null;
export function makeRautakanki() {
  if (!_k) {
    const T = []; tanko(T, [[-0.17, 0.012, 0.004, 0.012], [-0.13, 0.004, 0, 0.026], [-0.05, 0, -0.004, 0.036], [0.05, 0.003, 0.002, 0.038], [0.13, 0, 0.004, 0.028], [0.18, 0.01, -0.002, 0.011]], 4, 'levy', [0, 0, 1], { toista: 0.8 });
    _k = flatGeo(T);
  }
  const g = new THREE.Group(); g.add(rautaverkko(_k, 'rauta')); g.name = 'rauta'; return g;
}
