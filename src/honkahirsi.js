// Honkapylväs ja honkaorsi: kuorittu, pyöreä ja melkein suora järeä honka. Samat sävyt kuin honkahirsiseinässä. Low poly, 50 px / m.
//
// Pinnassa on kuorimaraudan vedot, ohuita kaistaleita vaaleaa pintapuuta, oksia ja pitkä kuivumishalkeama. Päät ovat aina saman
// kokoiset ja keskellä, joten hirret jatkuvat toisistaan. Muotoja on kolme, ja paikka ratkaisee muodon ja asennon.
import * as THREE from 'three';
import { flatGeo, hash } from './axe.js';
import { kartta } from './puutavara.js';
import { ulos } from './tyopoyta.js';
import { V, MANTO, PIHKA } from './hirsiseina.js';

const TW = 128, TH = 128, PX = 50, A = 0.13, N = 12, W = 42, PAAT = 84, TAPPI = 116;   // N = särmiä, W = rivejä ympäri runkoa (kaksi kuviota), päät, tapit
const OKSAT = [[[27, 6], [92, 17], [58, 31]], [[14, 24], [76, 9], [108, 36]]];   // [x, rivi] kuvioittain
const RAOT = [[[40, 24, 58], [4, 38, 34]], [[24, 15, 62], [84, 29, 36]]];   // [x, rivi, pituus]
const KAISTAT = [[[6, 12, 44, 4], [66, 25, 50, 3], [30, 37, 30, 3]], [[40, 3, 52, 4], [2, 18, 30, 3], [70, 30, 40, 4]]];   // pintapuuta: [x, rivi, pituus, leveys]

