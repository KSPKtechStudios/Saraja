// Pelaajan pää: kalju, sileäksi ajeltu perusmalli, johon tukka (hiukset.js) ja parta (parrat.js) kiinnitetään erikseen.
// Muoto lasketaan yhdestä pintafunktiosta sade(kulma, korkeus), joten hiusten ja parran kiehkurat osaavat seurata samaa pintaa.
// Mitat ovat metrejä mallin sidonta-asennossa: x hahmon vasemmalle, y ylös, kasvot +z. Kulma 0 = nenä, positiivinen = vasen korva.
import * as THREE from 'three';

export const Z0 = 0.02, HUIPPU = 1.857;
const D = Math.PI / 180, { abs, sin, cos, exp, sqrt, min, max, PI } = Math;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const g = (d, w) => exp(-(d / w) * (d / w));
export const hash = (a, b = 0, c = 0) => { const s = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
// murtoviiva pehmein mutkin: [[x, a, b..], ..] kasvavassa järjestyksessä
export function kayra(T, x, k = 1) {
  if (x <= T[0][0]) return T[0][k];
  for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const t = (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return mix(T[i - 1][k], T[i][k], t); }
  return T[T.length - 1][k];
}

// Poikkileikkaus korkeudella y: säde eteen, sivulle ja taakse (mm akselista z = 2 cm)
const KALLO = [[1.590, 91, 58, 82], [1.605, 93, 62, 83], [1.620, 94.5, 67, 85], [1.640, 96, 72.5, 89], [1.660, 96, 76.5, 95], [1.680, 95, 78.5, 101], [1.700, 94, 79.5, 107],
  [1.720, 94, 80.5, 112], [1.740, 96, 82, 114.5], [1.760, 96, 82.5, 114], [1.780, 95, 81.5, 109.5], [1.800, 92, 78.5, 103]];
const KAULA = [[1.540, 55, 86, 104], [1.560, 56, 78, 97], [1.575, 56, 69, 90], [1.590, 55, 64, 85], [1.610, 55, 62, 83], [1.640, 56, 62, 86]];
// leukalinja: kasvojen alareunan korkeus kulman mukaan
const LEUKA = [[0, 1.5985], [22, 1.5995], [42, 1.604], [62, 1.6105], [80, 1.619], [95, 1.631], [108, 1.640], [125, 1.634], [150, 1.622], [180, 1.618]];
export const leuka = (th) => kayra(LEUKA, abs(th) / D);
const soikio = (th, f, s, b, n) => { const c = cos(th), q = abs(sin(th)); return (abs(c / (c > 0 ? f : b)) ** n + (q / s) ** n) ** (-1 / n); };

const NENA = [[1660, 0], [1664.5, 2], [1669, 19], [1676, 24], [1684, 21], [1696, 15.5], [1708, 10.5], [1718, 7], [1728, 4], [1738, 1], [1744, 0]];
const NENAW = [[1664, 13], [1672, 11.5], [1684, 9], [1700, 7.5], [1730, 7]];
// kasvojen muodot (mm) peruspinnan päälle
function kasvot(th, y, r0) {
  const A = abs(th) / D; if (A > 100 || y > 1.78) return 0;
  const x = abs(r0 * sin(th)), Y = y * 1000;
  let d = 0;
  d += kayra(NENA, Y) * exp(-((x / kayra(NENAW, Y)) ** 2.2));
  d -= 13 * g(x - 31, 14.5) * g(Y - 1719, 9.5);                           // silmäkuoppa
  d += (4.6 - 1.8 * g(x, 10)) * g(Y - 1739, 6.5) * ss(62, 46, x);           // kulmakaari
  d += 4.2 * g(A - 42, 14) * g(Y - 1698, 11);                              // poskipää
  d -= 4.2 * g(A - 50, 15) * g(Y - 1660, 17);                              // posken kuoppa
  d -= 2.2 * g(A - 64, 10) * g(Y - 1744, 14);                              // ohimo
  d += 3.0 * g(x, 27) * g(Y - 1642, 16);
  d += 3.2 * g(x, 17) * g(Y - 1645.5, 4.4);                                // ylähuuli
  d -= 3.4 * g(x, 21) * g(Y - 1638.5, 2.6);                                // suun viiva
  d += 3.8 * g(x, 15) * g(Y - 1632, 4.2);                                  // alahuuli
  d -= 3.0 * g(x, 15) * g(Y - 1622, 4.5);
  d += 6.5 * g(x, 21) * g(Y - 1609, 8);                                    // leuan kärki
  d += 4.4 * g(A - 84, 15) * g(Y - 1636, 14);                              // leukakulma
  return d;
}
const YLA = 1.80;
export function sade(th, y) {
  const n = 2.12;
  if (y > YLA) { const t = min(1, (y - YLA) / (HUIPPU - YLA)); return soikio(th, 92, 78.5, 103, n) * max(0, 1 - t * t) ** 0.56 / 1000; }
  const yj = leuka(th), k = ss(yj - mix(0.012, 0.055, ss(92, 130, abs(th) / D)), yj, y);
  let r = 0;
  if (k > 0) { const s = soikio(th, kayra(KALLO, y), kayra(KALLO, y, 2), kayra(KALLO, y, 3), n); r += k * (s + kasvot(th, max(y, yj), s)); }
  if (k < 1) r += (1 - k) * soikio(th, kayra(KAULA, y), kayra(KAULA, y, 2), kayra(KAULA, y, 3), 2);
  return r / 1000;
}
export const piste = (th, y, out = [], ulos = 0) => { const r = sade(th, y) + ulos; out[0] = r * sin(th); out[1] = y; out[2] = Z0 + r * cos(th); return out; };

// Pinnan piste ja normaali suunnasta (atsimuutti, korkeuskulma asteina) kallon keskeltä katsottuna
const KY = 1.752;
export function suunta(az, el) {
  const a = az * D, e = el * D, dx = sin(a) * cos(e), dy = sin(e), dz = cos(a) * cos(e);
  let lo = 0.02, hi = 0.26;
  for (let i = 0; i < 22; i++) {
    const m = (lo + hi) / 2, x = dx * m, y = KY + dy * m, z = dz * m;
    if (y < HUIPPU && x * x + z * z < sade(Math.atan2(x, z), y) ** 2) lo = m; else hi = m;
  }
  return [dx * lo, KY + dy * lo, Z0 + dz * lo];
}

// ---------- Verkko ----------
const SAR = [0, 4.5, 9.5, 14.5, 20, 26.5, 34, 44, 56, 69, 82, 95, 109, 124, 142, 161, 180];
export const KULMAT = [...SAR.slice(1, -1).reverse().map((a) => -a), ...SAR].map((a) => a * D);   // -161 .. 180
KULMAT.unshift(-180 * D);
const YR = [1.849, 1.836, 1.819, 1.800, 1.782, 1.765, 1.752, 1.7435, 1.7365, 1.7285, 1.7195, 1.7105, 1.699, 1.687, 1.6765, 1.669, 1.6645, 1.655, 1.6465, 1.6425, 1.6385, 1.634, 1.629, 1.621, 1.611, 1.603, 1.5985];
const SAUMA = 2, LJ = 1.66;
// rivin korkeus kulmassa: leuan seutu seuraa leukalinjaa, kaksi alinta riviä ovat kaulaa
const rivi = (i, th) => {
  const yj = leuka(th);
  if (i === YR.length) return yj - 0.012;
  if (i === YR.length + 1) return mix(1.572, 1.598, ss(20, 110, abs(th) / D));
  const y = YR[i]; return y >= LJ ? y : yj + (y - 1.5985) * (LJ - yj) / (LJ - 1.5985);
};
const NR = YR.length + 2;

// Tekstuuri: 2,5 mm pikseli kuten vartalossa. Sivut kiertävät lieriönä, päälaki ylhäältä, korva ja silmä omissa lohkoissaan.
export const TEX = 256, PX = 0.0025;
const SIVU = { x: 2, y: 2, w: 222 }, LAKI = { x: 2, y: 152, w: 78 }, KORVA = { x: 90, y: 152, w: 18, h: 28 }, SILMA = { x: 116, y: 152, w: 16 }, LUOMI = { x: 140, y: 152, w: 16, h: 12 };
const VR = []; { let v = 0; for (let i = SAUMA; i < NR; i++) { VR[i] = v; v += (i + 1 < NR ? max(rivi(i, 0) - rivi(i + 1, 0), i >= YR.length - 1 ? 0.018 : 0) : 0) / PX; } SIVU.h = Math.ceil(v); }

export const SILMAX = 0.0305, SILMAY = 1.7195, SILMAZ = 0.088;
class Verkko {
  constructor() { this.P = []; this.N = []; this.U = []; this.J = []; this.W = []; this.F = []; }
  v(p, u, j, w) { this.P.push(p[0], p[1], p[2]); this.U.push(u[0] / TEX, u[1] / TEX); this.J.push(...j); this.W.push(...w); return this.P.length / 3 - 1; }
}
// Kaulan paino: ylhäällä pää, alhaalla kaula
export const luut = { spine: 4, neck: 5, head: 6, eyeL: 7, eyeR: 9, lidL: 13, lidR: 15 };
const paino = (y, th) => { const lo = mix(1.560, 1.590, ss(40, 120, abs(th) / D)), h = ss(lo, lo + 0.05, y); return [[luut.head, luut.neck, 0, 0], [h, 1 - h, 0, 0]]; };

/** @param kaula vartalon aukon reuna: [{p, n, j, w}] kiertojärjestyksessä (leikkaaPaa) */
export function teePaa(kaula) {
  const V = new Verkko(), M = KULMAT.length, id = [], p = [];
  for (let i = SAUMA; i < NR; i++) id[i] = KULMAT.map((th, k) => {
    const y = rivi(i, th); piste(th, y, p);
    return V.v(p, [SIVU.x + 0.5 + (k / 1, (th / PI + 1) / 2 * (SIVU.w - 1)), SIVU.y + 0.5 + VR[i]], ...paino(y, th));
  });
  const quad = (a, b, c, d) => V.F.push(a, b, c, a, c, d);
  for (let i = SAUMA; i + 1 < NR; i++) for (let k = 0; k + 1 < M; k++) quad(id[i][k], id[i + 1][k], id[i + 1][k + 1], id[i][k + 1]);
  // päälaki
  const lk = (q) => [LAKI.x + LAKI.w / 2 + q[0] / PX, LAKI.y + LAKI.w / 2 + 3 + (Z0 - q[2]) / PX], T = [];
  for (let i = 0; i <= SAUMA; i++) T[i] = KULMAT.map((th) => { piste(th, YR[i], p); return V.v(p, lk(p), [luut.head, 0, 0, 0], [1, 0, 0, 0]); });
  const h = [0, HUIPPU - 0.0005, Z0 - 0.004], hi = V.v(h, lk(h), [luut.head, 0, 0, 0], [1, 0, 0, 0]);
  for (let i = 0; i < SAUMA; i++) for (let k = 0; k + 1 < M; k++) quad(T[i][k], T[i + 1][k], T[i + 1][k + 1], T[i][k + 1]);
  for (let k = 0; k + 1 < M; k++) V.F.push(hi, T[0][k], T[0][k + 1]);
  // liitos vartalon kaula-aukkoon: kaksi rengasta kudotaan yhteen kulman mukaan
  const kiinni = V.P.length / 3, rengas = [];
  if (kaula?.length) {
    const L = kaula.map((q) => ({ ...q, a: Math.atan2(q.p[0], q.p[2] - 0.0) })).sort((a, b) => a.a - b.a), ala = id[NR - 1];
    const uvK = (a, y) => [SIVU.x + 0.5 + (a / PI + 1) / 2 * (SIVU.w - 1), SIVU.y + SIVU.h - 1 + clamp((1.58 - y) / PX, 0, 8)];
    const lisaa = (q, a) => { const i = V.v(q.p, uvK(a, q.p[1]), q.j, q.w); rengas.push([i, q.n]); return i; };
    const R = [lisaa(L[L.length - 1], L[L.length - 1].a - 2 * PI), ...L.map((q) => lisaa(q, q.a)), lisaa(L[0], L[0].a + 2 * PI)], ra = [L[L.length - 1].a - 2 * PI, ...L.map((q) => q.a), L[0].a + 2 * PI];
    let i = 0, k = 0;
    while (i < R.length - 1 || k < M - 1) {
      const da = i < R.length - 1 ? (ra[i] + ra[i + 1]) / 2 : 9, db = k < M - 1 ? (KULMAT[k] + KULMAT[k + 1]) / 2 : 9;
      if (db <= da && k < M - 1) { V.F.push(ala[k], R[i], ala[k + 1]); k++; } else { if (ra[i + 1] > -PI && ra[i] < PI) V.F.push(ala[k], R[i], R[i + 1]); i++; }
    }
  }
  korvat(V);
  silmat(V);
  return geometria(V, { sauma: true, rengas, kiinni });
}

// Korva: reuna, kuppi ja takapuoli. (u taakse, v ylös, k irti päästä) yksikköinä 36 mm x 62 mm x 13 mm
const REUNA = [[0.02, 0.60, 0], [0.12, 0.84, 0.35], [0.38, 0.98, 0.75], [0.70, 0.95, 1], [0.94, 0.78, 1.1], [0.97, 0.55, 1.05], [0.80, 0.33, 0.9], [0.56, 0.13, 0.6], [0.32, 0.0, 0.35], [0.12, 0.10, 0.1], [0.05, 0.30, 0]];
function korvat(V) {
  for (const s of [1, -1]) {
    const th0 = 84 * D, uv = (u, v) => [KORVA.x + 0.5 + u * (KORVA.w - 1), KORVA.y + 0.5 + (1 - v) * (KORVA.h - 1)], H = [[luut.head, 0, 0, 0], [1, 0, 0, 0]];
    const P = (u, v, k) => { const y = 1.6835 + v * 0.062, z = 0.030 - u * 0.036, x = 0.0775 + k * 0.013; return [s * x, y, z]; };
    const n = REUNA.length, tri = (a, b, c) => s > 0 ? V.F.push(a, b, c) : V.F.push(a, c, b), c = [0.42, 0.46];
    const R = REUNA.map(([u, v, k]) => V.v(P(u, v, k), uv(u, v), ...H)), S = REUNA.map(([u, v, k]) => { const a = mix(c[0], u, 0.74), b = mix(c[1], v, 0.78); return V.v(P(a, b, k * 0.8 + 0.02), uv(a, b), ...H); });
    const K = REUNA.map(([u, v, k]) => { const a = mix(c[0], u, 0.46), b = mix(c[1], v, 0.5); return V.v(P(a, b, k * 0.35 - 0.05), uv(a, b), ...H); }), C = V.v(P(c[0] - 0.05, c[1], -0.05), uv(c[0] - 0.05, c[1]), ...H);
    const R2 = REUNA.map(([u, v, k]) => V.v(P(u, v, k), uv(0.86, 0.86), ...H)), B = REUNA.map(([u, v]) => { const a = mix(0.12, u, 0.5), b = mix(0.5, v, 0.72); return V.v(P(a, b, -0.35), uv(0.8, 0.86), ...H); });
    void th0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n;
      tri(R[i], S[i], S[j]); tri(R[i], S[j], R[j]); tri(S[i], K[i], K[j]); tri(S[i], K[j], S[j]); tri(K[i], C, K[j]);
      tri(R2[i], B[j], B[i]); tri(R2[i], R2[j], B[j]); }
  }
}

