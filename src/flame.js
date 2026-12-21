// Realistinen liekki kaikkiin tulisiin (soihtu, nuotio). Kipinät ja savu pysyvät pikselimäisinä hiukkasina.
//
// Liekki on kameraa kohti kääntyvä tasoliekki (taivutus maailman koordinaateissa). Varjostin piirtää
// kyynelen muotoisen liekin, jonka sisällä kaksi nousevaa kohinakenttää repii reunat lepattaviksi kielekkeiksi.
// Väri kulkee tyven sinertävästä hehkusta keltaiseen ytimeen, oranssiin ja punaiseen reunaan.
//
// Fysiikka (stepFlame, ajetaan jokaiselle liekille ennen piirtoa): liekin keskikohta ja kärki ovat jousi-massa-
// pisteitä, jotka hakeutuvat ilmavirran suuntaan. Ilmavirta = tuuli (windState) miinus liekin tyven oma nopeus,
// joten juostessa liekki jää jälkeen, heilautuksessa se viipottaa ja pysähtyessä heilahtaa yli ja tasaantuu.
// Pystykiihtyvyys muuttaa nostetta: hypyn ponnistuksessa liekki venyy ohueksi, pudotessa (painottomuus) se
// lyhenee ja levenee. Nopeus ja puuskat lisäävät pyörteisyyttä (repeily ja lepatus kiihtyvät).
import * as THREE from 'three';
import { windState } from './materials.js';

export const flameTime = { value: 0 };   // main.js kasvattaa joka ruudussa

const VERT = /* glsl */`
  uniform float uTime, uSeed, uStretch, uTurb;
  uniform vec3 uMid, uTip;
  varying vec2 vUv;
  varying float vTurb;
  void main() {
    vTurb = uTurb;
    vUv = uv;
    vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    float sx = length(modelMatrix[0].xyz), sy = length(modelMatrix[1].xyz);
    // kameran oikea ja ylös -suunta maailmassa: taso on aina kohtisuorassa katsetta vastaan (ennen se kääntyi vain
    // pystyakselin ympäri ja katosi näkyvistä, kun liekkiä katsottiin ylhäältä)
    vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    float h = uv.y;
    float t = uTime + uSeed;
    float sway = (sin(t * 2.3) * 0.06 + sin(t * 5.7) * 0.035 + sin(t * 11.0) * 0.015) * (1.0 + 2.0 * uTurb);
    float H = position.y / max(h, 1e-3) * sy;                     // liekin korkeus maailmassa
    vec3 bend = (2.0 * h * (1.0 - h)) * uMid + (h * h) * uTip;   // toisen asteen käyrä: tyvi paikallaan, keskikohta ja kärki jousina
    vec3 p = c + r * position.x * sx / sqrt(uStretch) + u * (position.y * sy * uStretch) + (bend + r * sway * h * h) * H;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }`;

const FRAG = /* glsl */`
  uniform float uTime, uSeed, uBright, uPhase;
  varying vec2 vUv;
  varying float vTurb;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 1.7; a *= 0.5; } return v; }
  void main() {
    vec2 uv = vUv;
    // uPhase kertyy CPU:lla (nopeus kasvaa pyörteisyyden mukana); ennen t * sp hyppäsi koko kuluneen ajan verran,
    // kun pyörteisyys muuttui, ja liekki lepatti hulluna
    float n = fbm(vec2(uv.x * 3.2 + uSeed, uv.y * 2.0 - uPhase * 2.4));
    float n2 = fbm(vec2(uv.x * 7.0 - uSeed, uv.y * 4.5 - uPhase * 4.2) + 7.3);
    float x = (uv.x - 0.5) + (n - 0.5) * (0.4 + 0.35 * vTurb) * uv.y;
    float width = 0.42 * pow(1.0 - uv.y, 0.8) * smoothstep(0.0, 0.22, uv.y + 0.06);
    float d = abs(x) / max(width, 1e-3);
    float inten = 1.0 - d + (n2 - 0.5) * (0.7 + 0.5 * vTurb) * uv.y - uv.y * (0.3 + 0.25 * vTurb);
    inten = clamp(inten, 0.0, 1.0) * smoothstep(0.0, 0.05, uv.y);
    if (inten < 0.02) discard;
    vec3 col = mix(vec3(0.75, 0.12, 0.02), vec3(1.0, 0.45, 0.08), smoothstep(0.05, 0.4, inten));
    col = mix(col, vec3(1.0, 0.72, 0.28), smoothstep(0.4, 0.8, inten));
    col = mix(col, vec3(1.0, 0.88, 0.58), smoothstep(0.88, 1.0, inten) * (1.0 - uv.y) * 0.7);
    col = mix(col, vec3(0.25, 0.4, 1.0), (1.0 - smoothstep(0.0, 0.14, uv.y)) * 0.45 * smoothstep(0.3, 0.8, inten));   // sininen tyvi
    float a = smoothstep(0.0, 0.3, inten);
    gl_FragColor = vec4(col * a * uBright, a * 0.55);   // osittain peittävä: näkyy myös kirkasta taivasta vasten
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

// Liekki leveydeltään w ja korkeudeltaan h; tyvi mallin origossa. seed erottaa liekit toisistaan.
export function makeFlame(w, h, { seed = Math.random() * 50, bright = 1.4 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 1, 8).translate(0, h / 2, 0), flameMaterial(seed, bright));
  m.frustumCulled = false; m.renderOrder = 3; m.name = 'liekki';
  resetFlame(m, seed);
  m.onBeforeRender = () => stepFlame(m);
  return m;
}
export function flameMaterial(seed, bright) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: flameTime, uSeed: { value: seed }, uBright: { value: bright }, uStretch: { value: 1 }, uTurb: { value: 0 }, uPhase: { value: seed },
      uMid: { value: new THREE.Vector3() }, uTip: { value: new THREE.Vector3() } },
    vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, toneMapped: false,
  });
}
// Kloonatulle liekille (soihtu kädessä) oma materiaali ja oma fysiikkatila
export function resetFlame(m, seed = Math.random() * 50) {
  if (m.userData.sim) m.material = flameMaterial(seed, m.material.uniforms.uBright.value);
  m.userData = { sim: { t: -1, seed, prev: new THREE.Vector3(), vel: new THREE.Vector3(), ay: 0,
    mid: new THREE.Vector3(), mv: new THREE.Vector3(), tip: new THREE.Vector3(), tv: new THREE.Vector3(), st: 1, sv: 0 } };
  m.onBeforeRender = () => stepFlame(m);
}
