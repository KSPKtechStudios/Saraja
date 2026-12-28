// Viljelymaa (ohje 568): kuokalla käännetyt 1 m:n ruudut. Ruudussa on kolme vakoa, jotka jatkuvat samansuuntaiseen naapuriin.
// Ruutu { x, z, rot }: rot asteina kuten rakennuksilla (liitos.js), ja vaot kulkevat paikallisen z-akselin suuntaan.
// Ruudut ovat vain tietoa. Näkyvä pelto on niistä pehmennetty alue (ohje 569): reuna on rosoinen ja pyöristyy, vaot mutkittelevat ja
// madaltuvat reunaa kohti, ja multa hajoaa pikseleinä ympäröivään maahan. Kohina riippuu paikasta maailmassa, joten viereiset ruudut
// sulavat yhteen. Verkko tehdään 4 m:n lohkoittain, jotta isokin pelto muuttuu nykimättä. Paljas multa alla on maaston omaa väriä (maasto.js).
import * as THREE from 'three';
import { sisaan, ulos } from './liitos.js';
import { terrainSoilTexture } from './textures.js';
import { hash2 } from './noise.js';

const SOLU = 4, NAKYY = 80, NU = 12, NV = 8, MU = 8, MV = 5;   // lohko ja näkyvyys (m), ruudun jako poikittain ja pitkittäin, reunan ylitys
const HARJA = new THREE.Color(0xb98a60), VAKO = new THREE.Color(0x5e4430), REUNA = new THREE.Color(0x8c7053).multiplyScalar(1.5), c0 = new THREE.Color();
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const peitto = (d) => ss(-0.34, 0.34, 0.5 - Math.abs(d));   // yhden ruudun osuus: 1 keskellä, 0,5 reunalla
let nro = 0;
const suuntaEro = (a, b) => { const d = (((a - b) % 180) + 180) % 180; return Math.min(d, 180 - d); };

