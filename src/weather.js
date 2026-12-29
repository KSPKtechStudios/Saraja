// Sää: jokainen säätila on joukko arvoja, ja muutokset liukuvat pehmeästi. Sky, tuuli, sade ja jälkikäsittely lukevat ne `cur`-oliosta.
// Sateen vaiheet (ohje 635): tihku, sade, rankkasade, ukkonen ja ukkosmyrsky. Automaattitilassa ne tulevat jaksoina: myrskyn edellä taivas
// tummuu, tuuli tyyntyy ja kaukana välkkyy, sitten sade iskee kerralla ja lopuksi hiipuu tihkuksi. Märkyys ja höyry jäävät hetkeksi jäljelle.
// rain = pisaroiden määrä, rankka = kaatosateen voima (vesiverhot, pärske, höyry), synk = myrskypilvien synkkyys, ukko = salamoiden tiheys (ukkonen.js).
import * as THREE from 'three';
import { A } from './asetukset.js';

export const PRESETS = {
  selkea: { name: 'Selkeä', fog: 0.75, mist: 0, cloud: 0.15, wind: 0.0, gust: 1.0, rain: 0 },
  pilvi: { name: 'Pilvinen', fog: 1.1, mist: 0.04, cloud: 0.8, wind: 0.04, gust: 1.0, rain: 0 },
  usva: { name: 'Usva', fog: 3.2, mist: 0.45, cloud: 0.55, wind: 0.0, gust: 0.4, rain: 0 },
  tuuli: { name: 'Tuulinen', fog: 0.9, mist: 0, cloud: 0.45, wind: 0.16, gust: 1.6, rain: 0 },
  tihku: { name: 'Tihku', fog: 1.5, mist: 0.1, cloud: 0.85, wind: 0.03, gust: 0.8, rain: 0.22 },
  sade: { name: 'Sade', fog: 1.7, mist: 0.12, cloud: 0.95, wind: 0.1, gust: 1.2, rain: 0.6, synk: 0.2 },
  rankka: { name: 'Rankkasade', fog: 2.3, mist: 0.18, cloud: 1.0, wind: 0.17, gust: 1.4, rain: 0.95, rankka: 0.8, synk: 0.6 },
  enne: { name: 'Myrsky nousee', fog: 1.2, mist: 0.03, cloud: 1.0, wind: 0.02, gust: 0.7, rain: 0, synk: 0.85, ukko: 0.25 },
  ukkonen: { name: 'Ukkonen', fog: 1.5, mist: 0.06, cloud: 1.0, wind: 0.24, gust: 1.8, rain: 0.5, rankka: 0.12, synk: 0.85, ukko: 0.6 },
  myrsky: { name: 'Ukkosmyrsky', fog: 2.0, mist: 0.12, cloud: 1.0, wind: 0.44, gust: 2.4, rain: 1, rankka: 1, synk: 1, ukko: 1 },
};
const AVAIMET = ['fog', 'mist', 'cloud', 'wind', 'gust', 'rain', 'rankka', 'synk', 'ukko'];
const AUTO_WEIGHTS = [['selkea', 34], ['pilvi', 25], ['usva', 10], ['tuuli', 11], ['sade', 11], ['rankka', 5], ['myrsky', 7]];
const rnd = (a, b) => a + Math.random() * (b - a);
// Jaksot: [säätila, kesto s, siirtymän hitaus s]. Hitaus kertoo, kuinka äkkiä vaihe alkaa.
const JAKSOT = {
  sade: () => [['tihku', rnd(20, 45), 18], ['sade', rnd(110, 260), 20], ['tihku', rnd(25, 60), 20]],
  rankka: () => [['sade', rnd(20, 40), 14], ['rankka', rnd(80, 170), 6], ['sade', rnd(30, 70), 14], ['tihku', rnd(30, 60), 20]],
  myrsky: () => [['enne', rnd(40, 70), 14], ['ukkonen', rnd(15, 45), 7], ['myrsky', rnd(110, 210), 5], ['ukkonen', rnd(30, 70), 14], ['sade', rnd(30, 60), 18], ['tihku', rnd(25, 50), 20]],
};

