// Esineiden kuvakkeet renderöidään esineiden omista 3D-malleista (ei piirrettyjä pikselikuvia).
// Pieni oma WebGL-piirtäjä renderöi mallin kolminkertaisella tarkkuudella reunanpehmennyksen kanssa, ja kuva
// pienennetään pehmeästi näytön tarkkuuteen: kuvake näyttää aidolta 3D-renderöinniltä eikä pikselitaiteelta.
// Varjon lisää kutsuja (pikavalikko ja reppu). Tulokset välimuistissa (avain + koko).
//
// Kirves ja nuija käyttävät pelin omia malleja (axe.js, club.js). Muut esineet on koottu tässä yksinkertaisista
// low poly -muodoista, joiden tahkoilla on oma väri (litteä varjostus, kiinteä hajautus eikä satunnaisuutta).
import * as THREE from 'three';
import { makeAxe, makeGroundAxe, makePick, hash } from './axe.js';
import { makeAntler } from './antler.js';
import { WOOD_MODELS } from './woodmodels.js';
import { makeClub } from './club.js';
import { makeSword } from './sword.js';
import { makeShield } from './shield.js';
import { makeAntlerShield } from './sarvikilpi.js';
import { makeShovel, makeHoe } from './digtools.js';
import { ITEM_MODELS } from './itemmodels.js';
import { BERRY_MODELS } from './berrymodels.js';
import { makeSpear } from './spear.js';
import { makeHammer } from './hammer.js';
import { makeBow, makeArrow, makeFireArrow } from './bow.js';
import { makeTorch } from './torch.js';
import { makeKnife } from './knife.js';

