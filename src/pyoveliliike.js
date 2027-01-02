// Pyövelin liikkeet (ohje 659). Jokainen liike antaa joukon lukuja (lantio, rinta, pää, kirves, otteet, jalat), ja ratkaisu laskee niistä luut:
// jalat maahan, kädet varteen. Liikkeestä toiseen siirrytään lukuja sekoittamalla, joten ote ja askel pysyvät paikoillaan siirtymässäkin.
import * as THREE from 'three';
import { KOHTA, LUUT, MITAT, KASI_D, NIMET } from './pyovelimalli.js';

const { sin, cos, PI, abs, min, max, sqrt, atan2, pow } = Math, D = PI / 180, TAU = PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), lerp = (a, b, k) => a + (b - a) * k;
const sat = (x) => min(1, max(0, x)), ss = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }, s01 = (t) => t * t * (3 - 2 * t);

// h = lantio (x, y, z siirto; Y kierto, P etunoja, R kallistus), c = rinta, n = pää, k = oikean käden kohta varrella, ay/ar/ap/at = kirveen suunta
// (kierto pystyakselin ympäri, kallistus sivulle, kaari edessä: 0 = terä ylhäällä, 90 = edessä, kierto varren ympäri), g = ote varren tyvestä (m),
// w = pitääkö käsi varresta, p = peukalo terää kohti (1) tai tyveä kohti (-1), r/l = irrallisen ranteen paikka, e = kyynärpään nosto, s = sormet nyrkissä, o = hartian nosto
// L/R = jalat: päkiän x, y, z, kannan nousu p ja kärjen kierto a. Kulmat asteina.
const LUVUT = ['hx', 'hy', 'hz', 'hY', 'hP', 'hR', 'cY', 'cP', 'cR', 'nY', 'nP', 'nR', 'kx', 'ky', 'kz', 'ay', 'ar', 'ap', 'at', 'gR', 'gL', 'wR', 'wL', 'pR', 'pL', 'rx', 'ry', 'rz', 'lx', 'ly', 'lz',
  'eR', 'eL', 'sR', 'sL', 'oR', 'oL', 'Lx', 'Ly', 'Lz', 'Lp', 'La', 'Rx', 'Ry', 'Rz', 'Rp', 'Ra'];
export const IX = Object.fromEntries(LUVUT.map((n, i) => [n, i])), N = LUVUT.length;

// Taisteluasento: kirves vinosti vartalon edessä, terä oikealla ylhäällä, polvet joustossa
const VALMIS = { hx: 0, hy: -0.07, hz: -0.01, hY: -14, hP: 6, hR: 0, cY: -24, cP: 15, cR: -2, nY: -2, nP: 6, nR: 0, kx: -0.21, ky: 1.27, kz: 0.4, ay: 0, ar: 34, ap: 8, at: 0, gR: 0.84, gL: 0.44, wR: 1, wL: 1, pR: 1, pL: 1,
  rx: -0.42, ry: 0.92, rz: 0.1, lx: 0.44, ly: 0.9, lz: 0.1, eR: 35, eL: 25, sR: 1, sL: 1, oR: 0, oL: 0, Lx: 0.19, Ly: 0.035, Lz: 0.27, Lp: 0, La: 10, Rx: -0.2, Ry: 0.035, Rz: -0.02, Rp: 0, Ra: -32 };
// Kirves isketty maahan eteen, molemmat kädet varren päässä
const VARTIO = { ...VALMIS, hy: -0.012, hz: -0.015, hY: 0, hP: 2, cY: 0, cP: 9, cR: 0, nY: 0, nP: 16, nR: 0, kx: 0.0, ky: 1.3, kz: 0.45, ay: -90, ar: 0, ap: 180, at: 0, gR: 0.1, gL: 0.2, pR: -1, pL: -1, eR: 55, eL: 55, Lx: 0.2, Lz: 0.12, La: 16, Rx: -0.2, Rz: 0.12, Ra: -16 };
// Kirves laahaa perässä, oikea käsi varren päässä
const LAAHAA = { ...VALMIS, hy: -0.03, hz: 0, hY: 0, hP: 4, cY: -7, cP: 11, cR: -4, nY: 0, nP: 6, nR: 0, kx: -0.43, ky: 0.93, kz: -0.1, ay: -176, ar: 0, ap: 119, at: 0, gR: 0.13, gL: 0.13, wL: 0, eR: 20, eL: 0, sL: 0.45, Lx: 0.15, Lz: 0.12, La: 6, Rx: -0.15, Rz: 0.12, Ra: -6 };

