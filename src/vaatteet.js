// Vaatteet (ohjeet 524 ja 525): hattu, takki, housut ja saappaat nahasta, hattu ja virsut tuohesta. Jokainen on oma kappaleensa. Vaate leikataan ukon omasta vartalosta ja nostetaan irti ihosta,
// joten se taipuu samoilla luilla ja painoilla kuin iho sen alla. Reunoilla on paksuus. Virsun lesti on kudottu jalkaterän ympäri erikseen,
// koska varpaiden muoto ei saa näkyä läpi. Sama verkko ilman luita on esineen malli (kuvake, maahan pudotettu, tarkastelu).
import * as THREE from 'three';

// osa = paikka, jossa on yksi vaate kerrallaan; suoja = osuus, jonka vaate ottaa osumasta pois
export const VAATTEET = {
  nahkahattu: { osa: 'paa', suoja: 0.03 },
  nahkatakki: { osa: 'rinta', suoja: 0.08, lammin: true, valtti: ['Lämmin', '+18 %', 'Kestävyys palautuu märkänä nopeammin'] },
  nahkahousut: { osa: 'jalat', suoja: 0.05, kahina: 0.8, valtti: ['Hiljaiset', '−20 %', 'Askeleet kuuluvat eläimille lyhyemmälle'] },
  nahkasaappaat: { osa: 'jalkaterat', suoja: 0.03, suo: 0.5, valtti: ['Suolla', '−50 %', 'Upottava suo hidastaa vähemmän'] },
  tuohihattu: { osa: 'paa', suoja: 0.02, suojus: true, valtti: ['Leveä lieri', 'kuiva', 'Sade ei kastele'] },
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

// ---------- Kuva: 128 x 256 px, noin 100 px/m ----------
// mokka y 0-55, tuohipunos y 56-95, hihna tikkauksin y 96-111, raakanahka y 112-119, reunat y 120-123, turkis y 128-159 (tyvi ylhäällä), tumma nahka y 160-215, luu y 224-231, vyö y 232-247
const NAHKA = [[42, 29, 22], [67, 46, 34], [93, 65, 48], [114, 82, 61], [140, 104, 79]], MOKKA = [[70, 59, 49], [94, 81, 67], [116, 101, 84], [133, 117, 98], [150, 134, 113]], TURKIS = [[58, 48, 40], [92, 79, 67], [130, 116, 100], [166, 152, 134], [200, 188, 170]], TUOHI = [[110, 80, 50], [142, 106, 68], [168, 130, 86], [184, 146, 100], [198, 164, 118]], RAAKA = [[84, 68, 50], [116, 96, 72], [142, 121, 93], [160, 138, 108]], NYORI = [184, 164, 128];
const HOUSU = [[66, 47, 34], [88, 64, 46], [106, 79, 57], [119, 90, 66], [136, 106, 79]], HOUSU2 = [[52, 35, 25], [72, 49, 35], [92, 64, 46], [106, 76, 55], [124, 91, 67]];
const KYPARA = [[44, 26, 19], [66, 39, 28], [87, 53, 38], [106, 67, 48], [130, 87, 63]], TUOHI2 = [[76, 57, 41], [97, 74, 53], [109, 84, 61], [119, 93, 68], [132, 105, 79]];
const VUOTA = [[66, 54, 42], [96, 79, 61], [124, 104, 80], [143, 122, 95], [160, 139, 111]], VUOTA2 = [[45, 36, 28], [67, 53, 41], [88, 70, 54], [107, 87, 67], [127, 105, 82]], KARUT = { nahkahattu: 1, nahkatakki: 1, nahkasaappaat: 1 };
// Karun nahan pinta: lyhyitä syitä limittäin riveissä (tumma viiru, alla vaalea reuna), pitkiä ryppyjä ja laikkujen reunoissa vuorottelevat pikselit
function syy(x, v, l) {
  const R = floor(v / 4), X = x + (R % 2) * 3, C = floor(X / 6), px = X % 6, py = v % 4, h = H(C, R + 50), a = floor(H(C, R * 3 + 7) * 3), n = 2 + floor(H(C + 9, R) * 3); let t = 0;
  if (h > 0.25 && px >= a && px < a + n) { if (py === 1) t = h > 0.85 ? -2 : -1; else if (py === 2 && h > 0.5) t = 1; }
  const k = (v + floor(3 * sin(x / 9) + 2 * sin(x / 4 + 1))) % 19, o = kohina(x / 11, 40 + floor(v / 19)); if (o > 0.55) { if (k === 7) t = -2; else if (k === 8) t = 1; }
  if ((abs(l - 0.62) < 0.035 || abs(l - 0.34) < 0.035) && (x + v) % 2) t += l > 0.5 ? 1 : -1;
  return t;
}
function kuva(nimi) {
  const T = nimi === 'tuohihattu' ? TUOHI2 : TUOHI, karu = nimi in KARUT, N = nimi === 'nahkahattu' ? KYPARA : nimi === 'nahkahousut' ? HOUSU2 : karu ? VUOTA2 : NAHKA, M = nimi === 'nahkahousut' ? HOUSU : karu ? VUOTA : MOKKA;
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const g = cv.getContext('2d'), im = g.createImageData(128, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) {
    let c = N[1];
    if (y < 56) {   // mokka: laimeat laikut ja vinot poimut
      const l = kohina(x / 19, 3) * 0.5 + kohina(y / 12 + x / 50, 7) * 0.5, f = (y + 3 * sin(x / 8) + x * 0.15) % 12; let t = 2 + (l > 0.64 ? 1 : l < 0.32 ? -1 : 0); if (!karu) { if (f < 1) t--; else if (f < 2) t++; }
      if (karu) t += syy(x, y, l); if (y < 3 || y > 51) t--; c = M[max(0, min(4, t))]; if (nimi !== 'nahkahousut') { if (x === 98 || x === 30) c = M[0]; if ((x === 97 || x === 31) && y % 5 === 2) c = NYORI; }
      if (karu) { for (const q of [30, 98]) if (abs(x - q) <= 2 && y % 6 === (x > q ? 3 : 2)) c = RAAKA[2];   // harvat, vinot pistot
      }
    } else if (y < 96) {   // tuohipunos: vinot suikaleet vuorotellen päällä. Tumma vain alle painuvan suikaleen reunassa
      const q = 8, a = floor((x + y) / q), b = floor((x - y + 256) / q), pa = (x + y) % q, pb = (x - y + 256) % q, alla = (a + b) % 2, r = alla ? pb : pa, w = alla ? pa : pb, n = H(alla ? b : a, alla);
      let t = alla ? 2 : 3; if (n > 0.7) t++; else if (n < 0.25) t--; if (r === 0) t = 1; if (w === 0) t = 0; if (r === q - 1 && w) t = min(4, t + 1); c = T[max(0, min(4, t))];
      if (r > 1 && r < q - 1 && w > 1 && H(floor(x / 3) + 40, y) > 0.9) c = T[1];   // huokosviiruja
    } else if (y < 112) { const k = (y - 96) % 8; c = N[k === 0 ? 0 : k === 1 ? 3 : k === 7 ? 0 : 2]; if ((k === 2 || k === 6) && x % 4 < 2) c = RAAKA[1]; }
    else if (y < 120) { const k = y - 112 + ((x >> 3) & 1); c = RAAKA[k === 0 ? 0 : k > 6 ? 1 : k < 3 ? 3 : 2]; }
    else if (y < 128) c = N[[3, 2, 1, 0][min(3, y - 120)]];
    else if (y < 160) {   // turkis: pystyt karvasäikeet, tyvi tumma ja kärki vaalea
      const h = (y - 128) / 31, k = H(floor(x / 2), 11) * 0.9 + H(x, 5) * 0.5; c = TURKIS[max(0, min(4, floor(h * 3.6 + k * 1.5 - 0.35)))];
    } else if (y < 216) {   // tumma nahka: isot laikut, kulunut keskeltä, tummuu reunoihin
      const v = y - 160, l = kohina(x / 15, 13) * 0.55 + kohina(v / 11 + x / 60, 17) * 0.45; let t = 2 + (l > 0.63 ? 1 : l < 0.33 ? -1 : 0); if (v < 3 || v > 51) t--; if (karu) t += syy(x + 31, v, l); else if (H(floor(x / 5), v) > 0.965) t++; c = N[max(0, min(4, t))];
      if (nimi === 'turkistakki') { const e = abs(x - 64), k = (v - 10) % 7; if (v > 9 && v < 47) { if (e < 1) c = N[0]; else if (e < 2) c = N[1]; else if (e === 5) c = N[v % 7 < 2 ? 0 : 3]; if (e < 6 && (k === 0 || k === 1)) c = k ? RAAKA[1] : RAAKA[3]; } }
    } else if (y >= 232 && (karu || nimi === 'nahkahousut')) { const k = y - 232; c = k > 15 || k === 0 || k === 15 ? [52, 31, 20] : k === 1 ? [142, 92, 58] : (k === 3 || k === 12) && x % 5 < 2 ? RAAKA[3] : H(floor(x / 9), k >> 2) > 0.72 ? [96, 58, 36] : [116, 72, 45];   // ensimmäinen vyö: punaruskea, tikattu
    } else if (y >= 232) { const k = y - 232; c = k > 15 ? N[0] : k === 0 || k === 15 ? N[1] : k === 1 ? [176, 138, 98] : k === 14 ? [104, 74, 50] : (k === 3 || k === 12) && x % 4 < 2 ? RAAKA[3] : H(floor(x / 9), k >> 2) > 0.75 ? [128, 92, 62] : [146, 108, 74];   // vyö: vaaleampi kulunut nahka
    } else c = y < 224 ? N[0] : [[150, 138, 116], [186, 174, 150], [208, 198, 176]][min(2, (y - 224) >> 1)];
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
    this.P.push(...p); this.N.push(...n); this.U.push(u[0] / 128, u[1] / 256); for (let i = 0; i < 4; i++) { this.J.push(e[i] ? +e[i][0] : 0); this.W.push(e[i] ? e[i][1] / s : 0); }
  }
  geo() { const g = new THREE.BufferGeometry(), f = (n, T, a, c) => g.setAttribute(n, new THREE.BufferAttribute(new T(a), c)); f('position', Float32Array, this.P, 3); f('normal', Float32Array, this.N, 3); f('uv', Float32Array, this.U, 2); f('skinIndex', Uint16Array, this.J, 4); f('skinWeight', Float32Array, this.W, 4); g.computeBoundingSphere(); return g; }
  // rajat: funktiot kärjestä, >= 0 jää. irti(p) = etäisyys ihosta, uv(p) = kuvan kohta (px), reuna = reunan väri kuvasta. Ensimmäiset `jako` rajaa ovat saumoja.
  kuori(L, { rajat, irti, uv, reuna, jako = 0, mukana = () => true, tasoitus = 1, sauma = [] }) {
    const vali = (a, b, t, tag) => { const L2 = (x, y) => x.map((v, j) => v + (y[j] - v) * t), w = {}; for (const k in a.w) w[k] = a.w[k] * (1 - t); for (const k in b.w) w[k] = (w[k] || 0) + b.w[k] * t; return { p: L2(a.p, b.p), s: L2(a.s, b.s), n: L2(a.n, b.n), w, T: new Set([...a.T].filter((x) => b.T.has(x)).concat(tag)) }; };
    for (let i = 0; i < L.I.length; i += 3) {
      const k0 = L.K[L.I[i]]; if (!mukana(k0)) continue; const K = [k0, L.K[L.I[i + 1]], L.K[L.I[i + 2]]]; if (!mukana(K[1]) || !mukana(K[2]) || rajat.some((f) => f(K[0]) < 0 && f(K[1]) < 0 && f(K[2]) < 0)) continue;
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
// Vartalon pinta säteellä: uloin osuma suunnasta d pisteestä o
function sade(L, o, d, tMax = 0.45) {
  if (!L.T) { const n = L.I.length / 3, T = L.T = new Float64Array(n * 9); for (let i = 0; i < n; i++) { const a = L.K[L.I[i * 3]].p, b = L.K[L.I[i * 3 + 1]].p, c = L.K[L.I[i * 3 + 2]].p; for (let j = 0; j < 3; j++) { T[i * 9 + j] = a[j]; T[i * 9 + 3 + j] = b[j] - a[j]; T[i * 9 + 6 + j] = c[j] - a[j]; } } }
  const T = L.T, [dx, dy, dz] = d, [ox, oy, oz] = o; let best = null, bt = 0;
  for (let i = 0; i < T.length; i += 9) {
    const qx = ox - T[i], qy = oy - T[i + 1], qz = oz - T[i + 2]; if (qx * qx + qy * qy + qz * qz > 0.36) continue;
    const ex = T[i + 3], ey = T[i + 4], ez = T[i + 5], fx = T[i + 6], fy = T[i + 7], fz = T[i + 8], hx = dy * fz - dz * fy, hy = dz * fx - dx * fz, hz = dx * fy - dy * fx, k = ex * hx + ey * hy + ez * hz; if (abs(k) < 1e-12) continue;
    const u = (qx * hx + qy * hy + qz * hz) / k; if (u < 0 || u > 1) continue; const mx = qy * ez - qz * ey, my = qz * ex - qx * ez, mz = qx * ey - qy * ex, v = (dx * mx + dy * my + dz * mz) / k; if (v < 0 || u + v > 1) continue;
    const t = (fx * mx + fy * my + fz * mz) / k; if (t > 0 && t < tMax && t > bt) { bt = t; const c = i / 3; best = { t, A: L.K[L.I[c]], B: L.K[L.I[c + 1]], C: L.K[L.I[c + 2]], u, v }; }
  }
  if (!best) return null; const { t, A, B, C, u, v } = best, w = {}; for (const [q, m] of [[A, 1 - u - v], [B, u], [C, v]]) for (const b in q.w) w[b] = (w[b] || 0) + q.w[b] * m;
  return { p: o.map((x, j) => x + d[j] * t), n: A.n.map((x, j) => x * (1 - u - v) + B.n[j] * u + C.n[j] * v), w };
}
const yks = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l); }, ero = (a, b) => a.map((v, j) => v - b[j]), risti = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const seka = (a, b, t) => { const w = {}; for (const k in a) w[k] = a[k] * (1 - t); for (const k in b) w[k] = (w[k] || 0) + b[k] * t; return w; };
// Ruudukko F(a, t): a kiertää (0-1, 0 edessä), t kulkee tyvestä (0) reunaan (1) ja jatkuu sen yli suoraan
function ruudukko(na, nt, f) {
  let R = Array.from({ length: nt + 1 }, (_, i) => Array.from({ length: na }, (_, k) => f(k / na, i / nt)));
  for (let r = 0; r < 2; r++) R = R.map((X, i) => X.map((q, k) => { const o = [X[(k + 1) % na], X[(k + na - 1) % na], R[max(0, i - 1)][k], R[min(nt, i + 1)][k]]; return { w: q.w, p: q.p.map((v, j) => v * 0.5 + o.reduce((s, x) => s + x.p[j], 0) * 0.125), n: q.n.map((v, j) => v * 0.5 + o.reduce((s, x) => s + x.n[j], 0) * 0.125) }; }));
  const G = (a, t) => { const x = ((a % 1 + 1) % 1) * na, k = floor(x), u = x - k, y = cl(t) * nt, i = min(nt - 1, floor(y)), v = y - i, A = R[i][k % na], B = R[i][(k + 1) % na], C = R[i + 1][k % na], D = R[i + 1][(k + 1) % na], s = (n) => A[n].map((q, j) => (q * (1 - u) + B[n][j] * u) * (1 - v) + (C[n][j] * (1 - u) + D[n][j] * u) * v); return { p: s('p'), n: yks(s('n')), w: seka(seka(A.w, B.w, u), seka(C.w, D.w, u), v) }; };
  return (a, t) => { if (t <= 1) return G(a, max(0, t)); const e = G(a, 1), d = G(a, 0.86); return { ...e, p: e.p.map((v, j) => v + (v - d.p[j]) * (t - 1) / 0.14) }; };
}
// Turkis: limittäisiä suippoja karvatupsuja riveittäin. n = tupsuja kierroksella, pit = tupsun pituus t-yksikköinä, nosto = kärjen etäisyys pinnasta
function turkis(o, F, { a0 = 0, a1 = 1, n = 26, rivit = 5, t0 = 0, t1 = 0.8, pit = 0.34, pohja = 0.01, nosto = 0.026, s = 0 }) {
  for (let i = 0; i < rivit; i++) for (let k = 0; k < n; k++) {
    const h = (q) => H(k + i * 41 + s * 7, q), da = (a1 - a0) / n, a = a0 + (k + 0.5 + (i % 2) * 0.5 - (a1 - a0 < 1 ? 0.25 : 0) + (h(1) - 0.5) * 0.4) * da, t = t0 + (t1 - t0) * i / max(1, rivit - 1) + (h(2) - 0.5) * 0.05, l = pit * (0.8 + 0.45 * h(3)), w = da * (0.72 + 0.2 * h(4)), v = (h(5) - 0.5) * da * 0.9;
    const V = [[a - w, t, pohja], [a + w, t, pohja], [a + w * 0.7 + v * 0.5, t + l * 0.55, pohja + nosto * 0.75], [a - w * 0.7 + v * 0.5, t + l * 0.55, pohja + nosto * 0.75], [a + v, t + l, pohja + nosto * (0.7 + 0.5 * h(6))]].map(([x, y, d]) => { const q = F(x, y); return { ...q, p: q.p.map((c, j) => c + q.n[j] * d) }; });
    const u0 = floor(h(7) * 14) * 8, U = [[u0, 133], [u0 + 7, 133], [u0 + 7, 148], [u0, 148], [u0 + 3.5, 158]], m = yks(V[4].n.map((c, j) => c + (V[1].p[j] - V[0].p[j]) * (h(8) - 0.5) * 9));
    for (const T of [[0, 3, 1], [1, 3, 2], [3, 4, 2]]) for (const c of T) o.karki(V[c].p, m, U[c], V[c].w);
  }
}
// Levy ruudukon päällä paksuudella: kulmat a0-a1, alareuna ala(u) kun u = -1..1
function levy(o, F, { a0, a1, t0 = 0, ala, irti, paksu = 0.007, uv, na = 5, nt = 5 }) {
  const P = Array.from({ length: nt + 1 }, (_, i) => Array.from({ length: na + 1 }, (_, k) => { const u = k / na * 2 - 1, a = a0 + (a1 - a0) * k / na, t = t0 + (ala(u) - t0) * i / nt, q = F(a, t); return { w: q.w, n: q.n, o: q.p.map((v, j) => v + q.n[j] * irti), s: q.p.map((v, j) => v + q.n[j] * (irti - paksu)), u: uv(k / na, i / nt, a) }; }));
  for (let i = 0; i < nt; i++) for (let k = 0; k < na; k++) for (const [a, b] of [[i, k], [i + 1, k], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i, k + 1]]) { const q = P[a][b]; o.karki(q.o, q.n, q.u, q.w); }
  const R = [...P.map((X) => X[0]), ...P[nt].slice(1), ...P.map((X) => X[na]).reverse().slice(1)]; for (let i = 0; i + 1 < R.length; i++) { const A = R[i], B = R[i + 1], n = yks(risti(A.n, ero(B.o, A.o))); for (const [q, f, y] of [[A, 'o', 120], [A, 's', 123], [B, 's', 123], [A, 'o', 120], [B, 's', 123], [B, 'o', 120]]) o.karki(q[f], n, [q.u[0], y], q.w); }
}
// Luunappula: särmikäs tappi pisteessä p suuntaan d
function nappula(o, p, d, pit, sade2, w, n0) {
  d = yks(d); const e = yks(risti(d, n0)), f = yks(risti(e, d)), K = 6, Y = [[-0.5, 0.35], [-0.38, 0.95], [-0.1, 0.7], [0.1, 0.7], [0.38, 1], [0.5, 0.4]], R = Y.map(([y, r]) => Array.from({ length: K }, (_, k) => { const a = k / K * 2 * PI; return p.map((v, j) => v + d[j] * y * pit + (e[j] * cos(a) + f[j] * sin(a)) * r * sade2); }));
  for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < K; k++) { const a = (k + 0.5) / K * 2 * PI, n = e.map((v, j) => v * cos(a) + f[j] * sin(a)), j = (k + 1) % K; for (const [q, y] of [[R[i][k], 226], [R[i + 1][k], 229], [R[i + 1][j], 229], [R[i][k], 226], [R[i + 1][j], 229], [R[i][j], 226]]) o.karki(q, n, [20 + k * 6, y], w); }
  for (const [X, z] of [[R[0], -1], [R.at(-1), 1]]) for (let k = 1; k + 1 < K; k++) for (const c of [0, k, k + 1]) o.karki(X[c], d.map((v) => v * z), [20, 228], w);
}
// Takin helman pinta: kaarre lantion ja reisien ympäri
function helma(L, luu) {
  const Y = [1.062, 1.02, 0.97, 0.92, 0.87, 0.82, 0.77], lonkka = luu('hip'), R0 = L.K.concat(L.bokserit), R = Y.map((y, i) => { const V = R0.filter((q) => abs(q.p[1] - y) < 0.045 && abs(q.p[0]) < 0.24), x = max(...V.map((q) => abs(q.p[0]))), z1 = max(...V.map((q) => q.p[2])), z0 = min(...V.map((q) => q.p[2])); return { y, x: x + 0.018 + i * 0.004, z1: z1 + 0.02 + i * 0.004, z0: z0 - 0.02 - i * 0.004 }; });
  for (let k = 0; k < 2; k++) for (let i = 1; i < R.length; i++) for (const n of ['x', 'z1', 'z0']) { const j = R[min(R.length - 1, i + 1)][n]; R[i][n] = R[i][n] * 0.4 + (R[i - 1][n] + j) * 0.3; }
  const reisi = {}; for (const s of [1, -1]) Y.forEach((y, i) => { let b = 9; for (const q of L.K) { const d = abs(q.p[1] - y) + abs(q.p[0] - s * 0.13) * 0.6; if (d < b) { b = d; reisi[s + '_' + i] = q.w; } } });
  return ruudukko(32, Y.length - 1, (a, t) => { const i = Math.round(t * (Y.length - 1)), q = R[i], c = cos(a * 2 * PI), d = sin(a * 2 * PI), e = (v) => Math.sign(v) * abs(v) ** 0.82, x = e(d) * q.x, z = c > 0 ? e(c) * q.z1 : -e(-c) * q.z0 * -1, zz = c > 0 ? z : abs(e(c)) * q.z0, o2 = ss(-0.09, 0.09, x), m = ss(1.0, 0.86, q.y); return { p: [x, q.y, zz], n: yks([d / q.x, 0.12, c / (c > 0 ? q.z1 : -q.z0)]), w: seka({ [lonkka]: 1 }, seka(reisi['-1_' + i], reisi['1_' + i], o2), m) }; });
}
// ---------- Jemma: myöhemmän pelin turkisasu (ohje 528) ----------
function turkistakki(o, L, luu) {
  const aukko = (q) => 0.262 - 0.05 * ss(1.38, 1.46, q.p[1]), keski = (q) => q.p[1] > 0.86 && q.p[1] < 1.66 && abs(q.p[0]) < 0.34, irti = (p) => 0.011 + 0.01 * ss(1.2, 1.04, p[1]), kU = (p, s) => kulmaP(p, s, 0.02) * 128, tumma = (p) => 160 + (1.6 - p[1]) / 0.58 * 55;
  // 1. mokkapaita: vartalo ja pitkät hihat
  o.kuori(L, { jako: 1, rajat: [(q) => q.p[1] - 1.03, kaula, (q) => aukko(q) - abs(q.p[0])], mukana: keski, irti: (p) => irti(p) - 0.003 * ss(0.05, 0.0, aukko({ p }) - abs(p[0])), sauma: [0, 1, 3], reuna: 120, uv: (p, s) => [kU(p, s), (1.6 - p[1]) / 0.68 * 55] });
  const ka = (p) => atan2(p[2] + 0.025, p[1] - 1.52), kasi = (q) => abs(q.p[0]) > 0.15 && abs(q.p[0]) < 0.86 && q.p[1] > 1.3, hi = (p) => 0.012 - 0.005 * ss(0.03, -0.035, abs(p[0]) - aukko({ p })) + 0.009 * ss(0.36, 0.5, abs(p[0])), suu = (q) => 0.755 - abs(q.p[0]);
  o.kuori(L, { jako: 1, rajat: [(q) => abs(q.p[0]) - aukko(q) + 0.04, suu], mukana: kasi, irti: hi, tasoitus: 1.3, reuna: 120, uv: (p) => [36 + abs(ka(p)) / PI * 56, 3 + (abs(p[0]) - 0.2) * 88] });
  // 2. rannesuojat: tumma nahka ja raakanahkasiteet
  const ran = (a, b, d, uv, reuna = 120) => o.kuori(L, { jako: 1, rajat: [(q) => abs(q.p[0]) - a - 0.012 * cos(ka(q.p)), (q) => b - abs(q.p[0])], mukana: kasi, irti: (p) => hi(p) + d, reuna, uv });
  ran(0.575, 0.765, 0.007, (p) => [abs(ka(p)) / PI * 58, 164 + (abs(p[0]) - 0.56) * 210]);
  for (const x of [0.605, 0.66, 0.715]) ran(x, x + 0.017 + 0.012, 0.012, (p) => [abs(ka(p)) / PI * 60, 112.5 + cl((abs(p[0]) - x) / 0.03) * 6], 112);
  // 3. tumma nahkaliivi paidan päällä, edessä nyöritys
  o.kuori(L, { jako: 1, rajat: [(q) => q.p[1] - 1.03, (q) => kaula(q) - 0.006, (q) => 0.3 - 0.125 * ss(1.2, 1.36, q.p[1]) - abs(q.p[0])], mukana: keski, irti: (p) => irti(p) + 0.009, reuna: 120, uv: (p, s) => [kU(p, s), tumma(p)] });
  // 4. helma: mokkahelma ja sen päällä nahkaliuskat. Se seuraa sitä reittä, jonka puolella se on, ja venyy jalkojen välissä.
  const F = helma(L, luu);
  const S = 28; for (let i = 0; i < 6; i++) for (let k = 0; k < S; k++) for (const [a, b] of [[i, k], [i + 1, k], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i, k + 1]]) { const q = F(b / S, a / 6), y = a === 6 ? 0.028 * kohina((b % S) * 1.7, 5) : 0; o.karki([q.p[0], q.p[1] + y, q.p[2]], q.n, [(b / S * 128 + 64), 14 + a * 6.8], q.w); }
  for (const [c, h, al] of [[25, 21, 0.76], [71, 20, 0.86], [118, 22, 0.86], [-25, 21, 0.76], [-71, 20, 0.86], [-118, 22, 0.86], [180, 35, 0.8]]) levy(o, F, { a0: (c - h) / 360, a1: (c + h) / 360, ala: (u) => al - 0.1 * u * u - 0.05 * abs(u) + 0.02 * H(c, floor(u * 3)), irti: 0.011, uv: (u, t) => [(c > 0 ? 76 : 6) + u * 46, 163 + t * 50] });
  // 5. leveä vyö, luunappula ja roikkuva hihnanpää
  const V = (a, y, e) => { const q = F(a, 0), l = hypot(q.p[0], q.p[2]) || 1; return { p: [q.p[0] * (1 + e / l), y, q.p[2] * (1 + e / l)], n: yks([q.p[0], 0, q.p[2]]), w: q.w }; };
  const vy = [[1.004, 0.004, 247], [1.006, 0.024, 246.5], [1.08, 0.022, 232.5], [1.083, 0.0, 232]]; for (let i = 0; i < 3; i++) for (let k = 0; k < S; k++) for (const [a, b] of [[i, k], [i, k + 1], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i + 1, k]]) { const q = V(b / S, vy[a][0], vy[a][1]); o.karki(q.p, q.n, [b * 4, vy[a][2]], q.w); }
  const e0 = V(0.012, 1.043, 0.036); nappula(o, e0.p, [0.12, 1, 0], 0.07, 0.0095, e0.w, [0, 0, 1]);
  levy(o, F, { a0: 0.02, a1: 0.047, ala: () => 0.62, irti: 0.028, paksu: 0.004, na: 1, nt: 4, uv: (u, t) => [t * 40, 234 + u * 12] });
  // 6. turkisviitta hartioilla: pohja ja karvatupsut
  const keskus = [0, 1.25, 0.015], N = ruudukko(40, 9, (a, t) => { const f = a * 2 * PI, side = abs(sin(f)) ** 1.25, th = (78 - t * (78 - (cos(f) > 0 ? 42 : 31) * (1 - side) - 41 * side)) * PI / 180, d = [sin(f) * cos(th), sin(th), cos(f) * cos(th)]; return sade(L, keskus, d) || { p: keskus.map((v, j) => v + d[j] * 0.3), n: d, w: { [luu('spine_03')]: 1 } }; });
  const e1 = [0.006, 0.026, 0.03, 0.03, 0.02]; for (let i = 0; i < 4; i++) for (let k = 0; k < 40; k++) for (const [a, b] of [[i, k], [i + 1, k], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i, k + 1]]) { const q = N(b / 40, a / 4); o.karki(q.p.map((v, j) => v + q.n[j] * e1[a]), q.n, [b * 3.2, 132 + a * 3], q.w); }
  turkis(o, N, { n: 34, rivit: 8, t0: 0.0, t1: 0.88, pit: 0.26, pohja: 0.028, nosto: 0.018 });
  const kk = N(0, 0.42); nappula(o, kk.p.map((v, j) => v + kk.n[j] * 0.058), [1, 0.1, 0], 0.075, 0.009, kk.w, [0, 0, 1]);
}
function mokkahousut(o, L) {
  const s1 = (p) => (p[0] > 0 ? 1 : -1), ja = (p) => atan2((p[0] - s1(p) * (p[1] > 0.5 ? 0.1 : 0.118)) * s1(p), p[2] - 0.01 + 0.04 * ss(0.5, 0.2, p[1])), ylos = (q) => 1.0 - q.p[1], alas = (q) => q.p[1] - 0.13 - 0.018 * kohina(ja(q.p) * 3 + 9, q.p[0] > 0 ? 2 : 4);
  const uv = (p, s) => { const y = (1.01 - p[1]) / 0.9 * 55; if (p[1] > 0.86) return [kulmaP(p, s, 0.03) * 128, y]; const cx = s * (p[1] > 0.5 ? 0.1 : 0.118), a = atan2((p[0] - cx) * s, p[2] - 0.01 + 0.04 * ss(0.5, 0.2, p[1])) / (2 * PI); return [64 + s * a * 128, y]; };
  const irti = (p) => 0.011 + 0.01 * ss(0.62, 0.42, p[1]) + 0.004 * ss(0.3, 0.14, p[1]), t = (q) => q.p[1] < 1.06 && q.p[1] > 0.05 && abs(q.p[0]) < 0.26;
  o.kuori(L, { jako: 1, rajat: [ylos, alas], mukana: t, irti, reuna: 120, uv });
  o.kuori(L, { jako: 1, rajat: [(q) => q.p[1] - 0.965, (q) => 1.006 - q.p[1]], mukana: (q) => q.p[1] > 0.92 && q.p[1] < 1.06 && abs(q.p[0]) < 0.3, irti: () => 0.017, reuna: 120, uv: (p, s) => [kulmaP(p, s, 0.02) * 128, 104.5 + (1.006 - p[1]) / 0.041 * 6.5] });
  // reiden ulkosyrjän ja polven nahkakappaleet, polven ylä- ja alapuolella side
  const lisa = (rajat, d, f, reuna = 120) => o.kuori(L, { rajat, mukana: t, irti: (p) => irti(p) + d, reuna, uv: f }), tn = (p) => [64 + ja(p) * 20, 164 + (0.95 - p[1]) * 85];
  lisa([(q) => 1.15 - abs(ja(q.p) - 1.45), (q) => 0.93 - q.p[1], (q) => q.p[1] - 0.6 - 0.08 * abs(ja(q.p) - 1.45)], 0.006, tn);
  lisa([(q) => 1.35 - abs(ja(q.p)), (q) => 0.6 - 0.03 * ja(q.p) ** 2 - q.p[1], (q) => q.p[1] - 0.405 - 0.03 * ja(q.p) ** 2], 0.008, tn);
  for (const y of [0.575, 0.41]) lisa([(q) => q.p[1] - y, (q) => y + 0.021 - q.p[1]], 0.013, (p) => [64 + ja(p) * 20, 112.5 + (y + 0.021 - p[1]) / 0.021 * 6], 112);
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
function turkissaappaat(o, L, luu) {
  lesti(o, L, luu, { ylos: 0.012, uv: (z, k) => [(z + 0.1) * 90, k < 0.5 ? 168 + k * 70 : 220] });   // antura tumma
  const t = (q) => q.p[1] > 0.02 && q.p[1] < 0.5 && abs(q.p[0]) > 0.02, a = (p) => { const s = p[0] > 0 ? 1 : -1; return atan2((p[0] - s * 0.118) * s, p[2] + 0.035); }, irti = (p) => 0.011 + 0.019 * ss(0.09, 0.2, p[1]);
  o.kuori(L, { rajat: [(q) => q.p[1] - 0.062, (q) => 0.35 - q.p[1], (q) => 0.085 - q.p[2]], mukana: t, irti, reuna: 120, uv: (p) => [64 + abs(a(p)) / PI * 60, 162 + (0.35 - p[1]) * 175] });
  // ristikkäiset raakanahkasiteet säären ympäri
  for (const [y, v, d] of [[0.12, 0.012, 0.003], [0.165, 0.03, 0.005], [0.165, -0.03, 0.008], [0.235, 0.032, 0.005], [0.235, -0.032, 0.008]]) { const f = (q) => q.p[1] - y - v * cos(a(q.p)); o.kuori(L, { rajat: [f, (q) => 0.017 - f(q), (q) => 0.075 - q.p[2]], mukana: t, irti: (p) => irti(p) + d + 0.003, reuna: 112, uv: (p) => [64 + a(p) / PI * 40, 112.5 + (0.017 - f({ p })) / 0.017 * 6] }); }
  // turkissuu
  for (const s of [1, -1]) { const F = ruudukko(16, 4, (k, h) => { const f = k * 2 * PI, y = 0.385 - h * 0.075, d = [sin(f), 0, cos(f)], q = sade(L, [s * 0.118, y, -0.035], d, 0.13) || { p: [s * 0.118 + d[0] * 0.06, y, -0.035 + d[2] * 0.06], n: d, w: { [luu('lowerleg_' + (s > 0 ? 'l' : 'r'))]: 1 } }; return { ...q, n: d }; });
    turkis(o, F, { n: 15, rivit: 3, t0: -0.0, t1: 0.75, pit: 0.75, pohja: 0.026, nosto: 0.018, s }); for (let k = 0; k < 16; k++) for (const [b, h, e] of [[k, 0, 0.012], [k, 0, 0.036], [k + 1, 0, 0.036], [k, 0, 0.012], [k + 1, 0, 0.036], [k + 1, 0, 0.012], [k, 0, 0.034], [k, 1, 0.034], [k + 1, 1, 0.034], [k, 0, 0.034], [k + 1, 1, 0.034], [k + 1, 0, 0.034]]) { const q = F(b / 16, h); o.karki(q.p.map((v, j) => v + q.n[j] * e), yks([q.n[0], 0.5, q.n[2]]), [b * 8, h ? 138 : 148], q.w); } }
}
// ---------- Hattu ----------
// Lakki istuu vinosti: edessä otsalla, takana niskassa. prof(h) = säde korkeudella h (0 suu, 1 huippu)
const HX = 0.115, HZ = 0.139, HK = 0.006, HY = 1.758, HH = 0.168, suuY = (z) => HY + (z - HK) * 0.26, prof = (h) => (1 - cl(h) ** 2.5) ** 0.62, laaka = (h) => (1 - cl(h) ** 9) ** 0.3 * (1 - 0.06 * h);
function hattu(o, luu, { teravyys, lieri, uv, vanne, muoto = prof, korkeus = HH, suu = suuY, vk = 6.5, nojaa = lieri ? 0 : 0.016 }) {
  const w = { [luu('head')]: 1 }, S = 20, ringit = [];
  const rengas = (h, k, dy = 0) => Array.from({ length: S }, (_, i) => { const a = i / S * 2 * PI, x = sin(a) * HX * k, z = cos(a) * HZ * k * (1 + (lieri ? 0 : 0.03 * (kohina(a * 1.6 + h * 5, 3) - 0.5) * 4 * h * (1 - h))); return [x, suu(cos(a) * HZ) * (1 - h) + (HY + korkeus) * h + (typeof dy === 'function' ? dy(a) : dy), HK + z - nojaa * h * h]; });
  for (const h of lieri ? [0, 0.3, 0.6, 0.85, 0.94, 0.985, 0.998] : [0, 0.14, 0.3, 0.46, 0.62, 0.76, 0.88, 0.96]) ringit.push([rengas(h, muoto(h) * (1 - teravyys * h * 1.6), teravyys * h * h), h]);
  const kudo = (R, uvf, ulos = 1) => { for (let r = 0; r + 1 < R.length; r++) for (let i = 0; i < S; i++) { const A = R[r][0], B = R[r + 1][0], j = (i + 1) % S, n = (q, a, b, c) => { const u = b.map((v, t) => v - a[t]), t = c.map((v, k) => v - a[k]), m = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], l = hypot(...m) || 1; return m.map((v) => v / l * ulos); };
    const m = n(0, A[i], A[j], B[i]), f = (P, k, h) => o.karki(P[k % S], m, uvf(k / S, h), w); const u0 = R[r][1], u1 = R[r + 1][1], K = [[A, i, u0], [A, i + 1, u0], [B, i, u1], [A, i + 1, u0], [B, i + 1, u1], [B, i, u1]]; for (const x of ulos > 0 ? K : K.reverse()) f(...x); } };
  kudo(ringit, uv);
  const huippu = [0, HY + korkeus + (lieri ? 0.002 : 0) + teravyys * 1.25, HK - nojaa], [Y, h] = ringit.at(-1); for (let i = 0; i < S; i++) { const a = Y[i], b = Y[(i + 1) % S], n = [(a[0] + b[0]) * 4, 1, (a[2] + b[2]) * 4 - HK * 8], l = hypot(...n); for (const [p, u] of [[a, uv(i / S, h)], [b, uv((i + 1) / S, h)], [huippu, uv((i + 0.5) / S, 1)]]) o.karki(p, n.map((v) => v / l), u, w); }
  // vanne tai lieri ja sisäpuoli
  // lieri kääntyy sivuilta hieman ylös ja laskee edestä ja takaa
  if (lieri) {
    const kaari = (k, y) => (a) => y - k * (0.034 * cos(a) ** 2 - 0.012), R = [[1.0, 0, 0], [1.3, 0.35, -0.012], [1.58, 1, -0.014]], L = (d) => R.map(([r, k, y], i) => [rengas(0.02, r, kaari(k, y - d * (i ? 1 : 0.5))), i / 2]);
    kudo(L(0).reverse(), (a, h) => [a * 128, 57 + h * 20]); kudo(L(0.008).reverse(), (a, h) => [a * 128, 60 + h * 16], -1);
    kudo([[rengas(0.02, 1.58, kaari(1, -0.022)), 0], [rengas(0.02, 1.595, kaari(1, -0.018)), 0.5], [rengas(0.02, 1.58, kaari(1, -0.014)), 1]], (a, h) => [a * 128, 97 + h * 5]);
  }
  kudo([[rengas(0, 1.0, -0.008), 0], [rengas(0, 1.07, -0.004), 0.2], [rengas(0.15, 1.075), 0.8], [rengas(0.18, 1.0), 1]], (a, h) => [a * 128, vanne + 0.5 + (1 - h) * vk]);
  if (!lieri) kudo([[rengas(0, 1.0, -0.008), 0], [rengas(0.12, 0.9), 1]], (a, h) => [a * 128, 97 + h * 5], -1);
}
// talvilakki: tumma nelikappaleinen nahkakupu, leveä turkiskäänne ja turkisläpät korville
function turkislakki(o, L, luu) {
  const w = { [luu('head')]: 1 }; hattu(o, luu, { teravyys: 0, vanne: 96, korkeus: HH * 0.98, uv: (a, h) => { const k = (a * 4 + 0.5) % 1; return [k < 0.04 || k > 0.96 ? 2 : k * 40 + 10 + (a > 0.5 ? 50 : 0), k < 0.04 || k > 0.96 ? 217 : 210 - h * 44]; } });
  const F = ruudukko(24, 3, (k, t) => { const a = k * 2 * PI, x = sin(a), z = cos(a), h = 0.3 - t * 0.36, z1 = z * HZ * 1.03; return { p: [x * HX * 1.03, suuY(z1) + h * 0.165, HK + z1], n: yks([x, 0.25, z * 0.85]), w }; });
  for (let i = 0; i < 2; i++) for (let k = 0; k < 24; k++) for (const [a, b] of [[i, k], [i + 1, k], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i, k + 1]]) { const q = F(b / 24, a / 2); o.karki(q.p.map((v, j) => v + q.n[j] * 0.013), q.n, [b * 5, 131 + a * 4], w); }
  turkis(o, F, { n: 24, rivit: 4, t0: 0, t1: 0.72, pit: 0.5, pohja: 0.01, nosto: 0.02 });
  for (const s of [1, -1]) { const c = s * 0.27, P = ruudukko(24, 4, (k, t) => { const a = k * 2 * PI, x = sin(a), z = cos(a), r = 1.03 - 0.14 * t, zz = z * HZ * r; return { p: [x * HX * r, suuY(zz) - 0.005 - t * 0.095, HK + zz], n: yks([x, -0.1, z]), w }; }), q = (u, t) => P(c + u * 0.085 * (1 - 0.4 * t * t), t);
    levy(o, q, { a0: -1, a1: 1, ala: (u) => 1 - 0.15 * u * u, irti: 0.004, uv: (u, t) => [20 + u * 24, 170 + t * 30], na: 4, nt: 4 }); turkis(o, q, { a0: -0.85, a1: 0.85, n: 5, rivit: 4, t0: 0.05, t1: 0.72, pit: 0.36, pohja: 0.006, nosto: 0.016, s: s + 3 }); }
}
// Kulkijan hattu: matala pyöreä kupu kallistuu taakse, ja lieri laskee edestä ja takaa mutta nousee sivuilta (ohje 595)
function tuohihattu(o, L, luu) {
  hattu(o, luu, { teravyys: 0, lieri: true, nojaa: 0.022, muoto: (h) => (1 - cl(h) ** 2.6) ** 0.62 * (1 - 0.1 * h), korkeus: 0.158, vanne: 96, vk: 14.5, uv: (a, h) => [a * 128, 95 - h * 36] });
}
// Hatun alla tukka painuu lakin sisään. A = tukan paikat lepoasennossa, palauttaa uudet.
export function painaTukka(A, hattu) {
  const [kx, ky, kz] = hattu === 'nahkahattu' ? TIUKKA : [1, 1, 1], B = A.slice(); for (let i = 0; i < B.length; i += 3) { const x = B[i], y = B[i + 1], z = B[i + 2] - HK, y0 = suuY(z), h = (y - y0) / (HY + HH - y0); if (h < -0.03) continue;
    const s = hypot(x / HX / kx, z / HZ / kz), raja = prof(min(h, 0.8)) * 0.9; if (s > raja) { B[i] = x * raja / s; B[i + 2] = HK + z * raja / s; } B[i + 1] = min(y, HY + 0.124 * ky); } return B;
}