const _c = new THREE.Color();
// Kokoaja: lisätään geometrioita värifunktiolla (tahkon normaali, keskipiste, tahkon numero) -> [r, g, b] 0-255
class Build {
  constructor() { this.pos = []; this.col = []; this.glowPos = []; this.glowCol = []; }
  add(geo, color, { m = null, jitter = 0, glow = false } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (m) g.applyMatrix4(m);
    const P = g.attributes.position, pos = glow ? this.glowPos : this.pos, col = glow ? this.glowCol : this.col;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), mid = new THREE.Vector3();
    for (let t = 0; t < P.count; t += 3) {
      a.fromBufferAttribute(P, t); b.fromBufferAttribute(P, t + 1); c.fromBufferAttribute(P, t + 2);
      n.subVectors(c, b).cross(a.clone().sub(b)).normalize();
      mid.copy(a).add(b).add(c).divideScalar(3);
      let rgb = typeof color === 'function' ? color(n, mid, t / 3) : color;
      if (jitter) { const j = 1 + (hash(t, pos.length) - 0.5) * jitter; rgb = rgb.map((x) => Math.min(255, x * j)); }
      _c.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace);
      for (const v of [a, b, c]) { pos.push(v.x, v.y, v.z); col.push(_c.r, _c.g, _c.b); }
    }
    return this;
  }
  mesh() {
    const grp = new THREE.Group();
    const mk = (pos, col, mat) => {
      if (!pos.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.computeVertexNormals();
      grp.add(new THREE.Mesh(g, mat));
    };
    mk(this.pos, this.col, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
    mk(this.glowPos, this.glowCol, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    return grp;
  }
}

const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
// kärkien siirto kiinteällä hajautuksella: muhkuraisuus kiviin, lihaan ja marjoihin
function lumpy(geo, amt, seed = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const P = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    const k = Math.round(v.x * 97 + seed) * 31 + Math.round(v.y * 89) * 17 + Math.round(v.z * 83);
    v.multiplyScalar(1 + (hash(k, seed) - 0.5) * amt);
    P.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
const cyl = (r0, r1, h, n = 7) => new THREE.CylinderGeometry(r0, r1, h, n, 1);
// sylinterin vaippa / päädyt eri värein (päädyn normaali on akselin suuntainen)
const capCol = (side, cap, axis = new THREE.Vector3(0, 1, 0)) => (n) => (Math.abs(n.dot(axis)) > 0.85 ? cap : side);

const MODELS = {
  kivikirves: () => makeAxe().clone(),
  hiottukirves: () => makeGroundAxe().clone(),
  sarvikuokka: () => makePick(),
  // hirvensarvi: leveä lapio ja reunan piikit, kerma-ruskea
  sarvi: () => {
    const b = new Build(), col = (n) => (n.z > 0.3 ? [222, 204, 168] : n.z < -0.3 ? [150, 124, 92] : [190, 166, 128]);
    b.add(lumpy(new THREE.IcosahedronGeometry(0.2, 1), 0.2, 5), col, { m: M(0.02, 0.02, 0, 0, 0, 0.3, 1.3, 0.75, 0.22), jitter: 0.12 });
    b.add(cyl(0.035, 0.045, 0.22, 6), [176, 150, 112], { m: M(-0.24, -0.15, 0, 0, 0, 1.0) });
    for (let i = 0; i < 5; i++) b.add(new THREE.ConeGeometry(0.03, 0.14, 5), col, { m: M(-0.1 + i * 0.075, 0.16 + Math.sin(i) * 0.02, 0, 0, 0, -0.3 + i * 0.12) });
    return b.mesh();
  },
  // maitokvartsi: särmikäs valkoinen möhkäle ja pari kidettä
  kvartsi: () => {
    const b = new Build(), col = (n) => (n.y > 0.5 ? [250, 250, 248] : n.x > 0.3 ? [222, 226, 232] : n.y < -0.3 ? [150, 156, 166] : [196, 202, 212]);
    b.add(lumpy(new THREE.OctahedronGeometry(0.17, 1), 0.35, 7), col, { m: M(0, -0.02, 0, 0.3, 0.5, 0.1, 1.2, 0.8, 1), jitter: 0.08 });
    b.add(new THREE.ConeGeometry(0.045, 0.2, 6), col, { m: M(0.1, 0.12, 0.02, 0, 0, -0.35) });
    b.add(new THREE.ConeGeometry(0.035, 0.14, 6), col, { m: M(0.02, 0.13, -0.04, 0.2, 0, 0.15) });
    return b.mesh();
  },
  // tuohirove: valkoinen, mustat korkkiraot, ruskea reuna; vettä täynnä sininen pinta
  tuohiastia: (water = false) => {
    const b = new Build();
    b.add(cyl(0.15, 0.12, 0.2, 10).toNonIndexed(), (n, p) => (n.y > 0.85 ? [70, 48, 30] : n.y < -0.85 ? [168, 120, 80] : Math.abs((p.y * 45) % 2) < 0.3 ? [44, 40, 36] : [236, 232, 220]), { jitter: 0.06 });
    b.add(new THREE.TorusGeometry(0.15, 0.015, 4, 12), [150, 104, 64], { m: M(0, 0.1, 0, Math.PI / 2) });
    if (water) b.add(new THREE.CircleGeometry(0.135, 12), [96, 168, 214], { m: M(0, 0.104, 0, -Math.PI / 2) });
    return b.mesh();
  },
  'tuohiastia.vesi': () => MODELS.tuohiastia(true),
  nuija: () => makeClub().clone(),
  puu: (bark = [[92, 66, 42], [70, 50, 32]], end = [214, 176, 118], ring = [176, 132, 82]) => {
    const b = new Build();
    for (const [x, y, z, l] of [[-0.06, 0, 0.04, 0.42], [0.07, 0, -0.03, 0.46], [0, 0.1, 0, 0.44]]) {
      const ax = new THREE.Vector3(1, 0, 0).applyEuler(new THREE.Euler(0, 0.25, 0));
      b.add(cyl(0.06, 0.06, l, 8), (n, p, t) => (Math.abs(n.dot(ax)) > 0.85 ? (Math.hypot(p.y - y, p.z - z) < 0.03 ? ring : end) : bark[t % 2]), { m: M(x, y, z, 0, 0.25, Math.PI / 2), jitter: 0.12 });
    }
    return b.mesh();
  },
  // puulaadut: ydinpuu = punainen pihkainen sydän tummassa männyn kaarnassa, jalopuu = valkokuorinen koivuhalko
  ydinpuu: () => MODELS.puu([[104, 60, 36], [80, 44, 26]], [196, 112, 66], [150, 70, 38]),
  jalopuu: () => MODELS.puu([[226, 222, 210], [60, 56, 50]], [236, 214, 170], [206, 182, 138]),
  kivi: () => new Build().add(lumpy(new THREE.IcosahedronGeometry(0.16, 1), 0.3, 3), (n) => (n.y > 0.4 ? [150, 146, 136] : n.y < -0.3 ? [72, 70, 66] : [112, 108, 100]), { m: M(0, 0, 0, 0.3, 0.4, 0, 1.15, 0.8, 1), jitter: 0.18 }).mesh(),
  mustikka: () => {
    const b = new Build();
    [[0, 0, 0], [0.07, 0.01, 0.03], [-0.06, 0.02, 0.04], [0.02, 0.06, -0.03], [-0.03, -0.05, -0.02], [0.06, -0.05, -0.04], [-0.07, 0.07, -0.02]]
      .forEach(([x, y, z], i) => b.add(new THREE.IcosahedronGeometry(0.042, 1), (n) => (n.y > 0.75 ? [96, 110, 170] : n.y > 0.2 ? [52, 62, 120] : [30, 34, 72]), { m: M(x, y, z, i, i * 2, 0), jitter: 0.1 }));
    b.add(new THREE.ConeGeometry(0.05, 0.13, 4), [70, 128, 52], { m: M(0.02, 0.1, 0.06, 1.2, 0, -0.7, 1, 1, 0.25), jitter: 0.15 });
    return b.mesh();
  },
  vadelma: () => {
    const b = new Build();
    for (const [bx, by, s] of [[-0.06, 0, 1], [0.07, -0.02, 0.9], [0, 0.08, 0.95]]) {
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4, h = (i / 13) * 2 - 1, r = Math.sqrt(1 - h * h) * 0.05;
        b.add(new THREE.IcosahedronGeometry(0.022 * s, 0), (n) => (n.y > 0.5 ? [232, 98, 112] : [168, 34, 52]), { m: M(bx + Math.cos(a) * r * s, by + h * 0.055 * s, Math.sin(a) * r * s), jitter: 0.12 });
      }
    }
    return b.mesh();
  },
  lakka: () => {
    const b = new Build();
    for (const [bx, by, s] of [[-0.05, -0.01, 1], [0.06, 0.03, 0.85]]) {
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4, h = (i / 11) * 2 - 1, r = Math.sqrt(1 - h * h) * 0.05;
        b.add(new THREE.IcosahedronGeometry(0.026 * s, 0), (n) => (n.y > 0.5 ? [252, 204, 112] : [222, 130, 40]), { m: M(bx + Math.cos(a) * r * s, by + h * 0.05 * s, Math.sin(a) * r * s), jitter: 0.12 });
      }
      b.add(new THREE.ConeGeometry(0.05 * s, 0.03, 5), [92, 120, 54], { m: M(bx, by - 0.06 * s, 0, Math.PI, 0, 0), jitter: 0.2 });
    }
    return b.mesh();
  },
  paisti: () => {
    const b = new Build();
    b.add(lumpy(new THREE.IcosahedronGeometry(0.13, 1), 0.28, 7), (n) => (n.y > 0.5 ? [148, 84, 40] : n.y > -0.2 ? [110, 58, 28] : [70, 36, 18]), { m: M(0.03, 0, 0, 0.2, 0.3, 0.2, 1.2, 0.75, 0.95), jitter: 0.2 });
    b.add(cyl(0.022, 0.022, 0.22, 6), [226, 214, 188], { m: M(-0.14, 0.04, 0, 0, 0, Math.PI / 2 - 0.3) });
    b.add(new THREE.IcosahedronGeometry(0.035, 0), [236, 226, 202], { m: M(-0.25, 0.08, 0) });
    return b.mesh();
  },
  raakaliha: () => new Build().add(lumpy(new THREE.IcosahedronGeometry(0.13, 1), 0.28, 11), (n, p) => (Math.abs(p.x - p.y * 0.4 - 0.03) < 0.025 ? [238, 220, 206] : n.y > 0.5 ? [206, 70, 72] : n.y > -0.2 ? [168, 42, 48] : [112, 26, 32]), { m: M(0, 0, 0, 0.2, 0.3, 0.2, 1.25, 0.7, 0.95), jitter: 0.12 }).mesh(),
  nahka: () => {
    const g = lumpy(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 11, 1), 0.35, 5);
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, P.getY(i) + (x * x + z * z) * 1.4 - Math.abs(x) * 0.3); }
    return new Build().add(g, (n, p) => (Math.hypot(p.x, p.z) > 0.16 ? [112, 76, 44] : n.y > 0 ? [176, 132, 84] : [140, 100, 62]), { m: M(0, 0, 0, 1.0, 0.3, 0), jitter: 0.14 }).mesh();
  },
  luu: () => {
    const b = new Build(), c = [[232, 222, 196], [200, 188, 160]];
    b.add(cyl(0.025, 0.022, 0.34, 6), (n, p, t) => c[t % 2], { m: M(0, 0, 0, 0, 0, Math.PI / 2) });
    for (const s of [-1, 1]) for (const d of [-1, 1]) b.add(new THREE.IcosahedronGeometry(0.04, 0), (n) => (n.y > 0.3 ? [244, 236, 214] : [196, 184, 156]), { m: M(s * 0.18, d * 0.03, 0) });
    return b.mesh();
  },
  sieni: () => {
    const b = new Build();
    b.add(lumpy(cyl(0.05, 0.065, 0.16, 7), 0.12, 2), (n) => (n.y < -0.8 ? [120, 100, 70] : [222, 208, 176]), { m: M(0, -0.06, 0), jitter: 0.1 });
    b.add(new THREE.SphereGeometry(0.13, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), (n) => (n.y > 0.6 ? [150, 92, 44] : [116, 66, 30]), { m: M(0, 0.01, 0, 0, 0, 0, 1, 0.75, 1), jitter: 0.12 });
    b.add(new THREE.CircleGeometry(0.13, 9), [196, 170, 96], { m: M(0, 0.01, 0, Math.PI / 2, 0, 0) });
    return b.mesh();
  },
  tuohi: () => {
    const g = new THREE.CylinderGeometry(0.08, 0.08, 0.28, 12, 1, true, 0, Math.PI * 1.7);
    return new Build().add(g, (n, p) => (Math.abs(((p.y * 40) % 2.2)) < 0.35 ? [44, 40, 36] : n.x + n.z > 0 ? [236, 232, 220] : [200, 140, 96]), { m: M(0, 0, 0, 0, 0.4, Math.PI / 2 - 0.2), jitter: 0.08 }).mesh();
  },
  pihka: () => {
    const b = new Build();
    [[0, 0, 0, 0.07], [0.08, -0.02, 0.03, 0.05], [-0.07, 0.03, -0.02, 0.045]].forEach(([x, y, z, r], i) =>
      b.add(lumpy(new THREE.IcosahedronGeometry(r, 1), 0.3, i), (n) => (n.y > 0.6 ? [255, 226, 120] : n.y > 0 ? [222, 150, 40] : [150, 84, 20]), { m: M(x, y, z, 0, 0, 0, 1, 0.8, 1) }));
    return b.mesh();
  },
  soihtu: () => {
    const b = new Build();
    b.add(cyl(0.022, 0.026, 0.46, 6), (n, p, t) => [[96, 66, 40], [74, 50, 30]][t % 2], { m: M(0, -0.06, 0) });
    b.add(cyl(0.05, 0.042, 0.12, 8), (n, p) => (Math.abs((p.y * 50) % 2) < 0.4 ? [50, 44, 38] : [226, 222, 208]), { m: M(0, 0.2, 0), jitter: 0.08 });
    b.add(new THREE.ConeGeometry(0.07, 0.2, 6), [255, 150, 40], { m: M(0, 0.36, 0), glow: true });
    b.add(new THREE.ConeGeometry(0.04, 0.13, 5), [255, 236, 140], { m: M(0.005, 0.34, 0.02), glow: true });
    return b.mesh();
  },
  keihas: () => {
    const b = new Build();
    b.add(cyl(0.014, 0.016, 1.1, 6), (n, p, t) => [[150, 112, 70], [122, 88, 54]][t % 2], { m: M(0, -0.05, 0) });
    b.add(lumpy(new THREE.OctahedronGeometry(0.05, 0), 0.1, 4), (n) => (n.x > 0.2 ? [168, 164, 154] : [98, 96, 92]), { m: M(0, 0.57, 0, 0, 0.3, 0, 1, 2.6, 0.45) });
    b.add(cyl(0.022, 0.022, 0.07, 6), [190, 168, 120], { m: M(0, 0.49, 0), jitter: 0.2 });
    return b.mesh();
  },
  jousi: () => {
    const b = new Build();
    b.add(new THREE.TorusGeometry(0.5, 0.016, 5, 14, 1.6), (n, p, t) => [[128, 86, 48], [104, 68, 38]][t % 2], { m: M(-0.4, 0, 0, 0, 0, -0.8) });
    const e = 0.5 * Math.sin(0.8);
    b.add(cyl(0.004, 0.004, 2 * e, 3), [226, 214, 184], { m: M(-0.4 + 0.5 * Math.cos(0.8), 0, 0) });
    b.add(cyl(0.022, 0.022, 0.1, 6), [70, 46, 30], { m: M(0.1, 0, 0, 0, 0, 0) });
    return b.mesh();
  },
  puunuoli: () => {
    const b = new Build();
    b.add(cyl(0.008, 0.008, 0.7, 5), [176, 140, 92]);
    b.add(new THREE.ConeGeometry(0.022, 0.07, 4), [110, 108, 104], { m: M(0, 0.38, 0) });
    for (let i = 0; i < 3; i++) b.add(new THREE.BoxGeometry(0.002, 0.1, 0.03), [220, 220, 206], { m: M(Math.cos(i * 2.1) * 0.016, -0.3, Math.sin(i * 2.1) * 0.016, 0, -i * 2.1, 0) });
    return b.mesh();
  },
  vasara: () => {
    const b = new Build();
    b.add(cyl(0.02, 0.024, 0.55, 7), (n, p, t) => [[124, 90, 56], [100, 72, 44]][t % 2], { m: M(0, -0.05, 0) });
    b.add(lumpy(new THREE.BoxGeometry(0.2, 0.09, 0.09, 2, 1, 1), 0.12, 9), (n) => (n.y > 0.5 ? [158, 154, 144] : n.x > 0.5 ? [132, 128, 120] : [96, 94, 88]), { m: M(0.02, 0.23, 0), jitter: 0.14 });
    b.add(cyl(0.03, 0.03, 0.05, 7), [168, 146, 104], { m: M(0, 0.15, 0), jitter: 0.2 });
    return b.mesh();
  },
};

