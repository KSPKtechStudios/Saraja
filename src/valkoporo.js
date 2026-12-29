// Valkoinen poro (ohje 513): haltijoiden eläin, joka johdattaa seidalle. Runko, luuranko ja liike ovat peuran. Oma pinta maalataan
// ladattaessa peuran verkon päälle: luunvalkoinen turkki, harmaat sääret, tumma turpa ja vaaleat sarvet. Kaulan alla on pitkä talviharja, ja sarvet
// ovat isommat kuin yhdelläkään peuralla. Mittoihin käytetään mallin omaa avaruutta: y ylös, z eteen, sorkat nollassa.
import * as THREE from 'three';

const KOKO = 128, { floor, abs, min, max, hypot } = Math, clamp = (x, a, b) => min(b, max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const hash = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - floor(h); };
function kohina(x, y, z) { const X = floor(x), Y = floor(y), Z = floor(z), f = (a) => a * a * (3 - 2 * a), u = f(x - X), v = f(y - Y), w = f(z - Z), h = (i, j, k) => hash(X + i, Y + j, Z + k); return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w); }
const hex = (s) => s.split(' ').map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
const TURKKI = hex('#74777f #92949a #aeaca9 #c6c1b7 #d9d3c5 #e8e2d4'), HARJA = hex('#a9a69f #c4beb1 #dbd4c5 #ece6d8'), SAARI = hex('#4f4d50 #676466 #7f7b7a'), TURPA = hex('#5c5350 #766a64 #938780'), NENA = hex('#1c1817 #2a2422'), SORKKA = hex('#231f1e #332d2b'), KORVA = hex('#777272 #96908b #b3aba3'), SARVI = hex('#75634d #97835f #b5a07c #cfbd98 #e6d9ba');
const ramppi = (R, v) => R[clamp(floor(v * R.length), 0, R.length - 1)];

const SILMA = [0.062, 1.225, 0.505];
function vari(x, y, z, ny, nz, sarvi) {
  const ax = abs(x);
  if (sarvi) return ramppi(SARVI, (y - 1.12) * 1.5 + (kohina(x * 45, y * 45, z * 45) - 0.5) * 0.4);
  const ko = kohina(x * 26, y * 40, z * 12), ko2 = kohina(x * 9 + 7, y * 9, z * 5), v = 0.5 + ny * 0.24 + (ko - 0.5) * 0.55 + (ko2 - 0.5) * 0.4;   // karvatupot, alta varjoisampi
  const etu = z > 0 && z < 0.25 && ax > 0.05, taka = z < -0.48 && ax > 0.05, silma = hypot((ax - SILMA[0]) * 0.6, y - SILMA[1], z - SILMA[2]);
  if (silma < 0.021) return hypot(y - SILMA[1] - 0.009, z - SILMA[2] - 0.006) < 0.007 ? [150, 160, 172] : [16, 13, 15];
  if (y < 0.05) return ramppi(SORKKA, ko);
  if (z > 0.655) return ramppi(NENA, ko);
  if (z > 0.6) return ramppi(TURPA, 0.4 + ko * 0.6 - (z - 0.62) * 6);
  if ((etu || taka) && y < 0.56) return y < 0.36 ? ramppi(SAARI, 0.1 + y * 1.8 + (ko - 0.5) * 0.6) : ramppi(TURKKI, clamp((y - 0.36) / 0.2, 0, 1) * 0.55 + (ko - 0.5) * 0.4);
  if (silma < 0.03) return ramppi(TURKKI, 0.3);
  if (y > 1.14 && ax > 0.085) return ramppi(KORVA, 0.35 + ko * 0.6 + ny * 0.2);
  if (z > 0.44 && y > 1.05) return ramppi(TURKKI, v + 0.16);
  if (z > 0.18) return ramppi(HARJA, v + 0.1);
  return ramppi(TURKKI, v + 0.1);
}

