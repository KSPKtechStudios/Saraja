// Päävalikon elävä tausta. Kuva on otettu pelin sisältä kerroksina (tools/menukuvat): maisema, hahmot, tulen valo, syvyys ja taivas.
// Syvyyskartan avulla valikon kamera liikkuu kuvan sisällä: lähellä oleva siirtyy enemmän kuin kaukainen. Hahmot ovat omia tasojaan
// samassa kolmiulotteisessa tilassa, ja niiden takana on oikea maisema. Vesi, tuuli, pilvet, tähdet, sade ja tulen valo elävät
// varjostimessa. Liekit, savu ja kipinät ovat pelin omia.
import * as THREE from 'three';
import { makeFlame } from '../flame.js';
import { Smoke } from '../smoke.js';
import { Particles } from '../particles.js';
import { SkyBirds } from '../birds.js';

const VS = 'varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const YHTEISET = /* glsl */`
  uniform vec2 uPuoli; uniform float uAika, uValo, uSade, uSalama, uLod;
  float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec3 sade(vec2 s, float k, float nop, float voima){   // yksi pisarakerros
    vec2 q = vec2(s.x * uPuoli.x / uPuoli.y + s.y * 0.07, s.y) * k, c = vec2(floor(q.x * 9.0), 0.0); float h = hash(c + k);
    float y = q.y * 0.55 + uAika * nop * (0.85 + 0.3 * h) + h * 17.0, r = hash(vec2(c.x, floor(y)) + k * 3.1);
    float x = abs(fract(q.x * 9.0) - 0.15 - r * 0.7), f = fract(y);
    return vec3(0.62, 0.7, 0.85) * step(0.45, r) * smoothstep(0.022 * k, 0.0, x) * smoothstep(0.0, 0.05, f) * smoothstep(0.3, 0.05, f) * voima;
  }
  vec3 sateessa(vec3 c, vec2 s){ return uSade > 0.0 ? c + (sade(s, 1.0, 1.5, 0.16) + sade(s, 1.9, 1.9, 0.12) + sade(s, 3.4, 2.3, 0.07)) * uSade * (0.55 + 1.2 * uSalama) : c; }
  vec3 salamassa(vec3 c, vec3 s){ return 1.0 - (1.0 - min(c, 1.0)) * (1.0 - min(s * uSalama * (1.0 + 2.5 * s * s), 1.0)); }   // ydin pysyy valkoisena pisimpään