// v0.89: laadukkaat tekstuuroidut mallit korvaavat vanhat palikat (kirveet, nuija ja sarvihakku omista tiedostoistaan)
Object.assign(MODELS, ITEM_MODELS);
// v0.89.5: hirvensarvi omana mallinaan (antler.js), sama sarvi josta sarvihakun pää on sahattu
MODELS.sarvi = () => makeAntler();
// v0.89.9: puulaadut, kukin yksi puunpala (woodmodels.js)
Object.assign(MODELS, WOOD_MODELS);
// v0.90.7: marjat omina malleinaan (berrymodels.js)
Object.assign(MODELS, BERRY_MODELS);
// v0.90.9: keihäs omana mallinaan (spear.js)
MODELS.keihas = () => makeSpear();
// v0.91.0: vasara omana mallinaan (hammer.js)
MODELS.vasara = () => makeHammer();
// v0.91.1: jousi omana mallinaan (bow.js)
MODELS.jousi = () => makeBow();
MODELS.puunuoli = () => makeArrow();
MODELS.tulinuoli = () => makeFireArrow();
// v0.91.2: soihtu omana mallinaan (torch.js)
MODELS.soihtu = () => makeTorch();
MODELS.sammunutsoihtu = () => makeTorch(false);
// kivipuukko (knife.js)
MODELS.kivipuukko = () => makeKnife();
// v0.101.6: puumiekka, puukilpi, kivilapio ja kivikuokka (sword.js, shield.js, digtools.js)
Object.assign(MODELS, { puumiekka: makeSword, puukilpi: makeShield, sarvikilpi: makeAntlerShield, kivilapio: makeShovel, kivikuokka: makeHoe });
// v0.91.7: kivi omana mallinaan (stone.js, ITEM_MODELS.kivi)