// Maalaa verkkojen kolmiot kuvaan: jokainen kuvapiste saa värinsä siitä kohdasta mallia, johon se kuuluu.
function maalaa(osat, vari) {
  const D = new Uint8ClampedArray(KOKO * KOKO * 4), ok = new Uint8Array(KOKO * KOKO);
  for (const [g, sarvi] of osat) {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index;
    for (let t = 0; t < I.count; t += 3) {
      const [a, b, c] = [I.getX(t), I.getX(t + 1), I.getX(t + 2)], ux = [a, b, c].map((i) => U.getX(i) * KOKO), uy = [a, b, c].map((i) => U.getY(i) * KOKO), d = (ux[1] - ux[0]) * (uy[2] - uy[0]) - (ux[2] - ux[0]) * (uy[1] - uy[0]); if (abs(d) < 1e-9) continue;
      for (let y = max(0, floor(min(...uy))); y <= min(KOKO - 1, max(...uy)); y++) for (let x = max(0, floor(min(...ux))); x <= min(KOKO - 1, max(...ux)); x++) {
        const px = x + 0.5 - ux[0], py = y + 0.5 - uy[0], v = (px * (uy[2] - uy[0]) - (ux[2] - ux[0]) * py) / d, w = ((ux[1] - ux[0]) * py - px * (uy[1] - uy[0])) / d, u = 1 - v - w; if (u < -0.02 || v < -0.02 || w < -0.02) continue;
        const q = (A, k) => A.getComponent(a, k) * u + A.getComponent(b, k) * v + A.getComponent(c, k) * w, i = y * KOKO + x; D.set([...vari(q(P, 0), q(P, 1), q(P, 2), q(N, 1), q(N, 2), sarvi), 255], i * 4); ok[i] = 1;
      }
    }
  }
  for (let k = 0; k < 6; k++) { const o = ok.slice(); for (let i = 0; i < ok.length; i++) if (!o[i]) for (const j of [i - 1, i + 1, i - KOKO, i + KOKO]) if (o[j]) { D.copyWithin(i * 4, j * 4, j * 4 + 4); ok[i] = 1; break; } }   // saumojen täyttö
  const cv = document.createElement('canvas'); cv.width = cv.height = KOKO; cv.getContext('2d').putImageData(new ImageData(D, KOKO, KOKO), 0, 0);
  const map = new THREE.CanvasTexture(cv); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestMipmapLinearFilter; return map;
}

