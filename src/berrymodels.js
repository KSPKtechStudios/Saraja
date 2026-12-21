// Marjojen esinemallit (mustikka, vadelma, lakka): low poly, litteä varjostus ja 64 x 64 px pikselitekstuurit
// kuten kivikirveessä (harkitut muodot, ei kohinaa, valo ylhäältä). Muodot on otettu oikeista marjoista:
// - mustikka: pieni, hieman litteä pallo, tumma sinimusta ja vahahuurteinen; yläpäässä viisilehtinen kruunu kuopassa.
//   Kolme marjaa vihreässä, särmikkäässä varvussa, jossa on pieniä soikeita, hienosahalaitaisia lehtiä.
// - vadelma: sormustimen muotoinen kerrosmarja, jossa on kymmeniä pieniä kiiltäviä nystyröitä; pohja on ontto
//   (poimittu irti kukkapohjasta). Kaksi marjaa, joista toinen kyljellään niin, että onkalo näkyy, ja sahalaitainen lehti.
// - lakka: harvempi, isompinystyräinen kullankeltainen kerrosmarja, jonka alla on viisi leveää verholehteä ja lyhyt varsi,
//   taustalla munuaisen muotoinen, liuskainen ja ryppyinen lakan lehti.
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo, hash } from './axe.js';

function paint(fn) {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    fn((x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; });
    g.putImageData(img, 0, 0);
  }, { mip: false });
}
const UV = (r, u, v) => [(r[0] + (r[2] - r[0]) * u) / 64, 1 - (r[1] + (r[3] - r[1]) * v) / 64];   // r = [x0, y0, x1, y1] px
const mat4 = (t = [0, 0, 0], e = [0, 0, 0], s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(...t), new THREE.Quaternion().setFromEuler(new THREE.Euler(...e)), new THREE.Vector3(s, s, s));
const apply = (tris, m) => { const v = new THREE.Vector3(); return tris.map((tri) => tri.map((q) => ({ p: v.set(...q.p).applyMatrix4(m).toArray(), uv: q.uv }))); };

// Pallo: seg sektoria, rings kerrosta; u kiertää, v = 0 ylänapa. f(x, y, z) muokkaa pistettä (yksikköpallolla).
function sphere(seg, rings, rect, f = (p) => p, rot = 0) {
  const P = (i, k) => { const th = (i / rings) * Math.PI, a = rot + (k / seg) * Math.PI * 2; return f([Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a)]); };
  const tris = [];
  for (let i = 0; i < rings; i++) for (let k = 0; k < seg; k++) {
    const a = { p: P(i, k), uv: UV(rect, k / seg, i / rings) }, b = { p: P(i, k + 1), uv: UV(rect, (k + 1) / seg, i / rings) };
    const c = { p: P(i + 1, k + 1), uv: UV(rect, (k + 1) / seg, (i + 1) / rings) }, d = { p: P(i + 1, k), uv: UV(rect, k / seg, (i + 1) / rings) };
    if (i > 0) tris.push([a, c, b]);
    if (i < rings - 1) tris.push([a, d, c]);
  }
  return tris;
}
// Lehti keskisuonta pitkin: t 0..1 (tyvi -> kärki), w(t) puolileveys, fold = V-taitos, curl = kaartuminen.
// Paikallisesti lehti on x-akselilla, leveys z, taitos y. uv tasoprojektiona alueelle rect (x = t, y = leveys).
function leaf(n, w, W, L, rect, { fold = 0.25, curl = 0.15 } = {}) {
  const tris = [], pt = (t, s) => { const z = s * w(t) * W; return { p: [t * L, Math.abs(z) * fold - curl * L * t * t, z], uv: UV(rect, t, 0.5 + s * w(t) * 0.5) }; };
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n;
    for (const s of [-1, 1]) {
      const c0 = pt(t0, 0), c1 = pt(t1, 0), e0 = pt(t0, s), e1 = pt(t1, s);
      tris.push(s > 0 ? [c0, e0, e1] : [c0, e1, e0], s > 0 ? [c0, e1, c1] : [c0, c1, e1]);
    }
  }
  return tris;
}
// Särmikäs varsi pisteiden kautta (n-kulmainen poikkileikkaus)
function stem(pts, r, n, rect) {
  const tris = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const A = new THREE.Vector3(...pts[i]), B = new THREE.Vector3(...pts[i + 1]), T = B.clone().sub(A).normalize();
    const N = new THREE.Vector3(0, 0, 1).cross(T).normalize(); if (N.lengthSq() < 0.1) N.set(1, 0, 0);
    const Bn = T.clone().cross(N);
    const ring = (C, rr) => Array.from({ length: n + 1 }, (_, k) => { const a = (k / n) * Math.PI * 2; return C.clone().addScaledVector(N, Math.cos(a) * rr).addScaledVector(Bn, Math.sin(a) * rr).toArray(); });
    const ra = ring(A, r * (1 - i * 0.12)), rb = ring(B, r * (1 - (i + 1) * 0.12));
    for (let k = 0; k < n; k++) {
      const v0 = i / (pts.length - 1), v1 = (i + 1) / (pts.length - 1);
      const a = { p: ra[k], uv: UV(rect, k / n, v0) }, b = { p: ra[k + 1], uv: UV(rect, (k + 1) / n, v0) }, c = { p: rb[k + 1], uv: UV(rect, (k + 1) / n, v1) }, d = { p: rb[k], uv: UV(rect, k / n, v1) };
      tris.push([a, b, c], [a, c, d]);
    }
  }
  return tris;
}
const mesh = (tris, tex, shin) => {
  const m = new THREE.Mesh(flatGeo(tris), shin ? new THREE.MeshPhongMaterial({ map: tex, flatShading: true, side: THREE.DoubleSide, shininess: shin, specular: 0x2a2a2a })
    : new THREE.MeshLambertMaterial({ map: tex, flatShading: true, side: THREE.DoubleSide }));
  m.castShadow = true; return m;
};

