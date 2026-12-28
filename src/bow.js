// Jousi: alkeellinen risujousi. Low poly -malli ja 64 x 64 px pikselitekstuuri samaan tyyliin kuin kivikirveessä
// (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Malli: kaari on vähän kiero, kuorellinen oksa sellaisenaan: paksuus vaihtelee epätasaisesti, kärjet ovat eri
// pituiset ja hieman vinossa, ja kyljessä on katkaistuja oksantynkiä. Keskellä kahva on kääritty raakanahkasuikaleella
// sinne tänne. Jänne on kierretty kuitunaru, joka on solmittu kärkiin muutamalla kierroksella; toisessa päässä roikkuu
// pätkä ylimääräistä narua. Malli on vain esinekuvaa varten (kaari y-akselilla, selkä -x, jänne +x).
// Tekstuuri: kaari x 0-31 (toistuu kahdesti), naru x 32-63 / y 0-15, nahka x 32-63 / y 16-31,
// nuolen vuoltu kärki x 32-63 / y 32-47, sulka x 32-63 / y 48-63.
//
// Puunuoli (samassa tiedostossa, sama tekstuuri): suora, ohut kuorellinen oksa, jonka pää on vuoltu teräväksi ja
// karrastettu tulessa tummaksi. Perässä on kolme halkaistua metsäkanalinnun sulkaa, jotka on sidottu kuitulangalla
// kummastakin päästä (kivikauden nuolissa sulat sidottiin jänteellä tai kuidulla ja usein liimattiin pihkalla).
// Ne vakauttavat lennon. Ei kivikärkeä. Malli kulkee +Y-suuntaan (kärki ylhäällä).
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo, prism, xf, hash, bent } from './axe.js';
import { makeFlame } from './flame.js';

const PAL = {
  b: [[40, 33, 26], [62, 51, 40], [86, 72, 57], [110, 95, 76], [132, 116, 94]],                  // oksan kuori
  w: [[110, 82, 52], [150, 116, 76], [186, 152, 104], [214, 184, 136]],                           // paljas puu
  c: [[52, 42, 28], [92, 76, 50], [130, 110, 76], [166, 146, 104], [198, 180, 136]],              // kuitunaru
  l: [[40, 24, 16], [70, 42, 26], [102, 64, 40], [136, 92, 60], [168, 124, 84]],                  // raakanahka
};

function bowTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    // --- Kaari: kuori pystyhalkeamin, oksankohdat, vatsapuolelta (x 12-19) kuori vuoltu paikoin pois ---
    const knots = [[5, 9, 2, 3], [24, 22, 1.8, 2.6], [14, 40, 2.2, 3], [28, 54, 1.6, 2.4]];
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      let k = 2 + (x % 4 === 3 ? 1 : 0);
      if (x % 4 === 1 && (y + ((hash(x, 23) * 9) | 0)) % 9 < 6) k = 0;
      let bare = x >= 12 && x <= 19 && (y + ((hash(x, 24) * 6) | 0)) % 22 < 9;                 // vuollut laikku
      if (bare) k = x === 12 || x === 19 ? 0 : x % 3 === 0 ? 3 : 2;
      for (const [kx, ky, rw, rh] of knots) {
        let dx = Math.abs(x - kx); dx = Math.min(dx, 32 - dx);
        const d = Math.hypot(dx / rw, (y - ky) / rh);
        if (d < 1.9) { bare = false; k = d < 0.55 ? 0 : d < 1.0 ? 10 : d < 1.3 ? 1 : 4; }
      }
      put(x, y, k === 10 ? PAL.w[2] : bare ? PAL.w[Math.min(3, k)] : PAL.b[Math.min(4, k)]);
    }
    // --- Kuitunaru: kierretyt säikeet vinoina ---
    for (let y = 0; y < 16; y++) for (let x = 32; x < 64; x++) {
      const t = (x + y * 2) % 6;
      put(x, y, PAL.c[[1, 2, 3, 4, 3, 0][t]]);
    }
    // --- Raakanahka: vinot kierrokset, saumassa rako ---
    for (let y = 16; y < 32; y++) for (let x = 32; x < 64; x++) {
      const ly = y - 16, t = (x + ly * 2) % 8;
      let k = ly === 0 || ly === 15 ? 0 : [1, 2, 3, 4, 3, 2, 2, 1][t];
      if (k > 1 && (x * 5 + ly * 3) % 23 === 0) k--;
      put(x, y, PAL.l[k]);
    }
    // --- Nuolen kärki (y 32 = tyvi, 47 = kärki): vaalea vuoltu puu viistoin lastuin, kärki tulessa karrastettu ---
    for (let y = 32; y < 48; y++) for (let x = 32; x < 64; x++) {
      const ly = y - 32; let c = PAL.w[(x + ly) % 4 === 0 ? 1 : (x & 3) === 1 ? 3 : 2];
      if (ly === 0) c = PAL.b[1];                                                                // kuoren reuna
      if (ly > 11) c = [[62, 44, 28], [44, 32, 22], [30, 22, 16], [20, 16, 12]][ly - 12];     // karrastettu kärki
      put(x, y, c);
    }
    // --- Sulka (u = pituus, y 48 = ruoti, 63 = reuna): ruskeanharmaat, vinot hahtuvat ja tummat poikkijuovat
    //     kuten metsäkanalinnun sulassa; ruodin vieressä vaalea ruoti ---
    const F = [[52, 42, 34], [86, 72, 58], [120, 104, 86], [156, 140, 118], [214, 204, 186]];
    for (let y = 48; y < 64; y++) for (let x = 32; x < 64; x++) {
      const ly = y - 48;
      let k = (x + ly) % 3 === 0 ? 1 : 2;                                                     // hahtuvat vinossa
      if (((x - ly * 0.6) | 0) % 8 < 2) k = 0;                                                // tummat poikkijuovat
      else if (((x - ly * 0.6) | 0) % 8 === 4) k = 3;
      if (ly < 2) k = 4;                                                                       // ruoti
      put(x, y, F[k]);
    }
    g.putImageData(img, 0, 0);
  }, { mip: false });
}
let _tex = null;
const tex = () => (_tex ||= bowTexture());

