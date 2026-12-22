// Höyhen (ohje 283): yksi siipisulka linnulta. Low poly -malli ja 64 x 64 px pikselitekstuuri samaan tyyliin kuin muissa
// esineissä: kaareva ruoto, kapea etu- ja leveä takahöyhenliuska, takareunassa kaksi rakoa ja tyvessä untuvaa.
// Tekstuuri: liuskat x 0-47 (u = etureuna ... takareuna, ruoto kohdassa x 14), v pituus (y 0 = kärki), ruoto x 48-63.
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo } from './axe.js';

const PAL = {
  g: [[34, 32, 36], [58, 55, 58], [92, 86, 84], [130, 122, 114], [170, 161, 148], [206, 198, 182], [232, 226, 212]],
  r: [[150, 128, 96], [198, 178, 142], [230, 216, 188]],
};
function texture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    for (let y = 0; y < 64; y++) for (let x = 0; x < 48; x++) {
      const d = Math.abs(x - 14), b = y - d * 0.55;                              // säikeet nousevat ruodosta vinosti kohti kärkeä
      // tumma kärki, kaksi tummaa poikkijuovaa ja vaalea tyvi; etuliuska hieman tummempi
      let k = b < 9 ? 1 : b < 12 ? 2 : b < 22 ? 4 : b < 27 ? 2 : b < 37 ? 4 : b < 41 ? 3 : b < 52 ? 5 : 6;
      if (x < 14 && k > 2) k--;
      const s = ((Math.floor(b) % 4) + 4) % 4;                                    // säikeiden raot: joka neljäs tumma, viereinen vaalea
      if (s === 0) k = Math.max(0, k - 1); else if (s === 1 && d > 2) k = Math.min(6, k + 1);
      if (d < 1.5) k = Math.max(0, k - 1);                                        // ruodon varjo
      put(x, y, PAL.g[k]);
    }
    for (let y = 0; y < 64; y++) for (let x = 48; x < 64; x++) put(x, y, PAL.r[x < 53 ? 2 : x < 59 ? 1 : 0]);
    g.putImageData(img, 0, 0);
  }, { mip: false });
}

let _f = null;
export function makeFeather() {
  if (!_f) {
    const tris = [], U = (px) => px / 64, V = (t) => 1 - (1 - t) * 63.5 / 64;
    // ruoto y-akselia pitkin (t 0 = tyvi, 1 = kärki), kaartuu sivulle ja hieman taakse
    const C = (t) => [0.045 * t * t - 0.012, -0.17 + 0.34 * t, -0.03 * Math.sin(t * 2.2)];
    // liuskojen leveydet: [t, etu, taka]; taka-arvon pudotus = rako
    const W = [[0.2, 0.004, 0.008], [0.26, 0.012, 0.024], [0.36, 0.014, 0.036], [0.47, 0.015, 0.041], [0.5, 0.015, 0.02], [0.53, 0.015, 0.041], [0.64, 0.015, 0.04], [0.67, 0.015, 0.024], [0.7, 0.014, 0.038], [0.82, 0.012, 0.031], [0.92, 0.008, 0.02], [1, 0.0005, 0.001]];
    const P = (t, w, side) => { const c = C(t), up = t + Math.abs(w) * 1.1 * (t < 0.95 ? 1 : 0); const q = C(Math.min(1, up)); return { p: [c[0] * 0.4 + q[0] * 0.6 + w, q[1], q[2] - Math.abs(w) * 0.35], uv: [U(14 + w / 0.041 * (side < 0 ? 38 : 33)), V(Math.min(1, t))] }; };
    for (let i = 0; i + 1 < W.length; i++) {
      const [t0, a0, b0] = W[i], [t1, a1, b1] = W[i + 1], m0 = { p: C(t0), uv: [U(14), V(t0)] }, m1 = { p: C(t1), uv: [U(14), V(t1)] };
      const L0 = P(t0, -a0, -1), L1 = P(t1, -a1, -1), R0 = P(t0, b0, 1), R1 = P(t1, b1, 1);
      tris.push([m0, m1, L1], [m0, L1, L0], [m0, R0, R1], [m0, R1, m1]);
    }
    // untuvat tyvessä: kolme pientä kiharaa kummallakin puolella
    for (const [t, w, u] of [[0.17, -0.016, 0.03], [0.2, -0.02, 0.05], [0.15, 0.018, 0.02], [0.18, 0.026, 0.035], [0.22, 0.03, 0.05]]) {
      const a = C(t), b = C(t + 0.045), tip = [a[0] + w, a[1] + u * 0.6, a[2] + 0.006];
      tris.push([{ p: a, uv: [U(18), V(0.06)] }, { p: tip, uv: [U(34), V(0.03)] }, { p: b, uv: [U(18), V(0.1)] }]);
    }
    // ruoto: kolmisärmäinen, ohenee kärkeen
    const R = [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1], rr = (t) => 0.0042 * (1 - t * 0.85);
    const ring = (t) => { const c = C(t); return [[0, 1.3], [-0.9, -0.5], [0.9, -0.5]].map(([x, z], k) => ({ p: [c[0] + x * rr(t), c[1], c[2] + z * rr(t)], uv: [U(50 + k * 5), V(t)] })); };
    for (let i = 0; i + 1 < R.length; i++) { const a = ring(R[i]), b = ring(R[i + 1]); for (let k = 0; k < 3; k++) { const l = (k + 1) % 3; tris.push([a[k], a[l], b[l]], [a[k], b[l], b[k]]); } }
    _f = new THREE.Mesh(flatGeo(tris), new THREE.MeshLambertMaterial({ map: texture(), flatShading: true, side: THREE.DoubleSide }));
  }
  const g = new THREE.Group(), m = _f.clone(); m.castShadow = true; g.add(m); g.name = 'hoyhen';
  return g;
}
