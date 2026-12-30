// Taivas: vuorokausirytmi, aurinko/kuu, tähdet ja revontulet.
// Yötaivas (v0.91.3): kaksi tähtikerrosta (himmeät tiheät ja kirkkaat, värilämpö vaihtelee), Linnunrata pölyvöineen,
// taivas kiertyy vuorokaudessa Pohjantähden ympäri (napa 62° korkeudella pohjoisessa, -z). Revontulet ovat satunnainen
// tapahtuma: pystysuorat verhot lasketaan 34 korkeuskerroksena (alhaalla vihreä, ylhäällä purppura, pystysäteet).
// Tähdet ja Linnunrata ovat pikselitaidetta; revontulet ovat sileitä, ja niissä on pikseleitä vain siellä täällä.
// Tähdenlento silloin tällöin. Pilvet peittävät tähdet, Linnunradan ja revontulet.
// Maailmanpylväs (v0.92.0, worldpillar.js) nousee pohjoisesta Pohjannaulaan, jonka ympäri tähtitaivas kiertyy;
// pilvet, pilvivyö, revontulet ja naula lasketaan yhteisillä funktioilla (SKY_COMMON), jotta ne kulkevat pylvään edestä.
import * as THREE from 'three';
import { smooth } from './terrain.js';
import { TYYLI } from './tyyli.js';
import { moonTexture } from './moon.js';
import { WorldPillar, SKY_COMMON, POLE_EL } from './worldpillar.js';

const VERT = `
varying vec3 vDir;
void main(){
  vDir = position;
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * p;
  gl_Position.z = gl_Position.w * 0.99999;
}`;

