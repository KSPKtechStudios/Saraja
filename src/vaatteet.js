// Vaatteet (ohjeet 524 ja 525): hattu, takki, housut ja saappaat nahasta, hattu ja virsut tuohesta. Jokainen on oma kappaleensa. Vaate leikataan ukon omasta vartalosta ja nostetaan irti ihosta,
// joten se taipuu samoilla luilla ja painoilla kuin iho sen alla. Reunoilla on paksuus. Virsun lesti on kudottu jalkaterän ympäri erikseen,
// koska varpaiden muoto ei saa näkyä läpi. Sama verkko ilman luita on esineen malli (kuvake, maahan pudotettu, tarkastelu).
import * as THREE from 'three';

// osa = paikka, jossa on yksi vaate kerrallaan; suoja = osuus, jonka vaate ottaa osumasta pois
export const VAATTEET = {
  nahkahattu: { osa: 'paa', suoja: 0.04 },
  nahkatakki: { osa: 'rinta', suoja: 0.12, lammin: true, valtti: ['Lämmin', '+18 %', 'Kestävyys palautuu märkänä nopeammin'] },
  nahkahousut: { osa: 'jalat', suoja: 0.06, kahina: 0.8, valtti: ['Hiljaiset', '−20 %', 'Askeleet kuuluvat eläimille lyhyemmälle'] },
  nahkasaappaat: { osa: 'jalkaterat', suoja: 0.04, suo: 0.5, valtti: ['Suolla', '−50 %', 'Upottava suo hidastaa vähemmän'] },
  tuohihattu: { osa: 'paa', suoja: 0.03, suojus: true, valtti: ['Leveä lieri', 'kuiva', 'Sade ei kastele'] },
  tuohivirsut: { osa: 'jalkaterat', suoja: 0.02, juoksu: 0.88, valtti: ['Kevyet jalassa', '−12 %', 'Juoksu vie vähemmän kestävyyttä'] },
};
export const OSAT = { paa: 'päähän', rinta: 'ylävartaloon', jalat: 'jalkoihin', jalkaterat: 'jalkateriin' };
export const onVaate = (k) => !!VAATTEET[k];
const kaikki = (p, f) => { for (const o in p.puku || {}) if (p.puku[o]) f(VAATTEET[p.puku[o]]); };
export const pukuSuoja = (p) => { let s = 0; kaikki(p, (V) => { s += V.suoja; }); return s; };
export const pukuKerroin = (p, n) => { let s = 1; kaikki(p, (V) => { s *= V[n] || 1; }); return s; };
export const pukuOn = (p, n) => { let s = false; kaikki(p, (V) => { s ||= !!V[n]; }); return s; };

const { abs, min, max, sin, cos, atan2, hypot, floor, PI } = Math, cl = (x) => min(1, max(0, x)), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const H = (a, b = 0) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - floor(s); };
const kohina = (x, s = 0) => { const i = floor(x), f = x - i, u = f * f * (3 - 2 * f); return H(i, s) * (1 - u) + H(i + 1, s) * u; };