// kuvakkeen asento: pitkät esineet vinottain (varsi vasemmalta alhaalta oikealle ylös)
export const ASENTO = {
  kivipuukko: [0, 0.45, -0.75], kivikirves: [0, 0.5, -0.75], hiottukirves: [0, 0.5, -0.75], sarvikuokka: [0, 0.5, -0.75], nuija: [0, 0.5, -0.75], vasara: [0, 0.5, -0.75], soihtu: [0, 0.4, -0.6], sammunutsoihtu: [0, 0.4, -0.6],
  sarvi: [0, 0.6, -0.35], kivi: [0.2, -0.35, 0], raakaliha: [0.6, 2.2, 0], paisti: [0.6, 2.2, 0], liha: [0.75, 0.5, 0], paistettuliha: [0.75, 0.5, 0], nahka: [0.75, 0.3, 0], hoyhen: [0, 0.25, -0.75], luu: [0, 0.4, -0.85], tuohi: [0.95, 0.35, 0], kvartsi: [0.55, 0.7, 0.35], rauta: [0.5, 0.35, 0.6], pihka: [0.3, 0.5, 0],
  nahkahattu: [0.25, 0.5, 0], tuohihattu: [0.35, 0.5, 0], nahkatakki: [0.1, 0.45, 0], nahkasaappaat: [0.3, 0.8, 0], nahkahousut: [0.05, 0.4, 0], tuohivirsut: [0.55, 0.75, 0],
  puu: [0.55, 0.3, -1.05], ydinpuu: [0.5, 0.45, -1.1], jalopuu: [0.45, -1.2, -1.0],
  puumiekka: [0, 0.5, -0.75], puukilpi: [0.1, 0.35, 0], sarvikilpi: [0.05, 0.3, 0], kivilapio: [0, -1.0, -0.75], kivikuokka: [0, 0.5, -0.75],
  keihas: [0, 0.3, -0.785], puunuoli: [0, 0.3, -0.785], tulinuoli: [0, 0.3, -0.785], jousi: [0, 0.2, -0.6],
};

