// Kuvan ilme (ohjeet 608–609). 0 = ennallaan, 1 = kiillotettu (oletus), 2 = dramaattinen. Yhteiset uniformit: arvon vaihto näkyy heti
// ilman varjostimien uudelleenkääntöä.
import { ShaderChunk } from 'three';
import { A as AS } from './asetukset.js';

export const ILMEET = { ennallaan: 0, kiillotettu: 1, dramaattinen: 2 };
export const PILVET = { pois: 0, hennot: 0.55, vahvat: 1 };
export const SATEET = { hennot: 0.6, tavalliset: 1, vahvat: 1.9 };
export const TYYLI = { uIlme: { value: 1 }, uLapi: { value: 1 } };

export function paivitaTyyli() {
  const i = TYYLI.uIlme.value = AS.jalki ? ILMEET[AS.ilme] ?? 1 : 0;
  TYYLI.uLapi.value = [0, 0.55, 0.95][i];
}

// Lehtien ja ruohon läpivalo: vastavaloon katsottaessa valo kulkee lehden läpi ja värjäytyy lämpimän vihreäksi. Varjossa oleva
// lehti ei hehku, koska valon väri on jo kerrottu varjolla.
const VANHA = 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );';
export function lapivalo(sh) {
  sh.uniforms.uLapi = TYYLI.uLapi;
  sh.fragmentShader = 'uniform float uLapi;\n' + sh.fragmentShader.replace('#include <lights_lambert_pars_fragment>', LAPI);
}
const LAPI = ShaderChunk.lights_lambert_pars_fragment.replace(VANHA, `${VANHA}
  float vasta = saturate(dot(-geometryViewDir, directLight.direction));
  reflectedLight.directDiffuse += directLight.color * (vasta * vasta * vasta * 0.75 + 0.12 * saturate(-dot(geometryNormal, directLight.direction))) * uLapi * BRDF_Lambert(material.diffuseColor * vec3(1.25, 1.12, 0.6));`);
if (!LAPI.includes('uLapi')) console.warn('läpivalo: three.js:n valaistuskoodi on muuttunut');
