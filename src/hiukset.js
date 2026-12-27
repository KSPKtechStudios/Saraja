// Pelaajan tukat ja parrat (ohje 507). Samaa rakennetta kuin mallin oma tukka (tools/pelaaja/tukka.py): suortuvat ovat vierekkäisiä
// sarakkeita, joista joka toinen on harja ja joka toinen ura, ja leikkuureuna on epätasainen. Muodot lasketaan pään pinnasta, joten ne
// istuvat myös, jos malli vaihtuu. Kaikki tukat ja parrat ovat yhtä verkkoa, joka vaihdetaan mallin tukan paikalle (ulkonako.js).
import * as THREE from 'three';

export const TUKAT = [['lyhyt', 'Puukolla leikattu'], ['repale', 'Takkuinen'], ['hartia', 'Hartioille'], ['pitka', 'Pitkä'], ['sidottu', 'Sidottu'], ['palmikko', 'Palmikko']];
export const SELKATUKAT = new Set(['pitka', 'sidottu', 'palmikko']);   // ulottuvat selkään
export const PARRAT = [['ei', 'Ei partaa'], ['katkottu', 'Puukolla leikattu'], ['taysi', 'Täysparta'], ['pitka', 'Pitkä parta'], ['haara', 'Kaksihaarainen'], ['palmikko', 'Palmikoitu']];

// Tukan kuva: ylinnä mallin oma 128 x 64, sen alla jatkuva suortuvapinta (LANKA..) ja alimpana nahkanauhan rivit (NAHKA..), joita ei värjätä
export const VIIKSET = [['ei', 'Ei viiksiä'], ['lyhyet', 'Lyhyet'], ['tuuheat', 'Tuuheat']];
export const KUVA_W = 128, KUVA_H = 160, LANKA = 64, LANKA_H = 64, NAHKA = 152;
const PX = 0.0048, KOL = 4;   // metriä kuvapistettä kohden ja sarakkeen leveys kuvapisteinä
const { sin, cos, PI, min, max, abs, hypot, floor, round, atan2 } = Math, D = PI / 180;
const clamp = (x, a, b) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (a, b = 0, c = 0) => { const s = sin(a * 127.1 + b * 311.7 + c * 74.7 + 1.3) * 43758.5453; return s - floor(s); }, h1 = (...a) => hash(...a) * 2 - 1;
const lisaa = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], ero = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], pit = (a) => hypot(a[0], a[1], a[2]);
const nor = (a) => { const l = pit(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, ris = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], pis = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], taul = (T, x) => { for (let i = 1; i < T.length; i++) if (x <= T[i][0] || i === T.length - 1) return mix(T[i - 1][1], T[i][1], clamp((x - T[i - 1][0]) / (T[i][0] - T[i - 1][0]), 0, 1)); };
const C = [0, 1.756, 0.012], suunta = (az, el) => [sin(az * D) * cos(el * D), sin(el * D), cos(az * D) * cos(el * D)];

export function maalaaKuva(g, P) {   // P = viisi sävyä tummasta vaaleaan
  const d = g.createImageData(KUVA_W, KUVA_H - LANKA);
  for (let y = 0; y < d.height; y++) for (let x = 0; x < KUVA_W; x++) {
    const yy = y % LANKA_H, u = abs(((x + 0.5) % 8) / 4 - 1), a = h1(floor((x + 0.01) / 2), floor(((yy + floor(hash(x >> 1, 3) * LANKA_H)) % LANKA_H) / 9), 1), b = h1(x, floor(((yy + floor(hash(x, 4) * LANKA_H)) % LANKA_H) / 6), 2);
    let c = P[clamp(round(2.2 - 0.95 * u * u + 0.55 * a + 0.5 * b), 0, 4)]; if (y >= NAHKA - LANKA) c = [[0x2a, 0x1a, 0x10], [0x4a, 0x30, 0x1c], [0x5e, 0x3f, 0x26]][(x + (y >> 1)) % 5 ? 1 + ((x >> 1) + y) % 2 : 0];
    const i = (y * KUVA_W + x) * 4; d.data[i] = c[0]; d.data[i + 1] = c[1]; d.data[i + 2] = c[2]; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, LANKA);
}