// ---------- Kuva: 128 x 128 px, noin 100 px/m ----------
// nahka y 0-55 (koko kiertää vartalon), punos y 56-95, hihnat ja reunat y 96-111, raakanahka y 112-127
const NAHKA = [[72, 46, 30], [108, 72, 46], [138, 96, 62], [160, 116, 78], [182, 138, 96]], HARMAA = [[62, 50, 41], [88, 73, 59], [112, 94, 76], [132, 113, 92], [152, 132, 109]], TUMMA = [[44, 29, 21], [66, 44, 31], [88, 60, 42], [106, 74, 52], [126, 90, 64]], TUOHI = [[128, 92, 56], [160, 120, 76], [186, 146, 96], [200, 162, 112], [212, 178, 130]], NYORI = [206, 186, 148];
function kuva(nimi) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), im = g.createImageData(128, 128), P = nimi === 'nahkahousut' ? HARMAA : nimi === 'nahkasaappaat' ? TUMMA : NAHKA;
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    let c;
    if (y < 56) {   // nahka: isot vuodan laikut, tummuvat helmaan ja saumoihin
      const l = kohina(x / 17, 3) * 0.5 + kohina(y / 13 + x / 40, 7) * 0.5; let t = 2 + (l > 0.62 ? 1 : l < 0.34 ? -1 : 0); if (y < 2 || y > 53) t = 1;
      c = P[max(0, min(4, t))];
      const saumat = nimi === 'nahkahousut' ? [32, 96] : [30, 98];   // sivusaumat: reuna päällekkäin ja jännepistot
      for (const s of saumat) { if (x === s) c = P[0]; if (x === s + 1) c = P[3]; if (abs(x - s) <= 1 && y % 5 === 2) c = NYORI; }
      if (nimi === 'nahkatakki') {   // paikka selässä ja etuhalkio nyöreineen
        const px = x - 10, py = y - 20; if (px >= 0 && px < 13 && py >= 0 && py < 12) { const r = px === 0 || py === 0 || px === 12 || py === 11; c = r ? P[0] : HARMAA[px + py > 15 ? 2 : 3]; if ((px === 1 || px === 11 || py === 1 || py === 10) && (px + py) % 4 === 0) c = NYORI; }
        const e = abs(x - 64); if (y > 12) { if (e < 1) c = P[0]; else if (e < 2) c = P[1]; else if (e === 4) c = y % 6 < 2 ? P[0] : P[3]; const k = (y - 13) % 6; if (e < 5 && y < 53 && (k === 0 || k === 1) && abs((x - 64) * 0.35) < 1.6) c = k === 0 ? NYORI : [150, 128, 92]; }
      } else if (nimi === 'nahkahousut') { const px = x - 57, py = y - 24; if (px >= 0 && px < 16 && py >= 0 && py < 9) { const r = px === 0 || py === 0 || px === 15 || py === 8; c = r ? HARMAA[0] : NAHKA[2 + (py < 3)]; if (!r && (py === 1 || py === 7) && px % 4 === 2) c = NYORI; } }   // polvipaikka
    } else if (y < 96) {   // tuohipunos: vinot suikaleet vuorotellen päällä
      // leveät suikaleet: tumma vain alle painuvan suikaleen reunassa, muuten sävyerot ovat pieniä
      const q = 8, a = floor((x + y) / q), b = floor((x - y + 256) / q), pa = (x + y) % q, pb = (x - y + 256) % q, alla = (a + b) % 2, r = alla ? pb : pa, w = alla ? pa : pb, n = H(alla ? b : a, alla);
      let t = alla ? 2 : 3; if (n > 0.7) t++; else if (n < 0.25) t--; if (r === 0) t = 1; if (w === 0) t = 0; if (r === q - 1 && w) t = min(4, t + 1); c = TUOHI[max(0, min(4, t))];
      if (r > 1 && r < q - 1 && w > 1 && H(floor(x / 3) + 40, y) > 0.9) c = TUOHI[1];   // huokosviiruja
    } else if (y < 112) { const k = (y - 96) % 8; c = NAHKA[k === 0 ? 0 : k === 1 ? 4 : k === 7 ? 1 : 3]; if (k === 4 && x % 8 < 2) c = NYORI; } else {
      const k = y < 120 ? (y - 112) + ((x >> 3) & 1) : 0; if (y >= 120) c = P[[2, 1, 1, 0][min(3, y - 120)]]; else c = [[118, 96, 68], [150, 126, 92], [176, 152, 114], [190, 166, 128]][k === 0 ? 0 : k > 6 ? 1 : k < 3 ? 3 : 2]; }
    const i = (y * 128 + x) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t;
}

