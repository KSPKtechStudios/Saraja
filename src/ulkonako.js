// Pelaajan ulkonäkö (ohje 495): tukka, parta, hiusten väri, ihonsävy ja silmät. Valinnat ovat voimassa heti, tallentuvat selaimeen
// ja koskevat kaikkia tarinoita. Näkymä, jossa ne vaihdetaan, on ulkoui.js.
//
// Pää on paa.js:n malli, ja se, tukka ja parta ovat omia verkkojaan samassa luurangossa. Kaikilla hahmoilla (peli, reppu, irtopää,
// ulkonäkönäkymä) on samat tekstuurit, joten väri vaihtuu kerralla kaikkialla.
import * as THREE from 'three';
import { teePaa, leikkaaPaa, siistiIho, maalaa, TEX, luut } from './paa.js';
import { teeTukka, maalaaHius, HW, HH } from './hiukset.js';
import { teeParta } from './parrat.js';

const V = (h) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
// [tunnus, nimi, hiuspohja: 0 iho, 1 siili, 2 täysi, 3 sivut ajeltu]
export const TUKAT = [['kalju', 'Kalju', 0], ['siili', 'Siili', 1], ['lyhyt', 'Lyhyt', 2], ['jakaus', 'Sivujakaus', 2], ['kammattu', 'Taakse kammattu', 2], ['potta', 'Pottatukka', 2],
  ['puolipitka', 'Puolipitkä', 2], ['pitka', 'Pitkä', 2], ['ponnari', 'Poninhäntä', 2], ['nuttura', 'Nuttura', 2], ['palmikko', 'Palmikko', 2], ['ajeltu', 'Ajellut sivut', 3]];
// [tunnus, nimi, maalattu partapohja]
export const PARRAT = [['ajettu', 'Sileä leuka', 0], ['sanki', 'Sänki', 'sanki'], ['viikset', 'Viikset', 0], ['riippu', 'Riippuviikset', 0], ['pukinparta', 'Pukinparta', 'leuka'], ['pulisongit', 'Pulisongit', 'posket'],
  ['leuka', 'Leukaparta', 'reuna'], ['lyhyt', 'Lyhyt parta', 'koko'], ['taysi', 'Täysparta', 'koko'], ['pitka', 'Pitkä parta', 'koko'], ['palmikko', 'Letitetty parta', 'koko'], ['letit', 'Kaksi lettiä', 'koko']];
// viisi sävyä tummasta vaaleaan
export const VARIT = [['pellava', 'Pellava', [0x5c4526, 0x8a6c3e, 0xb3935a, 0xd0b57c, 0xe8d6a6]], ['olki', 'Olki', [0x4a3018, 0x7a5528, 0xa67c3e, 0xc89f58, 0xe3c486]], ['maantie', 'Maantie', [0x2c2219, 0x463729, 0x64513c, 0x857056, 0xa89374]],
  ['ruskea', 'Ruskea', [0x2c1b10, 0x472d1b, 0x664427, 0x875f39, 0xaa8053]], ['tumma', 'Tummanruskea', [0x1a100a, 0x2c1b10, 0x412a19, 0x5a3d26, 0x785537]], ['musta', 'Musta', [0x0d0c0d, 0x17161a, 0x232228, 0x34323a, 0x4d4a54]],
  ['punainen', 'Punainen', [0x35150b, 0x5c2814, 0x834021, 0xa9602f, 0xcd8a50]], ['harmaa', 'Harmaa', [0x2d2d2e, 0x4a4a4b, 0x6c6c6c, 0x919190, 0xb8b7b3]], ['valkea', 'Valkea', [0x6a6864, 0x918f89, 0xb5b3ab, 0xd3d1c9, 0xecebe4]]];
