// Nahka ja luu. Low poly -mallit ja 64 x 64 px pikselitekstuurit samaan tyyliin kuin kivikirveessä
// (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Nahka: peuranvuota levitettynä, hieman aaltoileva. Ääriviivassa kaula, neljä raajaa ja hännäntynkä.
// Karvapuoli: ruskea karva lyhyin vinoin vedoin, tumma selkäjuova ja vaaleat vatsareunat. Etuoikea kulma on
// kääntynyt ylös, ja vaalea lihapuoli (kalvojuovia) näkyy. Tekstuuri: karva x 0-63 / y 0-47 (tasoprojektio
// ylhäältä), lihapuoli x 0-63 / y 48-63.
//
// Luu: hirven reisiluu. Hieman kaareva varsi, toisessa päässä nivelnuppi kaulan päässä ja sarvennoinen,
// toisessa leveät nivelnastat. Luunvalkoinen pinta pituussuuntaisin juovin, päissä kellertävät läikät ja
// huokoisuus, varressa ravintoaukko ja kaksi teurastusviiltoa. Tekstuuri: varsi x 0-31 (u ympäri, v pituus),
// päät x 32-63.
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo, prism, xf, hash } from './axe.js';

const HP = {
  f: [[52, 34, 22], [82, 56, 36], [114, 80, 52], [144, 106, 70], [176, 140, 98], [206, 178, 136]],   // karva
  s: [[176, 150, 120], [206, 184, 152], [228, 212, 184]],                                         // lihapuoli
};
const BP = { b: [[120, 104, 80], [168, 152, 124], [204, 192, 166], [228, 220, 198], [244, 238, 222]], y: [[176, 146, 90], [204, 176, 118]], d: [[70, 54, 40]] };

function hideTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    // karva: z-akseli on tekstuurin pystysuunta (y 24 = selkälinja). Selkäjuova tumma, kyljet ruskeat,
    // reunat vaaleat. Vedot: lyhyet vinot viivat (karvan suunta takaviistoon), harvat vaaleat kärjet.
    for (let y = 0; y < 48; y++) for (let x = 0; x < 64; x++) {
      const d = Math.abs(y - 23.5 - Math.sin(x * 0.12) * 1.2) / 24;                               // 0 selkä ... 1 reuna
      let k = d < 0.1 ? 1 : d < 0.55 ? 2 : d < 0.8 ? 3 : 4;
      if (d >= 0.1 && d < 0.14 && (x + y) % 2 === 0) k = 1;                                         // selkäjuovan porrastus
      if (d >= 0.55 && d < 0.6 && (x + y) % 2 === 0) k = 2;
      if (d >= 0.8 && d < 0.84 && (x + y) % 2 === 0) k = 3;
      // karvan vedot: lyhyet vinot viivat (3 px), tummat ja vaaleat vuorotellen limittäin
      const ln = ((x - 2 * y) % 10 + 10) % 10, seg = ((x + y) % 7 + 7) % 7;
      if (ln === 0 && seg < 3) k = Math.max(0, k - 1); else if (ln === 5 && seg > 3 && seg < 6) k = Math.min(5, k + 1);
      put(x, y, HP.f[k]);
    }
    // lihapuoli: vaalea, pitkittäiset kalvojuovat
    for (let y = 48; y < 64; y++) for (let x = 0; x < 64; x++) {
      const ly = y - 48;
      let k = 1;
      if ((x + ly * 5) % 13 === 0) k = 2; else if ((x * 2 + ly) % 17 === 0) k = 0;
      put(x, y, HP.s[k]);
    }
    g.putImageData(img, 0, 0);
  }, { mip: false });
}

function boneTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    // varsi: y 0 = nivelnupin pää, y 63 = nivelnastat. Pituussuuntaiset juovat, päissä kellertävä läikkä.
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      const top = Math.cos(((x + 0.5) / 32) * Math.PI * 2);                                         // valo yläpuolelta
      let c = BP.b[top > 0.3 ? 4 : top > -0.4 ? 3 : 2];
      if (x % 5 === 2 && (y + x * 3) % 11 < 7) c = BP.b[Math.max(0, BP.b.indexOf(c) - 1)];           // syyjuovat
      if (top > 0.6 && x % 7 === 0 && y % 3 === 0) c = BP.b[4];                                     // kiilto
      if ((y < 9 || y > 54) && (x + y) % 3 !== 0) c = BP.y[(x + y) % 2];                             // kellertävät päät
      if ((y < 6 || y > 57) && (x * 3 + y * 2) % 7 === 0) c = BP.b[0];                               // huokoset
      if (x >= 10 && x <= 11 && y >= 26 && y <= 27) c = BP.d[0];                                     // ravintoaukko
      if ((x === 20 && y >= 31 && y <= 35) || (x === 21 && y >= 33 && y <= 37)) c = BP.d[0];          // teurastusviillot
      if (x === 22 && y >= 34 && y <= 38) c = BP.b[1];
      put(x, y, c);
    }
    // päät: huokoinen nivelpinta (vaalea, tummat pisteet)
    for (let y = 0; y < 64; y++) for (let x = 32; x < 64; x++) {
      let c = BP.b[(x + y) % 4 === 0 ? 2 : 3];
      if ((x * 5 + y * 3) % 9 === 0) c = BP.b[1];
      if (hash(x >> 1, (y >> 1) + 12) < 0.12) c = BP.y[0];
      put(x, y, c);
    }
    g.putImageData(img, 0, 0);
  }, { mip: false });
}

