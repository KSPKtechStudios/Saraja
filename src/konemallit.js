// Koneiden mallit (ohje 447): sama puutavara kuin muissa rakennuspaloissa. Liikkuvat osat ovat nimettyjä lapsia, joita koneet.js kääntää ja nostaa.
import * as THREE from 'three';
import { palkki as palkki0, riuku as riuku0, verkko, puuaine, kartta } from './puutavara.js';
import { makeNurkkakivet } from './nurkkakivet.js';
import { hash } from './axe.js';

const _g = {};
let _osat = [];   // osien laatikot valikon mittapiirrokseen
const palkki = (T, a, b, ...l) => { _osat.push([...a, ...b]); palkki0(T, a, b, ...l); };
const riuku = (T, P, ...l) => { const q = [0, 1, 2].map((i) => P.map(([p]) => p[i])), d = q.map((v) => Math.max(...v) - Math.min(...v)), pit = d.indexOf(Math.max(...d)), r = Math.max(...P.map((p) => p[1])), k = (i) => i === pit ? 0 : r; _osat.push([...q.map((v, i) => Math.min(...v) - k(i)), ...q.map((v, i) => Math.max(...v) + k(i))]); riuku0(T, P, ...l); };
const osa = (nimi, laji, tee) => { const k = nimi + laji; if (!_g[k]) { const T = []; _osat = []; tee(T); _g[k] = [verkko(T, puuaine(laji), nimi).geometry, _osat]; } return verkko(_g[k][0], puuaine(laji), nimi, _g[k][1]); };
const ryhma = (nimi, ...m) => { const g = new THREE.Group(); g.name = nimi; g.add(...m); return g; };
let _k = null;
export const koysiaine = () => { if (!_k) { _k = kartta(8, 8, (put) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const q = (x + y) % 4; put(x, y, q === 0 ? [92, 66, 38] : q === 3 ? [132, 98, 58] : [170, 132, 82]); } }); _k.map.wrapS = _k.map.wrapT = THREE.RepeatWrapping; } return _k; };
// köyden pätkä mallin sisällä (ei liiku itsestään)
const naru = (nimi, x, y0, y1, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 5, 1, true), koysiaine()); m.position.set(x, (y0 + y1) / 2, z); m.scale.y = y1 - y0; m.name = nimi; m.userData.osat = []; m.castShadow = true; return m; };
const rengas = (T, r, y, s, kaista, n = 8) => riuku(T, Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2; return [[Math.cos(a) * r, y, Math.sin(a) * r], s]; }), 4, kaista, 0, false);
// säätökivet: n kiveä, paikka(i) = [x, y, z]
export function asetaKivet(obj, n) { if (!obj.userData.saato) { const L = obj.userData.saato = []; obj.traverse((m) => { if (m.name === 'kivi') L.push(m); }); } obj.userData.saato.forEach((m, i) => { m.visible = i < n; }); }
let _s = null;
const saatokivet = (paikat) => paikat.map((p, i) => { _s ||= [0, 1, 2].map((k) => { const m = makeNurkkakivet([[0, 0, 0.0]], k * 17 + 3); m.geometry.scale(0.52, 0.6, 0.52); return m; }); const m = new THREE.Mesh(_s[i % 3].geometry, _s[0].material); m.position.set(...p); m.rotation.y = hash(i, 71) * 6; m.castShadow = true; m.visible = false; m.userData.osat = []; m.name = 'kivi'; return m; });

