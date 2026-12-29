// Tiheä ruohikko pelaajan ympärillä: ristikkäisiä pikselitekstuurikortteja, jotka heiluvat tuulessa.
// Ruoho rakennetaan 16 m laikkuina ja puretaan, kun pelaaja liikkuu kauemmas.
import { sisaan } from './liitos.js';
import * as THREE from 'three';
import { lapivalo } from './tyyli.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BIOME } from './terrain.js';
import { Caves } from './caves.js';
import { hash2 } from './noise.js';
import { grassBladeTexture, fernTexture, cottonGrassTexture } from './textures.js';
import { wind, windState, cameraFade, grassPhase, grassTrampleGLSL, trampleMap, TRAMPLE_UNIFORMS, MAA_U } from './materials.js';
import { surface } from './world.js';

const PATCH = 16, CELL = 0.8;
const POIMITTAVA = new Set(['risu', 'kelorisu', 'pikkukivi']);
const smooth01 = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const DENSITY = { [BIOME.NIITTY]: 0.9, [BIOME.HAVU]: 0.13, [BIOME.SUO]: 0.9, [BIOME.RANTA]: 0.22, [BIOME.TUNTURI]: 0.25, [BIOME.MERI]: 0, [BIOME.AARNI]: 0.3, [BIOME.LEHTO]: 0.6, [BIOME.VAARA]: 0.1 };   // metsässä harvaa (ei nurmikkoa)
const FERNS = { [BIOME.HAVU]: 0.03, [BIOME.AARNI]: 0.07, [BIOME.LEHTO]: 0.6 };   // lehdossa saniaiset tiheässä

// Saniainen: 9 eripituista lehteä säteittäin. Lehti nousee tyvestä kaarena, levittäytyy ulospäin ja taipuu kärjestä
// alas; lehden pinta on vaakatasossa (lehdykät näkyvät sivuille, ei pystysuoria levyjä).
function makeFern() {
  const parts = [];
  const N = 9;
  for (let i = 0; i < N; i++) {
    const L = 0.75 + ((i * 37) % 10) / 10 * 0.45;      // pituusvaihtelu
    const p = new THREE.PlaneGeometry(0.42, 1, 1, 8);
    const pos = p.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const t = pos.getY(k) + 0.5, x = pos.getX(k);  // t: 0 tyvi .. 1 kärki
      const out = L * (0.12 + 0.88 * t);               // ulospäin
      const up = L * (1.05 * t - 0.95 * t * t) + 0.05; // kaari: nousee ja taipuu
      const narrow = 0.35 + 0.65 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.95 + 0.15);
      pos.setXYZ(k, x * narrow, up, out);              // pinta vaakatasossa, lehdykät sivuille
    }
    p.rotateY(i / N * Math.PI * 2 + (i % 3) * 0.25);
    parts.push(p);
  }
  const g = mergeGeometries(parts);
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}

