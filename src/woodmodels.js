// Puulaatujen esinemallit (puu, ydinpuu, jalopuu): kukin on yksi puunpala, low poly ja litteä varjostus, pikselitekstuurit
// kuten kivikirveessä (harkitut muodot, ei kohinaa).
// - puu: keloutunut, hopeanharmaa ja vähän kierteinen pala; syvät pitkittäiset halkeamat, toinen pää katkennut säleiseksi
// - ydinpuu: tukeva hirrenpätkä; männyn laattakaarna, sahatuissa päissä punainen sydänpuu ja vaalea pintapuu
// - jalopuu: siististi lohkaistu koivuhalko; kaksi sileää halkaisupintaa, tuohikylki, terävästi sahatut päät
// Pikselitiheys on joka suunnassa sama (D px/m): kyljen tekstuuri (64 x 64, toistuu) kiertää pinnan, päätytekstuurissa
// (64 x 64) on päätypinta x 0-31 / y 0-31 (keskipiste 16,16) ja halkaisu-/katkeamispinta x 32-63.
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo, hash } from './axe.js';

const D = 230;   // pikseliä metrillä
const cl = (k, n) => Math.max(0, Math.min(n - 1, k));
function paint(fn) {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    fn((x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; });
    g.putImageData(img, 0, 0);
  }, { mip: false });
}
const U = (px) => px / 64, Vv = (px) => 1 - px / 64;