export const BOW_X = -0.125;   // kahvan keskikohta jousen omassa koordinaatistossa (jänne kohdassa x = 0)
let _bow = null, _limbs = null, _str = null;
export function makeBow() {
  if (!_bow) {
    const U = (px) => px / 64, V = (px) => 1 - px / 64;
    const tris = [];
    // kaaren keskilinja: taivutettu oksa, vähän kiero (z-heitto ja epätasainen kaarevuus), kärjet eri pituiset
    const Y0 = -0.56, Y1 = 0.6, N = 12;   // harvat pisteet: kaari taittuu kulmikkaasti kuin oksa
    const line = (t) => {
      const y = Y0 + (Y1 - Y0) * t, s = (t * 2 - 1);
      const x = -0.115 * (1 - s * s) - 0.022 * Math.sin(t * 8.1 + 0.6) + (hash((t * N + 0.5) | 0, 71) - 0.5) * 0.02 + (t > 0.88 ? -(t - 0.88) * 0.25 : 0);
      const z = 0.022 * Math.sin(t * 4.6 + 0.4) + (hash((t * N + 0.5) | 0, 72) - 0.5) * 0.016;
      return [x, y, z];
    };
    const rad = (t) => { const s = Math.abs(t * 2 - 1); return (0.0195 - 0.0095 * s ** 1.3) * (1 + 0.16 * Math.sin(t * 19) + (hash((t * 40) | 0, 61) - 0.5) * 0.14); };
    const pts = []; for (let i = 0; i <= N; i++) { const t = i / N; pts.push([...line(t), rad(t)]); }
    tris.push(...bent(pts.slice(0, 7), 6, U(0), U(32), V(64), V(0), 0.2, 0.12, 4));
    tris.push(...bent(pts.slice(6), 6, U(0), U(32), V(64), V(0), 0.2, 0.12, 5));
    // katkaistut oksantyngät kaaren selässä ja kyljessä
    for (const [t, rz, rx, l, r] of [[0.22, 2.3, 0.4, 0.042, 0.008], [0.36, 1.2, 2.2, 0.026, 0.0065], [0.64, 2.0, -0.7, 0.036, 0.0075], [0.8, 2.6, 2.4, 0.024, 0.006], [0.9, 1.0, -0.4, 0.02, 0.005]]) {
      const [x, y, z] = line(t);
      tris.push(...xf(prism([[0, r], [l * 0.8, r * 0.85], [l, r * 0.7]], 5, U(0), U(8), V(8), V(14)), { rz, rx, t: [x, y, z] }));
    }
    // kahva: raakanahkasuikale epätasaisin kierroksin
    for (let i = 0; i < 5; i++) {
      const t = 0.45 + i * 0.022, [x, y, z] = line(t);
      tris.push(...xf(prism([[-0.008, rad(t) + 0.0025], [0.008, rad(t) + 0.003]], 8, U(32), U(64), V(16), V(32), 0.3 + i), { rz: (i % 2 ? -1 : 1) * 0.18, rx: (i % 2 ? 1 : -1) * 0.1, t: [x, y, z] }));
    }
    // jänne: kärjestä kärkeen, solmukierrokset kärjissä ja ylimääräinen narunpätkä alakärjessä
    const tA = 0.05, tB = 0.95, A = line(tA), B = line(tB);
    const mat = new THREE.MeshLambertMaterial({ map: tex(), flatShading: true, side: THREE.DoubleSide }), str = [];
    str.push(...bent([[A[0] + 0.004, A[1], A[2], 0.0026], [B[0] + 0.004, B[1], B[2], 0.0026]], 4, U(32), U(64), V(0), V(16)));
    for (const [t, sgn] of [[tA, 1], [tB, -1]]) {
      const [x, y, z] = line(t);
      for (let i = 0; i < 3; i++) tris.push(...xf(prism([[-0.004, rad(t) + 0.0025], [0.004, rad(t) + 0.0025]], 7, U(32), U(64), V(0), V(16), i), { rz: 0.15 * (i - 1), t: [x, y + sgn * i * 0.006, z] }));
    }
    tris.push(...bent([[A[0] + 0.006, A[1] + 0.004, A[2], 0.0018], [A[0] + 0.02, A[1] - 0.03, A[2] + 0.004, 0.0018], [A[0] + 0.016, A[1] - 0.06, A[2] + 0.01, 0.0015]], 4, U(32), U(64), V(0), V(16)));
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(flatGeo([...tris, ...str]), mat));
    _limbs = { mesh: new THREE.Mesh(flatGeo(tris), mat), A: [A[0] + 0.004, A[1], A[2]], B: [B[0] + 0.004, B[1], B[2]] };
    _str = new THREE.Mesh(flatGeo(prism([[0, 0.0026], [1, 0.0026]], 4, U(32), U(64), V(0), V(16))), mat);
    _bow = grp;
  }
  const m = _bow.clone();
  m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  m.name = 'jousi';
  return m;
}

