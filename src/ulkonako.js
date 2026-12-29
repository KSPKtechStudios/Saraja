// Pelaajan ulkonäkö (ohje 495, 499, 507): tukka, parta, hiusten väri, ihonsävy ja silmät. Valinnat ovat voimassa heti, tallentuvat selaimeen ja koskevat
// kaikkia tarinoita. Näkymä, jossa ne vaihdetaan, on ulkoui.js. Kasvot tulevat mallista (tools/pelaaja), tukat ja parrat hiukset.js:stä. Ensimmäinen
// vaihtoehto on aina mallin oma. Kaikilla hahmoilla (peli, reppu, irtopää, näkymä) on samat tekstuurit, joten väri vaihtuu kerralla kaikkialla.
import * as THREE from 'three';
import { TUKAT, PARRAT, VIIKSET, KUVA_W, KUVA_H, NAHKA, maalaaKuva, teeKarvat } from './hiukset.js';
import { lisaaLuut, asetaKetjut } from './karvat.js';
import { painaTukka } from './vaatteet.js';
import maskiKuva from '../tools/pelaaja/tukka.png';   // punainen = hiusten osuus ihon päällä, vihreä = hiusten sävy

const V = (h) => [h >> 16 & 255, h >> 8 & 255, h & 255];
// Viisi sävyä tummasta vaaleaan. Vain Suomessa tavallisia värejä (ohje 507).
export const VARIT = [['ruskea', 'Ruskea', [0x2c1f18, 0x3c2b20, 0x4e3929, 0x634a34, 0x7a5d42]], ['maantie', 'Maantie', [0x2c2219, 0x463729, 0x64513c, 0x857056, 0xa89374]], ['pellava', 'Pellava', [0x5c4526, 0x8a6c3e, 0xb3935a, 0xd0b57c, 0xe8d6a6]], ['tumma', 'Tumma', [0x160d08, 0x22150d, 0x301e13, 0x422b1b, 0x5a3d28]]];
export const IHOT = [['kalpea', 'Vaalea', 0xe3bc9c], ['lammin', 'Tavallinen', 0xdfb393], ['punakka', 'Punakka', 0xdfac91], ['ahava', 'Ahavoitunut', 0xd4a680]];   // lähellä toisiaan (ohje 542)
const MALLIN_IHO = 0xdaa882;
export const SILMAT = [['sininen', 'Sininen', [0x304252, 0x608498]], ['harmaa', 'Harmaa', [0x4a5157, 0x8a949a]], ['ruskea', 'Ruskea', [0x3a2416, 0x6b4527]]];
export const OSAT = { tukka: TUKAT, parta: PARRAT, viikset: VIIKSET, vari: VARIT, iho: IHOT, silmat: SILMAT };
const VANHA = { vari: { olki: 'pellava', musta: 'tumma', harmaa: 'maantie', valkea: 'pellava' }, iho: { vaalea: 'kalpea' }, silmat: { jaa: 'sininen', vihrea: 'harmaa' } };   // poistetut värit lähimpään
export const rivi = (osa, id) => OSAT[osa].find((r) => r[0] === id) || OSAT[osa][0];

const AVAIN = 'saraja-hahmo-2', PERUS = Object.fromEntries(Object.entries(OSAT).map(([k, L]) => [k, k === 'iho' ? 'lammin' : L[0][0]]));
export const U = { ...PERUS };
try { const d = JSON.parse(localStorage.getItem(AVAIN)); for (const k in PERUS) { const v = VANHA[k]?.[d?.[k]] || d?.[k] || (k === 'viikset' && d?.parta && d.parta !== 'ei' ? 'tuuheat' : null); if (OSAT[k].some((r) => r[0] === v)) U[k] = v; } } catch { /* oletukset */ }

const kuulijat = [], T = {};   // T.vartalo ja T.tukka: { g, alku, tex }
export const onUlkonako = (f) => kuulijat.push(f);
let maski = null, tukka = null, vartalo = null, oma = null;
export const karvat = (t, p, v = p === 'ei' ? 'ei' : 'tuuheat') => teeKarvat(t, p, v, vartalo, oma);
// Kaikilla hahmoilla on sama tukan geometria, joten sen taulukot vaihdetaan paikallaan
let hatussa = false;
/** Hattu päähän tai pois: tukka painuu hatun sisään (vaatteet.js) */
export function asetaHattu(on) { if (hatussa === (on || false) || !tukka) return; hatussa = on || false; muotoile(); }
function muotoile() { const g = tukka.geometry, u = karvat(U.tukka, U.parta, U.viikset); if (hatussa) u.attributes.position.array.set(painaTukka(u.attributes.position.array, hatussa)); g.dispose(); g.setIndex(null); for (const k in u.attributes) g.setAttribute(k, u.attributes[k]); for (const k in g.attributes) if (!u.attributes[k]) g.deleteAttribute(k); g.boundingSphere = g.boundingBox = null; asetaKetjut(tukka, ketjut = u.userData.ketjut); }
export let ketjut = [];   // nykyisen tukan ja parran ketjut (karvat.js)
const pinta = (kuva) => { const cv = Object.assign(document.createElement('canvas'), { width: kuva.width, height: kuva.height }), g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(kuva, 0, 0); return { cv, g, alku: g.getImageData(0, 0, cv.width, cv.height) }; };

