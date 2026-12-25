// Honkapylväs ja honkaorsi: kirveellä neliskanttiseksi veistetty järeä honka. Samat sävyt kuin honkahirsiseinässä. Low poly, 50 px / m.
//
// Kulmiin jäi vajaasärmää eli kapea kaistale vaaleaa pintapuuta, jonka leveys vaihtelee. Päät ovat aina täyden kokoiset ja ylä- ja
// alapinta suoria, joten hirret jatkuvat toisistaan. Muotoja on kolme, ja paikka ratkaisee muodon ja asennon.
import * as THREE from 'three';
import { flatGeo, hash } from './axe.js';
import { kartta } from './puutavara.js';
import { ulos } from './tyopoyta.js';
import { V, MANTO, PIHKA } from './hirsiseina.js';

const TW = 128, TH = 128, PX = 50, A = 0.13, F = 14, SARMA = 56, PAAT = 64, TAPPI = 96;   // tekstuurin rivit: kyljet 4 x 14, vajaasärmät 2 x 4, päät, tapit
const SAVY = [3, 2, 3, 2];
const OKSAT = [[[27, 6], [92, 8]], [[58, 5]], [[14, 8], [76, 6]], [[41, 7], [108, 5]]];   // [x, rivi] kyljittäin
const JALJET = [[9, 34, 51, 83, 104, 121], [16, 29, 62, 78, 111], [5, 38, 57, 69, 98, 119], [21, 45, 74, 90, 115]];   // piilukirveen jäljet eri välein (px)
const RAOT = [[48, 9, 38], [8, 4, 44], [30, 4, 40], [60, 10, 42]];   // [x, rivi, pituus]: pitkä kuivumishalkeama joka kyljessä

