// Palava turkki (ohje 309): sama malli piirretään päällekkäisinä kuorina, jotka nousevat pinnasta ylöspäin ja joita nouseva
// kohina syö sitä enemmän, mitä ylempänä kuori on. Tuli noudattaa siis olennon muotoa ja luurankoa eikä koostu irrallisista
// liekeistä. Kaikki kuoret ovat yksi piirtokutsu (instanssit samasta geometriasta).
import * as THREE from 'three';
import { flameTime, fireNoise, NOISE4 } from './flame.js';

const N = 14;
const NOISE = NOISE4 + '\n  float noise(vec3 p) { return n4(p).x; }';
const VERT = /* glsl */`
  #include <common>
  #include <skinning_pars_vertex>
  uniform vec3 uPos, uLag;
  uniform float uH, uTime, uSeed;
  varying vec3 vP;
  varying float vK;
  ${NOISE}
  void main() {
    vec3 transformed = position, objectNormal = normal;
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    vK = float(gl_InstanceID) / float(${N - 1});
    vec4 w = modelMatrix * vec4(transformed, 1.0);
    vec3 n = normalize(mat3(modelMatrix) * objectNormal);
    // selästä liekit nousevat korkealle, vatsasta ja jaloista vain hieman; kärjet jäävät jälkeen juostessa
    float up = uH * (0.3 + 0.7 * smoothstep(-0.3, 0.7, n.y));
    // kielekkeet: korkeus vaihtelee paikan ja ajan mukaan
    vec3 b = (w.xyz - uPos) / uH;
    float tongue = noise(vec3(b.xz * 1.5, uSeed + uTime * 2.6));
    up *= 0.35 + 1.9 * tongue * tongue;
    w.xz += (vec2(noise(vec3(b.zx * 1.2, uTime * 1.7)), noise(vec3(b.xz * 1.2, uTime * 1.4 + 9.0))) - 0.5) * uH * 0.5 * vK * vK;
    w.xyz += n * (0.012 + uH * (0.05 + 0.2 * vK * (1.0 - vK))) + vec3(0.0, up * vK, 0.0) + uLag * (vK * vK * uH);
    vP = (w.xyz - uPos) / uH;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const FRAG = /* glsl */`
  uniform float uTime, uSeed, uK, uBright;
  varying vec3 vP;
  varying float vK;
  ${NOISE}
  void main() {
    float t = uTime + uSeed;
    vec3 q = vec3(vP.x, vP.y * 0.55 - t * 1.9, vP.z);
    float n = noise(q * 2.6 + uSeed) * 0.62 + noise(q * vec3(5.6, 4.2, 5.6) - uSeed) * 0.38;
    float patches = noise(vec3(vP.xz * 1.3, uSeed + t * 0.25)) * 0.34;                 // palaa läiskinä, välistä näkyy turkki
    float heat = n + 0.14 - patches - vK * 0.5 - (1.0 - uK) * 0.8;
    float a = smoothstep(0.22, 0.34, heat);
    if (a < 0.02) discard;
    float c = clamp((heat - 0.22) * 2.6 + 0.25 * (1.0 - vK), 0.0, 1.0);
    vec3 col = mix(vec3(0.75, 0.09, 0.01), vec3(1.0, 0.3, 0.025), smoothstep(0.0, 0.45, c));
    col = mix(col, vec3(1.0, 0.58, 0.12), smoothstep(0.5, 1.0, c));
    a *= 0.1 + 0.22 * smoothstep(0.0, 0.35, vK) * (1.0 - 0.35 * vK);          // pinnassa ohut: turkki näkyy läpi
    gl_FragColor = vec4(pow(col, vec3(1.8)) * a * uBright, a * 0.7);
    #include <colorspace_fragment>
  }`;

export class PaloKuori {
  // group = olennon malli, h = liekkien korkeus (m)
  constructor(group, h) {
    this.meshes = []; this.prev = null; this.lag = new THREE.Vector3();
    this.u = { uNoise: fireNoise, uTime: flameTime, uSeed: { value: Math.random() * 40 }, uK: { value: 0 }, uH: { value: h }, uBright: { value: 1 }, uPos: { value: new THREE.Vector3() }, uLag: { value: this.lag } };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false });
    const src = [];
    group.traverse((o) => { if (o.isMesh && o.visible && o.geometry.attributes.normal && o.geometry.attributes.position.count > 60) src.push(o); });
    for (const o of src) {
      const g = new THREE.InstancedBufferGeometry(); g.instanceCount = N;
      g.index = o.geometry.index; for (const k in o.geometry.attributes) g.setAttribute(k, o.geometry.attributes[k]);
      let m;
      if (o.isSkinnedMesh) { m = new THREE.SkinnedMesh(g, this.mat); m.bindMode = o.bindMode; m.bind(o.skeleton, o.bindMatrix); } else m = new THREE.Mesh(g, this.mat);
      m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale);
      m.frustumCulled = false; m.renderOrder = 3; m.name = 'liekki'; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e3);
      o.parent.add(m); this.meshes.push(m);
    }
  }

  set visible(v) { for (const m of this.meshes) m.visible = v; }
  update(dt, pos, k) {
    if (this.prev && dt > 0) {
      const e = 1 - Math.exp(-dt * 7), c = (v) => Math.max(-1.1, Math.min(1.1, -v * 0.16));
      this.lag.x += (c((pos.x - this.prev.x) / dt) - this.lag.x) * e; this.lag.z += (c((pos.z - this.prev.z) / dt) - this.lag.z) * e;
    }
    (this.prev ||= new THREE.Vector3()).copy(pos); this.u.uPos.value.copy(pos); this.u.uK.value = k;
  }
  // geometrian taulukot ovat mallin omia: vain kuoren materiaali vapautetaan
  dispose() { for (const m of this.meshes) m.parent?.remove(m); this.mat.dispose(); }
}