// Pään, kaulan ja hartioiden pinta säteillä mitattuna
class Pinta {
  constructor(geo) {
    const P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count, T = [];
    for (let i = 0; i < n; i += 3) { const t = [0, 1, 2].map((k) => { const q = I ? I.getX(i + k) : i + k; return [P.getX(q), P.getY(q), P.getZ(q)]; }); if (max(t[0][1], t[1][1], t[2][1]) > 1.3 && t.every((p) => abs(p[0]) < 0.3)) T.push([t[0], ero(t[1], t[0]), ero(t[2], t[0]), min(t[0][1], t[1][1], t[2][1]), max(t[0][1], t[1][1], t[2][1])]); }
    this.T = T; this.muisti = new Map();
  }
  sade(o, d, vaaka) {
    let r = 0;
    for (const [a, e1, e2, y0, y1] of this.T) { if (vaaka && (o[1] < y0 || o[1] > y1)) continue; const h = ris(d, e2), k = pis(e1, h); if (abs(k) < 1e-12) continue; const s = ero(o, a), u = pis(s, h) / k; if (u < 0 || u > 1) continue; const q = ris(s, e1), v = pis(d, q) / k; if (v < 0 || u + v > 1) continue; const t = pis(e2, q) / k; if (t > r) r = t; }
    return r;
  }
  // päälaki ja sivut pään keskeltä; korva jätetään pois tasoittamalla
  paa(d) { return this.sade(C, d) || 0.09; }
  // vaakasäde kulmassa A (astetta nenästä) korkeudella y, 2° ja 4 mm ruudukosta
  vaaka(A, y) {
    A = abs(A); const a = A / 2, b = y / 0.004, i = floor(a), j = floor(b), g = (p, q) => { const k = p * 4096 + q; let r = this.muisti.get(k); if (r === undefined) { r = this.sade([0, q * 0.004, C[2]], suunta(p * 2, 0), true); this.muisti.set(k, r); } return r; };
    return mix(mix(g(i, j), g(i + 1, j), a - i), mix(g(i, j + 1), g(i + 1, j + 1), a - i), b - j);
  }
}