`;
const KUVA_FS = YHTEISET + /* glsl */`
  uniform sampler2D uKuva, uTuli, uSyv, uPilvi, uIsku;
  uniform vec2 uTan, uKesk, uTuulenSuunta; uniform vec3 uT, uKiekko; uniform mat4 uKam;
  uniform float uDmax, uDhi, uPolvi, uVesi, uAallot, uHuojunta, uPilvet, uRevon, uTuike, uPikseli;
  varying vec2 v;
  vec2 uvT(vec2 t){ return t / uTan * 0.5 + 0.5; }
  // etäisyyden käänteisluku; aivan lähellä oleva maa siirtyy hillitymmin
  float lahi(vec2 t){ float r = textureLod(uSyv, uvT(t), 0.0).r; r *= r * uDmax; return r < uPolvi ? r : uPolvi + (r - uPolvi) * 0.3; }
  vec2 kohta(vec2 t, float d){ return t * (1.0 - uT.z * d) + uT.xy * d; }
  vec3 pilvi(vec2 u, float puoli){ return textureLod(uPilvi, vec2(clamp(u.x, 0.002, 0.998) * 0.5 + puoli, u.y), 0.0).rgb; }
  vec3 kohina(vec2 p){   // arvo ja kaltevuus
    vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
    float a = hash(i), b = hash(i + vec2(1.0, 0.0)), c = hash(i + vec2(0.0, 1.0)), d = hash(i + 1.0);
    return vec3(a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y, du * (vec2(b - a, c - a) + (a - b - c + d) * u.yx));
  }
  // samat aallot kuin pelin järvessä (post.js)
  vec2 aalto(vec2 p, float jalki){
    vec2 g = vec2(0.0); float L = 3.4;
    for (int i = 0; i < 5; i++) {
      float fi = float(i), a = (mod(fi, 2.0) < 0.5 ? 1.0 : -1.0) * (0.22 + fi * 0.09), ca = cos(a), sa = sin(a);
      vec2 d = vec2(uTuulenSuunta.x * ca - uTuulenSuunta.y * sa, uTuulenSuunta.x * sa + uTuulenSuunta.y * ca), e = vec2(-d.y, d.x);
      vec3 n = kohina(vec2((dot(p, d) - uAika * sqrt(1.56 * L) * 0.5) * 2.0 / L, dot(p, e) * 0.85 / L) + fi * 19.7);
      g += (d * n.y + e * n.z * 0.425) * 0.062 * uAallot * (1.0 - fi * 0.07) * (1.0 - smoothstep(0.16, 0.5, jalki / L));
      L *= 0.56;
    }
    return g;
  }
  void main(){
    vec2 t1 = uKesk + v * uPuoli;
    // tuuli: pehmeä kenttä heiluttaa vain kasveja (kartan b), puuska kulkee kuvan poikki
    float hu = textureLod(uSyv, uvT(t1), 0.0).b;
    if (hu > 0.02) {
      vec2 p = t1 * 7.0; float puuska = 0.45 + 0.55 * kohina(vec2(t1.x * 1.6 - uAika * 0.22, uAika * 0.05)).x;
      t1 += vec2(sin(uAika * 1.25 + p.x * 1.7 + p.y) + 0.6 * sin(uAika * 2.3 + p.x * 4.3 - p.y * 2.0) + 0.3 * sin(uAika * 4.7 + p.x * 13.0), 0.18 * sin(uAika * 1.9 + p.x * 5.0)) * hu * puuska * uHuojunta;
    }
    // syvyys: kuljetaan läheltä kauas, kunnes säde osuu kuvan pintaan
    float d = 0.0, ed = uDhi; vec2 t0 = t1;
    if (dot(uT, uT) > 1e-9) {
      const int N = 22;
      for (int i = 1; i <= N; i++) {
        d = uDhi * (1.0 - float(i) / float(N));
        if (lahi(kohta(t1, d)) >= d) {
          float a = d, b = ed; for (int j = 0; j < 6; j++) { float m = (a + b) * 0.5; if (lahi(kohta(t1, m)) >= m) a = m; else b = m; }
          // osuma etualan kylkeen: kohta oli kuvassa piilossa, joten viereinen tausta peilataan siihen reunan yli
          if (lahi(kohta(t1, a)) - a > 0.012 + a * 0.06) { b += 0.004; float t = lahi(kohta(t1, b)), p = 2.0 * b - t; a = p > b && lahi(kohta(t1, p)) < t + 0.012 + t * 0.12 ? p : b; }
          d = a; break;
        }
        ed = d;
      }
      t0 = kohta(t1, d);
    }
    vec2 uv = uvT(t0); vec3 kartta = textureLod(uSyv, uv, 0.0).rgb;
    float dk = kartta.r * kartta.r * uDmax; bool vesi = kartta.g > 0.5, taivas = kartta.r < 0.004 && !vesi;
    vec3 col = textureLod(uKuva, uv, uLod).rgb;
    mat3 R = mat3(uKam); vec3 rd = R * vec3(t0, -1.0);   // pituus: 1 metri syvyyttä
    vec2 uvv = uv; float kirkkaus = 1.0;
    if (vesi && rd.y < -1e-4) {
      vec3 P = uKam[3].xyz + rd * ((uVesi - uKam[3].y) / rd.y); float s = length(P - uKam[3].xyz); vec3 kd = rd / length(rd);
      vec2 g = aalto(P.xz, s * uPikseli / max(-kd.y, 0.03) * 0.35); vec3 n = normalize(vec3(-g.x, 1.0, -g.y)), r = reflect(kd, normalize(vec3(-g.x * 0.6, 1.0, -g.y * 0.6)));
      vec3 q = transpose(R) * (P + vec3(r.x, -abs(r.y), r.z) * 40.0 - uKam[3].xyz);   // peilattu kohde kuvassa
      vec2 u2 = uvT(q.xy / -q.z); vec3 k2 = textureLod(uSyv, u2, 0.0).rgb;
      if (k2.g > 0.5) uvv = u2; else { u2 = mix(uv, u2, 0.4); if (textureLod(uSyv, u2, 0.0).g > 0.5) uvv = u2; }
      col = textureLod(uKuva, uvv, uLod).rgb;
      float F0 = 0.02 + 0.8 * pow(1.0 + kd.y, 4.6), F = 0.02 + 0.8 * pow(1.0 - max(dot(n, -kd), 0.0), 4.6); kirkkaus = clamp(mix(1.0, F / F0, 0.55), 0.55, 1.35);
    } else if (taivas) {
      // pilvet ajelehtivat ja revontulet lainehtivat; tähdet, kuu ja aurinko pysyvät paikallaan
      vec3 p0 = pilvi(uv, 0.0), d0 = pilvi(uv, 0.5), d1 = d0, kd = normalize(rd);
      if (uRevon > 0.0) {
        float a = kohina(vec2(uv.x * 7.0 + uAika * 0.06, uAika * 0.045)).x - 0.5, b = kohina(vec2(uv.x * 19.0 - uAika * 0.11, uv.y * 1.5 + uAika * 0.07)).x - 0.5;
        d1 = 0.5 + (pilvi(uv + vec2(a * 0.034 + b * 0.012, a * 0.016), 0.5) - 0.5) * (1.0 + 0.55 * b + 0.3 * a);
      } else if (uPilvet > 0.0 && kd.y > 0.02) {
        vec3 s = vec3(0.0), pt = kd / kd.y;
        for (int k = 0; k < 2; k++) {
          float f = fract(uAika / 48.0 + float(k) * 0.5), w = 1.0 - abs(2.0 * f - 1.0); vec3 q = pt; q.xz -= uTuulenSuunta * (f - 0.5) * uPilvet;
          q = transpose(R) * q; s += pilvi(uvT(q.xy / -q.z), 0.5) * w;
        }
        d1 = mix(d0, s, smoothstep(0.02, 0.12, kd.y));
      }
      vec3 st = max(col - p0, 0.0); float kir = max(st.r, max(st.g, st.b));
      if (uTuike > 0.0 && dot(kd, uKiekko) < 0.97) { float h = hash(floor(uv * vec2(640.0, 360.0))); col -= st * uTuike * smoothstep(0.03, 0.1, kir) * (0.5 + 0.5 * sin(uAika * (0.7 + h * 2.4) + h * 60.0)) * step(0.35, h); }
      col += (d1 - d0);
    }
    col -= textureLod(uTuli, uvv, 0.0).rgb * (1.0 - uValo);
    col = max(col, 0.0) * kirkkaus;
    if (uSalama > 0.0) col = salamassa(col, textureLod(uIsku, uv, 0.0).rgb);
    gl_FragColor = vec4(sateessa(col, v), 1.0);
    // syvyyspuskuriin oikea etäisyys, jotta liekit ja savu jäävät etualan taakse
    float Z = dk > 1e-4 ? max(1.0 / dk - uT.z, 0.11) : 1e6;
    gl_FragDepth = min((KAUKO / (KAUKO - LAHI)) * (1.0 - LAHI / Z), 0.9999999);
  }`;

// Hahmo: taso hahmon läpi. Kuva heijastetaan tasolle alkuperäisen kameran paikasta, joten hahmo kääntyy ja siirtyy oikein.
// uSiirto (m) siirtää vain syvyyttä: väri voittaa jalkojen alla olevan maan, ja syvyyspuskuriin jää hahmon takapinta.
const HAHMO_VS = 'uniform float uSiirto; varying vec3 p; varying vec4 c; void main(){ p = position; vec4 m = viewMatrix * vec4(position, 1.0), e = projectionMatrix * (m + vec4(0.0, 0.0, uSiirto, 0.0)); c = projectionMatrix * m; gl_Position = vec4(c.xy, e.z / e.w * c.w, c.w); }';
const HAHMO_FS = YHTEISET + /* glsl */`
  uniform sampler2D uArkki; uniform mat4 uKam; uniform vec4 uRajat, uVari, uPeitto, uTulessa, uIskussa; varying vec3 p; varying vec4 c;
  void main(){
    vec3 q = transpose(mat3(uKam)) * (p - uKam[3].xyz); vec2 f = (q.xy / -q.z - uRajat.xy) / (uRajat.zw - uRajat.xy);
    float a = smoothstep(0.04, 0.96, textureLod(uArkki, mix(uPeitto.xy, uPeitto.zw, f), uLod).g);
    #ifdef SYVYYS
      if (a < 0.5) discard; gl_FragColor = vec4(0.0);
    #else
      if (a < 0.004) discard;
      vec3 col = textureLod(uArkki, mix(uVari.xy, uVari.zw, f), uLod).rgb;
      if (uTulessa.z > 0.0) col = max(col - textureLod(uArkki, mix(uTulessa.xy, uTulessa.zw, f), 0.0).rgb * (1.0 - uValo), 0.0);
      if (uIskussa.z > 0.0) col = salamassa(col, textureLod(uArkki, mix(uIskussa.xy, uIskussa.zw, f), 0.0).rgb);
      gl_FragColor = vec4(sateessa(col, c.xy / c.w), a);
    #endif
  }`;

// Viimeistely: kuvan vaihto, valikon varjostus ja reunat. Varjostus himmentää kuvaa mutta ei koskaan peitä sitä.
const KOOSTE_FS = /* glsl */`
  uniform sampler2D tA, tB; uniform float uVaihto, uVarjo, uLeveys, uHimmea, uAvaus, uSeloste, uKirkkaus; uniform vec2 uKoko;
  varying vec2 v;
  float L(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
  void main(){
    vec2 q = v * 0.5 + 0.5; vec3 c = textureLod(tA, q, 0.0).rgb;
    if (uVaihto > 0.0) {   // edellinen kuva hämärtyy, ja seuraavasta syttyvät ensin valot
      vec3 b = textureLod(tB, q, 0.0).rgb; float k = smoothstep(0.22, 1.0, uVaihto);
      c = c * (1.0 - smoothstep(0.0, 0.6, uVaihto)) + b * smoothstep(0.0, 1.0, k * 1.9 - 0.9 * (1.0 - sqrt(L(b))));
    }
    if (uAvaus < 1.0) c *= smoothstep(0.0, 1.0, uAvaus * 1.9 - 0.9 * (1.0 - sqrt(L(c))));
    float a = q.x * uKoko.x / uKoko.y;   // ruudun korkeuksina
    float s = (1.0 - smoothstep(0.0, uLeveys, a)) * uVarjo, y = (1.0 - smoothstep(0.0, 0.5, length((vec2(uKoko.x / uKoko.y - a, 1.0 - q.y)) * vec2(0.72, 1.5)))) * uSeloste;
    s = max(s, y * 0.75);
    c /= 1.0 + s * s * 7.0 * max(L(c) - 0.03, 0.0); c *= 1.0 - s * 0.42;   // kirkas kohta painuu enemmän kuin tumma: kuva näkyy tekstin alta, mutta sen vastakohdat tasoittuvat
    c *= 1.0 - uHimmea * 0.42;
    vec2 r = (q - 0.5) * vec2(1.05, 1.15); c *= 1.0 - 0.5 * pow(dot(r, r) * 1.9, 1.6);
    c *= uKirkkaus;
    c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;   // tummat liukuvärit ilman raitoja
    gl_FragColor = vec4(c, 1.0);
  }`;

const LAHI = 0.1, KAUKO = 2500;
const MUSTA = (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; })();
const _t = new THREE.Vector3(), _c = new THREE.Color();
const pehmea = (x) => x * x * (3 - 2 * x), raja = (x, a, b) => Math.min(b, Math.max(a, x));

const lataa = async (src, mip = false) => {
  const im = new Image(); im.src = src; await im.decode();   // purku ei pysäytä piirtoa
  const t = new THREE.Texture(im); t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mip; t.needsUpdate = true; return t;
};
// Pelin hiukkaset ja liekit kirjoittavat lineaarisia värejä, valikko näytön värejä
const naytolle = (m) => {
  const S = 'gl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.0), vec3(0.4545));', f = (s) => s.replace('#include <tonemapping_fragment>', '').replace('#include <fog_fragment>\n  }', `${S}\n  }`).replace('#include <colorspace_fragment>', S);
  if (m.isShaderMaterial) m.fragmentShader = f(m.fragmentShader); else m.onBeforeCompile = (s) => { s.fragmentShader = f(s.fragmentShader); };
  return m;
};
const HEHKU = { vs: 'varying vec2 u; void main(){ u = uv * 2.0 - 1.0; vec4 p = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); p.xy += position.xy * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * p; }',
  fs: 'varying vec2 u; uniform float k; void main(){ float r = max(0.0, 1.0 - length(u)); gl_FragColor = vec4(vec3(1.0, 0.42, 0.12) * r * r * r * k, 1.0); }' };

// Yksi kuva: neliö, jonka varjostin laskee maiseman, ja sen päällä pelin liekit, savu ja kipinät
class Kohtaus {
  constructor(k, tx) {
    const J = k.tiedot, ty = Math.tan(J.fov * Math.PI / 360);
    this.k = k; this.tx = tx; this.scene = new THREE.Scene(); this.aika = 0; this.kello = Math.random() * 40;
    this.M = new THREE.Matrix4().fromArray(J.m); this.tan = new THREE.Vector2(ty * 16 / 9, ty);
    this.kam = new THREE.PerspectiveCamera(); this.kam.matrixAutoUpdate = false; this.T = new THREE.Vector3();
    const K = new THREE.Vector3().setFromMatrixPosition(this.M), eteen = new THREE.Vector3(-J.m[8], -J.m[9], -J.m[10]);
    this.Z0 = k.etaisyys || (J.liekit[0] ? _t.fromArray(J.liekit[0].p).sub(K).dot(eteen) : 9);
    const u = this.u = Object.fromEntries(Object.entries({
      uKuva: tx.kuva, uTuli: tx.tuli || MUSTA, uSyv: tx.syvyys, uPilvi: tx.taivas, uIsku: tx.isku || MUSTA, uTan: this.tan, uKesk: new THREE.Vector2(), uPuoli: new THREE.Vector2(1, 1), uT: this.T, uKam: this.M,
      uTuulenSuunta: new THREE.Vector2(...(k.tuulenSuunta || [0.94, 0.34])).normalize(), uDmax: J.dmax, uPolvi: 0.34, uDhi: 0.34 + (J.dmax - 0.34) * 0.3, uAika: 0, uValo: 1, uVesi: J.vesi, uAallot: k.aallot ?? 0.5, uHuojunta: k.huojunta ?? 0.0022,
      uPilvet: k.pilvet ?? 0.5, uRevon: k.revontulet ? 1 : 0, uKiekko: new THREE.Vector3(...J.aurinko).multiplyScalar(-1), uTuike: J.yo > 0.4 ? k.tuike ?? 0.55 : 0, uSade: k.sade || 0, uSalama: 0, uPikseli: 0.001, uLod: 0,
    }).map(([n, value]) => [n, { value }]));
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: KUVA_FS, uniforms: u, defines: { LAHI: LAHI.toFixed(1), KAUKO: KAUKO.toFixed(1) }, depthFunc: THREE.AlwaysDepth }));
    q.frustumCulled = false; q.renderOrder = -10; this.scene.add(q);
    // hahmot kauimmaisesta lähimpään
    const V4 = (a) => ({ value: new THREE.Vector4(...(a || [0, 0, 0, 0])) });
    (J.hahmot || []).forEach((h, i) => {
      const [x0, y0, x1, y1] = h.r, [a, b, c] = h.d, geo = new THREE.BufferGeometry(), kulma = (x, y) => { const Z = 1 / (a + b * x + c * y); return _t.set(x * Z, y * Z, -Z).applyMatrix4(this.M).toArray(); };
      geo.setAttribute('position', new THREE.Float32BufferAttribute([...kulma(x0, y0), ...kulma(x1, y0), ...kulma(x1, y1), ...kulma(x0, y1)], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
      const y = { uPuoli: u.uPuoli, uAika: u.uAika, uValo: u.uValo, uSade: u.uSade, uSalama: u.uSalama, uLod: u.uLod, uKam: u.uKam, uArkki: { value: tx.hahmot }, uRajat: V4(h.r), uVari: V4(h.k), uPeitto: V4(h.a), uTulessa: V4(h.t), uIskussa: V4(h.i) };
      for (const syvyys of [0, 1]) {
        const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: HAHMO_VS, fragmentShader: HAHMO_FS, transparent: true, depthWrite: !!syvyys, colorWrite: !syvyys, side: THREE.DoubleSide, defines: syvyys ? { SYVYYS: 1 } : {}, uniforms: { ...y, uSiirto: { value: syvyys ? -0.35 : 0.15 } } }));
        m.frustumCulled = false; m.renderOrder = -9 + i + syvyys * 0.5; this.scene.add(m);
      }
    });
    // tuli: pelin liekki, hehku sen ympärillä, savu ja kipinät
    this.tulet = J.liekit.map((l) => {
      const f = makeFlame(l.w, l.h, { bright: k.liekki ?? 1.1 }); naytolle(f.material); f.position.fromArray(l.p); this.scene.add(f);
      const he = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: HEHKU.vs, fragmentShader: HEHKU.fs, uniforms: { k: { value: 0.3 } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
      he.position.set(l.p[0], l.p[1] + l.h * 0.4, l.p[2]); he.scale.setScalar(l.h * 1.9); he.frustumCulled = false; he.renderOrder = 4; this.scene.add(he);
      return { ...l, f, he, soihtu: l.h < 0.8, s: Math.random() * 10 };
    });
    if (J.linnut) this.aura(J.linnut, this.K = K);
    if (this.tulet.length || J.savut) {
      this.savu = new Smoke(this.scene, 420); naytolle(this.savu.points.material);
      this.kipinat = new Particles(this.scene, 90, 0.026); naytolle(this.kipinat.points.material); this.kipinat.points.renderOrder = 5;
      for (let i = 0; i < 180; i++) this.tuli(1 / 30);   // savupatsas on valmiina, kun kuva tulee näkyviin
    }
  }
  // kurkiaura lentää kohti taivaanrantaa (pelin omat linnut, vastavalossa tummina)
  aura(L, K) {
    const B = this.linnut = new SkyBirds(this.scene, { terrain: { height: () => 0, biome: () => 0 } }); let f;
    B.nextT = B.auraT = 1e9; do { B.flocks.length = 0; f = B.spawn('aura', K, true); } while (f.kind !== 'kurki');
    f.birds.length = Math.min(L.n, f.birds.length); f.left = f.birds.length >> 1; B.formation(f); for (const b of f.birds) { b.ox = b.tx; b.oz = b.tz; }
    Object.assign(f, { x: L.p[0], y: L.p[1], z: L.p[2], H: L.p[1], dir: L.suunta, age: 5, turn: 0, turnT: 1e9, len: 1e9 });
    B.mesh.material = new THREE.MeshBasicMaterial({ color: _c.setRGB(0.17, 0.10, 0.15), side: THREE.DoubleSide });
  }
  tuli(dt) {
    const yo = this.k.tiedot.yo, S = this.savu, g = 0.6 - yo * 0.3;
    for (const l of this.tulet) {
      const [x, y, z] = l.p, r = () => Math.random() - 0.5;
      if (Math.random() < dt * (l.soihtu ? 2.5 : 4)) this.kipinat.emit(x + r() * l.w * 0.3, y + l.h * (0.35 + Math.random() * 0.3), z + r() * l.w * 0.3, 1, Math.random() < 0.5 ? 0xffc050 : 0xff7a24, { speed: 0.35, up: 1.5, grav: 0.35, life: l.soihtu ? 0.8 : 1.7, spread: 0.05 });
      if (l.soihtu) { if (Math.random() < dt * 6) S.emit(x, y + 0.3, z, { size: 0.04, grow: 0.45, life: 3.2, heat: 0.9, cool: 0.7, alpha: 0.26, color: _c.setRGB(0.5 * g, 0.48 * g, 0.46 * g).getHex(), glow: yo * 0.35, drag: 2.6 }); }
      else if (Math.random() < dt * 15) S.emit(x + r() * 0.25, y + 0.95, z + r() * 0.25, { size: 0.08, grow: 0.8, life: 6.5, heat: 1.4, cool: 0.45, alpha: 0.2, color: _c.setRGB(0.56 * g, 0.54 * g, 0.52 * g).getHex(), glow: yo * 0.9, drag: 2.2 });
    }
    for (const [x, y, z] of this.k.tiedot.savut || []) if (Math.random() < dt * 9) S.emit(x, y, z, { size: 0.12, grow: 0.95, life: 7, heat: 1.1, cool: 0.45, alpha: 0.17, color: _c.setRGB(0.5 * g, 0.5 * g, 0.54 * g).getHex(), drag: 2.2 });
    S.update(dt); this.kipinat.update(dt);
  }
  // o: hiiri [-1, 1], suhde (ruudun leveys / korkeus), kesto (s), rauha, korkeus (kuvapisteinä)
  paivita(dt, o) {
    const k = this.k, u = this.u, Z = this.Z0, L = k.liike || {}, vara = k.tiedot.vara; this.aika += dt; this.kello += dt;
    const p = o.rauha ? 0.5 : raja(this.aika / o.kesto, 0, 1), a = L.a || [-0.016, 0.004, 0], b = L.b || [0.016, -0.004, 0.075], T = this.T;
    T.set(a[0] + (b[0] - a[0]) * p + o.hiiri[0] * 0.011, a[1] + (b[1] - a[1]) * p + o.hiiri[1] * 0.006, a[2] + (b[2] - a[2]) * p + (o.lahemmas || 0)).multiplyScalar(Z);
    // rajaus: kuva täyttää ruudun, ja kohde pysyy paikallaan kameran liikkuessa
    const Cx = this.tan.x / vara, Cy = this.tan.y / vara; let hx = Cx, hy = Cx / o.suhde, cx = 0, cy = 0;
    if (hy > Cy) { hy = Cy; hx = Cy * o.suhde; cx = (Cx - hx) * ((k.tahtays ?? 0.8) * 2 - 1); } else cy = (Cy - hy) * ((k.korkeus ?? 0.4) * 2 - 1);
    cx = raja(cx - T.x / Z, hx - this.tan.x, this.tan.x - hx); cy = raja(cy - T.y / Z, hy - this.tan.y, this.tan.y - hy);
    u.uKesk.value.set(cx, cy); u.uPuoli.value.set(hx, hy); u.uPikseli.value = 2 * hy / o.korkeus; u.uLod.value = Math.max(0, Math.log2(u.uPikseli.value * 720 / this.tan.y) - 0.35);   // pienessä ikkunassa kuva haetaan pienemmästä koosta, ettei se kimallu
    const C = this.kam; C.matrixWorld.copy(this.M).multiply(new THREE.Matrix4().makeTranslation(T.x, T.y, -T.z)); C.matrixWorldInverse.copy(C.matrixWorld).invert(); C.matrixWorldAutoUpdate = false;
    C.near = LAHI; C.far = KAUKO; C.projectionMatrix.makePerspective((cx - hx) * LAHI, (cx + hx) * LAHI, (cy + hy) * LAHI, (cy - hy) * LAHI, LAHI, KAUKO); C.projectionMatrixInverse.copy(C.projectionMatrix).invert();
    // tulen valo lepattaa
    const t = this.kello, le = 0.9 + 0.055 * Math.sin(t * 11) + 0.035 * Math.sin(t * 17 + 1.3) + 0.05 * Math.sin(t * 2.7) * Math.sin(t * 5.3 + 2);
    this.lepatus = o.rauha ? 0.93 : le; u.uAika.value = t; u.uValo.value = this.lepatus;
    for (const l of this.tulet) l.he.material.uniforms.k.value = (k.hehku ?? 0.26) * this.lepatus;
    if (this.savu) this.tuli(dt);
    if (this.linnut && !o.rauha) this.linnut.update(dt, { pos: this.K }, { night: 0 }, null, 0);
    // salama: harvoin, kolme nopeaa välähdystä, ja välillä vain kajo
    if (this.tx.isku) {
      if ((this.isku ??= 2.8) > -9) this.isku -= dt;
      if (this.isku < -1.4) this.isku = 4.5 + Math.random() * 5;
      const s = -this.isku; u.uSalama.value = o.rauha ? 0.75 : s < 0 ? 0 : Math.max(Math.exp(-s * 9), s > 0.16 ? Math.exp(-(s - 0.16) * 4.2) : 0) * (0.86 + 0.14 * Math.sin(s * 70));
    }
  }
  pois() { for (const t of Object.values(this.tx)) t.dispose(); this.scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); }
}

const KESTO = 26, VAIHTO = 2.6;   // s / kuva ja vaihdon kesto
export class Maisema {
  // kuvat: ks. kuvat.js. vaihtui(kuva) kutsutaan, kun uusi kuva on tulossa näkyviin
  constructor(renderer, kuvat, vaihtui) {
    this.r = renderer; this.kuvat = kuvat; this.vaihtui = vaihtui; this.pakka = []; this.nyt = null; this.seur = null; this.hiiri = [0, 0]; this.osoitin = [0, 0];
    this.varjo = { voima: 1, leveys: 0.95, himmea: 0, seloste: 0 }; this.nykyinen = { ...this.varjo }; this.avaus = 0; this.lahemmas = 0; this.lahi = 0;
    const rt = () => new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, generateMipmaps: false });
    this.A = rt(); this.B = rt(); this.koko = new THREE.Vector2();
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: KOOSTE_FS, depthTest: false, depthWrite: false, toneMapped: false, uniforms: {
      tA: { value: this.A.texture }, tB: { value: this.B.texture }, uVaihto: { value: 0 }, uVarjo: { value: 1 }, uLeveys: { value: 1 }, uHimmea: { value: 0 }, uAvaus: { value: 0 }, uSeloste: { value: 0 }, uKirkkaus: { value: 1 }, uKoko: { value: this.koko } } });
    this.kooste = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); q.frustumCulled = false; this.kooste.add(q); this.kk = new THREE.Camera();
    addEventListener('pointermove', (e) => { this.osoitin = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; });
  }
  // Kuvat sekoitetaan pakaksi: jokainen näytetään kerran ennen toistoa, eikä ensimmäistäkään tiedä etukäteen
  nosta() {
    if (!this.pakka.length) {
      const b = this.kuvat.map((_, i) => i); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
      if (b.length > 1 && this.kuvat[b[b.length - 1]] === this.nyt?.k) b.unshift(b.pop());
      this.pakka = b;
    }
    return this.pakka.pop();
  }
  async hae(i = this.nosta()) {
    const k = this.kuvat[i], D = k.kerrokset, [kuva, syvyys, taivas, hahmot, tuli, isku] = await Promise.all([lataa(D.kuva, true), lataa(D.syvyys), lataa(D.taivas), lataa(D.hahmot, true), D.tuli && lataa(D.tuli), D.isku && lataa(D.isku)]);
    syvyys.minFilter = syvyys.magFilter = THREE.NearestFilter;
    const s = new Kohtaus(k, { kuva, syvyys, taivas, hahmot, ...(tuli && { tuli }), ...(isku && { isku }) }), r = this.r;
    // näytönohjaimelle yksi kartta ruutua kohden ja varjostimet valmiiksi, ettei näkyvä kuva nykäise
    for (const t of Object.values(s.tx)) { r.initTexture(t); await new Promise(requestAnimationFrame); }
    const rt = r.getRenderTarget(); r.setRenderTarget(this.B); const valmiit = r.extensions.has('KHR_parallel_shader_compile') ? r.compileAsync(s.scene, s.kam) : r.compile(s.scene, s.kam); r.setRenderTarget(rt); await valmiit;
    return s;
  }
  // Seuraava kuva, tai null, jos valikko ehti sulkeutua latauksen aikana
  async nouda(i) { this.haussa = true; try { const s = await this.hae(i); if (this.kaynnissa) return s; s.pois(); return null; } finally { this.haussa = false; } }
  ota(s) {   // ensimmäinen kuva syttyy mustasta, seuraavat vaihtuvat edellisen tilalle
    if (!s) return; if (!this.nyt) { this.nyt = s; this.avaus = 0; this.vaihtui?.(s.k); return; }
    this.seur = s; this.vaihto = 0; setTimeout(() => { if (this.kaynnissa) this.vaihtui?.(s.k); }, VAIHTO * 600);
  }
  async kayntiin(i) { this.kaynnissa = true; if (!this.nyt && !this.haussa) this.ota(await this.nouda(i)); }
  seis() { this.kaynnissa = false; for (const s of [this.nyt, this.seur]) s?.pois(); this.nyt = this.seur = null; this.vaihto = 0; for (const t of [this.A, this.B]) t.setSize(16, 16); }
  get lepatus() { return this.nyt?.lepatus ?? 1; }
  piirra(dt, o = {}) {
    const r = this.r, S = this.nyt; if (!S) { r.setRenderTarget(null); r.setClearColor(0x000000, 1); r.clear(); return; }
    r.getDrawingBufferSize(this.koko); const { x: W, y: H } = this.koko; for (const t of [this.A, this.B]) if (t.width !== W || t.height !== H) t.setSize(W, H);
    const e = 1 - Math.exp(-dt * 2.2), n = this.nykyinen; for (let i = 0; i < 2; i++) this.hiiri[i] += ((o.rauha ? 0 : this.osoitin[i]) - this.hiiri[i]) * e;
    const f = 1 - Math.exp(-dt * 5.5); for (const a in n) n[a] += (this.varjo[a] - n[a]) * f; this.lahi += ((o.rauha ? 0 : this.lahemmas) - this.lahi) * (1 - Math.exp(-dt * 3));
    const m = { hiiri: this.hiiri, suhde: W / H, kesto: KESTO + VAIHTO * 2, rauha: o.rauha, korkeus: H, lahemmas: this.lahi };
    if (this.avaus < 1) this.avaus = Math.min(1, this.avaus + dt / 1.6);
    if (S.aika > KESTO && !this.seur && !this.haussa && this.kuvat.length > 1 && !o.pysy) this.nouda().then((s) => this.ota(s), (e) => { S.aika = 0; console.warn('valikon kuva', e); });
    const piirto = (s, t) => { s.paivita(dt, m); r.setRenderTarget(t); r.setClearColor(0x000000, 1); r.clear(); r.render(s.scene, s.kam); };
    const au = r.autoClear, sh = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false;
    piirto(S, this.A); if (this.seur) piirto(this.seur, this.B);
    const u = this.mat.uniforms; u.tA.value = this.A.texture; u.tB.value = this.B.texture; u.uVaihto.value = this.seur ? Math.max(1e-3, this.vaihto) : 0; u.uAvaus.value = this.avaus;
    const vk = (q) => q.k.varjo ?? 1, vx = this.seur ? pehmea(raja(this.vaihto, 0, 1)) : 0; u.uVarjo.value = n.voima * (vk(S) * (1 - vx) + (this.seur ? vk(this.seur) * vx : 0)); u.uLeveys.value = n.leveys; u.uHimmea.value = n.himmea; u.uSeloste.value = n.seloste; u.uKirkkaus.value = o.kirkkaus ?? 1;
    r.setRenderTarget(null); r.render(this.kooste, this.kk); r.autoClear = au; r.shadowMap.autoUpdate = sh;
    if (this.seur && (this.vaihto += dt / VAIHTO) >= 1) { S.pois(); this.nyt = this.seur; this.seur = null; [this.A, this.B] = [this.B, this.A]; }
  }
}
