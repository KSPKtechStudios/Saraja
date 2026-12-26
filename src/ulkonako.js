// Pelaajan värit (ohje 495, 499): hiusten väri, ihonsävy ja silmät. Valinnat ovat voimassa heti, tallentuvat selaimeen ja koskevat
// kaikkia tarinoita. Näkymä, jossa ne vaihdetaan, on ulkoui.js. Muoto tulee kokonaan mallista (tools/pelaaja): ensimmäinen vaihtoehto
// on aina mallin oma väri. Kaikilla hahmoilla (peli, reppu, irtopää, näkymä) on samat tekstuurit, joten väri vaihtuu kerralla kaikkialla.
import * as THREE from 'three';
import maskiKuva from '../tools/pelaaja/tukka.png';   // punainen = hiusten osuus ihon päällä, vihreä = hiusten sävy

const V = (h) => [h >> 16 & 255, h >> 8 & 255, h & 255];
// viisi sävyä tummasta vaaleaan
export const VARIT = [['ruskea', 'Ruskea', [0x2c1f18, 0x3c2b20, 0x4e3929, 0x634a34, 0x7a5d42]], ['pellava', 'Pellava', [0x5c4526, 0x8a6c3e, 0xb3935a, 0xd0b57c, 0xe8d6a6]], ['olki', 'Olki', [0x4a3018, 0x7a5528, 0xa67c3e, 0xc89f58, 0xe3c486]], ['maantie', 'Maantie', [0x2c2219, 0x463729, 0x64513c, 0x857056, 0xa89374]],
  ['tumma', 'Tummanruskea', [0x160d08, 0x22150d, 0x301e13, 0x422b1b, 0x5a3d28]], ['musta', 'Musta', [0x0d0c0d, 0x17161a, 0x232228, 0x34323a, 0x4d4a54]], ['punainen', 'Punainen', [0x35150b, 0x5c2814, 0x834021, 0xa9602f, 0xcd8a50]], ['harmaa', 'Harmaa', [0x2d2d2e, 0x4a4a4b, 0x6c6c6c, 0x919190, 0xb8b7b3]], ['valkea', 'Valkea', [0x6a6864, 0x918f89, 0xb5b3ab, 0xd3d1c9, 0xecebe4]]];
export const IHOT = [['lammin', 'Lämmin', 0xdaa882], ['kalpea', 'Kalpea', 0xecc6ae], ['vaalea', 'Vaalea', 0xe5b591], ['punakka', 'Punakka', 0xdfa58b], ['ahava', 'Ahavoitunut', 0xc48c66]];
export const SILMAT = [['sininen', 'Sininen', [0x304252, 0x608498]], ['jaa', 'Jäänsininen', [0x5a7c92, 0xa9c8d6]], ['harmaa', 'Harmaa', [0x4a5157, 0x8a949a]], ['vihrea', 'Vihreä', [0x39492f, 0x6f8455]], ['ruskea', 'Ruskea', [0x3a2416, 0x6b4527]]];
export const OSAT = { vari: VARIT, iho: IHOT, silmat: SILMAT };
export const rivi = (osa, id) => OSAT[osa].find((r) => r[0] === id) || OSAT[osa][0];

const AVAIN = 'saraja-hahmo-2', PERUS = Object.fromEntries(Object.entries(OSAT).map(([k, L]) => [k, L[0][0]]));
export const U = { ...PERUS };
try { const d = JSON.parse(localStorage.getItem(AVAIN)); for (const k in PERUS) if (OSAT[k].some((r) => r[0] === d?.[k])) U[k] = d[k]; } catch { /* oletukset */ }

const kuulijat = [], T = {};   // T.vartalo ja T.tukka: { g, alku, tex }
export const onUlkonako = (f) => kuulijat.push(f);
let maski = null;
const pinta = (kuva) => { const cv = Object.assign(document.createElement('canvas'), { width: kuva.width, height: kuva.height }), g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(kuva, 0, 0); return { cv, g, alku: g.getImageData(0, 0, cv.width, cv.height) }; };

/** Kutsutaan kerran, kun hahmo on ladattu (models.js): ihon ja tukan kuvat vaihdettaviksi. */
export async function alustaHahmo(scene) {
  const im = new Image(); im.src = maskiKuva; await im.decode(); maski = pinta(im).alku.data;
  scene.traverse((o) => {
    if (!o.isSkinnedMesh || (o.name !== 'vartalo' && o.name !== 'tukka')) return;
    const m = o.material.map, p = pinta(m.image), t = new THREE.CanvasTexture(p.cv);
    for (const k of ['colorSpace', 'magFilter', 'minFilter', 'wrapS', 'wrapT', 'flipY', 'generateMipmaps', 'channel']) t[k] = m[k];
    o.material.map = t; T[o.name] = { ...p, tex: t };
  });
  if (U.vari !== PERUS.vari || U.iho !== PERUS.iho || U.silmat !== PERUS.silmat) varita();
}
const kirkkaus = (c) => c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1;
const liuku = (P, x) => { const i = Math.max(0, Math.min(P.length - 2, Math.floor(x))), f = Math.max(0, Math.min(1, x - i)); return P[i].map((v, k) => v + (P[i + 1][k] - v) * f); };
function varita() {
  const A = VARIT[0][2].map(V), B = rivi('vari', U.vari)[2].map(V), S0 = SILMAT[0][2].map(V), S1 = rivi('silmat', U.silmat)[2].map(V), i0 = V(IHOT[0][2]), k = V(rivi('iho', U.iho)[2]).map((v, i) => v / i0[i]);
  const valkuainen = [V(0xe0d6c6), V(0xeef0f0), V(0x141418)], uusi = (P, f) => { const a = P.alku.data, u = P.g.createImageData(P.alku), b = u.data; for (let i = 0; i < a.length; i += 4) { const c = f([a[i], a[i + 1], a[i + 2]], i); b[i] = c[0]; b[i + 1] = c[1]; b[i + 2] = c[2]; b[i + 3] = a[i + 3]; } P.g.putImageData(u, 0, 0); P.tex.needsUpdate = true; };
  const sama = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2], keski = V(0x426074), KA = A.map(kirkkaus);
  uusi(T.vartalo, (c, i) => {
    if (valkuainen.some((v) => sama(c, v))) return c;
    if (sama(c, S0[0])) return S1[0]; if (sama(c, S0[1])) return S1[1]; if (sama(c, keski)) return S1[0].map((v, j) => v + (S1[1][j] - v) * 0.4);
    const r = maski[i] / 255; if (!r) return c.map((v, j) => v * k[j]);
    // sänki: iho ja hiukset erotetaan maskin osuudella, ja kumpikin saa oman värinsä
    const s = maski[i + 1] / 64, h = liuku(A, s), h2 = liuku(B, s); return c.map((v, j) => (r < 1 ? Math.max(0, v - h[j] * r) * k[j] : 0) + h2[j] * r);
  });
  uusi(T.tukka, (c) => { const x = kirkkaus(c); let i = 0; while (i < 3 && x > KA[i + 1]) i++; return liuku(B, i + (x - KA[i]) / (KA[i + 1] - KA[i])); });
}

export function valitse(o) {
  const k = Object.keys(o).filter((x) => x in PERUS && U[x] !== o[x] && OSAT[x].some((r) => r[0] === o[x])); if (!k.length) return;
  for (const x of k) U[x] = o[x];
  try { localStorage.setItem(AVAIN, JSON.stringify(U)); } catch { /* ei tallennustilaa */ }
  varita(); kuulijat.forEach((f) => f(k));
}
