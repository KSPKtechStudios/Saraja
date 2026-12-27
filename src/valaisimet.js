// Seinäsoihtu ja kattokruunu (ohje 538): taottua rautaa, joten niitä ei saa vielä pelissä (raudan sulatus tulee myöhemmin). TULET kertoo
// jokaisesta kannetulla tulella sytytettävästä palasta, missä sen liekit ovat ja mihin se kiinnittyy (builds.js).
//
// Kruunun koristeet tulevat rautakauden koruista: vanteessa taltalla lyöty sahalaita ja sen alla linnunjalkariipukset.
// Ripustin on origossa kattopinnassa, ja ketjun pituus tulee huoneen korkeudesta, joten vanne jää pään yläpuolelle, kun tilaa on.
import * as THREE from 'three';
import { flatGeo, prism, hash } from './axe.js';
import { torchTexture } from './torch.js';
import { makeFlame } from './flame.js';
import { LIEKKI_Y } from './maasoihtu.js';
import { tanko, sorvi, levy, vanne, siirra, rautaverkko } from './takorauta.js';

const TAU = Math.PI * 2, U = (px) => px / 64, V = (px) => 1 - px / 64;
let _s = null, _k = null, _pm = null; const _ketju = new Map();

// ---------- seinäsoihtu: +z osoittaa seinästä ulos, origo levyn keskellä seinän pinnassa ----------
const KORI = [0, 0.03, 0.235], KALLISTUS = 0.17, KALLISTA = (p) => { const c = Math.cos(KALLISTUS), s = Math.sin(KALLISTUS); return [p[0] + KORI[0], p[1] * c - p[2] * s + KORI[1], p[1] * s + p[2] * c + KORI[2]]; };
function seinasoihtu() {
  const T = [], K = [], W = [], v = new THREE.Vector3();
  // taustalevy: vasamanterää muistuttava, päistään suippo, kiinni kolmella naulalla
  const puoli = [[0.028, 0.255], [0.019, 0.2], [0.056, 0.125], [0.066, 0], [0.056, -0.125], [0.019, -0.2], [0.028, -0.255]];
  levy(T, [[0, 0.325], ...puoli, [0, -0.325], ...puoli.slice().reverse().map(([x, y]) => [-x, y])], -0.006, 0.02);
  for (const [x, y] of [[0, 0.225], [0, -0.225], [0, 0.155]]) { const N = []; sorvi(N, [0, 0, 0], [[0.02, 0], [0.018, 0.01], [0.008, 0.019], [0, 0.021]], 6, ['levy', 'reuna', 'reuna']); T.push(...siirra(N, (p) => [p[0] + x, p[2] + y, p[1] + 0.018])); }
  // kantava varsi: kierretty nelitanko levyn alaosasta kaaressa korin alle, alla kierukka
  tanko(T, [[0, -0.12, 0.01, 0.019], [0, -0.155, 0.055, 0.018], [0, -0.165, 0.12, 0.0175], [0, -0.135, 0.185, 0.017], [0, -0.075, 0.222, 0.017], [0, -0.035, 0.226, 0.018]], 4, 'kierre');
  const kier = []; for (let i = 0; i <= 13; i++) { const a = 2.75 + i * 0.56, r = 0.066 * (1 - i / 17); kier.push([0, -0.2 + Math.sin(a) * r, 0.092 + Math.cos(a) * r, 0.0105 - i * 0.0003]); }
  kier.unshift([0, -0.12, 0.017, 0.011]); tanko(T, kier, 4, 'levy');
  // ylätuki levystä korin vanteeseen
  tanko(T, [[0, 0.075, 0.012, 0.014], [0, 0.098, 0.07, 0.0125], [0, 0.097, 0.13, 0.012], [0, 0.085, 0.175, 0.012]], 4, 'levy');
  // kori: kuppi, kaksi vannetta ja viisi ulos kääntyvää kynttä
  sorvi(K, [0, -0.075, 0], [[0, -0.022], [0.022, -0.014], [0.05, 0.012], [0.056, 0.03], [0.047, 0.03]], 8, ['noki', 'levy', 'reuna', 'reuna']);
  sorvi(K, [0, 0, 0], [[0.06, 0], [0.063, 0.024], [0.053, 0.024]], 10, ['reuna', 'reuna']); sorvi(K, [0, 0.085, 0], [[0.069, 0], [0.072, 0.026], [0.061, 0.026]], 10, ['reuna', 'reuna']);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU + 0.31, c = Math.cos(a), s = Math.sin(a), p = (r, y, w) => [c * r, y, s * r, w];
    tanko(K, [p(0.05, -0.055, 0.0085), p(0.063, 0.005, 0.0095), p(0.071, 0.095, 0.0095), p(0.082, 0.15, 0.009), p(0.106, 0.185, 0.0065), p(0.117, 0.208, 0.002)], 4, 'levy', [-s, 0, c]);
  }
  T.push(...siirra(K, KALLISTA));
  // tervaspäreet korissa, latvat hiiltyneet (sama tekstuuri kuin käsisoihdussa)
  W.push(...prism([[-0.06, 0.04], [0.1, 0.05], [0.225, 0.054], [0.245, 0.04]], 8, U(32), U(64), V(0), V(32), 0.1));
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU + hash(i, 430) * 0.16, L = 0.3 + hash(i, 431) * 0.075, k = 0.03 + hash(i, 432) * 0.05, R = new THREE.Matrix4().makeRotationY(-a + Math.PI / 2), Q = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), -k), O = new THREE.Vector3(Math.cos(a) * 0.04, -0.06, Math.sin(a) * 0.04);
    W.push(...prism([[0, 0.017], [L, 0.019]], 4, U(33 + (i % 3) * 3), U(52 + (i % 4) * 3), V(0), V(32), Math.PI / 4).map((t) => t.map((q) => ({ p: v.set(q.p[0] * 1.15, q.p[1], q.p[2] * 0.55).applyMatrix4(R).applyMatrix4(Q).add(O).toArray(), uv: q.uv }))));
  }
  return [flatGeo(T), flatGeo(siirra(W, KALLISTA))];
}
export function makeSeinasoihtu() {
  _s ||= seinasoihtu(); _pm ||= new THREE.MeshLambertMaterial({ map: torchTexture(), side: THREE.DoubleSide, color: new THREE.Color(1.45, 1.4, 1.35) });
  const p = new THREE.Mesh(_s[1], _pm); p.castShadow = p.receiveShadow = true; p.name = 'pareet'; p.userData.osat = [[-0.055, 0, 0.2, 0.055, 0.29, 0.33]];
  return [rautaverkko(_s[0], 'rauta', [[-0.066, -0.13, 0, 0.066, 0.13, 0.02], [-0.028, 0.13, 0, 0.028, 0.325, 0.02], [-0.028, -0.325, 0, 0.028, -0.13, 0.02], [-0.018, -0.17, 0.02, 0.018, -0.135, 0.22], [-0.07, -0.07, 0.17, 0.07, 0.02, 0.3], [-0.085, 0.09, 0.15, 0.085, 0.12, 0.33]]), p];
}