// ohuet pitkät esineet paksunnetaan kuvakkeessa, muuten ne jäisivät yhden pikselin viivoiksi
const THICK = { puumiekka: 1.15, kivilapio: 1.4, kivikuokka: 1.35, kivipuukko: 1.25, keihas: 1.5, puunuoli: 1.7, tulinuoli: 1.6, jousi: 1.8 };

let R = null, scene, cam, holder;
function setup() {
  const cv = document.createElement('canvas');
  R = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true, premultipliedAlpha: false });
  R.setClearColor(0x000000, 0);
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff2dc, 0x3a3226, 1.6));
  const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(-1, 1.6, 1.4); scene.add(d);
  const rim = new THREE.DirectionalLight(0xffd9a0, 0.7); rim.position.set(1.2, 0.4, -1); scene.add(rim);
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
  cam.position.set(0, 0.5, 3); cam.lookAt(0, 0, 0);
  holder = new THREE.Group(); scene.add(holder);
}

const cache = new Map(), _box = new THREE.Box3(), _sz = new THREE.Vector3(), _ctr = new THREE.Vector3();
export const itemModel = (k, f = null) => (MODELS[f ? `${k}.${f}` : k] || MODELS[k])?.();   // uusi malli esineestä (maahan pudotetut)
export const hasModelIcon = (k) => !!MODELS[k];