// flat = kuinka paljon kasvi lyttääntyy, kun sen päältä kävellään (ruoho paljon, tupasvilla vähemmän; saniainen 0 = ei taitu)
function cardMaterial(tex, key, sway, flat = 0.92) {
  const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = wind;
    sh.uniforms.uWind = windState;
    sh.uniforms.uPhase = grassPhase; sh.uniforms.uMatala = MAA_U.uMatala;
    sh.uniforms.uTrampleTex = trampleMap.tex; sh.uniforms.uTrampleOrigin = trampleMap.origin; sh.uniforms.uTrampleSize = trampleMap.size; sh.uniforms.uTrampleMove = trampleMap.move;
    sh.vertexShader = 'uniform float uTime;\nuniform vec4 uWind;\nuniform float uPhase;\nuniform vec4 uMatala;\n' + TRAMPLE_UNIFORMS + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = instanceMatrix[3].xyz;
      vec3 wLocal = normalize(transpose(mat3(instanceMatrix)) * vec3(uWind.x, 0.0, uWind.y));
      float k = uv.y * uv.y * ${sway.toFixed(3)};
      float ph = uPhase + ip.x * 0.31 + ip.z * 0.23;   // kerrytetty vaihe (ei hyppyjä puuskissa)
      transformed.x += (sin(ph) * 0.14 + sin(ph * 2.7) * 0.04) * k * (0.35 + uWind.z * 2.0);
      transformed.z += cos(ph * 0.8) * 0.08 * k * (0.35 + uWind.z);
      // puuskassa ruoho kaatuu tuulen suuntaan, aaltoillen
      float wave = 0.7 + 0.3 * sin(uTime * 3.0 - dot(ip.xz, vec2(uWind.x, uWind.y)) * 0.25);
      transformed += wLocal * uWind.z * 0.5 * k * wave;
      transformed.y -= uWind.z * 0.15 * k * wave;
      ${flat > 0 ? grassTrampleGLSL(1.4 * flat) : ''}
      transformed.y *= 1.0 - 0.72 * uMatala.w * (1.0 - smoothstep(uMatala.z * 0.55, uMatala.z, distance(ip.xz, uMatala.xy)));   // lapio kädessä matala ruoho, jotta korkeusviivat näkyvät`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''));
    lapivalo(sh);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

function makeCard() {
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const p = new THREE.PlaneGeometry(1, 1);
    p.translate(0, 0.5, 0);
    p.rotateY(i * Math.PI / 3);
    parts.push(p);
  }
  const g = mergeGeometries(parts);
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); // valaistaan kuin maanpinta
  return g;
}

const BARE = 1.15;   // nuotion paljas ympyrä (m)

// Lattia peittää kohdan, jos ruoho ylettyisi siihen: laudan reunasta vähän yli, ja vain alle metrin korkeudella maasta (ohje 546)
const KORSI = 1.1, REUNA = 0.3;
const lattialla = (L, x, y, z) => L.some((b) => { if (y < b.y - KORSI) return false; const [u, v] = sisaan(b, x, z), A = b.ala; return u > A[0] - REUNA && u < A[1] + REUNA && v > A[2] - REUNA && v < A[3] + REUNA; });

export class Grass {
  constructor(scene, world) {
    this.scene = scene; this.world = world;
    this.patches = new Map(); this.lattiat = [];
    this.queue = [];
    this.radius = 46;
    this.last = null;
    this.geo = makeCard();
    const mat = cardMaterial(grassBladeTexture(), 'grass2', 1);
    this.fernGeo = makeFern();
    this.fernMat = cardMaterial(fernTexture(), 'fern4', 0.35, 0);   // saniainen ei lyty jalkoihin
    this.cottonMat = cardMaterial(cottonGrassTexture(), 'cotton2', 0.8, 0.6);
    this.mat = mat;
  }

