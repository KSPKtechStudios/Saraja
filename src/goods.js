// Sieni, tuohi, pihka, kvartsi ja tuohiastia (myös vedellä täytettynä). Low poly -mallit ja 64 x 64 px
// pikselitekstuurit samaan tyyliin kuin kivikirveessä (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Sieni: herkkutatti. Ruskea, kupera lakki, jonka reuna on vaaleampi; alla kellertävä pillistö; paksu,
//   pullea valkoinen jalka, jonka yläosassa on verkkokuvio ja tyvessä multaa.
// Tuohi: kevyesti kaartuva tuohikappale, jonka reunat ovat repaleiset ja päät hieman käpristyneet. Ulkopinta
//   valkoinen tummin vaakasuorin huokosviiruin, sisäpinta oranssinruskea.
// Pihka: kiiltävä meripihkanvärinen möykky pyöreistä, toisiinsa valuneista pisaroista; sisällä roskia ja ilmakupla.
// Kvartsi: yksi särmikäs maitokvartsin sirpale; tuoreet murtopinnat kirkkaat, alapinnassa ruostetahra.
// Tuohiastia: tuohirove. Pyöreähkö, ylöspäin levenevä astia, suulla vitsavanne, joka on sidottu juurella;
//   ulkona valkoinen tuohi, sisällä oranssinruskea. Vesiastiassa pinnalla vesi, jossa heijastuu valoa.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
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

// ---------- Tuohi: tuohikappale ----------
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
  // tuohikappale: kevyesti kaartuva levy (kaari leveyssuunnassa), repaleiset reunat, päät hieman käpristyneet.
  // Ruudukko NX x NZ; reunapisteitä siirretään tiivistetyllä hashilla sisäänpäin, jolloin reunasta tulee rosoinen.
  const tex = barkTex(), tris = [], L = 0.19, W = 0.12, NX = 9, NZ = 5, RB = 0.085;
  const pos = (i, j, off) => {
    let x = (i / NX - 0.5) * L, z = (j / NZ - 0.5) * W;
    if (j === 0 || j === NZ) z -= Math.sign(z) * hash(i + 3, j + 17) * 0.012;
    if (i === 0 || i === NX) x -= Math.sign(x) * hash(i + 41, j + 5) * 0.014;
    const t = z / RB, ex = Math.max(0, Math.abs(x) - L * 0.32);
    const y = RB * (1 - Math.cos(t)) + ex * ex * 9 + off * Math.cos(t), zz = RB * Math.sin(t) - off * Math.sin(t);
    return { p: [x, y - 0.02, zz], uv: [i / NX, j / NZ] };
  };
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    for (const [off, y0] of [[0.0013, 0], [-0.0013, 32]]) {
      const q = [pos(i, j, off), pos(i + 1, j, off), pos(i + 1, j + 1, off), pos(i, j + 1, off)];
      for (const v of q) v.uv = UV(v.uv[0] * 63, y0 + v.uv[1] * 31);
      tris.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]);
    }
  }
  return grp(new THREE.Mesh(flatGeo(tris), mat(tex, { sh: 10 })));
});

// ---------- Pihka: pisarat kaarnalla ----------
const RP = { a: [[110, 48, 6], [160, 84, 10], [206, 128, 22], [236, 172, 46], [250, 212, 104], [255, 240, 186]], d: [[64, 32, 8], [92, 50, 12]] };
function resinTex() {
  return pixTex((put) => {
    // pystygradientti (v = korkeus): pohja syvää meripihkaa, yläosa kirkasta kultaa. Sisällä pari roskaa,
    // ilmakupla ja kirkas "valo läpi" -alue alaosassa (läpikuultavuuden tuntu).
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      let k = y < 10 ? 4 : y < 24 ? 3 : y < 40 ? 2 : y < 54 ? 1 : 0;
      if (y >= 40 && y < 52 && Math.hypot((x - 40) / 9, (y - 46) / 4) < 1) k = 3;                  // valo kuultaa läpi
      let c = RP.a[k];
      if ((x === 18 && y === 30) || (x === 19 && y === 31) || (x === 47 && y === 22) || (x === 29 && y === 44)) c = RP.d[0];
      if ((x === 9 && y === 37) || (x === 55 && y === 33)) c = RP.d[1];
      if (Math.hypot(x - 33, y - 27) < 1.3) c = RP.a[5];                                            // ilmakupla
      if (Math.hypot(x - 22, y - 6) < 2.2 || Math.hypot(x - 52, y - 9) < 1.4) c = RP.a[5];          // kiilto ylhäällä
      put(x, y, c);
    }
  });
}
// pyöreä pihkakupla: ikosaedri (taso 1), litistetty, hieman muhkurainen; uv = korkeuden mukaan (gradientti)
function resinBlob(cx, cy, cz, r, sy, sx = 1, seed = 0) {
  const ico = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(), P = ico.attributes.position, tris = [], v = new THREE.Vector3();
  const pt = (i) => {
    v.fromBufferAttribute(P, i);
    const j = 1 + (hash(Math.round(v.x * 50) + seed * 31 + 7, Math.round(v.y * 50 + v.z * 23) + 3) - 0.5) * 0.14;
    const y = Math.max(-0.35, v.y) * sy * r * j;   // pohja litteä (pisara on valunut alustaa vasten)
    return { p: [cx + v.x * r * sx * j, cy + y, cz + v.z * r * j], uv: UV(32 + v.x * 28 + v.z * 6, 46 - (v.y + 0.35) / 1.35 * 42) };
  };
  for (let t = 0; t < P.count; t += 3) tris.push([pt(t), pt(t + 1), pt(t + 2)]);
  return tris;
}
const pihka = once('pihka', () => {
  const tex = resinTex();
  // möykky: iso kupu, sen päällä pienempi pisara, kylkeen valunut kieleke ja irtonainen pikkupisara
  const tris = [
    ...resinBlob(0, 0.02, 0, 0.055, 0.8, 1.15, 1),
    ...resinBlob(-0.02, 0.058, 0.01, 0.032, 0.95, 1, 2),
    ...resinBlob(0.055, 0.012, -0.012, 0.03, 0.6, 1.6, 3),
    ...resinBlob(-0.062, 0.008, -0.03, 0.018, 0.8, 1, 4),
  ];
  return grp(new THREE.Mesh(flatGeo(tris), mat(tex, { sh: 110, sp: 0xc89650, extra: { emissive: 0x3a1c00 } })));
});