// Silmämuna, yläluomi (kääntyy silmäluomiluun mukana) ja alaluomi. Luomet ovat pallokuoria silmän sivuttaisakselin ympäri.
const luomiY = 14.5, luomiA = -21;
function silmat(V) {
  for (const s of [1, -1]) {
    const cx = s * SILMAX, L = s > 0 ? luut.eyeL : luut.eyeR, K = s > 0 ? luut.lidL : luut.lidR;
    const kuori = (r, a0, a1, na, f0, f1, nf, uv, b, py = 0) => {
      const I = [];
      for (let i = 0; i <= na; i++) { I[i] = []; for (let k = 0; k <= nf; k++) { const f = mix(f0, f1, k / nf) * D, a = mix(a0, a1, i / na) * D + py * sin(f) * s;
        const q = [cx + r * sin(f), SILMAY + r * cos(f) * sin(a), SILMAZ + r * cos(f) * cos(a)]; I[i][k] = V.v(q, uv(i / na, k / nf, q), [b, 0, 0, 0], [1, 0, 0, 0]); } }
      for (let i = 0; i < na; i++) for (let k = 0; k < nf; k++) V.F.push(I[i][k], I[i + 1][k + 1], I[i + 1][k], I[i][k], I[i][k + 1], I[i + 1][k + 1]);
    };
    kuori(0.0155, -48, 48, 6, -62, 62, 8, (a, b, q) => [SILMA.x + SILMA.w / 2 + (q[0] - cx) / 0.0021 * s, SILMA.y + SILMA.w / 2 - (q[1] - SILMAY) / 0.0021], L);
    kuori(0.0172, luomiY, 95, 4, -84, 84, 8, (a, b) => [LUOMI.x + 0.5 + b * (LUOMI.w - 1), LUOMI.y + 0.4 + a * (LUOMI.h - 1)], K, 0.07);
    kuori(0.0170, -80, luomiA, 3, -84, 84, 8, (a, b) => [LUOMI.x + 0.5 + b * (LUOMI.w - 1), LUOMI.y + 14.4 + (1 - a) * (LUOMI.h - 1)], luut.head, 0.05);
  }
}

