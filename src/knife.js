// Kivipuukko: pelin ensimmäinen puukko. Low poly -malli ja 64 x 64 px pikselitekstuuri samaan tyyliin kuin kivikirveessä
// (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Malli: terä on liuskeesta lohkottu iskos. Selkä on suora ja paksu, terän puoli kaartuu kärkeen, ja särmästä on
// painettu irti pieniä lastuja, joten reuna on hieman sahalaitainen. Keskellä kulkee epäsuora harjanne. Terän tyvi on
// lyöty halkaistuun koivukahvaan ja sidottu niinellä. Kahva on kourassa pullea ja kapenee kärkeä kohti; tyvi on katkaistu.
// Kiinnitys kuten muissa käsityökaluissa (axe.js attachTool): kahva +Y, ote origossa, terän särmä +X.
// Tekstuuri: kahva x 0-31, terä x 32-63 / y 0-43 (vasen puolisko edestä, oikea takaa), niini x 32-63 / y 44-63.
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo, prism, xf, hash, bent } from './axe.js';

const PAL = {
  w: [[84, 58, 36], [128, 94, 58], [168, 130, 84], [200, 164, 112], [226, 196, 146]],                // kuorittu koivu
  s: [[40, 45, 49], [64, 71, 75], [90, 99, 103], [118, 127, 129], [150, 158, 157], [194, 200, 195]],  // sinertävä liuske
  c: [[52, 38, 24], [98, 74, 46], [142, 112, 72], [182, 150, 102], [212, 184, 138]],                 // lehmuksen niini
};
export const BLADE_Y0 = 0.062, BLADE_Y1 = 0.232;   // terän tyvi ja kärki (m)

function knifeTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    // --- Kahva (y 0 = terän puoli): pitkät vuolut, joilla on vaalea reuna ja tumma kolo; koivun tummat syyviirut ---
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      const f = x >> 2, off = (hash(f, 21) * 20) | 0, len = 20 + ((hash(f, 8) * 9) | 0), sy = (y + off + (x & 3)) % len;
      let k = 2 + (f & 1);
      if (sy === 0) k = 1; else if (sy === 1) k = 4; else if ((x & 3) === 0) k = Math.min(4, k + 1); else if ((x & 3) === 3) k--;
      if ((x * 11 + (y >> 2) * 7) % 29 === 0 && (y & 3) < 3) k = 1;                                    // syyviiru
      if (y > 22 && y < 48 && k > 2) k--;                                                             // käden tummentama
      if (y >= 62) k = (x + y) % 3 ? 3 : 1;                                                           // katkaistu tyvi
      put(x, y, PAL.w[k]);
    }
    // --- Terä: u selästä (0) särmään (15), y 0 = kärki. Selän puolella leveät lohkopinnat, särmän puolella painetut
    //     lastut: jokaisella tumma alareuna, vaalea yläreuna. Särmässä vaalea viiva. ---
    for (let s = 0; s < 2; s++) for (let y = 0; y < 44; y++) for (let x = 0; x < 16; x++) {
      const big = Math.floor((y + x * 0.7 + s * 5) / 13), by = (y + x * 0.7 + s * 5) % 13;
      let k = 2 + ((big + s) & 1);
      if (by < 1) k = 1; else if (by < 2.2) k++;
      const n = 6, fy = (y + s * 3) % n, depth = 6 + ((hash((y + s * 3) / n | 0, 31 + s) * 4) | 0);
      if (15 - x < depth) {                                                                           // painettu lastu
        const e = (15 - x) / depth;
        k = fy === 0 ? 1 : fy === 1 ? 5 : fy < 4 ? 4 : 3;
        if (e > 0.8) k = Math.max(1, k - 1);
      }
      if (x === 15) k = 5;
      if (x === 0) k = 1;
      put(32 + s * 16 + x, y, PAL.s[k]);
    }
    // --- Niini: vinot säikeet, kierrosten välissä tumma rako ---
    for (let y = 44; y < 64; y++) for (let x = 32; x < 64; x++) {
      const ly = y - 44; let k;
      if (ly % 5 === 4) k = 0;
      else { k = [2, 3, 4, 3, 1][(x + (ly % 5)) % 5]; if (ly % 5 === 0) k = Math.max(1, k - 1); }
      put(x, y, PAL.c[k]);
    }
    g.putImageData(img, 0, 0);
  }, { mip: false });
}