function maalaa(put) {
  const W = (k) => V[Math.max(0, Math.min(5, k))];
  for (let q = 0; q < 4; q++) {
    const t = SAVY[q], P = (x, y, c) => { if (y >= 0 && y < F) put(((x % TW) + TW) % TW, q * F + y, c); };
    for (let y = 0; y < F; y++) for (let x = 0; x < TW; x++) {
      let yy = y; for (const [ox, oy] of OKSAT[q]) { const dx = Math.abs(x - ox), dy = y - oy; if (dx < 12 && dy && Math.abs(dy) < 6) yy -= Math.sign(dy) * Math.round((1 - dx / 12) * 2.2); }   // syyt kiertävät oksan
      const e = (x + Math.floor(hash(yy + q * 17, 420) * 128)) % 128, L = 40 + hash(yy, 421 + q) * 56, viisto = x + (y >> 2), veto = JALJET[q].findIndex((j) => viisto < j);
      let k = t + (hash(veto, 430 + q) > 0.62 ? 1 : 0); if (yy % 2 === 1 && e < L) k--; else if (yy % 4 === 2 && e < L * 0.6) k++;
      if (JALJET[q].includes(viisto) && y > 1 + veto % 3 && y < 8 + veto % 4) k = t + 1; else if (JALJET[q].includes(viisto + 1) && y > 2 && y < 9) k = t - 1;   // piilukirveen jäljet
      if (y === 0) k = t + 2; else if (y === F - 1) k = t - 1;
      P(x, y, W(k));
    }
    for (const [ox, oy] of OKSAT[q]) for (let b = -3; b <= 3; b++) for (let a = -4; a <= 4; a++) { const d = Math.hypot(a / 1.35, b); if (d < 3) P(ox + a, oy + b, W(d < 0.9 ? 0 : d < 1.6 ? 2 : d < 2.4 ? 1 : 2)); }
    const [rx, ry, n] = RAOT[q]; for (let a = 0; a < n; a++) { const y = ry + (a > n * 0.45 ? 1 : 0), ohut = a < 5 || a > n - 6; P(rx + a, y, W(ohut ? 1 : 0)); if (!ohut) P(rx + a, y + 1, W(t + 1)); }
    if (q % 2 === 0) { const [ox, oy] = OKSAT[q][1]; for (let a = 0; a < 6; a++) { P(ox - 4 - a, oy, PIHKA[a === 5 ? 2 : 1]); if (a < 4) P(ox - 4 - a, oy + 1, PIHKA[0]); } }   // pihkaa oksan alla
  }
  // vajaasärmä: vaaleaa pintapuuta, paikoin nilaa
  for (let y = 0; y < 8; y++) for (let x = 0; x < TW; x++) { const r = y >> 2, w = y & 3, nila = hash(Math.floor((x + w * 3) / 13), 440 + r) > 0.72 && w > 0; put(x, SARMA + y, nila ? V[w === 1 ? 2 : 1] : MANTO[w === 0 ? 2 : w === 3 ? 0 : (x + w * 40) % 37 < 15 ? 0 : 1]); }
  for (let q = 0; q < 4; q++) for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {   // päät: vuosirenkaat ja sydänhalkeamat, kulmissa pintapuu
    const dx = x - 15.5 - (q % 2 ? 2.5 : -1.5), dy = y - 15.5 - (q > 1 ? 2 : -2), d = Math.hypot(dx, dy * 1.04), r = Math.round(d / 1.3), a = Math.atan2(dy, dx) - q * 1.3;
    let c = Math.hypot(x - 15.5, y - 15.5) > 17.5 ? MANTO[r % 2 ? 1 : 2] : V[r % 2 ? 3 : r % 4 === 0 ? 1 : 2]; if (d < 1.4) c = V[0];
    for (const [s, pit] of [[0, 15], [2.3, 8], [4.1, 10]]) if (d > 1 && d < pit && Math.abs(Math.sin(a - s)) * d < 0.6 && Math.cos(a - s) > 0) c = V[0];
    put(q * 32 + x, PAAT + y, c);
  }
  for (let y = TAPPI; y < TH; y++) for (let x = 0; x < TW; x++) put(x, y, x < 12 ? MANTO[Math.hypot(x - 5.5, y - TAPPI - 5.5) > 4 ? 0 : (x + y) % 5 ? 2 : 1] : MANTO[y % 3 ? 1 : 0]);
}
const P = (p, u, w) => ({ p, uv: [u / TW, 1 - w / TH] });
// asemat: [matka t, koko]; piste = (t, a, b) -> maailma. suora = kyljet, joita ei veistetä vinoon (orren päällinen ja pohja)
function hirsi(asemat, piste, siemen, u0, suora) {
  const R = asemat.map(([t, s], i) => {
    const paassa = i < 2 || i > asemat.length - 3 || s !== 1, c = (k) => (paassa ? 0.026 : 0.016 + hash(i * 5 + k, 450 + siemen) * 0.034) * s, v = (k) => paassa || suora.includes(k) ? 0 : -hash(i * 7 + k, 460 + siemen) * 0.006, w = A * s;
    const [e, y, d, x] = [w + v(0), w + v(1), w + v(2), w + v(3)];   // +a, +b, -a, -b
    return [[e, -x + c(0)], [e, y - c(1)], [e - c(1), y], [-d + c(2), y], [-d, y - c(2)], [-d, -x + c(3)], [-d + c(3), -x], [e - c(0), -x]].map(([a, b]) => piste(t, a, b));
  }), T = [];
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < 8; k++) {
    const m = (k + 1) % 8, kylki = k % 2 === 0, q = ((k >> 1) + siemen) % 4, [w0, w1] = kylki ? [q * F + 0.4, q * F + F - 0.4] : [SARMA + (k % 4 === 1 ? 0 : 4) + 0.3, SARMA + (k % 4 === 1 ? 4 : 8) - 0.3], u = (j) => u0 + (kylki ? 0 : k * 9) + asemat[j][0] * PX;
    const a = P(R[i][k], u(i), w0), b = P(R[i][m], u(i), w1), c = P(R[i + 1][m], u(i + 1), w1), d = P(R[i + 1][k], u(i + 1), w0); T.push([a, b, c], [a, c, d]);
  }
  for (const j of [0, R.length - 1]) {
    const s = asemat[j][1], K = R[j], kulma = [[1, -0.8], [1, 0.8], [0.8, 1], [-0.8, 1], [-1, 0.8], [-1, -0.8], [-0.8, -1], [0.8, -1]].map(([a, b]) => [((siemen + (j ? 1 : 0)) % 4) * 32 + 16 + a * 14.5 * s, PAAT + 16 + b * 14.5 * s]), Q = (k) => P(K[k], ...kulma[k]);
    for (let k = 1; k < 7; k++) T.push(j ? [Q(0), Q(k), Q(k + 1)] : [Q(0), Q(k + 1), Q(k)]);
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
const pylvas = (H, s) => { const p = (t, a, b) => [a, t, b]; return flatGeo([...hirsi([[-0.12, 0.8], [-0.014, 0.92], [0, 1], ...vali(0, H, H > 1 ? 5 : 3, s), [H, 1]], p, s, 7 + s * 31, []), ...[1, -1].flatMap((q) => tappi(p, H - 0.13, q, q * 0.045))]); };
const orsi = (L, s) => { const E = L / 2, p = (t, a, b) => [t, A + b, a]; return flatGeo([...hirsi([[-E - 0.07, 0.86], [-E, 1], ...vali(-E, E, L > 1 ? 5 : 3, s), [E, 1], [E + 0.07, 0.86]], p, s, 60 + s * 31, [1, 3]), ...[1, -1].flatMap((q) => [-1, 1].flatMap((e) => tappi(p, e * (E - 0.13), q, e * q * 0.03)))]); };
let _g = null, _m = null;
const malli = (laji, L, osat) => {
  _g ||= { pylvas2: [0, 1, 2].map((s) => pylvas(2, s)), pylvas1: [3, 4, 5].map((s) => pylvas(1, s)), orsi2: [0, 1, 2].map((s) => orsi(2, s + 6)), orsi1: [0, 1, 2].map((s) => orsi(1, s + 9)) }; _m ||= kartta(TW, TH, maalaa);
  const m = new THREE.Mesh(_g[laji + L][0], _m); m.castShadow = m.receiveShadow = true; m.name = 'honka'; m.userData.osat = osat; m.userData.muodot = _g[laji + L]; return m;
};
export const makeHonkapylvas = (h = 2) => malli('pylvas', h, [[-A, 0, -A, A, h, A]]);
export const makeHonkaorsi = (L = 2) => malli('orsi', L, [[-L / 2, 0, -A, L / 2, 2 * A, A]]);
const aseta = (askel) => (o, x, y, z) => { const m = o.getObjectByName('honka'), h = (i) => hash(Math.round(x * 4) + i * 131, Math.round(z * 4) + Math.round(y) * 57); m.geometry = m.userData.muodot[Math.floor(h(5) * 3) % 3]; m.rotation.y = Math.floor(h(6) * 4) * askel; };
export const asetaHonkapylvas = aseta(Math.PI / 2), asetaHonkaorsi = aseta(Math.PI);
