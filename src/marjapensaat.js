// Marjapensaat (ohje 467): mustikka, vadelma ja lakka. Low poly: varret ovat kulmikkaita putkia, jokainen lehti on oma taitettu
// tahkonsa ja jokainen marja oma pieni kappaleensa. Pensas ja marjat ovat eri malleja, joten poimiessa vain marjat lähtevät.
import * as THREE from 'three';
import { makeRng } from './noise.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
class Mesh {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  tri(a, b, c, ua, ub, uc, k, pehmea = 0) {   // pehmea: normaali taittuu ylöspäin, jotta lehdet eivät mustu varjon puolelta
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); if (pehmea) { if (n.y < 0 && pehmea >= 0.4) { n.negate(); [b, c, ub, uc] = [c, b, uc, ub]; } n.lerp(UP, pehmea).normalize(); }
    for (const v of [a, b, c]) { this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(k[0], k[1], k[2]); }
    this.u.push(...ua, ...ub, ...uc);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
    g.computeBoundingSphere(); return g;
  }
}
// varsi: kulmikas putki pisteiden läpi; tekstuurissa varsien kaista on oikeassa reunassa (u 0,75-1)
function varsi(m, pts, r0, r1, k, S = 3) {
  const R = pts.map((p, i) => {
    const d = (pts[i + 1] || p).clone().sub(pts[i - 1] || p).normalize(), a = d.clone().cross(Math.abs(d.y) > 0.9 ? V(1, 0, 0) : UP).normalize(), b = d.clone().cross(a), r = r0 + (r1 - r0) * i / (pts.length - 1);
    return Array.from({ length: S }, (_, j) => p.clone().addScaledVector(a, Math.cos(j / S * 6.2832) * r).addScaledVector(b, Math.sin(j / S * 6.2832) * r));
  });
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < S; j++) {
    const j2 = (j + 1) % S, u0 = 0.77 + 0.21 * j / S, u1 = 0.77 + 0.21 * (j + 1) / S, v0 = i / (pts.length - 1), v1 = (i + 1) / (pts.length - 1);
    m.tri(R[i][j], R[i][j2], R[i + 1][j2], [u0, v0], [u1, v0], [u1, v1], k, 0.25); m.tri(R[i][j], R[i + 1][j2], R[i + 1][j], [u0, v0], [u1, v1], [u0, v1], k, 0.25);
  }
}
// lehti: kuusikulmio, joka on taitettu keskisuonta pitkin (4 kolmiota); tyvi t, suunta d, puolileveys lw, pituus L
function lehti(m, t, d, L, lw, k, taitto = 0.35, roikku = 0.25) {
  const s = d.clone().cross(UP).normalize(), ylos = s.clone().cross(d).normalize(); if (ylos.y < 0) ylos.negate();
  const P = (a, b) => t.clone().addScaledVector(d, a * L).addScaledVector(s, b * lw).addScaledVector(ylos, Math.abs(b) * lw * taitto - a * a * L * roikku);
  const o = P(0, 0), kk = P(0.52, 0), e = P(1, 0), U = (a, b) => [0.375 + b * 0.355, a];
  for (const q of [-1, 1]) { const x = P(0.42, q); m.tri(o, x, kk, U(0, 0), U(0.42, q), U(0.52, 0), k, 0.45); m.tri(kk, x, e, U(0.52, 0), U(0.42, q), U(1, 0), k, 0.45); }
}
// pieni lehti: vinoneliö, taitettu keskisuonta pitkin (2 kolmiota)
function lehti2(m, t, d, L, lw, k, taitto = 0.4) {
  const s = d.clone().cross(UP).normalize(), ylos = s.clone().cross(d).normalize(); if (ylos.y < 0) ylos.negate();
  const e = t.clone().addScaledVector(d, L), U = (a, b) => [0.375 + b * 0.355, a];
  for (const q of [-1, 1]) m.tri(t, t.clone().addScaledVector(d, L * 0.45).addScaledVector(s, q * lw).addScaledVector(ylos, lw * taitto), e, U(0, 0), U(0.45, q), U(1, 0), k, 0.45);
}
// lehtiruoti: kapea kaistale
function ruoti(m, a, b, w, k) { const s = b.clone().sub(a).cross(UP).normalize().multiplyScalar(w), p = [a.clone().sub(s), a.clone().add(s), b.clone().add(s), b.clone().sub(s)], u = [[0.8, 0], [0.95, 0], [0.95, 1], [0.8, 1]]; m.tri(p[0], p[1], p[2], u[0], u[1], u[2], k, 0.6); m.tri(p[0], p[2], p[3], u[0], u[2], u[3], k, 0.6); }
const vari = (r, y, H, pun = 0) => {   // alhaalla ja sisällä tummempaa, latvassa valoisaa; osa lehdistä punertaa
  const b = 0.62 + 0.46 * Math.min(1, y / H) + (r() - 0.5) * 0.14; return r() < pun ? [b * 1.55, b * 0.72, b * 0.6] : [b, b, b * 0.94];
};

