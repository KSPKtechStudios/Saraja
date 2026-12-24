// Laveri: riukukehikko, lankut ja päällä kerros olkia. Tyyny on kahdesta kohdasta sidottu olkikimppu.
import { hash } from './axe.js';
import { flatGeo } from './axe.js';
import { kartta, puuaine, palkki, riuku, verkko } from './puutavara.js';
let _g = null;
function geo() {
  const T = [];
  for (const [x, z, h] of [[-0.93, -0.43, 0.6], [-0.93, 0.43, 0.63], [0.93, -0.43, 0.43], [0.93, 0.43, 0.41]]) riuku(T, [[[x, -0.05, z], 0.05], [[x + 0.008, h * 0.5, z], 0.054], [[x, h, z], 0.045]], 6, 'k0', x * 20 + 30);
  for (const s of [-1, 1]) { riuku(T, [[[-0.99, 0.235, s * 0.43], 0.036], [[0, 0.228, s * 0.435], 0.042], [[0.99, 0.235, s * 0.43], 0.036]], 6, 'b1', s * 6 + 8); riuku(T, [[[s * 0.93, 0.225, -0.5], 0.036], [[s * 0.93, 0.225, 0.5], 0.036]], 6, 'k1', 30); }
  riuku(T, [[[-0.93, 0.54, -0.5], 0.03], [[-0.93, 0.545, 0.5], 0.03]], 6, 'k1', 50);   // päädyn poikkiriuku
  const z = [-0.42, -0.25, -0.09, 0.08, 0.25, 0.42]; for (let i = 0; i < 5; i++) { const h = hash(i, 240) * 0.03; palkki(T, [-0.9 - h, 0.262, z[i] + 0.004], [0.89 + h * 0.7, 0.292, z[i + 1] - 0.004], 0, 'p' + i, i * 7); }
  // oljet: matala, reunoilta oheneva kasa
  const nx = 9, nz = 5, X = (i, j) => -0.85 + 1.7 * i / (nx - 1) + (hash(i * 3 + j, 241) - 0.5) * (j === 0 || j === nz - 1 || !i || i === nx - 1 ? 0.07 : 0.1), Z = (i, j) => -0.37 + 0.74 * j / (nz - 1) + (hash(i + j * 11, 242) - 0.5) * 0.07;
  const p = Array.from({ length: nz }, (_, j) => Array.from({ length: nx }, (_, i) => { const r = !i || i === nx - 1 || j === 0 || j === nz - 1; return [X(i, j), r ? 0.288 : 0.375 + hash(i * 5 + j, 243) * 0.055, Z(i, j)]; }));
  const uv = (q) => ({ p: q, uv: [(6 + (q[0] + 0.9) * 62) / 128, 1 - (166 + (q[2] + 0.41) * 70) / 256] });
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const [a, b, c, d] = [p[j][i], p[j + 1][i], p[j + 1][i + 1], p[j][i + 1]].map(uv); T.push(...((i + j) % 2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]])); }
  for (let k = 0; k < 16; k++) {   // reunan yli törröttävät korret
    const h = (q) => hash(k * 7 + q, 244), s = k % 2 ? 1 : -1, x = -0.8 + k * 0.107, y = 0.3, A = uv([x, y + 0.012, s * 0.33]), B = uv([x + 0.02, y, s * 0.33]), C = uv([x + (h(1) - 0.5) * 0.2, y - 0.03 - h(2) * 0.05, s * (0.45 + h(3) * 0.06)]); T.push([A, B, C], [A, C, B]);
  }
  riuku(T, [[[-0.68, 0.45, -0.33], 0.06], [[-0.67, 0.455, -0.2], 0.085], [[-0.67, 0.455, -0.12], 0.07], [[-0.67, 0.46, 0], 0.092], [[-0.67, 0.455, 0.12], 0.07], [[-0.67, 0.455, 0.2], 0.085], [[-0.68, 0.45, 0.33], 0.06]], 7, 'olki', 10, true);
  for (const s of [-1, 1]) riuku(T, [[[-0.67, 0.455, s * 0.12 - 0.014], 0.08], [[-0.67, 0.455, s * 0.12 + 0.014], 0.08]], 7, 'vitsas', 60);
  return T;
}
// poron talja jalkopäässä: harmaanruskea selkä, vaaleat laidat, roikkuu laidan yli
const KARVA = [[62, 52, 46], [86, 74, 66], [112, 99, 89], [144, 131, 118], [184, 172, 156], [214, 204, 188]];
function karva(put) {
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const d = Math.abs(y - 32) / 32, r = Math.floor(y / 5 + hash(x >> 1, 280) * 1.2), t = hash(x >> 1, 281 + r), k = Math.floor(0.7 + d * d * 4.4 + (t - 0.5) * 1.2) - ((y + Math.floor(hash(x >> 1, 280) * 6)) % 5 === 0 ? 1 : 0);
    put(x, y, KARVA[Math.max(0, Math.min(5, k))]);
  }
}
function talja() {
  const zs = [-0.54, -0.5, -0.36, -0.12, 0.14, 0.36, 0.5, 0.54], ys = [0.14, 0.315, 0.42, 0.455, 0.455, 0.42, 0.315, 0.12], T = [];
  const A = [-0.02, 0.08, 0.02, -0.03, 0, 0.05, 0.1, 0.02], B = [0.62, 0.74, 0.68, 0.72, 0.75, 0.7, 0.76, 0.6], n = 4;   // epätasaiset reunat
  const p = zs.map((z, j) => Array.from({ length: n + 1 }, (_, i) => { const s = i / n, x = A[j] + (B[j] - A[j]) * s; return { p: [x, ys[j] + (i && i < n ? 0.012 + hash(i + j * 5, 282) * 0.018 : -0.012), z], uv: [s * 0.98 + 0.01, 0.01 + j / 7 * 0.98] }; }));
  for (let j = 0; j < 7; j++) for (let i = 0; i < n; i++) { const [a, b, c, d] = [p[j][i], p[j + 1][i], p[j + 1][i + 1], p[j][i + 1]]; T.push(...((i + j) % 2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]])); }
  const y = (q) => ({ p: [q.p[0], q.p[1] - 0.02, q.p[2]], uv: q.uv }), syrja = (a, b) => T.push([a, y(a), y(b)], [a, y(b), b]);
  for (let j = 0; j < 7; j++) { syrja(p[j + 1][0], p[j][0]); syrja(p[j][n], p[j + 1][n]); T.push([y(p[j][0]), y(p[j][n]), y(p[j + 1][n])], [y(p[j][0]), y(p[j + 1][n]), y(p[j + 1][0])]); }
  for (let i = 0; i < n; i++) { syrja(p[0][i], p[0][i + 1]); syrja(p[7][i + 1], p[7][i]); }
  return T;
}
let _t = null, _k = null;
export function makeLaveri() {
  const m = verkko(_g || geo(), puuaine('leppa'), 'laveri', [[-0.98, 0, -0.48, -0.88, 0.62, -0.38], [-0.98, 0, 0.38, -0.88, 0.62, 0.48], [0.88, 0, -0.48, 0.98, 0.43, -0.38], [0.88, 0, 0.38, 0.98, 0.43, 0.48], [-0.98, 0.2, -0.47, 0.98, 0.29, 0.47], [-0.85, 0.29, -0.37, 0.85, 0.42, 0.37]]);
  _g = m.geometry; _t ||= flatGeo(talja()); return [m, verkko(_t, (_k ||= kartta(64, 64, karva)), 'talja')];
}
