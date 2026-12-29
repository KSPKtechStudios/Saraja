// Tapio, metsän kuningas (ohje 617). Seisoo ensin kuusena puiden joukossa: kädet oksina, viitta havuja. Sitten silmät syttyvät, kädet laskeutuvat
// ja hahmo kumartaa kivelle. Kaksi valmista asentoa, joiden välillä varjostin siirtyy. Väri tulee kärkien sävystä, valo seitakiven hehkusta.
import * as THREE from 'three';
import { asento, osoita, sauva, kolmio, hash } from './ilmestykset.js';

const { sin, cos, PI, abs } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z);
const KAARNA = 0, HAVU = 1, NAAVA = 2, SILMA = 3;

// Riippuva havunoksa: ruoto ja sen molemmin puolin lyhenevät hampaat
function havu(o, a, ulos, pit, lev, lerpahdus, i) {
  const s = V(-ulos.z, 0, ulos.x), k = (u) => a.clone().addScaledVector(ulos, pit * u * 0.75).add(V(0, -pit * (lerpahdus * u + 0.35 * u * u), 0)), N = 5;
  for (let j = 0; j < N; j++) {
    const u0 = j / N, u1 = (j + 1) / N, w = lev * (1 - u0 * 0.75) * (0.8 + 0.4 * hash(i * 13 + j)), p = k(u0), q = k(u1), l = 0.25 + 0.6 * u1;
    for (const e of [-1, 1]) kolmio(o, p, q, k(Math.min(1, u1 + 0.05)).addScaledVector(s, e * w).add(V(0, -w * 0.5, 0)), [l * 0.4, l * 0.5, l * 0.7]);
  }
}
function tee(puu) {
  const S = [], o = asento((l) => {
    for (const [p, e] of [['r', -1], ['l', 1]]) {
      if (puu) { osoita(l, 'upperarm_' + p, 'lowerarm_' + p, e * 0.95, e > 0 ? -0.1 : 0.06, 0.1); osoita(l, 'lowerarm_' + p, 'hand_' + p, e * 0.8, e > 0 ? 0.34 : 0.55, 0.12); } else { osoita(l, 'upperarm_' + p, 'lowerarm_' + p, e * 0.42, -0.88, 0.2); osoita(l, 'lowerarm_' + p, 'hand_' + p, e * 0.12, -0.72, 0.68); }
    }
    osoita(l, 'neck', 'head', 0, 0.9, puu ? 0.08 : 0.42);
  });
  const savy = (t) => { while (S.length < o.P.length / 3) S.push(t); }; savy(KAARNA);
  const h = o.kohta('head'), n = puu ? 0 : 0.055, suora = h.clone().add(V(0, 0.1, 0.03 + n));
  // sarvimainen oksakruunu
  for (let i = 0; i < 9; i++) {
    const a = (i / 8 - 0.5) * 2.7, t = 0.34 + 0.24 * hash(i + 3) + 0.12 * abs(sin(a)), d = V(sin(a) * 0.85, 0.75 + 0.3 * cos(a), (hash(i + 40) - 0.6) * 0.5).normalize(), p = suora.clone().add(V(sin(a) * 0.075, 0.03, 0)), k1 = p.clone().addScaledVector(d, t * 0.55), k2 = p.clone().addScaledVector(d, t).add(V(sin(a) * -0.05, 0.07, 0));
    sauva(o, p, k1, 0.019, 0.013); sauva(o, k1, k2, 0.013, 0.002);
    for (const e of [-1, 1]) sauva(o, k1, k1.clone().add(V(e * 0.09 + d.x * 0.06, 0.13 + 0.05 * hash(i * 3 + e), 0.03 * e)), 0.009, 0.001);
  }
  savy(KAARNA);
  // naavaparta: kapeita, eripituisia suortuvia kolmessa kerroksessa, keskeltä pisin
  for (let i = 0; i < 42; i++) { const x = (hash(i + 5) - 0.5) * 0.15, k = i % 3, l = (0.62 - 0.12 * k) * (1 - abs(x) * 7.5) * (0.65 + hash(i + 70) * 0.5) + 0.05, a = V(h.x + x, h.y + 0.035 - abs(x) * 0.25, h.z + 0.075 + n + 0.012 * k); const b = a.clone().add(V(x * 0.9 + (hash(i) - 0.5) * 0.05, -l * 0.5, 0.055 + n * 0.4)); sauva(o, a, b, 0.014, 0.009, 0.1, 0.4); sauva(o, b, b.clone().add(V((hash(i + 9) - 0.5) * 0.08, -l * 0.5, 0.02)), 0.009, 0.001, 0.4, 1); }
  savy(NAAVA);
  // viitta: havukerrokset hartioilta maahan, kuusen tapaan alhaalta leveämpi
  const R = 10; for (let r = 0; r < R; r++) {
    const v = r / (R - 1), y = 1.56 - 1.28 * v, sade = 0.09 + 0.2 * v ** 0.8, m = 13 + r;
    for (let i = 0; i < m; i++) { const a = (i + (r & 1) * 0.5 + hash(r * 31 + i) * 0.4) / m * 2 * PI, u = V(sin(a), 0, cos(a) * 0.85); havu(o, V(u.x * (sade + (r < 3 ? 0.09 - 0.02 * r : 0)), y, u.z * sade - 0.02), u, 0.3 + 0.13 * hash(r * 7 + i * 3) + 0.1 * v, 0.085, 0.75, r * 40 + i); }
  }
  // käsivarsien oksat ja naava
  for (const p of ['r', 'l']) { const a = o.kohta('upperarm_' + p), b = o.kohta('lowerarm_' + p), c = o.kohta('hand_' + p), e = p === 'r' ? -1 : 1;
    for (let i = 0; i < 34; i++) { const u = (i + 0.5) / 34 * 2, q = u < 1 ? a.clone().lerp(b, u) : b.clone().lerp(c, u - 1), z = [1, -1, 0.35, -0.35][i & 3], q2 = q.clone().add(V(0, 0.035, z * 0.03)); havu(o, q2, V(e * 0.45, 0, z * 0.8).normalize(), 0.24 + 0.14 * hash(i + (e > 0 ? 60 : 20)) - 0.05 * u, 0.06, 0.95, i * 5 + e); }
    for (let i = 0; i < 4; i++) { const d = V(e * (0.5 + 0.2 * i), puu ? 0.35 - 0.2 * i : -0.6, 0.3 * (i - 1.5)).normalize(); sauva(o, c, c.clone().addScaledVector(d, puu ? 0.3 - 0.03 * i : 0.17), 0.012, 0.002); } }
  savy(HAVU);
  for (const e of [-1, 1]) { const c = h.clone().add(V(e * 0.034, 0.075 - n * 0.5, 0.108 + n)), r = 0.0135; for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kolmio(o, c.clone().add(V(x * r, 0, 0)), c.clone().add(V(0, y * r * 0.7, 0)), c.clone().add(V(0, 0, r)), [0, 0, 0]); }
  savy(SILMA); o.S = S; return o;
}