// Pursotus: renkaat [{ y, pts: [[x, z, (y)], ...] }]. Kyljet: u = kehän matka (D px/m), v = y. split(i) = true tekee
// sivusta i halkaisupinnan (päätytekstuurin oikea puolisko). Päädyt viuhkana keskipisteestä, uv tasoprojektiolla
// päätypinnan alueelle (R = säde, joka osuu alueen reunaan, o = ytimen paikka poikkileikkauksessa).
function extrude(rings, { R, o = [0, 0], split = () => false, capA, capB }) {
  const side = [], end = [], n = rings[0].pts.length;
  const P = (ring, k) => [ring.pts[k][0], ring.pts[k][2] ?? ring.y, ring.pts[k][1]];
  for (let r = 0; r < rings.length - 1; r++) {
    let s = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, A = rings[r], B = rings[r + 1], a = P(A, i), b = P(A, j), c = P(B, j), d = P(B, i);
      const w = Math.hypot(b[0] - a[0], b[2] - a[2]);
      if (split(i)) {
        const su = (t) => U(34 + t * 28), sv = (y) => Vv(32 + y * D * 0.5);
        end.push([{ p: a, uv: [su(0), sv(a[1])] }, { p: c, uv: [su(1), sv(c[1])] }, { p: b, uv: [su(1), sv(b[1])] }],
          [{ p: a, uv: [su(0), sv(a[1])] }, { p: d, uv: [su(0), sv(d[1])] }, { p: c, uv: [su(1), sv(c[1])] }]);
      } else {
        const u0 = (s * D) / 64, u1 = ((s + w) * D) / 64, v = (y) => (y * D) / 64;
        side.push([{ p: a, uv: [u0, v(a[1])] }, { p: c, uv: [u1, v(c[1])] }, { p: b, uv: [u1, v(b[1])] }],
          [{ p: a, uv: [u0, v(a[1])] }, { p: d, uv: [u0, v(d[1])] }, { p: c, uv: [u1, v(c[1])] }]);
      }
      s += w;
    }
  }
  const euv = (x, z) => [U(16 + ((x - o[0]) / R) * 15.5), Vv(16 + ((z - o[1]) / R) * 15.5)];
  for (const [ring, flip, ctr] of [[rings[0], true, capA], [rings[rings.length - 1], false, capB]]) {
    const cx = ctr?.[0] ?? o[0], cz = ctr?.[1] ?? o[1], cy = ctr?.[2] ?? ring.y;
    const C = { p: [cx, cy, cz], uv: euv(cx, cz) };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, Q = (k) => ({ p: P(ring, k), uv: euv(ring.pts[k][0], ring.pts[k][1]) });
      end.push(flip ? [C, Q(i), Q(j)] : [C, Q(j), Q(i)]);
    }
  }
  return { side, end };
}
function build(parts, sideTex, endTex, name) {
  const g = new THREE.Group();
  const mat = (t) => new THREE.MeshLambertMaterial({ map: t, flatShading: true, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(flatGeo(parts.side), mat(sideTex)), new THREE.Mesh(flatGeo(parts.end), mat(endTex)));
  g.name = name;
  return g;
}

// ---------- Puu: keloutunut, halkeileva pala ----------
const KELO = [[46, 44, 44], [78, 76, 72], [112, 108, 102], [142, 138, 128], [170, 166, 154], [196, 192, 180], [218, 214, 202]];
function keloSide() {
  // hopeanharmaa kelopinta: pitkät syyjuovat, sään vaalentamat kaistaleet, muutama pitkä syvä halkeama vaalein reunoin
  return paint((put) => {
    const cracks = [[5, 0, 64], [19, 6, 50], [30, 30, 64], [41, 0, 40], [54, 12, 60]];
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      let k = x % 4 === 0 ? 2 : 3 + (hash(x, 1) < 0.4 ? 1 : 0);                  // pitkät syyjuovat
      if (hash(x >> 2, ((y + x * 5) / 48) | 0) < 0.35) k++;                        // pitkät sään vaalentamat kaistaleet
      for (const [cx, a, b] of cracks) {
        const xx = cx + Math.round(Math.sin(y * 0.15 + cx) * 0.8);
        if (y >= a && y < b) { if (x === xx) k = (y - a) % 13 < 11 ? 0 : 1; else if (x === xx - 1) k = 5; else if (x === xx + 1) k = 2; }
      }
      put(x, y, KELO[cl(k, 7)]);
    }
  });
}
function keloEnd() {
  return paint((put) => {
    // pääty: harmaa, haalistuneet vuosirenkaat, säteittäiset halkeamat (V-kiilat) keskeltä ulos
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const dx = x - 16 + 0.5, dy = y - 16 + 0.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      let k = r > 14.5 ? 2 : (Math.floor(r) % 3 === 0 ? 3 : 4);
      for (const ca of [0.4, 2.3, -1.9]) { let d = Math.abs(a - ca); d = Math.min(d, Math.PI * 2 - d); if (r > 1.5 && d * r < 0.4 + r * 0.06) k = r < 6 ? 1 : 0; }
      if (r < 1.5) k = 2;
      put(x, y, KELO[cl(k, 7)]);
    }
    // katkeamispinta: vaaleat, pitkät säleet tummin raoin
    for (let y = 0; y < 64; y++) for (let x = 32; x < 64; x++) put(x, y, KELO[x % 3 === 0 ? 2 : hash(x, y >> 2) < 0.3 ? 6 : 5]);
    // oksankohta (x 0-31 / y 32-63, keskipiste 16,48): tumma oksansilmä, sen ympärillä kiertyvät vaaleat syyt
    for (let y = 32; y < 64; y++) for (let x = 0; x < 32; x++) {
      const r = Math.hypot(x - 16 + 0.5, (y - 48 + 0.5) * 0.85);
      put(x, y, KELO[r < 2.6 ? 0 : r < 4.2 ? 1 : r < 5.4 ? 4 : r < 7 ? 2 : Math.floor(r) % 2 ? 4 : 3]);
    }
  });
}
// Oksankohta: matala pullistuma kelon pinnassa (kolme rengasta pinnan normaalin suuntaan ja kansi), uv oksansilmään
function knot(out, c, n, r0) {
  const t1 = new THREE.Vector3(0, 1, 0), t2 = new THREE.Vector3().crossVectors(n, t1).normalize(), m = 7;
  const rings = [[-0.004, r0], [0.006, r0 * 0.8], [0.011, r0 * 0.55]].map(([h, r]) => {
    const pts = [];
    for (let k = 0; k <= m; k++) {
      const a = (k / m) * Math.PI * 2, lx = Math.cos(a) * r, ly = Math.sin(a) * r * 1.25;
      pts.push({ p: c.clone().addScaledVector(n, h).addScaledVector(t2, lx).addScaledVector(t1, ly).toArray(), uv: [U(16 + (lx / r0) * 8), Vv(48 + (ly / r0) * 8)] });
    }
    return pts;
  });
  for (let i = 0; i < 2; i++) for (let k = 0; k < m; k++) { const A = rings[i], B = rings[i + 1]; out.push([A[k], B[k + 1], A[k + 1]], [A[k], B[k], B[k + 1]]); }
  const C = { p: c.clone().addScaledVector(n, 0.0125).toArray(), uv: [U(16), Vv(48)] }, T = rings[2];
  for (let k = 0; k < m; k++) out.push([C, T[k + 1], T[k]]);
}
function makeKelo() {
  const n = 9, R = 0.044, rings = [];
  for (let r = 0; r <= 6; r++) {
    const t = r / 6, y = -0.14 + t * 0.27, tw = t * 0.55, bend = Math.sin(t * Math.PI) * 0.006, pts = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + tw, crack = k === 2 || k === 6 ? 0.76 : 1;   // syvät halkeamat geometriassa
      const rr = R * crack * (0.93 + hash(k, 3) * 0.1 + hash(k, r + 3) * 0.03) * (1 - 0.08 * t);
      pts.push([Math.cos(a) * rr + bend, Math.sin(a) * rr]);
    }
    rings.push({ y, pts });
  }
  // katkennut pää: rengas, jonka kärjet ovat eri pituisia säleitä
  const last = rings[rings.length - 1];
  rings.push({ y: last.y, pts: last.pts.map(([x, z], k) => [x * 0.92, z * 0.92, last.y + 0.006 + hash(k, 77) * 0.03]) });
  const parts = extrude(rings, { R, capB: [0.006, 0.002, last.y + 0.034] });
  // säleiden kyljet ja kärki katkeamispinnan tekstuuriin
  const sp = [];
  parts.side = parts.side.filter((tr) => { if (tr.some((q) => q.p[1] > last.y + 0.001)) { sp.push(tr); return false; } return true; });
  for (const tr of [...sp, ...parts.end]) if (tr.some((q) => q.p[1] > last.y + 0.001)) for (const q of tr) q.uv = [U(33 + ((q.p[0] / R + 1) * 14.5)), Vv(2 + (q.p[1] - last.y) * D * 1.5 + (q.p[2] / R + 1) * 8)];
  parts.end.push(...sp);
  // muutama oksankohta vähän koholla, halkeamien väleissä
  for (const [t, k, r0] of [[0.22, 0.5, 0.017], [0.55, 4.5, 0.015], [0.8, 7.4, 0.012], [0.4, 8.6, 0.011]]) {
    const a = (k / n) * Math.PI * 2 + t * 0.55, rr = R * 0.97 * (1 - 0.08 * t), bend = Math.sin(t * Math.PI) * 0.006;
    const nrm = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    knot(parts.end, new THREE.Vector3(Math.cos(a) * rr + bend, -0.14 + t * 0.27, Math.sin(a) * rr), nrm, r0);
  }
  return build(parts, keloSide(), keloEnd(), 'puu');
}