/** Kutsutaan kerran, kun hahmo on ladattu (models.js): ihon ja tukan kuvat vaihdettaviksi. */
export async function alustaHahmo(scene) {
  const im = new Image(); im.src = maskiKuva; await im.decode(); maski = pinta(im).alku.data;
  scene.traverse((o) => {
    if (!o.isSkinnedMesh || (o.name !== 'vartalo' && o.name !== 'tukka')) return;
    if (o.name === 'tukka') tukka = o; else vartalo = o;
    let kuva = o.material.map.image; if (o.name === 'tukka') { const c = Object.assign(document.createElement('canvas'), { width: KUVA_W, height: KUVA_H }), g = c.getContext('2d'); g.drawImage(kuva, 0, 0); maalaaKuva(g, VARIT[0][2].map(V)); kuva = c; }
    const m = o.material.map, p = pinta(kuva), t = new THREE.CanvasTexture(p.cv);
    for (const k of ['colorSpace', 'magFilter', 'minFilter', 'wrapS', 'wrapT', 'flipY', 'generateMipmaps', 'channel']) t[k] = m[k];
    o.material.map = t; T[o.name] = { ...p, tex: t };
  });
  // mallin oma tukka talteen: kuva jatkui alaspäin, joten v skaalataan
  const a = (n, T, c) => { const A = tukka.geometry.attributes[n], I = tukka.geometry.index, m = I ? I.count : A.count, o = new T(m * c); for (let i = 0; i < m; i++) for (let k = 0; k < c; k++) o[i * c + k] = A.getComponent(I ? I.getX(i) : i, k); return o; };
  oma = { P: a('position', Float32Array, 3), N: a('normal', Float32Array, 3), U: a('uv', Float32Array, 2)}; { const n = oma.P.length / 3; oma.J = new Uint16Array(n * 4); oma.W = new Float32Array(n * 4); for (let i = 0; i < n; i++) oma.W[i * 4] = 1; } lisaaLuut(tukka);
  for (let i = 1; i < oma.U.length; i += 2) oma.U[i] *= 64 / KUVA_H;
  muotoile();
  varita();
}
const kirkkaus = (c) => c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1;
const liuku = (P, x) => { const i = Math.max(0, Math.min(P.length - 2, Math.floor(x))), f = Math.max(0, Math.min(1, x - i)); return P[i].map((v, k) => v + (P[i + 1][k] - v) * f); };
function varita() {
  const A = VARIT[0][2].map(V), B = rivi('vari', U.vari)[2].map(V), S0 = SILMAT[0][2].map(V), S1 = rivi('silmat', U.silmat)[2].map(V), i0 = V(MALLIN_IHO), k = V(rivi('iho', U.iho)[2]).map((v, i) => v / i0[i]);
  const valkuainen = [V(0xe0d6c6), V(0xeef0f0), V(0x141418)], uusi = (P, f) => { const a = P.alku.data, u = P.g.createImageData(P.alku), b = u.data; for (let i = 0; i < a.length; i += 4) { const c = f([a[i], a[i + 1], a[i + 2]], i); b[i] = c[0]; b[i + 1] = c[1]; b[i + 2] = c[2]; b[i + 3] = a[i + 3]; } P.g.putImageData(u, 0, 0); P.tex.needsUpdate = true; };
  const sama = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2], keski = V(0x426074), KA = A.map(kirkkaus);
  uusi(T.vartalo, (c, i) => {
    if (valkuainen.some((v) => sama(c, v))) return c;
    if (sama(c, S0[0])) return S1[0]; if (sama(c, S0[1])) return S1[1]; if (sama(c, keski)) return S1[0].map((v, j) => v + (S1[1][j] - v) * 0.4);
    const r = maski[i] / 255; if (!r) return c.map((v, j) => v * k[j]);
    // sänki: iho ja hiukset erotetaan maskin osuudella, ja kumpikin saa oman värinsä
    const s = maski[i + 1] / 64, h = liuku(A, s), h2 = liuku(B, s); return c.map((v, j) => (r < 1 ? Math.max(0, v - h[j] * r) * k[j] : 0) + h2[j] * r);
  });
  uusi(T.tukka, (c, n) => { if (n >= NAHKA * KUVA_W * 4) return c; const x = kirkkaus(c); let i = 0; while (i < 3 && x > KA[i + 1]) i++; return liuku(B, i + (x - KA[i]) / (KA[i + 1] - KA[i])); });
}

export function valitse(o) {
  const k = Object.keys(o).filter((x) => x in PERUS && U[x] !== o[x] && OSAT[x].some((r) => r[0] === o[x])); if (!k.length) return;
  for (const x of k) U[x] = o[x];
  try { localStorage.setItem(AVAIN, JSON.stringify(U)); } catch { /* ei tallennustilaa */ }
  if (k.includes('tukka') || k.includes('parta') || k.includes('viikset')) muotoile();
  if (k.some((x) => x === 'vari' || x === 'iho' || x === 'silmat')) varita();
  kuulijat.forEach((f) => f(k));
}