export function tapionHahmo() {
  const a = tee(true), b = tee(false), g = new THREE.BufferGeometry(), at = (n, L, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(L, k)); at('position', a.P, 3); at('toinen', b.P, 3); at('loysa', a.L, 1); at('savy', a.S, 1);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { siirto: { value: 0 }, aika: { value: 0 }, nakyy: { value: 0 }, silma: { value: 0 }, valo: { value: V(0, 0, 0) }, hehku: { value: 0 }, yla: { value: new THREE.Color() }, usva: { value: new THREE.Color() }, usvaa: { value: 0 } }, side: THREE.DoubleSide, fog: false,
    vertexShader: `attribute vec3 toinen; attribute float loysa, savy; uniform float siirto, aika; varying vec3 vW, vP; varying float vS, vL;
      void main() { vec3 p = mix(position, toinen, siirto); p.x += loysa * (0.02 * sin(aika * 0.9 + p.y * 3.0) + 0.012 * sin(aika * 2.1 + p.y * 9.0 + p.z * 6.0)); p.z += loysa * 0.015 * sin(aika * 1.3 + p.x * 7.0);
        vP = position; vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vS = savy; vL = loysa; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 valo, yla, usva; uniform float nakyy, silma, hehku, usvaa; varying vec3 vW, vP; varying float vS, vL;
      float b2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); } float b4(vec2 a) { return b2(0.5 * a) * 0.25 + b2(a); }
      void main() {
        if (nakyy <= b4(gl_FragCoord.xy) + 0.03) discard;
        if (vS > 2.5) { if (silma < 0.02) discard; gl_FragColor = vec4(vec3(1.0, 0.72, 0.3) * 2.6 * silma, 1.0); return; }
        vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), d = valo - vW; float r = length(d);
        vec3 c = vS < 0.5 ? vec3(0.115, 0.085, 0.062) * (fract(vP.y * 9.0 + sin(vP.x * 40.0 + vP.z * 31.0) * 0.5) < 0.3 ? 0.55 : 1.0) : vS < 1.5 ? mix(vec3(0.045, 0.10, 0.05), vec3(0.10, 0.20, 0.085), vL) : mix(vec3(0.11, 0.135, 0.095), vec3(0.2, 0.24, 0.175), vL);
        vec3 l = yla * (0.55 + 0.45 * n.y) + vec3(1.0, 0.5, 0.22) * hehku * (0.25 + 0.75 * max(0.0, dot(n, d / r))) * 60.0 / (r * r + 60.0);
        gl_FragColor = vec4(mix(c * l, usva, usvaa), 1.0); }`,
  }));
  m.frustumCulled = false; m.castShadow = false; return m;
}