// Geometria: normaalit lasketaan paikan mukaan yhteen, jotta tekstuurin saumat eivät näy
export function geometria(V, { sauma = false, rengas = [], taso = false } = {}) {
  const n = V.P.length / 3, N = new Float32Array(n * 3), key = new Map(), gid = new Int32Array(n), P = V.P;
  for (let i = 0; i < n; i++) { const k = sauma ? `${Math.round(P[i * 3] * 2e4)},${Math.round(P[i * 3 + 1] * 2e4)},${Math.round(P[i * 3 + 2] * 2e4)}` : i; let q = key.get(k); if (q == null) key.set(k, q = i); gid[i] = q; }
  const F = V.F;
  for (let t = 0; t < F.length; t += 3) {
    const a = F[t] * 3, b = F[t + 1] * 3, c = F[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const i of [F[t], F[t + 1], F[t + 2]]) { const q = gid[i] * 3; N[q] += x; N[q + 1] += y; N[q + 2] += z; }
  }
  for (let i = 0; i < n; i++) { const q = gid[i] * 3, l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1; if (gid[i] !== i) { N[i * 3] = N[q] / l; N[i * 3 + 1] = N[q + 1] / l; N[i * 3 + 2] = N[q + 2] / l; } }
  for (let i = 0; i < n; i++) if (gid[i] === i) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l; }
  for (const [i, q] of rengas) { N[i * 3] = q[0]; N[i * 3 + 1] = q[1]; N[i * 3 + 2] = q[2]; }
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(V.U, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(V.J, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(V.W, 4)); geo.setIndex(F);
  if (V.C) geo.setAttribute('color', new THREE.Float32BufferAttribute(V.C, 3));
  if (taso) { geo = geo.toNonIndexed(); geo.computeVertexNormals(); }
  return geo;
}

