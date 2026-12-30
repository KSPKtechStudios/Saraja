// Nykyaikainen renderöintiketju (retromallit + moderni valo):
//  1. SSAO           – varjostus syvyyspuskurista (toimii myös alphatestatulle lehvästölle), puolikas resoluutio + sumennus
//  2. Volumetrinen valo – säde kameralta jokaiseen pikseliin, näytteet auringon varjokartasta: oikeat valonsäteet
//                      oksiston läpi kaikista kulmista (Henyey–Greenstein-sironta), puolikas resoluutio + sumennus
//  3. Kokoaminen     – AO, ilmakehän sumu/usva, analyyttinen vesi: SSR-heijastukset, taittuminen, absorptio,
//                      Fresnel, auringon kimallus ja rantavaahto
//  4. DOF            – syväterävyys, tarkennus pelaajaan (golden angle -näytteet, CoC-painotus)
//  5. Bloom, värimäärittely, kromaattinen aberraatio, filmirae, vinjetti, ACES ja SMAA
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { TYYLI, PILVET, SATEET } from './tyyli.js';
import { A as AS } from './asetukset.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { WATER_LEVEL } from './terrain.js';
import { windState } from './materials.js';
import { kattoU, KATTO_GLSL } from './weather.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const COMMON = `
  uniform mat4 projInv; uniform mat4 camWorld; uniform vec3 camPos; uniform float noWater;   // noWater: luolassa ei piirretä maailman vedenpintaa
  varying vec2 vUv;
  vec3 viewAt(vec2 uv, float z){ vec4 v = projInv * vec4(uv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
  vec3 worldAt(vec2 uv, float z){ return (camWorld * vec4(viewAt(uv, z), 1.0)).xyz; }
  float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  // Vedenpinnan leikkaus kameran säteellä (vain kun kamera on pinnan yläpuolella)
  float waterT(vec3 ro, vec3 rd){ if (rd.y >= -1e-4 || ro.y <= ${WATER_LEVEL.toFixed(1)} || noWater > 0.5) return 1e9; return (${WATER_LEVEL.toFixed(1)} - ro.y) / rd.y; }
`;

// ---------- SSAO ----------
const AO_FS = COMMON + `
  uniform sampler2D tDepth; uniform mat4 proj; uniform vec2 res; uniform vec3 kernel[12]; uniform float radius;
  vec3 vp(vec2 uv){ return viewAt(uv, textureLod(tDepth, uv, 0.0).x); }
  void main(){
    float z = textureLod(tDepth, vUv, 0.0).x;
    if (z >= 0.99999) { gl_FragColor = vec4(1.0); return; }
    vec3 p = vp(vUv);
    vec2 px = 1.0 / res;
    vec3 r = vp(vUv + vec2(px.x, 0.0)) - p, l = p - vp(vUv - vec2(px.x, 0.0));
    vec3 u = vp(vUv + vec2(0.0, px.y)) - p, d = p - vp(vUv - vec2(0.0, px.y));
    vec3 dx = abs(r.z) < abs(l.z) ? r : l, dy = abs(u.z) < abs(d.z) ? u : d;
    vec3 cr = cross(dx, dy);
    if (dot(cr, cr) < 1e-14) { gl_FragColor = vec4(1.0); return; }
    vec3 n = normalize(cr);
    float a = ign(gl_FragCoord.xy) * 6.2831;
    vec3 rv = vec3(cos(a), sin(a), 0.0);
    vec3 t = normalize(rv - n * dot(rv, n)); vec3 b = cross(n, t);
    mat3 tbn = mat3(t, b, n);
    float rad = radius * (1.0 + -p.z * 0.02);
    float occ = 0.0;
    for (int i = 0; i < 12; i++) {
      vec3 s = p + tbn * kernel[i] * rad;
      vec4 c = proj * vec4(s, 1.0);
      vec2 suv = c.xy / c.w * 0.5 + 0.5;
      float sz = vp(suv).z;
      float range = smoothstep(0.0, 1.0, rad / abs(p.z - sz));
      occ += (sz >= s.z + 0.03 * rad ? 1.0 : 0.0) * range;
    }
    float ao = 1.0 - occ / 12.0;
    ao = mix(ao, 1.0, smoothstep(50.0, 90.0, -p.z));
    gl_FragColor = vec4(vec3(pow(clamp(ao, 0.0, 1.0), 1.6)), 1.0);
  }`;

// ---------- Volumetrinen valo ----------
const VOL_FS = COMMON + `
  #include <packing>
  uniform sampler2D tDepth; uniform sampler2D tShadow; uniform mat4 shadowMatrix;
  uniform vec3 lightDir; uniform vec3 lightColor; uniform float density; uniform float maxDist; uniform float gAniso;
  #define STEPS 24
  float hg(float c, float g){ float g2 = g * g; return (1.0 - g2) / (12.566 * pow(1.0 + g2 - 2.0 * g * c, 1.5)); }
  void main(){
    float z = textureLod(tDepth, vUv, 0.0).x;
    vec3 wp = worldAt(vUv, z);
    vec3 rd = wp - camPos; float L = length(rd); rd /= L;
    if (z >= 0.99999) L = maxDist;
    L = min(min(L, maxDist), waterT(camPos, rd));
    float stepL = L / float(STEPS);
    vec3 pos = camPos + rd * stepL * ign(gl_FragCoord.xy);
    float acc = 0.0;
    for (int i = 0; i < STEPS; i++) {
      vec4 sc = shadowMatrix * vec4(pos, 1.0);
      vec3 s = sc.xyz / sc.w;
      float lit = 1.0;
      if (s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0 && s.z < 1.0)
        lit = step(s.z - 0.0015, unpackRGBAToDepth(textureLod(tShadow, s.xy, 0.0)));
      float hfall = exp(-max(pos.y - camPos.y + 3.0, 0.0) * 0.035);   // tiheämpää maan lähellä
      acc += lit * hfall;
      pos += rd * stepL;
    }
    float c = dot(rd, lightDir);
    float phase = mix(hg(c, gAniso), 0.0796, 0.35);
    gl_FragColor = vec4(clamp(lightColor * acc * stepL * density * phase * 12.566, 0.0, 20.0), 1.0);
  }`;

// ---------- Sateen höyry (ohje 635) ----------
// Kaatosateessa pisarat hajoavat maahan osuessaan, ja pärske nousee polven korkeudelle valkoisena höyrynä, jota tuuli ajaa lauttoina.
// Lisäksi sade kulkee maiseman yli tiheinä verhoina. Laskenta kulkee katseen suunnassa pienellä kuvalla; katon alla ilma on kirkas.
const HOY_FS = COMMON + `
  uniform sampler2D tDepth; uniform sampler2D bogTex; uniform vec2 bogOrigin; uniform float bogSize; uniform vec3 sade; uniform vec2 ajo; uniform float time;
  ${KATTO_GLSL}
  float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h12(i), h12(i + vec2(1.0, 0.0)), f.x), mix(h12(i + vec2(0.0, 1.0)), h12(i + 1.0), f.x), f.y); }
  void main(){
    float z = textureLod(tDepth, vUv, 0.0).x; vec3 rd = worldAt(vUv, z) - camPos; float L = length(rd); rd /= L; if (z >= 0.99999) L = 130.0;
    L = min(min(L, 130.0), waterT(camPos, rd)); float tau = 0.0, j = ign(gl_FragCoord.xy), t0 = 0.0; const int N = 16;
    for (int i = 0; i < N; i++) {
      float u = float(i + 1) / float(N), t1 = L * u * sqrt(u), t = mix(t0, t1, j); vec3 p = camPos + rd * t; float dt = t1 - t0; t0 = t1;
      vec2 b = (p.xz - bogOrigin) / bogSize; if (b.x < 0.0 || b.y < 0.0 || b.x > 1.0 || b.y > 1.0) continue;
      float h = max(p.y - max(textureLod(bogTex, b, 0.0).g, ${WATER_LEVEL.toFixed(1)}), 0.0); if (kattoY(p.xz) > p.y) continue;
      vec2 q = p.xz - ajo; float a = vn(q * 0.17), c = vn(q * 0.55 + vec2(3.0, h * 0.9 - time * 0.5)), lautta = smoothstep(0.34, 0.78, a * 0.62 + c * 0.38);
      float verho = smoothstep(0.38, 0.8, vn(p.xz * 0.028 - ajo * 0.022 + 7.0) * 0.7 + vn(q * 0.075) * 0.3);
      float par = exp(-h * 2.4) * 0.07 + exp(-h * (0.8 - 0.45 * a)) * lautta * 0.15;
      tau += dt * smoothstep(0.4, 3.0, t) * (par * sade.x + (0.0025 + 0.02 * verho) * sade.y * exp(-h * 0.03));
    }
    gl_FragColor = vec4(1.0 - exp(-tau), 0.0, 0.0, 1.0);
  }`;

// Erotettava 9-näytteen gaussinen sumennus (AO / volumetriikka)
// Syvyyttä kunnioittava (bilateraalinen) erotettava sumennus: AO ja volumetrinen valo eivät vuoda
// runkojen ja muiden etualan kohteiden reunojen yli (ei hehkuvia "haloja").
const BLUR_FS = `
  uniform sampler2D tInput; uniform sampler2D tDepth; uniform vec2 dir; uniform float near; uniform float far; varying vec2 vUv;
  float lin(vec2 uv){ float z = textureLod(tDepth, uv, 0.0).x; return near * far / (far - z * (far - near)); }
  void main(){
    float dc = lin(vUv);
    vec4 acc = textureLod(tInput, vUv, 0.0) * 0.227; float wsum = 0.227;
    float offs[2]; offs[0] = 1.3846; offs[1] = 3.2308;
    float wts[2]; wts[0] = 0.3162; wts[1] = 0.0703;
    for (int i = 0; i < 2; i++) for (int s = -1; s <= 1; s += 2) {
      vec2 uv = vUv + dir * offs[i] * float(s);
      float w = wts[i] * exp(-abs(lin(uv) - dc) / (0.04 * dc + 0.05));
      acc += textureLod(tInput, uv, 0.0) * w; wsum += w;
    }
    gl_FragColor = acc / wsum;
  }`;

// ---------- Kokoaminen: AO + sumu + vesi + volumetriikka ----------
const COMP_FS = COMMON + `
  uniform sampler2D tScene; uniform sampler2D tDepth; uniform sampler2D tAO; uniform sampler2D tVol;
  uniform mat4 viewProj; uniform float time; uniform float aoStrength; uniform float ssr;
  uniform sampler2D tRefl; uniform sampler2D tReflDepth; uniform mat4 reflViewProj; uniform mat4 reflProjInv; uniform mat4 reflCamWorld; uniform vec3 reflCamPos; uniform float planar;
  uniform vec3 fogColor; uniform vec3 fogSun; uniform float fogDensity; uniform float mist; uniform float bog; uniform float heat; uniform float kauko; uniform float yo; uniform float ilme; uniform vec3 pilvi;   // pilvi: varjojen voima ja kuvion siirtymä
  uniform sampler2D waveTex; uniform vec2 waveOrigin; uniform float waveSize; uniform float waveActive; uniform float windAmt; uniform vec2 windDir; uniform vec2 waveDir; uniform vec2 foamOff; uniform vec2 algaeOff;
  uniform sampler2D tHoy; uniform vec4 sade; uniform vec4 salama; uniform float salamaV;   // sade: pisarat, rankka, märkyys, höyry
  ${KATTO_GLSL}
  uniform sampler2D bogTex; uniform vec2 bogOrigin; uniform float bogSize;
  float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), f.x), f.y); }
  // Pikselitaidevaahto: maailmaan kiinnitetty 3,6 cm pikseliruudukko (hieno), kuplat ja läikät kynnystetään
  // vaahdon määrällä. Kaukana, missä pikseli on näyttöpikseliä pienempi, palautetaan pehmeä keskiarvo (ei välkettä).
  float pixFoam(vec2 p, float amt, float dist){
    vec2 c = floor(p * 28.0);
    // kuplaisa, pitsimäinen kuvio: pieni mittakaava hallitsee, isompi vain ryhmittelee
    float v = hash12(floor(c / 8.0) + 17.0) * 0.25 + hash12(floor(c / 3.0) + 3.0) * 0.3 + hash12(c) * 0.45;
    return mix(step(1.0 - amt * 0.75, v), amt * 0.6, smoothstep(10.0, 28.0, dist));
  }
  uniform vec3 lightDir; uniform vec3 lightColor; uniform vec3 skyTop; uniform float sunSpread;
  uniform float near; uniform float far;
  float linZ(vec2 uv){ float z = textureLod(tDepth, uv, 0.0).x; return near * far / (far - z * (far - near)); }
  // Bilateraalinen ylösskaalaus: puolikkaan resoluution AO/valo ei vuoda runkojen reunojen yli
  vec4 upsample(sampler2D t, vec2 uv){
    vec2 halfRes = vec2(textureSize(t, 0));
    vec2 p = uv * halfRes - 0.5; vec2 f = fract(p); vec2 base = (floor(p) + 0.5) / halfRes;
    float dc = linZ(uv);
    vec4 acc = vec4(0.0); float ws = 0.0;
    for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) {
      vec2 o = vec2(float(i), float(j));
      vec2 suv = base + o / halfRes;
      float bw = (i == 0 ? 1.0 - f.x : f.x) * (j == 0 ? 1.0 - f.y : f.y);
      float w = (bw + 1e-3) * (exp(-abs(linZ(suv) - dc) / (0.03 * dc + 0.05)) + 1e-3);   // aina jokin paino: ohuet kaukaiset oksat eivät jää mustiksi pisteiksi
      acc += textureLod(t, suv, 0.0) * w; ws += w;
    }
    return acc / max(ws, 1e-5);
  }
  float distAt(vec2 uv){ float z = textureLod(tDepth, uv, 0.0).x; return z >= 0.99999 ? 1e5 : length(worldAt(uv, z) - camPos); }
  // Kohina ja sen kaltevuus (x = arvo, yz = derivaatat): aaltojen muoto ilman säännöllisiä raitoja
  vec3 noised(vec2 p){
    vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
    float a = hash12(i), b = hash12(i + vec2(1.0, 0.0)), c = hash12(i + vec2(0.0, 1.0)), d = hash12(i + 1.0);
    return vec3(a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y, du * (vec2(b - a, c - a) + (a - b - c + d) * u.yx));
  }
  // Tuulen nostamat aallot. Järven aallokko on lyhyttä ja epäsäännöllistä: viisi kerrosta kohina-aaltoja, joiden harjat ovat
  // poikittain tuuleen ja jotka kulkevat hieman eri suuntiin syvän veden nopeudella (pitkät nopeammin). Suunta on kiinteä;
  // tuuli muuttaa vain voimakkuutta (muuten vaihe hyppisi kaukana origosta). xy = kallistus, z = pikseliä pienempien
  // aaltojen karheus: ne eivät väreile, vaan pehmentävät heijastusta.
  vec3 waveGrad(vec2 p, float foot){
    float amp = 0.3 + windAmt * 1.15, rough = 0.0; vec2 g = vec2(0.0);
    float L = 3.4;
    for (int i = 0; i < 5; i++) {
      float fi = float(i), a = (mod(fi, 2.0) < 0.5 ? 1.0 : -1.0) * (0.22 + fi * 0.09), ca = cos(a), sa = sin(a);
      vec2 d = vec2(waveDir.x * ca - waveDir.y * sa, waveDir.x * sa + waveDir.y * ca), e = vec2(-d.y, d.x);
      vec2 q = vec2((dot(p, d) - time * sqrt(1.56 * L) * 0.5) * 2.0 / L, dot(p, e) * 0.85 / L) + fi * 19.7;
      vec3 n = noised(q);
      float s = 0.062 * amp * (1.0 - fi * 0.07), w = 1.0 - smoothstep(0.16, 0.5, foot / L);
      g += (d * n.y + e * n.z * 0.425) * s * w; rough += s * (1.0 - w);
      L *= 0.56;
    }
    return vec3(g, rough);
  }
  // Heijastuksen näyte: pieni ristisumennus (5 näytettä), jotta ohuet rungot eivät välky pikselistä toiseen
  vec3 reflTap(vec2 uv){
    vec2 px = 1.5 / vec2(textureSize(tScene, 0));
    return textureLod(tScene, uv, 0.0).rgb * 0.36
      + (textureLod(tScene, uv + vec2(px.x, 0.0), 0.0).rgb + textureLod(tScene, uv - vec2(px.x, 0.0), 0.0).rgb
       + textureLod(tScene, uv + vec2(0.0, px.y), 0.0).rgb + textureLod(tScene, uv - vec2(0.0, px.y), 0.0).rgb) * 0.16;
  }
  vec3 applyFog(vec3 col, vec3 wp, float dist, vec3 rd){
    vec3 fc = mix(fogColor, fogSun, pow(max(dot(rd, lightDir), 0.0), sunSpread)) * mix(vec3(1.0), vec3(1.07, 1.0, 0.84), heat);   // helteessä lämmin auer
    // Kaukomaiseman kanssa usva sakenee 160 m:n jälkeen hitaammin, joten mäet haalistuvat kerroksittain; reunalla kaikki sulaa taivaaseen
    float reuna = 0.0;
    if (kauko > 0.0 && dist > 160.0) { reuna = smoothstep(kauko * 0.6, kauko * 0.97, dist); dist = 160.0 + (dist - 160.0) * 0.36; }
    // Yö (ohje 620): keskimatkan maa ja puut tummuvat siluetiksi vaaleampaa usvaa vasten. Valaistu (tuli, soihtu) säilyy.
    if (yo > 0.0) col *= 1.0 - 0.78 * yo * smoothstep(5.0, 34.0, dist) * (1.0 - smoothstep(0.05, 0.2, max(col.r, max(col.g, col.b))));
    float fog = (1.0 - exp(-dist * fogDensity * (1.0 + heat * 0.35))) * mix(0.6, 1.0, exp(-max(wp.y, 0.0) * 0.015));
    float wave = 0.75 + 0.25 * sin(wp.x * 0.05 + time * 0.2) * sin(wp.z * 0.04 - time * 0.15);
    float m = (1.0 - exp(-dist * 0.035)) * mix(1.0, smoothstep(3.0, 45.0, dist), min(ilme, 1.0) * 0.75) * exp(-max(wp.y - 0.6, 0.0) * 0.38) * mist * wave;
    fog = mix(clamp(fog + m * (1.0 - fog), 0.0, 0.97), 1.0, reuna);
    return mix(col, fc, fog);
  }
  // Peiliheijastus suuntaan r pisteestä P: peilikameran kuvasta otetaan kohta, johon heijastunut säde osuu
  vec3 planarTap(vec3 P, vec3 r){
    r.y = max(abs(r.y), 0.015);
    vec4 c = reflViewProj * vec4(P + r * 45.0, 1.0);
    vec2 uv = clamp(c.xy / max(c.w, 0.01) * 0.5 + 0.5, vec2(0.001), vec2(0.999));
    vec3 rc = min(textureLod(tRefl, uv, 0.0).rgb, vec3(4.0));
    float rz = textureLod(tReflDepth, uv, 0.0).x;
    if (rz < 0.99999) {
      vec4 vv = reflProjInv * vec4(uv * 2.0 - 1.0, rz * 2.0 - 1.0, 1.0);
      vec3 rw = (reflCamWorld * vec4(vv.xyz / vv.w, 1.0)).xyz;
      rc = applyFog(rc, rw, length(rw - reflCamPos), r);   // sama ilmakehä kuin suoraan katsottuna (kuljettu matka)
    }
    return rc;
  }
  // Vaahto pikselitaiteena: ruutu 5 cm, kaukana (ruutu alle näyttöpikselin) pehmeä keskiarvo. Ruutu ei koskaan kasva laataksi.
  float pixMask(vec2 p, float amt, float foot){
    vec2 c = floor(p * 20.0);
    float v = hash12(c) * 0.6 + hash12(floor(c / 2.0) + 7.0) * 0.4;
    return mix(step(1.0 - amt, v), amt, smoothstep(0.03, 0.1, foot));
  }
  // Pisaran jälki pinnalla: laajeneva rengas (kallistus xy) ja pärskähdys (z). Ruutu 0,3 m, kaksi kerrosta.
  vec3 pisarat(vec2 p, float maara){
    vec3 s = vec3(0.0);
    for (int i = 0; i < 2; i++) {
      vec2 q = p / 0.3 + float(i) * 13.7, c = floor(q); float h = hash12(c + float(i) * 57.0), t = time * 2.3 + h * 9.0, n = floor(t), f = t - n; vec2 k = c + n * vec2(3.17, 7.31);
      if (hash12(k + 5.0) > maara) continue;
      vec2 d = q - c - 0.3 - 0.4 * vec2(hash12(k), hash12(k + 11.0)); float r = length(d), e = r - 0.04 - f * 0.25;
      s.xy += d / max(r, 0.02) * sin(clamp(e * 34.0, -3.14, 3.14)) * (1.0 - f) * (1.0 - f);
      vec2 g = (floor((d * 0.3) * 70.0) + 0.5) / 21.0; s.z += step(length(g), 0.07 + f * 0.1) * step(0.45, hash12(floor(d * 21.0) + k)) * step(f, 0.3);
    }
    return s;
  }
  // Etäämmällä putoava sade: kolme kuorta kameran ympärillä, juovat kallistuvat tuulen mukaan
  float juovat(vec3 rd, float dist){
    float el = rd.y / max(length(rd.xz), 0.05), a = 0.0, az = atan(rd.x, rd.z), siv = dot(windDir, vec2(rd.z, -rd.x)) * windAmt * 0.62;
    float peitto = 1.0 - smoothstep(0.7, 1.5, abs(el)); if (peitto <= 0.0) return 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i), R = 13.0 + fi * 11.0; if (dist < R) break;
      float K = 230.0 + fi * 70.0, y = el * R, x = (az + siv * el) * K, c = floor(x), u = fract(x) - 0.5; c = mod(c, floor(6.2831853 * K));
      float h = hash12(vec2(c, 3.0 + fi)), v = y / (2.6 + h) + time * (7.0 + h * 2.4) + h * 40.0, n = floor(v), f = v - n;
      a += step(hash12(vec2(c + 0.5, n)), 0.42) * (1.0 - 4.0 * u * u) * smoothstep(0.0, 0.12, f) * smoothstep(0.75, 0.2, f) * (0.5 - fi * 0.1);
    }
    return a * peitto;
  }
  void main(){
    float z = textureLod(tDepth, vUv, 0.0).x;
    vec3 col = textureLod(tScene, vUv, 0.0).rgb;
    bool sky = z >= 0.99999;
    vec3 wp = worldAt(vUv, z);
    vec3 rd = normalize(wp - camPos);
    float dist = sky ? 1e5 : length(wp - camPos);
    if (!sky) col *= mix(1.0, upsample(tAO, vUv).r, aoStrength);
    vec3 nG = cross(dFdx(wp), dFdy(wp)); float nl = length(nG); nG = nl > 1e-9 ? nG / nl : vec3(0.0, 1.0, 0.0); if (dot(nG, rd) > 0.0) nG = -nG;   // pinnan suunta syvyydestä
    if (!sky && salama.w > 0.01) col *= mix(1.0, 0.45 + 1.15 * max(dot(nG, salama.xyz), 0.0), min(1.0, salama.w * salamaV) * smoothstep(300.0, 60.0, dist));   // salaman puoli kirkastuu

    float tw = waterT(camPos, rd);
    // veden pinnan pikselikoko maailmassa (derivaatat lasketaan yhtenäisessä ohjausvuossa, ennen haaraa);
    // vinosti katsottaessa jalanjälki venyy katseen suuntaan, mikä tulee derivaatoista suoraan
    vec2 Pw = camPos.xz + rd.xz * min(tw, 2000.0);
    float foot = max(length(dFdx(Pw)), length(dFdy(Pw)));
    // Märkä maa: pinnat tummuvat, tasaisille kohdille kertyy kiiltäviä lätäköitä ja pisarat iskevät niihin
    if (sade.z > 0.01 && !sky && tw >= dist && dist < 120.0 && kattoY(wp.xz) < wp.y + 0.35) {
      float up = smoothstep(0.5, 0.9, nG.y), m = sade.z * smoothstep(120.0, 60.0, dist), lat = smoothstep(0.52, 0.66, vnoise(wp.xz * 0.45) * 0.6 + vnoise(wp.xz * 1.6 + 5.0) * 0.4) * smoothstep(0.95, 0.99, nG.y);
      col *= 1.0 - m * (0.1 + 0.2 * up);
      vec3 s = sade.x > 0.03 && dist < 17.0 ? pisarat(wp.xz, sade.x * 0.75) * up * smoothstep(17.0, 7.0, dist) : vec3(0.0);
      float F = pow(1.0 - max(dot(nG, -rd), 0.0), 4.0) * up;
      col += mix(fogColor, skyTop, 0.35) * m * F * (0.08 + 0.55 * lat) * (1.0 + s.x + s.y);
      col += (fogColor * 0.75 + lightColor * 0.05) * s.z * 0.55;
    }
    if (tw < dist) {
      // ---- Vesi ----
      vec3 P = camPos + rd * tw;
      // Valheimin tapaan pinta on sileä ja realistinen; pikseligrafiikkaa on vain vaahdossa ja levässä
      vec2 Pq = P.xz;
      float under = sky ? 60.0 : dist - tw, depth = sky ? 30.0 : max(P.y - wp.y, 0.0);   // matka vedessä ja pystysyvyys
      vec3 wg = waveGrad(Pq, clamp(foot, 0.002, 5.0));
      float calm = mix(0.35, 1.0, smoothstep(0.05, 0.9, depth));   // rannan matalassa aallot vaimenevat
      vec2 g = wg.xy * calm; float rough = wg.z * calm;
      // Myrskyaallokko avovedellä: pitkä (~9 m) aalto tuulen suunnassa. Harjan voimakkuus vaihtelee, joten raitoja ei synny.
      float storm = smoothstep(0.38, 0.85, windAmt) * smoothstep(0.8, 2.5, depth);
      const float KS = 0.7;
      float phS = dot(waveDir, Pq) * KS - time * sqrt(9.81 * KS) * 0.62;
      vec2 wd2 = vec2(-waveDir.y, waveDir.x);
      float gust = vnoise(Pq * 0.09 + 4.0);
      phS += (vnoise(Pq * 0.13) - 0.5) * 3.0;
      g += waveDir * cos(phS) * 0.09 * storm * gust * (1.0 - smoothstep(0.6, 1.6, KS * foot));
      // Pelaajan ympärillä simuloitu aaltokenttä (waterfx.js): kallistus korkeuskentän keskeiserotuksista
      vec2 wuv = (Pq - waveOrigin) / waveSize; vec2 gw = vec2(0.0); float fm = 0.0;
      if (waveActive > 0.0 && wuv.x > 0.0 && wuv.y > 0.0 && wuv.x < 1.0 && wuv.y < 1.0) {
        float e = 1.0 / 128.0;
        float hl = textureLod(waveTex, wuv - vec2(e, 0.0), 0.0).r, hr = textureLod(waveTex, wuv + vec2(e, 0.0), 0.0).r;
        float hd = textureLod(waveTex, wuv - vec2(0.0, e), 0.0).r, hu = textureLod(waveTex, wuv + vec2(0.0, e), 0.0).r;
        float edge = smoothstep(0.0, 0.12, min(min(wuv.x, wuv.y), min(1.0 - wuv.x, 1.0 - wuv.y)));
        gw = clamp(vec2(hr - hl, hu - hd) / 0.4, vec2(-0.8), vec2(0.8)) * edge * waveActive;
        fm = textureLod(waveTex, wuv, 0.0).g * edge * waveActive;
        g += gw;
      }
      vec3 ps = sade.x > 0.03 && tw < 30.0 ? pisarat(Pq, sade.x * 0.9) * smoothstep(30.0, 10.0, tw) : vec3(0.0); g += ps.xy * 0.16; rough += sade.x * 0.03;
      vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
      vec2 ruv = vUv + n.xz * 0.025 * min(under, 1.0);
      vec3 refr = distAt(ruv) > tw ? textureLod(tScene, ruv, 0.0).rgb : col;
      // Suomalainen järvivesi: humus ja levä vaimentavat punaista ja sinistä -> matalassa vihertävä, näkyvyys
      // pari metriä. Syvä vesi on tummaa, ja sen värin antaa taivaan heijastus (kirkkaalla säällä syvän sininen).
      // Suolla humusvesi: ruskea, nopeasti läpinäkymätön.
      // suon vesi ruuduittain suokartasta (järvi suon laidalla pysyy järvivetenä); kartan ulkopuolella vanha arvio
      vec2 buv = (P.xz - bogOrigin) / bogSize;
      float bw = (buv.x > 0.0 && buv.y > 0.0 && buv.x < 1.0 && buv.y < 1.0) ? smoothstep(0.35, 0.8, textureLod(bogTex, buv, 0.0).r) : bog;
      // suolla humusvesi: ruskeanvihreä, samea, nopeasti läpinäkymätön (sininen vaimenee eniten)
      vec3 trans = exp(-under * mix(vec3(1.25, 0.55, 1.05), vec3(3.2, 2.9, 4.6), bw));
      // järven oma väri: valon sironta vedessä. Matalassa kirkas ja vihertävä, syvällä sinivihreä ja tumma
      vec3 body = lightColor * max(lightDir.y, 0.15) * 0.3 + skyTop * 0.35 + fogColor * 0.3;
      vec3 lake = body * mix(vec3(0.06, 0.15, 0.095), vec3(0.008, 0.04, 0.05), smoothstep(0.2, 3.0, depth));
      vec3 deep = mix(lake, (fogColor * 0.5 + lightColor * 0.2) * vec3(0.08, 0.105, 0.04), bw);
      // pohjalla väreilevä valoverkko matalassa vedessä
      float lit = (1.0 - bw) * smoothstep(0.03, 0.25, depth) * (1.0 - smoothstep(0.5, 1.8, depth)) * (1.0 - smoothstep(0.02, 0.09, foot));
      if (lit > 0.01) {
        vec2 bp = wp.xz + g * depth;
        float c1 = abs(noised(bp * 1.9 + time * vec2(0.16, 0.1)).x - noised(bp * 2.3 - time * vec2(0.11, 0.17) + 31.0).x);
        refr *= 1.0 + pow(1.0 - min(c1 * 2.6, 1.0), 4.0) * 0.55 * lit;
      }
      vec3 waterCol = refr * trans + deep * (1.0 - trans);
      // SSR: marssitaan heijastussädettä maailmassa ja verrataan syvyyspuskuriin
      // heijastussäde loivemmalla normaalilla: heijastus väreilee pehmeästi eikä hypi (välkyntä)
      vec3 r = reflect(rd, normalize(vec3(-g.x * 0.5, 1.0, -g.y * 0.5))); r.y = abs(r.y);
      vec3 refl = mix(fogColor, skyTop, clamp(r.y * 2.0, 0.0, 1.0));
      if (planar > 0.5) {
        // Peiliheijastus: maailma piirretty peilikameralla veden alta (vino lähitaso leikkaa vedenalaisen pois).
        // Viisi näytettä katseen suunnassa eri kallistuksilla: aallot venyttävät heijastusta pystysuunnassa kuten oikeasti.
        vec2 vd = normalize(rd.xz + 1e-5); float sp = 0.006 + rough * 0.4; refl = vec3(0.0);
        for (int i = -2; i <= 2; i++) {
          vec2 gi = g * 0.6 + vd * float(i) * sp;
          refl += planarTap(P, reflect(rd, normalize(vec3(-gi.x, 1.0, -gi.y)))) * (i == 0 ? 0.3 : (i == 1 || i == -1) ? 0.22 : 0.13);
        }
      } else if (ssr > 0.5) {
        vec3 q = P; float stepL = 0.35; vec2 lastSky = vec2(-1.0);
        for (int i = 0; i < 30; i++) {
          float st = stepL;
          float qdPrev = length(q - camPos);
          q += r * st; stepL *= 1.2;
          vec4 c = viewProj * vec4(q, 1.0);
          if (c.w <= 0.0) break;
          vec2 suv = c.xy / c.w * 0.5 + 0.5;
          if (suv.x < 0.0 || suv.y < 0.0 || suv.x > 1.0 || suv.y > 1.0) break;
          float sd = distAt(suv), qd = length(q - camPos);
          if (sd > 9e4) { lastSky = suv; continue; }
          // osuma vain, jos säde ylitti pinnan tämän askeleen aikana (edellinen piste pinnan edessä). Pelkkä
          // "säde on syvyyspuskurin takana" hyväksyisi myös säteen, joka kulkee kaukana puiden takaa: silloin
          // vastarannan puut venyivät pitkiksi haamuiksi koko järven yli (askelpituuden mukana kasvanut toleranssi).
          if (qd > sd && sd > qdPrev - 0.4) {
            // tarkennus puolitushaulla: osumakohta ei hypi askelvälin sisällä ruudusta toiseen (välkyntä)
            vec3 qa = q - r * st, qb = q;
            for (int j = 0; j < 5; j++) {
              vec3 qm = (qa + qb) * 0.5; vec4 cm = viewProj * vec4(qm, 1.0);
              vec2 um = cm.xy / cm.w * 0.5 + 0.5;
              if (length(qm - camPos) > distAt(um)) qb = qm; else qa = qm;
            }
            c = viewProj * vec4(qb, 1.0); suv = clamp(c.xy / c.w * 0.5 + 0.5, 0.0, 1.0);
            // varmistus: tarkennettu piste on oikeasti pinnalla. Jos säde vain kulki puun siluetin takaa,
            // puolitushaku päätyy siluetin reunaan säteen ollessa kaukana pinnan takana -> ei osumaa, jatketaan.
            float qdb = length(qb - camPos);
            if (qdb - distAt(suv) > max(0.8, qdb * 0.04)) continue;
            vec2 e = abs(suv * 2.0 - 1.0);
            float fade = 1.0 - smoothstep(0.8, 1.0, max(e.x, e.y));
            refl = mix(refl, reflTap(suv), fade);
            lastSky = vec2(-1.0);
            break;
          }
        }
        if (lastSky.x >= 0.0) refl = reflTap(lastSky);
      }
      // aallokossa pinta ei koskaan peilaa täysin edes loivassa kulmassa: veden oma väri jää näkyviin
      float F = 0.02 + (0.92 - min(windAmt, 1.0) * 0.27) * pow(1.0 - max(dot(n, -rd), 0.0), 4.6);
      float rl = dot(refl, vec3(0.3, 0.6, 0.1)); refl *= 1.0 / (1.0 + max(rl - 0.45, 0.0) * 0.7);   // kirkkaat pilvet eivät pala valkoisiksi laikuiksi
      // pehmeä rantaviiva: heijastus ja kiilto häivytetään ensimmäisten senttien matkalla, jottei maastoverkon
      // kolmioiden ja vesitason leikkaus piirry teräväksi viivaksi
      float edgeW = smoothstep(0.0, 0.1, under);
      refl *= mix(vec3(1.0), vec3(0.62, 0.66, 0.5), bw);            // suolla tumma, sameapintainen vesi heijastaa himmeämmin
      col = mix(waterCol, refl, F * edgeW * mix(1.0, 0.6, bw));
      col += lightColor * min(pow(max(dot(r, lightDir), 0.0), 4000.0) * 6.0, 1.6) * edgeW;     // auringon kimallus: terävä, pieni kiekko
      // Valo siroaa aallon läpi (Valheimin turkoosi hehku): auringon puolelta katsottaessa aallonrinteet hehkuvat
      // veden omalla värillä; järvellä vihertävä, suolla ruskea. Voimistuu tuulen ja aaltojen mukana.
      float sss = pow(max(dot(rd, lightDir), 0.0), 3.0) * 0.6 + 0.25;
      vec3 sssCol = mix(vec3(0.05, 0.16, 0.12), vec3(0.08, 0.06, 0.02), bw) * lightColor;
      col += sssCol * sss * clamp(length(g) * 2.5, 0.0, 1.0) * smoothstep(0.3, 1.5, under) * 0.35;
      // aaltojen rinteet: valoa kohti kallistuva puoli heijastaa kirkkaamman taivaan, poispäin tumman -> renkaat erottuvat
      float wl = dot(gw, normalize(lightDir.xz + vec2(1e-4)));
      col *= 1.0 + clamp(wl * 0.45, -0.2, 0.25);
      col += lightColor * pow(max(dot(r, lightDir), 0.0), 40.0) * 0.08 * min(length(gw) * 3.0, 1.0);
      // Vaahto (pikselitaidetta): pelaajan kuohuttama (aaltosimulaatio), rantaviivan kapea vaahto ja tuulella
      // avoveden aallonharjoilla harvakseltaan. Vaahto ajelehtii hitaasti; suolla humusvesi vaahtoaa vähemmän.
      vec2 drift = P.xz + vec2(time * 0.05, time * 0.03);
      // Rantaan liplattava vaahto: ohut juova, joka vyöryy matalaan ja vetäytyy
      float sn = vnoise(P.xz * 1.3 + 9.0), lap = depth - 0.05 - 0.05 * sin(time * 0.8 + sn * 5.0) - sn * 0.05;
      float shore = (1.0 - smoothstep(0.0, 0.035, abs(lap))) * smoothstep(0.35, 0.65, vnoise(P.xz * 0.7 - 3.0)) * (0.3 + windAmt * 0.6) * (1.0 - bw);
      // Tuulen vaahto: aallonharjojen suuntaisia ohuita, repaleisia juovia, jotka kulkevat aallokon mukana ja hajoavat.
      vec2 wcp = P.xz - foamOff;   // ajelehtiminen kertyy CPU:lla (time * windDir hyppisi tuulen kääntyessä)
      vec2 fq = vec2(dot(wcp, waveDir), dot(wcp, wd2));
      float fa = vnoise(fq * vec2(2.6, 0.55) + (vnoise(fq * 0.7) - 0.5) * 2.4), fb = vnoise(fq * vec2(0.16, 0.12) + 40.0 + time * 0.04);
      vec2 lw = fq + (vec2(vnoise(fq * 1.7 + 3.0), vnoise(fq * 1.7 + 51.0)) - 0.5) * 1.5;
      float lace = 1.0 - abs(vnoise(mat2(0.8, 0.6, -0.6, 0.8) * lw * vec2(2.6, 1.3)) * 0.6 + vnoise(mat2(0.6, -0.8, 0.8, 0.6) * lw * 4.3 + 9.0) * 0.4 - 0.5) * 2.0; lace = smoothstep(0.62, 0.97, lace);   // vaahto on verkkomaista, ei umpinaista
      float streak = smoothstep(0.86 - windAmt * 0.14, 0.99 - windAmt * 0.08, fa) * smoothstep(0.42, 0.75, fb) * smoothstep(0.3, 0.75, windAmt) * smoothstep(0.7, 2.0, depth) * (1.0 - bw);
      // myrskyllä pitkän aallon harjalle murtuva kapea vaahtopää
      float cap = smoothstep(0.9, 1.0, sin(phS)) * smoothstep(0.5, 0.75, vnoise(fq * vec2(0.12, 0.45) + vec2(0.0, 7.0))) * storm * (1.0 - bw);
      float famt = clamp(fm * 1.15, 0.0, 1.0);
      float px = pixFoam(drift, famt, tw);
      vec3 foamCol = (fogColor * 0.55 + lightColor * 0.32 + skyTop * 0.25) * mix(1.0, 0.82, bw);
      float wfa = clamp(max(max(streak, cap) * mix(0.18, 0.95, lace), shore), 0.0, 0.9);
      col = mix(col, foamCol, pixMask(wcp, wfa, foot) * 0.72);
      col = mix(col, foamCol * mix(1.0, 1.25, fm), px * mix(0.35, 0.9, famt));   // pelaajan kuohu vahvempana ja kirkkaampana
      // suoveden pinnalla levää ja limaskaa pikselilauttoina (ajelehtii hitaasti tuulen mukana)
      if (bw > 0.01) {
        vec2 ap = P.xz + algaeOff;
        float scumN = vnoise(ap * 0.3) * 0.6 + vnoise(ap * 1.1 + 7.0) * 0.4;
        float scum = smoothstep(0.55, 0.8, scumN) * bw;
        float apx = mix(step(1.0 - scum * 0.8, hash12(floor(ap * 28.0) + 5.0)), scum * 0.8, smoothstep(10.0, 28.0, tw));
        vec3 algae = (fogColor * 0.22 + lightColor * 0.08) * mix(vec3(0.3, 0.42, 0.1), vec3(0.42, 0.46, 0.14), hash12(floor(ap * 28.0) + 41.0));
        col = mix(col, algae, apx * 0.85 * edgeW);
      }
      col += (fogColor * 0.8 + lightColor * 0.05) * ps.z * 0.6;
      wp = P; dist = tw; sky = false;
    }
    // Pilvien varjot: laikut kulkevat tuulen mukana ja venyvät auringon suuntaan, valoisat aukot pysyvät lämpiminä
    if (!sky && pilvi.x > 0.0) {
      vec2 pp = (wp.xz - lightDir.xz / max(lightDir.y, 0.25) * wp.y + pilvi.yz) / 120.0;
      float pn = vnoise(pp) * 0.62 + vnoise(pp * 2.3 + 17.0) * 0.28 + vnoise(pp * 5.1 + 5.0) * 0.1;
      col *= mix(vec3(1.04, 1.02, 0.98), vec3(0.38, 0.45, 0.58), smoothstep(0.46, 0.62, pn) * pilvi.x);
    }
    if (!sky) col = applyFog(col, wp, dist, rd);
    else if (kauko > 0.0 && rd.y > -0.02) col = mix(col, mix(fogColor, fogSun, pow(max(dot(rd, lightDir), 0.0), sunSpread)), 0.92 * exp(-max(rd.y, 0.0) * 26.0));   // taivaanranta sulaa samaan usvaan kuin maa
    if (sade.w > 0.004 || sade.y > 0.01) {
      vec3 hc = fogColor * mix(1.32, 1.7, yo) + mix(vec3(0.02, 0.023, 0.026), vec3(0.006, 0.0085, 0.013), yo);
      if (sade.y > 0.01) col = mix(col, hc * 1.12, min(0.5, juovat(rd, sky ? 1e4 : dist) * sade.y * 0.42));
      col = mix(col, hc, upsample(tHoy, vUv).r * 0.94);
    }
    col *= mix(vec3(1.0), vec3(1.05, 1.01, 0.92), heat);   // helteen paahtava, lämmin valo
    vec3 vol = upsample(tVol, vUv).rgb;
    col += vol / (1.0 + 0.6 * vol);   // pehmeä kompressio: sironta ei koskaan puhkaise kuvaa valkoiseksi
    gl_FragColor = vec4(clamp(col, 0.0, 60.0), clamp(dist, 0.0, 6e4));   // rajaus: yksikään virhe ei pääse bloomiin
  }`;

// ---------- Syväterävyys ----------
const DOF_FS = `
  uniform sampler2D tInput; uniform vec2 res; uniform float focus; uniform float maxR; uniform float enabled; varying vec2 vUv;
  float coc(float d){
    float far = smoothstep(focus + 45.0, focus + 220.0, d);
    float near = 1.0 - smoothstep(0.2, max(focus * 0.25, 0.3), d);
    return max(far, near) * maxR;
  }
  void main(){
    vec4 c = textureLod(tInput, vUv, 0.0);
    c.rgb = clamp(c.rgb, 0.0, 60.0);
    if (enabled < 0.5) { gl_FragColor = vec4(c.rgb, 1.0); return; }
    float r0 = coc(c.a);
    if (r0 < 0.5) { gl_FragColor = vec4(c.rgb, 1.0); return; }
    vec3 acc = c.rgb; float w = 1.0;
    for (int i = 1; i < 24; i++) {
      float fi = float(i);
      float rr = sqrt(fi / 24.0) * r0;
      float a = fi * 2.39996;
      vec2 o = vec2(cos(a), sin(a)) * rr / res;
      vec4 s = textureLod(tInput, vUv + o, 0.0);
      float sw = smoothstep(rr - 1.0, rr + 1.0, coc(s.a) + 0.5 * step(s.a, c.a + 0.5) * r0);
      acc += s.rgb * sw; w += sw;
    }
    gl_FragColor = vec4(clamp(acc / w, 0.0, 60.0), 1.0);
  }`;

// Liikesumennus (ohje 612): kuvapisteen edellinen paikka lasketaan syvyydestä ja kameran liikkeestä. Oma hahmo pysyy terävänä,
// koska kamera kulkee sen mukana. Pituus on sama kaikilla ruutunopeuksilla.
const LIIKE_FS = `
  uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform mat4 ennen; uniform mat4 projInv; uniform vec3 hahmo; uniform vec3 ylos; uniform float voima;
  varying vec2 vUv;
  float irti(vec2 uv, float z){   // 0 = hahmon kohdalla, 1 = muualla
    vec4 v = projInv * vec4(uv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0); vec3 p = v.xyz / v.w - hahmo; float h = dot(p, ylos);
    return max(smoothstep(0.75, 1.15, length(p - ylos * h)), smoothstep(1.15, 1.4, abs(h)));
  }
  void main(){
    vec4 c0 = texture2D(tDiffuse, vUv); gl_FragColor = c0;
    float z = texture2D(tDepth, vUv).x, k = irti(vUv, z) * voima; if (k <= 0.0) return;
    vec4 e = ennen * vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0); if (e.w <= 0.0) return;
    vec2 v = (vUv - (e.xy / e.w * 0.5 + 0.5)) * k; float l = length(v); if (l < 0.0006) return; v *= min(1.0, 0.04 / l);
    float d = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5, n = 1.0; vec3 s = c0.rgb;
    for (int i = 0; i < 9; i++) { vec2 q = clamp(vUv + v * ((float(i) + 0.5 + d) / 9.0 - 0.5), 0.001, 0.999); float w = irti(q, texture2D(tDepth, q).x); s += texture2D(tDiffuse, q).rgb * w; n += w; }
    gl_FragColor = vec4(s / n, c0.a);
  }`;

const GRADE_FS = `
  uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform float night; uniform float forest; uniform float lehto; uniform float time; uniform float grain; uniform float ca; uniform float ilme; uniform float myrskyYo;
  varying vec2 vUv;
  void main(){
    vec2 dc = vUv - 0.5;
    vec2 off = dc * ca * 0.0012;
    vec3 c = vec3(textureLod(tDiffuse, vUv + off, 0.0).r, textureLod(tDiffuse, vUv, 0.0).g, textureLod(tDiffuse, vUv - off, 0.0).b);
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(c, c * vec3(0.84, 0.98, 1.1), (1.0 - smoothstep(0.0, 0.35, l)) * 0.22);
    c = mix(c, c * vec3(1.1, 1.0, 0.86), smoothstep(0.35, 1.4, l) * 0.16 * (1.0 - night));
    c = mix(vec3(l), c, 1.06 - night * 0.04 - forest * 0.1 + lehto * 0.16);
    c = mix(c, c * vec3(0.92, 1.0, 0.97), forest * 0.4);
    // yö: pimeät kohdat viilenevät hieman, mutta värit säilyvät (ohje 352: ei mustavalkoista)
    float sc = night * (1.0 - smoothstep(0.02, 0.13, l)) * step(textureLod(tDepth, vUv, 0.0).x, 0.99999);   // taivas säilyttää värinsä
    c = mix(c, vec3(l) * vec3(0.78, 0.9, 1.22) * 0.85, sc * 0.22);
    // kuunvalossa kirkas vihreä viilenee hieman, mutta ei harmaannu (ohjeet 352 ja 625)
    c = mix(c, vec3(l) * vec3(0.62, 1.08, 1.0), 0.32 * night * smoothstep(0.1, 0.5, (c.g - max(c.r, c.b)) / max(c.g, 1e-4)));
    // myrsky-yö: nurmi ja lehdet kalpenevat ja viilenevät, tulen ja veren värit säilyvät (ohje 649)
    c = mix(c, vec3(l) * vec3(0.72, 0.9, 1.0), 0.62 * myrskyYo * smoothstep(0.05, 0.4, (c.g - max(c.r, c.b)) / max(c.g, 1e-4)));
    // Kuvan ilme: kontrasti kirkkauden mukaan (sävy ei muutu), haaleat värit vahvistuvat enemmän kuin jo kylläiset, varjot viileinä ja valot lämpiminä
    if (ilme > 0.0) {
      float v = ilme > 1.5 ? 2.8 : ilme, pv = 1.0 - night * 0.85, y = max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
      float kk = ilme > 1.5 ? 0.42 : 0.28; c *= pow(clamp(y / kk, 0.05, 8.0), (y < kk ? 0.055 * (1.0 - 0.75 * forest) : 0.09) * v * pv);   // pimeät kohdat syvenevät vähemmän, ettei metsä mene mustaksi
      float hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b)), ky = (hi - lo) / max(hi, 1e-4);
      c = max(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.0 + 0.2 * v * (1.0 - ky) * (1.0 - 0.5 * lehto)), 0.0);
      c *= mix(vec3(1.0), mix(vec3(0.93, 0.99, 1.09), vec3(1.05, 1.0, 0.93), smoothstep(0.03, 0.7, y)), 0.55 * min(v, 2.0) * pv * (1.0 - 0.6 * lehto));
    }
    c *= 1.0 - (0.22 + 0.07 * max(ilme - 1.0, 0.0)) * pow(length(dc * vec2(1.1, 1.3)), 2.4);
    float n = fract(sin(dot(vUv * 1000.0 + time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    c += n * grain * 0.018 * (0.4 + l);
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }`;

function kernel() {
  const k = [];
  for (let i = 0; i < 12; i++) {
    const v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 0.85 + 0.15).normalize();
    const s = i / 12;
    v.multiplyScalar(Math.random() * (0.1 + 0.9 * s * s));
    k.push(v);
  }
  return k;
}

const mk = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...o });

// Kaikki omat vaiheet yhtenä composer-passina
class FramePass extends Pass {
  constructor(post) { super(); this.post = post; this.needsSwap = true; }
  render(renderer, writeBuffer) { this.post.buildFrame(renderer, writeBuffer); }
}

export const DEFAULT_GFX = { volumetric: true, ssao: true, ssr: true, dof: false, bloom: true, smaa: true, grain: false };

export class Post {
  constructor(renderer) {
    this.renderer = renderer;
    this.gfx = { ...DEFAULT_GFX };
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const W = size.x, H = size.y, hw = Math.max(1, W >> 1), hh = Math.max(1, H >> 1);
    this.rtScene = rt(W, H, { depthTexture: new THREE.DepthTexture(W, H) });
    this.rtAO = rt(hw, hh); this.rtAO2 = rt(hw, hh);
    this.rtVol = rt(hw, hh); this.rtVol2 = rt(hw, hh);
    this.rtHoy = rt(hw, hh); this.rtHoy2 = rt(hw, hh);
    this.rtComp = rt(W, H);
    // peiliheijastus puolella resoluutiolla (vesi sumentaa sen joka tapauksessa)
    this.rtRefl = rt(hw, hh, { depthTexture: new THREE.DepthTexture(hw, hh) });
    this.vcam = new THREE.PerspectiveCamera(); this.vcam.matrixAutoUpdate = false; this.vcam.matrixWorldAutoUpdate = false;
    this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.white.needsUpdate = true;
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true;
    const cu = () => ({ projInv: { value: new THREE.Matrix4() }, camWorld: { value: new THREE.Matrix4() }, camPos: { value: new THREE.Vector3() } });
    const depth = this.rtScene.depthTexture;
    this.aoMat = mk(AO_FS, { ...cu(), tDepth: { value: depth }, proj: { value: new THREE.Matrix4() }, res: { value: new THREE.Vector2(hw, hh) }, kernel: { value: kernel() }, radius: { value: 0.45 } });
    this.volMat = mk(VOL_FS, { ...cu(), tDepth: { value: depth }, tShadow: { value: null }, shadowMatrix: { value: new THREE.Matrix4() }, lightDir: { value: new THREE.Vector3() }, lightColor: { value: new THREE.Color() }, density: { value: 0.02 }, maxDist: { value: 90 }, gAniso: { value: 0.55 } });
    this.hoyMat = mk(HOY_FS, { ...cu(), tDepth: { value: depth }, bogTex: { value: null }, bogOrigin: { value: new THREE.Vector2(1e9, 1e9) }, bogSize: { value: 384 }, sade: { value: new THREE.Vector3() }, ajo: { value: new THREE.Vector2() }, time: { value: 0 }, ...kattoU });
    this.blurMat = mk(BLUR_FS, { tInput: { value: null }, tDepth: { value: depth }, dir: { value: new THREE.Vector2() }, near: { value: 0.1 }, far: { value: 800 } });
    this.compMat = mk(COMP_FS, {
      ...cu(), tScene: { value: this.rtScene.texture }, tDepth: { value: depth }, tAO: { value: this.white }, tVol: { value: this.black },
      viewProj: { value: new THREE.Matrix4() }, time: { value: 0 }, aoStrength: { value: 0.35 }, ssr: { value: 1 },
      tRefl: { value: this.rtRefl.texture }, tReflDepth: { value: this.rtRefl.depthTexture }, reflViewProj: { value: new THREE.Matrix4() }, reflProjInv: { value: new THREE.Matrix4() }, reflCamWorld: { value: new THREE.Matrix4() }, reflCamPos: { value: new THREE.Vector3() }, planar: { value: 0 },
      fogColor: { value: new THREE.Color() }, fogSun: { value: new THREE.Color() }, fogDensity: { value: 0.005 }, mist: { value: 0.2 }, bog: { value: 0 }, heat: { value: 0 }, kauko: { value: 0 }, yo: { value: 0 }, ilme: TYYLI.uIlme, pilvi: { value: new THREE.Vector3() }, bogTex: { value: null }, bogOrigin: { value: new THREE.Vector2(1e9, 1e9) }, bogSize: { value: 384 },
      tHoy: { value: this.black }, sade: { value: new THREE.Vector4() }, salama: { value: new THREE.Vector4(0, 1, 0, 0) }, salamaV: { value: 0 }, ...kattoU,
      windAmt: { value: 0 }, windDir: { value: new THREE.Vector2(1, 0) }, waveDir: { value: new THREE.Vector2(0.94, 0.34) }, foamOff: { value: new THREE.Vector2() }, algaeOff: { value: new THREE.Vector2() }, waveTex: { value: null }, waveOrigin: { value: new THREE.Vector2(1e9, 1e9) }, waveSize: { value: 25.6 }, waveActive: { value: 0 },
      lightDir: { value: new THREE.Vector3() }, lightColor: { value: new THREE.Color() }, skyTop: { value: new THREE.Color() }, sunSpread: { value: 5 },
      near: { value: 0.1 }, far: { value: 800 },
    });
    this.dofMat = mk(DOF_FS, { tInput: { value: this.rtComp.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 7 }, maxR: { value: 5 }, enabled: { value: 1 } });
    this.quad = new FullScreenQuad(null);

    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new FramePass(this));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.07, 0.35, 1.8);
    this.grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, night: { value: 0 }, forest: { value: 0 }, lehto: { value: 0 }, time: { value: 0 }, grain: { value: 1 }, ca: { value: 1 }, tDepth: { value: null }, ilme: { value: 1 }, myrskyYo: { value: 0 } }, vertexShader: VS, fragmentShader: GRADE_FS });
    this.grade.uniforms.tDepth.value = depth;   // ei kloonattuna
    this.smaa = new SMAAPass(W, H);
    this.composer.addPass(this.bloom);
    this.liike = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, ennen: { value: new THREE.Matrix4() }, projInv: { value: new THREE.Matrix4() }, hahmo: { value: new THREE.Vector3() }, ylos: { value: new THREE.Vector3() }, voima: { value: 0 } }, vertexShader: VS, fragmentShader: LIIKE_FS });
    this.liike.enabled = false; this.edVP = new THREE.Matrix4(); this.edPos = new THREE.Vector3(1e9, 0, 0);
    this.composer.addPass(this.liike);
    this.composer.addPass(this.grade);
    this.composer.addPass(new OutputPass());
    this.composer.addPass(this.smaa);
    this.v = new THREE.Vector3();
    this.focus = 7;
  }

  setGfx(g) {
    Object.assign(this.gfx, g);
    this.bloom.enabled = this.gfx.bloom; const d = TYYLI.uIlme.value; this.bloom.strength = [0.07, 0.1, 0.2][d]; this.bloom.threshold = [1.8, 1.6, 1.25][d]; this.bloom.radius = [0.35, 0.4, 0.55][d];
    this.smaa.enabled = this.gfx.smaa;
  }

  setSize(w, h) {
    const pr = this.renderer.getPixelRatio();
    const W = Math.floor(w * pr), H = Math.floor(h * pr), hw = Math.max(1, W >> 1), hh = Math.max(1, H >> 1);
    this.rtScene.setSize(W, H); this.rtComp.setSize(W, H);
    this.rtRefl.setSize(hw, hh);
    // Usvan valo ja kulmien varjo ovat pehmeitä: isolla näytöllä 600 riviä riittää, reunat tulevat syvyydestä
    const k = Math.min(1, 600 / hh), aw = Math.max(1, Math.round(hw * k)), ah = Math.max(1, Math.round(hh * k));
    for (const t of [this.rtAO, this.rtAO2, this.rtVol, this.rtVol2, this.rtHoy, this.rtHoy2]) t.setSize(aw, ah);
    this.aoMat.uniforms.res.value.set(aw, ah);
    this.dofMat.uniforms.res.value.set(W, H);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
  }

  pass(mat, target) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.quad.render(this.renderer);
  }

  blur(src, tmp, w, h) {
    this.blurMat.uniforms.tInput.value = src.texture; this.blurMat.uniforms.dir.value.set(1.5 / w, 0);
    this.pass(this.blurMat, tmp);
    this.blurMat.uniforms.tInput.value = tmp.texture; this.blurMat.uniforms.dir.value.set(0, 1.5 / h);
    this.pass(this.blurMat, src);
  }

  buildFrame(renderer, writeBuffer) {
    const g = this.gfx, hw = this.rtAO.width, hh = this.rtAO.height;
    if (g.ssao) { this.pass(this.aoMat, this.rtAO); this.blur(this.rtAO, this.rtAO2, hw, hh); this.compMat.uniforms.tAO.value = this.rtAO.texture; }
    else this.compMat.uniforms.tAO.value = this.white;
    if (g.volumetric && this.volMat.uniforms.tShadow.value) {
      this.pass(this.volMat, this.rtVol); this.blur(this.rtVol, this.rtVol2, hw, hh); this.compMat.uniforms.tVol.value = this.rtVol.texture;
    } else this.compMat.uniforms.tVol.value = this.black;
    const hoy = this.hoyMat.uniforms;
    if ((hoy.sade.value.x > 0.004 || this.lammitys) && hoy.bogTex.value) { this.pass(this.hoyMat, this.rtHoy); this.blur(this.rtHoy, this.rtHoy2, hw, hh); this.compMat.uniforms.tHoy.value = this.rtHoy.texture; }
    else this.compMat.uniforms.tHoy.value = this.black;
    this.compMat.uniforms.ssr.value = g.ssr ? 1 : 0;
    if (!g.dof) { this.pass(this.compMat, writeBuffer); return; }   // ilman syväterävyyttä ei tarvita kopiota
    this.pass(this.compMat, this.rtComp);
    this.pass(this.dofMat, writeBuffer);
  }

  // Näkyykö vettä: säteitä ruudun ruudukosta vedenpintaan; osuma, jos maasto on siinä kohdassa pinnan alla.
  // Peilikuva piirretään vain silloin (lisäpiirto maksaa), muuten vanha SSR jää varalle.
  waterVisible(camera) {
    const T = this.terrain;
    if (!T || this.cave > 0.5 || camera.position.y <= WATER_LEVEL + 0.05) return false;
    const v = this._wv || (this._wv = new THREE.Vector3());
    for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) {
      v.set(-1 + (i + 0.5) / 4, -1 + (j + 0.5) / 3, 0.5).unproject(camera).sub(camera.position);
      if (v.y >= -1e-4) continue;
      const t = (WATER_LEVEL - camera.position.y) / v.y;
      const x = camera.position.x + v.x * t, z = camera.position.z + v.z * t;
      if (t * v.length() < 700 && T.height(x, z) < WATER_LEVEL - 0.02) return true;
    }
    return false;
  }

  // Peilikamera: kameran maailmamatriisi peilattuna vedenpinnan yli ja paikallinen y käännetty (determinantti +1,
  // joten kolmioiden kierto ja pintojen poisto toimivat). Vino lähitaso (Lengyel) leikkaa kaiken pinnan alapuolisen.
  renderReflection(scene, camera) {
    const vc = this.vcam, W = WATER_LEVEL;
    const R = this._rm || (this._rm = new THREE.Matrix4());
    R.set(1, 0, 0, 0, 0, -1, 0, 2 * W, 0, 0, 1, 0, 0, 0, 0, 1);
    vc.matrixWorld.copy(R).multiply(camera.matrixWorld).multiply(this._fy || (this._fy = new THREE.Matrix4().makeScale(1, -1, 1)));
    vc.matrixWorldInverse.copy(vc.matrixWorld).invert();
    vc.matrixWorld.decompose(vc.position, vc.quaternion, vc.scale);
    vc.near = camera.near; vc.far = camera.far;
    const P = vc.projectionMatrix.copy(camera.projectionMatrix);
    const pl = (this._pl || (this._pl = new THREE.Plane())).set(new THREE.Vector3(0, 1, 0), -(W - 0.02)).applyMatrix4(vc.matrixWorldInverse);
    const cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = P.elements;
    const q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    cp.multiplyScalar(2 / cp.dot(q));
    e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
    vc.projectionMatrixInverse.copy(P).invert();
    const r = this.renderer, sm = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;                       // varjokartta on jo tältä ruudulta
    r.setRenderTarget(this.rtRefl);
    if (this.world) this.world.withLod(() => r.render(scene, vc)); else r.render(scene, vc);   // heijastuksessa kevyet puut
    r.shadowMap.autoUpdate = sm;
    const cu = this.compMat.uniforms;
    cu.reflViewProj.value.multiplyMatrices(P, vc.matrixWorldInverse);
    cu.reflProjInv.value.copy(vc.projectionMatrixInverse); cu.reflCamWorld.value.copy(vc.matrixWorld); cu.reflCamPos.value.copy(vc.position);
    return 1;
  }

  // Näkyykö vettä oikeasti: vedenpinnan taso piirretään näkymättömänä syvyyttä vasten, ja näytönohjain kertoo, jäikö siitä mitään
  // maaston ja puiden eteen. Vastaus tulee kuvan tai kaksi myöhässä; peilikuva jätetään pois vasta, kun vettä ei ole näkynyt hetkeen.
  vesiKysely(camera) {
    const gl = this.renderer.getContext(), nyt = performance.now();
    if (!this.vesi) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      m.rotation.x = -Math.PI / 2; m.frustumCulled = false; this.vesi = { m, s: new THREE.Scene(), q: null, nahty: nyt }; this.vesi.s.add(m); this.vesi.s.matrixWorldAutoUpdate = true;
    }
    const V = this.vesi;
    if (V.q && gl.getQueryParameter(V.q, gl.QUERY_RESULT_AVAILABLE)) { if (gl.getQueryParameter(V.q, gl.QUERY_RESULT)) V.nahty = nyt; gl.deleteQuery(V.q); V.q = null; }
    if (V.q) return;
    V.m.position.set(camera.position.x, WATER_LEVEL, camera.position.z); V.q = gl.createQuery();
    const R = this.renderer, ac = R.autoClear, sm = R.shadowMap.autoUpdate; R.autoClear = false; R.shadowMap.autoUpdate = false;
    gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, V.q); R.render(V.s, camera); gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);
    R.autoClear = ac; R.shadowMap.autoUpdate = sm;
  }

  liikesumennus(camera) {
    const u = this.liike.uniforms, nyt = performance.now(), dt = Math.max(0.004, (nyt - (this._lT || 0)) / 1000); this._lT = nyt;
    this.liike.enabled = !!AS.liikesumu;
    if (AS.liikesumu) {
      u.tDepth.value = this.rtScene.depthTexture; u.projInv.value.copy(camera.projectionMatrixInverse);
      u.ennen.value.copy(this.edVP).multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse);   // tarkkuus säilyy: maailman koordinaatit kumoutuvat jo täällä
      u.voima.value = this.edPos.distanceTo(camera.position) > 4 || dt > 0.25 ? 0 : 0.6 * Math.min(1.5, 1 / 60 / dt);   // ei sumennusta kuvan hypätessä
      u.ylos.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
      if (this.hahmo) u.hahmo.value.copy(this.hahmo).setY(this.hahmo.y + 0.95).applyMatrix4(camera.matrixWorldInverse); else u.hahmo.value.set(0, 0, 1e6);
    }
    this.edVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); this.edPos.copy(camera.position);
  }

  render(scene, camera, sky) {
    const cam = (u) => { u.projInv.value.copy(camera.projectionMatrixInverse); u.camWorld.value.copy(camera.matrixWorld); u.camPos.value.copy(camera.position); u.noWater = u.noWater || { value: 0 }; u.noWater.value = this.cave > 0.5 ? 1 : 0; };
    camera.updateMatrixWorld();
    // Valonlähde: aurinko tai kuu (sama varjoa luova DirectionalLight)
    const L = sky.sun;
    const lightDir = this.v.copy(L.position).sub(L.target.position).normalize();
    const lightCol = new THREE.Color().copy(L.color).multiplyScalar(L.intensity);

    this.blurMat.uniforms.near.value = camera.near; this.blurMat.uniforms.far.value = camera.far;
    cam(this.aoMat.uniforms);
    this.aoMat.uniforms.proj.value.copy(camera.projectionMatrix);

    const vu = this.volMat.uniforms;
    cam(vu);
    vu.lightDir.value.copy(lightDir);
    vu.lightColor.value.copy(lightCol).multiplyScalar(SATEET[AS.sadevoima] || 1).multiplyScalar(sky.sunDir.y > 0 ? 1 : 0.1); // kuu: vain aavistus säteitä
    // Avoimessa maastossa vain häivähdys sirontaa; metsässä latvuston varjot piirtävät säteet näkyviin
    vu.density.value = (0.00014 + sky.forest * 0.0007 + sky.deep * 0.0026) * (1 + sky.mist * 0.3) * (1 - (sky.cave || 0));
    vu.gAniso.value = 0.5 + sky.deep * 0.2;

    const cu = this.compMat.uniforms;
    cam(cu);
    cu.viewProj.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    cu.time.value = sky.elapsed;
    cu.fogColor.value.copy(sky.fogColor); cu.fogSun.value.copy(sky.fogSun);
    cu.fogDensity.value = sky.fogDensity; cu.mist.value = sky.mist; cu.bog.value = sky.bog || 0; cu.heat.value = sky.heat || 0; cu.kauko.value = this.kauko || 0; cu.yo.value = sky.night * (1 - (sky.cave || 0));
    { const p = cu.pilvi.value, sd = sky.sunDir.y, c = sky.uniforms.cloud.value, kt = Math.min(0.1, Math.max(0, sky.elapsed - (this._pT ?? sky.elapsed))) * (3 + windState.value.z * 9); this._pT = sky.elapsed;
      p.x = (PILVET[AS.pilvivarjot] || 0) * Math.min(1, Math.max(0, (sd - 0.12) / 0.3)) * Math.max(0, 1 - c * 1.3) * (1 - (sky.cave || 0)) * (1 - (sky.deep || 0) * 0.6); p.y = (p.y - windState.value.x * kt) % 15000; p.z = (p.z - windState.value.y * kt) % 15000; }
    const wv = this.waves;
    cu.windAmt.value = windState.value.z; cu.windDir.value.set(windState.value.x, windState.value.y);
    const fdt = Math.min(0.1, Math.max(0, sky.elapsed - (this._fT ?? sky.elapsed))); this._fT = sky.elapsed;
    cu.foamOff.value.x = (cu.foamOff.value.x + windState.value.x * 0.45 * fdt) % 1000; cu.foamOff.value.y = (cu.foamOff.value.y + windState.value.y * 0.45 * fdt) % 1000;
    cu.algaeOff.value.x = (cu.algaeOff.value.x + windState.value.x * 0.02 * fdt) % 1000; cu.algaeOff.value.y = (cu.algaeOff.value.y + windState.value.y * 0.02 * fdt) % 1000;
    // Sade, märkyys, höyry ja salama
    { const w = sky.weather || {}, ulos = 1 - (sky.cave || 0), H = this.hoyMat.uniforms, ko = AS.sadetaso === 'vahan' ? 0 : 1, S = sky.salama;
      cu.sade.value.set((w.rain || 0) * ulos, (w.rankka || 0) * ulos * ko, (w.marka || 0) * ulos, (w.hoyry || 0) * ulos * ko);
      cam(H); H.time.value = sky.elapsed; H.sade.value.set(cu.sade.value.w, Math.max(w.rankka || 0, (w.rain || 0) * 0.25) * ulos * ko, 0);
      const v = (0.8 + windState.value.z * 9) * fdt; H.ajo.value.x = (H.ajo.value.x + windState.value.x * v) % 5000; H.ajo.value.y = (H.ajo.value.y + windState.value.y * v) % 5000;
      if (this.bogMap) { H.bogTex.value = this.bogMap.tex; H.bogOrigin.value.copy(this.bogMap.origin); H.bogSize.value = this.bogMap.size; }
      if (S) cu.salama.value.set(S.dir.x, S.dir.y, S.dir.z, S.k * ulos); else cu.salama.value.w = 0; cu.salamaV.value = S ? S.valo : 0; }
    if (this.bogMap) { cu.bogTex.value = this.bogMap.tex; cu.bogOrigin.value.copy(this.bogMap.origin); cu.bogSize.value = this.bogMap.size; }
    if (wv) { cu.waveTex.value = wv.tex; cu.waveOrigin.value.copy(wv.origin); cu.waveSize.value = wv.size; cu.waveActive.value = wv.active; }
    cu.lightDir.value.copy(lightDir); cu.lightColor.value.copy(lightCol);
    cu.skyTop.value.copy(sky.uniforms.top.value);
    cu.sunSpread.value = sky.sunSpread;
    cu.near.value = camera.near; cu.far.value = camera.far;

    this.dofMat.uniforms.focus.value = this.focus;
    this.dofMat.uniforms.maxR.value = 2.5 * this.renderer.getPixelRatio() * (1 - (this.skyLook || 0));   // taivaalle katsottaessa terävä
    const gr = this.grade.uniforms;
    gr.ilme.value = TYYLI.uIlme.value; gr.night.value = sky.night; gr.forest.value = sky.forest; gr.lehto.value = sky.lehto || 0; gr.time.value = sky.elapsed % 100; gr.myrskyYo.value = sky.myrskyYo || 0;
    gr.grain.value = this.gfx.grain ? 1 : 0; gr.ca.value = this.gfx.grain ? 1 : 0;

    this.renderer.setRenderTarget(this.rtScene);
    this.renderer.render(scene, camera);
    this.sceneTris = this.renderer.info.render.triangles;
    const vetta = this.gfx.ssr && this.waterVisible(camera); if (vetta) this.vesiKysely(camera); else if (this.vesi) this.vesi.nahty = performance.now();
    cu.planar.value = vetta && performance.now() - this.vesi.nahty < 400 ? this.renderReflection(scene, camera) : 0;
    // Varjokartta on päivitetty nyt; volumetriikka lukee sen
    vu.tShadow.value = L.shadow.map ? L.shadow.map.texture : null;
    vu.shadowMatrix.value.copy(L.shadow.matrix);
    this.renderer.setRenderTarget(null);
    this.liikesumennus(camera);
    this.composer.render();
  }
}
