// Realistinen liekki kaikkiin tulisiin (soihtu, nuotio). Kipinät ja savu pysyvät pikselimäisinä hiukkasina.
//
// Liekki on kolmiulotteinen: varjostin kulkee pienen laatikon läpi ja kerää hehkua kohinasta, joka nousee ja repeilee
// (ei tasoja, jotka näyttävät litteiltä sivusta tai ylhäältä). Väri kulkee tyven sinertävästä hehkusta keltaiseen ytimeen,
// oranssiin ja punaisiin kärkiin. Käytössä nuotiossa ja soihdussa; palavan olennon turkki on palokuori.js.
//
// Fysiikka (stepFlame, ajetaan jokaiselle liekille ennen piirtoa): liekin keskikohta ja kärki ovat jousi-massa-
// pisteitä, jotka hakeutuvat ilmavirran suuntaan. Ilmavirta = tuuli (windState) miinus liekin tyven oma nopeus,
// joten juostessa liekki jää jälkeen, heilautuksessa se viipottaa ja pysähtyessä heilahtaa yli ja tasaantuu.
// Pystykiihtyvyys muuttaa nostetta: hypyn ponnistuksessa liekki venyy ohueksi, pudotessa (painottomuus) se
// lyhenee ja levenee. Nopeus ja puuskat lisäävät pyörteisyyttä (repeily ja lepatus kiihtyvät).
import * as THREE from 'three';
import { windState } from './materials.js';

export const flameTime = { value: 0 };   // main.js kasvattaa joka ruudussa

// Kohinakuutio: 32^3 satunnaisarvoa, jotka näytönohjain pehmentää. Yksi luku vastaa neljää kohinakenttää, joten tuli on halpa.
export const fireNoise = (() => {
  const n = 32, d = new Uint8Array(n * n * n * 4); let s = 1234567;
  for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; d[i] = s >>> 23 & 255; }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.needsUpdate = true; return { value: t };
})();
// n4(p): neljä kohinaa 0-1, solun koko 1
export const NOISE4 = /* glsl */`
  precision highp sampler3D;
  uniform sampler3D uNoise;
  vec4 n4(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return textureLod(uNoise, (i + f + 0.5) / 32.0, 0.0); }`;

// Tilavuusliekki: laatikon sisällä kuljetaan katseen suuntaan ja kerätään hehkua. Liekki on leveä tyveltä, kapenee ja
// repeilee ylhäällä irtoaviksi kielekkeiksi. Laatikko ei kierry mallin mukana: liekki nousee aina ylöspäin.
const VERT = /* glsl */`
  uniform float uStretch;
  uniform vec3 uTip, uSize;
  varying vec3 vW;
  varying vec3 vC;      // tyvi maailmassa
  varying vec2 vS;      // säde ja korkeus maailmassa
  void main() {
    vC = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    float s = length(modelMatrix[0].xyz);
    vS = vec2(uSize.x, uSize.y * uStretch) * s;
    float lean = length(uTip.xz) * vS.y;
    vW = vC + vec3(position.x * (vS.x * 2.4 + lean), (position.y * 1.3 - 0.08) * vS.y, position.z * (vS.x * 2.4 + lean));
    gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
  }`;