// Lehden tekstuuri (alue x 32-63 / y 0-31, x = keskisuonen suunta, y = leveys): tasainen pohja, vaalea keskisuoni,
// vinot sivusuonet; reunalla tummempi raita. pal = [tumma, pohja, vaalea, suoni]
function leafPaint(put, pal, veinStep, impressed) {
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const dy = Math.abs(y - 15.5);
    let c = pal[1];
    if (dy > 13) c = pal[0];
    else if (dy < 1) c = pal[3];
    else if ((x - dy * 0.9 + 64) % veinStep < 1) c = impressed ? pal[0] : pal[2];      // sivusuonet kaartuvat kärkeen päin
    else if (y < 15 && dy > 4 && dy < 9) c = pal[2];                                    // yläpuoliskon valo
    put(32 + x, y, c);
  }
}

// ---------- Mustikka ----------
const BLUE = [[12, 12, 28], [22, 26, 54], [34, 40, 78], [56, 66, 110], [92, 104, 150], [168, 178, 210]];
function blueTex() {
  return paint((put) => {
    // marja x 0-31 / y 0-31 (pallo: u ympäri, v = 0 kruunu): kruunun viisi kuivaa verholehteä tähtenä kuopan ympärillä,
    // huurteinen yläosa, tumma alaosa, kiiltopiste. Huurre harvoina laikkuina kiinteällä hajautuksella.
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const lobe = ((x * 5) / 32) % 1;
      let k;
      if (y < 2) k = 0;
      else if (y < 4) k = lobe > 0.25 && lobe < 0.75 ? (y === 3 ? 2 : 3) : 1;         // kruunun lehdet ja niiden välit
      else if (y < 18) k = hash(x >> 1, y >> 1) < 0.35 ? 4 : 3;                         // vahahuurre
      else if (y < 27) k = hash(x >> 1, (y >> 1) + 30) < 0.2 ? 3 : 2;
      else k = y > 29 ? 0 : 1;
      if (y >= 9 && y <= 10 && x >= 5 && x <= 7) k = 5;                                 // kiilto
      put(x, y, BLUE[k]);
    }
    leafPaint(put, [[48, 92, 36], [80, 140, 56], [118, 172, 80], [150, 196, 108]], 6, false);
    // varpu x 0-31 / y 32-63: vihreä, särmikäs; särmät vaaleina juovina
    for (let y = 32; y < 64; y++) for (let x = 0; x < 32; x++) put(x, y, x % 8 === 0 ? [112, 160, 74] : x % 8 === 7 ? [44, 80, 34] : [70, 120, 50]);
  });
}
function mustikka() {
  const tex = blueTex(), tris = [];
  const berry = (t, s, e) => apply(sphere(10, 6, [0, 0, 32, 32], ([x, y, z]) => [x, y * 0.86 - (y > 0.9 ? 0.06 : 0), z]), mat4(t, e, s));
  tris.push(...berry([0, 0, 0], 0.058, [-0.6, 0, 0.3]), ...berry([0.1, 0.025, -0.03], 0.054, [0.5, 1, -0.3]), ...berry([-0.06, 0.09, -0.04], 0.052, [0.7, 2, 0.4]));
  // varpu ja marjojen lyhyet perät
  tris.push(...stem([[-0.13, -0.04, -0.07], [-0.07, 0.01, -0.07], [0.0, 0.07, -0.075], [0.08, 0.11, -0.075], [0.14, 0.16, -0.07]], 0.008, 4, [0, 32, 32, 64]));
  for (const [a, b] of [[[0, 0.045, -0.02], [0.0, 0.07, -0.07]], [[0.095, 0.07, -0.045], [0.07, 0.1, -0.07]], [[-0.055, 0.13, -0.05], [-0.04, 0.04, -0.07]]])
    tris.push(...stem([a, b], 0.004, 4, [0, 32, 32, 64]));
  // pienet soikeat lehdet
  const w = (t) => Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.8 * (1 + 0.06 * Math.sin(t * 40));
  for (const [t, e, s] of [[[0.08, 0.11, -0.075], [0.2, 0.3, 0.9], 0.9], [[0.0, 0.07, -0.075], [-0.3, 2.6, 0.5], 0.8], [[0.14, 0.16, -0.07], [0.1, -0.4, 1.3], 0.75], [[-0.07, 0.01, -0.07], [0.4, 3.4, -0.6], 0.8]])
    tris.push(...apply(leaf(6, w, 0.042, 0.11, [32, 0, 64, 32]), mat4(t, e, s)));
  const g = new THREE.Group(); g.add(mesh(tris, tex, 14)); return g;
}

