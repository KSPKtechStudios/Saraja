// Sieni, tuohi, pihka, kvartsi ja tuohiastia (myös vedellä täytettynä). Low poly -mallit ja 64 x 64 px
// pikselitekstuurit samaan tyyliin kuin kivikirveessä (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Sieni: herkkutatti. Ruskea, kupera lakki, jonka reuna on vaaleampi; alla kellertävä pillistö; paksu,
//   pullea valkoinen jalka, jonka yläosassa on verkkokuvio ja tyvessä multaa.
// Tuohi: rullalle kiertynyt koivuntuohilevy (puolitoista kierrosta). Ulkopinta valkoinen tummin vaakasuorin
//   huokosviiruin ja kuoriutuvin reunoin, sisäpinta oranssinruskea.
// Pihka: pelkkä kullankeltainen, valunut pihkamöhkäle; vaaleita kiiltoja ja muutama tumma roska.
// Kvartsi: maitokvartsimöhkäle, jossa on tasaisia murtopintoja, ruosteenruskea rautaläikkä ja kaksi pientä
//   kuusikulmaista kidekärkeä.
// Tuohiastia: tuohirove. Pyöreähkö, ylöspäin levenevä astia, suulla vitsavanne, joka on sidottu juurella;
//   ulkona valkoinen tuohi, sisällä oranssinruskea. Vesiastiassa pinnalla vesi, jossa heijastuu valoa.
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo, xf, hash } from './axe.js';

// ---------- apufunktiot ----------
function pixTex(draw) {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c, a = 255) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = a; };
    draw(put);
    g.putImageData(img, 0, 0);
  }, { mip: false });
}
const UV = (x, y) => [x / 64, 1 - y / 64];
// Pyörähdyskappale: renkaat [y, r] alhaalta ylös, n sivua. side = [x0, x1, y0, y1] (px, y0 ylin rengas),
// top/bot = [cx, cy, R] tasoprojektio (px) tai null. shape(a) = säteen kerroin kulman mukaan.
function lathe(rings, n, side, top, bot, shape = () => 1, rot = 0) {
  const tris = [], m = rings.length;
  const P = (i, k) => { const a = rot + (k / n) * Math.PI * 2, r = rings[i][1] * shape(a); return [Math.cos(a) * r, rings[i][0], Math.sin(a) * r]; };
  const sv = (i) => side[2] + (side[3] - side[2]) * (m - 1 - i) / (m - 1);
  for (let i = 0; i < m - 1; i++) for (let k = 0; k < n; k++) {
    const ua = side[0] + (side[1] - side[0]) * k / n, ub = side[0] + (side[1] - side[0]) * (k + 1) / n;
    const a = { p: P(i, k), uv: UV(ua, sv(i)) }, b = { p: P(i, k + 1), uv: UV(ub, sv(i)) }, c = { p: P(i + 1, k + 1), uv: UV(ub, sv(i + 1)) }, d = { p: P(i + 1, k), uv: UV(ua, sv(i + 1)) };
    tris.push([a, b, c], [a, c, d]);
  }
  for (const [cap, i] of [[top, m - 1], [bot, 0]]) {
    if (!cap) continue;
    const R = Math.max(...rings.map((q) => q[1])) * 1.05, y = rings[i][0];
    const pu = (p) => UV(cap[0] + (p[0] / R) * cap[2], cap[1] + (p[2] / R) * cap[2]);
    const cc = { p: [0, y, 0], uv: UV(cap[0], cap[1]) };
    for (let k = 0; k < n; k++) { const a = P(i, k), b = P(i, k + 1); tris.push([cc, { p: a, uv: pu(a) }, { p: b, uv: pu(b) }]); }
  }
  return tris;
}
const mat = (tex, o = {}) => new THREE.MeshPhongMaterial({ map: tex, flatShading: true, side: THREE.DoubleSide, shininess: o.sh ?? 8, specular: o.sp ?? 0x111111, ...(o.extra || {}) });
const cache = {};
const once = (k, f) => () => { if (!cache[k]) cache[k] = f(); const g = cache[k].clone(); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.name = k; return g; };
const grp = (...ms) => { const g = new THREE.Group(); for (const m of ms) g.add(m); return g; };

// ---------- Sieni: herkkutatti ----------
const SP = { c: [[70, 38, 18], [104, 60, 30], [138, 86, 46], [168, 114, 66], [196, 148, 96]], p: [[190, 170, 96], [216, 198, 120], [234, 222, 156]],
  s: [[150, 140, 120], [196, 188, 168], [226, 220, 202], [244, 240, 228]], d: [[70, 54, 36], [100, 80, 56]] };
