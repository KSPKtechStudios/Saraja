import * as THREE from 'three';
import { BIOME } from './terrain.js';
import { CHUNK, pinta } from './world.js';
import { lapivalo } from './tyyli.js';
import { makeTerrainMaterial } from './materials.js';

// Kaukomaisema (ohjeet 606–607): lähilohkojen takana maasto jatkuu karkeana (piste 24 m välein) ja metsät litteinä puukuvina.
// Maa on laattoina, joista kukin on kaksi piirtokutsua: maa ja sen puut. Puukuvat otetaan latauksessa pelin omista puumalleista,
// joten kaukainen metsä on samaa puuta kuin läheinen. Lohkokartta (yksi kuvapiste lohkoa kohden) kertoo, missä oikea maasto on jo
// valmis: siellä kaukainen maa painuu piiloon ja puut kutistuvat pois.
const RUUTU = 24, N = 16, LAATTA = RUUTU * N, KARTTA = 128;
const LAJIT = ['spruceLod', 'pineLod', 'birchLod', 'honkaLod', 'bigSpruceLod', 'suomantyLod', 'ohutkoivuLod', 'kelo'];
const LAJIMAT = [['bark', 'spruceCards'], ['pineBark', 'pineTufts'], ['birchBark', 'birchLeaves'], ['pineBark', 'pineTufts'], ['bark', 'spruceCards', 'naava'], ['bogPineBark', 'bogPineTufts'], ['birchBark', 'birchLeaves'], ['keloBark']];
// biomi -> puita 48 m lohkolla ja lajien osuudet (LAJIT-järjestys); mitattu oikeista lohkoista
const METSA = {
  [BIOME.NIITTY]: [5, [0.25, 0.05, 0.6, 0, 0.03, 0, 0.07, 0]],
  [BIOME.HAVU]: [25, [0.62, 0.18, 0.11, 0.04, 0.04, 0, 0, 0.03]],
  [BIOME.SUO]: [16, [0, 0.1, 0.13, 0, 0, 0.72, 0, 0.05]],
  [BIOME.AARNI]: [38, [0.02, 0, 0.02, 0.39, 0.55, 0, 0, 0.02]],
  [BIOME.LEHTO]: [48, [0, 0, 0.2, 0, 0, 0, 0.8, 0]],
  [BIOME.VAARA]: [25, [0.02, 0.8, 0.04, 0.1, 0, 0, 0, 0.04]],
};
const KW = 128, KH = 256;   // yhden puukuvan koko