// ---------- Kvartsi: sirpale ----------
const QP = { q: [[150, 156, 164], [186, 192, 198], [214, 218, 222], [236, 238, 240], [252, 252, 252]], r: [[150, 82, 40], [190, 120, 66]] };
function quartzTex() {
  return pixTex((put) => {
    // x 0-63 / y 0-31 vanha (rapautunut) pinta: maitomainen, rautaläikkä; y 32-63 murtopinta: kirkkaampi, kiiltävät harjat
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const fr = y >= 32, ly = y % 32;
      let k = fr ? (ly < 10 ? 4 : ly < 22 ? 3 : 2) : (ly < 12 ? 2 : ly < 24 ? 1 : 0) + ((x + y) % 7 === 0 ? 1 : 0);
      let c = QP.q[Math.min(4, k)];
      if (!fr && Math.hypot((x - 20) / 4, (ly - 18) / 2.5) < 1) c = QP.r[(x + ly) % 3 === 0 ? 1 : 0];   // rautaläikkä
      if (!fr && Math.hypot((x - 50) / 3, (ly - 8) / 2) < 1) c = QP.r[1];
      if (fr && Math.abs(Math.hypot(x - 6, ly - 40) - 30) < 0.7) c = QP.q[2];                          // simpukkamainen harja
      put(x, y, c);
    }
  });
}
const kvartsi = once('kvartsi', () => {
  // yksi särmikäs sirpale: kourallinen käsin asetettuja pisteitä, joista kupera kuori; litteähkö, pitkä ja terävä.
  // Alaspäin katsovat tahot ovat vanhaa, rapautunutta pintaa (ruostetahra), muut tuoreita murtopintoja.
  const pts = [[-0.11, 0.0, 0.0], [0.1, 0.012, -0.01], [0.085, -0.008, 0.02], [-0.02, 0.045, 0.012], [0.03, 0.038, -0.018],
    [-0.05, -0.022, 0.034], [0.02, -0.025, 0.03], [-0.04, -0.018, -0.03], [0.04, -0.02, -0.026], [-0.075, 0.026, -0.006], [0.06, 0.03, 0.01]]
    .map((q) => new THREE.Vector3(...q));
  const geo = new ConvexGeometry(pts).toNonIndexed(), P = geo.attributes.position, tris = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), n = new THREE.Vector3();
  for (let t = 0; t < P.count; t += 3) {
    A.fromBufferAttribute(P, t); B.fromBufferAttribute(P, t + 1); C.fromBufferAttribute(P, t + 2);
    n.subVectors(C, B).cross(new THREE.Vector3().subVectors(A, B)).normalize();
    const old = n.y < -0.5, ax = Math.abs(n.x) > Math.abs(n.z) ? 'z' : 'x';
    tris.push([A, B, C].map((v) => ({ p: [v.x, v.y, v.z], uv: UV(32 + v[ax] * 250, (old ? 16 : 48) + v.y * 250) })));
  }
  return grp(new THREE.Mesh(flatGeo(tris), mat(tex(), { sh: 70, sp: 0x666666 })));
  function tex() { return quartzTex(); }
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