// ---------- Alkupelin nahka-asu: karkeita vuotia, harvoja pistoja ja narua ----------
const repale = (a, s, m) => m * (kohina(a, s) * 0.7 + kohina(a * 2.7, s + 1) * 0.3);
function nahkatakki(o, L, luu) {
  const aukko = (q) => 0.262 - 0.05 * ss(1.38, 1.46, q.p[1]), keski = (q) => q.p[1] > 0.86 && q.p[1] < 1.66 && abs(q.p[0]) < 0.36, irti = (p) => 0.008 + 0.012 * ss(1.24, 1.05, p[1]), kU = (p, s) => kulmaP(p, s, 0.02) * 128;
  o.kuori(L, { jako: 1, rajat: [(q) => q.p[1] - 1.03, kaula, (q) => aukko(q) - abs(q.p[0])], mukana: keski, irti: (p) => irti(p) - 0.004 * ss(0.05, 0.0, aukko({ p }) - abs(p[0])), sauma: [0, 1, 3], tasoitus: 1.2, reuna: 120, uv: (p, s) => [kU(p, s), (1.6 - p[1]) / 0.68 * 55] });
  // hihat tummemmasta vuodasta, suu epätasainen, ranteessa naru ja toisessa kyynärpäässä paikka
  const ka = (p) => atan2(p[2] + 0.025, p[1] - 1.52), kasi = (q) => abs(q.p[0]) > 0.15 && abs(q.p[0]) < 0.86 && q.p[1] > 1.3, hi = (p) => 0.008 - 0.003 * ss(0.03, -0.035, abs(p[0]) - aukko({ p })) + 0.004 * ss(0.36, 0.5, abs(p[0])), hu = (p) => [72 + abs(ka(p)) / PI * 54, 3 + (abs(p[0]) - 0.2) * 88];
  o.kuori(L, { jako: 1, rajat: [(q) => abs(q.p[0]) - aukko(q) + 0.04, (q) => 0.732 + repale(ka(q.p) * 2 + 9, q.p[0] > 0 ? 3 : 6, 0.035) - abs(q.p[0])], mukana: kasi, irti: hi, tasoitus: 1, reuna: 120, uv: hu });
  const lisa = (rajat, d, uv, reuna = 120) => o.kuori(L, { jako: 1, rajat, mukana: kasi, irti: (p) => hi(p) + d, tasoitus: 1, reuna, uv });
  for (const x of [0.675, 0.7]) lisa([(q) => abs(q.p[0]) - x - 0.006 * sin(ka(q.p)), (q) => x + 0.016 + 0.006 * sin(ka(q.p)) - abs(q.p[0])], 0.006, (p) => [abs(ka(p)) / PI * 60, 112.5 + cl((abs(p[0]) - x) / 0.022) * 6], 112);
  lisa([(q) => q.p[0] - 0.42, (q) => 0.55 - q.p[0], (q) => 0.95 - abs(abs(ka(q.p)) - 2.2)], 0.004, (p) => [40 + ka(p) * 9, 170 + (p[0] - 0.42) * 90]);
  // ohut tummempi vuodanpala hartioiden yli, alareuna repaleinen
  const reuna = (q) => { const [x, y, z] = q.p, a = atan2(x, z - 0.02); return y - (1.37 - 0.025 * sin(a) + 0.05 * ss(0.08, 0.24, abs(x)) - repale(a * 2.6 + 11, 8, 0.09)); };
  o.kuori(L, { jako: 1, rajat: [reuna, (q) => kaula(q) - 0.005, (q) => aukko(q) + 0.012 - abs(q.p[0])], mukana: keski, irti: (p) => irti(p) + 0.005, tasoitus: 1.2, reuna: 120, uv: (p, s) => [kU(p, s), 163 + (1.6 - p[1]) * 150] });
  // helma repsottaa, takana yksi paikka
  const F = helma(L, luu), S = 28;
  for (let i = 0; i < 6; i++) for (let k = 0; k < S; k++) for (const [a, b] of [[i, k], [i + 1, k], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i, k + 1]]) { const q = F(b / S, a / 6 * 0.72), y = a === 6 ? repale((b % S) * 1.3, 5, 0.07) : 0; o.karki(q.p.map((v, j) => v - q.n[j] * 0.007 + (j === 1 ? y : 0)), q.n, [b / S * 128 + 64, 29 + a * 4.2], q.w); }
  levy(o, F, { a0: 0.55, a1: 0.7, t0: 0.1, ala: (u) => 0.46 + 0.05 * u, irti: 0.0, paksu: 0.005, na: 3, nt: 3, uv: (u, t) => [20 + u * 26, 170 + t * 24] });
  // etuhalkio: tummempi reunus menee toisen päälle, kiinni luunapeilla ja narulenkeillä
  const pinta = (x, y) => { const o2 = [x, y, 0], d = [0, 0, 1], q = sade(L, o2, d) || { p: [x, y, 0.12], w: { [luu('spine_03')]: 1 } }, z = max(...[-0.07, 0.07].map((k) => (sade(L, [k, y, 0], d) || q).p[2])); return { p: [x, y, max(q.p[2], q.p[2] * 0.55 + z * 0.45)], n: yks([x * 2.5, 0, 1]), w: q.w }; };
  const E = (x, h) => pinta(x, 1.432 - h * 0.362);
  levy(o, E, { a0: -0.012, a1: 0.03, ala: () => 1, irti: 0.021, paksu: 0.01, na: 2, nt: 10, uv: (u, h) => [84 + u * 14, 163 + h * 50] });
  levy(o, F, { a0: -0.013, a1: 0.036, t0: 0.05, ala: (u) => 0.68 + 0.05 * u, irti: 0.003, paksu: 0.008, na: 2, nt: 4, uv: (u, h) => [84 + u * 14, 180 + h * 30] });
  [0.09, 0.32, 0.56, 0.8].forEach((h, k) => { const m = 0.012 * H(k, 9) - 0.006, q = E(0.009, h);
    levy(o, (x, v) => E(x, h + (v - 0.5) * 0.026 + (x - 0.009) * (k % 2 ? 0.25 : -0.2)), { a0: -0.045, a1: 0.044, ala: () => 1, irti: 0.027, paksu: 0.007, na: 4, nt: 1, uv: (u, v) => [u * 30, 113 + v * 5] });
    nappula(o, q.p.map((v, j) => v + q.n[j] * 0.033), [m * 12, 1, 0], 0.044, 0.0075, q.w, [0, 0, 1]); });
  // nahkavyö: luusolki, roikkuva pää ja pussi lonkalla
  const V = (a, y, e) => { const q = F(a, 0), l = hypot(q.p[0], q.p[2]) || 1; return { p: [q.p[0] * (1 + e / l), y, q.p[2] * (1 + e / l)], n: yks([q.p[0], 0, q.p[2]]), w: q.w }; };
  const vy = [[1.016, -0.008, 247], [1.018, 0.012, 246.5], [1.074, 0.011, 232.5], [1.077, -0.01, 232]]; for (let i = 0; i < 3; i++) for (let k = 0; k < S; k++) for (const [a, b] of [[i, k], [i, k + 1], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i + 1, k]]) { const q = V(b / S, vy[a][0], vy[a][1]); o.karki(q.p, q.n, [b * 4, vy[a][2]], q.w); }
  const so = V(0.012, 1.046, 0.022); nappula(o, so.p, [0.25, 1, 0], 0.075, 0.011, so.w, [0, 0, 1]);
  levy(o, F, { a0: -0.062, a1: -0.032, t0: 0.02, ala: (u) => 0.74 - 0.05 * u * u, irti: 0.015, paksu: 0.005, na: 2, nt: 5, uv: (u, h) => [h * 40, 234 + u * 12] });
  levy(o, F, { a0: 0.135, a1: 0.215, t0: 0.1, ala: (u) => 0.56 - 0.09 * u * u, irti: 0.036, paksu: 0.036, na: 4, nt: 4, uv: (u, h) => [20 + u * 24, 176 + h * 30] });
  levy(o, F, { a0: 0.13, a1: 0.22, t0: 0.02, ala: (u) => 0.33 - 0.08 * u * u, irti: 0.043, paksu: 0.006, na: 4, nt: 3, uv: (u, h) => [u * 24, 234 + h * 12] });
  const pu = F(0.175, 0.29); nappula(o, pu.p.map((v, j) => v + pu.n[j] * 0.048), [pu.n[2], 0, -pu.n[0]], 0.034, 0.007, pu.w, [0, 1, 0]);
}
// Nahkahousut (ohje 600): kumpikin lahje on yksi umpinainen pinta vyötäröltä nilkkaan, ja puolikkaat kohtaavat keskisaumassa x = 0.
// Säde mitataan ihosta ja alushousuista, joten lantioon ei jää rakoa.
const RIVIT = [1.012, 0.985, 0.955, 0.925, 0.895, 0.868, 0.84, 0.8, 0.755, 0.7, 0.645, 0.6, 0.565, 0.53, 0.5, 0.47, 0.435, 0.39, 0.34, 0.29, 0.24, 0.195, 0.155, 0.125], HAARA = 0.862;
function lahje(L, puoli) {
  const na = 20, nt = RIVIT.length - 1, P = [...L.K.filter((q) => q.p[1] < 1.1 && q.p[1] > 0.05 && abs(q.p[0]) < 0.3), ...L.bokserit], kes = (y) => [puoli * (y > 0.5 ? 0.095 : 0.095 + 0.022 * ss(0.5, 0.35, y)), 0.018 - 0.045 * ss(0.62, 0.3, y)];
  const paino = (p) => { const N = []; for (const q of P) { if (!q.w) continue; const e = (q.p[0] - p[0]) ** 2 + (q.p[1] - p[1]) ** 2 + (q.p[2] - p[2]) ** 2; if (N.length < 5 || e < N[4][0]) { N.push([e, q.w]); N.sort((a, b) => a[0] - b[0]); N.length = min(5, N.length); } } const w = {}; for (const [e, v] of N) for (const b in v) w[b] = (w[b] || 0) + v[b] / (e + 2e-4); const su = Object.values(w).reduce((a, b) => a + b, 0); for (const b in w) w[b] /= su; return w; };
  const sat = RIVIT.map((y) => { const [cx, cz] = kes(y); return Array.from({ length: na }, (_, k) => {
    const a = k / na * 2 * PI, d = [puoli * sin(a), 0, cos(a)]; let q = sade(L, [cx, y, cz], d, 0.24)?.t || 0;
    for (const v of P) { if (abs(v.p[1] - y) > 0.022 || v.p[0] * puoli < -0.004) continue; const x = v.p[0] - cx, z = v.p[2] - cz, e = hypot(x, z), c = (x * d[0] + z * d[2]) / (e || 1); if (c > 0.93) q = max(q, e * c); }
    const sis = -d[0] * puoli; if (sis > 0.02) { const m = abs(cx) / sis; if (y > HAARA && (q > m * 0.9 || (!q && sis > 0.7))) return m; q = min(q, m); } return q; }); });
  for (let k = 0; k < na; k++) for (let i = 0; i <= nt; i++) if (!sat[i][k]) { let u = i, l = i; while (u > 0 && !sat[u][k]) u--; while (l < nt && !sat[l][k]) l++; sat[i][k] = !sat[u][k] ? sat[l][k] : !sat[l][k] ? sat[u][k] : sat[u][k] + (sat[l][k] - sat[u][k]) * (i - u) / (l - u); }
  for (let r = 0; r < 2; r++) { const V = sat.map((X) => X.slice()); for (let i = 0; i <= nt; i++) for (let k = 0; k < na; k++) sat[i][k] = max(V[i][k] - 0.004, V[i][k] * 0.4 + (V[i][(k + 1) % na] + V[i][(k + na - 1) % na]) * 0.17 + (V[max(0, i - 1)][k] + V[min(nt, i + 1)][k]) * 0.13); }
  const R = RIVIT.map((y, i) => { const [cx, cz] = kes(y); return Array.from({ length: na }, (_, k) => {
    const a = k / na * 2 * PI, c = cos(a), si = sin(a), polvi = ss(0.4, 0.47, y) * ss(0.62, 0.53, y);
    // väljyys, polvipussi ja poimut polvitaipeessa sekä lahkeensuussa
    const v = 0.011 + 0.006 * ss(0.84, 0.7, y) + 0.01 * polvi * max(0, c) + 0.007 * ss(0.34, 0.2, y) + (i % 2 ? 1 : -1) * (0.004 * polvi * max(0, -c) + 0.003 * ss(0.3, 0.2, y) + 0.002 * ss(0.9, 0.8, y) * max(0, c)) + (H(k, i + puoli * 3 + 9) - 0.5) * 0.005 * ss(0.96, 0.9, y);
    let e = sat[i][k] + v, x = cx + puoli * si * e, z = cz + c * e; const yla = y > HAARA && x * puoli < 0.004; if (yla) { const m = abs(cx) / max(0.02, -si); z = cz + c * min(e, m + 0.02); x = 0; } else if (x * puoli < 0.005) x = puoli * 0.005;
    const p = [x, y + (i === nt ? repale(k * 0.6, puoli > 0 ? 2 : 4, 0.035) : 0) - (i > 2 && i < 9 ? 0.006 * c : 0), z], w = paino(p); return { p, w: yla ? seka(w, paino([-p[0], p[1], p[2]]), 0.5) : w, yla };
  }); });
  // keskisauma: painot oikean ja vasemman jalan keskiarvona, jotta puolikkaat pysyvät kiinni
  if (L.vaihda) for (const X of R) for (const q of X) if (q.yla) { const w = {}; for (const b in q.w) { w[b] = (w[b] || 0) + q.w[b] / 2; const c = L.vaihda[b] ?? b; w[c] = (w[c] || 0) + q.w[b] / 2; } q.w = w; }
  for (let i = 0; i <= nt; i++) for (let k = 0; k < na; k++) { const A = R[i][(k + 1) % na].p, B = R[i][(k + na - 1) % na].p, C = R[max(0, i - 1)][k].p, D = R[min(nt, i + 1)][k].p, n = risti(ero(D, C), ero(A, B)).map((x) => x * puoli); if (R[i][k].yla) n[0] = 0; R[i][k].n = yks(n[0] * (R[i][k].p[0] - kes(RIVIT[i])[0]) + n[2] * (R[i][k].p[2] - kes(RIVIT[i])[1]) < 0 ? n.map((x) => -x) : n); }
  const F = (a, y) => { let i = 0; while (i < nt - 1 && y < RIVIT[i + 1]) i++; const v = cl((RIVIT[i] - y) / (RIVIT[i] - RIVIT[i + 1])), x = ((a % 1 + 1) % 1) * na, k = floor(x) % na, u = x - floor(x), A = R[i][k], B = R[i][(k + 1) % na], C = R[i + 1][k], D = R[i + 1][(k + 1) % na], s2 = (n) => A[n].map((q, j) => (q * (1 - u) + B[n][j] * u) * (1 - v) + (C[n][j] * (1 - u) + D[n][j] * u) * v); return { p: s2('p'), n: yks(s2('n')), w: seka(seka(A.w, B.w, u), seka(C.w, D.w, u), v) }; };
  return { R, F, na, nt, puoli };
}
function nahkahousut(o, L) {
  const oikea = lahje(L, 1);
  for (const s of [1, -1]) {
    const { R, F, na, nt } = s > 0 ? oikea : lahje(L, s), ping = (v) => { const m = ((v % 88) + 88) % 88; return 5 + (m > 44 ? 88 - m : m); };
    for (let i = 0; i < nt; i++) for (let k = 0; k < na; k++) {
      const Q = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]].map(([a, b]) => ({ ...R[a][b % na], u: [64 + s * (b / na * 64 + 34), ping((1.012 - RIVIT[a]) * 105)] })); if (Q.every((q) => q.yla && q.p[0] === 0)) continue;
      for (const T of [[0, 1, 2], [0, 2, 3]]) { const [a, b, c] = T.map((t) => Q[t]), m = Q.reduce((x, q) => x.map((v, j) => v + q.n[j]), [0, 0, 0]); let fn = yks(risti(ero(b.p, a.p), ero(c.p, a.p))); if (fn[0] * m[0] + fn[1] * m[1] + fn[2] * m[2] < 0) fn = fn.map((v) => -v); for (const q of s > 0 ? [a, b, c] : [a, c, b]) o.karki(q.p, yks(q.n.map((v, j) => v * 0.55 + fn[j] * 0.45)), q.u, q.w); }
    }
    // nauha pinnan ympäri tai pitkin: f(a) = keskikorkeus, lev = leveys (m), v0-v1 = kuvan rivit
    const nauha = (a0, a1, n, f, lev, irti, paksu, v0, v1, k) => levy(o, (a, t) => F(a, f(a) + lev * (0.5 - t)), { a0: s > 0 ? a0 : a1, a1: s > 0 ? a1 : a0, ala: () => 1, irti, paksu, na: n, nt: 1, uv: (u, t) => [u * k, v0 + (v1 - v0) * t] });
    nauha(-0.13, 0.63, 18, () => 0.982, 0.036, 0.011, 0.012, 232.5, 247, 70);   // vyö
    // sivusauma: tikattu kaitale lantiolta lahkeensuuhun
    levy(o, (x, t) => F(0.25 + x, 0.955 - t * 0.79), { a0: -0.028 * s, a1: 0.028 * s, ala: () => 1, irti: 0.004, paksu: 0.006, na: 2, nt: 22, uv: (u, t) => [t * 110, 232.5 + u * 14.5] });
    // polvipaikka edessä: kulmat pyöristetty, reuna tikattu
    levy(o, (x, t) => F(0.005 + x * (0.8 + 0.2 * sin(PI * t)), 0.605 - t * 0.165), { a0: -0.15 * s, a1: 0.15 * s, ala: (u) => 1 - 0.1 * u * u, irti: 0.004, paksu: 0.006, na: 6, nt: 6, uv: (u, t) => [20 + u * 26, 165 + t * 26] });
    // säärinauhat: ristiin kierretty raakanahka
    for (const [y, v] of [[0.345, 0.014], [0.3, -0.016], [0.255, 0.016], [0.21, -0.014]]) nauha(0, 1, 20, (a) => y + v * cos(a * 2 * PI), 0.017, 0.006, 0.007, 112.5, 119, 64);
  }
  // nyörin päät roikkuvat vyön solmusta
  const { F } = oikea; for (const [a, l, k] of [[0.012, 0.13, 0.03], [0.03, 0.1, 0.075]]) levy(o, (x, t) => F(a + x + k * t * 0.35, 0.985 - t * l), { a0: -0.009, a1: 0.009, ala: () => 1, irti: 0.017, paksu: 0.005, na: 1, nt: 4, uv: (u, t) => [t * 30, 113 + u * 5] });
  levy(o, (x, t) => F(0.02 + x, 0.998 - t * 0.032), { a0: -0.024, a1: 0.024, ala: (u) => 1 - 0.2 * u * u, irti: 0.02, paksu: 0.012, na: 3, nt: 2, uv: (u, t) => [u * 12, 113 + t * 5] });
}
function nahkasaappaat(o, L, luu) {
  lesti(o, L, luu, { ylos: 0.012, uv: (z, k) => [(z + 0.1) * 90, k < 0.5 ? 168 + k * 70 : 220] });
  // säären ympäri kääritty vuota, suu repaleinen, kiinni kolmella narulla
  const t = (q) => q.p[1] > 0.02 && q.p[1] < 0.46 && abs(q.p[0]) > 0.02, a = (p) => { const s = p[0] > 0 ? 1 : -1; return atan2((p[0] - s * 0.118) * s, p[2] + 0.035); }, irti = (p) => 0.011 + 0.008 * ss(0.08, 0.14, p[1]) + 0.004 * ss(0.24, 0.29, p[1]);
  o.kuori(L, { rajat: [(q) => q.p[1] - 0.062, (q) => 0.262 + repale(a(q.p) * 2.4 + 20, q.p[0] > 0 ? 1 : 5, 0.07) - q.p[1], (q) => 0.085 - q.p[2]], mukana: t, irti, reuna: 120, uv: (p) => [40 + abs(a(p)) / PI * 50, 4 + (0.34 - p[1]) * 150] });
  for (const [y, v, d] of [[0.112, 0.012, 0.006], [0.165, -0.014, 0.006], [0.215, 0.01, 0.006]]) { const f = (q) => q.p[1] - y - v * cos(a(q.p)); o.kuori(L, { rajat: [f, (q) => 0.017 - f(q), (q) => 0.08 - q.p[2]], mukana: t, irti: (p) => irti(p) + d, reuna: 112, uv: (p) => [64 + a(p) / PI * 40, 112.5 + (0.017 - f({ p })) / 0.017 * 6] }); }
}
// Nahkakypärä (ohje 593): tumma kupu, päälaen yli kulkeva harjahihna, otsavanne, kulmalevy ja nenäsuoja paksuin pistoin, posket ja niska suojassa
const TIUKKA = [0.84, 0.85, 0.89];   // nahkahattu istuu päätä myöten (ohje 603): leveys, korkeus ja pituus tuohihattuun verrattuna
function nahkahattu(o, L, luu) {
  const alku = o.P.length; nahkahatunOsat(o, L, luu);
  for (let i = alku; i < o.P.length; i += 3) { o.P[i] *= TIUKKA[0]; o.P[i + 1] = HY + (o.P[i + 1] - HY) * TIUKKA[1]; o.P[i + 2] = HK + (o.P[i + 2] - HK) * TIUKKA[2]; }
}
function nahkahatunOsat(o, L, luu) {
  const w = { [luu('head')]: 1 }, KO = HH * 0.9, suu = (z) => HY - 0.004 + (z - HK) * 0.05, MU = (h) => (1 - cl(h) ** 2.3) ** 0.6;
  hattu(o, luu, { teravyys: 0, vanne: 232, vk: 14.5, korkeus: KO, suu, muoto: MU, uv: (a, h) => [a * 128, 212 - h * 48] });
  const no = (p) => yks([p[0] / HX ** 2, (p[1] - HY) / KO ** 2, (p[2] - HK) / HZ ** 2]), vyo = (u, t, k) => [t * k, 232.5 + u * 14.5];
  // harjahihna edestä taakse
  levy(o, (x, t) => { const c = cos(PI * t), h = min(0.985, 1 - abs(c) ** 1.35), z = HK + (c > 0 ? 1 : -1) * HZ * MU(h) - 0.016 * h * h, p = [x, suu(z) * (1 - h) + (HY + KO) * h, z]; return { p, n: yks([x * 6, sin(PI * t), c * 0.8]), w }; }, { a0: -0.02, a1: 0.02, t0: 0.06, ala: () => 0.94, irti: 0.008, paksu: 0.012, na: 2, nt: 14, uv: (u, t) => vyo(u, t, 90) });
  // kulmalevy ja nenäsuoja samasta palasta: kärki otsalla, siivet kulmien päällä, kapea varsi nenän päällä
  const M = [[0, 0.004], [0.1, 0.017], [0.27, 0.034], [0.4, 0.062], [0.47, 0.06], [0.54, 0.034], [0.62, 0.02], [0.8, 0.0165], [0.92, 0.021], [1, 0.006]], lev = (t) => { let i = 0; while (i < M.length - 2 && t > M[i + 1][0]) i++; const a = M[i], b = M[i + 1]; return a[1] + (b[1] - a[1]) * cl((t - a[0]) / (b[0] - a[0])); };
  levy(o, (u, t) => { const x = u * lev(t), y0 = suu(HZ), y = y0 + 0.062 - t * 0.146, h = cl((y - y0) / (HY + KO - y0)), k = cl(1 - (x / HX) ** 2) ** 0.5, z = HK + HZ * MU(h) * k * 1.035 + (y < y0 ? (y0 - y) * 0.06 : 0) - 0.016 * h * h; return { p: [x, y - abs(u) ** 2 * 0.012 * ss(0.3, 0.42, t) * ss(0.62, 0.5, t), z], n: yks([x * 5, h * 0.6, 1]), w }; }, { a0: -1, a1: 1, ala: () => 1, irti: 0.011, paksu: 0.012, na: 4, nt: 18, uv: (u, t) => vyo(u, t, 60) });
  // poskiläpät ja niskasuoja
  for (const s of [1, -1]) levy(o, (u, t) => { const a = s * (0.262 - 0.052 * t + u * 0.066 * (1 - 0.35 * t)) * 2 * PI, r = 1.045 - 0.21 * t, x = sin(a) * HX * r, z = cos(a) * HZ * r; return { p: [x, suu(z) + 0.004 - t * 0.118, HK + z], n: yks([x, 0, z * 0.7]), w }; }, { a0: s > 0 ? -1 : 1, a1: s > 0 ? 1 : -1, ala: (u) => 1 - 0.24 * u * u, irti: 0.004, paksu: 0.007, na: 4, nt: 5, uv: (u, t) => vyo(u, t, 50) });
  levy(o, (u, t) => { const a = PI + u * 1.02, r = 1.05 + 0.13 * t, x = sin(a) * HX * r, z = cos(a) * HZ * r; return { p: [x, suu(z) + 0.004 - t * 0.085, HK + z], n: yks([x, 0.35, z]), w }; }, { a0: -1, a1: 1, ala: (u) => 1 - 0.12 * u * u, irti: 0.002, paksu: 0.007, na: 6, nt: 3, uv: (u, t) => [u * 40, 166 + t * 34] });
}
const TEKIJAT = { nahkahattu, nahkatakki, nahkahousut, nahkasaappaat, tuohihattu, tuohivirsut: virsut };
// Käyttöönotto myöhemmin: siirrä rivi TEKIJAT- ja VAATTEET-tauluihin ja lisää esine, resepti ja kuvakkeen asento. Näitä ei tehdä latauksessa.
export const JEMMA = {
  turkislakki: { osa: 'paa', suoja: 0.04, tekija: turkislakki }, turkistakki: { osa: 'rinta', suoja: 0.12, tekija: turkistakki },
  mokkahousut: { osa: 'jalat', suoja: 0.06, tekija: mokkahousut }, turkissaappaat: { osa: 'jalkaterat', suoja: 0.04, tekija: turkissaappaat },
};
// Takin ja housujen alle jäävä iho jätetään piirtämättä, koska kainalon poimu työntyisi muuten kankaan läpi. Kärkitiedot ovat yhteiset, vain kolmioluettelo vaihtuu.
let ihot = null;
function ihoton(g) {
  const A = g.attributes.position, n = g.index ? g.index.count : A.count, k = (i) => (g.index ? g.index.getX(i) : i);
  const P = (f) => (i) => f([A.getX(i), A.getY(i), A.getZ(i)]), yla = P((p) => p[1] > 1.02 && abs(p[0]) < 0.71 && kaula({ p }) > 0.035), ala = P((p) => p[1] > 0.17 && p[1] < 0.965 && abs(p[0]) < 0.3);
  const ilman = (...F) => { const I = []; for (let i = 0; i < n; i += 3) { const t = [k(i), k(i + 1), k(i + 2)]; if (!F.some((f) => t.every(f))) I.push(...t); } const u = new THREE.BufferGeometry(); for (const a in g.attributes) u.setAttribute(a, g.attributes[a]); u.setIndex(I); u.boundingSphere = g.boundingSphere; u.boundingBox = g.boundingBox; return u; };
  return [g, ilman(yla), ilman(ala), ilman(yla, ala)];   // 1 = takki, 2 = housut
}
const valmiit = {};   // tunniste -> { g, m }