// Mustikka (~0,42 m): vihreitä särmikkäitä varpuja, jotka haarovat ylöspäin; pienet soikeat lehdet vuorotellen oksilla
export function makeMustikka() {
  const r = makeRng(4671), m = new Mesh(), b = new Mesh(), oksat = [], rnd = (a, c) => a + (c - a) * r();
  for (let k = 0; k < 13; k++) {
    const a = k * 2.4 + rnd(-0.3, 0.3), R = 0.34 * Math.sqrt((k + 0.4) / 13), t = V(Math.cos(a) * R, -0.03, Math.sin(a) * R), kal = rnd(0.12, 0.34), H = rnd(0.24, 0.34) * (1.15 - R * 0.8);
    const y = V(t.x * (1 + kal) + rnd(-0.03, 0.03), H, t.z * (1 + kal) + rnd(-0.03, 0.03)); varsi(m, [t, t.clone().lerp(y, 0.5).add(V(rnd(-0.015, 0.015), 0, rnd(-0.015, 0.015))), y], 0.0075, 0.005, [0.85, 0.85, 0.8]);
    for (let q = 0; q < 3; q++) {
      const a2 = a + (q - 1) * 2.1 + rnd(-0.4, 0.4), p0 = t.clone().lerp(y, 0.35 + q * 0.32), L = rnd(0.12, 0.19), e = p0.clone().add(V(Math.cos(a2) * L * 0.75, L * rnd(0.55, 0.95), Math.sin(a2) * L * 0.75));
      varsi(m, [p0, e], 0.0045, 0.003, [0.95, 0.95, 0.9]); oksat.push([p0, e, a2]);
    }
  }
  for (const [p0, e, a2] of oksat) {
    for (let i = 0; i < 11; i++) {
      const f = 0.05 + i * 0.095, p = p0.clone().lerp(e, f), a = i === 10 ? a2 : a2 + i * 2.4 + rnd(-0.4, 0.4), d = V(Math.cos(a), rnd(0.15, 0.55), Math.sin(a)).normalize();
      lehti2(m, p, d, rnd(0.068, 0.088), rnd(0.03, 0.038), vari(r, p.y, 0.42, 0.06));
    }
  }
  const M = oksat.filter((_, i) => i % 2 === 0 || r() < 0.5);
  for (const [p0, e, a2] of M) {   // marjat roikkuvat oksan alta lehtien ulkopuolella
    const p = p0.clone().lerp(e, rnd(0.45, 0.8)), c = p.clone().add(V(Math.cos(a2 + 0.5) * 0.034, -0.012, Math.sin(a2 + 0.5) * 0.034));
    marja(b, c, rnd(0.0165, 0.021), rnd(0, 6), V(Math.cos(a2) * 0.4, -1, Math.sin(a2) * 0.4).normalize(), 6, [1, 1, 1]);
  }
  return [m.geo(), b.geo()];
}
// marja: kuusikulmainen pallo; ala on suunta, johon verhiön kruunu (mustikka) tai kärki (vadelma) osoittaa
function marja(m, c, R, kierto, ala, S, k, pituus = 1, profiili = [[-1, 0], [-0.62, 0.78], [0.25, 0.97], [0.86, 0.5], [0.9, 0]]) {
  const q = new THREE.Quaternion().setFromUnitVectors(UP, ala), P = profiili.map(([h, w]) => Array.from({ length: S }, (_, j) => V(Math.cos(j / S * 6.2832 + kierto) * w * R, h * R * pituus, Math.sin(j / S * 6.2832 + kierto) * w * R).applyQuaternion(q).add(c)));
  const n = profiili.length - 1;
  for (let i = 0; i < n; i++) for (let j = 0; j < S; j++) {
    const j2 = (j + 1) % S, u0 = j / S, u1 = (j + 1) / S, v0 = i / n, v1 = (i + 1) / n;
    if (profiili[i + 1][1] > 0) m.tri(P[i][j], P[i + 1][j], P[i + 1][j2], [u0, v0], [u0, v1], [u1, v1], k, 0.12);
    if (profiili[i][1] > 0) m.tri(P[i][j], P[i + 1][j2], P[i][j2], [u0, v0], [u1, v1], [u1, v0], k, 0.12);
  }
}