const FRAG = /* glsl */`
  uniform float uSeed, uBright, uPhase, uTurb;
  uniform vec3 uMid, uTip;
  uniform mat4 projectionMatrix;
  varying vec3 vW;
  varying vec3 vC;
  varying vec2 vS;
  ${NOISE4}
  // hehku pisteessä p (metreinä tyvestä): 0 = ei liekkiä
  float heat;            // paikallinen kuumuusvaihtelu: juovat liekin sisällä
  float fire(vec3 p) {
    float h = p.y / vS.y;
    if (h < -0.02 || h > 1.2) return 0.0;
    float k = clamp(h, 0.0, 1.2);
    p.xz -= ((2.0 * k * (1.0 - min(k, 1.0))) * uMid.xz + k * k * uTip.xz) * vS.y;      // tuuli ja oma liike taivuttavat
    vec2 q = p.xz / vS.x;
    if (dot(q, q) > 3.6) return 0.0;
    float rise = p.y / vS.x;
    vec4 a = n4(vec3(q.x * 1.25, rise * 0.46 - uPhase * 1.9, q.y * 1.25) + uSeed);          // isot pyörteet
    q += (a.xy - 0.5) * (0.35 + 1.9 * smoothstep(0.05, 0.85, h)) * (1.0 + 0.5 * uTurb);
    vec4 b = n4(vec3(q.x * 3.1, rise * 0.85 - uPhase * 3.4, q.y * 3.1) + uSeed * 1.7);    // pienet kielekkeet
    float body = (0.6 + 1.1 * k * (0.35 - k)) * (1.0 - smoothstep(0.12, 1.1, k));       // vartalo: pullistuu alhaalla, kapenee ylös
    float n = a.z * 0.55 + b.z * 0.45;
    heat = b.w * 0.65 + a.w * 0.35;
    float d = body * 1.5 - length(q) + (n - 0.5) * (1.0 + 2.3 * k) - k * 0.1;
    return clamp(d * 2.6, 0.0, 1.0) * smoothstep(-0.02, 0.07, h) * (1.0 - smoothstep(0.95, 1.2, h));
  }
  void main() {
    vec3 ro = isOrthographic ? vW - 10.0 * -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]) : cameraPosition;
    vec3 rd = normalize(vW - ro);
    // laatikon läpikulku
    float lean = length(uTip.xz) * vS.y, w = (vS.x * 2.4 + lean) * 0.5;
    vec3 lo = vC + vec3(-w, -0.08 * vS.y, -w), hi = vC + vec3(w, 1.22 * vS.y, w);
    vec3 t0 = (lo - ro) / rd, t1 = (hi - ro) / rd, tn = min(t0, t1), tf = max(t0, t1);
    float ta = max(max(tn.x, tn.y), max(tn.z, 0.02)), tb = min(tf.x, min(tf.y, tf.z));
    if (tb <= ta) discard;
    const int N = 22;
    float dt = (tb - ta) / float(N), dn = dt / vS.x;
    float t = ta + dt * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    vec3 col = vec3(0.0); float A = 0.0, td = 0.0;
    for (int i = 0; i < N; i++) {
      vec3 p = ro + rd * t - vC;
      float d = fire(p);
      if (d > 0.005) {
        float h = clamp(p.y / vS.y, 0.0, 1.0);
        float T = d * (1.2 - 0.6 * h) * (0.35 + 1.15 * smoothstep(0.25, 0.75, heat));                                   // kuumin alhaalla keskellä
        vec3 c = mix(vec3(0.55, 0.045, 0.004), vec3(1.0, 0.24, 0.02), smoothstep(0.02, 0.32, T));
        c = mix(c, vec3(1.0, 0.56, 0.11), smoothstep(0.3, 0.72, T));
        c = mix(c, vec3(1.0, 0.8, 0.36), smoothstep(0.7, 1.05, T));
        c = mix(c, vec3(0.16, 0.26, 0.9), (1.0 - smoothstep(0.0, 0.1, h)) * 0.4 * (1.0 - T));   // sininen tyvi
        float a = 1.0 - exp(-d * dn * (1.2 + 2.6 * smoothstep(0.2, 0.75, heat)));
        col += c * a * (1.0 - A); td += t * a * (1.0 - A); A += a * (1.0 - A);
        if (A > 0.97) break;
      }
      t += dt;
    }
    if (A < 0.015) discard;
    vec4 clip = projectionMatrix * viewMatrix * vec4(ro + rd * (td / A), 1.0);
    gl_FragDepth = clamp(clip.z / clip.w * 0.5 + 0.5, 0.0, 1.0);             // edessä olevat halot peittävät liekin oikein
    gl_FragColor = vec4(pow(col, vec3(2.2)) * uBright, A * 0.7);             // värit valittu näytön arvoina, piirto lineaarisena
    #include <colorspace_fragment>
  }`;