// ---------- Avainkuvat: [aika, { muuttuvat luvut }]. Jokaisella luvulla on omat avaimensa, väli on pehmeä eikä heilahda yli. ----------
function liike(pohja, avaimet) {
  const K = LUVUT.map((n) => { const L = [[0, pohja[n]]]; for (const [t, o] of avaimet) { if (o[n] === undefined) continue; if (t <= 0) L[0][1] = o[n]; else L.push([t, o[n]]); } return L; });
  const T = K.map((L) => { const m = L.map(() => 0), d = L.slice(1).map((q, i) => (q[1] - L[i][1]) / (q[0] - L[i][0])); for (let i = 1; i < L.length - 1; i++) { const a = d[i - 1], b = d[i]; if (a * b > 0) { const h0 = L[i][0] - L[i - 1][0], h1 = L[i + 1][0] - L[i][0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; m[i] = (w1 + w2) / (w1 / a + w2 / b); } } return m; });
  const kesto = avaimet.at(-1)[0];
  const f = (t, o) => {
    for (let n = 0; n < N; n++) {
      const L = K[n], m = T[n]; if (L.length === 1 || t <= L[0][0]) { o[n] = L[0][1]; continue; } if (t >= L.at(-1)[0]) { o[n] = L.at(-1)[1]; continue; }
      let i = 0; while (L[i + 1][0] < t) i++; const h = L[i + 1][0] - L[i][0], u = (t - L[i][0]) / h, u2 = u * u, u3 = u2 * u;
      o[n] = (2 * u3 - 3 * u2 + 1) * L[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * L[i + 1][1] + (u3 - u2) * h * m[i + 1];
    }
    return o;
  };
  f.kesto = kesto; return f;
}
const lukuja = (o) => Float32Array.from(LUVUT, (n) => o[n]);

// ---------- Askel: tukijalka pysyy maassa. S = matka kehon alla (m), duty = tukivaihe, dur = kierto (s) ----------
export const ASKEL = {
  Laahaa: { S: 0.66, duty: 0.66, dur: 1.5, y: -0.045, lift: 0.07, off: 26, bob: 0.02, sway: 0.05, yaw: 7, roll: 3.5, pohja: LAAHAA },
  Kantaa: { S: 0.84, duty: 0.6, dur: 1.02, y: -0.085, lift: 0.1, off: 34, bob: 0.024, sway: 0.04, yaw: 8, roll: 3, pohja: VALMIS },
};
for (const k in ASKEL) { const o = ASKEL[k]; o.v = o.S / (o.duty * o.dur); o.luvut = lukuja(o.pohja); }
function askel(nimi) {
  const a = ASKEL[nimi], laahaa = nimi === 'Laahaa';
  return (u, o) => {
    o.set(a.luvut); const keski = a.duty / 2, w = cos(TAU * (u - keski)), st = cos(TAU * u), b = cos(2 * TAU * (u - keski));
    const P = (n, x) => { o[IX[n]] += x; };
    o[IX.hy] = a.y + a.bob * b; P('hx', a.sway * w); P('hY', -a.yaw * st); P('hR', a.roll * w); P('cY', a.yaw * 0.8 * cos(TAU * (u - 0.05))); P('cR', -a.roll * 0.6 * w); P('cP', 1.5 * b); P('nP', -1.5 * b); P('nR', 1.5 * cos(TAU * (u - keski - 0.1)));
    for (const s of ['L', 'R']) {
      const m = s === 'L' ? 1 : -1, ph = s === 'L' ? u % 1 : (u + 0.5) % 1; let z, y = 0, r;
      if (ph < a.duty) { const k = ph / a.duty; z = a.S * (0.5 - k); r = k < 0.12 ? -11 * (1 - k / 0.12) : a.off * s01(max(0, (k - 0.64) / 0.36)); }
      else { const k = (ph - a.duty) / (1 - a.duty); z = a.S * (s01(k) - 0.5); y = a.lift * sin(PI * pow(k, 0.8)); r = a.off * (1 - s01(min(1, k / 0.75))) - 11 * s01(max(0, (k - 0.6) / 0.4)); }
      o[IX[s + 'x']] = m * 0.145; o[IX[s + 'z']] = z + 0.13; o[IX[s + 'y']] = 0.035 + y; o[IX[s + 'p']] = r; o[IX[s + 'a']] = m * 8;
    }
    if (laahaa) {   // vasen käsi heiluu raskaana, oikea olkapää nykii kuormasta jokaisella askeleella
      const sw = -cos(TAU * (u - 0.04)), nyk = max(0, cos(2 * TAU * (u - 0.1))); o[IX.lz] = 0.06 + 0.2 * sw; o[IX.ly] = 0.95 + 0.05 * abs(sw); o[IX.lx] = 0.45 - 0.03 * sw;
      P('kz', 0.03 * nyk - 0.05 * sw); P('ky', 0.008 * nyk); P('cY', -3 * nyk); P('kx', -0.01 * nyk);
    } else { P('ky', 0.016 * b); P('kx', 0.02 * w); P('ar', 2 * w); P('ap', -2.5 * b); }
    return o;
  };
}

// ---------- Liikkeet ----------
const KAKSIN = { gR: 0.56, gL: 0.13 };
export const LIIKE = {
  Laahaa: askel('Laahaa'), Kantaa: askel('Kantaa'),
  // kohdasta vartio tai laahaus taisteluasentoon: kiskaisee kirveen ylös, pää kallistuu
  Huomaa: liike(VALMIS, [[0, { nR: 0 }], [0.5, { nR: 15, nP: 2, cP: 8 }], [1.15, { nR: 17 }], [1.55, { nR: 0, nP: 6, cP: 15 }], [1.7, {}]]),
  // Mestaus: kirves pään taakse ja suoraan alas. Terä uppoaa maahan ja irtoaa vasta toisella kiskaisulla.
  Mestaus: liike(VALMIS, [
    [0.42, { hy: -0.13, hz: -0.07, hY: -26, cY: -40, cP: 10, cR: -6, kx: -0.33, ky: 1.5, kz: 0.25, ay: 8, ar: 22, ap: -22, gR: 0.8, gL: 0.34, eR: 45, nY: -6, nP: 2, Lp: 0 }],
    [0.92, { hy: -0.02, hz: -0.09, hY: -12, hP: -6, cY: -12, cP: -17, cR: 0, kx: -0.27, ky: 1.9, kz: 0.05, ay: 30, ar: 4, ap: -102, ...KAKSIN, eR: 55, eL: 55, nY: 0, nP: 4, Lz: 0.25, Ly: 0.035, Lp: 14 }],
    [1.14, { hy: -0.01, hz: -0.1, hP: -8, cP: -21, kx: -0.27, ky: 1.89, kz: 0.01, ay: 31, ap: -116, eR: 75, eL: 75, nP: 6, Lz: 0.25, Ly: 0.05, Lp: 20 }],
    [1.27, { hy: -0.06, hz: 0.1, hP: 6, cP: 4, cY: 0, hY: -4, kx: -0.17, ky: 1.97, kz: 0.33, ay: 16, ap: -42, Lz: 0.46, Ly: 0.12, Lp: 4, Rp: 8 }],
    [1.35, { hy: -0.17, hz: 0.24, hP: 24, cP: 32, kx: -0.06, ky: 1.5, kz: 0.8, ay: 3, ap: 50, gR: 0.5, nP: 14, Lz: 0.66, Ly: 0.035, Lp: 0, Rp: 24 }],
    [1.42, { hy: -0.27, hz: 0.3, hP: 36, cP: 56, cR: 0, hY: 0, kx: -0.03, ky: 0.66, kz: 0.92, ay: 0, ar: 0, ap: 111, gR: 0.47, eR: 75, eL: 75, nP: 24, Rp: 34 }],
    [1.5, { hy: -0.29, cP: 60, ky: 0.62, ap: 113, nP: 30 }], [1.72, { eR: 30, eL: 30, hy: -0.28, cP: 58, ky: 0.63, ap: 112, nP: 22 }],
    [1.9, { hz: 0.2, hy: -0.25, cP: 46, cY: -8, ky: 0.67, kz: 0.88, ap: 110, nP: 10 }], [2.06, { hz: 0.27, cP: 53, cY: 0, ky: 0.63, kz: 0.91, ap: 112 }],
    [2.28, { hz: 0.1, hy: -0.2, hP: 18, cP: 30, cY: -14, kx: -0.08, ky: 0.9, kz: 0.74, ap: 100, ar: 4, gR: 0.52, nP: 8, Rp: 14, Lz: 0.66 }],
    [2.55, { hy: -0.1, hz: 0.02, hY: -10, hP: 8, cP: 18, cY: -22, kx: -0.18, ky: 1.2, kz: 0.48, ap: 42, ar: 24, gR: 0.72, gL: 0.36, nP: 6, Lz: 0.42, Ly: 0.09, Lp: 8, Rp: 0, eR: 35, eL: 25 }],
    [2.85, VALMIS]]),
  // Pyyhkäisy: vyötärön korkeudelta oikealta vasemmalle
  Pyyhkaisy: liike(VALMIS, [
    [0.4, { hy: -0.13, hz: -0.04, hY: -34, cY: -58, cP: 12, cR: 3, kx: -0.46, ky: 1.28, kz: 0.14, ar: 64, ap: -8, gR: 0.62, gL: 0.2, eR: 40, eL: 30, nY: -4, nP: 6 }],
    [0.72, { hy: -0.16, hY: -44, cY: -76, cP: 13, kx: -0.5, ky: 1.2, kz: -0.02, ar: 82, ap: -34, gR: 0.42, gL: 0.1, nY: -6, Lp: 12, Rp: 0 }],
    [0.9, { hy: -0.17, hY: -47, cY: -81, kx: -0.49, kz: -0.06, ap: -42, Lp: 16 }],
    [1.02, { hy: -0.17, hz: 0.06, hY: -22, cY: -44, cP: 16, kx: -0.4, ky: 1.12, kz: 0.32, ar: 92, ap: 22, Lz: 0.42, Lp: 0, Rp: 10 }],
    [1.11, { hY: 4, cY: 2, cP: 20, kx: -0.04, ky: 1.05, kz: 0.56, ar: 95, ap: 92, Rp: 26 }],
    [1.2, { hy: -0.16, hz: 0.08, hY: 22, cY: 42, cP: 18, kx: 0.3, ky: 1.08, kz: 0.46, ar: 92, ap: 150, Rp: 36, Ra: -18 }],
    [1.36, { hY: 32, cY: 62, cP: 14, cR: -4, kx: 0.42, ky: 1.16, kz: 0.24, ar: 84, ap: 186, nY: 10 }], [1.7, { hY: 32, cY: 60, kx: 0.42, ky: 1.1, kz: 0.27, ap: 180, ar: 90, nP: 12 }],
    [2.1, { hy: -0.12, hz: 0.02, hY: 8, cY: 14, cP: 18, kx: 0.1, ky: 1.0, kz: 0.5, ar: 70, ap: 108, gR: 0.66, gL: 0.3, Rp: 10, nY: 0 }], [2.35, { ar: 48, ap: 44, kx: -0.12, ky: 1.12, kz: 0.47, Lz: 0.36, Ly: 0.07, hY: -8, cY: -10 }],
    [2.6, VALMIS]]),
  // Työntö: varsi vaakaan rinnalle ja eteen. Rikkoo kilven takana odottamisen.
  Tyonto: liike(VALMIS, [
    [0.26, { hy: -0.14, hz: -0.08, hY: -8, cY: -10, cP: 6, kx: -0.3, ky: 1.28, kz: 0.34, ar: 84, ap: 4, gR: 0.96, gL: 0.42, eR: 60, eL: 60, nP: 8, Lp: 12 }], [0.38, { hz: -0.1, cP: 3, kz: 0.32, ar: 90, ap: 0 }],
    [0.52, { hy: -0.13, hz: 0.17, hP: 12, cY: 0, cP: 24, hY: 0, kx: -0.28, ky: 1.33, kz: 0.84, ar: 91, ap: 2, Lz: 0.5, Lp: 0, Rp: 30, nP: 2 }], [0.7, { hz: 0.18, kz: 0.84, cP: 25 }],
    [1.15, VALMIS]]),
  // Torjuttu tai horjahtanut: kirves lentää sivulle, vasen käsi irtoaa, jalka hakee tukea takaa
  Horjuu: liike(VALMIS, [
    [0.14, { hy: -0.05, hz: -0.16, hP: -8, hY: -24, cY: -44, cP: -18, cR: 7, nY: -14, nP: -12, nR: 8, kx: -0.5, ky: 1.5, kz: 0.12, ar: 62, ap: -22, gR: 0.72, gL: 0.5, wL: 0, lx: 0.52, ly: 1.42, lz: 0.42, sL: 0.1, eL: 50, Lp: 10 }],
    [0.4, { hy: -0.15, hz: -0.24, cP: -8, cR: 10, kx: -0.58, ky: 1.2, kz: 0.02, ar: 96, ap: -16, lx: 0.66, ly: 1.2, lz: 0.28, Rz: -0.34, Ry: 0.035, Rp: 0, nP: 10, nR: -6 }],
    [0.9, { hy: -0.2, hz: -0.2, hP: 12, cP: 20, cR: 4, cY: -30, kx: -0.56, ky: 0.98, kz: 0.1, ar: 118, ap: 4, lx: 0.46, ly: 0.95, lz: 0.3, nP: 24, nR: -10 }], [1.3, { hy: -0.19, cP: 22, nP: 20, nR: 4, ky: 1.0 }],
    [1.5, { wL: 0, lx: 0.2, ly: 0.95, lz: 0.42 }], [1.62, { wL: 1, kx: -0.34, ky: 1.16, kz: 0.34, ar: 62, ap: 6, gR: 0.84, gL: 0.5, sL: 1 }], [1.72, { Rz: -0.14, Ry: 0.06 }], [1.85, VALMIS]]),
  // Kaatuu: kirves putoaa, polvet pettävät, hetki hiljaa polvillaan ja sitten kasvoilleen
  Kuolee: liike(VALMIS, [
    [0.18, { hz: -0.12, hP: -6, cP: -12, cY: -34, nP: -10, kx: -0.34, ky: 1.3, kz: 0.36 }], [0.34, { wR: 1, wL: 1 }], [0.48, { wR: 0, wL: 0, rx: -0.46, ry: 1.02, rz: 0.24, lx: 0.48, ly: 1.02, lz: 0.28, kx: -0.48, ky: 1.02, kz: 0.45, ar: 52, ap: 30, sR: 0.3, sL: 0.3, gR: 0.84 }],
    [0.86, { kx: -0.74, ky: 0.06, kz: 0.42, ar: 88, ap: 62, at: 78 }], [0.95, { ky: 0.1, ap: 64, at: 84 }], [1.06, { ky: 0.035, ar: 90, ap: 64, at: 90 }],
    [0.6, { hy: -0.26, hz: -0.1, hP: 6, cP: 8, cY: -16, hY: -8, Lz: 0.12, Lp: 30, Rp: 34, Rz: -0.14 }], [1.0, { hy: -0.5, hz: -0.06, hP: 2, hY: 0, cP: 16, cY: -4, cR: 3, nP: 20, rx: -0.44, ry: 0.5, rz: 0.1, lx: 0.44, ly: 0.52, lz: 0.12, Lx: 0.17, Ly: 0.07, Lz: -0.5, Lp: 158, La: 4, Rx: -0.17, Ry: 0.07, Rz: -0.52, Rp: 158, Ra: -4 }],
    [1.1, { hy: -0.53, cP: 21, nP: 34 }], [1.35, { nP: 44, cP: 20, nR: 4 }], [1.8, { eR: 85, eL: 85, hy: -0.53, hz: -0.06, hP: 5, cP: 24, nP: 50, ry: 0.5, ly: 0.52, rz: 0.12, lz: 0.14 }],
    [2.12, { hy: -0.58, hz: 0.14, hP: 44, cP: 62, nP: 62, rx: -0.5, ry: 0.34, rz: 0.36, lx: 0.5, ly: 0.36, lz: 0.4 }], [2.3, { hy: -0.8, hz: 0.38, hP: 84, cP: 91, nP: 86, nY: 0, rx: -0.5, ry: 0.07, rz: 0.55, lx: 0.56, ly: 0.07, lz: 0.62 }],
    [2.38, { hy: -0.79, cP: 88, nP: 80 }], [2.5, { hy: -0.8, hP: 86, cP: 90, nP: 84, nR: 18 }]].sort((a, b) => a[0] - b[0])),
};
const vartio = lukuja(VARTIO), valmis = lukuja(VALMIS), laahaa = lukuja(LAAHAA);
const seisoo = (P, a) => (t, o) => { o.set(P); const h = sin(t * 1.25); o[IX.cP] += a * h; o[IX.nP] -= a * 0.6 * h; o[IX.hy] += 0.003 * a * h; o[IX.ky] += 0.005 * a * sin(t * 1.25 - 0.5); o[IX.hx] += 0.008 * sin(t * 0.43); return o; };
Object.assign(LIIKE, { Vartio: seisoo(vartio, 0.9), Valmis: seisoo(valmis, 1.5), Seisoo: seisoo(laahaa, 1.2) });

// ---------- Ratkaisu: luvuista luiksi ----------
const X = {}, W = {}; for (const n of NIMET) { X[n] = V(); W[n] = Q(); }
const SIIRTO = Object.fromEntries(NIMET.map((n) => [n, KOHTA[n].clone().sub(LUUT[n][0] ? KOHTA[LUUT[n][0]] : V())]));
const _e = new THREE.Euler(), _m = new THREE.Matrix4(), _a = V(), _b = V(), _c = V(), _d = V(), _q = Q(), _r = Q(), AX = V(1, 0, 0), AY = V(0, 1, 0), AZ = V(0, 0, 1);
const euler = (q, y, p, r) => q.setFromEuler(_e.set(p * D, y * D, r * D, 'YXZ'));
// kierto, joka vie suunnan d0 ja sitä vasten kohtisuoran n0 suuntiin d ja n
const kanta = (d, n) => { const z = V().crossVectors(d, n).normalize(); _m.makeBasis(d, n, z); return Q().setFromRotationMatrix(_m); };
const KANTA = { jalka: kanta(V(0, -1, 0), V(1, 0, 0)).invert() };
for (const s of ['L', 'R']) { const d = KASI_D[s], n = V().crossVectors(d, AZ).normalize(); KANTA['kasi' + s] = kanta(d, n).invert(); KANTA['koura' + s] = kanta(d, AZ).invert(); }
const lapsi = (n) => X[n].copy(SIIRTO[n]).applyQuaternion(W[LUUT[n][0]]).add(X[LUUT[n][0]]);
// Kaksi luuta kohteeseen: palauttaa suunnat; napa = mihin nivel taipuu. yli = kuinka paljon kohde jäi ulottumattomiin (m)
const S1 = V(), S2 = V(), NN = V(), U = V(), QP = V(); export const MITTARI = { yli: {} };
function taivuta(a, c, l1, l2, napa, nimi) {
  U.subVectors(c, a); let d = U.length() || 1e-4; U.divideScalar(d); const pit = (l1 + l2) * 0.998; MITTARI.yli[nimi] = max(0, d - pit); d = min(d, pit); d = max(d, abs(l1 - l2) + 0.02);
  QP.copy(napa).addScaledVector(U, -napa.dot(U)); if (QP.lengthSq() < 1e-6) QP.set(0, 0, 1).addScaledVector(U, -U.z); QP.normalize();
  const k = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), h = sqrt(max(0, 1 - k * k)); S1.copy(U).multiplyScalar(k).addScaledVector(QP, h); S2.copy(U).multiplyScalar(d).addScaledVector(S1, -l1).normalize(); NN.crossVectors(QP, U).normalize();
}
const asetaKanta = (q, d, n, k) => { _c.copy(n).addScaledVector(d, -n.dot(d)).normalize(); _d.crossVectors(d, _c).normalize(); _m.makeBasis(d, _c, _d); return q.setFromRotationMatrix(_m).multiply(k); };
const G = V(), KS = V(), DH = V(), RV = V(), RG = V(), NAPA = V(), QG = Q(), QF = Q();

function kasi(o, s) {
  const m = s === 'L' ? 1 : -1, w = o[IX['w' + s]], p = o[IX['p' + s]], ol = 'olka' + s, ka = 'kasi' + s, ky = 'kyynar' + s, ra = 'ranne' + s, pit = MITAT.olka + MITAT.kyynar;
  KS.set(0, 1, 0).applyQuaternion(W.ase); lapsi(ol); let nosto = o[IX['o' + s]] * D, eteen = 0;
  for (let kierros = 0; kierros < 3; kierros++) {
    W[ol].copy(W.rinta).multiply(_q.setFromAxisAngle(AZ, m * nosto)).multiply(_r.setFromAxisAngle(AY, -m * eteen)); lapsi(ka);
    // ote varrella: jos käsi ei yllä, se liukuu kohti toista kättä
    let g = o[IX['g' + s]]; const g0 = g, g1 = o[IX.gR];
    for (let i = 0; i <= 8; i++) { g = s === 'L' ? lerp(g0, g1 - 0.13 * Math.sign(g1 - g0 || 1), i / 8) : g0; G.copy(KS).multiplyScalar(g).add(X.ase); if (s !== 'L' || G.distanceTo(X[ka]) < pit + 0.055) break; }
    DH.subVectors(G, kierros ? X[ky] : X[ka]).normalize(); const vino = DH.dot(KS); DH.addScaledVector(KS, -vino); DH.addScaledVector(_a.set(0, -1, 0.3).addScaledVector(KS, KS.y - 0.3 * KS.z), 0.4 * (1 - ss(0.3, 0.85, DH.length()))); if (DH.lengthSq() < 1e-5) DH.set(0, -1, 0).addScaledVector(KS, KS.y);   // varren suuntainen kyynärvarsi: kämmen alaspäin
    DH.normalize().addScaledVector(KS, Math.tan(max(-0.66, min(0.66, Math.asin(max(-1, min(1, vino))))))).normalize();   // ote saa olla vino, ettei ranne taitu
    asetaKanta(QG, DH, KS, KANTA['koura' + s]); if (p < 1) QG.premultiply(_q.setFromAxisAngle(DH, m * (1 - p) * PI / 2));   // otteen vaihto: ranne kiertyy kyynärvarren ympäri
    _b.copy(KASI_D[s]).multiplyScalar(MITAT.ote[0]).add(_d.set(-m, -1, 0).multiplyScalar(Math.SQRT1_2 * MITAT.ote[1])); RG.copy(G).sub(_b.applyQuaternion(QG));
    const v = s === 'L' ? ['lx', 'ly', 'lz'] : ['rx', 'ry', 'rz']; RV.set(o[IX[v[0]]], o[IX[v[1]]], o[IX[v[2]]]).lerp(RG, w);
    // kyynärpää: 0 = taakse ja alas, 90 = suoraan sivulle
    const e = o[IX['e' + s]] * D; NAPA.set(m * sin(e), -0.55 * cos(e), -0.8 * cos(e)).applyQuaternion(_q.setFromAxisAngle(AY, o[IX.cY] * D * 0.6)); taivuta(X[ka], RV, MITAT.olka, MITAT.kyynar, NAPA, ka);
    X[ky].copy(S1).multiplyScalar(MITAT.olka).add(X[ka]);
    _a.copy(S1).applyQuaternion(_q.copy(W.rinta).invert()); nosto = o[IX['o' + s]] * D + 0.5 * max(0, _a.y + 0.35); eteen = 0.45 * max(0, _a.z) * (1 - 0.5 * max(0, _a.y));
  }
  asetaKanta(W[ka], S1, NN, KANTA['kasi' + s]); asetaKanta(W[ky], S2, NN, KANTA['kasi' + s]); lapsi(ky); lapsi(ra);
  W[ra].copy(W[ky]).slerp(QG, w); MITTARI['ranne' + s] = w > 0.5 ? S2.angleTo(DH) / D : 0;
  const n = o[IX['s' + s]] * lerp(0.35, 1, max(w, o[IX['s' + s]])) * lerp(0.45, 1, abs(p)); for (const [i, k] of [[1, 52], [2, 68], [3, 52]]) { const b = 'sormi' + i + s; W[b].copy(W[LUUT[b][0]]).multiply(_q.setFromAxisAngle(AZ, -m * k * n * D)); }
  W['peukalo' + s].copy(W[ra]).multiply(_q.setFromAxisAngle(_a.set(0.25, 0.25 * m, -m).normalize(), 62 * n * D));
}
function jalka(o, s, maa) {
  const m = s === 'L' ? 1 : -1, re = 'reisi' + s, po = 'polvi' + s, ni = 'nilkka' + s, va = 'varvas' + s, x = o[IX[s + 'x']], z = o[IX[s + 'z']], p = o[IX[s + 'p']] * D, ya = o[IX[s + 'a']] * D, y = o[IX[s + 'y']] + (maa || 0);
  lapsi(re); W[ni].setFromAxisAngle(AY, ya).multiply(_q.setFromAxisAngle(AX, p)); _b.set(-m * 0.005, 0.06, -0.14).applyQuaternion(W[ni]); RV.set(x, y, z).add(_b);
  NAPA.set(m * 0.22 + sin(ya) * 0.5, 0, 1).applyQuaternion(_q.copy(W.lantio)); if (p > 1.4) NAPA.y -= 0.8; taivuta(X[re], RV, MITAT.reisi, MITAT.saari, NAPA, re);
  asetaKanta(W[re], S1, NN, KANTA.jalka); asetaKanta(W[po], S2, NN, KANTA.jalka); lapsi(po); lapsi(ni);
  W[va].setFromAxisAngle(AY, ya).multiply(_q.setFromAxisAngle(AX, p > 0 ? (o[IX[s + 'y']] > 0.05 || p > 1.3 ? p * (p > 1.3 ? 1 : 0.5) : 0) : p));
}
// o = luvut, H = malli (luut), L = lisät: { paaY, paaP (rad), maaL, maaR (m), esi: [vasen, oikea] heilahdus (rad) }
export function ratkaise(o, H, L = {}) {
  X.lantio.copy(KOHTA.lantio); X.lantio.x += o[IX.hx]; X.lantio.y += o[IX.hy] + min(L.maaL || 0, L.maaR || 0, 0); X.lantio.z += o[IX.hz];
  euler(W.lantio, o[IX.hY], o[IX.hP], o[IX.hR]); euler(W.rinta, o[IX.cY], o[IX.cP], o[IX.cR]); W.selka.copy(W.lantio).slerp(W.rinta, 0.5);
  euler(W.paa, o[IX.nY], o[IX.nP], o[IX.nR]); if (L.paaY || L.paaP) W.paa.premultiply(_q.setFromAxisAngle(AY, L.paaY || 0)).multiply(_r.setFromAxisAngle(AX, L.paaP || 0)); W.kaula.copy(W.rinta).slerp(W.paa, 0.45);
  for (const n of ['selka', 'rinta', 'kaula', 'paa']) lapsi(n);
  jalka(o, 'L', L.maaL); jalka(o, 'R', L.maaR);
  // kirves: kierto pystyakselin ympäri, kallistus, kaari ja kierto varren ympäri
  W.ase.setFromAxisAngle(AY, o[IX.ay] * D).multiply(_q.setFromAxisAngle(AZ, o[IX.ar] * D)).multiply(_r.setFromAxisAngle(AX, o[IX.ap] * D)).multiply(_q.setFromAxisAngle(AY, o[IX.at] * D));
  X.ase.set(0, -o[IX.gR], 0).applyQuaternion(W.ase); X.ase.x += o[IX.kx]; X.ase.y += o[IX.ky]; X.ase.z += o[IX.kz];
  kasi(o, 'R'); kasi(o, 'L');
  // esiliina: roikkuu suoraan alas, mutta reisi ja sääri työntävät sen edellään
  _a.set(0, -1, 0).applyQuaternion(_q.copy(W.lantio).invert()); const roikku = max(-0.12, min(1.1, atan2(_a.z, -_a.y))) * ss(0.28, 0.5, X.lantio.y);
  for (const s of ['L', 'R']) {
    const a = 'esi1' + s, b = 'esi2' + s, h = L.esi?.[s === 'L' ? 0 : 1] || 0; lapsi(a); const inv = _q.copy(W.lantio).invert(), suhde = (n) => _b.copy(X[n]).sub(X[a]).applyQuaternion(inv);
    suhde('polvi' + s); let t1 = atan2(_b.z + 0.1, max(0.08, -_b.y)); if (_b.y > -0.1) t1 = 1.45; t1 = max(t1, roikku + h); t1 = min(1.5, t1);
    W[a].copy(W.lantio).multiply(_r.setFromAxisAngle(AX, -t1)); lapsi(b); suhde('nilkka' + s); const nz = _b.z + 0.1, ny = -_b.y; _c.copy(X[b]).sub(X[a]).applyQuaternion(inv);
    let t2 = atan2(nz + _c.z * 0 - _c.z, max(0.15, ny + _c.y)); t2 = max(min(t2, t1), roikku * 0.9 + h * 1.35, t1 > 1 ? 0.0 : -0.2); W[b].copy(W.lantio).multiply(_r.setFromAxisAngle(AX, -t2));
  }
  for (const n of NIMET) { const v = LUUT[n][0], b = H.luut[n]; if (v) b.quaternion.copy(_q.copy(W[v]).invert()).multiply(W[n]); else { b.quaternion.copy(W[n]); b.position.copy(X[n]); } }
}
export const paikka = (n) => X[n], suunta = (n) => W[n];
// Terän suun kohta mallin mitoissa
export const teranSuu = (v) => v.set(0, 1.28, 0.33).applyQuaternion(W.ase).add(X.ase);