export class Kaukomaisema {
  constructor(game, world) {
    this.g = game; this.T = world.pohja; this.world = world; this.R = 0; this.laatat = new Map(); this.jono = []; this.tyo = null; this.kes = null;
    this.ryhma = new THREE.Group(); this.ryhma.matrixAutoUpdate = false; this.ryhma.visible = false; game.scene.add(this.ryhma);
    this.data = new Uint8Array(KARTTA * KARTTA); this.tavoite = new Uint8Array(KARTTA * KARTTA);
    const k = this.kartta = new THREE.DataTexture(this.data, KARTTA, KARTTA, THREE.RedFormat); k.wrapS = k.wrapT = THREE.RepeatWrapping; k.magFilter = k.minFilter = THREE.LinearFilter; k.unpackAlignment = 1; k.needsUpdate = true;
    this.maaMat = this.maaAine(); this.puukuvat(); this.puuMat = this.puuAine();
    const q = this.nelio = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); q.setIndex([0, 1, 2, 0, 2, 3]);
    const ix = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; ix.push(...((i + j) & 1 ? [a, c, b, b, c, d] : [a, c, d, a, d, b])); }
    this.indeksi = new THREE.BufferAttribute(new Uint16Array(ix), 1);
  }

  // Puumallit kuvataan sivulta yhteen kuvaan
  puukuvat() {
    const W = this.world, R = this.g.renderer, n = LAJIT.length, rt = this.rt = new THREE.WebGLRenderTarget(KW * n, KH, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 });
    const S = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, 0, 0.1, 100), vv = new THREE.Color(), va = R.getClearAlpha(), vrt = R.getRenderTarget(), ac = R.autoClear, aineet = new Map(); R.getClearColor(vv);
    this.koot = LAJIT.map((l, i) => {
      const geo = W.geos[l]; geo.computeBoundingBox(); const b = geo.boundingBox, w = Math.max(b.max.x, -b.min.x), h = b.max.y;
      const m = LAJIMAT[i].map((k) => { const o = W.mats[k]; if (!aineet.has(o)) aineet.set(o, new THREE.MeshBasicMaterial({ map: o.map, vertexColors: o.vertexColors, color: o.color, alphaTest: o.alphaTest, side: THREE.DoubleSide })); return aineet.get(o); });
      const o = new THREE.Mesh(geo, geo.groups.length ? m : m[0]); o.position.z = -50;
      cam.left = -w; cam.right = w; cam.top = h; cam.bottom = 0; cam.updateProjectionMatrix();
      rt.viewport.set(i * KW, 0, KW, KH); rt.scissor.set(i * KW, 0, KW, KH); rt.scissorTest = true;
      S.add(o); R.setRenderTarget(rt); R.setClearColor(0x26331c, 0); R.autoClear = false; R.clear(); R.render(S, cam); S.remove(o);
      return [w, h];
    });
    R.setRenderTarget(vrt); R.setClearColor(vv, va); R.autoClear = ac; rt.scissorTest = false; rt.viewport.set(0, 0, KW * n, KH);
    for (const m of aineet.values()) m.dispose();
  }

  maaAine() {
    const m = makeTerrainMaterial(), alku = m.onBeforeCompile, kartta = { value: this.kartta };
    m.onBeforeCompile = (sh) => {
      alku(sh); sh.uniforms.uLohkot = kartta;
      sh.vertexShader = 'uniform sampler2D uLohkot;\n' + sh.vertexShader.replace('vSplat = splat;', `transformed.y -= 3.0 * textureLod(uLohkot, position.xz / ${(CHUNK * KARTTA).toFixed(1)}, 0.0).r; vSplat = splat;`);
      sh.fragmentShader = 'uniform sampler2D uLohkot;\n' + sh.fragmentShader.replace('vec2 tuv = vWPos.xz * 0.4;', `if (textureLod(uLohkot, vWPos.xz / ${(CHUNK * KARTTA).toFixed(1)}, 0.0).r > 0.95) discard;\nvec2 tuv = vWPos.xz * 0.4;`);   // perusmateriaali on jo korvannut map_fragmentin
    };
    m.customProgramCacheKey = () => 'kaukomaa'; return m;
  }

  puuAine() {
    const m = new THREE.MeshLambertMaterial({ map: this.rt.texture, alphaTest: 0.4 }), kartta = { value: this.kartta }, koot = { value: this.koot.map(([w, h]) => new THREE.Vector2(w, h)) };
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uLohkot = kartta; sh.uniforms.uKoot = koot;
      sh.vertexShader = `uniform sampler2D uLohkot; uniform vec2 uKoot[${LAJIT.length}]; attribute vec4 aPaikka; attribute vec2 aLaji; varying float vSavy;\n` + sh.vertexShader
        .replace('#include <uv_vertex>', `#include <uv_vertex>
          int laji = int(aLaji.x + 0.5); float puoli = aLaji.y < 0.5 ? uv.x : 1.0 - uv.x;
          vMapUv = vec2((aLaji.x + 0.02 + puoli * 0.96) / ${LAJIT.length}.0, uv.y);`)
        .replace('#include <beginnormal_vertex>', `vec3 kk = cameraPosition - aPaikka.xyz; vec2 kh = normalize(kk.xz + vec2(1e-4, 0.0));
          vec3 objectNormal = normalize(vec3(kh.x * 0.45, 0.8, kh.y * 0.45));`)
        .replace('#include <begin_vertex>', `float koko = aPaikka.w * (1.0 - texelFetch(uLohkot, ivec2(floor(aPaikka.xz / ${CHUNK.toFixed(1)})) & ${KARTTA - 1}, 0).r);
          vec2 wh = uKoot[laji] * koko; vSavy = 0.8 + 0.3 * fract(aLaji.y * 7.31);
          vec3 transformed = aPaikka.xyz + vec3(kh.y, 0.0, -kh.x) * position.x * wh.x + vec3(0.0, position.y * wh.y, 0.0);`);
      sh.fragmentShader = 'varying float vSavy;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= vSavy;'); lapivalo(sh);
    };
    m.customProgramCacheKey = () => 'kaukopuu'; return m;
  }

  // Yksi laatta: korkeudet, värit ja puut. Tauko joka rivin jälkeen, joten työ jakautuu monelle kuvalle.
  *tee(ti, tj) {
    const T = this.T, B = N + 3, H = new Float32Array(B * B), x0 = ti * LAATTA, z0 = tj * LAATTA, W = N + 1, bio = new Uint8Array(W * W), c = new THREE.Color();
    for (let j = 0; j < B; j++) { for (let i = 0; i < B; i++) H[j * B + i] = T.height(x0 + (i - 1) * RUUTU, z0 + (j - 1) * RUUTU); yield; }
    const pos = new Float32Array(W * W * 3), nor = new Float32Array(W * W * 3), col = new Float32Array(W * W * 3), spl = new Float32Array(W * W * 3); let ala = 1e9, yla = -1e9;
    for (let j = 0; j < W; j++) {
      for (let i = 0; i < W; i++) {
        const k = j * W + i, b = (j + 1) * B + i + 1, h = H[b], x = x0 + i * RUUTU, z = z0 + j * RUUTU, bi = bio[k] = T.biome(x, z, h, false);
        let nx = H[b - 1] - H[b + 1], ny = 2 * RUUTU, nz = H[b - B] - H[b + B]; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
        const n1 = T.nDetail(x * 0.045, z * 0.045) * 0.5 + 0.5, n2 = T.nDetail(x * 0.19 + 31, z * 0.19) * 0.5 + 0.5, w = pinta(T, bi, x, z, h, n1, n2, c); c.multiplyScalar(0.92 + n2 * 0.14);
        const o = k * 3; pos[o] = x; pos[o + 1] = h; pos[o + 2] = z; nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz; col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b; spl[o] = w[0]; spl[o + 1] = w[1]; spl[o + 2] = w[2];
        ala = Math.min(ala, h); yla = Math.max(yla, h);
      }
      yield;
    }
    // puut: arvottu paikka, korkeus karkeasta verkosta ja biomi lähimmästä pisteestä
    let s = (Math.imul(ti, 73856093) ^ Math.imul(tj, 19349663) ^ this.world.seed) >>> 0 || 1; const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    const P = [], L = [], lohkoja = (LAATTA / CHUNK) ** 2, yrit = 48 * lohkoja;
    for (let q = 0; q < yrit; q++) {
      const u = r() * N, v = r() * N, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * W + i, m = METSA[bio[Math.round(v) * W + Math.round(u)]];
      const a = r(), b = r(), e = r(), sk = r(); if (!m || a > m[0] / 48) continue;
      const y = (pos[k * 3 + 1] * (1 - f) + pos[k * 3 + 4] * f) * (1 - g) + (pos[(k + W) * 3 + 1] * (1 - f) + pos[(k + W) * 3 + 4] * f) * g; if (y < 0.35) continue;
      let laji = 0, t = b; while (laji < LAJIT.length - 1 && (t -= m[1][laji]) >= 0) laji++;
      P.push(x0 + u * RUUTU, y - 0.25, z0 + v * RUUTU, 0.78 + sk * 0.44); L.push(laji, e);
    }
    const G = new THREE.BufferGeometry(); G.setIndex(this.indeksi); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col], ['splat', spl]]) G.setAttribute(k, new THREE.BufferAttribute(a, 3));
    const sade = new THREE.Sphere(new THREE.Vector3(x0 + LAATTA / 2, (ala + yla) / 2 + 12, z0 + LAATTA / 2), Math.hypot(LAATTA / 2, LAATTA / 2, (yla - ala) / 2 + 18)); G.boundingSphere = sade;
    const maa = new THREE.Mesh(G, this.maaMat), o = { ti, tj, maa, puut: null, n: L.length / 2 };
    if (o.n) { const I = new THREE.InstancedBufferGeometry(); I.setIndex(this.nelio.index); for (const k of ['position', 'normal', 'uv']) I.setAttribute(k, this.nelio.attributes[k]); I.setAttribute('aPaikka', new THREE.InstancedBufferAttribute(new Float32Array(P), 4)); I.setAttribute('aLaji', new THREE.InstancedBufferAttribute(new Float32Array(L), 2)); I.instanceCount = o.n; I.boundingSphere = sade; o.puut = new THREE.Mesh(I, this.puuMat); }
    for (const m of [maa, o.puut]) if (m) { m.matrixAutoUpdate = false; this.ryhma.add(m); }
    this.laatat.set(ti + ',' + tj, o); this.harvenna(o);
  }

  // Mitä kauempana, sitä harvempi metsä: puut ovat jo satunnaisessa järjestyksessä, joten niistä piirretään vain alkupää
  harvenna(o) {
    if (!o.puut || !this.kes) return;
    const d = Math.hypot((o.ti + 0.5) * LAATTA - this.kes[0], (o.tj + 0.5) * LAATTA - this.kes[1]); o.puut.geometry.instanceCount = Math.ceil(o.n * Math.min(1, Math.max(0.4, 1.25 - d / 1600)));
  }

  poista(k, o) { this.ryhma.remove(o.maa); o.maa.geometry.dispose(); if (o.puut) { this.ryhma.remove(o.puut); o.puut.geometry.dispose(); } this.laatat.delete(k); }

  get valmis() { return !this.R || (!!this.kes && !this.jono.length && !this.tyo); }

  update(px, pz, R, dt, nopea = false) {
    if (R !== this.R) { this.R = R; this.kes = null; if (!R) { this.jono = []; this.tyo = null; for (const [k, o] of [...this.laatat]) this.poista(k, o); } }
    this.ryhma.visible = !!R; if (!R) return;
    if (!this.kes || Math.hypot(px - this.kes[0], pz - this.kes[1]) > 64) {
      this.kes = [px, pz]; const D = [], a = Math.ceil(R / LAATTA) + 1, ci = Math.floor(px / LAATTA), cj = Math.floor(pz / LAATTA);
      const et = (i, j) => Math.hypot(Math.max(i * LAATTA - px, 0, px - (i + 1) * LAATTA), Math.max(j * LAATTA - pz, 0, pz - (j + 1) * LAATTA));
      for (let j = cj - a; j <= cj + a; j++) for (let i = ci - a; i <= ci + a; i++) { const d = et(i, j); if (d < R && !this.laatat.has(i + ',' + j)) D.push([d, i, j]); }
      this.jono = D.sort((p, q) => p[0] - q[0]);
      for (const [k, o] of [...this.laatat]) if (et(o.ti, o.tj) > R + 250) this.poista(k, o); else this.harvenna(o);
    }
    const loppu = performance.now() + (nopea ? 25 : 0.8);
    do {
      if (!this.tyo) { const s = this.jono.shift(); if (!s) break; if (this.laatat.has(s[1] + ',' + s[2])) continue; this.tyo = this.tee(s[1], s[2]); }
      if (this.tyo.next().done) this.tyo = null;
    } while (performance.now() < loppu);
    this.lohkot(nopea ? 1 : dt);
  }

  // Lohkokartta: valmis lohko liukuu näkyviin 0,4 sekunnissa
  lohkot(dt) {
    const W = this.world, t = this.tavoite, d = this.data, ix = (cx, cz) => (cz & KARTTA - 1) * KARTTA + (cx & KARTTA - 1);
    t.fill(0); for (const ch of W.chunks.values()) t[ix(ch.cx, ch.cz)] = 255;
    const as = Math.max(1, Math.round(dt / 0.4 * 255)); let muutos = false;
    for (let i = 0; i < d.length; i++) if (d[i] !== t[i]) { d[i] = t[i] ? Math.min(255, d[i] + as) : 0; muutos = true; }
    if (muutos) this.kartta.needsUpdate = true;
  }

  dispose() { for (const [k, o] of [...this.laatat]) this.poista(k, o); this.g.scene.remove(this.ryhma); this.maaMat.dispose(); this.puuMat.dispose(); this.rt.dispose(); this.kartta.dispose(); }
}