// ---------- Leikkaus ----------
// Vartalon kolmiot yhteisin kärjin: paikka, pehmeä normaali ja luut painoineen
function lahde(mesh) {
  const g = mesh.geometry, A = g.attributes, n = g.index ? g.index.count : A.position.count, M = new Map(), K = [], I = [];
  for (let i = 0; i < n; i++) {
    const k = g.index ? g.index.getX(i) : i, p = [A.position.getX(k), A.position.getY(k), A.position.getZ(k)], id = p.map((v) => Math.round(v * 4000)).join();
    let q = M.get(id); if (q === undefined) { const w = {}; for (let c = 0; c < 4; c++) { const v = A.skinWeight.getComponent(k, c), j = A.skinIndex.getComponent(k, c); if (v > 0) w[j] = (w[j] || 0) + v; } M.set(id, q = K.length); K.push({ p, n: [0, 0, 0], w, naap: new Set() }); } I.push(q);
  }
  for (let i = 0; i < n; i += 3) { const [a, b, c] = [K[I[i]], K[I[i + 1]], K[I[i + 2]]], u = a.p.map((v, j) => b.p[j] - v), w = a.p.map((v, j) => c.p[j] - v), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const q of [a, b, c]) for (let j = 0; j < 3; j++) q.n[j] += m[j]; [[a, b], [b, c], [c, a]].forEach(([x, y]) => { x.naap.add(y); y.naap.add(x); }); }
  const yks = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l); };
  for (const q of K) q.n = yks(q.n);
  // lihasten uurteet eivät painu kankaaseen: normaalit ja pinta tasoittuvat naapureiden kanssa
  for (const q of K) q.s = q.p.slice();
  for (let r = 0; r < 4; r++) { const N = K.map((q) => { const v = q.n.slice(), s = [0, 0, 0]; for (const o of q.naap) for (let j = 0; j < 3; j++) { v[j] += o.n[j] * 0.6; s[j] += o.s[j]; } const m = q.naap.size || 1; return [yks(v), q.s.map((x, j) => x * 0.45 + s[j] / m * 0.55)]; }); K.forEach((q, i) => { q.n = N[i][0]; q.s = N[i][1]; }); }
  return { K, I };
}
class Ompelu {
  constructor() { this.P = []; this.N = []; this.U = []; this.J = []; this.W = []; }
  karki(p, n, u, w) {
    const e = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), s = e.reduce((a, b) => a + b[1], 0) || 1;
    this.P.push(...p); this.N.push(...n); this.U.push((u[0]) / 128, (u[1]) / 128); for (let i = 0; i < 4; i++) { this.J.push(e[i] ? +e[i][0] : 0); this.W.push(e[i] ? e[i][1] / s : 0); }
  }
  geo() { const g = new THREE.BufferGeometry(), f = (n, T, a, c) => g.setAttribute(n, new THREE.BufferAttribute(new T(a), c)); f('position', Float32Array, this.P, 3); f('normal', Float32Array, this.N, 3); f('uv', Float32Array, this.U, 2); f('skinIndex', Uint16Array, this.J, 4); f('skinWeight', Float32Array, this.W, 4); g.computeBoundingSphere(); return g; }
  // rajat: funktiot kärjestä, >= 0 jää. irti(p) = etäisyys ihosta, uv(p) = kuvan kohta (px), reuna = reunan väri kuvasta. Ensimmäiset `jako` rajaa ovat saumoja.
  kuori(L, { rajat, irti, uv, reuna, jako = 0, mukana = () => true, tasoitus = 1, sauma = [] }) {
    const vali = (a, b, t, tag) => { const L2 = (x, y) => x.map((v, j) => v + (y[j] - v) * t), w = {}; for (const k in a.w) w[k] = a.w[k] * (1 - t); for (const k in b.w) w[k] = (w[k] || 0) + b.w[k] * t; return { p: L2(a.p, b.p), s: L2(a.s, b.s), n: L2(a.n, b.n), w, T: new Set([...a.T].filter((x) => b.T.has(x)).concat(tag)) }; };
    for (let i = 0; i < L.I.length; i += 3) {
      const K = [0, 1, 2].map((j) => L.K[L.I[i + j]]); if (!K.every(mukana)) continue;
      for (const puoli of jako ? [1, -1] : [0]) {
        let M = K.map((q) => ({ p: q.p, s: q.s, n: q.n, w: q.w, T: new Set() }));
        const R = jako ? [(q) => (q.p[0] - (jako === 2 ? 0 : 0)) * puoli, ...rajat] : rajat;
        for (let r = 0; r < R.length && M.length; r++) { const O = [], F = M.map(R[r]); for (let a = 0; a < M.length; a++) { const b = (a + 1) % M.length; if (F[a] >= 0) O.push(M[a]); if ((F[a] >= 0) !== (F[b] >= 0)) O.push(vali(M[a], M[b], F[a] / (F[a] - F[b]), jako && r === 0 ? [] : [r])); } M = O; }
        if (M.length < 3) continue;
        const X = M.map((q) => { const l = hypot(...q.n) || 1, n = q.n.map((v) => v / l), d = irti(q.p), t = tasoitus, b = q.p.map((v, j) => v + (q.s[j] - v) * t); const ulos = max(0, q.p.reduce((s, v, j) => s + (v - b[j]) * n[j], 0)); return { q, n, o: b.map((v, j) => v + n[j] * (d + ulos)), s: q.p.map((v, j) => v - n[j] * 0.004) }; });
        const u = X.map((x) => uv(x.q.p, puoli, x.n));
        for (let a = 1; a + 1 < X.length; a++) for (const c of [0, a, a + 1]) this.karki(X[c].o, X[c].n, u[c], X[c].q.w);
        for (let a = 0; a < X.length; a++) { const A = X[a], B = X[(a + 1) % X.length]; if (![...A.q.T].some((t) => B.q.T.has(t) && !sauma.includes(t))) continue;   // reunan paksuus
          const e = B.o.map((v, j) => v - A.o[j]), n = [e[1] * A.n[2] - e[2] * A.n[1], e[2] * A.n[0] - e[0] * A.n[2], e[0] * A.n[1] - e[1] * A.n[0]], l = hypot(...n) || 1, m = n.map((v) => v / l);
          const ua = u[a], ub = u[(a + 1) % X.length], z = (q, y) => [q[0], y]; for (const [V, p, y, q] of [[A, 's', 3, ua], [B, 's', 3, ub], [B, 'o', 0, ub], [A, 's', 3, ua], [B, 'o', 0, ub], [A, 'o', 0, ua]]) this.karki(V[p], m, z(q, reuna + y), V.q.w); }
      }
    }
  }
}
const kulma = (p, cx, cz) => atan2(p[0] - cx, p[2] - cz) / (2 * PI) + 0.5;   // 0,5 = edessä, 0 ja 1 = takana
// takana kulma hyppää 1 -> 0: kolmio on leikattu keskeltä, joten puoli kertoo kumpaan reunaan sauma kuuluu
const kulmaP = (p, puoli, cz) => { const k = kulma(p, 0, cz); return puoli > 0 ? (k < 0.5 ? (p[2] > cz ? 0.5 : 1) : k) : k > 0.5 ? (p[2] > cz ? 0.5 : 0) : k; };