class Verkko {
  constructor(pinta) { this.S = pinta; this.P = []; this.N = []; this.U = []; }
  kolmio(p, u, vihje) { let [a, b, c] = p, [x, y, z] = u; if (pis(ris(ero(b, a), ero(c, a)), vihje) < 0) { [b, c] = [c, b]; [y, z] = [z, y]; } this.P.push(...a, ...b, ...c); this.U.push(...x, ...y, ...z); }
  nelio(a, b, c, d, u, n) { this.kolmio([a, b, c], [u[0], u[1], u[2]], n); this.kolmio([a, c, d], [u[0], u[2], u[3]], n); }
  /** Lakana vierekkäisistä suortuvista. K = sarakkeet, joissa yhtä monta solmua { p, n }; v kulkee pituuden mukaan. */
  lakana(K, o = {}) {
    const m = K[0].length, V = K.map((k) => { const v = [0]; for (let i = 1; i < m; i++) v.push(v[i - 1] + pit(ero(k[i].p, k[i - 1].p)) / PX); return v; }), v0 = o.v0 || 0;
    for (let j = 0; j + 1 < K.length; j++) { const u0 = ((j + (o.u0 || 0)) * KOL) % KUVA_W, u1 = u0 + KOL; for (let i = 0; i + 1 < m; i++) {
      const A = K[j], B = K[j + 1], w = min(V[j][i], V[j + 1][i]) + v0, s = LANKA + (w % LANKA_H), f = (v) => s + min(v + v0 - w, 23), n = lisaa(lisaa(A[i].n, B[i].n), lisaa(A[i + 1].n, B[i + 1].n));
      this.nelio(A[i].p, A[i + 1].p, B[i + 1].p, B[i].p, [[u0, f(V[j][i])], [u0, f(V[j][i + 1])], [u1, f(V[j + 1][i + 1])], [u1, f(V[j + 1][i])]], n);
    } }
  }
  // Irtokiehkura: harjallinen, pohjallinen ja kapeneva. l ja h ovat leveys ja paksuus kohdassa 0-1.
  kiehkura(S, l, h, o = {}) {
    const m = S.length, R = [], u = o.nahka ? 0 : floor(hash(this.P.length, 2) * 14) * 8; let v = o.nahka ? NAHKA : LANKA + floor(hash(this.P.length, 5) * 20);
    for (let i = 0; i < m; i++) {
      const t = nor(ero(S[min(m - 1, i + 1)].p, S[max(0, i - 1)].p)), n = nor(lisaa(S[i].n, t, -pis(S[i].n, t))), s = ris(t, n), q = i / (m - 1), w = l(q) / 2, k = h(q), p = S[i].p; if (i) v += o.nahka ? 0 : min(20, pit(ero(p, S[i - 1].p)) / PX);
      R.push({ n, s, v, k: [lisaa(p, s, -w), lisaa(lisaa(p, s, -w * 0.4), n, k * 0.85), lisaa(lisaa(p, s, w * 0.4), n, k), lisaa(p, s, w), lisaa(p, n, -k * (o.pohja ?? 0.6))] });
    }
    const du = [0, 3, 5, 8, 8, 0]; for (let i = 0; i + 1 < m; i++) { const a = R[i], b = R[i + 1]; let va = a.v, vb = b.v; if (o.nahka) { va = NAHKA + 0.5; vb = NAHKA + 5; } else { const s = floor((va - LANKA) / LANKA_H) * LANKA_H; va -= s; vb -= s; }
      for (let c = 0; c < 5; c++) { const e = (c + 1) % 5, ul = [lisaa(a.n, a.s, -1.6), a.n, lisaa(a.n, a.s, 1.6), lisaa(lisaa([0, 0, 0], a.n, -1), a.s, 0.6), lisaa(lisaa([0, 0, 0], a.n, -1), a.s, -0.6)][c]; this.nelio(a.k[c], b.k[c], b.k[e], a.k[e], [[u + du[c], va], [u + du[c], vb], [u + du[c + 1], vb], [u + du[c + 1], va]], ul); } }
    for (const [r, k] of [[R[0], -1], [R[m - 1], 1]]) { const t = lisaa([0, 0, 0], nor(ero(R[m > 1 ? (k < 0 ? 1 : m - 1) : 0].k[4], R[k < 0 ? 0 : m - 2].k[4])), k), w = [[u, r.v], [u + 3, r.v], [u + 5, r.v], [u + 8, r.v], [u + 4, r.v]].map(([x, y]) => [x, o.nahka ? NAHKA + 1 : LANKA + ((y - LANKA) % LANKA_H)]); for (const [a, b, c] of [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) this.kolmio([r.k[a], r.k[b], r.k[c]], [w[a], w[b], w[c]], t); }
  }
  // Mallin tapaan 66 % sileää ja 34 % tahkon omaa normaalia. Ketjujen kohdalla paino siirtyy päästä ketjun luille (karvat.js):
  // jokainen piste saa kaksi lähintä ketjua ja kummastakin kaksi peräkkäistä luuta.
  valmis(ketjut) {
    const n = this.P.length / 3, P = this.P, k = new Map(), av = (i) => round(P[i * 3] * 2e4) + ',' + round(P[i * 3 + 1] * 2e4) + ',' + round(P[i * 3 + 2] * 2e4), F = [], N = new Float32Array(n * 3), W = new Float32Array(n * 4), J = new Uint16Array(n * 4), A = Array.from({ length: n }, (_, i) => av(i));
    for (let i = 0; i < n; i += 3) { const p = (q) => [P[q * 3], P[q * 3 + 1], P[q * 3 + 2]], f = ris(ero(p(i + 1), p(i)), ero(p(i + 2), p(i))); F.push(nor(f)); for (let c = 0; c < 3; c++) k.set(A[i + c], lisaa(k.get(A[i + c]) || [0, 0, 0], f)); }
    for (let i = 0; i < n; i++) {
      const f = F[floor(i / 3)], s = nor(k.get(A[i])), q = pis(s, f) > 0 ? nor(lisaa([s[0] * 0.66, s[1] * 0.66, s[2] * 0.66], f, 0.34)) : f; N.set(q, i * 3);
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], E = [];
      for (const K of ketjut) { const S = K.S; let k = 0; while (k < S.length - 2 && y < S[k + 1][1]) k++; const t = clamp((S[k][1] - y) / (S[k][1] - S[k + 1][1]), 0, 1), q = lerp3(S[k], S[k + 1], t); E.push([1 / ((x - q[0]) ** 2 + (z - q[2]) ** 2 + 2e-5) ** 2, K]); }
      E.sort((a, b) => b[0] - a[0]); const sum = (E[0]?.[0] || 1) + (E[1]?.[0] || 0), j4 = [0, 0, 0, 0], w4 = [E.length ? 0 : 1, 0, 0, 0];
      E.slice(0, 2).forEach(([w, K], e) => { const S = K.S, m = [S[0][1] + 0.022]; for (let k = 0; k + 1 < S.length; k++) m.push((S[k][1] + S[k + 1][1]) / 2); let k = 0; while (k < m.length - 2 && y < m[k + 1]) k++; const t = clamp((m[k] - y) / (m[k] - m[k + 1]), 0, 1), f = t * t * (3 - 2 * t), id = (q) => (q ? K.b0 + q : 0); j4[e * 2] = id(k); j4[e * 2 + 1] = id(k + 1); w4[e * 2] = w / sum * (1 - f); w4[e * 2 + 1] = w / sum * f; });
      J.set(j4, i * 4); W.set(w4, i * 4);
    }
    return { ketjut, P: new Float32Array(P), N, U: new Float32Array(this.U.map((x, i) => x / (i % 2 ? KUVA_H : KUVA_W))), J, W };
  }
}