// palauttaa n x n canvasin (tai null, jos esineellä ei ole mallia)
export function itemIcon(k, n) {
  if (!MODELS[k]) return null;
  const id = k + '|' + n;
  if (cache.has(id)) return cache.get(id);
  const obj = MODELS[k]();
  if (THICK[k]) obj.scale.set(THICK[k], 1, THICK[k]);
  const c = renderIcon(obj, n, ASENTO[k] || [0.35, 0.6, 0]);
  cache.set(id, c);
  return c;
}
// minkä tahansa mallin kuvake (rakennusvalikko käyttää samaa piirtäjää rakennuspaloille); fit = marginaali
export function renderIcon(obj, n, [rx, ry, rz], fit = 0.54) {
  if (!R) setup();
  const r = Math.min(512, n * 3);   // ylinäytteistys: renderöidään kolminkertaisena ja pienennetään pehmeästi
  obj.rotation.set(rx, ry, rz, 'ZXY');
  // kamera katsoo hieman ylhäältä; sovitetaan kuvaan kameran näkökulmasta
  const pivot = new THREE.Group(); pivot.add(obj); holder.add(pivot);
  pivot.quaternion.copy(cam.quaternion);   // malli kameran tasoon: x oikealle, y ylös
  pivot.updateMatrixWorld(true);
  // liekin laatikko on paljon näkyvää liekkiä suurempi: rajataan näkyvän liekin mukaan, muuten soihtu kutistuu
  const fire = obj.getObjectByName('liekki'), par = fire?.parent;
  if (fire) par.remove(fire);
  _box.setFromObject(obj, true);
  if (fire) { par.add(fire); _box.expandByPoint(fire.localToWorld(new THREE.Vector3(0, fire.material.uniforms.uSize.value.y * 0.75, 0))); }
  _box.getSize(_sz); _box.getCenter(_ctr);
  pivot.position.sub(_ctr);
  const ext = Math.max(_sz.x, _sz.y, _sz.z * 0.4) * fit;
  cam.left = -ext; cam.right = ext; cam.top = ext; cam.bottom = -ext; cam.updateProjectionMatrix();
  R.setSize(r, r, false);
  R.render(scene, cam);
  holder.remove(pivot);
  // pienennys kahdessa portaassa (r -> puolet -> n), jolloin reunat pehmenevät siististi
  let src = R.domElement, w = r;
  while (w / 2 >= n * 1.4) {
    const h = document.createElement('canvas'); h.width = h.height = Math.round(w / 2);
    const hg = h.getContext('2d'); hg.imageSmoothingQuality = 'high'; hg.drawImage(src, 0, 0, h.width, h.height);
    src = h; w = h.width;
  }
  const c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, n, n);
  return c;
}