function mushroomTex() {
  return pixTex((put) => {
    // lakin yläpinta x 0-31 / y 0-31 (keskus 16,16): tumma keskus, vaalea reuna, muutama kolhu ja lehdenpala
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const r = Math.hypot(x - 15.5, y - 15.5) / 15.5, l = (x + y) < 28 ? 1 : 0;
      let k = r > 0.9 ? 4 : r > 0.75 ? 3 : 2 + l;
      if (r > 0.72 && r <= 0.78 && (x + y) % 2 === 0) k = 3;
      if (r < 0.5 && ((x * 2 + y) % 9 === 0)) k = 1;                                                // nahkea pinta
      if ((Math.hypot(x - 10, y - 20) < 1.1) || (Math.hypot(x - 21, y - 9) < 0.9)) k = 1;               // kolhut
      let c = SP.c[Math.min(4, k)];
      put(x, y, c);
    }
    // pillistö x 32-63 / y 0-31: kellertävä, säteittäiset rivit pieniä huokosia
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const r = Math.hypot(x - 15.5, y - 15.5) / 15.5;
      let c = SP.p[1];
      if ((x + y * 3) % 4 === 0) c = SP.p[0]; else if ((x * 3 + y) % 7 === 0) c = SP.p[2];
      if (r < 0.28) c = SP.s[2];
      put(32 + x, y, c);
    }
    // jalka x 0-63 / y 32-63 (y 32 = yläpää): verkkokuvio yläosassa, tyvellä multaa
    for (let y = 32; y < 64; y++) for (let x = 0; x < 64; x++) {
      const ly = y - 32, top = Math.cos(((x + 0.5) / 64) * Math.PI * 2);
      let c = SP.s[top > 0.3 ? 3 : top > -0.4 ? 2 : 1];
      if (ly < 14 && ((x + ly) % 5 === 0 || (x - ly + 64) % 5 === 0)) c = SP.s[1];                   // verkko
      if (ly > 26) c = ((x + ly) % 3 === 0 ? SP.d[0] : SP.d[1]);                                     // multa
      else if (ly > 23 && (x + ly) % 2 === 0) c = SP.d[1];
      put(x, y, c);
    }
  });
}
const mushroom = once('sieni', () => {
  const tex = mushroomTex();
  const stem = lathe([[-0.1, 0.03], [-0.085, 0.045], [-0.05, 0.052], [-0.01, 0.046], [0.03, 0.036], [0.05, 0.032]], 9, [0, 64, 32, 63], null, [16, 48, 0], () => 1, 0.2);
  const cap = lathe([[0.03, 0.098], [0.045, 0.106], [0.072, 0.098], [0.094, 0.074], [0.106, 0.042], [0.11, 0.0]], 11, [0, 32, 0, 1], [16, 16, 15], null, (a) => 1 + 0.04 * Math.sin(a * 3 + 1), 0.1);
  // lakin sivut käyttävät ylätekstuurin reunarengasta: annetaan sivuille uv säteen mukaan (ulkoreuna vaalea)
  for (const t of cap) for (const v of t) { const r = Math.hypot(v.p[0], v.p[2]) / 0.11, a = Math.atan2(v.p[2], v.p[0]); v.uv = UV(16 + Math.cos(a) * 15 * Math.min(1, r), 16 + Math.sin(a) * 15 * Math.min(1, r)); }
  const under = lathe([[0.03, 0.098], [0.031, 0.0]], 11, [32, 64, 0, 1], null, null, (a) => 1 + 0.04 * Math.sin(a * 3 + 1), 0.1);
  for (const t of under) for (const v of t) { const a = Math.atan2(v.p[2], v.p[0]), r = Math.hypot(v.p[0], v.p[2]) / 0.11; v.uv = UV(48 + Math.cos(a) * 15 * r, 16 + Math.sin(a) * 15 * r); }
  const all = xf([...stem, ...cap, ...under], { rz: 0.12, t: [0, 0.02, 0] });
  return grp(new THREE.Mesh(flatGeo(all), mat(tex, { sh: 14 })));
});