// Vadelma (~1,4 m): kaarelle taipuvia vesoja, kolmilehtisiä lehtiä vuorotellen ja latvoissa roikkuvia marjaterttuja
export function makeVadelma() {
  const r = makeRng(4672), m = new Mesh(), b = new Mesh(), rnd = (a, c) => a + (c - a) * r(), N = 12;
  for (let k = 0; k < N; k++) {
    const a = k / N * 6.2832 * 1.618 * 2 + rnd(-0.2, 0.2), ulos = V(Math.cos(a), 0, Math.sin(a)), H = rnd(0.95, 1.4) * (k < 3 ? 1.08 : 0.95), W = (k < 3 ? 0.2 : 0.46) * rnd(0.85, 1.2), t = ulos.clone().multiplyScalar(rnd(0.04, 0.16)).setY(-0.05);
    const K = (f) => t.clone().addScaledVector(ulos, W * f * f * 1.15).add(V(0, H * (f * 1.32 - 0.36 * f * f * f), 0));   // vesa nousee suorana ja kaartuu latvasta
    varsi(m, [0, 0.35, 0.65, 0.85, 1].map(K), 0.0125, 0.005, [0.92, 0.88, 0.85], 4);
    for (let i = 0; i < 11; i++) {
      const f = 0.14 + i * 0.085, p = K(f), aa = a + (i % 2 ? 1 : -1) * rnd(0.7, 1.35) + (i === 10 ? (i % 2 ? -1 : 1) * 0.8 : 0), d = V(Math.cos(aa), rnd(0.12, 0.42), Math.sin(aa)).normalize(), R = rnd(0.07, 0.11) * (1.2 - f * 0.4), e = p.clone().addScaledVector(d, R);
      ruoti(m, p, e, 0.004, [1, 1, 0.9]);
      const L = rnd(0.15, 0.19) * (1.18 - f * 0.38), c = vari(r, p.y, H, 0.02), s = d.clone().cross(UP).normalize();
      lehti(m, e, d.clone().setY(d.y - 0.12).normalize(), L * 1.12, L * 0.42, c, 0.3, 0.3);
      for (const q of [-1, 1]) lehti2(m, e.clone().addScaledVector(d, -R * 0.22), d.clone().multiplyScalar(0.42).addScaledVector(s, q * 0.9).normalize(), L * 0.92, L * 0.36, c, 0.3);
    }
    for (let i = 0; i < 3; i++) {   // marjaterttu latvan alla: ohut perä ja roikkuva marja
      const f = rnd(0.62, 0.98), p = K(f), aa = a + rnd(-1.5, 1.5), e = p.clone().add(V(Math.cos(aa) * rnd(0.1, 0.15), rnd(-0.03, 0.02), Math.sin(aa) * rnd(0.1, 0.15)));
      ruoti(m, p, e, 0.003, [1.05, 1.05, 0.9]);
      for (let q = i === 0 ? 2 : 1; q > 0; q--) {
        const c = e.clone().add(V(q === 2 ? rnd(-0.045, 0.045) : 0, -0.034 - (q - 1) * 0.012, q === 2 ? 0.04 : 0)), R = rnd(0.021, 0.026);
        marja(b, c, R, rnd(0, 6), V(rnd(-0.2, 0.2), -1, rnd(-0.2, 0.2)).normalize(), 7, r() < 0.18 ? [1.05, 0.9, 0.75] : [1, 1, 1], 1.2, [[-0.85, 0], [-0.72, 0.8], [0, 1], [0.72, 0.66], [1, 0]]);
      }
    }
  }
  return [m.geo(), b.geo()];
}