export class Pellot {
  constructor(scene, terrain, data) {
    this.scene = scene; this.T = terrain; this.list = []; this.solut = new Map(); this.muuttui = new Set();
    this.mat = new THREE.MeshLambertMaterial({ map: terrainSoilTexture(), vertexColors: true, flatShading: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    this.mat.onBeforeCompile = (sh) => {   // reuna hajoaa 2 cm:n pikseleinä ja niiden rykelminä
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec2 pk = floor(vMapUv * 64.0), pr = floor(vMapUv * 16.0);
        float pn = 0.45 * fract(sin(dot(pk, vec2(12.9898, 78.233))) * 43758.5453) + 0.55 * fract(sin(dot(pr, vec2(39.346, 11.135))) * 24634.6345);
        if (vColor.a <= pn * 0.96 + 0.02) discard;
        diffuseColor.a = 1.0;`);
    };
    this.mat.customProgramCacheKey = () => 'pelto1';
    // tyhjä kolmio, jotta aineen varjostin on valmis jo latauksessa eikä ensimmäinen isku nykäise
    const g = new THREE.BufferGeometry(); for (const [n, k] of [['position', 3], ['color', 4], ['uv', 2]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(3 * k), k));
    const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.receiveShadow = true; scene.add(m);
    for (const [x, z, rot] of Array.isArray(data) ? data : []) if ([x, z, rot].every(Number.isFinite)) this.lisaa({ x, z, rot });
  }
  toJSON() { return this.list.length ? this.list.map((p) => [Math.round(p.x * 1000) / 1000, Math.round(p.z * 1000) / 1000, p.rot]) : undefined; }
  avain(p) { return Math.floor(p.x / SOLU) + ':' + Math.floor(p.z / SOLU); }
  likaa(p) { for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) this.muuttui.add(this.avain({ x: p.x + a, z: p.z + b })); }   // myös naapurien reunat
  lisaa(p) { this.list.push(p); this.vanhentunut = true; this.likaa(p); }
  poista(ehto) { const pois = this.list.filter(ehto); if (pois.length) { const S = new Set(pois); this.list = this.list.filter((p) => !S.has(p)); this.vanhentunut = true; pois.forEach((p) => this.likaa(p)); } return pois; }
  kohdassa(x, z, e = 0) { return this.list.find((p) => Math.abs(p.x - x) < 1.5 + e && Math.abs(p.z - z) < 1.5 + e && sisaan(p, x, z).every((q) => Math.abs(q) < 0.5 + e)); }
  lahin(x, z, r) { let b = null; for (const p of this.list) { const d = Math.hypot(p.x - x, p.z - z); if (d < r) { r = d; b = p; } } return b; }
  // uusi lattia peittää ruudun: vaot eivät jää laudan läpi
  lattiat(L) { if (this.list.length) this.poista((p) => L.some((b) => { if (Math.abs(b.x - p.x) > 4 || Math.abs(b.z - p.z) > 4 || b.y > this.T.height(p.x, p.z) + 0.9) return false; const [u, v] = sisaan(b, p.x, p.z), A = b.ala; return u > A[0] - 0.4 && u < A[1] + 0.4 && v > A[2] - 0.4 && v < A[3] + 0.4; })); }
  // Samansuuntaiset vierekkäiset ruudut ovat yhtä peltoa: F = pellon koordinaatisto, S = sen ruudut kokonaislukuina
  ryhmittele() {
    const vapaat = new Set(this.list); this.vanhentunut = false;
    for (const p of this.list) {
      if (!vapaat.delete(p)) continue; const F = { x: p.x, z: p.z, rot: p.rot }, R = { F, S: new Set(['0:0']) }, jono = [p]; p.r = R; p.a = p.b = 0;
      while (jono.length) { const q = jono.pop(); for (const o of vapaat) { if (Math.abs(o.x - q.x) > 1.5 || Math.abs(o.z - q.z) > 1.5 || suuntaEro(o.rot, F.rot) > 1) continue; const [u, v] = sisaan(F, o.x, o.z), a = Math.round(u), b = Math.round(v); if (Math.abs(u - a) > 0.08 || Math.abs(v - b) > 0.08 || Math.abs(a - q.a) > 1 || Math.abs(b - q.b) > 1) continue; vapaat.delete(o); o.r = R; o.a = a; o.b = b; R.S.add(a + ':' + b); jono.push(o); } }
    }
  }
  // Pellon piste ryhmän koordinaateissa: paikka, korkeus maasta, väri ja peitto
  piste(R, u, v) {
    const N = this.T, [X, Z] = ulos(R.F, u, v), n1 = N.nDetail(X * 0.9 + 13, Z * 0.9 - 7), n2 = N.nDetail(X * 3.1 - 40, Z * 3.1 + 22), n3 = N.nDetail(X * 7.3 + 5, Z * 7.3 + 61);
    const u1 = u + N.nDetail(X * 0.42 + 210, Z * 0.42) * 0.26, v1 = v + N.nDetail(X * 0.42, Z * 0.42 - 310) * 0.26;   // reunaviiva kaartuilee
    let o = 0; const a0 = Math.round(u1), b0 = Math.round(v1); for (let b = b0 - 1; b <= b0 + 1; b++) for (let a = a0 - 1; a <= a0 + 1; a++) if (R.S.has(a + ':' + b)) o += peitto(u1 - a) * peitto(v1 - b);
    const q = o + (n1 * 0.26 + n2 * 0.17 + n3 * 0.07) * (1 - ss(0.75, 1, o) * 0.8), k = ss(0.32, 0.95, q);   // k = kuinka syvästi käännetty
    const mutka = N.nDetail(X * 0.55 + 90, Z * 0.55) * 0.09 + n2 * 0.035, harja = 0.5 + 0.5 * Math.cos((u + mutka) * Math.PI * 6), katko = 0.5 + 0.5 * ss(-0.75, 0.15, N.nDetail(X * 1.7 - 71, Z * 1.7 + 33) + n3 * 0.3);   // vaot mutkittelevat, ja harja on paikoin murtunut
    const y = 0.018 + k * (0.012 + harja * 0.085 * katko + n3 * 0.016) + Math.max(0, n2) * 0.012;
    const c = c0.copy(VAKO).lerp(HARJA, Math.min(1, harja * katko * 0.8 + 0.12 + n3 * 0.12)); c.lerp(REUNA, (1 - k) * 0.8).multiplyScalar(0.95 + n1 * 0.1);
    return [X, this.T.height(X, Z) + y, Z, c.r, c.g, c.b, ss(0.06, 0.58, q)];
  }

  update(px, pz) {
    for (const k of this.muuttui) { this.muuttui.delete(k); this.rakenna(k); break; }   // yksi lohko kuvaa kohti
    for (const m of this.solut.values()) m.visible = Math.hypot(m.userData.x - px, m.userData.z - pz) < NAKYY;
  }
  rakenna(k) {
    const vanha = this.solut.get(k); if (vanha) { this.scene.remove(vanha); vanha.geometry.dispose(); this.solut.delete(k); }
    const L = this.list.filter((p) => this.avain(p) === k); if (!L.length) return;
    if (this.vanhentunut) this.ryhmittele();
    const P = [], C = [], U = [], I = [], pisteet = new Map(), ruudut = new Set(), lisaa = (q) => { P.push(q[0], q[1], q[2]); C.push(q[3], q[4], q[5], q[6]); U.push(q[0] / 1.28, q[2] / 1.28); return P.length / 3 - 1; };
    for (const p of L) {
      const R = p.r, id = (R.nro ??= ++nro) + '/', pist = (i, j) => { const a = id + i + ':' + j; let n = pisteet.get(a); if (n === undefined) pisteet.set(a, n = lisaa(this.piste(R, i / NU - 0.5, j / NV - 0.5))); return n; };
      for (let j = -MV; j < NV + MV; j++) for (let i = -MU; i < NU + MU; i++) {
        const a = p.a * NU + i, b = p.b * NV + j, av = id + a + ':' + b; if (ruudut.has(av)) continue; ruudut.add(av);
        const A = pist(a, b), B = pist(a + 1, b), D = pist(a, b + 1), E = pist(a + 1, b + 1); if (C[A * 4 + 3] + C[B * 4 + 3] + C[D * 4 + 3] + C[E * 4 + 3] <= 0) continue;
        if ((i + j) & 1) I.push(A, D, B, B, D, E); else I.push(A, D, E, A, E, B);
      }
      // irtokokkareet pellolla ja sen reunan ulkopuolella
      for (let n = 0; n < 6; n++) {
        const h = (k) => hash2(Math.round(p.x * 20) + n * 7, Math.round(p.z * 20) + k, 885), u = p.a + (h(0) - 0.5) * 1.9, v = p.b + (h(1) - 0.5) * 1.9, q = this.piste(R, u, v), w = 0.022 + h(2) * 0.034, t = h(3) * 6.28; if (q[6] < 0.05 && h(4) < 0.4) continue;
        const f = 0.8 + h(5) * 0.35, V = [0, 1, 2, 3].map((k) => { const s = t + k * 1.571, d = w * (0.75 + h(6 + k) * 0.5); return lisaa([q[0] + Math.cos(s) * d, q[1] - 0.012, q[2] + Math.sin(s) * d, HARJA.r * f, HARJA.g * f, HARJA.b * f, 1]); }), H = lisaa([q[0] + (h(10) - 0.5) * w * 0.5, q[1] + w * 0.95, q[2] + (h(11) - 0.5) * w * 0.5, HARJA.r * f, HARJA.g * f, HARJA.b * f, 1]);
        for (let k = 0; k < 4; k++) I.push(V[k], H, V[(k + 1) % 4]);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, this.mat); m.receiveShadow = true; m.layers.set(1); const [a, b] = k.split(':').map(Number); m.userData.x = (a + 0.5) * SOLU; m.userData.z = (b + 0.5) * SOLU; this.scene.add(m); this.solut.set(k, m);
  }
}