// ---------- Tuohi: rulla ----------
const BB = { w: [[176, 168, 150], [208, 202, 186], [232, 228, 214], [246, 244, 234]], k: [[40, 34, 30], [80, 70, 60]], i: [[150, 74, 34], [186, 104, 50], [214, 136, 74]] };
function barkTex() {
  return pixTex((put) => {
    // ulkopinta y 0-31: valkoinen, vaakasuorat tummat huokosviirut (eri pituisia, käsin rytmitetty), reunat kuoriutuvat
    for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) {
      let c = BB.w[y < 3 || y > 28 ? 1 : (x + y) % 9 === 0 ? 1 : y < 12 ? 3 : 2];
      const row = y % 6, len = 3 + ((y * 7) % 5), st = (y * 13) % 19;
      if (row === 2 && ((x + st) % 19) < len) c = BB.k[(x + y) % 3 === 0 ? 1 : 0];
      if (row === 5 && ((x + st * 2) % 23) < 2) c = BB.k[1];
      if ((y === 0 || y === 31) && x % 4 < 2) c = BB.i[2];                                           // kuoriutuva reuna
      put(x, y, c);
    }
    // sisäpinta y 32-63: oranssinruskea, hennot pystyjuovat
    for (let y = 32; y < 64; y++) for (let x = 0; x < 64; x++) {
      const c = BB.i[x % 5 === 0 ? 0 : (x + y) % 7 === 0 ? 2 : 1];
      put(x, y, c);
    }
  });
}
const tuohi = once('tuohi', () => {
  const tex = barkTex(), tris = [], W = 0.13, N = 22, turns = 1.55;
  // spiraali: säde kasvaa kulman mukana; leveys x-suunnassa. Ulko- ja sisäpinta erillisinä (pieni väli).
  const pt = (t, x, off) => { const a = t * turns * Math.PI * 2, r = 0.028 + t * 0.03 + off; return [x, Math.sin(a) * r, Math.cos(a) * r]; };
  for (let i = 0; i < N; i++) {
    const t0 = i / N, t1 = (i + 1) / N;
    for (const [off, y0, y1] of [[0.0012, 0, 31], [-0.0012, 32, 63]]) {
      const u0 = t0 * 63, u1 = t1 * 63;
      const a = { p: pt(t0, -W / 2, off), uv: UV(u0, y1) }, b = { p: pt(t1, -W / 2, off), uv: UV(u1, y1) }, c = { p: pt(t1, W / 2, off), uv: UV(u1, y0) }, d = { p: pt(t0, W / 2, off), uv: UV(u0, y0) };
      tris.push([a, b, c], [a, c, d]);
    }
  }
  return grp(new THREE.Mesh(flatGeo(xf(tris, { rz: 0.0, t: [0, 0, 0] })), mat(tex, { sh: 10 })));
});

// ---------- Pihka: pisarat kaarnalla ----------
const RP = { a: [[120, 62, 10], [170, 100, 18], [214, 146, 34], [242, 190, 70], [255, 230, 150]], d: [[70, 40, 12], [96, 58, 16]] };
function resinTex() {
  return pixTex((put) => {
    // koko tekstuuri pihkaa: y 0 = yläpinta (vaalein), alas tummuu; kiiltoviirut, muutama roska ja kupla
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      let k = y < 14 ? 3 : y < 34 ? 2 : y < 52 ? 1 : 0;
      let c = RP.a[k];
      if ((x % 21 === 5 && y > 3 && y < 12) || (x % 21 === 6 && y > 4 && y < 9)) c = RP.a[4];       // kiilto
      if ((x === 14 && y === 26) || (x === 15 && y === 27) || (x === 44 && y === 18) || (x === 33 && y === 41)) c = RP.d[0];
      if ((x === 52 && y === 33) || (x === 24 && y === 48)) c = RP.d[1];
      if (Math.hypot(x - 38, y - 30) < 1.5) c = RP.a[4];                                            // kupla
      put(x, y, c);
    }
  });
}
const pihka = once('pihka', () => {
  const tex = resinTex();
  // pihkamöhkäle: muhkurainen kupu, joka on valunut sivulle (+x), päällä pienempi pisara
  const blob = lathe([[0, 0.062], [0.025, 0.066], [0.05, 0.054], [0.072, 0.034], [0.084, 0.012], [0.087, 0.0]], 10, [0, 64, 0, 63], null, [32, 50, 12],
    (a) => 1 + 0.14 * Math.sin(a * 3 + 0.6) + 0.07 * Math.cos(a * 5), 0.15);
  for (const t of blob) for (const v of t) { if (v.p[0] > 0) { v.p[0] *= 1 + v.p[0] * 2.2; v.p[1] *= 1 - v.p[0] * 2; } }
  const lump = xf(lathe([[0, 0.036], [0.022, 0.033], [0.038, 0.016], [0.043, 0.0]], 8, [0, 64, 8, 50], null, null, (a) => 1 + 0.1 * Math.sin(a * 2), 0.4), { t: [-0.022, 0.06, 0.012] });
  return grp(new THREE.Mesh(flatGeo([...blob, ...lump]), mat(tex, { sh: 90, sp: 0x806030, extra: { emissive: 0x2a1400 } })));
});