// ---------- Vadelma ja lakka: kerrosmarja ----------
// Nystyrä x 0-15 / y 0-15 (pallo, v = 0 ylhäällä): kiiltävä yläreuna ja valopiste, tumma alapuoli.
// Sisäpinta x 16-31 / y 0-15.
function drupePaint(put, P, core) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let k = y < 3 ? 3 : y < 8 ? 2 : y < 12 ? 1 : 0;
    if (y >= 3 && y <= 5 && x >= 3 && x <= 5) k = 4;
    put(x, y, P[k]);
    put(16 + x, y, core[(x + y) % 5 === 0 ? 0 : 1]);
  }
}
// Kerrosmarja: nystyrät riveittäin pinnalla, jonka säde on prof(t) (t 0 = pohja, 1 = kärki), sisällä täyte
function aggregate(prof, H, rows, dr, seed) {
  const tris = [];
  tris.push(...apply(sphere(8, 5, [16, 0, 32, 16], ([x, y, z]) => { const t = 1 - (y + 1) / 2; const r = prof(1 - t) * 0.82; return [x * r, (1 - t) * H, z * r]; }), mat4()));
  for (let i = 0; i < rows; i++) {
    const t = (i + 0.5) / rows, r = prof(t), n = Math.max(1, Math.round((Math.PI * 2 * r) / (dr * 1.9)));
    for (let k = 0; k < n; k++) {
      const a = (k + (i % 2) * 0.5) / n * Math.PI * 2 + hash(i, seed) * 0.4, s = dr * (0.9 + hash(i * 17 + k, seed + 1) * 0.25);
      tris.push(...apply(sphere(6, 4, [0, 0, 16, 16]), mat4([Math.cos(a) * r, t * H, Math.sin(a) * r], [0, -a, 0], s)));
    }
  }
  const top = dr * 1.1; tris.push(...apply(sphere(6, 4, [0, 0, 16, 16]), mat4([0, H * 0.98, 0], [0, 0, 0], top)));
  return tris;
}