// Sadekatto varjostimille: rakennusten katot ruuduittain (builds.sadekatto). x0, z0 ja ruudun koko; H = katon korkeus.
const KN = 104;
export const kattoU = { tKatto: { value: null }, kattoO: { value: new THREE.Vector4(0, 0, 0.5, 0) } };   // w = 1: kattoja on
{ const t = kattoU.tKatto.value = new THREE.DataTexture(new Float32Array(KN * KN).fill(-1e9), KN, KN, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; }
export const KATTO_GLSL = `
  uniform highp sampler2D tKatto; uniform vec4 kattoO;
  float kattoY(vec2 p){ if (kattoO.w < 0.5) return -1e9; vec2 q = (p - kattoO.xy) / kattoO.z; if (q.x < 0.0 || q.y < 0.0 || q.x >= ${KN}.0 || q.y >= ${KN}.0) return -1e9; return texelFetch(tKatto, ivec2(q), 0).r; }`;
let kattoOn = null, kx = 0, kz = 0, kl = null, kn = 0;
function paivitaKatto(K) {
  kattoU.kattoO.value.w = K ? 1 : 0; if (!K) { kattoOn = null; return; }
  if (kattoOn === K && kx === K.x0 && kz === K.z0 && kl === K.lista && kn === K.n) return;
  kattoOn = K; kx = K.x0; kz = K.z0; kl = K.lista; kn = K.n;
  const t = kattoU.tKatto.value; t.image.data.set(K.H); t.needsUpdate = true; kattoU.kattoO.value.set(K.x0, K.z0, K.D, 1);
}

// Sade: tuhansia pisarajuovia kameran ympärillä. Paikat laskee näytönohjain, joten määrä ei rasita prosessoria.
const BOX = [40, 26, 40], MAX = 11000;
class Rain {
  constructor(scene) {
    const geo = new THREE.InstancedBufferGeometry(), S = new Float32Array(MAX * 4);
    for (let i = 0; i < MAX * 4; i++) S[i] = Math.random();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.setAttribute('siemen', new THREE.InstancedBufferAttribute(S, 4)); geo.instanceCount = 0; this.geo = geo;
    const U = this.U = { siirto: { value: new THREE.Vector3() }, suunta: { value: new THREE.Vector3(0, -1, 0) }, pituus: { value: 0.6 }, paksuus: { value: 0.01 }, vari: { value: new THREE.Color() }, peitto: { value: 0 }, px: { value: 0.001 }, ...kattoU };
    this.mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 siemen; uniform vec3 siirto; uniform vec3 suunta; uniform float pituus; uniform float paksuus; uniform float px; varying float vA; varying float vY; varying float vX; ${KATTO_GLSL}
        void main(){
          vec3 B = vec3(${BOX.map((v) => v.toFixed(1)).join(', ')}), c = cameraPosition;
          vec3 p = mod(siemen.xyz * B + siirto * (0.86 + 0.28 * siemen.w) - c, B) - B * 0.5; float r = length(p.xz);
          p += c + vec3(0.0, 3.0, 0.0);
          float iso = 0.7 + 0.6 * siemen.w; vec3 e = -suunta * pituus * iso, k = p - c;
          vec3 s = normalize(cross(suunta, k)); float d = length(k), w = max(paksuus * iso, d * px * 1.5);
          vA = min(1.0, paksuus * iso / (d * px * 1.1)) *  smoothstep(1.2, 3.6, d) * (1.0 - smoothstep(14.0, 20.0, r)); vY = position.y; vX = position.x * 2.0;
          vec3 q = p + e * position.y + s * position.x * w;
          if (p.y < kattoY(p.xz) || vA < 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
        }`,
      fragmentShader: `uniform vec3 vari; uniform float peitto; varying float vA; varying float vY; varying float vX;
        void main(){ gl_FragColor = vec4(vari, peitto * vA * (1.0 - vX * vX) * (0.35 + 0.65 * (1.0 - vY)) * smoothstep(0.0, 0.08, vY)); }` });
    this.lines = new THREE.Mesh(geo, this.mat); this.lines.frustumCulled = false; this.lines.visible = false; scene.add(this.lines);
  }

  update(dt, W, sky, wind) {
    const amount = W.rain, r = W.rankka;
    this.lines.visible = amount > 0.02; if (!this.lines.visible) return;
    const maara = { vahan: 0.3, normaali: 0.6 }[A.sadetaso] ?? 1, vol = wind.z * (7 + 7 * r), fall = 13 + amount * 6 + r * 5, U = this.U;
    this.geo.instanceCount = Math.floor(MAX * maara * Math.min(1, amount * 0.62 + r * 0.4));
    const vx = wind.x * vol, vz = wind.y * vol, S = U.siirto.value; S.x = (S.x + vx * dt) % 4e4; S.y = (S.y - fall * dt) % 2.6e4; S.z = (S.z + vz * dt) % 4e4;
    U.suunta.value.set(vx, -fall, vz).normalize(); U.pituus.value = 0.35 + amount * 0.35 + r * 0.45; U.paksuus.value = 0.0095 + 0.003 * amount + 0.001 * r;
    const valo = (0.17 + 0.83 * (1 - sky.night)) * (1 - W.cloud * 0.12) * (1 - W.synk * 0.42) + sky.valahdys * 1.6;
    U.vari.value.setRGB(0.62, 0.69, 0.76).multiplyScalar(valo * 0.95); U.peitto.value = 0.62 - 0.1 * r;
    U.px.value = 2 * Math.tan((this.fov || 60) * Math.PI / 360) / (this.korkeus || 1080);
  }
}

export class Weather {
  constructor(scene) {
    this.mode = 'auto';
    this.target = 'selkea';
    this.cur = Object.fromEntries(AVAIMET.map((k) => [k, PRESETS.selkea[k] || 0])); this.cur.marka = this.cur.hoyry = 0;
    this.timer = 200 + Math.random() * 200; this.jakso = []; this.hitaus = 25;
    this.rain = new Rain(scene);
  }

  set(mode) {
    this.mode = mode; this.jakso = [];
    if (mode !== 'auto') this.target = mode;
    else this.timer = 1;
  }

  pickAuto(sky) {
    const morning = sky.t > 0.2 && sky.t < 0.36;
    let total = 0;
    const list = AUTO_WEIGHTS.map(([k, w]) => { const ww = k === 'usva' ? w * (morning || sky.isNight ? 2 : 0.3) : w; total += ww; return [k, ww]; });
    let r = Math.random() * total;
    for (const [k, w] of list) { r -= w; if (r <= 0) return k; }
    return 'selkea';
  }
  // Seuraava vaihe: jakson seuraava osa tai uusi sää
  vaihda(sky) {
    if (!this.jakso.length) { const k = this.pickAuto(sky); this.jakso = JAKSOT[k]?.() || [[k, rnd(150, 410), 25]]; this.kuuro = 0.42 + Math.random() * 0.28; this.kuuroT = 0; }
    const ennen = this.target; [this.target, this.timer, this.hitaus] = this.jakso.shift(); if (ennen === 'enne') this.puuska = true;   // myrskyn etureuna: kova puuska juuri ennen sadetta
  }

  update(dt, sky, camera, wind, katto) {
    const auto = this.mode === 'auto', C = this.cur;
    if (auto) {
      this.timer -= dt; if (this.timer <= 0) this.vaihda(sky);
      // jokainen kuuro on erilainen, ja voimakkuus elää kuuron aikana (ohje 463)
      if ((this.kuuroT = (this.kuuroT ?? 0) - dt) <= 0) { this.kuuroT = 25 + Math.random() * 35; this.voima = Math.max(0.35, Math.min(0.8, (this.kuuro ?? 0.55) + (Math.random() - 0.5) * 0.3)); }
    }
    const tgt = PRESETS[this.target], k = Math.min(1, dt / (auto ? this.hitaus : 2.5));
    for (const key of AVAIMET) { let v = tgt[key] || 0; if (key === 'rain' && auto && this.target === 'sade') v = this.voima; C[key] += (v - C[key]) * k; }
    // Märkyys kertyy sateessa ja kuivuu hitaasti; höyry nousee kaatosateessa ja viipyy maassa sen jälkeen
    C.marka += ((C.rain > 0.05 ? Math.min(1, 0.45 + C.rain * 0.7) : 0) - C.marka) * Math.min(1, dt / (C.rain > 0.05 ? 14 : 110));
    { const h = Math.max(C.rankka, C.rain * 0.3); C.hoyry += (h - C.hoyry) * Math.min(1, dt / (h > C.hoyry ? 7 : 55)); }
    this.rain.fov = camera.fov; this.rain.update(dt, C, sky, wind); paivitaKatto(C.rain > 0.02 || C.marka > 0.02 ? katto : null);
  }
}