// ---------- Fysiikka ----------
const WIND_SPEED = 4.0;                       // täysi tuuli (windState.z = 1) metreinä sekunnissa
const _p = new THREE.Vector3(), _air = new THREE.Vector3();
function stepFlame(mesh) {
  const S = mesh.userData.sim, U = mesh.material.uniforms;
  const now = flameTime.value, dt = now - S.t;
  mesh.getWorldPosition(_p);
  if (S.t < 0 || dt > 0.4 || _p.distanceToSquared(S.prev) > 4) { S.prev.copy(_p); S.vel.set(0, 0, 0); S.t = now; return; }   // alku tai siirto: ei nykäystä
  if (dt <= 0) return;                                            // sama kuva piirretään toiseen kertaan
  S.t = now;
  // tyven nopeus (pehmennetty) ja pystykiihtyvyys (vahvemmin pehmennetty: kävelyn keinunta ei saa liekkiä nykimään)
  const k = 1 - Math.exp(-dt * 20);
  const nvx = (_p.x - S.prev.x) / dt, nvy = (_p.y - S.prev.y) / dt, nvz = (_p.z - S.prev.z) / dt;
  const vy0 = S.vel.y;
  S.vel.x += (nvx - S.vel.x) * k; S.vel.y += (nvy - S.vel.y) * k; S.vel.z += (nvz - S.vel.z) * k;
  S.ay += ((S.vel.y - vy0) / dt - S.ay) * (1 - Math.exp(-dt * 8));
  S.prev.copy(_p);
  // ilmavirta liekin suhteen: tuuli (puuskat mukana) miinus oma liike
  const w = windState.value, ws = w.z * WIND_SPEED * (1 + 0.25 * Math.sin(now * 1.7 + S.seed) * Math.sin(now * 0.63));
  _air.set(w.x * ws - S.vel.x, -S.vel.y * 0.35, w.y * ws - S.vel.z);
  const sp = _air.length();
  // tavoitekaarto: ilmavirran mukaan, kyllästyy pehmeästi (kova viima ei käännä liekkiä vaakaan)
  const tb = Math.tanh(sp * 0.2) / Math.max(sp, 1e-4) * 1.25, mb = tb * 0.45;
  const g = Math.max(0, 9.8 + THREE.MathUtils.clamp(S.ay, -9.8, 25));
  const target = THREE.MathUtils.clamp(Math.sqrt(g / 9.8), 0.45, 1.5);
  // jouset alivaiheina (vakaat myös hitaalla ruudunpäivityksellä): kärki löysempi ja heiluvampi kuin keskikohta
  const n = Math.ceil(dt / (1 / 120)), h = dt / n;
  for (let i = 0; i < n; i++) {
    S.mv.x += ((_air.x * mb - S.mid.x) * 160 - S.mv.x * 13) * h; S.mv.z += ((_air.z * mb - S.mid.z) * 160 - S.mv.z * 13) * h;
    S.mid.x += S.mv.x * h; S.mid.z += S.mv.z * h;
    S.tv.x += ((_air.x * tb - S.tip.x) * 55 - S.tv.x * 5.5) * h; S.tv.z += ((_air.z * tb - S.tip.z) * 55 - S.tv.z * 5.5) * h;
    S.tip.x += S.tv.x * h; S.tip.z += S.tv.z * h;
    S.sv += ((target - S.st) * 90 - S.sv * 9) * h; S.st = THREE.MathUtils.clamp(S.st + S.sv * h, 0.35, 1.7);
  }
  U.uMid.value.copy(S.mid); U.uTip.value.copy(S.tip);
  U.uStretch.value = S.st;
  U.uTurb.value += (Math.min(1, sp / 6 + Math.abs(S.st - 1) * 0.8) - U.uTurb.value) * (1 - Math.exp(-dt * 6));
  U.uPhase.value = (U.uPhase.value + dt * (1 + U.uTurb.value * 1.5)) % 5000;
}

const BOX = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
// Liekki leveydeltään w ja korkeudeltaan h; tyvi mallin origossa. seed erottaa liekit toisistaan.
export function makeFlame(w, h, { seed = Math.random() * 50, bright = 1.4 } = {}) {
  const m = new THREE.Mesh(BOX, flameMaterial(seed, bright, w, h));
  m.frustumCulled = false; m.renderOrder = 3; m.name = 'liekki';
  resetFlame(m, seed);
  m.onBeforeRender = () => stepFlame(m);
  return m;
}
export function flameMaterial(seed, bright, w, h) {
  return new THREE.ShaderMaterial({
    uniforms: { uNoise: fireNoise, uSize: { value: new THREE.Vector3(w * 0.36, h, 0) }, uSeed: { value: seed }, uBright: { value: bright }, uStretch: { value: 1 }, uTurb: { value: 0 }, uPhase: { value: seed },
      uMid: { value: new THREE.Vector3() }, uTip: { value: new THREE.Vector3() } },
    vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.BackSide, toneMapped: false,
  });
}
// Kloonatulle liekille (soihtu kädessä) oma materiaali ja oma fysiikkatila
export function resetFlame(m, seed = Math.random() * 50) {
  if (m.userData.sim) { const U = m.material.uniforms; m.material = flameMaterial(seed, U.uBright.value, U.uSize.value.x / 0.36, U.uSize.value.y); }
  m.userData = { sim: { t: -1, seed, prev: new THREE.Vector3(), vel: new THREE.Vector3(), ay: 0,
    mid: new THREE.Vector3(), mv: new THREE.Vector3(), tip: new THREE.Vector3(), tv: new THREE.Vector3(), st: 1, sv: 0 } };
  m.onBeforeRender = () => stepFlame(m);
}