// ---------- Tukat ----------
// tasavälein m + 1 solmua
function tasaa(S, m) {
  const L = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + pit(ero(S[i].p, S[i - 1].p))); const O = []; let i = 1;
  for (let k = 0; k <= m; k++) { const x = L[L.length - 1] * k / m; while (i < S.length - 1 && L[i] < x) i++; const f = clamp((x - L[i - 1]) / (L[i] - L[i - 1] || 1), 0, 1); O.push({ p: lerp3(S[i - 1].p, S[i].p, f), n: nor(lerp3(S[i - 1].n, S[i].n, f)) }); }
  return O;
}
const uraan = (S, k, alku = 1.6) => S.forEach((q, i) => { q.p = lisaa(q.p, q.n, k * min(1, i / (S.length - 1) * alku + 0.25)); });
/** Päätä pitkin kohdasta d0 kohtaan d1 ja siitä vapaasti alas korkeuteen y1 tai hartialle. A(t) = kulma putoamisen aikana, irti = etäisyys ihosta. */
function putoava(V, { d0, d1, kaari = 0.35, irti, alku = 0.006, A, y1, vetaa = 0.12, vali = 0.010 }) {
  const S = [], a1 = atan2(d1[0], d1[2]) / D, yl = nor([sin(a1 * D) * 0.6, 0.8, cos(a1 * D) * 0.6]); let R = 0, y = 0;
  for (let k = 0; k <= 9; k++) { const t = k / 9, d = nor(lisaa(lerp3(d0, d1, t), yl, kaari * sin(PI * t))), r = V.S.paa(d) + mix(alku, irti, ss(0, 0.7, t)), p = lisaa(C, d, r); S.push({ p, n: nor(lisaa(d, [0, 0.05, 0])) }); }
  const e = S[9].p; R = hypot(e[0], e[2] - C[2]); const R0 = R, y0 = y = e[1], sg = a1 < 0 ? -1 : 1;
  for (let i = 0; i < 60 && y > y1; i++) {
    y = max(y1, y - 0.012); const t = (y0 - y) / max(0.02, y0 - y1), a = A ? A(t) : a1, s = V.S.vaaka(a, y) + vali + 0.014 * ss(1.62, 1.54, y) * ss(95, 130, abs(a)); if (s > R + 0.026 && y < 1.62) break;   // osui hartiaan
    R += clamp(max(s, R0 - (y0 - y) * vetaa) - R, -0.004, 0.009); S.push({ p: [sin(abs(a) * D) * R * sg, y, C[2] + cos(a * D) * R], n: [sin(a * D), 0.12, cos(a * D)] });
  }
  return S;
}
// Sarakkeet harjaksi ja uraksi, leikkuureuna epätasaiseksi ja reunan alle taitettu paksuus
function suortuvat(V, n, polku, o = {}) {
  const K = []; for (let j = 0; j < n; j++) { const T = tasaa(polku(j, j / (n - 1), j % 2 === 1), o.rivit || 9); uraan(T, (j % 2 ? 0.0036 : -0.0030) * (o.kohouma || 1)); if (o.paksu !== 0) { const q = T[T.length - 1]; T.push({ p: lisaa(lisaa(q.p, q.n, -(o.paksu || 0.011)), [0, 0.008, 0]), n: lisaa([0, -1, 0], q.n, -0.4) }); } K.push(T); }
  if (o.etu) K.unshift(K[0].map((q, i) => ({ p: lisaa(lisaa(q.p, q.n, -(i < 2 ? 0.002 : 0.010)), [0, 0, -0.006 * min(1, i / 4)]), n: [q.n[0] * 0.2, 0, 1] })));
  V.lakana(K, o);
}
// Jakaus keskellä: kaksi kerrosta kummallekin puolelle. loppu(A) = latvan korkeus, kohti(A) = kulma, johon suortuva valuu
function jakaus(V, loppu, kohti, o = {}) {
  for (const s of [1, -1]) for (const kr of [0, 1]) {
    const n = kr ? 13 : 15; suortuvat(V, n, (j, u, harja) => {
      const kesk = u === 1, w = u + h1(j, s, kr) * 0.012 * (u > 0 && !kesk ? 1 : 0), a = mix(kr ? 63 : 58, 180, w), el = mix(16, -8, ss(60, 130, a)), f = mix(27, 118, w ** 0.75) * D, d0 = nor([kesk ? 0 : s * 0.035, sin(f), cos(f)]), a2 = kohti(a), jag = (harja ? -1 : 0.6) * mix(0.004, o.jag || 0.020, hash(j, kr, kesk ? 0 : s + 3));
      return putoava(V, { d0, d1: suunta(s * a, el), kaari: 0.32, irti: 0.013 + kr * 0.006, A: (t) => s * (mix(a, a2, ss(0, 1, t)) + h1(j, s) * 3 * t * (kesk ? 0 : 1)), y1: max(1.36, loppu(a) + jag + kr * (o.porras || 0.045)), vetaa: o.vetaa ?? 0.10 });
    }, { rivit: o.rivit || 9, etu: true, u0: kr * 7 + (s > 0 ? 3 : 0), v0: kr * 17 });
  }
}
// Taakse vedetty tukka solmukohtaan T (suunta pään keskeltä)
function koottu(V, T, irti = 0.010) {
  for (const s of [1, -1]) { const n = 19; suortuvat(V, n, (j, u, harja) => {
    const az = u < 0.32 ? mix(0, 52, u / 0.32) : u < 0.55 ? mix(52, 74, (u - 0.32) / 0.23) : mix(98, 172, (u - 0.55) / 0.45), el = u < 0.32 ? mix(23, 14, u / 0.32) : u < 0.55 ? mix(14, -5, (u - 0.32) / 0.23) : mix(-13, -36, (u - 0.55) / 0.45), d0 = suunta(az + h1(j, 3) * 1.5 * (u ? 1 : 0), el - 3 + (harja ? -1.8 : 1.6) + h1(j, 7) * 1.4), g = mix(0, 118, u ** 0.8) * D, keski = nor([sin(g), cos(g), mix(-0.1, -0.75, u)]), k = mix(1.5, 0.35, u ** 0.7), S = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14, d = lisaa(lisaa(lisaa([0, 0, 0], d0, (1 - t) ** 2), keski, 2 * t * (1 - t) * k), T, t * t), e = nor([max(0.0005, d[0]), d[1], d[2]]), r = V.S.paa(e) + irti * mix(0.35, 1, ss(0, 0.35, t)) + 0.004 * ss(0.7, 1, t), q = [e[0] * s, e[1], e[2]]; S.push({ p: lisaa(C, q, r), n: q }); }
    if (!u) S.forEach((q) => { q.p[0] = 0; }); return S;
  }, { rivit: 9, paksu: 0, kohouma: 0.75, u0: s > 0 ? 0 : 9 }); }
}
const catmull = (T, t) => { const n = T.length - 1, x = clamp(t, 0, 1) * n, i = min(n - 1, floor(x)), f = x - i, a = T[max(0, i - 1)], b = T[i], c = T[i + 1], d = T[min(n, i + 2)]; return b.map((q, k) => 0.5 * (2 * q + (c[k] - a[k]) * f + (2 * a[k] - 5 * q + 4 * c[k] - d[k]) * f * f + (3 * q - a[k] - 3 * c[k] + d[k]) * f * f * f)); };
function nauha(V, c, ax, r, l = 0.013) { ax = nor(ax); const e1 = nor(ris(ax, [0.02, 1, 0.3])), e2 = ris(ax, e1), S = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * 2 * PI, d = nor(lisaa(lisaa([0, 0, 0], e1, cos(a)), e2, sin(a))); S.push({ p: lisaa(c, d, r), n: d }); } V.kiehkura(S, () => l, () => 0.0035, { nahka: true }); }
// Kolmisäikeinen palmikko käyrää T pitkin: w = puolileveys, n = solmujen määrä, tupsu = nauhan alle jäävä latva
function palmikko(V, T, w, n, ulos, tupsu) {
  const lev = (t) => w * mix(1, 0.62, t), kehys = (t) => { const p = catmull(T, t), d = nor(ero(catmull(T, min(1, t + 0.02)), catmull(T, max(0, t - 0.02)))), u = nor(lisaa(ulos, d, -pis(ulos, d))); return [p, d, u, ris(d, u)]; };
  for (let i = 0; i < n; i++) { const t0 = i / n * 0.96, s = i % 2 ? 1 : -1, S = []; for (let k = 0; k <= 4; k++) { const q = k / 4, t = min(1, t0 + q * 2.1 / n), [p, , u, v] = kehys(t); S.push({ p: lisaa(lisaa(p, v, s * mix(0.80, -0.38, ss(0, 1, q)) * lev(t)), u, 0.002 + 0.006 * sin(PI * mix(0.15, 1, q))), n: nor(lisaa(u, v, s * mix(0.7, -0.3, q))) }); } V.kiehkura(S, (q) => lev(t0) * 1.15 * mix(0.65, 1.2, sin(PI * mix(0.18, 0.9, q))), () => lev(t0) * 0.55, { pohja: 0.9 }); }
  const [p, d, u, v] = kehys(1); nauha(V, lisaa(p, d, -0.004), d, lev(1) * 0.78, 0.012);
  for (const x of [-0.8, 0.8, 0]) V.kiehkura([0, 0.45, 1].map((t) => ({ p: lisaa(lisaa(lisaa(p, d, t * tupsu * (1 + x * 0.12)), v, x * lev(1) * 0.55 * (1 + t * 0.8)), u, 0.001), n: u })), (q) => lev(1) * mix(1.15, 0.25, q ** 2), () => lev(1) * 0.55, { pohja: 1 });
}
const SOLMU = suunta(180, -36);
const TUKKA = {
  // Takkuinen: valuu päälaelta joka suuntaan, otsalla kulmakarvoihin ja sivuilla korvien yli
  repale(V) {
    const pyorre = nor([0.10, 0.93, -0.36]);
    for (const kr of [0, 1]) { const n = kr ? 31 : 35, e = []; const pol = (j) => { const i = j % (n - 1), a0 = i / (n - 1) * 360 - 180 + h1(i, kr) * 3 * (i ? 1 : 0), A = abs(a0), harja = i % 2 === 1, etu = ss(75, 35, A), el = mix(mix(4, -8, ss(90, 150, A)), 30, etu), a = a0 + 9 * etu;
      const y1 = mix(taul([[0, 1.752], [45, 1.744], [62, 1.700], [80, 1.668], [110, 1.650], [180, 1.612]], A), 1.79, kr * 0.42) + (harja ? -1 : 0.8) * mix(0.004, 0.034, hash(i, kr, 9)) * (etu > 0.4 ? 0.5 : 1);
      return putoava(V, { d0: pyorre, d1: suunta(a, el), kaari: 0.25, irti: 0.012 + kr * 0.007 + 0.009 * hash(i, kr, 4), alku: 0.013 + kr * 0.005, A: (t) => a + (h1(i, 6, kr) * 13 + 7 * etu) * t, y1, vetaa: 0.05, vali: 0.008 }); };
      for (let j = 0; j < n; j++) e.push(j); suortuvat(V, n, (j) => pol(j), { rivit: kr ? 6 : 8, kohouma: 1.7, u0: kr * 5, v0: kr * 20 }); }
  },
  // Hartioille: jakaus keskellä, latvat katkottu eri mittaisiksi
  hartia(V) { jakaus(V, (a) => mix(1.585, 1.535, ss(80, 150, a)), (a) => (a > 88 && a < 128 ? a : a < 88 ? a - 4 : a + 3), { jag: 0.024, vetaa: 0.06 }); },
  // Pitkä: suurin osa selässä, edessä suortuva kummankin olan yli rinnalle
  pitka(V) { jakaus(V, (a) => (a < 74 ? 1.485 : mix(1.45, 1.395, ss(100, 170, a))), (a) => (a < 74 ? a - 14 : mix(137, 178.5, ss(74, 180, a))), { jag: 0.030, rivit: 12, vetaa: 0.05, porras: 0.055 }); },
  // Sidottu niskaan nahkanauhalla
  sidottu(V) {
    koottu(V, SOLMU); const r = V.S.paa(SOLMU), c = lisaa(C, SOLMU, r + 0.010); nauha(V, lisaa(c, [0, -0.010, -0.006]), [0, -0.8, -0.6], 0.019, 0.016);
    for (let i = 0; i < 7; i++) { const u = i < 5 ? (i - 2) / 2 : (i - 5.5) * 1.1, z = i < 5 ? 0 : -0.011, L = 1.455 + 0.05 * hash(i, 8) + (i < 5 ? 0 : 0.03), S = []; for (let k = 0; k <= 8; k++) { const t = k / 8, p = catmull([[u * 0.008, c[1] + 0.002, c[2] + z * 0.3], [u * 0.013, c[1] - 0.028, c[2] - 0.016 + z], [u * 0.026, c[1] - 0.085, c[2] - 0.020 + z], [u * 0.030 + h1(i) * 0.005, 1.545, c[2] - 0.024 + z], [u * 0.022 + h1(i, 2) * 0.010, L, c[2] - 0.026 + z * 0.4]], t); S.push({ p, n: nor([p[0] * 7, 0.2, -0.6]) }); } V.kiehkura(S, (q) => 0.026 * mix(0.6, 1, min(1, q * 4)) * (q > 0.6 ? mix(1, 0.3, (q - 0.6) / 0.4) : 1), (q) => 0.011 * (q > 0.7 ? mix(1, 0.4, (q - 0.7) / 0.3) : 1), { pohja: 0.9 }); }
  },
  palmikko(V) { koottu(V, SOLMU); const c = lisaa(C, SOLMU, V.S.paa(SOLMU) + 0.008); palmikko(V, [[0, c[1] + 0.012, c[2] - 0.002], [0, c[1] - 0.03, c[2] - 0.016], [0, 1.60, c[2] - 0.018], [0, 1.52, c[2] - 0.022], [0, 1.435, c[2] - 0.027]], 0.024, 13, [0, 0.05, -1], 0.045); },
};

