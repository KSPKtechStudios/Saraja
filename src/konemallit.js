// Koneiden mallit (ohje 447): sama puutavara kuin muissa rakennuspaloissa. Liikkuvat osat ovat nimettyjä lapsia, joita koneet.js kääntää ja nostaa.
import * as THREE from 'three';
import { verkko, kartta } from './puutavara.js';
import { konepuu, aloita, palkki, riuku, sidos } from './konepuu.js';
import { makeNurkkakivet } from './nurkkakivet.js';
import { hash } from './axe.js';

const _g = {};
const osa = (nimi, tee) => { if (!_g[nimi]) { const T = [], o = aloita(); tee(T); _g[nimi] = [verkko(T, konepuu(), nimi).geometry, o]; } return verkko(_g[nimi][0], konepuu(), nimi, _g[nimi][1]); };
const ryhma = (nimi, ...m) => { const g = new THREE.Group(); g.name = nimi; g.add(...m); return g; };
let _k = null;
export const koysiaine = () => { if (!_k) { _k = kartta(8, 8, (put) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const q = (x + y) % 4; put(x, y, q === 0 ? [92, 66, 38] : q === 3 ? [132, 98, 58] : [170, 132, 82]); } }); _k.map.wrapS = _k.map.wrapT = THREE.RepeatWrapping; } return _k; };
// köyden pätkä mallin sisällä (ei liiku itsestään)
const naru = (nimi, x, y0, y1, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 5, 1, true), koysiaine()); m.position.set(x, (y0 + y1) / 2, z); m.scale.y = y1 - y0; m.name = nimi; m.userData.osat = []; m.castShadow = true; return m; };
const keha = (r, y, s, n, aalto = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2, q = r + (i % 2 ? aalto : -aalto); return [[Math.cos(a) * q, y, Math.sin(a) * q], s]; });
const levy = (T, laji, x0, x1, r, n, kaista, u0) => riuku(T, laji, [[[x0, 0, 0], r], [[x1, 0, 0], r]], n, kaista, u0);
// koristekivi painona: ei lasketa säätökiviin
const paino = (x, y, z, k, s) => { const m = new THREE.Mesh(kiviGeo(s), _s[0].material); m.position.set(x, y, z); m.scale.setScalar(k); m.rotation.y = s * 2.1; m.castShadow = m.receiveShadow = true; m.userData.osat = []; m.name = 'painokivi'; return m; };
// säätökivet: n kiveä, paikka(i) = [x, y, z]
export function asetaKivet(obj, n) { if (!obj.userData.saato) { const L = obj.userData.saato = []; obj.traverse((m) => { if (m.name === 'kivi') L.push(m); }); } obj.userData.saato.forEach((m, i) => { m.visible = i < n; }); }
let _s = null;
const kiviGeo = (i) => { _s ||= [0, 1, 2].map((k) => { const m = makeNurkkakivet([[0, 0, 0.0]], k * 17 + 3); m.geometry.scale(0.52, 0.6, 0.52); return m; }); return _s[i % 3].geometry; };
const saatokivet = (paikat) => paikat.map((p, i) => { const g = kiviGeo(i), m = new THREE.Mesh(g, _s[0].material); m.position.set(...p); m.rotation.y = hash(i, 71) * 6; m.castShadow = true; m.visible = false; m.userData.osat = []; m.name = 'kivi'; return m; });

