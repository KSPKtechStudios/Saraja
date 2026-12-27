// Uuden biomin merkki (ohje 553): pyöreä pikselimaisema ja biomin nimi. 1 pikseli = yksi taidepikseli, valo ylhäältä vasemmalta.
import { hash } from './axe.js';
import { BIOME, BIOME_NAMES } from './terrain.js';
const N = 64, C = N / 2, R = 31;
const SAVYT = {   // taivas ylhäältä alas, kaukainen metsä, maa (vaalea, keski, tumma)
  lehto: { taivas: ['#7fa9bd', '#9bbfc6', '#bcd3c9', '#d9e2c6'], kauko: ['#8fae86', '#6f9468'], maa: ['#8fae4c', '#6f913c', '#4f6f30'] },
  havu: { taivas: ['#5f8798', '#7ea2a8', '#a3bcb4', '#c9d0b6'], kauko: ['#6f8f82', '#4c6f61'], maa: ['#6c7d3c', '#526531', '#3a4a27'] },
  aarni: { taivas: ['#1d2f2b', '#29443a', '#3d5f49', '#5c7d57'], kauko: ['#2f4c3e', '#223a31'], maa: ['#4c6433', '#35492a', '#213022'] },
  suo: { taivas: ['#8aa4ab', '#b3bfb1', '#dccfa4', '#eedba0'], kauko: ['#8d9880', '#6d7b66'], maa: ['#b3984a', '#8d7a3b', '#655a30'] },
  vaara: { taivas: ['#6a93ad', '#8db0be', '#b4c9c8', '#d6dccb'], kauko: ['#86a0a4', '#66858a'], maa: ['#7b8a4a', '#5c6e3b', '#43532f'] },
};
const h = (a, b = 0) => hash(a, b);