// Skannatun hahmon pää, korvat ja parta pois. Palauttaa vartalon ja kaula-aukon reunan. Tiedoston ensimmäiset 3200 kolmiota ovat ihoa ja
// vaatteita, loput vanha partakuori ja vanhat korvalehdet.
const RUNKO = 3200, RAJA = 1.56;
export function leikkaaPaa(geo) {
  const A = geo.attributes, P = A.position, I = geo.index, nid = new Map(), kay = [], F = [];
  const uusi = (i) => { let k = nid.get(i); if (k == null) { nid.set(i, k = kay.length); kay.push(i); } return k; };
  for (let t = 0; t < RUNKO * 3; t += 3) {
    const q = [I.getX(t), I.getX(t + 1), I.getX(t + 2)];
    if (q.some((i) => P.getY(i) > RAJA) && q.every((i) => abs(P.getX(i)) < 0.13)) continue;
    F.push(...q.map(uusi));
  }
  const ulos = new THREE.BufferGeometry();
  for (const n in A) { const a = A[n], s = a.itemSize, T = a.array.constructor, d = new T(kay.length * s); kay.forEach((i, k) => { for (let c = 0; c < s; c++) d[k * s + c] = a.array[i * s + c]; }); ulos.setAttribute(n, new THREE.BufferAttribute(d, s, a.normalized)); }
  ulos.setIndex(F);
  const key = (i) => `${Math.round(P.getX(i) * 1e5)},${Math.round(P.getY(i) * 1e5)},${Math.round(P.getZ(i) * 1e5)}`, E = new Map();
  for (let t = 0; t < F.length; t += 3) for (let c = 0; c < 3; c++) {
    const a = kay[F[t + c]], b = kay[F[t + (c + 1) % 3]], ka = key(a), kb = key(b), k = ka < kb ? ka + '|' + kb : kb + '|' + ka, e = E.get(k); if (e) e.n++; else E.set(k, { n: 1, a, b });
  }
  const reuna = new Map(), N = A.normal, S = A.skinIndex, W = A.skinWeight;
  for (const e of E.values()) if (e.n === 1) for (const i of [e.a, e.b]) if (P.getY(i) > 1.5 && abs(P.getX(i)) < 0.13) reuna.set(key(i), i);
  const kaula = [...reuna.values()].map((i) => ({ p: [P.getX(i), P.getY(i), P.getZ(i)], n: [N.getX(i), N.getY(i), N.getZ(i)], j: [0, 1, 2, 3].map((k) => S.getComponent(i, k)), w: [0, 1, 2, 3].map((k) => W.getComponent(i, k)) }));
  return { vartalo: ulos, kaula };
}