// Nostoportti: honkapylväät, harmaat ohjurit ja tervattu lehti, jonka kärjet on vuoltu vaaleiksi
export function makePortti() {
  const runko = osa('porttirunko', (T) => {
    for (const s of [-1, 1]) {
      riuku(T, 'honka', [[[s * 0.9, 0, 0], 0.115], [[s * 0.9, 0.3, 0], 0.1], [[s * 0.905, 1.9, 0.01], 0.096], [[s * 0.9, 3.94, 0], 0.085]], 8, 'k0', s * 20 + 40);
      riuku(T, 'vaalea', [[[s * 0.9, 3.94, 0], 0.085], [[s * 0.9, 4.02, 0], 0.03]], 8, 'k0', 5, true, false);
      for (const z of [-1, 1]) {
        palkki(T, 'harmaa', [s * 0.9 - 0.045, 0, z * 0.11 - 0.022], [s * 0.9 + 0.045, 3.5, z * 0.11 + 0.022], 1, z > 0 ? 'p1' : 'p3', s * 17);
        riuku(T, 'leppa', [[[s * 0.9, 3.12, z * 0.15], 0.036], [[s * 0.42, 3.72, z * 0.1], 0.032]], 6, 'k1', z * 30 + 40);
        riuku(T, 'leppa', [[[s * 0.9, 0.62, z * 0.12], 0.045], [[s * 0.9, 0.02, z * 0.46], 0.052]], 6, 'k0', z * 11 + 20);
      }
      sidos(T, [s * 0.9, 3.5, 0], [s * 0.9, 3.66, 0], 0.112); sidos(T, [s * 0.9, 0.56, 0], [s * 0.9, 0.68, 0], 0.125, 2);
    }
    riuku(T, 'honka', [[[-1.16, 3.77, 0], 0.075], [[-0.9, 3.76, 0], 0.095], [[0.9, 3.76, 0], 0.09], [[1.16, 3.77, 0], 0.07]], 8, 'k1', 9);
    for (const z of [-0.12, 0.12]) palkki(T, 'harmaa', [-1.0, 1.95, z - 0.032], [1.0, 2.11, z + 0.032], 0, 'p2', z * 100 + 30);
    for (const s of [-1, 1]) for (const z of [-1, 1]) riuku(T, 'vaalea', [[[s * 0.9, 2.03, z * 0.14], 0.022], [[s * 0.9, 2.03, z * 0.18], 0.018]], 6, 'k0', 0, true, false);
    for (const s of [-1, 1]) palkki(T, 'leppa', [s * 0.085 - 0.022, 3.8, -0.06], [s * 0.085 + 0.022, 4.0, 0.06], 1, 'p4', s * 9 + 10);
  });
  const kiekko = osa('porttikiekko', (T) => { levy(T, 'vaalea', -0.055, 0.055, 0.085, 10, 'k0', 3); levy(T, 'terva', -0.13, 0.13, 0.02, 6, 'k0', 0); }); kiekko.position.y = 3.9;
  const lehti = osa('porttilehti', (T) => {
    for (let i = 0; i < 7; i++) {
      const x = -0.72 + i * 0.24, y = 1.83 + hash(i, 5) * 0.07, r = 0.05 + hash(i, 8) * 0.009;
      riuku(T, 'vaalea', [[[x, 0, 0], 0.008], [[x, 0.17, 0], r * 0.92]], 6, 'k0', i * 23, true, false); riuku(T, 'terva', [[[x, 0.17, 0], r], [[x + 0.008 * (i % 2 ? 1 : -1), 1, 0], r + 0.004], [[x, y, 0], r * 0.9]], 6, i % 2 ? 'k1' : 'k0', i * 23);
    }
    [[0.42, 'leppa', 'p4'], [0.98, 'puna', 'p0'], [1.5, 'leppa', 'p2']].forEach(([y, l, k], n) => {
      for (const z of [-1, 1]) palkki(T, l, [-0.79 + n * 0.01, y, z * 0.066 - 0.018], [0.79 - n * 0.008, y + 0.115, z * 0.066 + 0.018], 0, k, y * 40 + z * 8 + 10);
      if (n !== 1) for (let i = 0; i < 7; i += 2) palkki(T, 'paju', [-0.72 + i * 0.24 - 0.034, y - 0.012, -0.092], [-0.72 + i * 0.24 + 0.034, y + 0.127, 0.092], 1, 'k1', i * 9);
    });
  });
  const kivet = saatokivet([-0.5, 0.5, -0.17, 0.17, -0.62, 0.62].map((x, i) => [x, 1.71 + (i > 3 ? 0.12 : 0), i % 2 ? 0.03 : -0.03]));
  return [runko, kiekko, ryhma('nouseva', lehti, ...kivet), naru('porttinaru', 0, 1.62, 3.72, 0)];
}
// Kivikori: kahta pajua punottuna, vaalea reuna ja köytetty sanka
export function makeKivikori() {
  const R = (y) => 0.2 + 0.1 * Math.pow(y / 0.48, 0.75), kori = osa('kori', (T) => {
    for (let k = 0; k < 8; k++) { const y = 0.045 + k * 0.052, P = keha(R(y), y, 0.028, 12, k % 2 ? 0.013 : -0.013); riuku(T, k === 3 || k === 4 ? 'leppa' : 'paju', P, 4, 'vitsas', k * 13, false, k % 2 === 0); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, q = (y) => [Math.cos(a) * R(y), y, Math.sin(a) * R(y)]; riuku(T, 'honka', [[q(0.01), 0.017], [q(0.25), 0.017], [q(0.5), 0.014]], 4, i % 2 ? 'k0' : 'k1', i * 9, true, i % 3 === 0); }
    riuku(T, 'vaalea', keha(0.3, 0.475, 0.027, 12), 5, 'vitsas', 4, false);
    for (let i = 0; i < 4; i++) palkki(T, 'harmaa', [-0.17, 0.008, -0.18 + i * 0.09], [0.17, 0.034, -0.1 + i * 0.09], 0, 'p' + i, i * 21);
    riuku(T, 'leppa', [[[-0.3, 0.4, 0], 0.021], [[-0.285, 0.58, 0], 0.021], [[-0.17, 0.75, 0], 0.022], [[0, 0.81, 0], 0.024], [[0.17, 0.75, 0], 0.022], [[0.285, 0.58, 0], 0.021], [[0.3, 0.4, 0], 0.021]], 6, 'k1', 7);
    sidos(T, [-0.07, 0.797, 0], [0.07, 0.797, 0], 0.031, 3); for (const s of [-1, 1]) sidos(T, [s * 0.298, 0.44, 0], [s * 0.294, 0.5, 0], 0.037, 2, 'vaalea');
  });
  const P = []; for (let i = 0; i < 12; i++) { const a = i * 2.4, r = i % 4 === 3 ? 0.02 : 0.12; P.push([Math.cos(a) * r, 0.2 + Math.floor(i / 4) * 0.13, Math.sin(a) * r]); }
  return [ryhma('nouseva', kori, ...saatokivet(P))];
}
// Vipu: harmaat jalakset, leppäiset pystyt, vaalea varsi ja vastakivi sen alapäässä
export function makeVipu() {
  const runko = osa('vipurunko', (T) => {
    for (const s of [-1, 1]) {
      palkki(T, 'harmaa', [s * 0.14 - 0.05, 0, -0.44], [s * 0.14 + 0.05, 0.085, 0.44], 2, 'p3', s * 9 + 20, (p) => p[1] > 0.05 ? [p[0], p[1], p[2] * 0.86] : p);
      palkki(T, 'leppa', [s * 0.14 - 0.036, 0.08, -0.095], [s * 0.14 + 0.036, 0.5, 0.095], 1, 'p' + (s + 1), 12); palkki(T, 'leppa', [s * 0.14 - 0.036, 0.5, -0.095], [s * 0.14 + 0.036, 0.6, 0.095], 1, 'p' + (s + 1), 33, (p) => p[1] > 0.55 ? [p[0], p[1], p[2] * 0.5] : p);
      for (const z of [-1, 1]) riuku(T, 'honka', [[[s * 0.14, 0.07, z * 0.33], 0.026], [[s * 0.14, 0.36, z * 0.085], 0.022]], 5, 'k1', z * 12 + 20);
      riuku(T, 'terva', [[[s * 0.215, 0.44, 0], 0.012], [[s * 0.215, 0.56, 0], 0.012]], 4, 'k0', 0, true, false);
    }
    for (const z of [-0.34, 0.34]) palkki(T, 'honka', [-0.23, 0.08, z - 0.04], [0.23, 0.115, z + 0.04], 0, 'p4', z * 40 + 20);
    riuku(T, 'vaalea', [[[-0.245, 0.5, 0], 0.03], [[0.245, 0.5, 0], 0.03]], 7, 'k0', 5);
  });
  const varsi = osa('varsi', (T) => {
    palkki(T, 'vaalea', [-0.05, -0.12, -0.062], [0.05, 0.16, 0.062], 1, 'p0', 8); riuku(T, 'vaalea', [[[0, 0.14, 0], 0.056], [[0, 0.45, 0.012], 0.042], [[0, 0.82, 0], 0.034], [[0, 1.0, -0.012], 0.032], [[0, 1.03, -0.012], 0.044], [[0, 1.07, -0.012], 0.03]], 7, 'k1', 14);
    sidos(T, [0, 0.76, 0], [0, 0.84, 0], 0.042, 2); sidos(T, [0, 0.88, -0.004], [0, 1.0, -0.012], 0.037, 4, 'leppa'); riuku(T, 'puna', [[[0, 0.62, 0.007], 0.041], [[0, 0.7, 0.004], 0.04]], 7, 'k0', 0, true, false);
    sidos(T, [0, -0.1, 0], [0, -0.04, 0], 0.085, 2);
  });
  const v = ryhma('varsi', varsi, paino(0, -0.07, 0, 0.92, 1)); varsi.name = 'varsipuu'; v.position.y = 0.5; return [runko, v];
}
// Astinlauta: erisävyiset lankut, punamullatut reunat ja leppäinen köysitolppa
export function makeAstinlauta() {
  const runko = osa('lautarunko', (T) => {
    for (const s of [-1, 1]) palkki(T, 'terva', [s * 0.4 - 0.05, 0, -0.53], [s * 0.4 + 0.05, 0.055, 0.53], 2, 'p2', s * 12 + 20);
    palkki(T, 'harmaa', [-0.5, 0.0, -0.63], [0.5, 0.06, -0.52], 0, 'p4', 6);
    riuku(T, 'leppa', [[[0, 0, -0.575], 0.05], [[0, 0.25, -0.575], 0.043], [[0, 0.45, -0.57], 0.038]], 8, 'k0', 10); riuku(T, 'vaalea', [[[0, 0.45, -0.57], 0.038], [[0, 0.475, -0.57], 0.02]], 8, 'k0', 0, true, false);
    sidos(T, [0, 0.36, -0.572], [0, 0.42, -0.571], 0.045, 2);
    for (const s of [-1, 1]) riuku(T, 'honka', [[[s * 0.2, 0.05, -0.575], 0.024], [[s * 0.03, 0.24, -0.575], 0.02]], 5, 'k1', s * 15 + 20);
  });
  const kansi = osa('astin', (T) => {
    ['vaalea', 'honka', 'vaalea', 'harmaa', 'leppa', 'vaalea'].forEach((l, i) => { const z = -0.49 + i * 0.164, e = 0.485 - hash(i, 9) * 0.025, h = hash(i, 19) * 0.01; palkki(T, l, [-e, 0.088, z], [e, 0.128 + h, z + 0.155], 0, 'p' + i, i * 19 + 6); for (const s of [-1, 1]) riuku(T, 'terva', [[[s * 0.4, 0.12, z + 0.078], 0.014], [[s * 0.4, 0.142 + h, z + 0.078], 0.012]], 5, 'k0', 0, true, false); });
    for (const s of [-1, 1]) palkki(T, 'puna', [s * 0.492 - 0.02, 0.08, -0.495], [s * 0.492 + 0.02, 0.152, 0.5], 2, 'p1', s * 14 + 20);
  });
  return [runko, ryhma('painuva', kansi, ...saatokivet([[-0.4, 0.2, -0.42], [0.4, 0.2, -0.42], [-0.4, 0.2, -0.24], [0.4, 0.2, -0.24], [-0.25, 0.2, -0.42], [0.25, 0.2, -0.42], [-0.4, 0.2, -0.06], [0.4, 0.2, -0.06], [0, 0.2, -0.42]]))];
}
// Väkipyörä ja salpa kiinnitetään pintaan: varsi osoittaa +z-suuntaan pinnasta poispäin, ja kiinnike kääntyy katon tai lattian mukaan (asetaTapa)
export function makeVakipyora() {
  const alusta = osa('pyoranalusta', (T) => {
    palkki(T, 'harmaa', [-0.095, -0.2, 0], [0.095, 0.17, 0.045], 1, 'p2', 5, (p) => p[2] > 0.02 ? [p[0] * 0.86, p[1] * 0.93, p[2]] : p);
    for (const y of [0.14, -0.17]) riuku(T, 'vaalea', [[[0, y, 0.04], 0.018], [[0, y, 0.062], 0.014]], 6, 'k0', 0, true, false);
  });
  // haarukka kääntyy alustan tapin varassa köyden suuntaan (koneet.js suuntaa)
  const pidin = osa('pyoranpidin', (T) => {
    riuku(T, 'terva', [[[0, 0, 0.04], 0.112], [[0, 0, 0.066], 0.108]], 12, 'k1', 3);
    for (const s of [-1, 1]) {
      palkki(T, 'leppa', [s * 0.075 - 0.016, -0.04, 0.03], [s * 0.075 + 0.016, 0.04, 0.35], 2, s > 0 ? 'p1' : 'p5', s * 7 + 10, (p) => p[2] > 0.3 ? [p[0], p[1] * 0.6, p[2]] : p);
      riuku(T, 'honka', [[[s * 0.07, -0.085, 0.055], 0.017], [[s * 0.075, -0.02, 0.17], 0.015]], 5, 'k1', 9);
    }
  });
  const pyora = osa('pyora', (T) => {
    for (const s of [-1, 1]) { levy(T, 'vaalea', s * 0.024, s * 0.046, 0.15, 12, 'k0', 11); levy(T, 'honka', s * 0.046, s * 0.052, 0.045, 8, 'k1', 4); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4, c = Math.cos(a) * 0.092, d = Math.sin(a) * 0.092; riuku(T, 'terva', [[[s * 0.045, c, d], 0.024], [[s * 0.0475, c, d], 0.024]], 6, 'k0', 0, true, false); } }
    levy(T, 'terva', -0.024, 0.024, 0.112, 12, 'k1', 0); levy(T, 'leppa', -0.115, 0.115, 0.022, 6, 'k0', 2);
  }); pyora.position.z = 0.28;
  return [ryhma('kiinnike', alusta, ryhma('kaanto', pidin, pyora))];
}
// Salpa: punamullattu kieli erottuu harmaasta laudasta, joten asennon näkee kauempaakin
export function makeSalpa() {
  const runko = osa('salparunko', (T) => {
    palkki(T, 'harmaa', [-0.21, -0.18, 0], [0.21, 0.18, 0.045], 0, 'p2', 4, (p) => p[2] > 0.02 ? [p[0] * 0.95, p[1] * 0.93, p[2]] : p);
    for (const [x, l] of [[-0.165, 'honka'], [0.165, 'leppa']]) { palkki(T, l, [x - 0.036, -0.165, 0.04], [x + 0.036, -0.052, 0.13], 1, 'p3', 5); palkki(T, l, [x - 0.036, 0.052, 0.04], [x + 0.036, 0.165, 0.13], 1, 'p1', 15); palkki(T, l, [x - 0.036, -0.06, 0.122], [x + 0.036, 0.06, 0.142], 1, 'p4', 25); }
    for (const x of [-0.06, 0.06]) for (const y of [-0.13, 0.13]) riuku(T, 'vaalea', [[[x, y, 0.04], 0.015], [[x, y, 0.058], 0.012]], 5, 'k0', 0, true, false);
    riuku(T, 'vaalea', [[[0.2, -0.1, 0.03], 0.02], [[0.2, -0.1, 0.15], 0.018]], 6, 'k0', 3);
  });
  const kieli = osa('kieli', (T) => { palkki(T, 'puna', [-0.2, -0.036, 0.052], [0.12, 0.036, 0.115], 0, 'p4', 6); palkki(T, 'vaalea', [-0.28, -0.036, 0.052], [-0.2, 0.036, 0.115], 0, 'p0', 2, (p) => p[0] < -0.25 ? [p[0], p[1] < 0 ? -0.012 : p[1], p[2]] : p); riuku(T, 'terva', [[[0.05, 0, 0.04], 0.024], [[0.05, 0, 0.165], 0.022]], 6, 'k0'); sidos(T, [-0.13, 0, 0.0835], [-0.09, 0, 0.0835], 0.05, 1); });
  return [ryhma('kiinnike', runko, kieli)];
}
// Pudotustukki: harmaantuneet tolpat, sammaloitunut tukki ja sen alla tervatut piikit
export function makeTukki() {
  const runko = osa('tukkirunko', (T) => {
    for (const s of [-1, 1]) {
      riuku(T, 'harmaa', [[[s * 1.1, 0, 0], 0.1], [[s * 1.085, 1.6, 0.012], 0.088], [[s * 1.1, 3.08, 0], 0.078]], 8, s > 0 ? 'k0' : 'k1', s * 31 + 40); riuku(T, 'vaalea', [[[s * 1.1, 3.08, 0], 0.078], [[s * 1.1, 3.13, 0], 0.03]], 8, 'k0', 0, true, false);
      for (const z of [-1, 1]) riuku(T, 'leppa', [[[s * 1.1, 0.02, z * 0.56], 0.05], [[s * 1.095, 1.0, z * 0.06], 0.04]], 6, z > 0 ? 'k1' : 'k0', z * 13 + 20);
      palkki(T, 'terva', [s * 1.1 - 0.05, 0, -0.62], [s * 1.1 + 0.05, 0.07, 0.62], 2, 'p3', s * 22 + 30);
      sidos(T, [s * 1.092, 0.86, 0], [s * 1.09, 0.98, 0], 0.125, 3); sidos(T, [s * 1.098, 2.72, 0], [s * 1.1, 2.86, 0], 0.095, 3);
      riuku(T, 'honka', [[[s * 1.09, 2.5, 0.06], 0.034], [[s * 0.72, 2.93, 0.06], 0.03]], 6, 'k1', s * 8 + 20); sidos(T, [s * 0.6 - 0.04, 2.96, 0], [s * 0.6 + 0.04, 2.96, 0], 0.095, 2);
    }
    riuku(T, 'honka', [[[-1.36, 2.98, 0], 0.066], [[-1.1, 2.96, 0], 0.088], [[1.1, 2.96, 0], 0.084], [[1.36, 2.98, 0], 0.062]], 8, 'k1', 5);
    palkki(T, 'leppa', [1.03, 1.17, 0.075], [1.21, 1.45, 0.12], 1, 'p3', 7); riuku(T, 'puna', [[[1.17, 1.3, 0.1], 0.024], [[1.17, 1.3, 0.2], 0.03]], 6, 'k0', 4);
  });
  const tukki = osa('tukki', (T) => {
    riuku(T, 'sammal', [[[-0.86, 0, 0], 0.165], [[-0.3, 0.01, 0.01], 0.188], [[0.4, 0, 0], 0.182], [[0.86, 0, 0], 0.17]], 9, 'b0', 3);
    for (const s of [-1, 1]) { riuku(T, 'vaalea', [[[s * 0.86, 0, 0], 0.17], [[s * 0.9, 0, 0], 0.145]], 9, 'k0', 0, true, false); sidos(T, [s * 0.6 - 0.05, 0.004, 0.004], [s * 0.6 + 0.05, 0.004, 0.004], 0.192, 3); }
    riuku(T, 'vaalea', [[[0.18, 0.1, 0.12], 0.045], [[0.26, 0.2, 0.24], 0.032]], 6, 'k0', 3);
    for (let i = 0; i < 5; i++) { const x = -0.4 + i * 0.2, z = i % 2 ? 0.07 : -0.07; riuku(T, 'vaalea', [[[x, -0.13, z], 0.034], [[x, -0.24, z * 1.4], 0.028]], 5, 'k0', i * 11); riuku(T, 'terva', [[[x, -0.24, z * 1.4], 0.028], [[x, -0.33, z * 1.7], 0.004]], 5, 'k0', i * 11); }
  });
  const g = ryhma('putoava', tukki); g.position.y = 2.35; return [runko, g, naru('tnaru1', -0.6, 2.35, 2.95, 0), naru('tnaru2', 0.6, 2.35, 2.95, 0)];
}
export function makeKoysi() {   // kieppi valikon kuvaan
  const m = new THREE.Group(); for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.3 - (i % 2) * 0.03, 0.035, 5, 14), koysiaine()); t.rotation.x = Math.PI / 2 + (hash(i, 3) - 0.5) * 0.08; t.position.y = 0.04 + i * 0.062; m.add(t); }
  const side = osa('koysisiteet', (T) => { for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.6, c = Math.cos(a), d = Math.sin(a); riuku(T, 'leppa', [[0.225, 0], [0.225, 0.34], [0.345, 0.34], [0.345, 0], [0.225, 0]].map(([r, y]) => [[c * r, y, d * r], 0.022]), 4, 'vitsas', i * 9, false); } });
  return [m, side];
}
// 0 = seinän kylkeen, 1 = katon tai orren alle, 2 = pinnan päälle
export function asetaTapa(obj, tapa) { const k = obj.getObjectByName('kiinnike'); if (k) k.rotation.x = tapa === 1 ? Math.PI / 2 : tapa === 2 ? -Math.PI / 2 : 0; }