function maisema(put, k) {
  const S = SAVYT[k], alue = (x0, x1, y, c) => { for (let x = Math.round(x0); x <= Math.round(x1); x++) put(x, y, c); };
  for (let y = 0; y < N; y++) alue(0, N, y, S.taivas[Math.min(3, y / 11 | 0)]);
  const kuusi = (cx, y0, y1, w, [a, b, c]) => {   // y0 latva, y1 tyvi: kerrokset levenevät alaspäin
    const H = y1 - y0; for (let y = y0; y <= y1; y++) { const t = (y - y0) / H, krs = (t * H) % 5, l = Math.max(0, w * t * (0.62 + krs * 0.1)); for (let x = Math.round(cx - l); x <= Math.round(cx + l); x++) { const s = (x - cx) / (l + 0.6); put(x, y, krs > 3.9 && s > -0.3 ? c : s < -0.35 && h(x, y) > 0.3 ? a : s > 0.3 ? c : b); } }
    for (let y = y1 + 1; y < y1 + 4; y++) put(cx, y, '#3a2a1c');
  };
  const latvus = (cx, cy, rx, ry, [a, b, c]) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const d = Math.hypot(x / rx, y / ry) + (h(cx + x >> 1, cy + y >> 1) - 0.5) * 0.35; if (d > 0.95) continue; const v = x / rx + y / ry * 1.3 + (h(cx + x >> 1, (cy + y >> 1) + 30) - 0.5) * 0.9; put(cx + x, cy + y, v < -0.45 ? a : v < 0.4 ? b : c); } };
  const maa = (y0, f) => { for (let x = 0; x < N; x++) { const t = Math.round(y0 + f(x)); for (let y = t; y < N; y++) { const r = h(x >> 1, y); put(x, y, y === t ? S.maa[0] : y < t + 5 ? S.maa[r > 0.72 ? 0 : 1] : S.maa[r > 0.75 ? 1 : 2]); } } };
  const reunametsa = (y0, piikki) => { for (const j of [0, 1]) for (let x = 0; x < N; x++) { const p = piikki ? Math.abs((x + j * 3) % 6 - 3) * 1.4 : 0, t = Math.round(y0 + j * 4 + p + Math.sin(x * 0.25 + j * 2) * 1.6 - h(x >> 1, j) * 2); for (let y = t; y < N; y++) put(x, y, S.kauko[j]); } };
  if (k === 'lehto') {
    reunametsa(32, false); maa(46, (x) => Math.sin(x * 0.09) * 1.5);
    const L = ['#b9cf62', '#8fb347', '#67903a'];
    for (const [x, y0, w, ty] of [[14, 14, 2, 49], [47, 10, 3, 51], [31, 19, 2, 47]]) {
      latvus(x - 4, y0 + 7, 9, 8, L); latvus(x + 6, y0 + 5, 8, 9, L);
      for (let y = y0 + 4; y <= ty; y++) for (let i = 0; i < w; i++) put(x + i, y, h(x + 7, y >> 1) > 0.62 && (w < 3 ? i === (y >> 1) % 2 : i !== (y >> 1) % 3) && y % 2 ? '#3b3831' : i === 0 ? '#f4f0e2' : i === w - 1 ? '#b7b5a6' : '#dcd9ca');
      latvus(x, y0, 9, 7, L); latvus(x - 7, y0 + 14, 5, 3, L); latvus(x + 8, y0 + 15, 5, 3, L);
    }
    for (let i = 0; i < 18; i++) put(4 + h(i, 5) * 56 | 0, 50 + h(i, 6) * 9 | 0, i % 3 ? '#f2ead0' : '#e2b84a');
  } else if (k === 'havu') {
    reunametsa(28, true); maa(48, (x) => Math.sin(x * 0.08 + 1) * 1.5);
    const V = ['#5f8a4f', '#3f6a40', '#274a33'], T = ['#4f7a4a', '#34593a', '#213f2d'];
    kuusi(24, 18, 46, 8, T); kuusi(42, 16, 47, 8, T); kuusi(12, 11, 49, 10, V); kuusi(53, 9, 50, 10, V); kuusi(33, 22, 51, 9, V);
  } else if (k === 'aarni') {
    reunametsa(26, true);
    for (let y = 0; y < 50; y++) for (const [a, w] of [[30, 5], [43, 3]]) for (let i = 0; i < w; i++) put(a - (y * 0.35 | 0) + i + 8, y, y < 22 ? '#6f8f62' : '#5a7a55');   // valonsäteet
    maa(47, (x) => Math.sin(x * 0.12) * 2);
    for (const [x, w] of [[9, 9], [48, 11], [29, 6]]) {   // valtavat vanhat rungot, juuret levenevät
      const ty = w === 6 ? 49 : 53; for (let y = 0; y <= ty; y++) { const j = Math.max(0, y - ty + 6), lv = w / 2 + j * j * 0.09; for (let i = Math.round(x - lv); i <= Math.round(x + lv); i++) { const s = (i - x) / lv, u = h(i, (y >> 2) + x); put(i, y, s < -0.55 ? '#8b7a5c' : u > 0.72 ? '#33271d' : s > 0.45 ? '#3b2d21' : u < 0.2 && y > 30 ? '#5f7a3a' : '#5d4a35'); } }
    }
    for (const [x, y, l] of [[3, 14, 7], [15, 10, 9], [19, 17, 5], [40, 12, 8], [56, 16, 9], [36, 21, 5], [24, 12, 6]]) { alue(x - 3, x + 3, y, '#2c4030'); for (let i = -3; i <= 3; i++) for (let j = 1; j < l * (0.4 + h(i, x) * 0.7); j++) if ((i + x) % 2) put(x + i, y + j, j < 3 ? '#8fa27a' : '#6d8464'); }   // naava
    for (let x = 14; x < 44; x++) for (let y = 0; y < 6; y++) put(x, 51 + y - (x > 30 ? 1 : 0), y === 0 ? '#88a04a' : y === 1 ? '#5f7a3a' : y < 5 ? (h(x >> 2, y) > 0.6 ? '#4a3a29' : '#5d4a35') : '#2b2118');   // sammaloitunut maapuu
  } else if (k === 'suo') {
    reunametsa(33, true); maa(39, (x) => Math.sin(x * 0.15) * 0.8);
    for (const [x, y, rx, ry] of [[20, 47, 15, 2], [47, 53, 14, 3], [12, 57, 9, 2], [50, 43, 8, 1]]) for (let j = -ry; j <= ry; j++) { const l = rx * Math.sqrt(1 - (j / (ry + 0.6)) ** 2); alue(x - l, x + l, y + j, j === -ry ? '#4d4a2e' : j < 0 ? '#c9cbb0' : '#8fa3a0'); }   // rimmet
    for (const [x, y0, ty] of [[14, 20, 43], [45, 15, 47], [56, 27, 41], [32, 28, 42]]) {   // kitukasvuiset männyt
      for (let y = y0; y <= ty; y++) { const m = Math.round(Math.sin((y - y0) * 0.22 + x) * 1.2); put(x + m, y, '#8a6a4a'); put(x + m + 1, y, '#4e3b2a'); }
      const K = ['#8a9a4e', '#62763c', '#43562f']; latvus(x, y0, 5, 3, K); latvus(x - 4, y0 + 6, 4, 2, K); latvus(x + 4, y0 + 9, 4, 2, K);
    }
    for (let i = 0; i < 16; i++) { const x = 3 + h(i, 8) * 57 | 0, y = 46 + h(i, 9) * 12 | 0; put(x, y, '#fbf6e6'); put(x + 1, y, '#e4dcc6'); put(x, y + 1, '#d8d2b8'); put(x, y + 2, '#7d7238'); put(x, y + 3, '#7d7238'); }   // tupasvilla
  } else {
    reunametsa(36, true);
    const huippu = (x) => 21 + ((x - 35) / 29) ** 2 * 20 + Math.max(0, x - 48) * 0.9 + (h(x >> 2, 3) - 0.5) * 2.4;   // pyöreälakinen vaara, etelässä jyrkänne
    const M = ['#4f7a4a', '#34593a', '#213f2d']; for (const [x, t] of [[14, 9], [20, 10], [27, 11], [33, 10], [40, 11], [46, 9]]) kuusi(x, Math.round(huippu(x)) - t, Math.round(huippu(x)) + 1, 4, M);
    for (let x = 0; x < N; x++) { const t = Math.round(huippu(x)); for (let y = t; y < N; y++) { const s = h(x + y >> 2, y - x >> 3), v = x < 38 - (y - 14) * 0.15; put(x, y, y < t + 2 + (s > 0.5 ? 1 : 0) ? S.maa[v ? 0 : 1] : y === t + 3 && v ? '#d5d3c4' : v ? (s > 0.7 ? '#8f918a' : s < 0.18 ? '#c3c1b2' : '#a9a99e') : s > 0.65 ? '#4d5355' : '#666c6b'); } }
    maa(47, (x) => Math.sin(x * 0.1 + 2) * 2 - Math.max(0, 6 - Math.abs(x - 14) * 0.4));
    const V = ['#5f8a4f', '#3f6a40', '#274a33']; kuusi(9, 26, 46, 6, V); kuusi(18, 31, 47, 5, V); kuusi(55, 27, 49, 6, V); kuusi(46, 35, 49, 4, V);
    for (const [x, y, r] of [[30, 54, 5], [39, 51, 3]]) for (let j = -r; j <= 0; j++) for (let i = -r; i <= r; i++) if (Math.hypot(i, j * 1.5) <= r) put(x + i, y + j, i + j * 1.5 < -r * 0.5 ? '#c3c1b2' : i > r * 0.35 ? '#666c6b' : '#a09f94');
  }
}
export const biominKuva = (b) => {
  const k = { [BIOME.LEHTO]: 'lehto', [BIOME.HAVU]: 'havu', [BIOME.AARNI]: 'aarni', [BIOME.SUO]: 'suo' }[b] || 'vaara', c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  maisema((x, y, v) => { const d = Math.hypot(x + 0.5 - C, y + 0.5 - C); if (d > R) return; g.fillStyle = d > R - 1.3 ? '#17130f' : v; g.fillRect(x, y, 1, 1); }, k); return c;
};

/** Näyttää merkin ruudun yläosassa muutaman sekunnin. */
export class Biomimerkki {
  constructor() {
    const e = this.el = document.createElement('div'); e.id = 'biomi'; e.className = 'vp hidden'; e.innerHTML = '<div class="kuva"></div><div class="nauha"><p>Uusi biomi löydetty</p><b></b></div>'; document.body.append(e);
  }
  get esilla() { return !this.el.classList.contains('hidden'); }
  nayta(b) {
    const e = this.el; clearTimeout(this.t); e.querySelector('.kuva').replaceChildren(biominKuva(b)); e.querySelector('b').textContent = BIOME_NAMES[b];
    e.classList.remove('hidden', 'pois', 'in'); void e.offsetWidth; e.classList.add('in');
    this.t = setTimeout(() => { e.classList.add('pois'); this.t = setTimeout(() => this.piilota(), 900); }, 5200);
  }
  piilota() { clearTimeout(this.t); this.el.classList.add('hidden'); this.el.classList.remove('in', 'pois'); }
}
