// Marjojen esinemallit (mustikka, vadelma, lakka): low poly, litteä varjostus ja 64 x 64 px pikselitekstuurit
// kuten kivikirveessä (harkitut muodot, ei kohinaa, valo ylhäältä). Muodot on otettu oikeista marjoista:
// - mustikka: pieni, hieman litteä pallo, tumma sinimusta ja vahahuurteinen; yläpäässä viisilehtinen kruunu kuopassa.
//   Kuvassa kolme marjaa ilman varpua ja lehtiä.
// - vadelma: sormustimen muotoinen kerrosmarja, jossa on kymmeniä pieniä kiiltäviä nystyröitä; pohja on ontto
//   (poimittu irti kukkapohjasta). Kaksi marjaa, joista toinen kallistuu niin, että onkalo näkyy.
// - lakka: harvempi, isompinystyräinen kullankeltainen kerrosmarja.
// Käyttäjän toive: pelkät marjat, ei lehtiä eikä varsia.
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
const mesh = (tris, tex, shin) => {
  const m = new THREE.Mesh(flatGeo(tris), shin ? new THREE.MeshPhongMaterial({ map: tex, flatShading: true, side: THREE.DoubleSide, shininess: shin, specular: 0x2a2a2a })
    : new THREE.MeshLambertMaterial({ map: tex, flatShading: true, side: THREE.DoubleSide }));
  m.castShadow = true; return m;
};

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
  });
}
function mustikka() {
  const tex = blueTex(), tris = [];
  const berry = (t, s, e) => apply(sphere(10, 6, [0, 0, 32, 32], ([x, y, z]) => [x, y * 0.86 - (y > 0.9 ? 0.06 : 0), z]), mat4(t, e, s));
  tris.push(...berry([0, 0, 0], 0.058, [-0.6, 0, 0.3]), ...berry([0.105, 0.012, -0.02], 0.054, [0.5, 1, -0.3]), ...berry([0.045, 0.095, -0.05], 0.052, [0.7, 2, 0.4]));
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
  });
  const tris = [];
  // sormustin: leveä pohja, pyöreä kärki
  const prof = (t) => 0.048 * Math.sqrt(Math.max(0, 1 - t ** 2.4)) + 0.004;
  const berry = aggregate(prof, 0.085, 5, 0.0135, 3);
  tris.push(...apply(berry, mat4([-0.04, -0.04, 0.02], [0.1, 0, 0.12])));
  // toinen kyljellään, ontto pohja kohti katsojaa
  tris.push(...apply(berry, mat4([0.075, -0.035, 0.03], [1.25, 0.3, -0.7], 0.95)));
  const g = new THREE.Group(); g.add(mesh(tris, tex, 50)); return g;
}

const AMBER = [[168, 78, 18], [218, 120, 30], [242, 162, 56], [252, 204, 110], [255, 244, 200]];
function lakka() {
  const tex = paint((put) => {
    drupePaint(put, AMBER, [[198, 116, 36], [222, 150, 60]]);
  });
  const tris = [];
  // pyöreähkö, harvoin nystyröin
  const prof = (t) => 0.05 * Math.sqrt(Math.max(0, 1 - ((t - 0.35) / 0.68) ** 2)) + 0.012;
  tris.push(...aggregate(prof, 0.085, 4, 0.019, 7));
  const g = new THREE.Group(); g.add(mesh(tris, tex, 40)); return g;
}

export const BERRY_MODELS = { mustikka, vadelma, lakka };
