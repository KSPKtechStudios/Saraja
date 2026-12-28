// Viljelymaa (ohje 568): kuokalla käännetyt 1 m:n ruudut. Ruudussa on kolme vakoa, jotka jatkuvat samansuuntaiseen naapuriin.
// Ruutu { x, z, rot }: rot asteina kuten rakennuksilla (liitos.js), ja vaot kulkevat paikallisen z-akselin suuntaan.
// Ruudut yhdistetään 16 m:n lohkoittain yhdeksi verkoksi. Paljas multa ruudun alla ja ympärillä on maaston omaa väriä (maasto.js).
import * as THREE from 'three';
import { sisaan, ulos } from './liitos.js';
import { terrainSoilTexture } from './textures.js';
import { hash2 } from './noise.js';

const SOLU = 16, NAKYY = 80, NU = 12, NV = 5;   // lohko ja näkyvyys (m), ruudun jako poikittain ja pitkittäin
const HARJA = new THREE.Color(0xb98a60), VAKO = new THREE.Color(0x5e4430), c0 = new THREE.Color();
const suuntaEro = (a, b) => { const d = (((a - b) % 180) + 180) % 180; return Math.min(d, 180 - d); };

export class Pellot {
  constructor(scene, terrain, data) {
    this.scene = scene; this.T = terrain; this.list = []; this.solut = new Map(); this.muuttui = new Set();
    this.mat = new THREE.MeshLambertMaterial({ map: terrainSoilTexture(), vertexColors: true, flatShading: true });
    // tyhjä kolmio, jotta aineen varjostin on valmis jo latauksessa eikä ensimmäinen isku nykäise
    const g = new THREE.BufferGeometry(); for (const [n, k] of [['position', 3], ['color', 3], ['uv', 2]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(3 * k), k));
    const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.receiveShadow = true; scene.add(m);
    for (const [x, z, rot] of Array.isArray(data) ? data : []) if ([x, z, rot].every(Number.isFinite)) this.lisaa({ x, z, rot });
  }
  toJSON() { return this.list.length ? this.list.map((p) => [Math.round(p.x * 1000) / 1000, Math.round(p.z * 1000) / 1000, p.rot]) : undefined; }
  avain(p) { return Math.floor(p.x / SOLU) + ':' + Math.floor(p.z / SOLU); }
  likaa(p) { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) this.muuttui.add(this.avain({ x: p.x + a, z: p.z + b })); }   // myös naapurien reunat
  lisaa(p) { this.list.push(p); this.likaa(p); }
  poista(ehto) { const pois = this.list.filter(ehto); if (pois.length) { const S = new Set(pois); this.list = this.list.filter((p) => !S.has(p)); pois.forEach((p) => this.likaa(p)); } return pois; }
  kohdassa(x, z, e = 0) { return this.list.find((p) => Math.abs(p.x - x) < 1.5 + e && Math.abs(p.z - z) < 1.5 + e && sisaan(p, x, z).every((q) => Math.abs(q) < 0.5 + e)); }
  lahin(x, z, r) { let b = null; for (const p of this.list) { const d = Math.hypot(p.x - x, p.z - z); if (d < r) { r = d; b = p; } } return b; }
  // uusi lattia peittää ruudun: vaot eivät jää laudan läpi
  lattiat(L) { if (this.list.length) this.poista((p) => L.some((b) => { if (Math.abs(b.x - p.x) > 4 || Math.abs(b.z - p.z) > 4 || b.y > this.T.height(p.x, p.z) + 0.9) return false; const [u, v] = sisaan(b, p.x, p.z), A = b.ala; return u > A[0] - 0.4 && u < A[1] + 0.4 && v > A[2] - 0.4 && v < A[3] + 0.4; })); }
  naapuri(p, u, v) { const [x, z] = ulos(p, u, v); return this.list.some((q) => q !== p && Math.abs(q.x - x) < 0.06 && Math.abs(q.z - z) < 0.06 && suuntaEro(q.rot, p.rot) < 1); }

  update(px, pz) {
    for (const k of this.muuttui) { this.muuttui.delete(k); this.rakenna(k); break; }   // yksi lohko kuvaa kohti
    for (const m of this.solut.values()) m.visible = Math.hypot(m.userData.x - px, m.userData.z - pz) < NAKYY;
  }
  rakenna(k) {
    const vanha = this.solut.get(k); if (vanha) { this.scene.remove(vanha); vanha.geometry.dispose(); this.solut.delete(k); }
    const L = this.list.filter((p) => this.avain(p) === k); if (!L.length) return;
    const P = [], C = [], U = [], I = [];
    for (const p of L) {
      const n = P.length / 3, eka = this.naapuri(p, 0, -1), vika = this.naapuri(p, 0, 1), vas = this.naapuri(p, -1, 0), oik = this.naapuri(p, 1, 0);
      for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
        const u = i / NU - 0.5, v = j / NV - 0.5, h1 = hash2(Math.round(p.x * 50) + i, Math.round(p.z * 50) + j, 881), h2 = hash2(Math.round(p.x * 50) + i, Math.round(p.z * 50) + j, 882);
        const paa = (j === 0 && !eka) || (j === NV && !vika), reuna = (i === 0 && !vas) || (i === NU && !oik), sisalla = j > 0 && j < NV && i > 0 && i < NU;
        const a = 0.5 + 0.5 * Math.cos(u * Math.PI * 6);   // 1 = harja, 0 = vaon pohja
        let y = 0.03 + a * 0.085 + (sisalla ? (h1 - 0.5) * 0.034 : 0); if (paa || reuna) y = -0.05;
        const [x, z] = ulos(p, u + (sisalla ? (h2 - 0.5) * 0.03 : 0), v + (sisalla ? (h1 - 0.5) * 0.07 : 0));
        P.push(x, this.T.height(x, z) + y, z); c0.copy(VAKO).lerp(HARJA, a * 0.85 + h2 * 0.15).multiplyScalar(0.92 + h1 * 0.16); C.push(c0.r, c0.g, c0.b); U.push(x / 1.28, z / 1.28);
        if (i < NU && j < NV) { const q = n + j * (NU + 1) + i, r = q + NU + 1; I.push(q, r, q + 1, q + 1, r, r + 1); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, this.mat); m.receiveShadow = true; m.layers.set(1); const [a, b] = k.split(':').map(Number); m.userData.x = (a + 0.5) * SOLU; m.userData.z = (b + 0.5) * SOLU; this.scene.add(m); this.solut.set(k, m);
  }
}