// ---------- kattokruunu ----------
export const LENKKI = 0.066, KETJU_MAX = 24;
const RUUSU = 0.085, RIPA = 0.47, SADE = 0.47, KUPIT = 6, KUPPI_Y = -RIPA + 0.062;   // ripustimen korkeus, vanteen matka renkaasta, vanteen säde
const kupinPaikka = (i) => { const a = (i + 0.5) / KUPIT * TAU; return [Math.cos(a) * (SADE + 0.012), Math.sin(a) * (SADE + 0.012), a]; };
function kruunu() {
  const R = [], T = [], y0 = -RIPA - 0.045, y1 = -RIPA + 0.045;
  // ripustin katossa: takolevy, silmukka
  sorvi(R, [0, 0, 0], [[0.085, 0.012], [0.088, -0.008], [0.06, -0.026], [0.02, -0.04], [0, -0.042]], 8, ['reuna', 'levy', 'levy', 'levy'], Math.PI / 8);
  tanko(R, Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU; return [Math.cos(a) * 0.023, -0.058 + Math.sin(a) * 0.027, 0, 0.0085]; }), 4, 'levy', [0, 0, 1], { kiinni: true });
  // keskirengas, johon kolme kierrettyä tankoa kokoontuu
  tanko(T, Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU; return [Math.cos(a) * 0.036, -0.03 + Math.sin(a) * 0.036, 0, 0.0095]; }), 4, 'levy', [0, 0, 1], { kiinni: true });
  sorvi(T, [0, -0.085, 0], [[0, -0.04], [0.02, -0.03], [0.036, 0], [0.02, 0.024], [0.011, 0.034]], 6, ['levy', 'reuna', 'levy', 'reuna']);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU + TAU / 12 * 2, c = Math.cos(a), s = Math.sin(a), p = (r, y, w) => [c * r, y, s * r, w], ref = [-s, 0, c], r = SADE - 0.012;
    tanko(T, [p(0.02, -0.085, 0.012), p(0.09, -0.1, 0.0125), p(0.24, -0.19, 0.0125), p(r - 0.075, -RIPA + 0.11, 0.0125), p(r - 0.012, y1 + 0.03, 0.012), p(r - 0.004, -RIPA, 0.012)], 4, 'kierre', ref);
    const kier = []; for (let k = 0; k <= 10; k++) { const w = -1.75 - k * 0.6, q = 0.052 * (1 - k / 14); kier.push(p(r - 0.095 + Math.cos(w) * q, -RIPA + 0.06 + Math.sin(w) * q, 0.0085)); }   // kierukka tangon juuressa
    kier.unshift(p(r - 0.012, y0 + 0.02, 0.009)); tanko(T, kier, 4, 'levy', ref);
    tanko(T, [p(0.05, y0 + 0.018, 0.0095), p(r, y0 + 0.018, 0.0095)], 4, 'levy', ref);   // puolat vanteen sisällä
  }
  sorvi(T, [0, y0 + 0.018, 0], [[0, -0.05], [0.018, -0.036], [0.028, -0.012], [0.06, -0.008], [0.06, 0.01], [0.022, 0.022], [0, 0.024]], 9, ['reuna', 'levy', 'levy', 'reuna', 'levy', 'levy']);
  vanne(T, SADE, y0, y1, 0.014, 24, 6);
  for (let i = 0; i < KUPIT; i++) {
    const [x, z, a] = kupinPaikka(i), c = Math.cos(a), s = Math.sin(a), p = (r, y, w) => [c * r, y, s * r, w];
    tanko(T, [p(SADE + 0.004, -RIPA - 0.035, 0.0095), p(SADE + 0.028, -RIPA - 0.028, 0.0095), p(SADE + 0.03, -RIPA + 0.02, 0.0095), p(SADE + 0.014, -RIPA + 0.05, 0.0095)], 4, 'levy', [-s, 0, c]);   // kannatin vanteen ulkopinnassa
    sorvi(T, [x, KUPPI_Y, z], [[0, -0.012], [0.026, -0.008], [0.05, 0.014], [0.058, 0.036], [0.05, 0.036], [0.046, 0.028], [0, 0.03]], 8, ['noki', 'levy', 'levy', 'reuna', 'noki', 'pihka']);
  }
  // linnunjalkariipukset vanteen alla: lenkki, varsi ja kolme varvasta
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, c = Math.cos(a), s = Math.sin(a), r = SADE - 0.007, q = (x, y, z = 0) => [c * (r + z) - s * x, y0 + y, s * (r + z) + c * x];
    const P = []; for (const [A, B, w0, w1] of [[[0, 0.004], [0, -0.05], 0.006, 0.011], [[0, -0.044], [-0.03, -0.092], 0.009, 0.013], [[0, -0.044], [0, -0.1], 0.009, 0.013], [[0, -0.044], [0.03, -0.092], 0.009, 0.013]]) tanko(P, [[...A, 0, w0], [...B, 0, w1]], 4, 'reuna', [0, 0, 1], { rot: 0 });
    T.push(...siirra(P, (o) => q(o[0], o[1], o[2] * 0.5)));
  }
  return [flatGeo(R), flatGeo(T)];
}
const lenkit = (n) => { if (!_ketju.has(n)) { const T = []; for (let i = 0; i < n; i++) tanko(T, Array.from({ length: 8 }, (_, k) => { const a = k / 8 * TAU, x = Math.cos(a) * 0.02, y = -(i + 0.5) * LENKKI + Math.sin(a) * 0.043; return i % 2 ? [x, y, 0, 0.0068] : [0, y, x, 0.0068]; }), 4, 'levy', i % 2 ? [0, 0, 1] : [1, 0, 0], { kiinni: true }); _ketju.set(n, flatGeo(T)); } return _ketju.get(n); };
export function makeKattokruunu() {
  _k ||= kruunu(); const g = new THREE.Group(), k = rautaverkko(lenkit(3), 'ketju'), o = [rautaverkko(_k[0], 'ripustin', [[-0.088, -0.04, -0.088, 0.088, 0.012, 0.088], [-0.02, -0.29, -0.02, 0.02, -0.04, 0.02]]), k, g]; k.position.y = -RUUSU + 0.018; g.name = 'kruunu'; g.add(rautaverkko(_k[1], 'vanne', [[-SADE, -RIPA - 0.045, -SADE, SADE, -RIPA + 0.045, SADE], [-0.04, -0.12, -0.04, 0.04, 0, 0.04], [-SADE, -RIPA - 0.03, -0.01, SADE, -RIPA - 0.015, 0.01], ...Array.from({ length: KUPIT }, (_, i) => { const [x, z] = kupinPaikka(i); return [x - 0.055, KUPPI_Y - 0.012, z - 0.055, x + 0.055, KUPPI_Y + 0.036, z + 0.055]; })])); g.position.y = -kruununMatka(3); return o;
}
// kattopinnasta keskirenkaan yläreunaan, kun ketjussa on n lenkkiä
export const kruununMatka = (n) => RUUSU - 0.018 + n * LENKKI - 0.006;
export function asetaKetju(obj, n) { const k = obj.getObjectByName('ketju'); if (!k || k.userData.n === n) return; k.userData.n = n; k.geometry = lenkit(n); obj.getObjectByName('kruunu').position.y = -kruununMatka(n); }
// ketjun lenkit, kun kattopinnasta on h metriä lattiaan: riipusten alle jää 2,1 m, jos huoneessa on tilaa
export const ketjunPituus = (h) => Math.max(1, Math.min(KETJU_MAX, Math.floor((h - 2.1 - RIPA - 0.15 - kruununMatka(0)) / LENKKI)));
export const KRUUNU_ALA = RIPA + 0.15;   // keskirenkaan yläreunasta riipusten alareunaan