const FRAG = `
uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir;
uniform float night; uniform float time; uniform float aurora; uniform float cloud;
uniform sampler2D moonTex; uniform float mPhase;
uniform mat3 starRot; uniform vec3 mHead; uniform vec3 mTail; uniform float mA; uniform vec3 pole;
varying vec3 vDir;
${SKY_COMMON}
float fbm3(vec3 p){ return vnoise3(p)*0.5 + vnoise3(p*2.1+3.1)*0.27 + vnoise3(p*4.3+7.7)*0.15 + vnoise3(p*8.9+1.3)*0.08; }
// Pikselitaide: yötaivas lasketaan kulmaruudukossa (PX rad ~ 2,5 näyttöpikseliä, SKY_COMMON), joka on kiinni taivaassa
vec3 pixDir(vec3 d){
  float el = asin(clamp(d.y, -1.0, 1.0)), elq = (floor(el / PX) + 0.5) * PX;
  float az = atan(d.x, -d.z), azs = PX / max(cos(elq), 0.03), azq = (floor(az / azs) + 0.5) * azs;
  return vec3(cos(elq) * sin(azq), sin(elq), -cos(elq) * cos(azq));
}
vec2 pixCell(vec3 d){ float el = asin(clamp(d.y, -1.0, 1.0)); return vec2(floor(atan(d.x, -d.z) / (PX / max(cos(el), 0.03))), floor(el / PX)); }
// järjestetty 4 x 4 Bayer-ditherointi pikseliruudukossa: sävy porrastuu pikseleinä eikä käyrinä
float bayer(vec2 c){ vec2 a = mod(c, 4.0); float b2 = mod(a.x, 2.0) * 2.0 + mod(a.y, 2.0); b2 = b2 == 1.0 ? 2.0 : b2 == 2.0 ? 3.0 : b2 == 3.0 ? 1.0 : 0.0;
  vec2 h = floor(a / 2.0); float b1 = h.x * 2.0 + h.y; b1 = b1 == 1.0 ? 2.0 : b1 == 2.0 ? 3.0 : b1 == 3.0 ? 1.0 : 0.0; return (b2 * 4.0 + b1 + 0.5) / 16.0; }
vec3 dither(vec3 c, vec2 cell, float levels){ return floor(c * levels + bayer(cell)) / levels; }
// tähdet: pisteitä kiertyvässä tähtitaivaassa; pikseli syttyy, jos sen keskusta osuu tähteen (kirkkaimmilla himmeä reunus)
// Tähdet: pisteitä kiertyvässä tähtitaivaassa. Jokainen tähti on taivasruudun kokoinen neliö (pikselitaide), joka
// liukuu taivaan mukana pehmeästi (ei hypi ruudusta toiseen). Kirkkaimmilla on himmeä pikseliristi.
// Vain harva tähti (noin 6 %) tuikkii, ja hyvin hennosti, kuten oikeasti.
vec3 starField(vec3 sd, vec3 d, float dens, float thr, float gain, float seed){
  vec3 cell = floor(sd * dens); float hs = hash(cell + seed);
  if (hs < thr) return vec3(0.0);
  vec3 sp = transpose(starRot) * normalize((cell + 0.5 + (vec3(hash(cell + 1.7), hash(cell + 3.1), hash(cell + 5.3)) - 0.5) * 0.5) / dens);
  vec3 east = normalize(cross(vec3(0.0, 1.0, 0.0), sp) + vec3(1e-5, 0.0, 0.0)), north = cross(sp, east);
  vec2 o = abs(vec2(dot(d - sp, east), dot(d - sp, north))) / PX;
  float br = pow(hash(cell + 9.1), 2.5) * 0.85 + 0.15;
  float on = (max(o.x, o.y) < 0.5 ? 1.0 : 0.0) + (br > 0.85 && min(o.x, o.y) < 0.5 && max(o.x, o.y) < 1.5 ? 0.2 : 0.0);
  float tw = hash(cell + 6.6) > 0.94 ? 0.92 + 0.08 * sin(time * (1.2 + hash(cell + 4.4) * 1.5) + hs * 60.0) : 1.0;
  vec3 tint = mix(vec3(0.74, 0.84, 1.0), vec3(1.0, 0.86, 0.66), hash(cell + 2.2));
  return tint * br * gain * tw * on;
}
void main(){
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec3 col = mix(hor, top, pow(h, 0.55));
  if (d.y < 0.0) col = mix(hor, hor*0.55, min(-d.y*3.0, 1.0));
  float s = max(dot(d, sunDir), 0.0);
  float cloudC = 0.0;
  col = mix(col, vec3(dot(col, vec3(0.3, 0.4, 0.3))) * 0.92, cloud * 0.55);   // pilvisellä harmaampi taivas
  float sunVis = 1.0 - cloud * 0.85;
  vec3 rusko = mix(vec3(1.0), vec3(0.8, 0.42, 0.2), ilta);   // matala aurinko hehkuu oranssina, ei pala valkoiseksi
  col += vec3(1.0,0.75,0.45) * pow(s, 8.0) * 0.6 * (1.0-night) * sunVis * rusko;
  col += vec3(1.0,0.9,0.7) * pow(s, 64.0) * 1.5 * (1.0-night) * sunVis * rusko;
  col += vec3(1.0,0.96,0.85) * smoothstep(0.9975, 0.999, s) * 12.0 * (1.0-night) * sunVis;
  col = mix(col, col * vec3(0.92, 0.6, 0.38), ilta * smoothstep(0.35, 1.0, s) * 0.8);
  // Pilvet
  if (d.y > 0.0) {
    float c = cloudAt(d);                                   // sisältää maailmanpylvään pilvivyön
    col = mix(col, cloudCol(s, c), c * 0.75);
    cloudC = c * (0.6 + cloud * 0.4);
  }
  // Kuu (moon.js): hopeankultainen kiekko "kumottaa" hitaasti; pehmeä reuna; vaihe (mPhase 0 = uusikuu,
  // 0,5 = täysikuu) arvotaan joka yö. Pimeä osa näkyy himmeänä (maavalo). Pilvet himmentävät.
  vec3 mdir = -sunDir;
  float moonA = 0.0;
  if (night > 0.01 && dot(d, mdir) > 0.95) {
    const float MR = 0.042;
    vec3 me = normalize(cross(vec3(0.0, 1.0, 0.0), mdir)), mn = cross(mdir, me);
    vec2 muv = vec2(0.5 - dot(d, me) / (2.0 * MR), 0.5 - dot(d, mn) / (2.0 * MR));   // me osoittaa ruudulla vasemmalle
    float ang = acos(clamp(dot(d, mdir), -1.0, 1.0));
    float veil = 1.0 - cloudC * 0.85;
    float pulse = 0.94 + 0.06 * sin(time * 0.35);
    float ph = mPhase * 6.2831853, illum = 0.5 - 0.5 * cos(ph);
    col += mix(vec3(1.0, 0.86, 0.6), vec3(0.8, 0.86, 1.0), 0.5) * (exp(-max(ang - MR, 0.0) / 0.03) * 0.09 + exp(-max(ang - MR, 0.0) / 0.08) * 0.025) * smoothstep(0.31, 0.18, ang) * night * veil * pulse * (0.15 + 0.85 * illum);
    vec2 q = muv * 2.0 - 1.0;
    float r = length(q);
    if (r < 1.0) {
      float disk = smoothstep(1.0, 0.93, r);                     // pehmeä reuna
      vec3 nrm = vec3(q.x, -q.y, sqrt(max(0.0, 1.0 - r * r)));
      float lit = smoothstep(-0.06, 0.1, dot(nrm, vec3(sin(ph), 0.0, -cos(ph))));   // kasvava kuu valaistu oikealta
      vec3 mt = texture2D(moonTex, muv).rgb;
      moonA = disk * veil;
      col = mix(col, mt * (1.35 * pulse * lit + 0.022 * (1.0 - lit)), disk * night * veil);
    }
  }
  // ---------- Yötaivas ----------
  vec3 dq = pixDir(d);
  float clear = (1.0 - moonA) * (1.0 - cloudC) * (1.0 - cloud * 0.7) * smoothstep(0.0, 0.22, d.y) * night;   // pilvet ja horisontin utu peittävät
  if (clear > 0.001) {
    vec3 sd = starRot * d;                                  // tähtitaivas kiertyy navan ympäri
    // Linnunrata: vyö kallistetun ison ympyrän ympärillä, kirkkain keskustan suunnassa, tummat pölykaistaleet
    vec3 mwN = normalize(vec3(0.42, 0.55, 0.72)), mwU = normalize(cross(mwN, vec3(0.0, 0.0, 1.0))), mwV = cross(mwN, mwU);
    float b = dot(sd, mwN), ang = atan(dot(sd, mwV), dot(sd, mwU));
    float core = 0.5 + 0.5 * cos(ang - 0.6);
    float wob = (fbm3(sd * 3.0) - 0.5) * 0.08;
    float band = exp(-pow((b + wob) / (0.065 + 0.045 * core), 2.0));
    float cloudy = fbm3(sd * 7.0 + 2.0);
    float rift = smoothstep(0.03 + 0.02 * fbm3(sd * 6.0), 0.0, abs(b - 0.012 * sin(ang * 3.0) - (fbm3(sd * 3.0) - 0.5) * 0.07)) * smoothstep(0.3, 0.65, fbm3(sd * 7.0 + 4.0));
    vec3 mw = mix(vec3(0.45, 0.52, 0.75), vec3(0.85, 0.76, 0.62), core * 0.7) * band * (0.25 + 0.75 * cloudy * cloudy) * (1.0 - 0.75 * rift) * (0.05 + 0.08 * core) * 0.75;   // hento usva tähtien seassa
    // tähdet: tiheä himmeä kerros (Linnunradassa tiheämpi) ja harva kirkas kerros
    // tähdet: himmeitä paljon (Linnunradassa tiheämmin), kirkkaita harvakseltaan
    vec2 c = pixCell(dq);
    vec3 st = starField(sd, d, 95.0, 0.966, 0.28, 0.0) + starField(sd, d, 38.0, 0.962, 0.85, 37.0);
    // Linnunrata tähdistä: vyön sisällä pikselikokoisia tähtiä moninkertaisesti tiheämmin, tähtipilvissä tiheimmin,
    // pölykaistaleessa ei juuri lainkaan. Tähtiä ei tallenneta: hajautusfunktio päättää pikseli kerrallaan.
    float md = band * (0.25 + 0.75 * cloudy * cloudy) * (1.0 - 0.92 * rift);
    vec3 mws = starField(sd, d, 230.0, 1.0 - 0.5 * md, 0.3 + 0.22 * core, 13.0) + starField(sd, d, 150.0, 1.0 - 0.25 * md, 0.42 + 0.2 * core, 29.0);
    mw = dither(mw, c, 90.0);                                // porrastettu sävy (pikselitaide)
    col += ((mw + mws) * (1.0 - 0.75 * aurora) + st) * clear;   // revontulten aikana Linnunrata väistyy
    // tähdenlento: yhden pikselin juova, kirkkain päässä
    if (mA > 0.0) {
      vec3 ab = mHead - mTail; float tt = clamp(dot(dq - mTail, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0);
      float dd = length(dq - (mTail + ab * tt));
      float ln = step(dd, PX * 0.52) * tt * tt;   // yhden pikselin yhtenäinen juova, häntä himmenee
      col += vec3(0.92, 0.96, 1.0) * ln * mA * 1.6 * clear / max(night, 0.01);
    }
  }
  // Kirjokansi kiertyy Pohjannaulan ympäri: tähtisumun pyörre, joka on kiinni tähtitaivaassa (kiertyy sen mukana).
  // Yöllä hehkuva, päivällä vain aavistus. Sisällä lämmin valkea, keskellä turkoosi, ulkona sinipunainen.
  {
    vec3 sd = starRot * d;
    float ca = dot(d, pole);
    if (ca > 0.68) {
      float ang = acos(clamp(ca, -1.0, 1.0));
      vec3 e = normalize(cross(vec3(0.0, 1.0, 0.0), pole)), nn = cross(pole, e);
      float phi = atan(dot(sd, nn), dot(sd, e));
      float n1 = fbm3(sd * 7.0), n2 = fbm3(sd * 22.0 + 5.0), rid = 1.0 - abs(fbm3(sd * 13.0 + 2.0) * 2.0 - 1.0);
      float ph = 2.0 * phi - 3.6 * log(max(ang, 0.003) / 0.03) + (n1 - 0.5) * 2.2 + time * 0.004;
      float arms = pow(0.5 + 0.5 * cos(ph), 2.5);
      float env = smoothstep(0.0, 0.05, ang) * exp(-ang / 0.3) * smoothstep(0.8, 0.45, ang);
      float lane = smoothstep(0.75, 0.95, 0.5 + 0.5 * cos(ph + 1.25)) * smoothstep(0.45, 0.65, n2);
      vec3 vc = mix(vec3(1.0, 0.9, 0.72), vec3(0.22, 0.78, 0.74), smoothstep(0.03, 0.14, ang));
      vc = mix(vc, vec3(0.42, 0.3, 0.88), smoothstep(0.14, 0.34, ang));
      float neb = env * (0.12 + arms * 1.0) * (0.25 + 1.2 * n1 * n2 * 2.0 + 0.6 * pow(rid, 6.0) * arms) * (1.0 - 0.75 * lane);
      float vis = (1.0 - moonA * 0.8) * (1.0 - cloudC) * (1.0 - cloud * 0.7);
      col += vc * neb * (0.02 + 0.3 * night) * vis;
      // tähtiä pyörteen käsivarsissa moninkertaisesti tiheämmin
      if (night > 0.01) col += starField(sd, d, 170.0, 1.0 - min(0.06, 0.2 * arms * env * (1.0 - lane)), 0.5, 71.0) * night * vis;
    }
  }
  // valoutu maailmanpylvään ympärillä
  col += pillarGlowAt(d) * (1.0 - cloudC * 0.6);
  // Pohjannaula: taivaankansi on naulattu siihen maailmanpylvään yläpäähän
  col += vec3(1.0, 0.95, 0.82) * nailAt(d) * (1.0 - cloudC * 0.9);
  // Revontulet (SKY_COMMON): pystysuorat verhot korkeuskerroksina, täysin sileä valo
  col += auroraAt(d, cloudC);
  gl_FragColor = vec4(myrsky(col, d), 1.0);
  #include <colorspace_fragment>
}`;