// Lakka (~0,2 m): pystyjä varsia, joissa pari pyöreää viisiliuskaista lehteä ja latvassa yksi iso kullankeltainen marja
export function makeLakka() {
  const r = makeRng(4673), m = new Mesh(), b = new Mesh(), rnd = (a, c) => a + (c - a) * r();
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4, R = k ? rnd(0.13, 0.36) : 0, H = rnd(0.13, 0.2), t = V(Math.cos(a) * R, -0.02, Math.sin(a) * R), y = t.clone().add(V(rnd(-0.02, 0.02), H + 0.02, rnd(-0.02, 0.02))), hedelma = k < 5;
    varsi(m, [t, y], 0.005, 0.0035, [0.95, 0.9, 0.85]);
    for (let i = 0; i < 3; i++) {
      const p = t.clone().lerp(y, 0.4 + i * 0.22), aa = a + i * 2.1 + rnd(-0.3, 0.3), d = V(Math.cos(aa), 0, Math.sin(aa)), s = V(-d.z, 0, d.x), L = rnd(0.05, 0.075) * (1.15 - i * 0.12), e = p.clone().addScaledVector(d, 0.035).add(V(0, 0.012, 0));
      ruoti(m, p, e, 0.003, [1, 0.95, 0.9]);
      const c = vari(r, p.y + 0.12, 0.3, 0.08), n = 10, P = Array.from({ length: n + 1 }, (_, j) => {   // liuskat: joka toinen reunapiste sisempänä, lehti hieman kuppimainen
        const g = (j / n - 0.5) * 5.3, w = L * (j % 2 ? 1.12 : 0.9), x = Math.cos(g) * w + L * 0.35, z = Math.sin(g) * w; return [e.clone().addScaledVector(d, x).addScaledVector(s, z).add(V(0, (j % 2 ? 0.2 : 0.42) * L - Math.max(0, x) * 0.15, 0)), [0.375 + z / L * 0.31, 0.5 + (x / L - 0.35) * 0.42]];
      }), o = e.clone().addScaledVector(d, L * 0.2);
      for (let j = 0; j < n; j++) m.tri(o, P[j][0], P[j + 1][0], [0.375, 0.42], P[j][1], P[j + 1][1], c, 0.5);
    }
    if (hedelma) {
      for (let j = 0; j < 4; j++) { const g = j / 4 * 6.2832 + a; lehti2(m, y, V(Math.cos(g), 0.35, Math.sin(g)).normalize(), 0.028, 0.008, [0.9, 0.95, 0.8], 0.3); }
      marja(b, y.clone().add(V(0, 0.018, 0)), rnd(0.021, 0.026), rnd(0, 6), UP, 7, k === 4 ? [1.1, 0.72, 0.6] : [1, 1, 1], 0.95, [[-0.8, 0], [-0.66, 0.8], [0, 1], [0.66, 0.72], [0.95, 0]]);
    }
  }
  return [m.geo(), b.geo()];
}

// Lumme (ohje 468): samat neljä lovista lehteä kuin ennen, nyt pikselipinnalla (suonet ja punertava reuna), ja terälehdistä koottu kukka
export function makeLumme() {
  const r = makeRng(4681), m = new Mesh(), n = 12;
  for (const [x, z, R, rot] of [[0, 0, 0.32, 0.4], [0.62, 0.2, 0.24, 2.2], [-0.45, 0.48, 0.27, 4.0], [0.15, -0.6, 0.2, 5.3]]) {
    const b = 0.92 + r() * 0.16, k = [b, b, b], o = V(x, 0, z), P = (j) => { const a = 0.225 + (6.2832 - 0.45) * j / n, g = a + rot - 0.225; return [V(x + Math.cos(g) * R, 0, z - Math.sin(g) * R), [0.4 + Math.cos(a) * 0.395, 0.5 + Math.sin(a) * 0.49]]; };
    for (let j = 0; j < n; j++) { const [p, u] = P(j), [q, w] = P(j + 1); m.tri(o, p, q, [0.4, 0.5], u, w, k, 1); }
  }
  const c = V(0.05, 0.012, 0.04), tera = (N, L, w, y, e, k) => { for (let j = 0; j < N; j++) { const g = j / N * 6.2832 + e, d = V(Math.cos(g), 0, Math.sin(g)), s = V(-d.z, 0, d.x), kk = c.clone().addScaledVector(d, L * 0.55).add(V(0, y * 0.35, 0)), t = c.clone().addScaledVector(d, L).add(V(0, y, 0));
    for (const q of [-1, 1]) m.tri(c, kk.clone().addScaledVector(s, q * w).add(V(0, y * 0.25, 0)), t, [0.9, 0.55], [q < 0 ? 0.83 : 0.97, 0.75], [0.9, 0.97], k, 0.5); } };
  tera(7, 0.105, 0.03, 0.035, 0, [0.94, 0.94, 0.96]); tera(6, 0.08, 0.026, 0.065, 0.45, [1, 1, 1]);
  for (let j = 0; j < 5; j++) { const p = (i) => c.clone().add(V(Math.cos(i / 5 * 6.2832) * 0.024, 0.016, Math.sin(i / 5 * 6.2832) * 0.024)); m.tri(c.clone().add(V(0, 0.04, 0)), p(j + 1), p(j), [0.9, 0.2], [0.84, 0.05], [0.96, 0.05], [1, 1, 1], 0.4); }
  return m.geo();
}