  update(px, pz) {
    if (this.kasvut?.length) this.nouse();
    const cx = Math.floor(px / PATCH), cz = Math.floor(pz / PATCH);
    const key = cx + ',' + cz;
    const R = Math.ceil(this.radius / PATCH);
    if (key !== this.last) {
      this.last = key;
      const need = [];
      for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
        const mx = (cx + dx + 0.5) * PATCH - px, mz = (cz + dz + 0.5) * PATCH - pz;
        const d = Math.hypot(mx, mz);
        if (d > this.radius + PATCH * 0.7) continue;
        const k = (cx + dx) + ',' + (cz + dz);
        if (!this.patches.has(k) && this.job?.k !== k) need.push([d, cx + dx, cz + dz, k]);
      }
      need.sort((a, b) => a[0] - b[0]);
      this.queue = need;
      for (const [k, p] of this.patches) {
        const d = Math.hypot((p.cx + 0.5) * PATCH - px, (p.cz + 0.5) * PATCH - pz);
        if (d > this.radius + PATCH * 1.6) { this.drop(p); this.patches.delete(k); }
      }
    }
    // laikut riveittäin aikarajalla, ettei liikkuminen nyi
    const until = performance.now() + (this.queue.length > 60 ? 12 : 2);
    do {
      if (!this.job) {
        const nx = this.queue.shift();
        if (!nx) break;
        if (this.patches.has(nx[3])) continue;
        this.job = { k: nx[3], cx: nx[1], cz: nx[2], g: this.gen(nx[1], nx[2]) };
      }
      const s = this.job.g.next();
      if (s.done) { this.patches.set(this.job.k, s.value); this.job = null; }
    } while (performance.now() < until);
  }

  // Kasvaako kohdassa ruohotupas tai saniainen r metrin säteellä (sama arvonta kuin build())
  covered(x, z, r) {
    const T = this.world.terrain, seed = this.world.seed + 991, k = Math.ceil(r / CELL) + 1, ci = Math.floor(x / CELL), cj = Math.floor(z / CELL), b0 = T.biome(x, z);
    for (let gz = cj - k; gz <= cj + k; gz++) for (let gx = ci - k; gx <= ci + k; gx++) {
      if (Math.hypot((gx + hash2(gx, gz, seed + 1)) * CELL - x, (gz + hash2(gx, gz, seed + 2)) * CELL - z) > r) continue;
      const b = T.reuna.arvo(b0, (gx + hash2(gx, gz, seed + 1)) * CELL, (gz + hash2(gx, gz, seed + 2)) * CELL, hash2(gx, gz, seed + 41));
      if (hash2(gx, gz, seed) <= (DENSITY[b] || 0) || hash2(gx, gz, seed + 9) < (FERNS[b] || 0)) return true;
    }
    return false;
  }

  // Uusi nuotio: jo kasvanut ruoho pois tulen alta ja ympäriltä
  clearAt(x, z) { this.poista((px, py, pz) => (px - x) ** 2 + (pz - z) ** 2 < BARE * BARE); }
  // Lattiat muuttuivat (builds.js): uuden alta ruoho pois, puretun kohdalle se kasvaa takaisin
  asetaLattiat(L) {
    const vanhat = new Set(this.lattiat), uudet = new Set(L), lisaa = L.filter((b) => !vanhat.has(b)), pois = this.lattiat.filter((b) => !uudet.has(b)); this.lattiat = L; if (!lisaa.length && !pois.length) return;
    for (const [k, p] of this.patches) if (pois.some((b) => Math.abs(b.x / PATCH - p.cx - 0.5) < 0.62 && Math.abs(b.z / PATCH - p.cz - 0.5) < 0.62)) { this.drop(p); this.patches.delete(k); this.last = null; }
    if (lisaa.length) this.poista((x, y, z) => lattialla(lisaa, x, y, z));
    if (this.job) this.job.g = this.gen(this.job.cx, this.job.cz);   // kesken oleva laikku alusta
  }
  // Lapio paljasti maata: ruoho pois mullan kohdalta, ja reunan korret siirtyvät maan uuteen korkeuteen
  paljasta(x, z, r) {
    const T = this.world.terrain, m = new THREE.Matrix4(), O = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const p of this.patches.values()) {
      if (Math.abs((p.cx + 0.5) * PATCH - x) > PATCH / 2 + r + 1 || Math.abs((p.cz + 0.5) * PATCH - z) > PATCH / 2 + r + 1) continue;
      for (const im of [p.mesh, p.fern, p.cotton]) {
        if (!im) continue; let muuttui = false;
        for (let i = 0; i < im.count; i++) {
          im.getMatrixAt(i, m); const e = m.elements; if (!e[5] || (e[12] - x) ** 2 + (e[14] - z) ** 2 > r * r) continue; muuttui = true;
          if (T.paljas(e[12], e[14]) > 0.3) im.setMatrixAt(i, O); else { e[13] = T.height(e[12], e[14]) - 0.05; im.setMatrixAt(i, m); }
        }
        if (muuttui) im.instanceMatrix.needsUpdate = true;
      }
    }
    if (this.job) this.job.g = this.gen(this.job.cx, this.job.cz);
  }
  // Kuokka palautti ruohon: laikut luodaan uudestaan, ja uudet tuppaat nousevat maasta muutamassa sekunnissa
  kasvata(x, z, r) {
    const m = new THREE.Matrix4(), K = (e) => Math.round(e[12] * 50) + ':' + Math.round(e[14] * 50);
    for (const [k, p] of [...this.patches]) {
      if (Math.abs((p.cx + 0.5) * PATCH - x) > PATCH / 2 + r || Math.abs((p.cz + 0.5) * PATCH - z) > PATCH / 2 + r) continue;
      const oli = new Map(); for (const im of [p.mesh, p.fern, p.cotton]) if (im) for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); if (m.elements[5]) oli.set(K(m.elements), m.elements[5]); }
      const u = this.build(p.cx, p.cz), uudet = []; this.drop(p); this.patches.set(k, u);
      for (const im of [u.mesh, u.fern, u.cotton]) if (im) for (let i = 0; i < im.count; i++) {
        im.getMatrixAt(i, m); const e = m.elements, v = oli.get(K(e)); if (v >= e[5] * 0.98) continue;
        uudet.push({ im, i, m: m.clone(), a: v ? v / e[5] : 0.02, d: Math.random() * 1.6, t: 2.2 + Math.random() * 1.6 });
      }
      if (uudet.length) { this.kasvut = (this.kasvut || []).filter((q) => q.p !== p); this.kasvut.push({ k, p: u, t0: performance.now(), uudet }); this.nouse(); }
    }
  }
  nouse() {
    const T = this.world.terrain, m = new THREE.Matrix4(), nyt = performance.now();
    this.kasvut = this.kasvut.filter((K) => {
      if (this.patches.get(K.k) !== K.p) return false; const t = (nyt - K.t0) / 1000;
      K.uudet = K.uudet.filter((q) => { const e = q.m.elements; if (T.paljas(e[12], e[14]) > 0.3) return false; const s = Math.min(1, Math.max(0, (t - q.d) / q.t)), y = q.a + (1 - q.a) * s * s * (3 - 2 * s), l = 0.45 + 0.55 * y; m.copy(q.m); const f = m.elements; for (const n of [0, 1, 2, 8, 9, 10]) f[n] *= l; f[5] *= y; q.im.setMatrixAt(q.i, m); q.im.instanceMatrix.needsUpdate = true; return s < 1; });
      return K.uudet.length > 0;
    });
  }
  polta(x, z, r) {   // tulinuoli maassa: ruoho palaa pois sen ympäriltä ja kasvaa takaisin, kun ruutu luodaan uudestaan
    const m = new THREE.Matrix4(), O = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const p of this.patches.values()) {
      if (Math.abs((p.cx + 0.5) * PATCH - x) > PATCH / 2 + 2 || Math.abs((p.cz + 0.5) * PATCH - z) > PATCH / 2 + 2) continue;
      for (const im of [p.mesh, p.fern, p.cotton]) if (im) for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); const e = m.elements; if ((e[12] - x) ** 2 + (e[14] - z) ** 2 < r * r) { im.setMatrixAt(i, O); im.instanceMatrix.needsUpdate = true; } }
    }
  }
  poista(ehto) {
    const m = new THREE.Matrix4(), O = new THREE.Matrix4().makeScale(0, 0, 0);
    this.scene.traverse((o) => {
      if (!o.isInstancedMesh || (o.material !== this.mat && o.material !== this.fernMat && o.material !== this.cottonMat)) return;
      let hit = false;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); const e = m.elements; if (ehto(e[12], e[13], e[14])) { o.setMatrixAt(i, O); hit = true; } }
      if (hit) o.instanceMatrix.needsUpdate = true;
    });
  }

  build(cx, cz) { return this.world.drain(this.gen(cx, cz)); }

  *gen(cx, cz) {
    const T = this.world.terrain, seed = this.world.seed + 991;
    const n = PATCH / CELL;
    const mats = [], cols = [], fmats = [], fcols = [], cmats = [];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    const pos = new THREE.Vector3(), scl = new THREE.Vector3(), col = new THREE.Color();
    const mouths = this.world.caves.mouths(cx, cz, PATCH);   // luolan suulla ei ruohoa
    const fires = (this.fires?.list || []).filter((f) => Math.abs(f.x / PATCH - cx - 0.5) < 1 && Math.abs(f.z / PATCH - cz - 0.5) < 1 && Math.abs(f.y - T.height(f.x, f.z)) < 1.5);
    const lattiat = this.lattiat.filter((b) => Math.abs(b.x / PATCH - cx - 0.5) < 0.62 && Math.abs(b.z / PATCH - cz - 0.5) < 0.62);
    // risujen ja pikkukivien päällä ja ympärillä ruoho on vähän matalampaa, jotta ne näkee (ohjeet 458 ja 469)
    const maassa = this.world.nearbyItems((cx + 0.5) * PATCH, (cz + 0.5) * PATCH, PATCH * 0.75 + 2).filter((it) => POIMITTAVA.has(it.type));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      if (i === 0) yield;
      const gx = cx * n + i, gz = cz * n + j;
      const x = (gx + hash2(gx, gz, seed + 1)) * CELL, z = (gz + hash2(gx, gz, seed + 2)) * CELL;
      const h = T.height(x, z);
      if (fires.some((f) => (f.x - x) ** 2 + (f.z - z) ** 2 < BARE * BARE)) continue;   // nuotion ympärys on paljas
      if (lattiat.length && lattialla(lattiat, x, h, z)) continue;
      if (T.paljas(x, z) > 0.3) continue;   // lapiolla paljastettu maa
      if (h < -0.32 || (mouths.length && Caves.clear(mouths, x, z, -0.2))) continue;
      let b = T.biome(x, z, h);
      if (h < 0.25 && b !== BIOME.SUO) continue;               // suolla sara kasvaa myös matalasta vedestä (rimmet)
      const nrm = T.normal(x, z);
      if (nrm.y < 0.78) continue;
      b = T.reuna.arvo(b, x, z, hash2(gx, gz, seed + 41));   // biomien rajalla kasvit sekaisin (ohje 464)
      // Saniaiset arvotaan ruohosta riippumatta (metsän harva ruoho ei harvenna saniaisia)
      const talus = nrm.y < 0.9 && h > 0.3;   // jyrkänteiden juurella ja rinteillä saniaisia tiheämmin
      if ((FERNS[b] || talus) && hash2(gx, gz, seed + 9) < (talus ? Math.max(0.2, FERNS[b] || 0) : FERNS[b])) {
        const fs = (0.85 + hash2(gx, gz, seed + 10) * 0.6) * (b === BIOME.LEHTO ? 1.45 : 1);   // lehdossa rehevät, isot saniaiset
        q.setFromAxisAngle(up, hash2(gx, gz, seed + 11) * 6.28);
        m4.compose(pos.set(x, h - 0.05, z), q, scl.set(fs, fs, fs));
        fmats.push(m4.clone());
        fcols.push(new THREE.Color(0x96c452).multiplyScalar(0.85 + hash2(gx, gz, seed + 12) * 0.35));   // kirkas, erottuu pohjasta
      }
      if (hash2(gx, gz, seed) > (DENSITY[b] || 0)) continue;
      if (b === BIOME.TUNTURI && h > 42) continue;
      let lahin = 9; for (const it of maassa) lahin = Math.min(lahin, Math.hypot(it.x - x, it.z - z));
      surface(T, x, z, h, nrm.y, col);
      const v = 0.9 + hash2(gx, gz, seed + 3) * 0.3;
      let w = 0.9 + hash2(gx, gz, seed + 4) * 0.5, hh = 0.55 + hash2(gx, gz, seed + 5) * 0.45;
      if (b === BIOME.SUO) {
        // Sara laikuittain: vihreä, kullankeltainen ja ruosteenpunainen (kuten nevalla loppukesästä)
        const sn = T.nDetail(x * 0.06 + 40, z * 0.06 - 20) * 0.5 + 0.5, sr = T.nDetail(x * 0.13 - 9, z * 0.13 + 4) * 0.5 + 0.5;
        hh *= 0.72 + Math.max(0, -h) * 2.2; w *= 0.8;               // tiheä matala sara; vedessä korret pidempiä (nousevat pinnan yli)
        const cz_ = T.nBog(x * 0.022 + 500, z * 0.022 - 260);   // tupasvillaa vain omilla vyöhykkeillään, siellä tiheästi
        if (h > 0.02 && cz_ > 0.38 && hash2(gx, gz, seed + 31) < 0.16 * smooth01(cz_, 0.38, 0.55)) {        // tupasvilla
          const cs = 0.5 + hash2(gx, gz, seed + 32) * 0.3;
          m4.compose(pos.set(x + 0.2, h - 0.03, z - 0.1), q.setFromAxisAngle(up, hash2(gx, gz, seed + 33) * 3.1), scl.set(cs * 0.6, cs, cs * 0.6));
          cmats.push(m4.clone());
        }
        col.set(sn < 0.45 ? 0x86a83e : sn < 0.7 ? 0xb4a452 : 0xa86a3c).lerp(new THREE.Color(0x8a5a36), smooth01(sr, 0.65, 0.85) * 0.6);
      }
      if (b === BIOME.VAARA) { hh *= 0.6; w *= 0.8; col.lerp(new THREE.Color(0x8a9450), 0.5); }   // kuivaa lampaannataa
      if (b === BIOME.HAVU) { hh *= 0.8; col.lerp(new THREE.Color(0x5f8a34), 0.55); }
      if (b === BIOME.LEHTO) { hh *= 1.15; col.lerp(new THREE.Color(0x7ec23a), 0.5); }   // kirkas, rehevä
      if (b === BIOME.AARNI) { hh *= 0.42; w *= 0.85; col.lerp(new THREE.Color(0x33502a), 0.75); } // mustikkavarvikko
      if (lahin < 1.4) hh *= 0.38 + 0.62 * smooth01(lahin, 0.5, 1.4);
      col.multiplyScalar(1.25 * v);
      q.setFromAxisAngle(up, hash2(gx, gz, seed + 6) * Math.PI);
      m4.compose(pos.set(x, h - 0.05, z), q, scl.set(w, hh, w));
      mats.push(m4.clone());
      cols.push(col.clone());
    }
    yield;
    const im = new THREE.InstancedMesh(this.geo, this.mat, Math.max(1, mats.length));
    im.count = mats.length;
    mats.forEach((m, k) => { im.setMatrixAt(k, m); im.setColorAt(k, cols[k]); });
    if (!mats.length) { im.setColorAt(0, col); im.visible = false; }
    im.receiveShadow = true;
    im.castShadow = false;
    im.computeBoundingSphere();
    im.matrixAutoUpdate = false; this.scene.add(im);
    let fern = null;
    if (fmats.length) {
      fern = new THREE.InstancedMesh(this.fernGeo, this.fernMat, fmats.length);
      fmats.forEach((m, k) => { fern.setMatrixAt(k, m); fern.setColorAt(k, fcols[k]); });
      fern.receiveShadow = true;
      fern.computeBoundingSphere();
      fern.matrixAutoUpdate = false; this.scene.add(fern);
    }
    let cotton = null;
    if (cmats.length) {
      cotton = new THREE.InstancedMesh(this.geo, this.cottonMat, cmats.length);
      cmats.forEach((m, k) => cotton.setMatrixAt(k, m));
      cotton.computeBoundingSphere();
      cotton.matrixAutoUpdate = false; this.scene.add(cotton);
    }
    return { cx, cz, mesh: im, fern, cotton };
  }

  drop(p) {
    this.scene.remove(p.mesh); p.mesh.dispose();
    if (p.fern) { this.scene.remove(p.fern); p.fern.dispose(); }
    if (p.cotton) { this.scene.remove(p.cotton); p.cotton.dispose(); }
  }

  dispose() {
    this.job = null; this.queue = [];
    for (const p of this.patches.values()) this.drop(p);
    this.patches.clear();
  }
}
