// Kivi: louhittu graniittilohkare. Low poly -malli ja 64 x 64 px pikselitekstuuri samaan tyyliin kuin kivikirveessä
// (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Malli: pyöristynyt, hieman litteä luonnonkivi, josta on lohjennut kaksi tasaista murtopintaa (iso ja pieni
// kulma). Vanha pinta on rapautunut ruskeanharmaaksi, ja sitä peittää kaksi karttajäkälälaikkua (keltavihreä,
// tumma reunaviiva). Murtopinta on tuore ja vaalea: punertavat maasälpärakeet, lasimainen kvartsi ja mustat
// kiillesuomut erottuvat, ja pinnassa on lohkeamisen porrasreunat.
// Tekstuuri: vanha pinta x 0-63 / y 32-63 (u kiven ympäri, v ylhäältä alas), murtopinta x 32-63 / y 0-31.
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo, hash } from './axe.js';

const PAL = {
  o: [[54, 50, 46], [76, 71, 64], [98, 92, 83], [122, 115, 104], [146, 139, 126]],                 // rapautunut pinta
  f: [[96, 90, 86], [132, 124, 118], [162, 153, 146], [186, 178, 170], [208, 201, 192]],           // tuore murtopinta
  k: [[164, 112, 96], [196, 142, 120], [224, 220, 212], [42, 40, 40]],                             // maasälpä x2, kvartsi, kiille
  j: [[58, 56, 38], [124, 132, 54], [158, 166, 70], [192, 196, 104]],                              // karttajäkälä
};

function stoneTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    // --- Vanha pinta x 0-63 / y 32-63 (u kiven ympäri, v ylhäältä alas). Ympärysmitta on noin 4,6 kertaa
    //     korkeus, joten vaakasuunta venyy noin 2,3-kertaisesti: rakeet ovat 1 x 2 px ja jäkälät leveitä soikioita,
    //     jotka näkyvät mallissa pyöreinä. Sävy vaalenee ylöspäin (valo ylhäältä). ---
    const lich = [[14, 39, 8.5, 3.8], [47, 52, 6.2, 2.8], [33, 36, 3.6, 1.6]];
    for (let y = 32; y < 64; y++) for (let x = 0; x < 64; x++) {
      const ly = y - 32;
      let k = ly < 8 ? 3 : ly < 17 ? 2 : ly < 26 ? 1 : 0;
      for (const [b0, kk] of [[7, 2], [16, 1], [25, 0]]) if (ly >= b0 && ly <= b0 + 1 && ((x >> 1) + ly) % 2 === 0) k = kk;   // porrastettu sävyraja
      let c = PAL.o[k];
      const h = hash((x >> 1) + 3, y + 51);
      if (h < 0.04) c = PAL.o[Math.min(4, k + 1)]; else if (h < 0.08) c = PAL.o[Math.max(0, k - 1)];   // himmeät rakeet
      for (const [cx, cy, rx, ry] of lich) {
        let dx = Math.abs(x - cx); dx = Math.min(dx, 64 - dx);
        const d = Math.hypot(dx / rx, (y - cy) / ry);
        if (d < 1) c = ((x >> 1) + 2 * y) % 5 === 0 ? PAL.j[3] : ((x >> 1) % 3 === 0 && y % 2 === 0) ? PAL.j[1] : PAL.j[2];
        else if (d < 1.25) c = PAL.j[0];
      }
      put(x, y, c);
    }
    // --- Murtopinta x 32-63 / y 0-31: vaalea karkea rae (2 x 2 ruudut). Iskukohdasta (vasen yläkulma) lähtevät
    //     simpukkamaiset kaaret: leveät, hennot vaalea-tumma -vyöt (ei viivoja). ---
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const r = Math.hypot(x + 4, y + 4);
      const band = Math.floor(r / 5) % 2;                     // vuorottelevat kaaret
      let k = 2 + band - ((x + y) > 44 ? 1 : 0);
      let c = PAL.f[k];
      const h = hash((x >> 1) + 90, (y >> 1) + 7);
      if (h < 0.1) c = PAL.k[((x >> 1) + (y >> 1)) % 2];                                            // maasälpä
      else if (h < 0.17) c = PAL.k[2];                                                              // kvartsi
      else if (h < 0.22 && (x & 1) === (y & 1)) c = PAL.k[3];                                       // kiille (pieni suomu)
      put(32 + x, y, c);
    }
    // täyteala (ei käytössä)
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) put(x, y, PAL.o[2]);
    g.putImageData(img, 0, 0);
  }, { mip: false });
}

