// Näytönohjaimen kuorman kevennykset (ohjeet 614–615). Kuva pysyy samana.
import * as THREE from 'three';

// Pehmeä varjo: sama 4 × 4 näytteen suodatin kuin three.js:ssä, mutta ensin luetaan kulmat ja keskikohta. Jos ne ovat samaa mieltä
// (lähes aina), loput 11 lukua jäävät pois. Varjo luetaan jokaiselle päällekkäiselle lehdelle ja korrelle, joten ero on iso.
{
  const C = THREE.ShaderChunk, s = C.shadowmap_pars_fragment, a = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a);
  const luku = (x, y) => `texture2DCompare( shadowMap, uv + texelSize * vec2( ${x}.0, ${y}.0 ), shadowCoord.z )`;
  if (a < 0 || b < 0 || !C.shadowmap_pars_fragment.includes('mix( mix( texture2DCompare')) console.warn('nopeus: three.js:n varjokoodi on muuttunut');
  else C.shadowmap_pars_fragment = s.slice(0, a) + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			float k00 = ${luku(-1, -1)}, k30 = ${luku(2, -1)}, k03 = ${luku(-1, 2)}, k33 = ${luku(2, 2)}, k11 = ${luku(0, 0)};
			float ks = k00 + k30 + k03 + k33 + k11;
			if ( ks < 0.5 ) shadow = 0.0;
			else if ( ks > 4.5 ) shadow = 1.0;
			else shadow = ( k11 + ${luku(1, 0)} + ${luku(0, 1)} + ${luku(1, 1)} +
				mix( ${luku(-1, 0)} + ${luku(-1, 1)}, ${luku(2, 0)} + ${luku(2, 1)}, f.x ) +
				mix( ${luku(0, -1)} + ${luku(1, -1)}, ${luku(0, 2)} + ${luku(1, 2)}, f.y ) +
				mix( mix( k00, k30, f.x ), mix( k03, k33, f.x ), f.y ) ) * ( 1.0 / 9.0 );
		` + s.slice(b);
}

// Piirtojärjestys: lähin ensin kolmessa vyöhykkeessä, jotta takana oleva jää laskematta. Vyöhykkeen sisällä aineittain (vähemmän
// vaihtoja prosessorille) ja maasto viimeisenä, koska ruoho peittää siitä suuren osan.
const vyohyke = (z) => (z < 0.99 ? 0 : z < 0.9967 ? 1 : 2);   // rajat noin 20 ja 60 m (lähitaso 0,1 m)
export function jarjesta(a, b) {
  if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder;
  if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
  const p = vyohyke(a.z) - vyohyke(b.z); if (p) return p;
  if (a.material.id !== b.material.id) return (a.material.userData.alla ? 1 : 0) - (b.material.userData.alla ? 1 : 0) || a.material.id - b.material.id;
  return a.z - b.z || a.id - b.id;
}

// Näytönohjaimen aika ja nimi kuvataajuuden viereen: niistä näkee, kumpi rajoittaa
export class Kello {
  constructor(R) {
    const gl = this.gl = R.getContext(), d = gl.getExtension('WEBGL_debug_renderer_info'), n = String(gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    this.E = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.jono = []; this.gpu = 0; this.cpu = 0;
    this.nimi = (n.match(/(?:NVIDIA |AMD |Intel\(R\) |Apple )?(?:GeForce |Radeon |Arc|Iris|UHD|HD Graphics|M\d)[^,(/]*/)?.[0] || n.slice(0, 40)).replace(/ (Direct3D|OpenGL).*/, '').trim();
  }
  alku(paalla) {
    this.t = performance.now(); this.q = null;
    if (!paalla || !this.E || this.jono.length > 4) return;
    this.q = this.gl.createQuery(); this.gl.beginQuery(this.E.TIME_ELAPSED_EXT, this.q);
  }
  loppu() {
    this.cpu += (performance.now() - this.t - this.cpu) * 0.05;
    if (this.q) { this.gl.endQuery(this.E.TIME_ELAPSED_EXT); this.jono.push(this.q); this.q = null; }
    const q = this.jono[0]; if (!q || !this.gl.getQueryParameter(q, this.gl.QUERY_RESULT_AVAILABLE)) return;
    if (!this.gl.getParameter(this.E.GPU_DISJOINT_EXT)) { const ms = this.gl.getQueryParameter(q, this.gl.QUERY_RESULT) / 1e6; this.gpu += (ms - this.gpu) * (this.gpu ? 0.1 : 1); }
    this.gl.deleteQuery(q); this.jono.shift();
  }
  teksti() { return `${this.nimi}${this.gpu ? `, näytönohjain ${this.gpu.toFixed(1)} ms` : ''}, prosessori ${this.cpu.toFixed(1)} ms`; }
}