// ---------- Kvartsi: maitokvartsimöhkäle ----------
const QP = { q: [[150, 156, 164], [186, 192, 198], [214, 218, 222], [236, 238, 240], [252, 252, 252]], r: [[150, 82, 40], [190, 120, 66]] };
function quartzTex() {
  return pixTex((put) => {
    // x 0-63 / y 0-31 vanha (rapautunut) pinta: maitomainen, rautaläikkä; y 32-63 murtopinta: kirkkaampi, kiiltävät harjat
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const fr = y >= 32, ly = y % 32;
      let k = fr ? ((x + ly) % 9 === 0 ? 4 : ly < 16 ? 3 : 2) : (ly < 12 ? 2 : ly < 24 ? 1 : 0) + ((x + y) % 7 === 0 ? 1 : 0);
      let c = QP.q[Math.min(4, k)];
      if (!fr && Math.hypot((x - 20) / 4, (ly - 18) / 2.5) < 1) c = QP.r[(x + ly) % 3 === 0 ? 1 : 0];   // rautaläikkä
      if (!fr && Math.hypot((x - 50) / 3, (ly - 8) / 2) < 1) c = QP.r[1];
      if (fr && (x - ly * 2 + 64) % 13 === 0) c = QP.q[1];                                           // simpukkamaiset harjat
      put(x, y, c);
    }
  });
}
const kvartsi = once('kvartsi', () => {
  const tex = quartzTex();
  const ico = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(), P = ico.attributes.position;
  const cuts = [{ n: new THREE.Vector3(0.5, 0.4, 0.77).normalize(), c: 0.55 }, { n: new THREE.Vector3(-0.8, 0.1, 0.3).normalize(), c: 0.7 }, { n: new THREE.Vector3(0.1, -1, 0).normalize(), c: 0.55 }];
  const vtx = new Map(), a = new THREE.Vector3();
  const get = (i) => {
    a.fromBufferAttribute(P, i); const key = `${a.x.toFixed(3)},${a.y.toFixed(3)},${a.z.toFixed(3)}`;
    if (!vtx.has(key)) {
      const s = 1 + (hash(Math.round(a.x * 91) + 200, Math.round(a.y * 83 + a.z * 57) + 9) - 0.5) * 0.2;
      const p = new THREE.Vector3(a.x * 1.15 * s, a.y * 0.8 * s, a.z * 0.95 * s);
      for (const C of cuts) { const d = p.dot(C.n); if (d > C.c) p.addScaledVector(C.n, C.c - d); }
      vtx.set(key, p);
    }
    return vtx.get(key);
  };
  const R = 0.1, tris = [];
  for (let t = 0; t < P.count; t += 3) {
    const V = [get(t), get(t + 1), get(t + 2)];
    const onCut = cuts.some((C) => V.every((v) => Math.abs(v.dot(C.n) - C.c) < 1e-4));
    tris.push(V.map((v) => ({ p: [v.x * R, v.y * R, v.z * R], uv: UV(32 + v.x * 26, (onCut ? 48 : 16) + v.z * 14) })));
  }
  // kaksi pientä kidekärkeä (kuusikulmainen särmiö + kärki)
  const crystal = (len, rad) => lathe([[0, rad], [len * 0.7, rad], [len, 0.0005]], 6, [0, 64, 32, 63], null, [32, 48, 6]);
  tris.push(...xf(crystal(0.1, 0.022), { rz: -0.35, rx: 0.2, t: [0.02, 0.03, -0.01] }), ...xf(crystal(0.075, 0.017), { rz: 0.45, rx: -0.15, t: [-0.035, 0.03, 0.01] }));
  return grp(new THREE.Mesh(flatGeo(tris), mat(tex, { sh: 70, sp: 0x666666 })));
});