// Kivi: ikosaedri (1 jako), kärjet siirretty kiinteän hajautuksen mukaan, litistetty; kaksi leikkaustasoa
// tasoittavat murtopinnat. Murtopinnan kolmiot saavat tasoprojektion murtopinnan tekstuurialueelle.
function stoneTris(R) {
  const ico = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(), P = ico.attributes.position;
  const key = (v) => `${Math.round(v.x * 1e3)},${Math.round(v.y * 1e3)},${Math.round(v.z * 1e3)}`;
  const cuts = [
    { n: new THREE.Vector3(0.62, 0.25, 0.74).normalize(), c: 0.62 },    // iso murtopinta etuoikealla
    { n: new THREE.Vector3(-0.7, 0.55, -0.45).normalize(), c: 0.78 },   // lohjennut kulma takavasemmalla
  ];
  const vert = (v) => {
    const s = 1 + (hash(Math.round(v.x * 97) + 400, Math.round(v.y * 89 + v.z * 53) + 77) - 0.5) * 0.22;
    const p = new THREE.Vector3(v.x * 1.2 * s, v.y * 0.74 * s, v.z * 1.0 * s);
    let cut = -1;
    cuts.forEach((C, i) => { const d = p.dot(C.n); if (d > C.c) { p.addScaledVector(C.n, C.c - d); cut = i; } });
    return { p, cut };
  };
  const cache = new Map(), tris = [], a = new THREE.Vector3();
  const get = (i) => { a.fromBufferAttribute(P, i); const k = key(a); if (!cache.has(k)) cache.set(k, vert(a.clone())); return cache.get(k); };
  for (let t = 0; t < P.count; t += 3) {
    const V = [get(t), get(t + 1), get(t + 2)];
    // kokonaan leikkaustasolla oleva kolmio = murtopintaa
    let face = -1;
    for (let i = 0; i < cuts.length; i++) if (V.every((v) => Math.abs(v.p.dot(cuts[i].n) - cuts[i].c) < 1e-4)) face = i;
    let uvs;
    if (face >= 0) {
      const n = cuts[face].n, e1 = new THREE.Vector3().crossVectors(n, new THREE.Vector3(0, 1, 0)).normalize(), e2 = new THREE.Vector3().crossVectors(e1, n);
      uvs = V.map((v) => [(32 + 16 + v.p.dot(e1) * 22) / 64, 1 - (16 - v.p.dot(e2) * 22) / 64]);
    } else {
      let us = V.map((v) => 0.5 + Math.atan2(v.p.z, v.p.x) / (Math.PI * 2));
      if (Math.max(...us) - Math.min(...us) > 0.5) us = us.map((u) => (u < 0.5 ? 1 : u));          // sauman kolmio: ei kierrä koko tekstuuria
      uvs = V.map((v, i) => [(us[i] * 63.5) / 64, 1 - (32 + (0.5 - v.p.y / 1.5) * 31.5) / 64]);
    }
    tris.push(V.map((v, i) => ({ p: [v.p.x * R, v.p.y * R, v.p.z * R], uv: uvs[i] })));
  }
  return tris;
}

let _stone = null;
export function makeStone() {
  if (!_stone) {
    const geo = flatGeo(stoneTris(0.13));
    geo.translate(0, 0.02, 0);
    _stone = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: stoneTexture(), flatShading: true }));
  }
  const g = new THREE.Group(), m = _stone.clone();
  m.castShadow = true; g.add(m); g.name = 'kivi';
  return g;
}
