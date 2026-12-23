// Nuotio: kivikehä, tuhka ja hiillos sekä pystyyn ladotut puut, joiden sisäpäät ovat hiiltyneet. Paistotikku: maahan tökätty
// vino keppi, jonka päästä liha roikkuu tulen reunalla ja ruskistuu. Yksi 128 x 128 -kartta = neljä 64 x 64 ruutua:
// kivi (0, 0), tuhka ja hiillos (64, 0), halot (0, 64) neljänä 16 px kaistana, päätypuu (64, 64) ja tikku (80, 64).
import * as THREE from 'three';
import { hash } from './axe.js';
import { canvasTex } from './textures.js';
import { ulos } from './tyopoyta.js';
import { makeRawMeat, makeRoast, makeLeanMeat } from './meat.js';

const N = 128;
const P = {
  s: [[66, 66, 66], [92, 92, 90], [118, 117, 112], [129, 128, 122], [143, 141, 134], [168, 165, 156]],     // kivi
  l: [[104, 112, 72], [132, 138, 92]],                                                                       // jäkälä
  h: [[24, 21, 20], [36, 32, 30], [50, 45, 42], [70, 64, 60]],                                               // hiili
  t: [[92, 87, 82], [122, 116, 110], [150, 144, 137], [178, 172, 164]],                                      // tuhka
  p: [[96, 64, 38], [134, 93, 56], [164, 119, 74], [188, 143, 94], [210, 168, 116]],                         // halkaistu puu
  k: [[42, 32, 26], [62, 47, 37], [82, 63, 49], [104, 82, 64]],                                              // kuori
};
const E = [[70, 10, 2], [170, 36, 6], [255, 96, 18], [255, 178, 70]];                                        // hehku
// Lähin ja toiseksi lähin solu: laatat ja hiilenpalat saavat selvät rajat ilman kohinaa
const solut = (n, seed, W) => {
  const q = Array.from({ length: n }, (_, i) => [hash(i, seed) * W, hash(i, seed + 1) * W, i]);
  return (x, y) => { let a = 1e9, b = 1e9, c = 0, cx = 0, cy = 0; for (const [u, v, i] of q) { const dx = Math.abs(x - u), dy = Math.abs(y - v), d = Math.hypot(Math.min(dx, W - dx), Math.min(dy, W - dy)); if (d < a) { b = a; a = d; c = i; cx = x - u; cy = y - v; } else if (d < b) b = d; } return [c, b - a, cx, cy]; };
};
function maalaa(put, hehku) {
  const K = solut(13, 5, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const [c, e, dx, dy] = K(x, y); let k = 2 + (hash(c, 9) > 0.3 ? 1 : 0);
    if (e < 0.8 && hash(c, 17) > 0.6) k = 1; else if (e < 2 && dx + dy < 0 && hash(c, 18) > 0.4) k = Math.min(5, k + 1);        // lohkeaman yläreuna valossa
    let v = P.s[k]; if (hash(c, 21) > 0.8 && Math.hypot(dx, dy) < 4.2 - ((x * 3 + y * 5) % 4) * 0.5) v = P.l[dx + dy < 0 ? 1 : 0];
    put(x, y, v);
  }
  // hiillos keskellä, tuhka sen ympärillä, reunalla noki
  const H = solut(230, 31, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const [c, e, dx, dy] = H(x, y), r = Math.hypot(x - 31.5, y - 31.5) / 32 + (hash(c, 33) - 0.5) * 0.24, q = hash(c, 35);
    let v, g = null;
    if (r < 0.62) {
      v = P.h[e < 1 ? 0 : dx + dy < -1 ? 2 : 1]; if (q > 0.78) v = P.t[dx + dy < 0 ? 1 : 0];
      if (r < 0.5) { if (e < 1.2) g = E[r < 0.3 ? 2 : 1]; else if (q < 0.3) g = E[dx + dy < 0 ? 3 : 2]; else if (q < 0.5) g = E[0]; }
    } else v = r < 0.94 ? P.t[q > 0.9 ? 3 : dx + dy < -1 && q > 0.45 ? 2 : 1] : P.t[0];
    if (r >= 0.62 && r < 0.92 && q < 0.13) v = P.h[dx + dy < 0 ? 3 : 2];                                       // irtohiiliä tuhkassa
    put(64 + x, y, v); if (g) hehku(64 + x, y, g);
  }
  // halot: ulkopää puuta tai kuorta, sisäpää hiiltä, jonka halkeamat hehkuvat
  for (let m = 0; m < 4; m++) for (let y = 0; y < 16; y++) for (let x = 0; x < 64; x++) {
    const raja = 30 + Math.sin(y * 0.8 + m * 2) * 3 + hash(y >> 1, m + 50) * 6; let v, g = null;
    if (x < raja) {
      const A = m < 2 ? P.p : P.k, s = (x + hash(y, m + 41) * 64) % 64; let k = m < 2 ? 2 + (hash(y, m + 44) > 0.5 ? 1 : 0) : 1 + (y % 3 === 0 ? 1 : 0);
      if (s < 16) k = Math.max(0, k - 1); else if (s > 52) k = Math.min(A.length - 1, k + 1);
      v = A[k]; if (x > raja - 5) v = v.map((q) => q * (x > raja - 2 ? 0.35 : 0.62));
    } else {
      const rivi = y >> 2, cx = (x + (rivi % 2) * 3 + ((hash(rivi, m + 60) * 3) | 0)), rako = y % 4 === 3 || cx % 7 === 6, id = Math.floor(cx / 7);
      v = P.h[rako ? 0 : y % 4 === 0 || cx % 7 === 0 ? 2 : 1]; if (x < raja + 2) v = P.t[y % 3 === 0 ? 1 : 0];
      const kuuma = (x - 40) / 24 + (hash(id, rivi + m * 7) - 0.5) * 0.7;
      if (rako && kuuma > 0) g = E[kuuma > 0.6 ? 2 : kuuma > 0.25 ? 1 : 0]; else if (kuuma > 0.95) { g = E[1]; v = P.t[0]; }
    }
    put(x, 64 + m * 16 + y, v); if (g) hehku(x, 64 + m * 16 + y, g);
  }
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5), r = Math.round(d) % 3; put(64 + x, 64 + y, d > 6.4 ? P.k[1] : P.p[r === 0 ? 1 : r === 1 ? 3 : 4]); }
  // tikku: kuorittu oksa; kuorta jäljellä tyvessä, kärki paahtunut
  for (let y = 0; y < 16; y++) for (let x = 0; x < 48; x++) { let v = P.p[y % 5 === 4 ? 2 : y % 5 === 0 ? 4 : 3]; if (x < 17 + (hash(y >> 1, 70) * 7 | 0)) v = P.k[y % 4 === 0 ? 3 : y % 4 === 3 ? 1 : 2]; else if (x > 42 - (y % 3)) v = P.k[0]; if ((x === 26 || x === 27) && y > 5 && y < 9) v = P.p[0]; put(80 + x, 64 + y, v); }
}
let _tex = null;
function kartat() {
  if (_tex) return _tex;
  const C = [0, 1].map(() => new Uint8ClampedArray(N * N * 4)); for (let i = 3; i < N * N * 4; i += 4) C[0][i] = C[1][i] = 255;
  const p = (d) => (x, y, c) => { const i = (y * N + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; };
  maalaa(p(C[0]), p(C[1]));
  return (_tex = C.map((d) => { const t = canvasTex(N, N, (g) => { const im = g.createImageData(N, N); im.data.set(d); g.putImageData(im, 0, 0); }, { mip: false }); t.generateMipmaps = true; t.minFilter = THREE.NearestMipmapLinearFilter; return t; }));
}
const uv = (u, v) => [u / N, 1 - v / N];

// Putki pisteiden [x, y, z, säde] läpi. ruutu = [u0, v0, leveys, korkeus]; kierros kulkee kaistan edestakaisin, joten saumaa ei näy
function putki(pts, n, [u0, v0, W, H], rot, seed, paat) {
  const V = pts.map((p) => new THREE.Vector3(...p)), len = [0]; for (let i = 1; i < V.length; i++) len.push(len[i - 1] + V[i].distanceTo(V[i - 1]));
  const T = [], L = len[len.length - 1], up = new THREE.Vector3(0, 1, 0);
  const R = pts.map((p, i) => { const t = V[Math.min(V.length - 1, i + 1)].clone().sub(V[Math.max(0, i - 1)]).normalize(), a = new THREE.Vector3().crossVectors(Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up, t).normalize(), b = new THREE.Vector3().crossVectors(t, a);
    return Array.from({ length: n }, (_, k) => { const an = rot + k / n * Math.PI * 2, r = p[3] * (1 + (hash(k, seed) - 0.5) * 0.3); return V[i].clone().addScaledVector(a, Math.cos(an) * r).addScaledVector(b, Math.sin(an) * r).toArray(); }); });
  const w = (k) => v0 + 0.3 + (H - 0.6) * (1 - Math.abs(1 - 2 * k / n)), q = (i, k) => ({ p: R[i][k % n], uv: uv(u0 + 0.3 + len[i] / L * (W - 0.6), w(k)) });
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < n; k++) T.push([q(i, k), q(i, k + 1), q(i + 1, k + 1)], [q(i, k), q(i + 1, k + 1), q(i + 1, k)]);
  for (const [i, f] of [[0, paat[0]], [R.length - 1, paat[1]]]) for (let k = 1; k < n - 1; k++) { const g = (j) => { const an = j / n * Math.PI * 2; return { p: R[i][j], uv: f ? uv(f[0] + Math.cos(an) * f[2], f[1] + Math.sin(an) * f[2]) : uv(u0 + (i ? W - 1 : 1), v0 + 2 + j) }; }; T.push(i ? [g(0), g(k), g(k + 1)] : [g(0), g(k + 1), g(k)]); }
  return ulos(T);
}
const PAA = [72, 72, 6.8];
// Kivi: litteähkö lohkare, neljä vinoa rengasta ja tasainen laki
function kivi(a, r, w, h, d, s) {
  const n = 7, ca = Math.cos(a), sa = Math.sin(a), ty = (hash(s, 3) - 0.5) * 0.5, px = 90, ou = hash(s, 5) * 20, ov = hash(s, 6) * 24;
  const R = [[-0.4, 0.84], [0.28, 1], [0.72, 0.86], [1, 0.5]].map(([y, f], i) => Array.from({ length: n }, (_, k) => { const t = k / n * Math.PI * 2 + s, j = f * (1 + (hash(k, s * 7 + (i > 1 ? 1 : 0)) - 0.5) * 0.3), X = Math.cos(t) * w * j, Z = Math.sin(t) * d * j; return [X, y * h + X * ty * (y > 0.5 ? 0.6 : 0) + (hash(k, s * 5 + i) - 0.5) * h * 0.1, Z]; }));
  const T = []; for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) { const m = (k + 1) % n; T.push([R[i][k], R[i][m], R[i + 1][m]], [R[i][k], R[i + 1][m], R[i + 1][k]]); }
  for (let k = 1; k < n - 1; k++) T.push([R[3][0], R[3][k], R[3][k + 1]], [R[0][0], R[0][k + 1], R[0][k]]);
  return ulos(T.map((t) => { const [p, q, e] = t, u = q.map((v, i) => v - p[i]), g = e.map((v, i) => v - p[i]), nn = [u[1] * g[2] - u[2] * g[1], u[2] * g[0] - u[0] * g[2], u[0] * g[1] - u[1] * g[0]].map(Math.abs), ax = nn[1] >= nn[0] && nn[1] >= nn[2] ? 1 : nn[0] > nn[2] ? 0 : 2;
    return t.map(([x, y, z]) => ({ p: [x, y, z], uv: uv(ou + 22 + (ax === 0 ? z : x) * px, ov + 20 + (ax === 1 ? z : 0.12 - y) * px) })); }))
    .map((t) => t.map((q) => { const [x, y, z] = q.p; return { p: [ca * (r + z) + sa * x, y, sa * (r + z) - ca * x], uv: q.uv }; }));
}
function geo(osat) {
  const pos = [], u = [], col = [];
  for (const [T, vari] of osat) for (const t of T) for (const q of t) { pos.push(...q.p); u.push(...q.uv); col.push(...vari(...q.p)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
const r01 = (x) => Math.min(1, Math.max(0, x));
let _g = null;
// Tulisija ilman liekkiä. Oma materiaali joka nuotiolle, koska hiillos hehkuu tulen mukaan (emissiveIntensity, 0 = sammunut)
export function makeHearth(hehku = 1) {
  if (!_g) {
    const O = [], M = 11; let a = 0.2;
    const w = Array.from({ length: M }, (_, i) => 0.135 + hash(i, 90) * 0.075), S = w.reduce((x, y) => x + y, 0) * 2;
    for (let i = 0; i < M; i++) {
      const da = w[i] * 2 / S * Math.PI * 2; a += da / 2; const h = 0.15 + hash(i, 92) * 0.11, v = 0.86 + hash(i, 93) * 0.24, l = (hash(i, 94) - 0.5) * 0.08;
      O.push([kivi(a, 0.61 + (hash(i, 95) - 0.5) * 0.06, w[i] * 1.02, h, 0.115 + hash(i, 96) * 0.05, i + 1), (x, y, z) => { const s = v * (0.36 + 0.64 * r01((Math.hypot(x, z) - 0.5) / 0.14)) * (0.72 + 0.28 * r01((y + 0.02) / 0.1)); return [s * (1 + l), s, s * (1 - l)]; }]);   // sisäkyljet noessa
      a += da / 2;
    }
    // tuhkakeko
    const n = 12, ren = [[0, 0.075], [0.2, 0.07], [0.38, 0.045], [0.56, 0.005]], T = [], q = (i, k) => { const [r, y] = ren[i], t = k / n * Math.PI * 2, X = Math.cos(t) * r, Z = Math.sin(t) * r; return { p: [X, y + (i && i < 3 ? (hash(k % n, i + 97) - 0.5) * 0.03 : 0), Z], uv: uv(96 + X * 55, 32 + Z * 55) }; };
    for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) { if (i) T.push([q(i, k), q(i, k + 1), q(i + 1, k)]); T.push([q(i, k + 1), q(i + 1, k + 1), q(i + 1, k)]); }
    O.push([T, () => [1, 1, 1]]);
    // puut: viisi nojaa toisiinsa, yksi pitkä on työnnetty kiven yli, kaksi palanutta pätkää hiilloksessa
    const puu = (al, r0, y0, r1, y1, sade, m, s, siv = 0) => { const c = Math.cos(al), i = Math.sin(al), Q = (r, y, d, R) => [c * r - i * d, y, i * r + c * d, R]; O.push([putki([Q(r0, y0, siv, sade), Q(r0 * 0.6 + r1 * 0.4, y0 * 0.6 + y1 * 0.4 + 0.008, siv * 0.5, sade * 1.04), Q(r0 * 0.25 + r1 * 0.75, y0 * 0.25 + y1 * 0.75, 0, sade * 0.86), Q(r1, y1, 0, sade * 0.55)], m < 2 ? 5 : 7, [0, 64 + m * 16, 64, 16], s, s, [PAA, null]), () => [1, 1, 1]]); };
    for (let i = 0; i < 5; i++) puu(0.5 + i * 1.257 + (hash(i, 80) - 0.5) * 0.35, 0.43, 0.075, -0.05 - hash(i, 81) * 0.04, 0.36 + hash(i, 82) * 0.1, 0.042 + hash(i, 83) * 0.012, [2, 0, 3, 1, 2][i], i + 3, (hash(i, 84) - 0.5) * 0.1);
    puu(5.35, 0.84, 0.27, 0.02, 0.15, 0.047, 3, 12, 0.03);
    puu(2.2, 0.36, 0.09, 0.0, 0.1, 0.04, 1, 15, 0.12); puu(4.4, 0.34, 0.09, 0.05, 0.1, 0.036, 2, 17, -0.1);
    _g = geo(O);
  }
  const [map, emissiveMap] = kartat();
  const m = new THREE.Mesh(_g, new THREE.MeshLambertMaterial({ map, emissiveMap, emissive: 0xffffff, emissiveIntensity: hehku, vertexColors: true }));
  m.castShadow = m.receiveShadow = true;
  m.userData.osat = [[-0.74, 0, -0.74, 0.74, 0.2, 0.74], [-0.4, 0.05, -0.05, 0.4, 0.42, 0.05]];
  return m;
}

// ---- paistotikku ----
const TYVI = [1.02, -0.14], KARKI = [0.33, 0.8], PIDE = [0.375, 0.755];   // [etäisyys tulesta, korkeus]; liha roikkuu pide-kohdasta
const SUUNTA = [(KARKI[0] - TYVI[0]) / 1.166, (KARKI[1] - TYVI[1]) / 1.166];
let _tg = null;
// Raaka malli, jonka pintaan paistunut kartta tulee uK:n mukaan: reunat ensin, sitten keskusta
function paistuva(raaka, kypsa) {
  let map2 = null; kypsa.traverse((o) => { if (o.isMesh) map2 = o.material.map; });
  const uK = { value: 0 }; let mat = null;
  raaka.traverse((o) => { if (!o.isMesh) return;
    if (!mat) { mat = o.material.clone(); mat.onBeforeCompile = (s) => { s.uniforms.uK = uK; s.uniforms.uMap2 = { value: map2 };
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK; uniform sampler2D uMap2;').replace('#include <map_fragment>', `#include <map_fragment>
        vec2 kq = vMapUv.y > 0.5 ? (fract(vec2(vMapUv.x * 2.0, vMapUv.y * 2.0)) - 0.5) * 2.0 : vec2(0.8, 0.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(uMap2, vMapUv).rgb, smoothstep(0.0, 1.0, uK * 1.9 - 0.9 * (1.0 - min(1.0, length(kq)))));`); };
      mat.customProgramCacheKey = () => 'paistuva'; }
    o.material = mat; });
  raaka.rotation.z = -Math.PI / 2; raaka.position.y = -0.095;                      // pitkä sivu alas, lape tuleen päin
  const g = new THREE.Group(); g.add(raaka); g.userData = { uK, raaka }; return g;
}
export class Paistotikku {
  constructor(scene) {
    this.root = new THREE.Group(); this.root.visible = false; this.liike = new THREE.Group(); this.root.add(this.liike);
    if (!_tg) {
      const [tx, ty] = TYVI, [kx, ky] = KARKI, Q = (t, r, d = 0) => [tx + (kx - tx) * t + 0.05 * Math.sin(t * Math.PI), ty + (ky - ty) * t + 0.03 * Math.sin(t * Math.PI), d, r];
      const oksa = Q(0.42, 0.007); _tg = geo([[[...putki([Q(0, 0.015), Q(0.25, 0.0145, 0.006), Q(0.5, 0.013, -0.006), Q(0.78, 0.011, 0.003), Q(0.95, 0.009), Q(1, 0.002)], 6, [80, 64, 48, 16], 0.2, 4, [null, null]),
        ...putki([[oksa[0], oksa[1], 0, 0.008], [oksa[0] + 0.012, oksa[1] + 0.045, 0.03, 0.006]], 5, [82, 64, 12, 16], 0, 6, [null, PAA])], () => [1, 1, 1]]]);
    }
    this.tikku = new THREE.Mesh(_tg, new THREE.MeshLambertMaterial({ map: kartat()[0], vertexColors: true })); this.tikku.castShadow = this.tikku.receiveShadow = true; this.liike.add(this.tikku);
    this.lihat = { raakaliha: paistuva(makeRawMeat(), makeRoast()), liha: paistuva(makeLeanMeat(false), makeLeanMeat(true)) };
    for (const l of Object.values(this.lihat)) { l.position.set(...PIDE, 0); l.visible = false; this.liike.add(l); }
    this.pos = new THREE.Vector3(); this.t = 0; this.pois = -1; scene.add(this.root);
  }
  // Tökätään kamerasta katsoen tulen sivulle, jotta liha näkyy liekkiä vasten; kahdesta sivusta pelaajaa lähempi
  aloita(f, laji, P, K, maa) {
    const k = Math.atan2(K.z - f.z, K.x - f.x), p = Math.atan2(P.z - f.z, P.x - f.x), a = k + (Math.sin(p - k) < 0 ? -1.25 : 1.25), h = maa(f.x + Math.cos(a) * 0.98, f.z + Math.sin(a) * 0.98) - f.y;
    this.fire = f; this.root.position.set(f.x, f.y + Math.max(-0.2, Math.min(0.2, h)), f.z); this.root.rotation.y = -a; this.root.visible = true; this.t = 0; this.pois = -1; this.iski = false;
    for (const k in this.lihat) this.lihat[k].visible = k === laji; this.liha = this.lihat[laji]; this.kypsyys(0);
  }
  kypsyys(k) { const { uK, raaka } = this.liha.userData; uK.value = k; raaka.scale.set(1 - 0.12 * k, 1 + 0.08 * k, 1 - 0.1 * k); }
  lopeta() { if (this.root.visible && this.pois < 0) { this.pois = 0; this.liha.visible = false; } }
  // Palauttaa true sillä hetkellä, kun tikku iskeytyy maahan
  update(dt, tuuli = 0) {
    if (!this.root.visible) return false;
    this.t += dt; let ulos = 0, isku = false;
    if (this.pois >= 0) { this.pois += dt / 0.28; if (this.pois >= 1) { this.root.visible = false; return false; } ulos = 0.3 * this.pois * this.pois; } else { const u = Math.min(1, this.t / 0.24); ulos = 0.3 * (1 - u * u); if (u >= 1 && !this.iski) this.iski = isku = true; }
    // liu'utaan tikun suuntaan; iskun jälkeen keppi värähtää ja liha heilahtaa
    this.liike.position.set(SUUNTA[0] * ulos, SUUNTA[1] * ulos, 0);
    const s = Math.max(0, this.t - 0.24), v = this.iski ? Math.exp(-s * 5) * Math.sin(s * 34) * 0.018 : 0; this.tikku.rotation.z = v;
    const l = this.liha; l.rotation.z = (this.iski ? Math.exp(-s * 1.6) * Math.sin(s * 8.5) * 0.22 : 0) + Math.sin(this.t * 1.7) * 0.03 * (1 + tuuli); l.rotation.y = Math.sin(this.t * 0.9) * 0.16; l.rotation.x = Math.sin(this.t * 1.3 + 1) * 0.035 * (1 + tuuli);
    this.pos.set(PIDE[0], PIDE[1] - 0.12, 0).applyEuler(this.root.rotation).add(this.root.position);
    return isku;
  }
}