// Vartalon tekstuurin ihonvärinen pikseli
export const onIho = (r, gg, b) => r > 104 && r / gg > 1.22 && r / gg < 1.62 && gg / b > 1.12 && gg / b < 1.52;
// Vartalon kuvan korjaus: parran jäljet kaulalta pois, eri kulmista kuvatun ihon sävyerot tasaisiksi ja kantapään paljas kohta nahaksi.
// Palauttaa ihopikselit (maski) ja niiden keskisävyn, jotta ihon väri voidaan vaihtaa housuihin ja kenkiin koskematta.
export function siistiIho(geo, data, W, H) {
  const P = geo.attributes.position, U = geo.attributes.uv, I = geo.index, n = W * H, laji = new Uint8Array(n), maski = new Uint8Array(n);   // laji: 1 ylävartalo, 2 kaula, 3 housut, 4 jalkaterä, 5 venynyt
  const kolmiot = (ehto, arvo, vara) => {
    for (let t = 0; t < I.count; t += 3) {
      const q = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (!ehto(q.map((i) => P.getY(i)), q.map((i) => abs(P.getX(i))), q)) continue;
      const [a, b, c] = q.map((i) => [U.getX(i) * W, U.getY(i) * H]), d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]) || 1e-9, e = vara + 1.2 / Math.sqrt(abs(d) + 1);
      for (let y = Math.floor(min(a[1], b[1], c[1])) - 1; y <= max(a[1], b[1], c[1]) + 1; y++) for (let x = Math.floor(min(a[0], b[0], c[0])) - 1; x <= max(a[0], b[0], c[0]) + 1; x++) {
        const l = ((b[1] - c[1]) * (x + 0.5 - c[0]) + (c[0] - b[0]) * (y + 0.5 - c[1])) / d, m = ((c[1] - a[1]) * (x + 0.5 - c[0]) + (a[0] - c[0]) * (y + 0.5 - c[1])) / d;
        if (min(l, m, 1 - l - m) > -e) laji[((y % H) + H) % H * W + ((x % W) + W) % W] = arvo;
      }
    }
  };
  // olkapään reunoilla kuva on venynyt juoviksi: suhde = sivujen kuvatiheyksien ero
  const venynyt = (q) => { const t = [0, 1, 2].map((k) => { const i = q[k], j = q[(k + 1) % 3]; return Math.hypot((U.getX(i) - U.getX(j)) * W, (U.getY(i) - U.getY(j)) * H) / Math.hypot(P.getX(i) - P.getX(j), P.getY(i) - P.getY(j), P.getZ(i) - P.getZ(j)); }); return min(...t) < 110 && max(...t) > 1.8 * min(...t); };
  kolmiot((y) => max(...y) > 1.0, 1, 0.02); kolmiot((y, x, q) => min(...y) > 1.33 && max(...x) < 0.36 && venynyt(q), 5, 0.1); kolmiot((y, x) => min(...y) > 1.44 && max(...x) < 0.17, 2, 0.1); kolmiot((y) => max(...y) <= 1.0, 3, 0.02); kolmiot((y) => max(...y) < 0.24, 4, 0.02);
  const S = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const k = i * 4, on = onIho(data[k], data[k + 1], data[k + 2]);
    if (laji[i] === 4 && on) { const v = data[k] / 215; data[k] = 112 * v; data[k + 1] = 72 * v; data[k + 2] = 43 * v; continue; }
    if (laji[i] === 3 || !(laji[i] === 2 || laji[i] === 5 || (on && (laji[i] || data[k] > 160)))) continue;
    maski[i] = on && laji[i] !== 5 ? 1 : 2; if (maski[i] === 1) { for (let c = 0; c < 3; c++) S[c] += data[k + c]; S[3]++; }
  }
  const keski = S.slice(0, 3).map((v) => v / S[3]), R = 9, T = new Float32Array(n * 4), Q = new Float32Array(n * 4);   // paikallinen keskisävy vain ihopikseleistä
  for (let i = 0; i < n; i++) if (maski[i] === 1) { for (let c = 0; c < 3; c++) T[i * 4 + c] = data[i * 4 + c]; T[i * 4 + 3] = 1; }
  for (const [A, B, pit, lkm, vali] of [[T, Q, W, H, 1], [Q, T, H, W, W]]) for (let r = 0; r < lkm; r++) {
    const o = vali === 1 ? r * W : r, s = [0, 0, 0, 0], ota = (x, m) => { if (x >= 0 && x < pit) for (let c = 0; c < 4; c++) s[c] += m * A[(o + x * vali) * 4 + c]; };
    for (let x = 0; x < R; x++) ota(x, 1); for (let x = 0; x < pit; x++) { ota(x + R, 1); ota(x - R - 1, -1); for (let c = 0; c < 4; c++) B[(o + x * vali) * 4 + c] = s[c]; }
  }
  for (let i = 0; i < n; i++) if (maski[i]) for (let c = 0; c < 3; c++) {
    const k = i * 4, l = T[k + 3] > 0.5 ? T[k + c] / T[k + 3] : keski[c]; data[k + c] = keski[c] + (l - keski[c]) * 0.3 + (maski[i] === 1 ? data[k + c] - l : 0);
  }
  return { maski, keski };
}