// ---------- Parrat ----------
const RAJA = [[0, 1.6300], [12, 1.6310], [19, 1.6400], [26, 1.6530], [36, 1.6570], [50, 1.6680], [64, 1.6860], [76, 1.7120], [90, 1.7120]], LEUKA = [[0, 1.601], [20, 1.604], [40, 1.612], [55, 1.620], [70, 1.632], [84, 1.648]];
/** pituus(A, j) = kuinka paljon leukalinjan alle, x(A, t) = sivusiirto kapenemiseen */
function lehto(V, pituus, { irti = 0.012, kaven = 0.35, haara = 0, kerros = 2, eteen = 0.010, jag = 0.012, rivit = 8 } = {}) {
  for (let kr = 0; kr < kerros; kr++) { const n = kr ? 23 : 27, a1 = kr ? 66 : 82;
    suortuvat(V, n, (j, u, harja) => {
      const a = mix(-a1, a1, u) + h1(j, kr, 5) * 1.2 * (u > 0 && u < 1), A = abs(a), sg = a < 0 ? -1 : 1, yl = taul(LEUKA, A), ya = taul(RAJA, A) - kr * 0.010 * ss(16, 40, A), S = [], pk = irti * mix(1, 0.55, ss(45, 82, A)) + kr * 0.0045, os = (y, k) => { const r = V.S.vaaka(A, y) + k; return { p: [sin(a * D) * r, y, C[2] + cos(a * D) * r], n: [sin(a * D), 0, cos(a * D)] }; };
      for (let k = 0; k <= 5; k++) { const t = k / 5; S.push(os(mix(ya, yl + 0.004, t), mix(-0.001, pk, ss(0, 0.8, t)))); }
      const e = S[5].p, L = pituus(A, j) * (1 - kr * 0.22) + (harja ? 1 : -0.6) * jag * hash(j, kr, 7), m = 7;
      for (let k = 1; k <= m; k++) { const t = k / m, kv = 1 - kaven * ss(0, 1, t), x = haara ? mix(e[0] * kv, sg * (haara + (abs(e[0]) - haara) * 0.35) * (A < 4 ? 0.55 : 1), ss(0, 0.8, t)) : e[0] * kv; S.push({ p: [x, e[1] - L * t, mix(e[2], C[2] + 0.092, 0.55 * ss(20, 70, A) * t) + eteen * sin(PI * 0.75 * t) * cos(a * D)], n: nor([sin(a * D), -0.1 * t, cos(a * D)]) }); }
      return S;
    }, { rivit, paksu: 0.016, u0: kr * 6, v0: kr * 13, kohouma: 0.8 }); }
}
// Viikset kahtena puoliskona nenän alta suupieliin. Karvat lähtevät nenän alta ja kääntyvät alas ja sivulle, joten viikset peittävät ylähuulen
// reunan ja yltävät parran alkuun. pää = latvojen korkeus suupielissä, k = tuuheus
function viikset(V, paa, k = 1) {
  const YLA = [[0, 1.6675], [7, 1.6685], [14, 1.6640], [22, 1.6540], [26, 1.6470]], ALA = [[0, 1.6525], [4, 1.6505], [11, 1.6480], [19, mix(1.6440, paa, 0.35)], [32, paa]], n = 11;
  for (const s of [1, -1]) { const K = []; for (let j = 0; j < n; j++) {
    const u = j / (n - 1), a0 = mix(0.2, 24, u), a1 = a0 + (j ? mix(3, 8, u) : 0), y0 = taul(YLA, a0), y1 = taul(ALA, a1) - (j ? 0.0045 * hash(j, s + 2, 11) : 0), paksu = 0.0085 * k * mix(0.72, 1, ss(0, 0.25, u)) * mix(1, 0.75, ss(0.7, 1, u)), S = [], m = 6;
    for (let i = 0; i <= m + 1; i++) { const t = min(1, i / m), a = mix(a0, a1, t ** 1.3), y = mix(y0, y1, t), pohja = max(V.S.vaaka(a, y), V.S.vaaka(a, 1.654) - 0.003), r = pohja + (i > m ? -0.002 : paksu * ss(-0.12, 0.55, t) * mix(1, 0.8, t) + (j % 2 ? 0.0011 : -0.0009) * ss(0, 0.4, t)) , yy = i > m ? y + 0.003 : y;
      S.push({ p: [sin(a * D) * r * s, yy, C[2] + cos(a * D) * r], n: i > m ? [0, -1, 0] : nor([sin(a * D) * s, 0.25 * (1 - t), cos(a * D)]) }); }
    K.push(S); } V.lakana(K, { u0: s > 0 ? 2 : 14 }); }
}
const VIIKSI = { lyhyet: (V) => viikset(V, 1.637, 0.8), tuuheat: (V) => viikset(V, 1.622, 1.1) };
const PARTA = {
  katkottu(V) { lehto(V, (A, j) => 0.012 + 0.012 * hash(j, 3) * ss(80, 30, A), { irti: 0.009, kaven: 0.12, kerros: 1, eteen: 0.003, jag: 0.012, rivit: 6 }); },
  taysi(V) { lehto(V, (A) => mix(0.062, 0.016, ss(18, 80, A)), { irti: 0.014 }); },
  pitka(V) { lehto(V, (A) => mix(0.150, 0.020, ss(8, 80, A) ** 0.85), { irti: 0.015, kaven: 0.45, eteen: 0.016, jag: 0.022, rivit: 11 }); },
  haara(V) { lehto(V, (A) => mix(0.045, 0.110, ss(2, 14, A)) * mix(1, 0.18, ss(22, 80, A)), { irti: 0.014, haara: 0.030, kaven: 0.2, eteen: 0.012, jag: 0.016, rivit: 10 }); },
  palmikko(V) { lehto(V, (A) => mix(0.036, 0.016, ss(18, 80, A)), { irti: 0.014, kaven: 0.55, jag: 0.006 }); const z = C[2] + V.S.vaaka(0, 1.612); palmikko(V, [[0, 1.590, z + 0.010], [0, 1.555, z + 0.014], [0, 1.515, z + 0.016], [0, 1.480, z + 0.017]], 0.017, 8, [0, 0.1, 1], 0.032); },
};