const kaula = (q) => { const [x, y, z] = q.p, e = ss(-0.02, 0.05, z); return (1.6 - 0.1 * ss(0.13, 0.06, abs(x))) * (1 - e) + (1.445 + abs(x) * 1.15) * e - y; };
function takki(o, L, luu) {
  const aukko = (q) => 0.262 - 0.05 * ss(1.38, 1.46, q.p[1]), keski = (q) => q.p[1] > 0.86 && q.p[1] < 1.66 && abs(q.p[0]) < 0.34, irti = (p) => 0.014 + 0.012 * ss(1.2, 1.04, p[1]);
  o.kuori(L, { jako: 1, rajat: [(q) => q.p[1] - 1.03, kaula, (q) => aukko(q) - abs(q.p[0])], mukana: keski, irti: (p) => irti(p) - 0.004 * ss(0.05, 0.0, aukko({ p }) - abs(p[0])), sauma: [0, 1, 3], reuna: 120, uv: (p, s) => [kulmaP(p, s, 0.02) * 128, (1.6 - p[1]) / 0.68 * 55] });
  // käännetty kaulus
  o.kuori(L, { jako: 1, rajat: [(q) => kaula(q) + 0.004, (q) => 0.042 + 0.012 * cos(kulma(q.p, 0, 0.02) * 2 * PI + PI) * 0.6 - max(0, abs(q.p[0]) - 0.085) * 0.75 - kaula(q)], mukana: (q) => keski(q) && abs(q.p[0]) < 0.19, irti: (p) => irti(p) + 0.009, reuna: 120, uv: (p, s) => [kulmaP(p, s, 0.02) * 128, 104.5 + kaula({ p }) / 0.054 * 6] });
  // pitkät hihat: olkasauma, väljä kyynärvarsi ja käännetty suu
  const ka = (p) => atan2(p[2] + 0.025, p[1] - 1.52), kasi = (q) => abs(q.p[0]) > 0.15 && abs(q.p[0]) < 0.86 && q.p[1] > 1.3, hi = (p) => 0.016 - 0.008 * ss(0.03, -0.035, abs(p[0]) - aukko({ p })) + 0.006 * ss(0.4, 0.6, abs(p[0])), suu = (q) => 0.762 + 0.008 * kohina(ka(q.p) * 4 + 9, q.p[0] > 0 ? 3 : 6) - abs(q.p[0]);
  o.kuori(L, { jako: 1, rajat: [(q) => abs(q.p[0]) - aukko(q) + 0.04, suu], mukana: kasi, irti: hi, reuna: 120, uv: (p) => [72 + abs(ka(p)) / PI * 52, 3 + (abs(p[0]) - 0.2) * 88] });
  o.kuori(L, { jako: 1, rajat: [(q) => 0.045 - suu(q), suu], mukana: kasi, irti: (p) => hi(p) + 0.006, reuna: 120, uv: (p) => [abs(ka(p)) / PI * 60, 104.5 + suu({ p }) / 0.045 * 6] });
  // helma: yhtenäinen kaarre lantion ja reisien ympäri. Se seuraa sitä reittä, jonka puolella se on, ja venyy jalkojen välissä.
  const S = 28, Y = [1.062, 1.02, 0.97, 0.92, 0.87, 0.825, 0.785], lonkka = luu('hip'), R0 = L.K.concat(L.bokserit), R = Y.map((y, i) => {
    const V = R0.filter((q) => abs(q.p[1] - y) < 0.045 && abs(q.p[0]) < 0.24), x = max(...V.map((q) => abs(q.p[0]))), z1 = max(...V.map((q) => q.p[2])), z0 = min(...V.map((q) => q.p[2])); return { y, x: x + 0.022 + i * 0.003, z1: z1 + 0.024 + i * 0.003, z0: z0 - 0.024 - i * 0.003 }; });
  for (let k = 0; k < 2; k++) for (let i = 1; i < R.length; i++) for (const n of ['x', 'z1', 'z0']) { const j = R[min(R.length - 1, i + 1)][n]; R[i][n] = R[i][n] * 0.4 + (R[i - 1][n] + j) * 0.3; }
  const reisi = {}; for (const s of [1, -1]) for (let i = 0; i < Y.length; i++) { let b = 9; for (const q of L.K) { const d = abs(q.p[1] - Y[i]) + abs(q.p[0] - s * 0.13) * 0.6; if (d < b) { b = d; reisi[s + '_' + i] = q.w; } } }
  const karki = (i, k) => { const q = R[i], a = k / S * 2 * PI, c = cos(a), d = sin(a), p = (v) => Math.sign(v) * abs(v) ** 0.82, rosoa = i === Y.length - 1 ? 0.03 * kohina(k * 1.7, 5) : 0, x = p(d) * q.x, z = c > 0 ? p(c) * q.z1 : -p(c) * q.z0, t = ss(1.0, 0.86, q.y), o2 = ss(-0.09, 0.09, x), w = { [lonkka]: 1 - t };
    for (const [s, m] of [[1, o2], [-1, 1 - o2]]) for (const b in reisi[s + '_' + i]) w[b] = (w[b] || 0) + reisi[s + '_' + i][b] * m * t; return { p: [x, q.y + rosoa, z], w, u: [64 + ((k + S / 2) % S - S / 2) / S * 128, (1.6 - q.y) / 0.83 * 55] }; };
  const M = Y.map((_, i) => Array.from({ length: S }, (_, k) => karki(i, k))), nor = (i, k) => { const a = M[max(0, i - 1)][k % S].p, b = M[min(Y.length - 1, i + 1)][k % S].p, c = M[i][(k + 1) % S].p, d = M[i][(k + S - 1) % S].p, u = a.map((v, j) => v - b[j]), t = c.map((v, j) => v - d[j]), n = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], l = -hypot(...n) || 1; return n.map((v) => -v / l); };
  for (let i = 0; i + 1 < Y.length; i++) for (let k = 0; k < S; k++) for (const [a, b] of [[i, k], [i + 1, k], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i, k + 1]]) { const q = M[a][b % S], u = q.u.slice(); if (b === S / 2 && k === S / 2) u[0] = 0; else if (b === S / 2) u[0] = 128; o.karki(q.p, nor(a, b), u, q.w); }
  // vyö helman yläreunan päällä, solki edessä solmuna
  const vyo = [1.028, 1.031, 1.066, 1.069].map((y, i) => Array.from({ length: S }, (_, k) => { const q = M[0][k], e = i === 1 || i === 2 ? 0.009 : -0.012, l = hypot(q.p[0], q.p[2]) || 1; return { p: [q.p[0] * (1 + e / l), y, q.p[2] * (1 + e / l)], w: q.w, n: [q.p[0] / l, 0, q.p[2] / l], u: [k * 5, 119 - i * 2] }; }));
  for (let i = 0; i < 3; i++) for (let k = 0; k < S; k++) for (const [a, b] of [[i, k], [i, k + 1], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i + 1, k]]) { const q = vyo[a][b % S]; o.karki(q.p, q.n, [b * 5, q.u[1]], q.w); }
}
function housut(o, L) {
  const ylos = (q) => 1.0 - q.p[1], alas = (q) => q.p[1] - 0.13 - 0.018 * kohina(kulma(q.p, q.p[0] > 0 ? 0.115 : -0.115, 0) * 18, q.p[0] > 0 ? 2 : 4);
  const uv = (p, s) => { const k = p[1] > 0.86 ? kulmaP(p, s, 0.03) : null, y = (1.01 - p[1]) / 0.9 * 55; if (k !== null) return [k * 128, y]; const cx = s * (p[1] > 0.5 ? 0.1 : 0.118), a = atan2((p[0] - cx) * s, p[2] - 0.01 + 0.04 * ss(0.5, 0.2, p[1])) / (2 * PI); return [64 + s * a * 128, y]; };
  o.kuori(L, { jako: 1, rajat: [ylos, alas], mukana: (q) => q.p[1] < 1.06 && q.p[1] > 0.05 && abs(q.p[0]) < 0.26, irti: (p) => 0.012 + 0.01 * ss(0.62, 0.42, p[1]) + 0.006 * ss(0.3, 0.14, p[1]), reuna: 120, uv });
  o.kuori(L, { jako: 1, rajat: [(q) => q.p[1] - 0.972, (q) => 1.004 - q.p[1]], mukana: (q) => q.p[1] > 0.92 && q.p[1] < 1.06 && abs(q.p[0]) < 0.3, irti: () => 0.017, reuna: 112, uv: (p, s) => [kulmaP(p, s, 0.02) * 128, 112.5 + (1.004 - p[1]) / 0.032 * 6] });
}
function lesti(o, L, luu, { ylos = 0, uv }) {
  for (const s of [1, -1]) {
    const V = L.K.filter((q) => q.p[0] * s > 0.02 && q.p[1] < 0.16), jalka = luu('foot_' + (s > 0 ? 'l' : 'r')), palle = luu('ball_' + (s > 0 ? 'l' : 'r')), Z = [], S = 14, zs = [-0.095, -0.082, -0.05, -0.015, 0.02, 0.055, 0.09, 0.125, 0.155, 0.18, 0.2, 0.208];
    zs.forEach((z, i) => {
      const e = V.filter((q) => abs(q.p[2] - min(0.185, max(-0.075, z))) < 0.026), raja = 0.085 + ylos - 0.03 * ss(0.06, 0.15, z), kap = i === 0 || i === zs.length - 1 ? 0.55 : i === 1 || i === zs.length - 2 ? 0.86 : 1;
      let x0 = 9, x1 = -9, y1 = 0; for (const q of e) if (q.p[1] < raja + 0.02) { x0 = min(x0, q.p[0]); x1 = max(x1, q.p[0]); y1 = max(y1, min(raja, q.p[1])); }
      Z.push({ z, cx: (x0 + x1) / 2, rx: ((x1 - x0) / 2 + 0.011) * kap, y0: -0.017 + (1 - kap) * 0.02, y1: (y1 + 0.012) * (0.45 + 0.55 * kap) });
    });
    for (let r = 0; r < 2; r++) for (let i = 1; i + 1 < Z.length; i++) for (const k of ['cx', 'rx', 'y1']) Z[i][k] = Z[i][k] * 0.5 + (Z[i - 1][k] + Z[i + 1][k]) * 0.25;
    // poikkileikkaus: litteä pohja, pyöreä selkä
    const kohta = (q, a) => { const c = cos(a), d = sin(a), p = (v, n) => Math.sign(v) * abs(v) ** n; return [q.cx + p(c, 0.75) * q.rx, d < 0 ? q.y0 + (q.y1 - q.y0) * 0.32 * (1 - p(-d, 0.6)) : q.y0 + (q.y1 - q.y0) * (0.32 + 0.68 * p(d, 0.85)), q.z]; };
    const R = Z.map((q) => Array.from({ length: S }, (_, k) => kohta(q, k / S * 2 * PI))), w = (z) => { const t = ss(0.1, 0.15, z); return { [jalka]: 1 - t, [palle]: t }; };
    const nor = (i, k) => { const a = R[max(0, i - 1)][k % S], b = R[min(R.length - 1, i + 1)][k % S], c = R[i][(k + 1) % S], d = R[i][(k + S - 1) % S], u = b.map((v, j) => v - a[j]), t = c.map((v, j) => v - d[j]), n = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], l = hypot(...n) || 1; return n.map((v) => v / l); };
    const va = (i, k) => o.karki(R[i][k % S], nor(i, k), uv(Z[i].z, k / S), w(Z[i].z));
    for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < S; k++) { va(i, k); va(i, k + 1); va(i + 1, k); va(i, k + 1); va(i + 1, k + 1); va(i + 1, k); }
    for (const [i, n] of [[0, -1], [R.length - 1, 1]]) for (let k = 1; k + 1 < S; k++) for (const j of n > 0 ? [0, k, k + 1] : [0, k + 1, k]) o.karki(R[i][j], [0, 0, n], uv(Z[i].z, j / S), w(Z[i].z));
  }
}
function virsut(o, L, luu) {
  lesti(o, L, luu, { uv: (z, k) => [(z + 0.1) * 190, 57 + k * 38] });
  // paulat: raakanahkasuikaleet säären ympäri, kaksi vinoa kierrosta ristiin
  const saari = (q) => abs(q.p[0]) - 0.02, t = (q) => q.p[1] > 0.04 && q.p[1] < 0.42 && abs(q.p[0]) > 0.02, a = (p) => { const s = p[0] > 0 ? 1 : -1; return atan2((p[0] - s * 0.118) * s, p[2] + 0.035); };
  const nauha = (y, vino, l, d) => { const f = (q) => q.p[1] - y - vino * cos(a(q.p)); o.kuori(L, { rajat: [f, (q) => l - f(q), saari], mukana: t, irti: () => d, reuna: 112, tasoitus: 0.5, uv: (p) => [64 + a(p) / PI * 40, 112.5 + (l - f({ p })) / l * 6] }); };
  nauha(0.098, 0.012, 0.03, 0.008); nauha(0.15, -0.024, 0.02, 0.009); nauha(0.15, 0.024, 0.02, 0.0115); nauha(0.215, 0, 0.026, 0.009);
}
function saappaat(o, L, luu) {
  lesti(o, L, luu, { ylos: 0.012, uv: (z, k) => [(z + 0.1) * 90, k < 0.5 ? 6 + k * 40 : 1] });   // antura tumma
  const t = (q) => q.p[1] > 0.02 && q.p[1] < 0.46 && abs(q.p[0]) > 0.02, a = (p) => { const s = p[0] > 0 ? 1 : -1; return atan2((p[0] - s * 0.118) * s, p[2] + 0.035); };
  const suu = (q) => 0.335 + 0.012 * kohina(a(q.p) * 5 + 20, q.p[0] > 0 ? 1 : 2) - q.p[1], irti = (p) => 0.012 + 0.018 * ss(0.09, 0.2, p[1]);
  o.kuori(L, { rajat: [(q) => q.p[1] - 0.062, suu, (q) => 0.085 - q.p[2]], mukana: t, irti, reuna: 120, uv: (p) => [64 + abs(a(p)) / PI * 60, 4 + (0.34 - p[1]) * 150] });
  o.kuori(L, { rajat: [(q) => 0.05 - suu(q), suu], mukana: t, irti: (p) => irti(p) + 0.007, reuna: 120, uv: (p) => [abs(a(p)) / PI * 60, 40 + (suu({ p }) / 0.05) * 11] });   // käännetty varsi
  for (const [y, v, d] of [[0.122, 0.012, 0.022], [0.15, -0.014, 0.027]]) { const f = (q) => q.p[1] - y - v * cos(a(q.p)); o.kuori(L, { rajat: [f, (q) => 0.02 - f(q)], mukana: t, irti: () => d, reuna: 112, tasoitus: 0.5, uv: (p) => [64 + a(p) / PI * 40, 112.5 + (0.02 - f({ p })) / 0.02 * 6] }); }   // nilkkaremmit
}
// ---------- Hattu ----------
// Lakki istuu vinosti: edessä otsalla, takana niskassa. prof(h) = säde korkeudella h (0 suu, 1 huippu)
const HX = 0.115, HZ = 0.139, HK = 0.006, HY = 1.758, HH = 0.168, suuY = (z) => HY + (z - HK) * 0.26, prof = (h) => (1 - cl(h) ** 2.5) ** 0.62, laaka = (h) => (1 - cl(h) ** 9) ** 0.3 * (1 - 0.06 * h);
function hattu(o, luu, { teravyys, lieri, uv, vanne, muoto = prof, korkeus = HH }) {
  const w = { [luu('head')]: 1 }, S = 20, ringit = [];
  const rengas = (h, k, dy = 0) => Array.from({ length: S }, (_, i) => { const a = i / S * 2 * PI, x = sin(a) * HX * k, z = cos(a) * HZ * k * (1 + (lieri ? 0 : 0.03 * (kohina(a * 1.6 + h * 5, 3) - 0.5) * 4 * h * (1 - h))); return [x, suuY(cos(a) * HZ) * (1 - h) + (HY + korkeus) * h + dy, HK + z - (lieri ? 0 : 0.016) * h * h]; });
  for (const h of lieri ? [0, 0.3, 0.6, 0.85, 0.94, 0.985, 0.998] : [0, 0.14, 0.3, 0.46, 0.62, 0.76, 0.88, 0.96]) ringit.push([rengas(h, muoto(h) * (1 - teravyys * h * 1.6), teravyys * h * h), h]);
  const kudo = (R, uvf, ulos = 1) => { for (let r = 0; r + 1 < R.length; r++) for (let i = 0; i < S; i++) { const A = R[r][0], B = R[r + 1][0], j = (i + 1) % S, n = (q, a, b, c) => { const u = b.map((v, t) => v - a[t]), t = c.map((v, k) => v - a[k]), m = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], l = hypot(...m) || 1; return m.map((v) => v / l * ulos); };
    const m = n(0, A[i], A[j], B[i]), f = (P, k, h) => o.karki(P[k % S], m, uvf(k / S, h), w); const u0 = R[r][1], u1 = R[r + 1][1], K = [[A, i, u0], [A, i + 1, u0], [B, i, u1], [A, i + 1, u0], [B, i + 1, u1], [B, i, u1]]; for (const x of ulos > 0 ? K : K.reverse()) f(...x); } };
  kudo(ringit, uv);
  const huippu = [0, HY + korkeus + (lieri ? 0.002 : 0) + teravyys * 1.25, HK - (lieri ? 0 : 0.016)], [Y, h] = ringit.at(-1); for (let i = 0; i < S; i++) { const a = Y[i], b = Y[(i + 1) % S], n = [(a[0] + b[0]) * 4, 1, (a[2] + b[2]) * 4 - HK * 8], l = hypot(...n); for (const [p, u] of [[a, uv(i / S, h)], [b, uv((i + 1) / S, h)], [huippu, uv((i + 0.5) / S, 1)]]) o.karki(p, n.map((v) => v / l), u, w); }
  // vanne tai lieri ja sisäpuoli
  if (lieri) { kudo([[rengas(0.02, 1.42, -0.022), 0], [rengas(0.05, 1.0), 1]], (a, h) => [a * 128, 57 + h * 12]); kudo([[rengas(0.02, 1.42, -0.03), 0], [rengas(0, 0.95, -0.006), 1]], (a, h) => [a * 128, 97 + h * 6], -1); kudo([[rengas(0.02, 1.42, -0.03), 0], [rengas(0.02, 1.435, -0.026), 0.5], [rengas(0.02, 1.42, -0.022), 1]], (a, h) => [a * 128, 97 + h * 5]); }
  kudo([[rengas(0, 1.0, -0.008), 0], [rengas(0, 1.07, -0.004), 0.2], [rengas(0.15, 1.075), 0.8], [rengas(0.18, 1.0), 1]], (a, h) => [a * 128, vanne + 0.5 + (1 - h) * 6.5]);
  if (!lieri) kudo([[rengas(0, 1.0, -0.008), 0], [rengas(0.12, 0.9), 1]], (a, h) => [a * 128, 97 + h * 5], -1);
}
// pehmeä reunuslakki: leveä vaalea käänne ja korvaläpät
function nahkahattu(o, L, luu) {
  const w = { [luu('head')]: 1 }; hattu(o, luu, { teravyys: 0, vanne: 112, korkeus: HH * 0.96, uv: (a, h) => [abs(((a * 4) % 1) - 0.5) * 44 + 34 + (a > 0.5 ? 34 : 0), 52 - h * 46] });
  for (const s of [1, -1]) {
    const G = [0, 0.3, 0.6, 0.85, 1].map((t) => [-2, -1, 0, 1, 2].map((k) => { const a = s * (PI / 2 + 0.12 + k * 0.27 * (1 - 0.45 * t * t)), r = 1.05 - 0.13 * t, x = sin(a) * HX * r, z = cos(a) * HZ * r; return { p: [x, suuY(z) + 0.004 - t * 0.095, HK + z], u: [70 + k * 6, 6 + t * 18] }; }));
    for (const [d, m] of [[0, s], [-0.007, -s]]) for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) for (const [a, b] of [[i, k], [i + 1, k], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i, k + 1]]) { const q = G[a][b], n = [m, 0.1, q.p[2] * 2 * m * s], l = hypot(...n); o.karki([q.p[0] + d * s, q.p[1], q.p[2]], n.map((v) => v / l), a === 4 || b === 0 || b === 4 ? [q.u[0], d ? 100 : 99] : q.u, w); }
    const P = G[4][2].p; for (const [a, b, c] of [[[-0.005, 0], [0.005, 0], [0.004, -0.075]], [[-0.005, 0], [0.004, -0.075], [-0.004, -0.075]]]) for (const v of [a, b, c]) o.karki([P[0] - s * 0.003, P[1] + v[1], P[2] + v[0]], [s, 0, 0], [20, 116], w);   // solmimanauha
  }
}
const tuohihattu = (o, L, luu) => hattu(o, luu, { teravyys: 0, lieri: true, muoto: laaka, korkeus: 0.135, vanne: 104, uv: (a, h) => [a * 112, 95 - h * 36] });
// Hatun alla tukka painuu lakin sisään. A = tukan paikat lepoasennossa, palauttaa uudet.
export function painaTukka(A) {
  const B = A.slice(); for (let i = 0; i < B.length; i += 3) { const x = B[i], y = B[i + 1], z = B[i + 2] - HK, y0 = suuY(z), h = (y - y0) / (HY + HH - y0); if (h < -0.03) continue;
    const s = hypot(x / HX, z / HZ), raja = prof(min(h, 0.8)) * 0.9; if (s > raja) { B[i] = x * raja / s; B[i + 2] = HK + z * raja / s; } B[i + 1] = min(y, HY + 0.124); } return B;
}

