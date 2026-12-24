// Orsi: samanlainen puukolla kuorittu runko kuin tukipylväs, mutta vaakasuorassa. Ylä- ja alapinta on veistetty kirveellä
// tasaiseksi, jotta orsi pysyy pylvään päässä ja katto orren päällä. Low poly, 64 x 64 px, 50 px / m.
//
// Muotoja on kolme, ja paikka ratkaisee muodon ja suunnan. Päät jatkuvat 7 cm yli ruudun kavennettuina: peräkkäin ne jäävät
// naapurin sisään, ja nurkassa ne peittävät pylvään pään.
import * as THREE from 'three';
import { flatGeo, hash } from './axe.js';
import { loft, pixelTex } from './loft.js';
import { ulos } from './tyopoyta.js';
import { PAL, maalaaRunko, maalaaOksa, maalaaPaa, tynka } from './tolppa.js';

const PX = 50, VEISTO = 26;   // tekstuurin rivit: kuorittu 0-25, veistetty 26-39, päät 52-63
// poikkileikkaus [z, y] keskeltä: tasainen päältä ja alta, kupera sivuilta. v = rivi tekstuurissa (sivu 14 riviä)
const LEIKKAUS = [[-0.06, 0.127], [0.06, 0.127], [0.1, 0.072], [0.116, 0], [0.098, -0.075], [0.058, -0.13], [-0.058, -0.13], [-0.1, -0.072], [-0.114, 0], [-0.098, 0.076]];
// sivutaipuma: [x, z, koko]
const MUODOT = [
  [[-1, 0, 1], [-0.52, 0.012, 1.02], [0.02, 0.018, 0.97], [0.55, 0.004, 1], [1, 0, 0.97]],
  [[-1, 0, 0.98], [-0.6, -0.008, 0.98], [-0.1, 0.007, 1.03], [0.45, 0.017, 0.98], [1, 0, 1]],
  [[-1, 0, 1], [-0.45, -0.014, 0.97], [0.1, -0.004, 1.01], [0.6, 0.012, 1.02], [1, 0, 0.98]],
];
const OKSAT = [[-0.62, 1, 0.022, 0.034], [0.18, -1, 0.026, 0.045], [0.71, 1, 0.018, 0.024]];   // [x, puoli, säde, pituus]

function maalaa(put) {
  maalaaRunko(put, 1, 0);
  for (const [x, s] of OKSAT) maalaaOksa(put, ((Math.round((x + 1.07) * PX) % 64) + 64) % 64, s > 0 ? 7 : 19, 0);
  // kirveellä veistetty pinta: pitkät syyt, ja kirveen lyönneistä jäi loivia viistoja askelia
  const n = 14, s = 3; for (let y = 0; y < n; y++) for (let x = 0; x < 64; x++) {
    const c = y >> 1, e = (x + Math.floor(hash(c, s) * 64)) % 64, L = 18 + hash(c, s + 1) * 26, q = (x + (y >> 2) * 2) % 16, lyonti = Math.floor((x + (y >> 2) * 2) / 16) % 4;
    let k = 4 - (hash(lyonti, s + 2) > 0.6 ? 1 : 0);
    if ((y & 1) && e < L) k--; else if (!(y & 1) && e < L * 0.5) k++;
    if (q === 0 && y % 4 !== 3) k = 2;
    if (y === n - 1) k = 2; else if (y === 0) k = 5;
    put(x, VEISTO + y, PAL.v[Math.max(1, Math.min(5, k))]);
  }
  for (let i = 0; i < 26; i++) put(6 + i, VEISTO + 8 + (i > 13 ? 1 : 0), PAL.v[i < 3 || i > 22 ? 1 : 0]);   // halkeama
  maalaaPaa(put);
}
let _m = null;
function aine() {
  if (!_m) { const map = pixelTex(maalaa); map.generateMipmaps = true; map.minFilter = THREE.NearestMipmapLinearFilter; _m = new THREE.MeshLambertMaterial({ map }); }
  return _m;
}
// pään leikkaus viuhkana; K = reunan pisteet, ulospäin kun järjestys on oikea
function paaty(K, kaanna) {
  const n = K.length, c = { p: [0, 1, 2].map((j) => K.reduce((s, p) => s + p[j], 0) / n), uv: [6 / 64, 1 - 58 / 64] };
  const Q = (k) => ({ p: K[k % n], uv: [(6 + Math.cos(k / n * Math.PI * 2) * 5.6) / 64, 1 - (58 + Math.sin(k / n * Math.PI * 2) * 5.6) / 64] });
  return K.map((_, k) => kaanna ? [c, Q(k + 1), Q(k)] : [c, Q(k), Q(k + 1)]);
}

function orsi(M, seed) {
  const E = M[M.length - 1][0], P = [[-E - 0.07, 0, 0.84], ...M, [E + 0.07, 0, 0.84]], n = LEIKKAUS.length;
  const R = P.map(([x, z, s], i) => LEIKKAUS.map(([a, b], k) => {
    const sivu = k > 1 && k < 5 || k > 6 ? 1 + (hash(k + 3, seed) - 0.5) * 0.1 + (hash(k + 13 * i, seed + 9) - 0.5) * 0.05 : 1;
    return [x, 0.13 + b * (Math.abs(x) > E ? s : 1), z + a * s * sivu];
  }));
  // rivit: yläpinta 28-34, sivu +z 0-13, alapinta 33-39, sivu -z 13-26
  const V = [[28, 34], [0, 3.3], [3.3, 7], [7, 10.7], [10.7, 14], [33, 39], [14, 17.3], [17.3, 20], [20, 23], [23, 26]], T = [];
  for (let k = 0; k < n; k++) T.push(...loft(R.map((r) => [r[k], r[(k + 1) % n]]), (p, q) => [(p[0] + 1.07) * PX + seed * 21, V[k][q]], [false, false]).filter((_, i) => i % 4 < 2));
  T.push(...paaty(R[0], true), ...paaty(R[R.length - 1], false));
  const out = ulos(T);
  for (const [x, s, r, L] of OKSAT.filter((q) => Math.abs(q[0]) < E - 0.1)) {
    const D = new THREE.Vector3(0.3, 0.25, s).normalize(), S = new THREE.Vector3(1, 0, 0).cross(D).normalize(), U = new THREE.Vector3().crossVectors(S, D);
    out.push(...tynka(new THREE.Vector3(x, 0.135, s * 0.105), D, S, U, r, L));
  }
  return flatGeo(out);
}
let _g = null;
// L = 2 tai 1 m
export function makeOrsi(L = 2) {
  _g ||= { 2: MUODOT.map((M, i) => orsi(M, i + 1)), 1: MUODOT.map((M, i) => orsi([[-0.5, 0, 1], [M[2][0], M[2][1] * 0.6, M[2][2]], [0.5, 0, 0.98]], i + 4)) };
  const m = new THREE.Mesh(_g[L][0], aine()); m.castShadow = m.receiveShadow = true; m.name = 'orsi'; m.userData.osat = [[-L / 2, 0, -0.115, L / 2, 0.26, 0.115]]; m.userData.muodot = _g[L];
  return m;
}
export function asetaOrsi(o, x, y, z) {
  const m = o.getObjectByName('orsi'), h = (i) => hash(Math.round(x * 4) + i * 131, Math.round(z * 4) + Math.round(y) * 57); m.geometry = m.userData.muodot[Math.floor(h(3) * 3) % 3]; m.rotation.y = h(4) > 0.5 ? Math.PI : 0;
}