function maalaa(put) {
  const S = (k) => V[Math.max(0, Math.min(5, k))];
  for (let q = 0; q < 2; q++) {
    const P = (x, y, c) => put(((x % TW) + TW) % TW, q * W + ((y % W) + W) % W, c), ero = (a, b) => ((a - b + W * 1.5) % W) - W / 2;
    for (let y0 = 0, r = 0; y0 < W; r++) {   // kuorimaraudan vedot: kaistaleet, joilla on oma sävynsä
      const w = Math.min(W - y0, 3 + Math.floor(hash(r, 520 + q) * 3)), t = hash(r, 521 + q) > 0.45 ? 3 : 2, raja = Math.floor(hash(r, 522 + q) * 128);
      for (let y = y0; y < y0 + w; y++) for (let x = 0; x < TW; x++) {
        let yy = y; for (const [ox, oy] of OKSAT[q]) { const dx = Math.abs(x - ox), dy = ero(y, oy); if (dx < 12 && dy && Math.abs(dy) < 6) yy -= Math.sign(dy) * Math.round((1 - dx / 12) * 2.2); }   // syyt kiertävät oksan
        const m = (yy + W) % W, e = (x + Math.floor(hash(m + q * 50, 523) * 128)) % 128, L = 40 + hash(m, 524 + q) * 56, o = (x - raja + TW) % TW; let k = t + (o < 64 && w > 3 ? 1 : 0);
        if (m % 2 === 1 && e < L) k--; else if (m % 4 === 2 && e < L * 0.6) k++; if (y === y0 + w - 1) k = Math.min(k, t - 1);
        P(x, y, S(k));
      }
      y0 += w;
    }
    for (const [x, y, n, h] of KAISTAT[q]) for (let a = 0; a < n; a++) { const c = a < 4 || a > n - 5 ? 1 : 0; for (let b = c; b < h - (a % 11 > 7 ? 1 : 0) - c; b++) P(x + a, y + b, MANTO[b === c ? 2 : (a + b * 17) % 29 < 11 ? 0 : 1]); }
    for (const [ox, oy] of OKSAT[q]) for (let b = -3; b <= 3; b++) for (let a = -4; a <= 4; a++) { const d = Math.hypot(a / 1.35, b); if (d < 3) P(ox + a, oy + b, S(d < 0.9 ? 0 : d < 1.6 ? 2 : d < 2.4 ? 1 : 2)); }
    for (const [x, y, n] of RAOT[q]) for (let a = 0; a < n; a++) { const v = y + (a > n * 0.4 ? 1 : 0) + (a > n * 0.75 ? 1 : 0), ohut = a < 6 || a > n - 7; P(x + a, v, S(ohut ? 1 : 0)); if (!ohut && a > n * 0.25 && a < n * 0.7) P(x + a, v + 1, S(0)); else if (!ohut) P(x + a, v + 1, S(4)); }
    const [ox, oy] = OKSAT[q][1]; for (let a = 0; a < 6; a++) { P(ox - 4 - a, oy, PIHKA[a === 5 ? 2 : 1]); if (a < 4) P(ox - 4 - a, oy + 1, PIHKA[0]); }   // pihkaa oksan alla
  }
  for (let q = 0; q < 4; q++) for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {   // päät: vuosirenkaat, sydänhalkeamat ja vaalea pintapuu reunassa
    const dx = x - 15.5 - (q % 2 ? 1.6 : -0.8), dy = y - 15.5 - (q > 1 ? 1.6 : -1.4), d = Math.hypot(dx, dy * 1.04), r = Math.round(d), a = Math.atan2(dy, dx) - q * 1.3, R = Math.hypot(x - 15.5, y - 15.5);
    let c = R > 13 ? MANTO[r % 2 ? 1 : 2] : R > 12 ? V[1] : V[r % 2 ? 3 : r % 4 === 0 ? 1 : 2]; if (d < 1.4) c = V[0];
    for (const [s, pit] of [[0, 14], [2.3, 7], [4.1, 9]]) if (d > 1 && d < pit && Math.abs(Math.sin(a - s)) * d < 0.6 && Math.cos(a - s) > 0) c = V[0];
    put(q * 32 + x, PAAT + y, c);
  }
  for (let y = TAPPI; y < TH; y++) for (let x = 0; x < TW; x++) put(x, y, x < 12 ? MANTO[Math.hypot(x - 5.5, y - TAPPI - 5.5) > 4 ? 0 : (x + y) % 5 ? 2 : 1] : MANTO[y % 3 ? 1 : 0]);
}
const P = (p, u, w) => ({ p, uv: [u / TW, 1 - w / TH] });
// asemat: [matka t, koko]; piste = (t, a, b) -> maailma. Välissä runko elää muutaman millin, päissä se on keskellä.
function hirsi(asemat, piste, siemen, u0) {
  const paassa = (i) => i < 2 || i > asemat.length - 3 || asemat[i][1] !== 1, T = [], o = (siemen % 2) * W;
  const R = asemat.map(([t, s], i) => { const h = (k) => paassa(i) ? 0 : hash(i * 5 + k, 450 + siemen) - 0.5, r = A * s * (1 + h(0) * 0.03); return Array.from({ length: N }, (_, k) => { const f = (k + 0.5) / N * Math.PI * 2, q = r * (1 + (hash(k, 452) - 0.5) * 0.03); return piste(t, Math.cos(f) * q + h(1) * 0.008, Math.sin(f) * q + h(2) * 0.008); }); });
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < N; k++) {
    const m = (k + 1) % N, w0 = o + 0.2 + k / N * (W - 0.4), w1 = o + 0.2 + (k + 1) / N * (W - 0.4), u = (j) => u0 + asemat[j][0] * PX;
    const a = P(R[i][k], u(i), w0), b = P(R[i][m], u(i), w1), c = P(R[i + 1][m], u(i + 1), w1), d = P(R[i + 1][k], u(i + 1), w0); T.push([a, b, c], [a, c, d]);
  }
  for (const j of [0, R.length - 1]) {
    const q = ((siemen + (j ? 1 : 0)) % 4) * 32 + 16, Q = (k) => { const f = (k + 0.5) / N * Math.PI * 2; return P(R[j][k], q + Math.cos(f) * 15.4, PAAT + 16 + Math.sin(f) * 15.4); };
    for (let k = 1; k < N - 1; k++) T.push(j ? [Q(0), Q(k), Q(k + 1)] : [Q(0), Q(k + 1), Q(k)]);
  }
  return ulos(T);
}
// puutappi kyljestä ulos: keskipiste (t, puoli, b), 6 särmää
function tappi(piste, t, puoli, b, r = 0.022) {
  const ren = (d, q) => Array.from({ length: 6 }, (_, k) => { const f = k / 6 * Math.PI * 2; return piste(t + Math.cos(f) * q, puoli * (A + d), b + Math.sin(f) * q); }), K = ren(-0.02, r), L = ren(0.018, r * 0.86), T = [];
  for (let k = 0; k < 6; k++) { const m = (k + 1) % 6; T.push([P(K[k], 14, 100 + k), P(K[m], 14, 101 + k), P(L[m], 16, 101 + k)], [P(K[k], 14, 100 + k), P(L[m], 16, 101 + k), P(L[k], 16, 100 + k)]); }
  const Q = (k) => P(L[k], 6 + Math.cos(k / 3 * Math.PI) * 5, TAPPI + 6 + Math.sin(k / 3 * Math.PI) * 5); for (let k = 1; k < 5; k++) T.push([Q(0), Q(k), Q(k + 1)]);
  return ulos(T);
}
const vali = (a, b, n, s) => Array.from({ length: n - 1 }, (_, i) => [a + (b - a) * (i + 1 + (hash(i, 470 + s) - 0.5) * 0.5) / n, 1]);
// pylväs: tyvi jatkuu 12 cm kavennettuna ja peittää raon rinteessä
const pylvas = (H, s) => { const p = (t, a, b) => [a, t, b]; return flatGeo([...hirsi([[-0.12, 0.8], [-0.014, 0.92], [0, 1], ...vali(0, H, H > 1 ? 5 : 3, s), [H, 1]], p, s, 7 + s * 31), ...[1, -1].flatMap((q) => tappi(p, H - 0.13, q, 0))]); };
const orsi = (L, s) => { const E = L / 2, p = (t, a, b) => [t, A + b, a]; return flatGeo([...hirsi([[-E - 0.07, 0.86], [-E, 1], ...vali(-E, E, L > 1 ? 5 : 3, s), [E, 1], [E + 0.07, 0.86]], p, s, 60 + s * 31), ...[1, -1].flatMap((q) => [-1, 1].flatMap((e) => tappi(p, e * (E - 0.13), q, 0)))]); };
let _g = null, _m = null;
const malli = (laji, L, osat) => {
  _g ||= { pylvas2: [0, 1, 2].map((s) => pylvas(2, s)), pylvas1: [3, 4, 5].map((s) => pylvas(1, s)), orsi2: [0, 1, 2].map((s) => orsi(2, s + 6)), orsi1: [0, 1, 2].map((s) => orsi(1, s + 9)) }; _m ||= kartta(TW, TH, maalaa);
  const m = new THREE.Mesh(_g[laji + L][0], _m); m.castShadow = m.receiveShadow = true; m.name = 'honka'; m.userData.osat = osat; m.userData.muodot = _g[laji + L]; return m;
};
export const makeHonkapylvas = (h = 2) => malli('pylvas', h, [[-A, 0, -A, A, h, A]]);
export const makeHonkaorsi = (L = 2) => malli('orsi', L, [[-L / 2, 0, -A, L / 2, 2 * A, A]]);
const aseta = (askel) => (o, x, y, z) => { const m = o.getObjectByName('honka'), h = (i) => hash(Math.round(x * 4) + i * 131, Math.round(z * 4) + Math.round(y) * 57); m.geometry = m.userData.muodot[Math.floor(h(5) * 3) % 3]; m.rotation.y = Math.floor(h(6) * 4) * askel; };
export const asetaHonkapylvas = aseta(Math.PI / 2), asetaHonkaorsi = aseta(Math.PI);