// osat kädessä pidettävään jouseen (bowfight.js): kaari, kärjet A ja B sekä kaksi yksikön mittaista jänteen pätkää
export function bowParts() { makeBow(); return { limbs: _limbs.mesh.clone(), A: _limbs.A, B: _limbs.B, strings: [_str.clone(), _str.clone()] }; }

let _arrow = null;
let _tuli = null;
// Tulinuoli (ohje 563): puunuoli, jonka kärjen taakse on kiedottu pihkaan kastettua tuohta kolmena kierroksena. Liekin tyvi TULI_Y:ssä.
export const TULI_Y = 0.27;
export function makeFireArrow(lit = true) {
  if (!_tuli) {
    const U = (px) => px / 64, V = (px) => 1 - px / 64, tris = [];
    // tuohikääre: kolme limittäistä kierrosta, paksuin keskeltä; reuna repsottaa
    for (const [y, r, k, h] of [[0.205, 0.0165, 0.08, 0.034], [0.235, 0.021, -0.07, 0.036], [0.268, 0.017, 0.1, 0.03]]) tris.push(...xf(prism([[-h / 2, r * 0.82], [-h * 0.2, r], [h * 0.3, r * 1.02], [h / 2, r * 0.7]], 7, U(0), U(32), V(0), V(32), y * 40), { rz: k, rx: k * 0.6, t: [0, y, 0] }));
    tris.push(...xf(prism([[0, 0.008], [0.03, 0.005]], 4, U(0), U(12), V(0), V(24)), { rz: 1.1, t: [0.014, 0.222, 0.004] }));
    // kuitunaru ja pihkavalumat
    for (const [y, r] of [[0.188, 0.0125], [0.252, 0.0215]]) tris.push(...xf(prism([[-0.0045, r], [0.0045, r]], 7, U(32), U(64), V(32), V(48)), { rz: 0.12, t: [0, y, 0] }));
    for (const [a, l] of [[0.4, 0.045], [2.7, 0.03], [4.6, 0.055]]) tris.push(...xf(prism([[-l, 0.002], [-l * 0.4, 0.0035], [0, 0.004]], 4, U(32), U(64), V(48), V(64)), { t: [Math.cos(a) * 0.0085, 0.19, Math.sin(a) * 0.0085] }));
    const m = new THREE.Mesh(flatGeo(tris), new THREE.MeshLambertMaterial({ map: tuliTex(), flatShading: true, side: THREE.DoubleSide }));
    _tuli = new THREE.Group(); _tuli.add(makeArrow(), m);
  }
  const m = _tuli.clone(); m.traverse((o) => { if (o.isMesh) o.castShadow = true; }); m.name = 'tulinuoli';
  if (lit) { const f = makeFlame(0.1, 0.24, { bright: 1.1 }); f.position.y = TULI_Y; m.add(f); }
  return m;
}
// 64 x 64 px: tuohi x 0-31 (vaaleat vaakajuovat, reunat nokiset), naru ja pihka samoilla paikoilla kuin soihdussa
let _tt = null;
const tuliTex = () => (_tt ||= canvasTex(64, 64, (g) => {
  const T = ['#cdbfa0', '#b89f78', '#93704a', '#5e4229'], N = ['#5c4c32', '#82704a', '#a6926a', '#c6b488'], P = ['#6e380e', '#a86018', '#d6922e', '#f6c868'];
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    let c; if (x < 32) { const k = y % 32; c = k < 5 ? '#241a14' : k < 8 ? T[3] : (k % 7 === 3 && x % 11 < 6) ? T[3] : k % 7 === 4 && x % 13 < 5 ? T[2] : T[(x + (k >> 2) * 5) % 16 < 9 ? 0 : 1]; }
    else if (y < 48) c = N[(x + (y % 5) * 2) % 4]; else c = P[y < 52 ? 3 : y < 57 ? 2 : (x + y) % 7 ? 1 : 0];
    g.fillStyle = c; g.fillRect(x, y, 1, 1);
  }
}, { mip: false }));
export function makeArrow() {
  if (!_arrow) {
    const U = (px) => px / 64, V = (px) => 1 - px / 64;
    const tris = [];
    // varsi: ohut, lähes suora oksa, pienet oksankohdan pullistumat; perä katkaistu
    const pts = [[-0.36, 0.0068], [-0.24, 0.0066], [-0.1, 0.0072], [0.04, 0.0066], [0.18, 0.0064], [0.3, 0.0062]]
      .map(([y, r], i) => [0.0016 * Math.sin(i * 1.9), y, 0.0012 * Math.sin(i * 2.7 + 1), r]);
    tris.push(...bent(pts, 5, U(0), U(32), V(64), V(0), 0.2, 0.1, 6));
    // vuoltu kärki: viisi tahkoa suippenee terävään, tummaksi karrastettuun päähän
    tris.push(...xf(prism([[0, 0.0062], [0.03, 0.0046], [0.06, 0.0022], [0.085, 0.0004]], 5, U(32), U(64), V(32), V(48), 0.2), { t: [pts[5][0], 0.3, pts[5][2]] }));
    // sulat: kolme siivekettä tasavälein perässä; korkeimmillaan takaa, madaltuvat eteen, hieman kierteellä
    const Y0 = -0.335, Y1 = -0.2, H = [[0, 0.017], [0.12, 0.02], [0.45, 0.016], [0.8, 0.008], [1, 0.002]];
    for (let i = 0; i < 3; i++) {
      const a0 = (i / 3) * Math.PI * 2 + 0.3;
      const P = (t, h) => { const a = a0 + t * 0.12, r = 0.006 + h; return { p: [Math.cos(a) * r, Y0 + (Y1 - Y0) * t, Math.sin(a) * r], uv: [U(32 + t * 31), V(48 + (h > 0 ? 15 : 0))] }; };
      for (let j = 0; j < H.length - 1; j++) {
        const [t0, h0] = H[j], [t1, h1] = H[j + 1];
        const a = P(t0, 0), b = P(t1, 0), c = P(t1, h1), d = P(t0, h0);
        tris.push([a, b, c], [a, c, d]);
      }
    }
    // sidonnat sulkien edessä ja takana
    for (const y of [-0.333, -0.203]) tris.push(...xf(prism([[-0.005, 0.0078], [0.005, 0.0078]], 6, U(32), U(64), V(0), V(16)), { t: [0, y, 0] }));
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(flatGeo(tris), new THREE.MeshLambertMaterial({ map: tex(), flatShading: true, side: THREE.DoubleSide })));
    _arrow = grp;
  }
  const m = _arrow.clone();
  m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  m.name = 'puunuoli';
  return m;
}