// ---------- Maalaus ----------
// Hiusraja: hiusta on tämän korkeuden (mm) yläpuolella
const RAJAT = [[0, 1797], [14, 1798], [26, 1803], [36, 1803], [45, 1793], [53, 1778], [60, 1763], [64, 1748], [66, 1716], [78, 1713], [80.5, 1744], [87, 1753], [99, 1753], [107, 1745], [112, 1720], [117, 1692], [127, 1674], [146, 1663], [180, 1660]];
export const hiusraja = (A) => kayra(RAJAT, A) / 1000;
// Parta-alueen yläreuna: viikset, posket ja pulisonki
const PARTAY = [[0, 1662], [8, 1663], [15, 1664], [24, 1656], [34, 1657], [46, 1668], [58, 1682], [66, 1700], [70, 1716], [78, 1713], [84, 1684], [100, 1655], [112, 1640], [180, 1500]];
export const partaraja = (A) => kayra(PARTAY, A) / 1000;

const sek = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** @param o { iho:[r,g,b], tukka:[5 sävyä], parta:[5 sävyä], silma:[tumma, vaalea], siili: 0 kalju, 1 siili, 2 täysi hiuspohja, sanki: 0..1, partaPohja } arvot 0..1 (sRGB) */
const KOHDAT = [];
export function maalaa(o, data = new Uint8ClampedArray(TEX * TEX * 4)) {
  const S = o.iho, put = (x, y, c) => { const i = (y * TEX + x) * 4; data[i] = c[0] * 255; data[i + 1] = c[1] * 255; data[i + 2] = c[2] * 255; data[i + 3] = 255; };
  const puna = [min(1, S[0] * 1.02), S[1] * 0.86, S[2] * 0.84];
  for (let i = 0; i < TEX * TEX; i++) { data[i * 4] = S[0] * 255; data[i * 4 + 1] = S[1] * 255; data[i * 4 + 2] = S[2] * 255; data[i * 4 + 3] = 255; }
  const iho = (th, y) => {
    const A = abs(th) / D, r = soikio(th, 95, 79, 108, 2.12), x = A < 100 ? r * sin(abs(th)) : 200, Y = y * 1000;
    let v = 1, p = 0;
    if (A < 95) {
      v -= 0.13 * g(x - 31, 17) * g(Y - 1722, 9);
      v -= 0.09 * g(x - 15, 4) * ss(1668, 1680, Y) * ss(1722, 1708, Y);
      v += 0.05 * g(x, 5) * ss(1672, 1680, Y) * ss(1728, 1716, Y);
      v -= 0.09 * g(Y - 1621.5, 4) * g(x, 17);
      v -= 0.08 * g(x - mix(17, 30, clamp((1670 - Y) / 30, 0, 1)), 3.2) * ss(1636, 1644, Y) * ss(1676, 1668, Y);      // poskivako
      v += 0.04 * g(A - 40, 12) * g(Y - 1700, 8);
      v += 0.03 * g(x, 30) * g(Y - 1768, 16);
      v -= 0.05 * g(Y - 1708.5, 2) * g(x - 30, 12);                                                                   // silmänalus
      v -= 0.035 * (g(Y - 1766, 1.6) + g(Y - 1777, 1.6)) * ss(34, 22, x);                                               // otsarypyt
      v -= 0.06 * g(x - 5, 2) * g(Y - 1743, 5);
      p += 0.5 * g(x, 12) * g(Y - 1677, 7) + 0.42 * g(A - 34, 13) * g(Y - 1690, 9);
      const w = 23.5, hy = ss(w, w - 12, x);                                                                            // huulet
      if (x < w && Y > 1638.5 && Y < 1638.5 + 6 * hy - 1.5 * g(x, 3)) { p = 0.9; v = 0.92; }
      if (x < w - 2 && Y < 1638.5 && Y > 1638.5 - 9 * ss(w - 2, w - 13, x)) { p = 1.0; v = 1.0; }
      if (x < w && abs(Y - 1638.5 + (x > w - 3 ? 2.2 : 0)) < 1.4) { p = 1; v = 0.62; }
      if (abs(x - 8.5) < 3 && abs(Y - 1667) < 1.8) { p = 0.8; v = 0.6; }                                                // sieraimet
    }
    if (y < leuka(th) - 0.002) v -= 0.05;
    v = 1 + Math.round((v - 1) / 0.03) * 0.03 + (hash(Math.round(th * 35), Math.round(y / PX)) - 0.5) * 0.045 * ss(1.625, 1.585, y); p = Math.round(p * 9) / 9;
    const c = sek(S, puna, min(1.2, p)); return [c[0] * v, c[1] * v, c[2] * v];
  };
  const T = o.tukka, B = o.parta || T;
  // karvapinta: sänki tai siili ihon päällä, tai täysi hiuspohja kiehkuroiden alle
  const karva = (c, P, px, py, tila, reuna) => {
    if (tila === 2) return (px * 3 + Math.floor(py / 3) * 5) % 7 < 3 ? P[0] : P[1];
    const h = hash(px, Math.floor((py + (px % 2)) / 2)), k = tila === 1 ? (h < 0.22 ? 0.8 : h < 0.84 ? 0.87 : 0.94) : (h < 0.35 ? 0.2 : h < 0.8 ? 0.34 : 0.46);
    return sek(c, sek(P[0], P[1], 0.45), k * reuna);
  };
  const maali = (th, y, px, py) => {
    const A = abs(th) / D; let c = iho(th, y);
    const hr = max(hiusraja(A), o.pulis === 0 && A > 52 && A < 84 ? 1.752 : 0), er = (y - hr) / PX;
    if (o.siili && er > 0) {
      const tila = o.siili === 2 ? 2 : 1;   // 3 = sivut ajeltu: siili, ja päälaen kiehkurat ovat sen päällä
      return karva(c, T, px, py, tila, tila === 2 ? 1 : er < 1 ? 0.45 : er < 2 ? 0.8 : 1);
    }
    const pr = partaraja(A), ep = (pr - y) / PX, x = 95 * sin(abs(th)), Y = y * 1000, kurkku = kayra([[0, 1580], [40, 1583], [80, 1600], [104, 1628], [112, 1640]], A) / 1000;
    const huuli = x < 22 && Y > 1629.5 && Y < 1646 && A < 40;
    const alue = o.partaPohja === 'leuka' ? x < 27 && Y < 1634 : o.partaPohja === 'reuna' ? y < leuka(th) + 0.026 + 0.05 * ss(45, 75, A) : o.partaPohja === 'posket' ? A > 30 && !(A < 40 && Y > 1640) : true;
    if ((o.sanki || o.partaPohja) && alue && ep > 0 && y > kurkku && A < 112 && !huuli) c = karva(c, B, px, py, o.partaPohja ? 2 : 0, o.partaPohja ? 1 : min(1, 0.35 + ep * 0.2));
    // kulmakarvat: paksu sisäpää, kaari ja suippo ulkopää
    if (A < 45) { const t = (x - 10.5) / 43; if (t > 0 && t < 1) { const ky = 1732.5 + 8 * sin(PI * min(1, t * 0.82)) - 0.5 * t, pk = mix(9.2, 3.6, t * t); if (Y > ky - pk / 2 && Y < ky + pk / 2) c = Y < ky - pk / 2 + 2.6 ? T[0] : (px + py * 2) % 5 === 0 ? T[2] : T[1]; } }
    return c;
  };
  const eka = !KOHDAT.length; let n = 0;   // kuvapisteiden paikat päässä lasketaan vain kerran
  for (let py = 0; py < SIVU.h + 8; py++) for (let px = 0; px < SIVU.w; px++, n++) {
    if (eka) { const th = (px / (SIVU.w - 1) * 2 - 1) * PI; let i = SAUMA; while (i + 2 < NR && VR[i + 1] <= py) i++; const t = clamp((py - VR[i]) / (VR[i + 1] - VR[i]), 0, 1); KOHDAT.push([th, mix(rivi(i, th), rivi(i + 1, th), t)]); }
    put(SIVU.x + px, SIVU.y + py, maali(KOHDAT[n][0], KOHDAT[n][1], px, py));
  }
  for (let y = 0; y < SIVU.h + 8; y++) for (let x = 0; x < 2; x++) { for (const [a, b] of [[x, SIVU.x + SIVU.w - 2 + x], [SIVU.x + SIVU.w + x, SIVU.x + 1 + x]]) { const i = ((SIVU.y + y) * TEX + a) * 4, j = ((SIVU.y + y) * TEX + b) * 4; for (let c = 0; c < 4; c++) data[i + c] = data[j + c]; } }
  for (let py = 0; py < LAKI.w + 14; py++) for (let px = 0; px < LAKI.w; px++, n++) {
    if (eka) {
    const x = (px + 0.5 - LAKI.w / 2) * PX, z = Z0 - (py + 0.5 - LAKI.w / 2 - 3) * PX, th = Math.atan2(x, z - Z0), r = Math.hypot(x, z - Z0);
    let a = 1.80, b = HUIPPU; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (sade(th, m) > r) a = m; else b = m; }
    KOHDAT.push([th, a]); }
    put(LAKI.x + px, LAKI.y + py, maali(KOHDAT[n][0], KOHDAT[n][1], px + 7, py + 3));
  }
  // korva
  for (let py = 0; py < KORVA.h; py++) for (let px = 0; px < KORVA.w; px++) {
    const u = px / (KORVA.w - 1), v = 1 - py / (KORVA.h - 1), d = Math.hypot((u - 0.42) / 0.3, (v - 0.46) / 0.27);
    let f = 1.0, p = 0.35; if (d < 0.62) { f = 0.62; p = 0.6; } else if (d < 1.05) { f = 0.8; p = 0.6; } else if (d < 1.45 && v > 0.2) f = 0.94; if (v < 0.2) p = 0.55; if (u > 0.8 || v > 0.9) { f = 1.05; p = 0.45; }
    const c = sek(S, puna, p); put(KORVA.x + px, KORVA.y + py, [c[0] * f, c[1] * f, c[2] * f]);
  }
  // silmä: valkuainen, iiris, mustuainen ja valopiste
  const E = o.silma;
  for (let py = 0; py < SILMA.w; py++) for (let px = 0; px < SILMA.w; px++) {
    const x = px - 7.5, y = 7.5 - py, r = Math.hypot(x, y); let c = [0.83, 0.80, 0.75];
    if (abs(x) > 4.6) c = [0.72, 0.62, 0.57];
    if (r < 3.3) c = r > 2.4 ? E[0] : y > 0.8 ? E[0] : E[1];
    if (r < 1.5) c = [0.05, 0.05, 0.06];
    if (px === 8 && py === 6) c = [0.95, 0.94, 0.9];
    put(SILMA.x + px, SILMA.y + py, c);
  }
  // luomet: reunassa ripset, muuten ihoa
  for (let py = 0; py < LUOMI.h; py++) for (let px = 0; px < LUOMI.w; px++) {
    const f = py === 0 ? 0 : py === 1 ? 0.86 : py === 2 ? 0.9 : 0.84, c = sek(S, puna, 0.4);
    put(LUOMI.x + px, LUOMI.y + py, py === 0 ? [0.17, 0.11, 0.08] : [c[0] * f, c[1] * f, c[2] * f]);
    const f2 = py === 0 ? 0.74 : 0.93; put(LUOMI.x + px, LUOMI.y + 14 + py, [c[0] * f2, c[1] * f2, c[2] * f2]);
  }
  return data;
}