// ---------- liekit ----------
// kiinni: 'seina' tai 'katto'; liekit = tyvet [x, y, z]; koko = [leveys, korkeus, kirkkaus]; valo = valon paikka; k = valon voima; savu = savun määrä
export const TULET = {
  maasoihtu: { liekit: [[0, LIEKKI_Y - 0.06, 0]], koko: [0.4, 0.72, 1.05], valo: [0, LIEKKI_Y + 0.3, 0], k: 0.75, savu: 5, nimi: ['maasoihtu', 'maasoihdusta'] },
  seinasoihtu: { kiinni: 'seina', liekit: [KALLISTA([0, 0.2, 0])], koko: [0.27, 0.5, 1], valo: [0, 0.42, 0.62], k: 0.4, savu: 3, nimi: ['seinäsoihtu', 'seinäsoihdusta'] },
  kattokruunu: { kiinni: 'katto', liekit: Array.from({ length: KUPIT }, (_, i) => { const [x, z] = kupinPaikka(i); return [x, KUPPI_Y + 0.022, z]; }), koko: [0.125, 0.25, 1], valo: [0, -RIPA - 0.2, 0], k: 0.7, savu: 1.5, nimi: ['kattokruunu', 'kattokruunusta'] },
};
export function teeLiekit(id) { const t = TULET[id], g = new THREE.Group(); g.name = 'liekit'; t.liekit.forEach((p, i) => { const f = makeFlame(t.koko[0], t.koko[1], { bright: t.koko[2], seed: 3 + i * 5.3 }); f.position.set(...p); g.add(f); }); return g; }