// ---------- Ydinpuu: tukeva hirrenpätkä ----------
const BARK = [[34, 24, 20], [66, 46, 36], [104, 76, 60], [134, 100, 80], [160, 126, 102]];
const SAP = [[180, 150, 104], [210, 182, 134], [230, 206, 160]], HEART = [[120, 52, 30], [150, 70, 40], [178, 90, 52], [196, 108, 64]];
function hirsiSide() {
  // männyn laattakaarna: pitkittäin venyneet, eri kokoiset laatat (solut), syvät tummat uurteet, laatan kuoriutuva vaalea keskus
  return paint((put) => {
    const P = [];
    for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 8; gx++) P.push([gx * 8 + hash(gx, gy) * 6, gy * 16 + hash(gx + 9, gy) * 12, hash(gx + 20, gy)]);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      let d1 = 1e9, d2 = 1e9, id = 0;
      for (const [px, py, h] of P) for (const ox of [-64, 0, 64]) for (const oy of [-64, 0, 64]) {
        const d = Math.hypot(x - px - ox, (y - py - oy) * 0.42);
        if (d < d1) { d2 = d1; d1 = d; id = h; } else if (d < d2) d2 = d;
      }
      const e = d2 - d1;
      let k = id < 0.35 ? 2 : id < 0.75 ? 3 : 4;
      if (e < 0.9) k = 0; else if (e < 1.7) k = 1;
      else if (d1 < 1.4) k = Math.min(4, k + 1);
      put(x, y, BARK[k]);
    }
  });
}
function hirsiEnd() {
  return paint((put) => {
    // pääty: kaarnarengas, vaalea pintapuu, punainen sydänpuu vuosirenkain, ydin, yksi säteittäinen halkeama
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const dx = x - 16 + 0.5, dy = y - 16 + 0.5, a = Math.atan2(dy, dx), r = Math.hypot(dx, dy) + Math.sin(a * 3) * 0.35;
      let c;
      if (r > 14.3) c = BARK[r > 15.2 ? 0 : 1];
      else if (r > 10.4) c = SAP[Math.floor(r) % 2 === 0 ? 1 : 2];
      else if (r > 1.6) c = HEART[Math.floor(r * 1.1) % 2 === 0 ? 1 : (r < 5 ? 3 : 2)];
      else c = HEART[0];
      if (Math.abs(a - 0.9) * r < 0.5 && r > 2 && r < 11) c = HEART[0];
      put(x, y, c);
    }
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (x >= 32 || y >= 32) put(x, y, SAP[1]);
  });
}
function makeHirsi() {
  const n = 13, R = 0.07, rings = [];
  for (let r = 0; r <= 4; r++) {
    const t = r / 4, y = -0.12 + t * 0.24, pts = [];
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, rr = R * (0.95 + hash(k, r) * 0.07) * (1 - 0.05 * t); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    rings.push({ y, pts });
  }
  // toinen pää kirveellä hieman viistoon katkaistu
  const last = rings[4];
  last.pts = last.pts.map(([x, z]) => [x, z, last.y + x * 0.18]);
  return build(extrude(rings, { R: R * 1.03 }), hirsiSide(), hirsiEnd(), 'ydinpuu');
}