const DAY_TOP = new THREE.Color(0x4f86c6), DAY_HOR = new THREE.Color(0xc4d6df);
const DUSK_TOP = new THREE.Color(0x3a4a80), DUSK_HOR = new THREE.Color(0xf0905a);
const _rusko = new THREE.Color(0xe8743a), _hehku = new THREE.Color(0.95, 0.42, 0.14);
const NIGHT_TOP = new THREE.Color(0x010207), NIGHT_HOR = new THREE.Color(0x141f2b);

const _dark = new THREE.Color();
export class Sky {
  constructor(scene) {
    this.scene = scene;
    this.t = 0.3;
    this.day = 1;
    this.dayLength = 1200;   // vuorokausi 20 min: aurinko taivaalla 10 min (t 0,25-0,75), yö 10 min
    this.flash = 0; this.valahdys = 0; this.salama = null;   // salama = { k, dir, valo } (ukkonen.js)
    this.auroraBoost = 0;
    this.elapsed = 0;
    this.uniforms = {
      top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() },
      night: { value: 0 }, time: { value: 0 }, aurora: { value: 0 }, cloud: { value: 0 }, ilta: { value: 0 }, syvyys: { value: 0 }, synk: { value: 0 }, salama: { value: new THREE.Vector4(0, 1, 0, 0) },
      starRot: { value: new THREE.Matrix3() }, moonTex: { value: moonTexture() }, mPhase: { value: 0.5 }, mHead: { value: new THREE.Vector3() }, mTail: { value: new THREE.Vector3() }, mA: { value: 0 },
      pole: { value: new THREE.Vector3(0, Math.sin(POLE_EL), -Math.cos(POLE_EL)) },   // Pohjannaula: napa pohjoisessa 62° korkeudella
    };
    this.aur = null;       // revontulitapahtuma { t, dur, peak }
    this.auroraLevel = 0;
    this.met = null;       // tähdenlento { t, dur, s, dir, len }
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.uniforms, side: THREE.BackSide, depthWrite: false, fog: false });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), mat);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = 100;   // vasta maailman jälkeen: metsän ja maan peittämää taivasta ei lasketa
    scene.add(this.dome);
    this.pillar = new WorldPillar(scene, this.uniforms);   // maailmanpylväs pohjoisessa, yläpää Pohjannaulassa

    this.sun = new THREE.DirectionalLight(0xffffff, 2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -65; sc.right = sc.top = 65; sc.near = 1; sc.far = 360;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.06;
    this.sun.shadow.radius = 3;
    scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x4a4030, 1);
    scene.add(this.hemi);
    this.sunDir = new THREE.Vector3();
    this.fogColor = new THREE.Color(); this.fogSun = new THREE.Color(); this.rayColor = new THREE.Color();
    this.fogDensity = 0.006; this.mist = 0.3;
    this.sunSpread = 5;
    this.forest = 0; // 0..1, kuinka tiheää metsää kameran ympärillä on (havu + aarni)
    this.deep = 0;   // 0..1, kuinka syvällä aarnimetsässä ollaan (vain aarni) -> hämärä ja valopylväät
    this.lehto = 0;  // 0..1, koivulehdon osuus kameran ympärillä -> kirkas, lämmin ja värikäs kesävalo
    this.bog = 0;    // 0..1, suon osuus kameran ympärillä -> matala usva ja tumma humusvesi
    this.isNight = false;
    this.night = 0;
    this.update(0, new THREE.Vector3(), null);
  }

  update(dt, center, camera) {
    const prev = this.t;
    this.t += dt / this.dayLength;
    if (this.t >= 1) this.t -= 1;
    if (prev < 0.25 && this.t >= 0.25) this.day++;
    // kuun vaihe arvotaan joka päivä (siemen päivän numerosta, joten sama yö näyttää aina samalta; myös latauksen jälkeen)
    { const h = Math.sin(this.day * 127.1 + 31.7) * 43758.5453; this.uniforms.mPhase.value = 0.08 + (h - Math.floor(h)) * 0.84; }
    this.elapsed += dt;

    const ang = (this.t - 0.25) * Math.PI * 2;
    const sd = this.sunDir.set(Math.cos(ang), Math.sin(ang), 0.35).normalize();
    // Siirtymät pitkiä ja pehmeitä: hämärä alkaa jo auringon ollessa matalalla ja syvenee yöksi vasta
    // horisontin alla (noin 2 min kumpaankin suuntaan). Ennen koko vaihto kesti ~35 s ja näytti portaittaiselta.
    const night = smooth(0.22, -0.32, sd.y);
    this.night = night;
    this.isNight = sd.y < -0.08;
    const dusk = (1 - smooth(0, 0.55, Math.abs(sd.y))) * (1 - night * 0.6);

    const top = this.uniforms.top.value.copy(DAY_TOP).lerp(NIGHT_TOP, night).lerp(DUSK_TOP, dusk * 0.6);
    const hor = this.uniforms.hor.value.copy(DAY_HOR).lerp(NIGHT_HOR, night).lerp(DUSK_HOR, dusk * 0.7);
    // Kuvan ilme (tyyli.js): iltaruskossa syvempi taivas, yöllä täysikuu valaisee enemmän kuin uusikuu
    const ilme = TYYLI.uIlme.value, rusko = ilme * dusk * (1 - night) * smooth(-0.12, 0.02, sd.y);
    this.uniforms.ilta.value = Math.min(1, rusko * 0.75); this.uniforms.syvyys.value = [0, 0.16, 0.42][ilme] * (1 - night);
    top.multiplyScalar((1 - rusko * 0.2) * (1 - [0, 0.07, 0.24][ilme] * (1 - night))); hor.lerp(_rusko, Math.min(0.5, rusko * 0.32)).multiplyScalar(1 - rusko * 0.08);
    this.uniforms.sunDir.value.copy(sd);
    this.uniforms.night.value = night;
    this.uniforms.time.value = this.elapsed;
    this.updateNightSky(dt, night);
    // Sumu: horisontin väri, sinertävä varjopuolella; auringon puolella lämmin hehku
    this.fogColor.copy(hor).lerp(new THREE.Color(0.32, 0.45, 0.55), 0.35 * (1 - night)).lerp(top, 0.1);
    this.fogSun.setRGB(1.0, 0.78 - dusk * 0.2, 0.5 - dusk * 0.25).multiplyScalar((1 - night) * 1.3).lerp(_hehku, Math.min(1, rusko * 0.6)).lerp(this.fogColor, night);
    this.fogDensity = 0.0019 + night * 0.0105 + dusk * 0.0012;
    this.mist = 0.02 + dusk * 0.18 + night * 0.1;
    if (sd.y > 0) this.rayColor.setRGB(1.0, 0.82 - dusk * 0.2, 0.55 - dusk * 0.25).multiplyScalar(2.6);
    else this.rayColor.setRGB(0.35, 0.45, 0.75).multiplyScalar(0.5 * night);
    // Metsän sisällä: sakeampi, viileämpi ja tummempi usva; voimakkaammat valonsäteet latvuston aukoista
    const F = this.forest, day = 1 - night;
    // Valheim-tyyli: varjon puolella sinivihreä usva, auringon suunnassa lämmin kultainen hehku
    this.fogColor.lerp(new THREE.Color(0.13, 0.25, 0.3).multiplyScalar(0.4 + 0.6 * day), F * 0.6);
    this.fogSun.lerp(new THREE.Color(1.0, 0.62, 0.32).multiplyScalar(1.05 * day), F * 0.6 * (1 - night));
    this.sunSpread = 5 - F * 3.2;   // metsässä auringon hehku leviää laajemmalle
    // Usva vain kevyesti: aarnimetsä hämärtyy valosta, ei paksusta sumusta
    const D = this.deep;
    this.fogDensity += F * 0.0008 + D * 0.0016;          // aarnimetsä: salaperäisempi, sakeampi usva
    this.mist += F * 0.03 + D * 0.11;
    // Suo: maata myötäilevä usva, sakeimmillaan aamulla ja illalla
    const B = this.bog;
    this.fogDensity += B * 0.0005;
    this.mist += B * (0.09 + dusk * 0.3);
    // Koivulehto: kirkas, lämmin ja vihreä kesätunnelma (valoa tulee maahan asti, ei sinistä metsäusvaa)
    const L = this.lehto * day;
    this.fogColor.lerp(new THREE.Color(0.62, 0.78, 0.6), L * 0.45);
    this.fogSun.lerp(new THREE.Color(1.0, 0.86, 0.5).multiplyScalar(1.3), L * 0.6);
    // Sää ja kehittäjätyökalujen sumukerroin
    const W = this.weather || { fog: 1, mist: 0, cloud: 0 };
    this.fogDensity *= W.fog * (this.fogMul ?? 1);
    this.mist = (this.mist + W.mist) * Math.min(2, this.fogMul ?? 1);
    this.uniforms.cloud.value = W.cloud;
    const fl = this.fogColor.r * 0.3 + this.fogColor.g * 0.4 + this.fogColor.b * 0.3;
    this.fogColor.lerp(new THREE.Color(fl, fl * 1.02, fl * 1.06), W.cloud * 0.5);
    this.fogSun.lerp(this.fogColor, W.cloud * 0.7);
    this.rayColor.multiplyScalar(1 - W.cloud * 0.8);
    this.rayColor.multiplyScalar(1 + F * 0.8 + D * 1.2);
    // Yön tumma usva (ohje 620): usva on taivaanrantaa tummempi, joten metsä katoaa siihen ja latvat piirtyvät taivasta vasten
    this.fogColor.multiplyScalar(1 - night * (0.72 - 0.4 * Math.max(F * 0.6, D))); this.fogSun.multiplyScalar(1 - night * (0.72 - 0.4 * Math.max(F * 0.6, D)));
    // Myrskypilvien alla on hämärää; salama valaisee hetkeksi usvan ja sateen
    const S = this.salama, sk = S ? S.k : 0, sy = W.synk || 0, my = this.myrskyYo = sy * night * (1 - (this.cave || 0)); this.valahdys = Math.max(this.flash, sk);
    this.uniforms.synk.value = sy; if (S) this.uniforms.salama.value.set(S.dir.x, S.dir.y, S.dir.z, sk); else this.uniforms.salama.value.w = 0;
    this.fogColor.multiplyScalar((1 - 0.6 * sy * (1 - night * 0.8)) * (1 - 0.3 * my)); this.fogDensity += 0.006 * my;   // myrsky-yönä kaukaisuus katoaa (ohje 649)
    this.fogSun.lerp(this.fogColor, sy);
    if (sk > 0) { const v = sk * (0.35 + 0.65 * S.valo) * 0.34 * (1 - 0.5 * my); this.fogColor.r += v * (0.66 + 0.1 * my); this.fogColor.g += v * (0.76 + 0.08 * my); this.fogColor.b += v; this.fogSun.copy(this.fogColor); }
    if (this.scene.fog) this.scene.fog.color.copy(this.fogColor);

    const cx = Math.round(center.x / 2) * 2, cz = Math.round(center.z / 2) * 2;
    if (sd.y > 0) {
      this.sun.position.set(cx + sd.x * 170, center.y + sd.y * 170, cz + sd.z * 170);
      this.sun.color.setRGB(1, 0.92 - dusk * 0.25 - rusko * 0.07, 0.8 - dusk * 0.4 - rusko * 0.1);
      this.sun.intensity = 3.2 * smooth(0, 0.35, sd.y) * (1 - this.deep * 0.25) * (1 - W.cloud * 0.6) * (1 - sy * 0.62) * (1 + this.lehto * 0.22);
      if (this.lehto > 0) this.sun.color.r = Math.min(1, this.sun.color.r), this.sun.color.b *= 1 - this.lehto * 0.12;
    } else {
      this.sun.position.set(cx - sd.x * 170, center.y - sd.y * 170, cz - sd.z * 170);
      this.sun.color.setRGB(0.55, 0.65, 1.0);
      this.sun.intensity = 0.36 * smooth(0.04, 0.4, -sd.y) * (1 + ilme * (0.5 * (0.5 - 0.5 * Math.cos(this.uniforms.mPhase.value * Math.PI * 2)) - 0.1)) * (ilme > 1 ? 1.5 : 1);
    }
    this.sun.target.position.set(cx, center.y, cz);
    this.flash = Math.max(0, this.flash - dt * 4);
    this.hemi.intensity = (1.0 - night * 0.82) * (1 - this.forest * 0.2 - this.deep * 0.5) * (1 - W.cloud * 0.2) * (1 - sy * 0.46 * (1 - night)) * (1 + this.lehto * 0.18) + this.flash * 3 + (S ? sk * (0.6 + 3.4 * S.valo) * (1 - 0.6 * my) : 0);   // yöllä salama jättää puut mustiksi siluiteiksi
    this.hemi.color.setRGB(0.75, 0.84, 1.0).lerp(new THREE.Color(0.3, 0.38, 0.62), night);
    this.hemi.groundColor.setRGB(0.3, 0.26, 0.18).lerp(new THREE.Color(0.05, 0.06, 0.1), night);
    // Luolassa (ohje 294): ei päivänvaloa, vain aavistus hajavaloa, ja kauempana pimeys nielee kaiken
    const K = this.cave || 0;
    if (K > 0) {
      const dark = _dark.setRGB(0.0035, 0.0045, 0.005);
      this.fogColor.lerp(dark, K); this.fogSun.lerp(dark, K); this.rayColor.multiplyScalar(1 - K);
      this.fogDensity += (0.03 - this.fogDensity) * K; this.mist *= 1 - K;
      this.sun.intensity *= 1 - K; this.hemi.intensity += (0.17 - this.hemi.intensity) * K;
      this.hemi.color.lerp(_dark.setRGB(0.5, 0.68, 0.74), K); this.hemi.groundColor.lerp(_dark.setRGB(0.3, 0.34, 0.34), K);
      if (this.scene.fog) this.scene.fog.color.copy(this.fogColor);
    }
    if (camera) this.dome.position.copy(camera.position);
    this.pillar.update(camera);
  }

  // Revontulet (satunnainen tapahtuma), tähtitaivaan kierto ja tähdenlennot
  updateNightSky(dt, night) {
    const W = this.weather || { cloud: 0 };
    if (!this.aur && night > 0.7 && Math.random() < dt / 900) this.startAurora();
    let env = 0;
    if (this.aur) {
      const a = this.aur; a.t += dt;
      env = smooth(0, 25, a.t) * (1 - smooth(a.dur - 30, a.dur, a.t)) * a.peak;
      if (a.t >= a.dur || night < 0.2) this.aur = null;
    }
    this.auroraLevel = Math.max(env, this.auroraBoost * 0.6);
    this.uniforms.aurora.value = this.auroraLevel * night;
    // taivas kiertyy kerran vuorokaudessa navan ympäri (napa pohjoisessa 62° korkeudella)
    this._pole = this.uniforms.pole.value;
    this.uniforms.starRot.value.setFromMatrix4(new THREE.Matrix4().makeRotationAxis(this._pole, this.t * Math.PI * 2));
    // tähdenlento: harvinainen, keskimäärin noin neljän minuutin välein selkeänä yönä
    if (!this.met && night > 0.6 && W.cloud < 0.6 && Math.random() < dt / 240) {
      const az = Math.random() * Math.PI * 2, el = 0.45 + Math.random() * 0.75;
      const s = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
      const dir = new THREE.Vector3().randomDirection().projectOnPlane(s).normalize();
      if (dir.y > 0) dir.y *= -0.5;   // useimmiten alaspäin
      this.met = { t: 0, dur: 0.45 + Math.random() * 0.6, s, dir: dir.normalize(), len: 0.12 + Math.random() * 0.22 };
    }
    const u = this.uniforms;
    if (this.met) {
      const m = this.met; m.t += dt;
      const p = m.t / m.dur;
      const at = (q) => m.s.clone().addScaledVector(m.dir, q * m.len).normalize();
      u.mHead.value.copy(at(Math.min(1, p))); u.mTail.value.copy(at(Math.max(0, p - 0.3)));
      u.mA.value = Math.sin(Math.PI * Math.min(1, p)) * (0.6 + 0.4 * Math.random());
      if (p >= 1.15) { this.met = null; u.mA.value = 0; }
    } else u.mA.value = 0;
  }
  startAurora(peak = 0.75 + Math.random() * 0.25, dur = 120 + Math.random() * 180) { this.aur = { t: 0, dur, peak }; }

}