// ---------- Heiluvat ketjut (karvat.js) ----------
// S = solmut tyvestä latvaan, j = kuinka voimakkaasti ketju palaa muotoonsa (1/s²)
const kulma = (V, a, Y, irti) => { let R = 0; return Y.map((y, i) => { const s = V.S.vaaka(a, y) + irti; R = i ? clamp(s, R - 0.012, R + 0.022) : max(s, 0.088); return [sin(a * D) * R, y, C[2] + cos(a * D) * R]; }); };
const KETJUT = {
  thartia: (V) => [180, 128, -128, 66, -66].map((a) => ({ j: 190, S: kulma(V, a, abs(a) > 170 ? [1.640, 1.590, 1.545] : [1.640, 1.605, 1.572], 0.024) })),
  tpitka: (V) => [180, 143, -143, 52, -52].map((a) => ({ j: abs(a) > 60 ? 105 : 130, S: kulma(V, a, abs(a) > 60 ? [1.635, 1.560, 1.485, 1.405] : [1.635, 1.585, 1.535, 1.485], 0.026) })),
  tsidottu: (V) => { const z = solmu(V)[2]; return [{ j: 95, S: [[0, 1.678, z - 0.008], [0, 1.615, z - 0.020], [0, 1.545, z - 0.025], [0, 1.465, z - 0.026]] }]; },
  tpalmikko: (V) => { const z = solmu(V)[2]; return [{ j: 85, S: [[0, 1.670, z - 0.012], [0, 1.605, z - 0.018], [0, 1.535, z - 0.021], [0, 1.465, z - 0.025], [0, 1.395, z - 0.027]] }]; },
  ptaysi: (V) => [{ j: 420, S: leuka(V, 0, [1.600, 1.570, 1.540]) }],
  ppitka: (V) => [{ j: 210, S: leuka(V, 0, [1.600, 1.553, 1.505, 1.452]) }],
  phaara: (V) => [1, -1].map((s) => ({ j: 240, S: leuka(V, 0.026 * s, [1.600, 1.550, 1.495]) })),
  ppalmikko: (V) => [{ j: 150, S: leuka(V, 0, [1.592, 1.550, 1.505, 1.448]) }],
};
const solmu = (V) => lisaa(C, SOLMU, V.S.paa(SOLMU) + 0.010), leuka = (V, x, Y) => { const z = C[2] + V.S.vaaka(0, 1.612) + 0.010; return Y.map((y, i) => [x, y, z + 0.004 * i - (x ? 0.006 : 0)]); };