// ---------- Jalopuu: siisti koivuhalko ----------
const TUOHI = [[34, 30, 30], [110, 102, 96], [206, 202, 192], [230, 226, 216], [246, 244, 236]];
const BIRCH = [[176, 150, 110], [204, 180, 138], [222, 202, 162], [236, 220, 184], [246, 236, 206]];
function halkoSide() {
  // valkoinen tuohi: ympäri kulkevat mustat huokosjuovat (linssit), harmaat varjot, oksankohdan tumma "silmä"
  return paint((put) => {
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      let k = x % 7 === 0 ? 2 : 3;
      const row = (y / 6) | 0, st = (hash(row, 3) * 64) | 0, len = 4 + ((hash(row, 4) * 8) | 0);
      for (const off of [0, 23, 41]) {
        const dx = (x - st - off + 128) % 64;
        if (y % 6 === 3 && dx < len - (off ? 2 : 0) && hash(row, off) < 0.8) k = dx === 0 || dx === len - 1 ? 1 : 0;
      }
      if (y % 6 === 4 && k === 3 && hash(x, y) < 0.3) k = 2;
      const ex = x - 40, ey = y - 30;
      if (Math.abs(ex) < 6 && Math.abs(ey) < 2 + (6 - Math.abs(ex)) * 0.3) k = Math.abs(ex) < 4 ? 0 : 1;   // oksan "silmä"
      if (hash(x * 3, y * 5) > 0.992) k = 4;
      put(x, y, TUOHI[k]);
    }
  });
}
function halkoEnd() {
  return paint((put) => {
    // pääty: vaalea koivu, hennot vuosirenkaat ytimestä (16,16), ohut tuohireuna
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const r = Math.hypot(x - 16 + 0.5, y - 16 + 0.5);
      put(x, y, r > 14.6 ? TUOHI[r > 15.3 ? 1 : 3] : BIRCH[Math.floor(r * 0.8) % 2 === 0 ? 2 : 3]);
    }
    // halkaisupinta: sileä, pitkät suorat syyt, kevyt kiilto keskellä
    for (let y = 0; y < 64; y++) for (let x = 32; x < 64; x++) {
      let k = x % 4 === 0 ? 1 : x % 4 === 2 ? 3 : 2;
      if (x % 4 === 0 && (y + x * 3) % 17 > 12) k = 2;
      if (x >= 46 && x <= 48) k = Math.min(4, k + 1);
      put(x, y, BIRCH[k]);
    }
    for (let y = 32; y < 64; y++) for (let x = 0; x < 32; x++) put(x, y, BIRCH[2]);
  });
}
function makeHalko() {
  // poikkileikkaus: ydin kulmassa, kaari vähän yli neljänneksen; keskitetään painopisteeseen
  const R = 0.07, A0 = -0.05, A1 = 1.85, m = 7, base = [[0, 0]];
  for (let i = 0; i <= m; i++) { const a = A0 + (A1 - A0) * i / m; base.push([Math.cos(a) * R, Math.sin(a) * R]); }
  const gx = base.reduce((s, p) => s + p[0], 0) / base.length, gz = base.reduce((s, p) => s + p[1], 0) / base.length;
  const sec = base.map(([x, z]) => [x - gx, z - gz]);
  const rings = [{ y: -0.13, pts: sec }, { y: 0.13, pts: sec }];
  // sivu 0 (ydin -> kaari) ja viimeinen (kaari -> ydin) ovat halkaisupintoja
  return build(extrude(rings, { R, o: [-gx, -gz], split: (i) => i === 0 || i === m + 1 }), halkoSide(), halkoEnd(), 'jalopuu');
}

const _cache = {};
export const WOOD_MODELS = {
  puu: () => (_cache.puu ||= makeKelo()).clone(),
  ydinpuu: () => (_cache.ydinpuu ||= makeHirsi()).clone(),
  jalopuu: () => (_cache.jalopuu ||= makeHalko()).clone(),
};
