// Pedon silmät pimeässä (ohje 626). Mallin silmä on vain muutama kuvapiste tekstuurissa, joten kauempaa se katoaisi. Siksi jokaiseen
// silmään piirretään myös piste, joka ei koskaan kutistu näkymättömiin. Piste on aidosti silmän kohdalla ja jää pään, puiden ja maan taakse,
// joten kiilto näkyy vain, kun peto katsoo pelaajan suuntaan. Kaikki silmät ovat yksi piirtokutsu.
import * as THREE from 'three';

const N = 48, _a = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Vector3(), _f = new THREE.Vector3();

/** Silmien paikat mallista: kolmio ja sen painot kummallekin puolelle sieltä, missä hehkukartta on kirkkain. */
export function etsiSilmat(root, kartta) {
  const im = kartta.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const D = x.getImageData(0, 0, cv.width, cv.height).data, S = [];
  const kirk = (u, v) => { u -= Math.floor(u); v -= Math.floor(v); if (!kartta.flipY) v = 1 - v; const i = (Math.min(cv.height - 1, (1 - v) * cv.height | 0) * cv.width + Math.min(cv.width - 1, u * cv.width | 0)) * 4; return (D[i] + D[i + 1] + D[i + 2]) / 765; };
  root.updateMatrixWorld(true);
  root.traverse((m) => {
    if (!m.isMesh) return; const g = m.geometry, U = g.attributes.uv, I = g.index, n = I ? I.count : g.attributes.position.count, ix = (k) => I ? I.getX(k) : k; if (!U) return;
    for (let k = 0; k < n; k += 3) {
      const t = [ix(k), ix(k + 1), ix(k + 2)], P = t.map((i) => m.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(m.matrixWorld)), ala = _a.subVectors(P[1], P[0]).cross(_c.subVectors(P[2], P[0])).length() / 2; let w = 0; const b = [0, 0, 0];
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6 - i; j++) { const p = (i + 1 / 3) / 6, q = (j + 1 / 3) / 6, r = 1 - p - q, h = kirk(U.getX(t[0]) * r + U.getX(t[1]) * p + U.getX(t[2]) * q, U.getY(t[0]) * r + U.getY(t[1]) * p + U.getY(t[2]) * q); if (h > 0.25) { w += h; b[0] += h * r; b[1] += h * p; b[2] += h * q; } }
      if (w > 0) { const z = b.map((e) => e / w), c = new THREE.Vector3(); P.forEach((v, i) => c.addScaledVector(v, z[i])); S.push({ nimi: m.name, t, z, w: w * ala, c }); }
    }
  });
  return [-1, 1].map((s) => S.filter((q) => q.c.x * s > 0.005).sort((p, q) => q.w - p.w)[0]).filter(Boolean);
}

export class Silmat {
  constructor(scene) {
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(N * 3).fill(-9999); this.vari = new Float32Array(N * 3); this.koko = new Float32Array(N); this.n = 0;
    const dyn = (a, k) => new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', dyn(this.pos, 3)); g.setAttribute('color', dyn(this.vari, 3)); g.setAttribute('aKoko', dyn(this.koko, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 400 } },
      vertexShader: `attribute float aKoko; attribute vec3 color; uniform float uScale; varying vec3 vC;
        void main() { vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aKoko <= 0.0 ? 0.0 : max(aKoko * uScale / max(0.1, -mv.z), uScale / 420.0); if (aKoko <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0); }',
    });
    this.points = new THREE.Points(g, mat); this.points.frustumCulled = false;
    this.points.onBeforeRender = (R, s, cam) => { const rt = R.getRenderTarget(), h = rt ? rt.height : R.getDrawingBufferSize(this._sz ||= new THREE.Vector2()).y; mat.uniforms.uScale.value = h * 0.5 * (cam.projectionMatrix.elements[5] || 1); };
    scene.add(this.points);
  }
  alku() { this.n = 0; }
  /** o: { root, silmat, silmaT }, vari [r, g, b], k = kirkkaus. Räpäys muutaman sekunnin välein. */
  lisaa(o, dt, vari, k, koko, cam) {
    o.silmaT = (o.silmaT ?? Math.random() * 6) - dt; if (o.silmaT < 0) o.silmaT = 2.5 + Math.random() * 6; if (o.silmaT < 0.13 || k < 0.03) return;
    o.silmaM ||= o.silmat.map((s) => { let m = null; o.root.traverse((q) => { if (q.isMesh && q.name === s.nimi) m = q; }); return m; });
    for (let i = 0; i < o.silmat.length && this.n < N; i++) {
      const s = o.silmat[i], m = o.silmaM[i]; _p.set(0, 0, 0); for (let j = 0; j < 3; j++) _p.addScaledVector(m.getVertexPosition(s.t[j], _a), s.z[j]); m.localToWorld(_p);
      _p.addScaledVector(_f.subVectors(cam.position, _p).normalize(), 0.03); const q = this.n++; _p.toArray(this.pos, q * 3); for (let j = 0; j < 3; j++) this.vari[q * 3 + j] = vari[j] * k; this.koko[q] = koko;
    }
  }
  loppu() { for (let i = this.n; i < N; i++) this.koko[i] = 0; const A = this.points.geometry.attributes; A.position.needsUpdate = A.color.needsUpdate = A.aKoko.needsUpdate = true; }
}