let pinta = null; const muisti = {};
const osa = (laji, id, vartalo) => { const L = laji === 't' ? TUKKA : laji === 'v' ? VIIKSI : PARTA; if (!L[id]) return null; return muisti[laji + id] ||= (() => { const V = new Verkko(pinta ||= new Pinta(vartalo.geometry)), K = KETJUT[laji + id]?.(V) || []; let b = laji === 't' ? 0 : 15; for (const k of K) { k.r = k.S.map(([x, y, z]) => V.S.vaaka(atan2(x, z - C[2]) / D, y) + 0.020); k.b0 = b; b += k.S.length - 1; } L[id](V); return V.valmis(K); })(); };
/** Tukka, parta ja viikset yhtenä geometriana. oma = mallin tukan taulukot (lyhyt). */
export function teeKarvat(tukka, parta, viikset, vartalo, oma) {
  const A = [osa('t', tukka, vartalo) || oma, osa('p', parta, vartalo), osa('v', viikset, vartalo)].filter(Boolean), g = new THREE.BufferGeometry(), yhd = (k, T) => { const o = new T(A.reduce((s, a) => s + a[k].length, 0)); let i = 0; for (const a of A) { o.set(a[k], i); i += a[k].length; } return o; };
  for (const [n, k, T, c] of [['position', 'P', Float32Array, 3], ['normal', 'N', Float32Array, 3], ['uv', 'U', Float32Array, 2], ['skinIndex', 'J', Uint16Array, 4], ['skinWeight', 'W', Float32Array, 4]]) g.setAttribute(n, new THREE.BufferAttribute(yhd(k, T), c));
  g.userData.ketjut = A.flatMap((a) => a.ketjut || []); return g;
}