// Terän poikkileikkaukset: [y, selkä x, särmä x, harjanne x, selän paksuus, harjanteen paksuus]
const CUTS = [
  [0.05, -0.014, 0.015, 0.001, 0.0045, 0.0085], [0.068, -0.0175, 0.0225, 0.001, 0.0045, 0.0092], [0.09, -0.0185, 0.0262, -0.002, 0.0042, 0.0095],
  [0.114, -0.0182, 0.0268, 0.003, 0.004, 0.009], [0.138, -0.0178, 0.0252, -0.001, 0.0038, 0.0086], [0.162, -0.0172, 0.0216, 0.002, 0.0034, 0.0076],
  [0.186, -0.0164, 0.0158, -0.003, 0.003, 0.0064], [0.208, -0.0152, 0.0072, -0.006, 0.0024, 0.0046], [0.224, -0.0138, -0.003, -0.009, 0.0016, 0.0028],
];
function blade() {
  const U = (x, y, s) => { const c = CUTS.reduce((a, b) => (Math.abs(b[0] - y) < Math.abs(a[0] - y) ? b : a)); const u = Math.min(1, Math.max(0, (x - c[1]) / (c[2] - c[1]))); return [(32 + s * 16 + 0.5 + u * 15) / 64, 1 - (0.5 + 43 * (1 - (y - 0.05) / 0.182)) / 64]; };
  const ring = CUTS.map(([y, a, b, m, ts, tr], i) => {
    const nick = (hash(i, 77) - 0.5) * 0.004, j = (hash(i, 78) - 0.5) * 0.0016;
    return { y, sf: [a, y, ts], sb: [a, y, -ts], rf: [m, y + 0.004 * (hash(i, 5) - 0.5), tr + j], rb: [m + 0.003 * (hash(i, 6) - 0.5), y, -tr + j], e: [b + nick, y + 0.003 * (hash(i, 9) - 0.5), 0] };
  });
  const tris = [], v = (p, s) => ({ p, uv: U(p[0], p[1], s) });
  const quad = (a, b, c, d, s) => tris.push([v(a, s), v(b, s), v(c, s)], [v(a, s), v(c, s), v(d, s)]);
  const tip = [-0.0125, BLADE_Y1, 0];
  for (let i = 0; i < ring.length; i++) {
    const A = ring[i], B = ring[i + 1];
    if (!B) { tris.push([v(A.sf, 0), v(A.rf, 0), v(tip, 0)], [v(A.rf, 0), v(A.e, 0), v(tip, 0)], [v(A.rb, 1), v(A.sb, 1), v(tip, 1)], [v(A.e, 1), v(A.rb, 1), v(tip, 1)], [v(A.sb, 1), v(A.sf, 0), v(tip, 0)]); break; }
    quad(A.sf, A.rf, B.rf, B.sf, 0);          // leveä pinta edestä
    // lastut: särmän puoli jaettu keskipisteestä, joten jokainen lastu on oma kolmionsa
    const mid = [(A.e[0] + B.e[0]) / 2 - 0.0016, (A.y + B.y) / 2, 0];
    tris.push([v(A.rf, 0), v(A.e, 0), v(mid, 0)], [v(A.rf, 0), v(mid, 0), v(B.rf, 0)], [v(mid, 0), v(B.e, 0), v(B.rf, 0)]);
    tris.push([v(A.e, 1), v(A.rb, 1), v(mid, 1)], [v(A.rb, 1), v(B.rb, 1), v(mid, 1)], [v(B.rb, 1), v(B.e, 1), v(mid, 1)]);
    quad(A.rb, A.sb, B.sb, B.rb, 1);          // leveä pinta takaa
    quad(A.sb, A.sf, B.sf, B.sb, 0);          // selkä
  }
  return tris;
}

let _knife = null;
export function makeKnife() {
  if (!_knife) {
    const U = (px) => px / 64, V = (px) => 1 - px / 64, tris = [];
    // kahva: soikea, kourassa pullea; halkaistu pää terän ympärillä
    tris.push(...bent([[0.001, -0.074, 0, 0.012], [0.001, -0.068, 0, 0.0185], [0.0005, -0.045, 0, 0.0195], [-0.001, -0.012, 0.0005, 0.0205], [-0.0005, 0.024, 0.0005, 0.0185], [0, 0.052, 0, 0.0168], [0.0005, 0.079, 0, 0.0138]],
      8, U(0), U(32), V(64), V(0), 0.2, 0.05, 3));
    // niinikierrokset kahvan päässä ja vino kierros terän tyven yli
    for (let i = 0; i < 4; i++) tris.push(...xf(prism([[-0.0056, 0.0192 - i * 0.0006], [0.0056, 0.0189 - i * 0.0006]], 8, U(32), U(64), V(44), V(54), 0.3 + i), { rz: (i % 2 ? -1 : 1) * 0.13, rx: (i % 2 ? 1 : -1) * 0.07, t: [0, 0.04 + i * 0.0102, 0] }));
    // solmun irtopää
    { const q = (x, y, z, u, w) => ({ p: [x, y, z], uv: [U(u), V(w)] });
      tris.push([q(-0.019, 0.048, 0.003, 34, 46), q(-0.0185, 0.048, 0.009, 40, 46), q(-0.027, 0.012, 0.009, 40, 60)], [q(-0.019, 0.048, 0.003, 34, 46), q(-0.027, 0.012, 0.009, 40, 60), q(-0.0265, 0.014, 0.004, 34, 60)]); }
    const tex = knifeTexture(), grp = new THREE.Group();
    grp.add(new THREE.Mesh(flatGeo(tris), new THREE.MeshLambertMaterial({ map: tex, flatShading: true, side: THREE.DoubleSide })),
      new THREE.Mesh(flatGeo(blade()), new THREE.MeshPhongMaterial({ map: tex, flatShading: true, side: THREE.DoubleSide, shininess: 34, specular: 0x34383a })));
    _knife = grp;
  }
  const m = _knife.clone();
  m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  m.name = 'kivipuukko';
  return m;
}