export const IHOT = [['kalpea', 'Kalpea', 0xecc6ae], ['vaalea', 'Vaalea', 0xe5b591], ['lammin', 'Lämmin', 0xdba178], ['punakka', 'Punakka', 0xdfa58b], ['ahava', 'Ahavoitunut', 0xc48c66]];
export const SILMAT = [['sininen', 'Sininen', [0x2f4656, 0x5b7f96]], ['jaa', 'Jäänsininen', [0x5a7c92, 0xa9c8d6]], ['harmaa', 'Harmaa', [0x4a5157, 0x8a949a]], ['vihrea', 'Vihreä', [0x39492f, 0x6f8455]], ['ruskea', 'Ruskea', [0x3a2416, 0x6b4527]]];
export const OSAT = { tukka: TUKAT, parta: PARRAT, vari: VARIT, iho: IHOT, silmat: SILMAT };
export const rivi = (osa, id) => OSAT[osa].find((r) => r[0] === id) || OSAT[osa][0];

const AVAIN = 'saraja-hahmo', PERUS = { tukka: 'kammattu', parta: 'taysi', vari: 'ruskea', iho: 'lammin', silmat: 'sininen' };
export const U = { ...PERUS };
try { const d = JSON.parse(localStorage.getItem(AVAIN)); for (const k in PERUS) if (OSAT[k].some((r) => r[0] === d?.[k])) U[k] = d[k]; } catch { /* oletukset */ }

const kuulijat = [], hahmot = [];   // hahmot heikkoina viitteinä: vanhan tarinan pelaaja saa kadota muistista
export const onUlkonako = (f) => kuulijat.push(f);
let M = null;   // { paa, vartaloKuva, alku, tex: { vartalo, paa, hius }, mats }

const tekstuuri = (t) => { t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true; t.flipY = false; t.needsUpdate = true; return t; };
const geot = new Map();
const geo = (laji, id) => { const k = laji + id; if (!geot.has(k)) geot.set(k, (laji === 'tukka' ? teeTukka : teeParta)(id)); return geot.get(k); };
export const tukkaGeo = (id) => geo('tukka', id), partaGeo = (id) => geo('parta', id), paaGeo = () => M.paa, vartaloGeo = () => M.vartalo;

// Pään maalaus: valinnoista maalaa()-funktion ohje
function ohje(u) {
  const p = rivi('parta', u.parta)[2], P = rivi('vari', u.vari)[2].map(V);
  return { iho: V(rivi('iho', u.iho)[2]), tukka: P, silma: rivi('silmat', u.silmat)[2].map(V), siili: rivi('tukka', u.tukka)[2], pulis: u.tukka === 'potta' ? 0 : 1, sanki: p === 'sanki' ? 1 : 0, partaPohja: p === 'sanki' ? 0 : p };
}
export const paaKuva = (u) => tekstuuri(new THREE.DataTexture(maalaa(ohje(u)), TEX, TEX));
export const hiusKuva = (vari) => tekstuuri(new THREE.DataTexture(maalaaHius(rivi('vari', vari)[2].map(V)), HW, HH));

