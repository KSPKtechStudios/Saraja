// Puun lahoaminen rakennelmissa. b.laho kulkee nollasta yhteen: 0 = tuore, 1 = pettää. Kesto on pelin vuorokausina taivasalla.
// Katon alla puu säilyy moninkertaisesti, sade nopeuttaa ja maakosketus lahottaa myös suojassa. Kivi ei lahoa.
import * as THREE from 'three';
import { PIECES, pieceWood } from './building.js';

export const VAIHEET = ['Terve', 'Tummunut', 'Halkeillut', 'Laho'];
const KESTO = { puu: 50, jalopuu: 50, ydinpuu: 100 };   // vuorokautta taivasalla, kun sään kesto on 2 (yksi vuorokausi on 20 min)
export const PUUN_KESTO = KESTO;
const SUOJA = 0.15, SADE = 2, MAA = 0.15;              // nopeus katon alla, kovan sateen lisä, maakosketuksen lisä
export const HEIKKO = [1, 1.05, 1.2, 1.5];                // kantavuuden menetys liitoksessa kerrotaan vaiheen mukaan
export const JUURI = [1, 1, 0.9, 0.75];              // maasta nousevan palan kantavuus
const ika = new Map();
// palan kesto taivasalla vuorokausina; 0 = ei lahoa
export function kesto(id) {
  if (!ika.has(id)) { const p = PIECES.find((q) => q.id === id), w = p && pieceWood(p); ika.set(id, id === 'nuotio' || !KESTO[w] ? 0 : KESTO[w] * (p.spec.saa || 2) / 2); }
  return ika.get(id);
}
export const kestoSuojassa = (id) => Math.round(kesto(id) / SUOJA);
export const vaihe = (b) => Math.min(3, Math.floor((b.laho || 0) * 4));
// vuorokausien pv ja sateen (vuorokausia x voimakkuus) kertymä yhdelle palalle
export function lahoaa(b, pv, sade, suojassa, maassa) {
  const k = kesto(b.id); if (!k) return;
  b.laho = Math.min(1, (b.laho || 0) + ((suojassa ? SUOJA * pv : pv + SADE * sade) + (maassa ? MAA * pv : 0)) / k);
}
// Korjaus vaatii uutta puuta lahon osuuden verran, vähintään yhden. Purkaessa takaisin tulee vain terve osa.
export function korjausHinta(b) {
  const c = PIECES.find((p) => p.id === b.id)?.cost || {}, k = ['ydinpuu', 'jalopuu', 'puu'].find((q) => c[q]);
  return k ? [k, Math.max(1, Math.round(c[k] * (b.laho || 0)))] : null;
}
export const palautus = (b, k, n) => k === 'kivi' ? n : Math.floor(n * (1 - (b.laho || 0)) + 0.25);

// ---------- ulkonäkö ----------
// Tekstuurin pikseleihin osuvat laikut ja syyn suuntaiset halkeamat; väri ruskistuu ja tummuu vaihe vaiheelta
const VARI = [null, ['0.45', '0.93', '0.0', '0.12'], ['0.7', '0.74', '0.10', '0.3'], ['0.92', '0.52', '0.2', '0.55']];   // ruskeus, kirkkaus, halkeamat, laikut
const aineet = new Map();
function lahoAine(pohja, v) {
  const key = pohja.uuid + v; if (aineet.has(key)) return aineet.get(key);
  const m = pohja.clone(), [rusk, kirk, halk, laik] = VARI[v];
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      float lh(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
      float lk(vec2 p) { vec2 i = floor(p), f = fract(p); return mix(mix(lh(i), lh(i + vec2(1, 0)), f.x), mix(lh(i + vec2(0, 1)), lh(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      #ifdef USE_MAP
      { vec2 q = floor(vMapUv * vec2(textureSize(map, 0)));
        float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        diffuseColor.rgb = mix(diffuseColor.rgb, l * vec3(1.32, 0.86, 0.5), ${rusk}) * ${kirk};
        float n = lk(q / vec2(9.0, 4.0)) * 0.7 + lk(q / vec2(3.0, 2.0) + 40.0) * 0.3;
        if (n < ${laik}) diffuseColor.rgb *= n < ${laik} * 0.72 ? 0.62 : 0.8;
        float s = floor((q.x + floor(lh(vec2(q.y, 3.0)) * 40.0)) / 22.0), r = lh(vec2(s, q.y + 9.0));
        if (r < ${halk}) diffuseColor.rgb *= 0.34; else if (lh(vec2(s, q.y + 8.0)) < ${halk}) diffuseColor.rgb *= 1.22; }
      #endif`);
  };
  m.customProgramCacheKey = () => 'laho' + v;
  aineet.set(key, m); return m;
}
export const lahoAineet = (pohja) => [1, 2, 3].map((v) => lahoAine(pohja, v));   // varjostimet valmiiksi latauksessa (valmistelu.js)
// Vääntyminen: jatkuva kenttä maailman koordinaateissa, joten liitokset pysyvät yhdessä. Pala saa oman muotonsa ensimmäisellä kerralla.
const VAANTO = [0, 0, 0.007, 0.015];
function vaanna(m, v) {
  const g0 = m.userData.terveGeo ||= m.geometry;
  if (m.geometry !== g0) m.geometry.dispose();
  if (!VAANTO[v]) { m.geometry = g0; return; }
  m.updateWorldMatrix(true, false);
  const g = g0.clone(), P = g.attributes.position, p = new THREE.Vector3(), inv = m.matrixWorld.clone().invert(), A = VAANTO[v];
  for (let i = 0; i < P.count; i++) {
    p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld);
    const { x, y, z } = p;
    p.x += A * (Math.sin(y * 1.5 + z * 0.6) + 0.5 * Math.sin(z * 1.9 + y * 0.7)); p.z += A * (Math.sin(y * 1.3 + x * 0.7 + 2) + 0.5 * Math.sin(x * 1.8 + 1));
    p.y += A * 0.7 * (Math.sin(x * 1.5 + z * 0.9) + Math.sin(z * 1.7 - x * 0.6) - 0.6);   // vaakapuut painuvat hieman
    p.applyMatrix4(inv); P.setXYZ(i, p.x, p.y, p.z);
  }
  g.computeVertexNormals(); g.computeBoundingSphere(); g.boundingBox = null; m.geometry = g;
}
// Palan ulkonäkö vaiheen mukaan. Pohja-aine jää talteen, joten kantavuusvärit toimivat myös lahon päällä.
export function naytaLaho(b) {
  const v = vaihe(b); b.vaihe = v; b.tint = null;
  b.obj.traverse((m) => {
    if (!m.isMesh || !m.userData.base) return;
    const terve = m.userData.terve ||= m.userData.base;
    m.userData.base = m.material = v ? lahoAine(terve, v) : terve;
    vaanna(m, v);
  });
}