/** Kutsutaan kerran, kun ukon malli on ladattu (models.js), ennen kuin sitä kopioidaan. Palauttaa materiaalit (kastuminen, wet.js). */
export function teeVaatteet(scene) {
  let v = null; scene.traverse((o) => { if (o.isSkinnedMesh && o.name === 'vartalo') v = o; });
  const L = lahde(v); { const A = scene.getObjectByName('alushousut').geometry.attributes.position; L.bokserit = Array.from({ length: A.count }, (_, i) => ({ p: [A.getX(i), A.getY(i), A.getZ(i)] })); }
  { const B = v.skeleton.bones, V = L.vaihda = {}; B.forEach((b, i) => { const m = /_(l|r)$/.exec(b.name); if (m) { const j = B.findIndex((c) => c.name.replace(/^.*?_/, '') === b.name.replace(/^.*?_/, '').replace(/_(l|r)$/, m[1] === 'l' ? '_r' : '_l')); if (j >= 0) V[i] = j; } }); }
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
  model.traverse((o) => { const k = o.userData.vaate; if (k) o.visible = puku[VAATTEET[k].osa] === k; else if (o.name === 'vartalo' && o.isSkinnedMesh) { ihot ||= ihoton(o.geometry); o.geometry = ihot[(puku.rinta ? 1 : 0) + (puku.jalat ? 2 : 0)]; } else if (o.name === 'alushousut') o.visible = !puku.jalat; });
}
/** Esineen malli ilman ukkoa */
export function vaateMalli(k) {
  const g = new THREE.Group(), V = valmiit[k]; if (!V) return g; V.oma ||= V.m.clone();
  const m = new THREE.Mesh(V.g, V.oma); V.g.computeBoundingBox(); const c = V.g.boundingBox.getCenter(new THREE.Vector3()), r = { paa: 1, jalkaterat: 0.85 }[VAATTEET[k].osa] || 0.62; m.scale.setScalar(r); m.position.copy(c).multiplyScalar(-r); m.castShadow = true; g.add(m); g.name = k; return g;
}
/** Tallennuksesta: vain vaatteet, jotka ovat repussa */
export const luePuku = (d, inv) => { const o = {}; for (const k of d || []) if (VAATTEET[k] && inv.count(k)) o[VAATTEET[k].osa] = k; return o; };