const TEKIJAT = { nahkahattu, nahkatakki: takki, nahkahousut: housut, nahkasaappaat: saappaat, tuohihattu, tuohivirsut: virsut };
// Takin alle jäävä iho jätetään piirtämättä, koska kainalon poimu työntyisi muuten kankaan läpi. Kärkitiedot ovat yhteiset, vain kolmioluettelo vaihtuu.
let ihot = null;
function ihoton(g) {
  const A = g.attributes.position, n = g.index ? g.index.count : A.count, I = [], k = (i) => (g.index ? g.index.getX(i) : i);
  const alla = (i) => { const p = [A.getX(i), A.getY(i), A.getZ(i)]; return p[1] > 1.02 && abs(p[0]) < 0.71 && kaula({ p }) > 0.035; };
  for (let i = 0; i < n; i += 3) { const t = [k(i), k(i + 1), k(i + 2)]; if (!t.every(alla)) I.push(...t); }
  const u = new THREE.BufferGeometry(); for (const a in g.attributes) u.setAttribute(a, g.attributes[a]); u.setIndex(I); u.boundingSphere = g.boundingSphere; u.boundingBox = g.boundingBox; return { koko: g, u };
}
const valmiit = {};   // tunniste -> { g, m }

/** Kutsutaan kerran, kun ukon malli on ladattu (models.js), ennen kuin sitä kopioidaan. Palauttaa materiaalit (kastuminen, wet.js). */
export function teeVaatteet(scene) {
  let v = null; scene.traverse((o) => { if (o.isSkinnedMesh && o.name === 'vartalo') v = o; });
  const L = lahde(v); { const A = scene.getObjectByName('alushousut').geometry.attributes.position; L.bokserit = Array.from({ length: A.count }, (_, i) => ({ p: [A.getX(i), A.getY(i), A.getZ(i)] })); }
  const luu = (n) => v.skeleton.bones.findIndex((b) => b.name.endsWith('_' + n)), mats = [];
  for (const k in TEKIJAT) {
    const o = new Ompelu(); TEKIJAT[k](o, L, luu); const g = o.geo(), m = new THREE.MeshPhongMaterial({ map: kuva(k), specular: 0x000000, shininess: 38, side: THREE.DoubleSide });
    const s = new THREE.SkinnedMesh(g, m); s.name = 'vaate_' + k; s.userData.vaate = k; s.visible = false; s.castShadow = true; s.bind(v.skeleton, v.bindMatrix); s.position.copy(v.position); s.quaternion.copy(v.quaternion); s.scale.copy(v.scale); v.parent.add(s); mats.push(m); valmiit[k] = { g, m };
  }
  return mats;
}
/** Puku näkyviin hahmon kopiolle. Boksereiden päällä housut korvaavat ne. */
export function pueMalli(model, puku = {}) {
  const avain = Object.values(puku).join(); if (model.userData.puku === avain) return; model.userData.puku = avain;
  model.traverse((o) => { const k = o.userData.vaate; if (k) o.visible = puku[VAATTEET[k].osa] === k; else if (o.name === 'vartalo' && o.isSkinnedMesh) { ihot ||= ihoton(o.geometry); o.geometry = puku.rinta ? ihot.u : ihot.koko; } else if (o.name === 'alushousut') o.visible = !puku.jalat; });
}
/** Esineen malli ilman ukkoa */
export function vaateMalli(k) {
  const g = new THREE.Group(), V = valmiit[k]; if (!V) return g; V.oma ||= V.m.clone();
  const m = new THREE.Mesh(V.g, V.oma); V.g.computeBoundingBox(); const c = V.g.boundingBox.getCenter(new THREE.Vector3()), r = { paa: 1, jalkaterat: 0.85 }[VAATTEET[k].osa] || 0.62; m.scale.setScalar(r); m.position.copy(c).multiplyScalar(-r); m.castShadow = true; g.add(m); g.name = k; return g;
}
/** Tallennuksesta: vain vaatteet, jotka ovat repussa */
export const luePuku = (d, inv) => { const o = {}; for (const k of d || []) if (VAATTEET[k] && inv.count(k)) o[VAATTEET[k].osa] = k; return o; };