// vuodan ääriviiva (ylhäältä katsottuna, x pituus: kaula -x, häntä +x), kiinteät pisteet
const OUTLINE = [
  [-0.21, 0.0], [-0.185, 0.022], [-0.13, 0.04], [-0.115, 0.1], [-0.105, 0.165], [-0.08, 0.17], [-0.07, 0.075], [0.0, 0.088], [0.06, 0.08], [0.08, 0.16],
  [0.105, 0.172], [0.115, 0.07], [0.15, 0.04], [0.172, 0.012], [0.2, 0.004], [0.172, -0.012], [0.15, -0.045], [0.118, -0.074], [0.11, -0.168], [0.083, -0.17],
  [0.066, -0.082], [0.0, -0.09], [-0.07, -0.078], [-0.085, -0.165], [-0.11, -0.162], [-0.122, -0.098], [-0.13, -0.042], [-0.185, -0.022],
];
function hideTris() {
  const n = OUTLINE.length, tris = [];
  // korkeus: loivat aallot ja ylös kääntynyt etuoikea kulma (lihapuoli näkyy)
  const lift = (x, z) => 0.006 * Math.sin(x * 26 + 1) * Math.cos(z * 22) + Math.max(0, x - 0.05 + z - 0.05) * 0.0 + (x > 0.06 && z > 0.06 ? Math.min(x - 0.06, z - 0.06) * 1.1 : 0);
  const P = (x, z) => [x, lift(x, z), z];
  const uvF = (x, z) => [(x + 0.21) / 0.42 * 63.5 / 64, 1 - ((z + 0.175) / 0.35 * 47) / 64];
  const uvS = (x, z) => [(x + 0.21) / 0.42 * 63.5 / 64, 1 - (48 + (z + 0.175) / 0.35 * 15) / 64];
  const ring = (f) => OUTLINE.map(([x, z]) => [x * f, z * f]);
  const R = [ring(0.5), ring(1.0)], c = [0.0, 0.0];
  const add = (pts) => {
    tris.push([...pts].reverse().map(([x, z]) => ({ p: P(x, z), uv: uvF(x, z) })));
    tris.push(pts.map(([x, z]) => { const p = P(x, z); return { p: [p[0], p[1] - 0.003, p[2]], uv: uvS(x, z) }; }));
  };
  for (let k = 0; k < n; k++) {
    const k1 = (k + 1) % n;
    add([c, R[0][k1], R[0][k]]);
    add([R[0][k], R[0][k1], R[1][k1]]);
    add([R[0][k], R[1][k1], R[1][k]]);
  }
  return tris;
}

let _hide = null, _bone = null;
export function makeHide() {
  if (!_hide) {
    const geo = flatGeo(hideTris());
    _hide = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: hideTexture(), flatShading: true }));
  }
  const g = new THREE.Group(), m = _hide.clone(); m.castShadow = true; g.add(m); g.name = 'nahka';
  return g;
}
export function makeBone() {
  if (!_bone) {
    const U = (px) => px / 64, V = (px) => 1 - px / 64;
    // reisiluu y-akselia pitkin (pituus noin 0.3): nuppi ylhäällä kaulan päässä (siirretty sivuun), nastat alhaalla
    const shaft = prism([
      [-0.15, 0.0225, 0.0, 0.0, 0.0425], [-0.142, 0.0325, 0.0, 0.0, 0.05], [-0.125, 0.03, 0.002, 0.0, 0.0425], [-0.1, 0.0213, 0.003, 0.0, 0.0263],
      [-0.05, 0.0169, 0.005, 0.0, 0.0187], [0.0, 0.0156, 0.006, 0.0, 0.0169], [0.05, 0.0169, 0.005, 0.0, 0.0181], [0.095, 0.0213, 0.002, 0.0, 0.0225],
      [0.118, 0.0275, -0.002, 0.0, 0.0275], [0.13, 0.0238, -0.006, 0.0, 0.025], [0.138, 0.015, -0.008, 0.0, 0.0163],
    ], 8, U(0), U(32), V(64), V(0), 0.2);
    // nivelnuppi: pieni pallomainen kappale kaulan päässä
    const head = xf(prism([[-0.018, 0.006], [-0.012, 0.016], [0.0, 0.02], [0.012, 0.016], [0.018, 0.006]], 8, U(32), U(64), V(0), V(32)), { rz: 0.8, t: [0.014, 0.15, 0] });
    // sarvennoinen (iso tyhjä nystyrä nupin vieressä)
    const troch = xf(prism([[-0.012, 0.005], [-0.004, 0.012], [0.01, 0.01], [0.016, 0.004]], 7, U(32), U(64), V(32), V(64)), { rz: -0.3, t: [-0.012, 0.136, 0] });
    const tris = [...xf(shaft, { rz: 0.05 }), ...head, ...troch];
    _bone = new THREE.Mesh(flatGeo(tris), new THREE.MeshPhongMaterial({ map: boneTexture(), flatShading: true, shininess: 18, specular: 0x222018, side: THREE.DoubleSide }));
  }
  const g = new THREE.Group(), m = _bone.clone(); m.castShadow = true; g.add(m); g.name = 'luu';
  return g;
}
