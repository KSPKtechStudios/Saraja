// Puumiekka: yhdestä koivulankusta veistetty miekka. Low poly -malli ja 64 x 64 px pikselitekstuuri samaan tyyliin kuin
// kivikirveessä (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Malli: litteä, kärkeä kohti kapeneva lapa, jossa on matala keskiharjanne ja vuollut viisteet. Terät on karkaistu tulessa,
// joten ne ovat tummat. Terässä on pari lovea. Väistin on vinoon katkaistu kapula, joka on sidottu nahkahihnalla ristiin,
// kahvassa on niinipunos ja tyvessä veistetty nuppi. Lapa on x-suunnassa leveä (terä osoittaa iskun suuntaan).
// Tekstuuri: lapa x 0-31, kapula ja nuppi x 32-63 / y 0-31, niini x 32-63 / y 32-47, nahka x 32-63 / y 48-63.
import * as THREE from 'three';
import { flatGeo, prism, xf, hash } from './axe.js';
import { loft, pixelTex } from './loft.js';

const PAL = {
  w: [[96, 66, 38], [134, 96, 58], [168, 126, 80], [196, 154, 102], [220, 182, 128], [238, 208, 158]],   // koivu
  c: [[26, 20, 16], [44, 33, 25], [68, 50, 36], [98, 72, 48]],                                              // tulessa karkaistu terä
  n: [[84, 62, 38], [122, 94, 58], [158, 128, 82], [190, 160, 108]],                                       // niini
  l: [[36, 22, 15], [66, 40, 25], [98, 62, 39], [134, 90, 58]],                                             // nahka
};

function texture() {
  return pixelTex((put) => {
    // lapa: y 0 = kärki, x 15,5 = harjanne. Vasen viiste valossa, oikea varjossa. Syy kulkee pitkinä juovina, reunassa hiiltynyt vyö.
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      const e = Math.abs(x - 15.5), left = x < 16, burn = 9.6 + ((hash(y >> 2, left ? 3 : 8) * 2.4) | 0) - (y < 9 ? (9 - y) * 0.7 : 0);
      let c;
      if (e > burn + 1.5) c = PAL.c[left ? 1 : 0]; else if (e > burn) c = PAL.c[left ? 3 : 2];
      else {
        const lane = (x * 3 + ((y + x * 7) >> 5)) % 5;
        let k = (left ? 4 : 3) - (lane === 0 ? 1 : 0) + (lane === 3 && (y + x * 5) % 17 < 9 ? 1 : 0);
        if (e < 1) k = 5;
        const d = Math.hypot((x - 9) / 1.5, (y - 38) / 3); if (d < 0.8) k = 0; else if (d < 1.5) k = 2;      // oksankohta
        c = PAL.w[k];
      }
      put(x, y, c);
    }
    // kapula ja nuppi: puukon lastut
    for (let y = 0; y < 32; y++) for (let x = 32; x < 64; x++) {
      const ly = (y + (((x >> 2) * 5) % 9)) % 11; let k = 2 + ((x >> 2) % 2);
      if (ly === 0) k = 0; else if (ly === 1) k = 4; else if (x % 4 === 3) k--;
      put(x, y, PAL.w[k]);
    }
    // niini: vinot litteät säikeet
    for (let y = 32; y < 48; y++) for (let x = 32; x < 64; x++) { const t = (x + (y - 32)) % 6; put(x, y, PAL.n[y === 32 || y === 47 ? 0 : [0, 2, 3, 3, 2, 1][t]]); }
    for (let y = 48; y < 64; y++) for (let x = 32; x < 64; x++) { const ly = y - 48; put(x, y, PAL.l[ly < 1 || ly > 14 ? 0 : (ly + (x >> 3)) % 5 === 0 ? 1 : ly < 6 ? 3 : 2]); }
  });
}

let _s = null;
export function makeSword() {
  if (!_s) {
    const U = (px) => px / 64, V = (px) => 1 - px / 64, tris = [];
    // lapa: [korkeus, puolileveys vasen, oikea, paksuus]
    const rows = [[0.055, 0.022, 0.022, 0.015], [0.1, 0.036, 0.0355, 0.0155], [0.22, 0.0385, 0.037, 0.015], [0.335, 0.036, 0.0385, 0.0145], [0.352, 0.0362, 0.031, 0.0145], [0.372, 0.0365, 0.037, 0.0145],
      [0.45, 0.0375, 0.0365, 0.014], [0.532, 0.0285, 0.0375, 0.0135], [0.552, 0.035, 0.0365, 0.0135], [0.64, 0.0345, 0.0355, 0.012], [0.7, 0.031, 0.031, 0.0105], [0.735, 0.021, 0.0235, 0.008], [0.755, 0.006, 0.011, 0.004]];
    const cx = (y) => 0.004 * Math.sin((y - 0.05) * 4.2);                       // lankku eli kuivuessaan hieman
    const ring = ([y, a, b, t]) => { const c = cx(y); return [[c - a, y, 0], [c - a * 0.42, y, t * 0.72], [c, y, t], [c + b * 0.42, y, t * 0.72], [c + b, y, 0], [c + b * 0.42, y, -t * 0.72], [c, y, -t], [c - a * 0.42, y, -t * 0.72]]; };
    tris.push(...loft(rows.map(ring), (p) => [15.5 + (p[0] - cx(p[1])) / 0.0375 * 15.4, Math.max(0.5, Math.min(63.5, (0.755 - p[1]) / 0.7 * 63))]));
    // ruoto kahvan läpi ja nuppi
    tris.push(...prism([[-0.15, 0.014], [0.06, 0.0165]], 6, U(32), U(64), V(0), V(31), 0.3));
    tris.push(...prism([[-0.196, 0.013], [-0.188, 0.022], [-0.168, 0.0255], [-0.15, 0.021], [-0.142, 0.013]], 7, U(32), U(64), V(2), V(24), 0.2));
    // niinipunos kahvassa: limittäiset kierrokset
    for (let i = 0; i < 6; i++) tris.push(...xf(prism([[-0.0145, 0.0185 + (i % 2) * 0.0012], [0.0145, 0.019 + ((i + 1) % 2) * 0.0012]], 8, U(32), U(64), V(32), V(48), i), { rz: (i % 2 ? 1 : -1) * 0.1, t: [0, -0.125 + i * 0.027, 0] }));
    // väistin: kapula poikittain, päät vinoon katkaistut
    tris.push(...xf(prism([[-0.094, 0.0125, 0.004], [-0.086, 0.0165], [-0.03, 0.0185], [0.035, 0.018], [0.082, 0.0155, 0.001], [0.092, 0.011, -0.004]], 6, U(32), U(64), V(0), V(31), 0.4), { rz: -Math.PI / 2 + 0.05, t: [0, 0.052, 0] }));
    // ristisidonta
    for (const s of [-1, 1]) tris.push(...xf(prism([[-0.008, 0.0265], [0.008, 0.0265]], 8, U(32), U(64), V(48), V(64), 0.2), { rz: s * 0.72, t: [0, 0.054, 0] }));
    const m = new THREE.Mesh(flatGeo(tris), new THREE.MeshLambertMaterial({ map: texture(), flatShading: true, side: THREE.DoubleSide }));
    _s = new THREE.Group(); _s.add(m);
  }
  const m = _s.clone(); m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  m.name = 'puumiekka'; m.userData.grip = -0.055;
  return m;
}
