// Hirvensarvi omana mallinaan (esine "sarvi"). Low poly, litteä varjostus ja 64 x 64 px pikselitekstuuri kuten kivikirveessä.
// Muoto käyttäjän referenssikuvista (saksanhirven/metsäkauriin sarvet):
// - tyvessä paksu, rosoinen ruusuke ja sen alla katkennut, huokoinen tyvipinta
// - runko paksu ja lähes tasavahvuinen, kaartuu tyveltä taakse ja latvalla eteen; haarakohdissa kulmikas taite
// - kulmahaara lähtee aivan tyveltä eteen ja ylös, keskihaara rungon puolivälistä, latvassa haarukka
// - haarat ovat lähes suoria ja suippenevat vasta loppupäästä; haarojen tyvi levenee runkoon
// - pinnassa pitkittäiset uurteet ja harjanteet, tyven puolella helmiä (nystyröitä); kärjet kuluneet vaaleiksi
// Koordinaatit metreinä: tyvi origossa, runko nousee +y, haarat osoittavat +x (eteen).
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { bent, flatGeo, hash } from './axe.js';

const AP = [[92, 84, 72], [134, 126, 112], [172, 165, 150], [202, 197, 184], [224, 220, 208], [240, 238, 230], [252, 251, 247]];
export function antlerTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    // y 0-63 = tyvestä kärkeen (v), x 0-63 = ympäri (u). Uurteet ovat pitkiä, hitaasti sivuttain vaeltavia tummia juovia,
    // niiden vieressä vaalea harjanne. Tyvi tummempi, kärjet (y > 46) kuluneet sileiksi ja vaaleiksi.
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const t = y / 63;
      const wander = Math.round(Math.sin(y * 0.12 + (x >> 3) * 2.1) * 1.2);
      const c = (x + wander + 64) % 6;
      const dash = hash(x + wander, (y / 7) | 0) < 0.82;
      let k = c === 0 && dash ? 1 : c === 1 && dash ? 2 : c === 3 ? 4 : 3;
      if (t < 0.35 && hash(x * 5, y * 3) < 0.09) k = 5;                           // helmien kuluneet huiput
      if (t < 0.2) k--;
      if (t > 0.62) k = Math.max(k, 3) + (c === 0 ? 0 : 1);
      if (t > 0.8) k = c === 0 ? 4 : 5;
      if (t > 0.92) k = 6;
      put(x, y, AP[Math.max(0, Math.min(6, k))]);
    }
    g.putImageData(img, 0, 0);
  }, { mip: false });
}
// Ruusukkeen tekstuuri (8 x 8): tumma, rosoinen
const burrUV = [0.5 / 64, 1 - 2.5 / 64], pearlUV = [2.5 / 64, 1 - 30.5 / 64];

