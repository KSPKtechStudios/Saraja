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
// Kerrosmarja koostuu nystyröistä (luumarjoista), jotka on pakattu tiiviisti kukkapohjan muotoiselle pinnalle.
// Jokainen nystyrä on hieman litistetty pallo, jonka napa osoittaa pinnan normaalin suuntaan.
// Nystyrän tekstuuri x 0-15 / y 0-15 (v = 0 napa): vaalea, mehukas keskus, värikylläinen reuna, valopiste.
// Sisäpinta x 16-31 / y 0-15.
function drupePaint(put, P, core, hairs) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let k = hairs ? (y < 2 ? 4 : y < 4 ? 3 : y < 6 ? 2 : y < 8 ? 1 : 0) : (y < 3 ? 3 : y < 6 ? 2 : y < 8 ? 1 : 0);
    if (y >= 1 && y <= 2 && (x === 2 || x === 3)) k = 5;                                 // valopiste
    if (hairs && y >= 3 && y <= 6 && (x * 7 + y * 3) % 13 === 0) k = 4;                  // vadelman hienot karvat
    put(x, y, P[k]);
    put(16 + x, y, core[(x + y) % 5 === 0 ? 0 : 1]);
  }
}
const UP = new THREE.Vector3(0, 1, 0);
// Kerrosmarja: rows = [[t, n, koko], ...] (t 0 = pohja, 1 = kärki), pinnan säde prof(t), korkeus H.
// open = ontto pohja (vadelma irtoaa kukkapohjasta): sisäpinta on avoin kuori, jonka onkalo näkyy pohjasta.
function aggregate(prof, H, rows, dr, seed, flat, open, seg = 8) {
  const tris = [];
  const core = sphere(10, 6, [16, 0, 32, 16], ([x, y, z]) => { const t = (y + 1) / 2, r = prof(t) * 0.8; return [x * r, t * H, z * r]; });
  tris.push(...(open ? core.filter((tri) => tri.some((q) => q.p[1] > H * 0.1)) : core));
  const pos = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4();
  for (const [i, [t, cnt, sz]] of rows.entries()) {
    const r = prof(t), dt = 0.01, slope = (prof(t + dt) - prof(t - dt)) / (2 * dt) / H;      // dr/dy
    for (let k = 0; k < cnt; k++) {
      const a = ((k + (i % 2) * 0.5) / cnt) * Math.PI * 2 + hash(i, seed) * 0.5;
      pos.set(Math.cos(a) * r, t * H, Math.sin(a) * r);
      n.set(Math.cos(a), -slope, Math.sin(a)).normalize();
      if (t > 0.97) n.copy(UP); else if (t > 0.8) n.lerp(UP, 0.4).normalize();
      q.setFromUnitVectors(UP, n);
      const s = dr * sz * (0.92 + hash(i * 17 + k, seed + 1) * 0.16);
      m.compose(pos, q, new THREE.Vector3(s, s * flat, s));
      tris.push(...apply(sphere(seg, Math.round(seg * 0.75), [0, 0, 16, 16]), m));
    }
  }
  return tris;
}

// Vadelma: kirkkaan vaaleanpunertavan punainen, noin sata pientä nystyrää, pinta himmeä hienojen karvojen takia.
// Muoto on pyöreähkö kartio (hieman pidempi kuin leveä), leveimmillään lähellä pohjaa, ja pohja on ontto.
const RED = [[100, 10, 30], [156, 20, 46], [200, 36, 66], [222, 72, 98], [240, 128, 150], [255, 222, 228]];
function vadelma() {
  const tex = paint((put) => drupePaint(put, RED, [[226, 176, 168], [242, 206, 196]], true));
  const tris = [];
  const prof = (t) => { t = Math.min(1, Math.max(0, t)); return 0.046 * Math.sqrt(1 - t ** 1.7) * (1 - 0.2 * t) * (0.86 + 0.14 * Math.min(1, t / 0.2)) + 0.003; };   // kartiomainen, pyöreä kärki, pohjan aukko hieman kapeampi
  const rows = [];
  for (let i = 0; i < 8; i++) { const t = 0.04 + i * 0.125, r = prof(t); rows.push([Math.min(1, t), Math.max(1, Math.round((Math.PI * 2 * r) / 0.0165)), 1]); }
  const berry = aggregate(prof, 0.105, rows, 0.0105, 3, 0.8, true);
  tris.push(...apply(berry, mat4([-0.045, -0.05, 0], [0.12, 0, 0.1])));
  // toinen marja kallistettuna, ontto pohja katsojaan päin
  tris.push(...apply(berry, mat4([0.07, -0.02, 0.06], [-1.15, 0.4, -0.35], 0.95)));
  const g = new THREE.Group(); g.add(mesh(tris, tex, 8)); return g;
}

// Lakka: pehmeä, pyöreähkö marja, jossa on vain 5-25 isoa, mehukkaan läpikuultavaa nystyrää. Kypsänä
// meripihkan kullankeltainen, nystyröiden reunoilla ja pohjassa punertava punastus.
const AMBER = [[196, 92, 48], [228, 134, 56], [246, 172, 72], [252, 200, 104], [255, 220, 140], [255, 246, 214]];
function lakka() {
  const tex = paint((put) => drupePaint(put, AMBER, [[196, 102, 46], [220, 138, 62]], false));
  const prof = (t) => 0.03 * Math.sqrt(Math.max(0, 1 - ((t - 0.42) / 0.62) ** 2)) + 0.006;
  const tris = aggregate(prof, 0.075, [[0.14, 7, 1], [0.52, 7, 1.04], [0.88, 3, 0.95]], 0.0235, 7, 0.9, false, 10);
  const g = new THREE.Group(); g.add(mesh(tris, tex, 60)); return g;
}

export const BERRY_MODELS = { mustikka, vadelma, lakka };
