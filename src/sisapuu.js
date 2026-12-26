// Puun sisus (ohje 498): poikkileikkaus vuosirenkaineen ja murtuneen puun syyt. Sama poikkileikkaus näkyy lovessa, kannossa ja
// rungon päässä, koska se heijastetaan puun läpi rungon suunnassa: renkaat jatkuvat viistolla pinnalla oikeasta kohdasta.
import * as THREE from 'three';
import { hash } from './axe.js';
import { kartta } from './puutavara.js';

// [renkaan raja, tumma, pinta, vaalea] ja sydänpuun samat; sydän = sydänpuun osuus säteestä, halki = kuivumishalkeamia
const LAJIT = {
  havu: { pinta: [[158, 112, 66], [203, 160, 104], [221, 183, 127], [234, 203, 150]], sydan: [[126, 76, 44], [172, 112, 66], [192, 132, 80], [206, 150, 95]], osuus: 0.5, nila: [122, 66, 38], kuori: [52, 38, 30] },
  koivu: { pinta: [[172, 134, 92], [214, 182, 136], [230, 204, 162], [240, 219, 182]], sydan: [[150, 106, 68], [196, 154, 106], [212, 176, 128], [224, 192, 146]], osuus: 0.26, nila: [150, 88, 50], kuori: [104, 92, 80] },
  leppa: { pinta: [[142, 80, 46], [194, 126, 76], [212, 148, 94], [224, 168, 114]], sydan: [[122, 62, 36], [172, 98, 58], [190, 116, 70], [204, 134, 84]], osuus: 0.4, nila: [118, 50, 30], kuori: [58, 50, 44] },
  kelo: { pinta: [[112, 92, 70], [158, 136, 106], [178, 156, 124], [194, 174, 142]], sydan: [[122, 78, 44], [168, 116, 68], [188, 136, 84], [200, 152, 100]], osuus: 0.62, nila: [96, 82, 66], kuori: [112, 106, 98], halki: 5 },
};
const laji = (t) => (/koivu/.test(t) ? 'koivu' : /lep/.test(t) ? 'leppa' : /kelo|pokkelo|konkelo|laho/.test(t) ? 'kelo' : 'havu');
export const OSA = 0.46;   // säde kuvan leveydestä
const TIHEYS = 84, aineet = new Map();

function poikki(n, L) {
  const R = n * OSA, renkaita = Math.max(3, Math.round(R / 3.1));
  return (put) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x + 0.5 - n * 0.485, dy = y + 0.5 - n * 0.51, a = Math.atan2(dy, dx), r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / R;
    if (r > 0.96) { put(x, y, L.kuori); continue; }
    if (r > 0.96 - 1.5 / R) { put(x, y, L.nila); continue; }
    // ydin on hieman sivussa ja renkaat ovat epätasaisia; tiheys kasvaa pintaa kohti
    const q = Math.hypot(dx, dy) / R * (1 + 0.035 * Math.sin(a * 3 + 1) + 0.022 * Math.sin(a * 7 + 4)), s = q ** 0.86 * renkaita, i = Math.floor(s), f = s - i, C = q < L.osuus + 0.03 * Math.sin(a * 5) ? L.sydan : L.pinta;
    let k = f > 0.7 ? 0 : f > 0.42 ? 1 : hash(i, 498) > 0.45 ? 2 : 3;
    if (!k && hash(Math.floor((a + Math.PI) * 2.2) + i * 5, 497) > 0.8) k = 1;                                                        // rengas katkeaa paikoin
    if (k > 1 && Math.abs(((a / (Math.PI * 2) * 22 + 22) % 1) - 0.5) < 0.6 / (q * R) && hash(Math.floor(a / (Math.PI * 2) * 22 + 22), i >> 1) > 0.4) k--;   // ydinsäteet
    if (L.halki) for (let h = 0; h < L.halki; h++) { const b = h * 1.31 + hash(h, 496) * 0.6, e = Math.atan2(Math.sin(a - b), Math.cos(a - b)); if (Math.abs(e) * q * R < 0.6 && q > 0.12 && q < 0.5 + hash(h, 495) * 0.4) k = -1; }
    put(x, y, q * R < 1 ? C[0] : k < 0 ? [66, 48, 34] : C[k]);
  } };
}
// Pitkittäinen syy: sälöt ja repeytynyt puu
const syyt = (L) => (put) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
  const p = Math.floor(y / 64 + hash(x, 494)), t = hash(x * 3 + p % 2, 493), u = (y + Math.floor(hash(x, 492) * 64)) % 64;
  put(x, y, L.pinta[u < 3 ? 0 : t < 0.2 ? 0 : t < 0.5 ? 1 : t < 0.82 ? 2 : 3]);
} };
const tee = (avain, w, h, f) => { if (!aineet.has(avain)) { const m = kartta(w, h, f); m.vertexColors = true; m.map.wrapS = m.map.wrapT = w === h ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; aineet.set(avain, m); } return aineet.get(avain); };
// [syyt, poikkileikkaus]: kuvan koko rungon paksuuden mukaan, jotta pikseli on aina samankokoinen
export function sisapuu(tyyppi, r) { const l = laji(tyyppi), n = Math.max(16, Math.min(112, Math.round(r / OSA * TIHEYS / 8) * 8)); return [tee(l + 's', 32, 64, syyt(LAJIT[l])), tee(l + n, n, n, poikki(n, LAJIT[l]))]; }