// Kaulan alla roikkuva harja: limittäisiä karvatuppoja leuan alta rintaan. Tyvet haetaan kaulan pinnasta.
function harja(runko) {
  const g = runko.geometry, apu = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(), luu = (n) => runko.skeleton.bones.findIndex((b) => b.name === n), L = ['chest', 'neck1', 'neck2'].map(luu);
  const P = [], C = [], J = [], W = [], keski = [[0, 0.74, 0.14], [0, 0.88, 0.22], [0, 1.02, 0.32], [0, 1.13, 0.44]], alas = new THREE.Vector3(), o = new THREE.Vector3(), R = 8;
  for (let r = 0; r < R; r++) for (let s = -3; s <= 3; s++) {
    const t = (r + (s & 1 ? 0.5 : 0) + 0.25) / R, q = t * 3, k = min(2, floor(q)), K = [0, 1, 2].map((i) => lerp(keski[k][i], keski[k + 1][i], q - k)), a = s * 0.36 + (hash(r, s, 1) - 0.5) * 0.12;
    alas.set(Math.sin(a), -Math.cos(a) * 0.78, Math.cos(a) * 0.62).normalize(); o.set(...K).addScaledVector(alas, 0.6); ray.set(o, alas.clone().negate()); const h = ray.intersectObject(apu)[0]; if (!h || h.distance > 0.58) continue;
    const reuna = 1 - abs(s) / 4.2, l = (0.085 + 0.13 * Math.sin(clamp(t * 1.15 + 0.1, 0, 1) * Math.PI)) * (0.55 + 0.45 * reuna) * (0.85 + hash(r, s, 2) * 0.35), w = 0.046 + 0.01 * hash(r, s, 3);
    const b = h.point.clone().addScaledVector(alas, -0.012), d = new THREE.Vector3(Math.sin(a) * 0.1, -1, 0.04 - 0.1 * t).normalize(), sivu = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a) * 0.5).normalize(), ulos = alas;
    const p = [b.clone().addScaledVector(sivu, -w).addScaledVector(d, -0.03), b.clone().addScaledVector(sivu, w).addScaledVector(d, -0.03), b.clone().addScaledVector(ulos, 0.03).addScaledVector(d, l * 0.45), b.clone().addScaledVector(d, l * 1.2).addScaledVector(ulos, 0.02)], vk = ramppi(HARJA, 0.25 + 0.75 * hash(r, s, 4)), v2 = vk;
    const n1 = clamp(t * 2.2, 0, 1), n2 = clamp(t * 2.2 - 1, 0, 1), paino = [1 - n1, n1 - n2, n2, 0], c = new THREE.Color();
    for (const [f, vv] of [[[0, 2, 1], vk], [[0, 3, 2], vk], [[1, 2, 3], v2], [[0, 1, 3], v2]]) for (const i of f) { c.setRGB(vv[0] / 255, vv[1] / 255, vv[2] / 255, THREE.SRGBColorSpace); P.push(p[i].x, p[i].y, p[i].z); C.push(c.r, c.g, c.b); J.push(L[0], L[1], L[2], 0); W.push(...paino); }
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(J, 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4)); G.computeVertexNormals();
  const m = new THREE.SkinnedMesh(G, null); m.name = 'harja'; m.bind(runko.skeleton, runko.bindMatrix); m.position.copy(runko.position); m.quaternion.copy(runko.quaternion); m.scale.copy(runko.scale); runko.parent.add(m);
}