/** Kutsutaan kerran, kun skannattu hahmo on ladattu (models.js): vanha pää pois, tilalle uuden pään tekstuurit ja geometria. */
export function alustaHahmo(mesh, mats) {
  const im = mesh.material.map.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const { vartalo, kaula } = leikkaaPaa(mesh.geometry), d = g.getImageData(0, 0, cv.width, cv.height), iho = siistiIho(vartalo, d.data, cv.width, cv.height);
  mesh.geometry = vartalo;
  const tex = { vartalo: new THREE.CanvasTexture(cv), paa: new THREE.DataTexture(new Uint8ClampedArray(TEX * TEX * 4), TEX, TEX), hius: new THREE.DataTexture(new Uint8ClampedArray(HW * HH * 4), HW, HH) };
  tex.vartalo.wrapS = tex.vartalo.wrapT = tex.hius.wrapS = tex.hius.wrapT = THREE.RepeatWrapping; Object.values(tex).forEach(tekstuuri);
  const mat = (map, vc) => { const m = new THREE.MeshPhongMaterial({ map, specular: 0x000000, shininess: 38, vertexColors: vc }); mats.push(m); return m; };
  mesh.material.map = tex.vartalo; mesh.material.needsUpdate = true;
  M = { paa: teePaa(kaula), vartalo, g, alku: d, iho, tex, mats: { paa: mat(tex.paa, false), hius: mat(tex.hius, true) } };
  varita(['iho', 'vari']);
}
function varita(k) {
  if (!M) return;
  if (k.includes('iho')) {
    const c = V(rivi('iho', U.iho)[2]).map((v, i) => v * 255 / M.iho.keski[i]), S = M.iho.maski, a = M.alku.data, u = M.g.createImageData(M.alku.width, M.alku.height), b = u.data;
    for (let i = 0; i < a.length; i += 4) { const s = S[i >> 2]; b[i] = s ? a[i] * c[0] : a[i]; b[i + 1] = s ? a[i + 1] * c[1] : a[i + 1]; b[i + 2] = s ? a[i + 2] * c[2] : a[i + 2]; b[i + 3] = 255; }
    M.g.putImageData(u, 0, 0); M.tex.vartalo.needsUpdate = true;
  }
  if (k.includes('vari')) { maalaaHius(rivi('vari', U.vari)[2].map(V), M.tex.hius.image.data); M.tex.hius.needsUpdate = true; }
  maalaa(ohje(U), M.tex.paa.image.data); M.tex.paa.needsUpdate = true;
}

/** Pää, tukka ja parta kloonattuun hahmoon. Palauttaa verkot, jotka seuraavat valintoja. */
export function pueHahmo(model, mats = M?.mats) {
  if (!M) return null;
  let runko = null; model.traverse((o) => { if (!runko && o.isSkinnedMesh) runko = o; });
  const lisaa = (nimi, mat) => { const m = new THREE.SkinnedMesh(M.paa, mat); m.name = nimi; m.position.copy(runko.position); m.quaternion.copy(runko.quaternion); m.scale.copy(runko.scale); m.bindMode = runko.bindMode; m.bind(runko.skeleton, runko.bindMatrix); m.castShadow = true; m.frustumCulled = false; runko.parent.add(m); return m; };
  const h = { paa: lisaa('paa', mats.paa), tukka: lisaa('tukka', mats.hius), parta: lisaa('parta', mats.hius), irti: false };
  hahmot.push(new WeakRef(h)); hiukset(h); return h;
}
function hiukset(h) { for (const k of ['tukka', 'parta']) { const q = geo(k, U[k]); if (q) h[k].geometry = q; h[k].visible = !!q && !h.irti; } }
// Pää irti ruumiista (player.js cutHead): ruumiilta hiukset piiloon. irtoPaa: irrotetun kopion pitkät hiukset kokonaan pään mukana.
export function paaIrti(h, irti) { if (h && h.irti !== irti) { h.irti = irti; hiukset(h); } }
export function irtoPaa(model) {
  model.traverse((o) => {
    if (!o.isSkinnedMesh || (o.name !== 'tukka' && o.name !== 'parta')) return;
    const q = o.geometry.clone(), n = q.attributes.position.count, J = new Uint16Array(n * 4), W = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { J[i * 4] = luut.head; W[i * 4] = 1; }
    q.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); q.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); o.geometry = q;
  });
}

export function valitse(o) {
  const k = Object.keys(o).filter((x) => x in PERUS && U[x] !== o[x] && OSAT[x].some((r) => r[0] === o[x])); if (!k.length) return;
  for (const x of k) U[x] = o[x];
  try { localStorage.setItem(AVAIN, JSON.stringify(U)); } catch { /* ei tallennustilaa */ }
  varita(k); hahmot.splice(0, hahmot.length, ...hahmot.filter((r) => r.deref())); if (k.includes('tukka') || k.includes('parta')) hahmot.forEach((r) => hiukset(r.deref()));
  kuulijat.forEach((f) => f(k));
}
export const hahmoTekstuurit = () => M?.tex;