const RED = [[96, 12, 32], [150, 22, 48], [200, 42, 66], [236, 104, 120], [255, 214, 220]];
function vadelma() {
  const tex = paint((put) => {
    drupePaint(put, RED, [[212, 168, 140], [236, 204, 176]]);
    leafPaint(put, [[38, 74, 32], [64, 108, 46], [96, 140, 66], [168, 190, 140]], 5, true);
    for (let y = 16; y < 32; y++) for (let x = 0; x < 32; x++) put(x, y, [70, 112, 48]);        // lehtiruoti
  });
  const tris = [];
  // sormustin: leveä pohja, pyöreä kärki
  const prof = (t) => 0.048 * Math.sqrt(Math.max(0, 1 - t ** 2.4)) + 0.004;
  const berry = aggregate(prof, 0.085, 5, 0.0135, 3);
  tris.push(...apply(berry, mat4([-0.04, -0.04, 0.02], [0.1, 0, 0.12])));
  // toinen kyljellään, ontto pohja kohti katsojaa
  tris.push(...apply(berry, mat4([0.07, -0.025, 0.03], [1.55, 0.3, -0.5], 0.95)));
  // sahalaitainen, suippo lehti taustalla
  const w = (t) => Math.sin(Math.PI * Math.min(1, t)) ** 0.7 * (1 - 0.25 * t) * (1 + 0.12 * (Math.floor(t * 18) % 2));
  tris.push(...apply(leaf(9, w, 0.06, 0.2, [32, 0, 64, 32], { fold: 0.3, curl: 0.12 }), mat4([-0.09, -0.07, -0.08], [0.9, -0.3, 0.75])));
  tris.push(...stem([[-0.12, -0.1, -0.08], [-0.09, -0.07, -0.08]], 0.004, 4, [0, 16, 32, 32]));
  const g = new THREE.Group(); g.add(mesh(tris, tex, 50)); return g;
}

const AMBER = [[168, 78, 18], [218, 120, 30], [242, 162, 56], [252, 204, 110], [255, 244, 200]];
function lakka() {
  const tex = paint((put) => {
    drupePaint(put, AMBER, [[198, 116, 36], [222, 150, 60]]);
    // lakan lehti x 32-63 / y 0-31 (tasoprojektio, keskipiste 16,16): kämmenmäiset suonet, ryppyinen pinta
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const dx = x - 15.5, dy = y - 15.5, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy);
      const vein = Math.abs(((a / (Math.PI * 2)) * 7 + 7) % 1 - 0.5) > 0.44 && d > 2;
      const wr = Math.floor(d / 3) % 2 === 0;                                           // rypyt kehinä
      put(32 + x, y, vein ? [150, 176, 104] : d > 14 ? [54, 86, 38] : wr ? [84, 122, 56] : [100, 140, 66]);
    }
    // verholehti x 0-31 / y 16-31 ja varsi
    for (let y = 16; y < 32; y++) for (let x = 0; x < 32; x++) { const dy = Math.abs(y - 23.5); put(x, y, dy < 1 ? [140, 150, 84] : dy > 6 ? [78, 92, 40] : [108, 122, 58]); }
  });
  const tris = [];
  // pyöreähkö, harvoin nystyröin
  const prof = (t) => 0.05 * Math.sqrt(Math.max(0, 1 - ((t - 0.35) / 0.68) ** 2)) + 0.012;
  tris.push(...aggregate(prof, 0.085, 4, 0.019, 7));
  // viisi leveää verholehteä marjan alla, kärjet kaartuvat alas
  const sw = (t) => Math.sin(Math.PI * Math.min(1, t * 0.95)) ** 0.6 * (1 - 0.5 * t);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + 0.3;
    tris.push(...apply(leaf(4, sw, 0.04, 0.095, [0, 16, 32, 32], { fold: 0.2, curl: 0.12 }), mat4([Math.cos(a) * 0.01, 0.004, Math.sin(a) * 0.01], [0, -a, -0.32])));
  }
  tris.push(...stem([[0, 0.0, 0], [0.01, -0.06, 0.01], [0.03, -0.12, 0.0]], 0.005, 5, [0, 16, 32, 32]));
  // lakan lehti taustalla: munuaisen muotoinen, viisi matalaa liuskaa, sahalaita, hieman kupera
  const leafR = (th) => 0.085 * (1 + 0.08 * Math.cos(th * 5) + 0.035 * (Math.round(th * 30) % 2));
  const N = 40, Lv = [];
  for (let i = 0; i <= N; i++) { const th = -2.75 + (i / N) * 5.5; Lv.push([Math.cos(th) * leafR(th), Math.sin(th) * leafR(th)]); }
  const lp = ([x, z]) => ({ p: [x, -0.12 * (x * x + z * z) / 0.085, z], uv: [(32 + 16 + (x / 0.1) * 16) / 64, 1 - (16 + (z / 0.1) * 16) / 64] });
  const leafTris = [];
  for (let i = 0; i < N; i++) leafTris.push([lp([0, 0]), lp(Lv[i]), lp(Lv[i + 1])]);
  tris.push(...apply(leafTris, mat4([-0.05, -0.05, -0.09], [1.15, 0.4, 0.2])));
  const g = new THREE.Group(); g.add(mesh(tris, tex, 40)); return g;
}

export const BERRY_MODELS = { mustikka, vadelma, lakka };