// ---------- Hohto ----------
// Sarvien kärjet hohtavat eniten, sitten harja ja selkä. Sääret jäävät tummiksi, joten poro näyttää nousevan maasta.
const VALO = new THREE.Color(0.5, 0.74, 1), HIUKKASIA = 26;
function hohtoVari(x, y, z, ny, nz, sarvi) {
  const ko = kohina(x * 26, y * 40, z * 12); let v;
  if (sarvi) v = 0.12 + clamp((y - 1.2) / 0.42, 0, 1) ** 1.6 * 0.88;
  else if (hypot((abs(x) - SILMA[0]) * 0.6, y - SILMA[1], z - SILMA[2]) < 0.021) v = 0.3;
  else v = z > 0.655 ? 0 : clamp((y - 0.28) / 0.4, 0, 1) * (0.3 + 0.1 * max(0, ny) + 0.08 * clamp(z / 0.3, 0, 1) + (ko - 0.5) * 0.14);
  v = Math.round(clamp(v, 0, 1) * 24) / 24 * 255; return [v, v, v];
}
function kehaKuva() {   // usvakehä: pehmeä keskeltä, portaina reunoille
  const n = 48, cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'), D = c.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2), a = max(0, 1 - r) ** 2 * (0.8 + 0.4 * kohina(x / 6, y / 6, 3)); D.data.set([255, 255, 255, min(255, a * 255)], (y * n + x) * 4); }
  c.putImageData(D, 0, 0); return new THREE.CanvasTexture(cv);
}
/** Usvakehä ja leijuvat valohiukkaset eläimen ryhmään. Ei oikeita valoja: niitä ei saa lisätä kesken pelin (ohje 479). */
export function lisaaHohto(group, M) {
  const keha = new THREE.Sprite(M.kehaMat); keha.scale.set(3.4, 2.8, 1); keha.position.set(0, 0.95, 0.1); group.add(keha);
  const g = new THREE.BufferGeometry(), S = Array.from({ length: HIUKKASIA }, (_, i) => [hash(i, 1, 0), hash(i, 2, 0), hash(i, 3, 0), hash(i, 4, 0)]); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(HIUKKASIA * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(HIUKKASIA * 3), 3));
  const pisteet = new THREE.Points(g, M.pisteMat); pisteet.frustumCulled = false; group.add(pisteet);
  return { M, S, g, t: 0 };
}
/** pimeys 0 (päivä) .. 1 (yö). Hohto hengittää hitaasti. */
export function hohda(h, dt, pimeys) {
  h.t += dt; const h01 = Math.sqrt(pimeys), k = 0.05 + 0.95 * h01, henki = 1 + 0.16 * Math.sin(h.t * 0.9) + 0.05 * Math.sin(h.t * 2.3), M = h.M, P = h.g.attributes.position, C = h.g.attributes.color;
  const f = h.f ?? 1, kk = (h.kauko ?? 0) * h01;   // kaukana hohto on hillitympi, jotta poron muoto ei huku siihen
  M.pisteMat.size = 0.035 + 0.02 * kk;
  M.mat.opacity = M.harjaMat.opacity = f;   // haihtuminen (ilmestykset.js)
  M.mat.emissive.copy(VALO).multiplyScalar(1.5 * k * henki * (1 - 0.35 * kk)); M.harjaMat.emissive.copy(VALO).multiplyScalar(0.3 * k * henki * (1 - 0.35 * kk)); M.kehaMat.opacity = (0.03 + 0.2 * h01 - 0.1 * kk) * henki * f;
  h.S.forEach(([a, b, c, d], i) => { const u = (h.t * (0.05 + 0.05 * d) + a) % 1, w = b * 6.283 + h.t * (0.12 + 0.15 * c) * (i & 1 ? 1 : -1), r = 0.45 + 0.75 * c, v = Math.sin(u * Math.PI) * (0.25 + 0.75 * h01) * (0.7 + 0.3 * Math.sin(h.t * 2 + i)) * Math.min(1, f * 2); P.setXYZ(i, Math.sin(w) * r, 0.15 + u * 1.9, Math.cos(w) * r * 1.2); C.setXYZ(i, VALO.r * v, VALO.g * v, VALO.b * v); });
  P.needsUpdate = C.needsUpdate = true;
}

/** scene = oma kopio peuran mallista. Palauttaa pinnan (mat) ja harjan pinnan (harjaMat). */
export function teeValkoporo(scene) {
  let runko = null, sarvet = null; scene.updateMatrixWorld(true); scene.traverse((o) => { if (o.isSkinnedMesh) { if (/antler/i.test(o.name) || /antler/i.test(o.parent?.name || '')) sarvet = o; else runko = o; } });
  const map = maalaa([[runko.geometry, false], [sarvet.geometry, true]], vari), hohto = maalaa([[runko.geometry, false], [sarvet.geometry, true]], hohtoVari);
  sarvet.geometry = sarvet.geometry.clone(); const p = sarvet.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) { const s = Math.sign(p.getX(i)) || 1; p.setXYZ(i, s * 0.045 + (p.getX(i) - s * 0.045) * 1.35, 1.17 + (p.getY(i) - 1.17) * 1.35, 0.375 + (p.getZ(i) - 0.375) * 1.35); }
  harja(runko); const lisa = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  return {
    mat: new THREE.MeshLambertMaterial({ alphaHash: true, map, emissive: VALO.clone(), emissiveMap: hohto }), harjaMat: new THREE.MeshLambertMaterial({ alphaHash: true, vertexColors: true, flatShading: true, emissive: VALO.clone() }),
    kehaMat: new THREE.SpriteMaterial({ map: kehaKuva(), color: VALO.clone(), opacity: 0, ...lisa }), pisteMat: new THREE.PointsMaterial({ size: 0.035, vertexColors: true, ...lisa }), hohtaa: true,
  };
}