// ---------- Tuohiastia ----------
const VP = { v: [[70, 40, 28], [104, 64, 42], [140, 92, 62]], j: [[96, 70, 44], [136, 104, 68]], w: [[40, 70, 96], [62, 104, 136], [110, 160, 190], [200, 230, 240]] };
function boxTex() {
  return pixTex((put) => {
    // ulkopinta x 0-63 / y 0-31 (y 0 = suu): tuohi kuten rullassa; vitsavanteen kohta y 0-4, juurisidos x 28-35
    for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) {
      let c = BB.w[(x + y) % 9 === 0 ? 1 : y < 12 ? 3 : 2];
      const row = y % 6, st = (y * 13) % 19;
      if (row === 2 && ((x * 2 + st) % 21) < 3 + ((y * 7) % 4)) c = BB.k[(x + y) % 3 === 0 ? 1 : 0];
      if (x % 16 === 0) c = BB.k[1];                                                                 // taitesauma
      if (y > 29) c = BB.w[0];
      put(x, y, c);
    }
    // sisäpinta x 0-63 / y 32-47: oranssinruskea
    for (let y = 32; y < 48; y++) for (let x = 0; x < 64; x++) put(x, y, BB.i[x % 5 === 0 ? 0 : (x + y) % 7 === 0 ? 2 : 1]);
    // vitsa (y 48-55): punaruskea kuori; juuri (y 56-63): vaalea, kierteinen
    for (let y = 48; y < 56; y++) for (let x = 0; x < 64; x++) put(x, y, VP.v[(x + y) % 5 === 0 ? 2 : (y === 48 || y === 55) ? 0 : 1]);
    for (let y = 56; y < 64; y++) for (let x = 0; x < 64; x++) put(x, y, VP.j[(x + y * 2) % 4 < 2 ? 1 : 0]);
  });
}
function waterTex() {
  return pixTex((put) => {
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const r = Math.hypot(x - 31.5, y - 31.5) / 31.5;
      let c = VP.w[r > 0.8 ? 0 : (x + y) % 11 === 0 ? 2 : 1];
      if ((Math.abs(x - y * 0.4 - 18) < 1.2 && y > 14 && y < 28) || (x === 22 && y === 12)) c = VP.w[3];   // heijastus
      if ((x * 3 + y) % 17 === 0 && r < 0.8) c = VP.w[2];
      put(x, y, c);
    }
  });
}
const SQ = (a) => 1 + 0.08 * Math.cos(a * 4);   // pyöreähkö, kulmat hieman ulos (taitettu tuohi)
function boxModel(water) {
  const tex = boxTex();
  const outer = lathe([[0, 0.068], [0.03, 0.074], [0.075, 0.082], [0.12, 0.09]], 12, [0, 64, 0, 30], null, [32, 40, 6], SQ);
  const inner = lathe([[0.005, 0.064], [0.03, 0.07], [0.075, 0.078], [0.118, 0.086]], 12, [0, 64, 32, 47], null, [32, 40, 6], SQ);
  // vitsavanne suulla: matala rengas
  const rim = lathe([[0.112, 0.094], [0.118, 0.097], [0.126, 0.096], [0.13, 0.091]], 12, [0, 64, 48, 55], null, null, SQ);
  const rimIn = lathe([[0.112, 0.086], [0.13, 0.087]], 12, [0, 64, 48, 55], null, null, SQ);
  // juurisidos: pieni kierrepala vanteen yhdessä kohdassa
  const lash = xf(lathe([[-0.014, 0.006], [0.014, 0.006]], 6, [0, 64, 56, 63], null, null), { t: [0.098, 0.121, 0] });
  const lash2 = xf(lathe([[-0.012, 0.0055], [0.012, 0.0055]], 6, [0, 64, 56, 63], null, null), { rz: 0.6, t: [0.096, 0.116, 0.006] });
  const ms = [new THREE.Mesh(flatGeo([...outer, ...inner, ...rim, ...rimIn, ...lash, ...lash2]), mat(tex, { sh: 10 }))];
  if (water) {
    const wt = waterTex();
    const surf = lathe([[0.1, 0.083], [0.1, 0.0]], 12, [0, 64, 0, 63], [32, 32, 31], null, SQ);
    for (const t of surf) for (const v of t) { const R = 0.09; v.uv = UV(32 + (v.p[0] / R) * 31, 32 + (v.p[2] / R) * 31); }
    ms.push(new THREE.Mesh(flatGeo(surf), mat(wt, { sh: 120, sp: 0xaaccdd })));
  }
  const g = grp(...ms);
  g.position.y = -0.06;
  return grp(g);
}
const tuohiastia = once('tuohiastia', () => boxModel(false));
const vesiastia = once('vesiastia', () => boxModel(true));

export const GOODS_MODELS = { sieni: mushroom, tuohi, pihka, kvartsi, tuohiastia, vesiastia };
