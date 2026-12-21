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

const AP = [[52, 40, 28], [84, 66, 46], [118, 96, 68], [150, 128, 94], [184, 166, 128], [216, 204, 172], [240, 234, 214]];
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
const burrUV = [0.5 / 64, 1 - 2.5 / 64], pearlUV = [3.5 / 64, 1 - 50.5 / 64];

let _geo = null, _mat = null;
export function makeAntler() {
  if (!_geo) {
    const V3 = THREE.Vector3, tris = [];
    const V = (y) => 1 - y / 64;
    // runko: [x, y, z, säde]; taitteet kulmahaaran (y 0,07) ja keskihaaran (y 0,27) kohdalla
    const beam = [[0, 0.012, 0, 0.031], [0.004, 0.04, 0.001, 0.029], [0.002, 0.075, 0.003, 0.0275], [-0.012, 0.12, 0.007, 0.025],
      [-0.026, 0.17, 0.011, 0.0235], [-0.036, 0.22, 0.013, 0.0225], [-0.04, 0.268, 0.014, 0.022], [-0.034, 0.318, 0.013, 0.0205],
      [-0.024, 0.37, 0.01, 0.019], [-0.014, 0.42, 0.007, 0.018], [-0.01, 0.448, 0.005, 0.012]];
    tris.push(...bent(beam, 10, 0, 1, V(0), V(40), 0.1, 0.16, 11));
    // tyven katkaisupinta ja ruusuke
    tris.push(...bent([[0, -0.004, 0, 0.029], [0, 0.002, 0, 0.039], [0, 0.013, 0, 0.042], [0, 0.024, 0, 0.034]], 13, 0, 0.125, V(0), V(5), 0, 0.45, 12));
    // haarat: kulmahaara, keskihaara ja latvan haarukka
    const tine = (pts, seed, flare = 1.25, vs = 24) => {
      // haaran tyvi levenee runkoon: ensimmäinen piste rungon sisällä, säde lähes rungon vahvuinen
      const [a, b] = pts, inner = [a[0] - (b[0] - a[0]) * 0.35, a[1] - (b[1] - a[1]) * 0.35, a[2] - (b[2] - a[2]) * 0.35, a[3] * flare];
      tris.push(...bent([inner, ...pts], 8, 0, 1, V(vs), V(63), 0.3, 0.14, seed));
    };
    tine([[0.0, 0.07, 0.002, 0.019], [0.03, 0.082, 0.004, 0.0165], [0.07, 0.1, 0.006, 0.0145], [0.11, 0.124, 0.007, 0.0125], [0.145, 0.15, 0.007, 0.0095], [0.17, 0.172, 0.006, 0.006], [0.184, 0.188, 0.005, 0.0015]], 21);
    tine([[-0.036, 0.264, 0.014, 0.017], [-0.008, 0.28, 0.016, 0.014], [0.024, 0.302, 0.017, 0.012], [0.052, 0.326, 0.016, 0.0095], [0.072, 0.346, 0.015, 0.006], [0.084, 0.36, 0.014, 0.0014]], 22);
    tine([[-0.01, 0.448, 0.005, 0.0155], [0.006, 0.48, 0.004, 0.013], [0.02, 0.515, 0.003, 0.011], [0.031, 0.55, 0.002, 0.008], [0.037, 0.578, 0.002, 0.0045], [0.039, 0.592, 0.002, 0.0012]], 23, 0.8, 38);
    tine([[-0.01, 0.448, 0.006, 0.015], [-0.028, 0.478, 0.009, 0.012], [-0.042, 0.51, 0.011, 0.0095], [-0.051, 0.538, 0.012, 0.006], [-0.055, 0.556, 0.012, 0.0013]], 24, 0.8, 38);
    // nystyrät: neljä kolmiota pinnan normaalin suuntaan
    const bump = (c, nrm, h, w, uv) => {
      const t1 = new V3().crossVectors(nrm, Math.abs(nrm.y) < 0.9 ? new V3(0, 1, 0) : new V3(1, 0, 0)).normalize(), t2 = new V3().crossVectors(nrm, t1);
      const apex = { p: c.clone().addScaledVector(nrm, h).toArray(), uv };
      const q = [0, 1, 2, 3].map((i) => ({ p: c.clone().addScaledVector(t1, Math.cos(i * Math.PI / 2) * w).addScaledVector(t2, Math.sin(i * Math.PI / 2) * w).addScaledVector(nrm, -0.0015).toArray(), uv }));
      for (let i = 0; i < 4; i++) tris.push([q[i], q[(i + 1) % 4], apex]);
    };
    const onBeam = (f, an, out = 0) => {
      const i = Math.min(beam.length - 2, Math.floor(f)), u = f - i, a = beam[i], b = beam[i + 1];
      const c = new V3(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u), T = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const N = new V3().crossVectors(T, new V3(0, 0, 1)).normalize(), B = new V3().crossVectors(N, T), r = a[3] + (b[3] - a[3]) * u;
      const nrm = N.multiplyScalar(Math.cos(an)).addScaledVector(B, Math.sin(an)).normalize();
      return [c.addScaledVector(nrm, r * 0.95 + out), nrm];
    };
    // ruusukkeen reunan nystyrät
    for (let i = 0; i < 26; i++) {
      const an = (i / 26) * Math.PI * 2 + hash(i, 1) * 0.25, up = i % 2, r = up ? 0.034 : 0.039, nrm = new V3(Math.cos(an), up ? 0.8 : 0.1, Math.sin(an)).normalize();
      bump(new V3(Math.cos(an) * r, up ? 0.022 : 0.008 + hash(i, 3) * 0.006, Math.sin(an) * r), nrm, 0.004 + hash(i, 4) * 0.005, 0.005, burrUV);
    }
    // helmet rungon tyvipuolella, harvenevat ylöspäin
    for (let i = 0; i < 46; i++) {
      const f = 0.4 + Math.pow(hash(i, 5), 1.6) * 5, an = hash(i, 6) * Math.PI * 2;
      const [c, n] = onBeam(f, an, -0.0008);
      bump(c, n, 0.003 + hash(i, 7) * 0.004 * (1 - f / 7), 0.0042, pearlUV);
    }
    _geo = flatGeo(tris);
    _mat = new THREE.MeshLambertMaterial({ map: antlerTexture(), flatShading: true, side: THREE.DoubleSide });
  }
  const m = new THREE.Mesh(_geo, _mat);
  m.castShadow = true;
  m.name = 'sarvi';
  return m;
}