// Sarven kolmiot. cut = sahauskorkeus (m): runko katkaistaan siitä, ja sen yläpuolinen osa (keskihaara, kruunu) jää pois.
// Sahauspinnassa vaalea, tiivis kuori ja sisällä tummempi huokoinen ydin.
// opts.point: katkaistu pää kulutettu/vuoltu suippeaksi kärjeksi (pituus m) sahauspinnan sijaan;
// opts.moss lisää sammalta haaraan (tris.moss); opts.brow = false jättää kulmahaaran pois; opts.mid pakottaa keskihaaran päälle/pois; opts.tine = oma haara keskihaaran tilalle.
export function antlerTris(cut = Infinity, opts = {}) {
  {
    const V3 = THREE.Vector3, tris = [];
    const V = (y) => 1 - y / 64;
    // runko: [x, y, z, säde]; taitteet kulmahaaran (y 0,07) ja keskihaaran (y 0,27) kohdalla
    // runko kapenee tyvestä latvaan ja kaartuu loivasti: tyveltä taakse, latvalla takaisin eteen
    const beam = [[0, 0.012, 0, 0.033], [0.006, 0.05, 0, 0.03], [0.004, 0.09, 0.002, 0.0275], [-0.008, 0.14, 0.005, 0.0255], [-0.022, 0.2, 0.009, 0.0235],
      [-0.032, 0.26, 0.012, 0.0215], [-0.036, 0.32, 0.013, 0.02], [-0.032, 0.38, 0.012, 0.0185], [-0.022, 0.44, 0.009, 0.017], [-0.012, 0.485, 0.006, 0.0155], [-0.008, 0.5, 0.006, 0.011]];
    if (cut < 1) {
      const k = beam.findIndex((q) => q[1] >= cut), a = beam[k - 1], b = beam[k], u = (cut - a[1]) / (b[1] - a[1]);
      beam.splice(k, beam.length, a.map((v, j) => v + (b[j] - v) * u));
      if (opts.point) {
        const e = beam[beam.length - 1], p = beam[beam.length - 2], L = Math.hypot(e[0] - p[0], e[1] - p[1]);
        const dx = (e[0] - p[0]) / L, dy = (e[1] - p[1]) / L;
        for (const [t, r] of [[0.3, 0.8], [0.62, 0.52], [0.86, 0.24], [1, 0.06]])
          beam.push([e[0] + dx * opts.point * t + 0.004 * t * t, e[1] + dy * opts.point * t, e[2], e[3] * r]);
      }
    }
    tris.push(...bent(beam, 10, 0, 1, V(0), V(opts.point ? 60 : 40 * Math.min(1, cut / 0.5)), 0.1, 0.2, 11));
    if (cut < 1 && !opts.point) {
      const e = beam[beam.length - 1], cx = e[0], cz = e[2], r = e[3] * 0.98;
      tris.push(...bent([[cx, cut, cz, r], [cx, cut + 0.0004, cz, r * 0.62]], 10, 0, 1, V(63), V(63), 0.1));     // tiivis kuori: vaalea rengas
      tris.push(...bent([[cx, cut + 0.0004, cz, r * 0.62], [cx, cut - 0.002, cz, 0.0005]], 10, 0, 0.1, V(8), V(10), 0.1));   // huokoinen ydin, hieman kovera
    }
    // tyven katkaisupinta ja ruusuke: rosoinen rengas, joka halaa rungon tyveä
    tris.push(...bent([[0, -0.004, 0, 0.03], [0, 0.003, 0, 0.04], [0, 0.014, 0, 0.043], [0, 0.026, 0, 0.035], [0, 0.032, 0, 0.03]], 14, 0, 0.125, V(0), V(5), 0, 0.5, 12));
    // haarat kaartuvat: lähtevät loivasti eteen ja nousevat kärkeä kohti ylös
    const tine = (pts, seed, flare = 1.25, vs = 24) => {
      // haaran tyvi levenee runkoon: ensimmäinen piste rungon sisällä, säde lähes rungon vahvuinen
      const [a, b] = pts, inner = [a[0] - (b[0] - a[0]) * 0.35, a[1] - (b[1] - a[1]) * 0.35, a[2] - (b[2] - a[2]) * 0.35, a[3] * flare];
      tris.push(...bent([inner, ...pts], 8, 0, 1, V(vs), V(63), 0.3, 0.14, seed));
    };
    // kulmahaara aivan tyvestä: pitkä, kaartuu eteen ja ylös
    if (opts.brow !== false) tine([[0.004, 0.048, 0.002, 0.021], [0.04, 0.056, 0.006, 0.017], [0.085, 0.07, 0.01, 0.0145], [0.13, 0.095, 0.012, 0.0125], [0.165, 0.13, 0.012, 0.0098],
      [0.19, 0.17, 0.011, 0.0068], [0.202, 0.205, 0.01, 0.0036], [0.205, 0.224, 0.01, 0.0011]], 21);
    // keskihaara
    if (opts.tine) tine(opts.tine, 26);
    else if (opts.mid ?? cut > 0.3) tine([[-0.03, 0.255, 0.012, 0.0165], [0.005, 0.265, 0.016, 0.0135], [0.045, 0.285, 0.019, 0.011], [0.078, 0.315, 0.02, 0.0085], [0.098, 0.35, 0.019, 0.0055], [0.106, 0.376, 0.018, 0.0012]], 22);
    // latvan kruunu: kolme hajaantuvaa kärkeä
    if (cut > 0.6) tine([[-0.008, 0.495, 0.006, 0.0135], [0.02, 0.528, 0.012, 0.0112], [0.04, 0.563, 0.02, 0.0086], [0.052, 0.598, 0.026, 0.0056], [0.056, 0.624, 0.028, 0.0012]], 23, 0.85, 36);
    if (cut > 0.6) tine([[-0.008, 0.497, 0.007, 0.0135], [-0.012, 0.54, -0.006, 0.0112], [-0.012, 0.58, -0.02, 0.0082], [-0.008, 0.615, -0.03, 0.0052], [-0.005, 0.64, -0.034, 0.0012]], 24, 0.85, 36);
    if (cut > 0.6) tine([[-0.01, 0.493, 0.008, 0.013], [-0.038, 0.518, 0.02, 0.0105], [-0.06, 0.548, 0.03, 0.0082], [-0.074, 0.578, 0.036, 0.0052], [-0.08, 0.6, 0.038, 0.0012]], 25, 0.85, 36);
    // nystyrät: neljä kolmiota pinnan normaalin suuntaan
    const bump = (c, nrm, h, w, uv, out = tris) => {
      const t1 = new V3().crossVectors(nrm, Math.abs(nrm.y) < 0.9 ? new V3(0, 1, 0) : new V3(1, 0, 0)).normalize(), t2 = new V3().crossVectors(nrm, t1);
      const apex = { p: c.clone().addScaledVector(nrm, h).toArray(), uv };
      const q = [0, 1, 2, 3].map((i) => ({ p: c.clone().addScaledVector(t1, Math.cos(i * Math.PI / 2) * w).addScaledVector(t2, Math.sin(i * Math.PI / 2) * w).addScaledVector(nrm, -0.0015).toArray(), uv }));
      for (let i = 0; i < 4; i++) out.push([q[i], q[(i + 1) % 4], apex]);
    };
    const onPath = (path, f, an, out = 0) => {
      const i = Math.min(path.length - 2, Math.floor(f)), u = f - i, a = path[i], b = path[i + 1];
      const c = new V3(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u), T = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const N = new V3().crossVectors(T, new V3(0, 0, 1)).normalize(), B = new V3().crossVectors(N, T), r = a[3] + (b[3] - a[3]) * u;
      const nrm = N.multiplyScalar(Math.cos(an)).addScaledVector(B, Math.sin(an)).normalize();
      return [c.addScaledVector(nrm, r * 0.95 + out), nrm];
    };
    const onBeam = (f, an, out) => onPath(beam, f, an, out);
    // ruusukkeen reunan nystyrät
    for (let i = 0; i < 30; i++) {
      const an = (i / 30) * Math.PI * 2 + hash(i, 1) * 0.25, up = i % 2, r = up ? 0.036 : 0.041, nrm = new V3(Math.cos(an), up ? 0.8 : 0.1, Math.sin(an)).normalize();
      bump(new V3(Math.cos(an) * r, up ? 0.026 : 0.009 + hash(i, 3) * 0.006, Math.sin(an) * r), nrm, 0.0025 + hash(i, 4) * 0.003, 0.006, burrUV);
    }
    // helmet rungon tyvipuolella, harvenevat ylöspäin
    for (let i = 0; i < 70; i++) {
      const f = Math.min(beam.length - 1.15, 0.3 + Math.pow(hash(i, 5), 2) * 5.5), an = hash(i, 6) * Math.PI * 2;
      const [c, n] = onBeam(f, an, -0.0008);
      bump(c, n, 0.002 + hash(i, 7) * 0.0025 * (1 - f / 7), 0.0042, pearlUV);
    }
    // sammal (opts.moss): vihreitä, pehmeitä tupsuja haaran yläpinnalla ja haarakohdan kainalossa; omana listanaan
    // tris.moss, uv osoittaa 8 x 8 -sammaltekstuuriin
    if (opts.moss && opts.tine) {
      const moss = tris.moss = [], uvM = (i) => [(((hash(i, 61) * 8) | 0) + 0.5) / 8, 1 - (((hash(i, 62) * 8) | 0) + 0.5) / 8];
      const clump = ([c, n], k, size) => {
        for (let j = 0; j < 7; j++) {
          const o = new V3((hash(k, j) - 0.5), (hash(k, j + 9) - 0.5), (hash(k, j + 19) - 0.5)).multiplyScalar(size * 2);
          o.addScaledVector(n, -o.dot(n));
          bump(c.clone().add(o), n, size * (0.35 + hash(k, j + 29) * 0.3), size * (0.8 + hash(k, j + 39) * 0.5), uvM(k * 7 + j), moss);
        }
      };
      const tp = opts.tine;
      for (let k = 0; k < 10; k++) clump(onPath(tp, 0.1 + Math.pow(hash(k, 51), 1.5) * 3.6, (hash(k, 52) - 0.5) * 2.0, -0.002), k, 0.008 - k * 0.0003);
      const fy = beam.findIndex((q) => q[1] >= tp[0][1]);
      for (let k = 10; k < 17; k++) clump(onBeam(fy - 1.2 + hash(k, 53) * 1.6, (hash(k, 54) - 0.5) * 1.8, -0.002), k, 0.0085);
    }
    return tris;
  }
}
let _geo = null, _mat = null;
export const antlerMaterial = () => (_mat ||= new THREE.MeshLambertMaterial({ map: antlerTexture(), flatShading: true, side: THREE.DoubleSide }));
export function makeAntler() {
  if (!_geo) { _geo = flatGeo(antlerTris()); antlerMaterial(); }
  const m = new THREE.Mesh(_geo, _mat);
  m.castShadow = true;
  m.name = 'sarvi';
  return m;
}