export function makePortti() {
  const runko = osa('porttirunko', 'manty', (T) => {
    for (const s of [-1, 1]) { riuku(T, [[[s * 0.9, 0, 0], 0.1], [[s * 0.905, 1.9, 0.01], 0.095], [[s * 0.9, 3.86, 0], 0.085]], 7, 'k0', s * 20); palkki(T, [s * 0.9 - 0.04, 0, 0.09], [s * 0.9 + 0.04, 3.6, 0.13], 1, 'p1'); palkki(T, [s * 0.9 - 0.04, 0, -0.13], [s * 0.9 + 0.04, 3.6, -0.09], 1, 'p3'); }
    riuku(T, [[[-1.06, 3.76, 0], 0.09], [[1.06, 3.76, 0], 0.085]], 7, 'k1');
    for (const z of [-0.12, 0.12]) palkki(T, [-0.98, 1.96, z - 0.03], [0.98, 2.1, z + 0.03], 0, 'p2', z * 100);
  });
  const lehti = osa('porttilehti', 'tumma', (T) => {
    for (let i = 0; i < 7; i++) { const x = -0.72 + i * 0.24, y = 1.84 + hash(i, 5) * 0.06; riuku(T, [[[x, 0.0, 0], 0.012], [[x, 0.14, 0], 0.052], [[x + 0.006, 1, 0], 0.056], [[x, y, 0], 0.05]], 6, i % 2 ? 'k1' : 'k0', i * 23); }
    for (const y of [0.42, 1.5]) palkki(T, [-0.8, y, -0.05], [0.8, y + 0.12, 0.05], 0, 'p4', y * 40);
  });
  const kivet = saatokivet([-0.5, 0.5, -0.17, 0.17, -0.62, 0.62].map((x, i) => [x, 1.71 + (i > 3 ? 0.12 : 0), i % 2 ? 0.03 : -0.03]));
  const g = ryhma('nouseva', lehti, ...kivet), n = naru('porttinaru', 0, 1.62, 3.72, 0); return [runko, g, n];
}
export function makeKivikori() {
  const kori = osa('kori', 'koivu', (T) => {
    for (const [r, y] of [[0.2, 0.03], [0.255, 0.18], [0.285, 0.33], [0.3, 0.46]]) rengas(T, r, y, 0.024, 'vitsas');
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; riuku(T, [[[Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19], 0.02], [[Math.cos(a) * 0.29, 0.48, Math.sin(a) * 0.29], 0.018]], 4, i % 2 ? 'k0' : 'k1', i * 9); }
    for (let i = 0; i < 4; i++) palkki(T, [-0.18, 0.01, -0.18 + i * 0.09], [0.18, 0.04, -0.1 + i * 0.09], 0, 'p' + i);
    riuku(T, [[[-0.29, 0.44, 0], 0.02], [[-0.2, 0.7, 0], 0.02], [[0, 0.8, 0], 0.024], [[0.2, 0.7, 0], 0.02], [[0.29, 0.44, 0], 0.02]], 5, 'vitsas');
  });
  const P = []; for (let i = 0; i < 12; i++) { const a = i * 2.4, r = i % 4 === 3 ? 0.02 : 0.12; P.push([Math.cos(a) * r, 0.2 + Math.floor(i / 4) * 0.13, Math.sin(a) * r]); }
  return [ryhma('nouseva', kori, ...saatokivet(P))];
}
export function makeVipu() {
  const runko = osa('vipurunko', 'tumma', (T) => {
    for (const s of [-1, 1]) { palkki(T, [s * 0.12 - 0.045, 0, -0.07], [s * 0.12 + 0.045, 0.62, 0.07], 1, 'p' + (s + 1)); palkki(T, [s * 0.12 - 0.05, 0, -0.42], [s * 0.12 + 0.05, 0.09, 0.42], 2, 'p3', s * 9); }
    riuku(T, [[[-0.21, 0.5, 0], 0.032], [[0.21, 0.5, 0], 0.032]], 6, 'k0');
  });
  const varsi = osa('varsi', 'manty', (T) => { riuku(T, [[[0, -0.16, 0], 0.05], [[0, 0.3, 0.006], 0.044], [[0, 0.98, 0], 0.034]], 6, 'k1'); rengas(T, 0.05, 0.8, 0.014, 'vitsas', 6); }); varsi.position.y = 0.5;
  return [runko, varsi];
}
export function makeAstinlauta() {
  const runko = osa('lautarunko', 'tumma', (T) => { for (const s of [-1, 1]) palkki(T, [s * 0.42 - 0.05, 0, -0.5], [s * 0.42 + 0.05, 0.05, 0.5], 2, 'p2', s * 12); riuku(T, [[[0, 0, -0.56], 0.045], [[0, 0.42, -0.57], 0.036]], 6, 'k0'); });
  const kansi = osa('astin', 'koivu', (T) => { for (let i = 0; i < 5; i++) palkki(T, [-0.48, 0.09, -0.49 + i * 0.197], [0.48, 0.135 + hash(i, 9) * 0.008, -0.305 + i * 0.197], 0, 'p' + i, i * 19); });
  return [runko, ryhma('painuva', kansi, ...saatokivet([[-0.4, 0.2, -0.42], [0.4, 0.2, -0.42], [-0.4, 0.2, -0.24], [0.4, 0.2, -0.24], [-0.25, 0.2, -0.42], [0.25, 0.2, -0.42], [-0.4, 0.2, -0.06], [0.4, 0.2, -0.06], [0, 0.2, -0.42]]))];
}
// Väkipyörä ja salpa kiinnitetään pintaan: varsi osoittaa +z-suuntaan pinnasta poispäin, ja kiinnike kääntyy katon tai lattian mukaan (asetaTapa)
export function makeVakipyora() {
  const pidin = osa('pyoranpidin', 'tumma', (T) => { palkki(T, [-0.08, -0.13, 0], [0.08, 0.13, 0.05], 1, 'p2'); for (const s of [-1, 1]) palkki(T, [s * 0.07 - 0.018, -0.045, 0.04], [s * 0.07 + 0.018, 0.045, 0.34], 2, 'p1', s * 7); });
  const pyora = osa('pyora', 'koivu', (T) => { for (const [a, b, r] of [[-0.045, -0.022, 0.145], [-0.022, 0.022, 0.115], [0.022, 0.045, 0.145]]) riuku(T, [[[a, 0, 0], r], [[b, 0, 0], r]], 10, 'k1', 11); riuku(T, [[[-0.1, 0, 0], 0.022], [[0.1, 0, 0], 0.022]], 5, 'k0'); }); pyora.position.z = 0.28;
  return [ryhma('kiinnike', pidin, pyora)];
}
export function makeSalpa() {
  const runko = osa('salparunko', 'tumma', (T) => { palkki(T, [-0.2, -0.17, 0], [0.2, 0.17, 0.05], 0, 'p2'); palkki(T, [-0.2, -0.17, 0.05], [-0.13, 0.17, 0.13], 1, 'p3'); palkki(T, [0.13, -0.17, 0.05], [0.2, 0.17, 0.13], 1, 'p1'); });
  const kieli = osa('kieli', 'koivu', (T) => { palkki(T, [-0.26, -0.035, 0.055], [0.1, 0.035, 0.12], 0, 'p4'); riuku(T, [[[0.06, 0, 0.04], 0.026], [[0.06, 0, 0.17], 0.026]], 6, 'k0'); }); kieli.position.x = 0;
  return [ryhma('kiinnike', runko, kieli)];
}
export function makeTukki() {
  const runko = osa('tukkirunko', 'manty', (T) => {
    for (const s of [-1, 1]) { riuku(T, [[[s * 1.1, 0, 0], 0.09], [[s * 1.08, 1.6, 0.01], 0.085], [[s * 1.1, 3.05, 0], 0.08]], 7, 'k0', s * 31); for (const z of [-1, 1]) riuku(T, [[[s * 1.1, 0.02, z * 0.55], 0.045], [[s * 1.1, 0.95, z * 0.05], 0.04]], 5, 'k1', z * 13); }
    riuku(T, [[[-1.28, 2.96, 0], 0.085], [[1.28, 2.96, 0], 0.08]], 7, 'k1');
    palkki(T, [1.0, 1.2, 0.07], [1.2, 1.44, 0.13], 1, 'p3');
  });
  const tukki = osa('tukki', 'harmaa', (T) => { riuku(T, [[[-0.88, 0, 0], 0.16], [[-0.2, 0.01, 0.01], 0.185], [[0.5, 0, 0], 0.18], [[0.88, 0, 0], 0.165]], 8, 'b0', 3); });
  const g = ryhma('putoava', tukki); g.position.y = 2.35; return [runko, g, naru('tnaru1', -0.6, 2.35, 2.95, 0), naru('tnaru2', 0.6, 2.35, 2.95, 0)];
}
export function makeKoysi() {   // kieppi valikon kuvaan
  const m = new THREE.Group(); for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.3 - (i % 2) * 0.03, 0.035, 5, 14), koysiaine()); t.rotation.x = Math.PI / 2 + (hash(i, 3) - 0.5) * 0.08; t.position.y = 0.04 + i * 0.062; m.add(t); }
  return [m];
}
// 0 = seinän kylkeen, 1 = katon tai orren alle, 2 = pinnan päälle
export function asetaTapa(obj, tapa) { const k = obj.getObjectByName('kiinnike'); if (k) k.rotation.x = tapa === 1 ? Math.PI / 2 : tapa === 2 ? -Math.PI / 2 : 0; }
