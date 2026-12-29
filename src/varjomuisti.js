import * as THREE from 'three';

// Varjokartan välimuisti (ohje 603). Varjokartan piirto oli lähes puolet näytönohjaimen työstä, vaikka maiseman varjot eivät liiku:
// puut eivät heilu varjokartassa, ja aurinko siirtyy kuvien välissä alle kartan pikselin.
// - Maiseman varjot piirretään takakarttaan muutaman kuvan aikana (KIERTO), ja valmis kartta vaihdetaan käyttöön kerralla.
// - Liikkuvat (hahmot, eläimet, nuolet, kaatuva puu) piirretään joka kuvassa etukartan päälle. Niiden alta otetaan ensin talteen
//   puhdas pala, joka palautetaan seuraavassa kuvassa, joten koko karttaa ei tarvitse kopioida eikä piirtää uudelleen.
const KIERTO = 0.13, VARA = 1.1;   // s maiseman kierrosta kohti; m luiden ulkopuolelle varattu tila (sarvet, esineet kädessä)
const _m = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Sphere(), _k = new THREE.Sphere();

export class Varjomuisti {
  constructor(game, piirto) { this.g = game; this.R = game.renderer; this.gl = this.R.getContext(); this.piirto = piirto; this.kehys = Object.assign(new THREE.Object3D(), { castShadow: false }); this.luu = new WeakMap(); this.palat = []; this.t = 0; this.nopeat = new Map(); }

  // Valon paikka talteen: takakartan kaikki erät piirretään samasta suunnasta, vaikka aurinko liikkuu
  valo(sun) { return { name: 'aurinko', shadow: sun.shadow, matrixWorld: sun.matrixWorld.clone(), target: { matrixWorld: sun.target.matrixWorld.clone() } }; }
  kartta(n) { const t = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.R.initRenderTarget(t); return t; }
  fb(t) { return this.R.properties.get(t).__webglFramebuffer; }

  alusta(sun, n) {
    this.sun = sun; this.n = n; for (const t of [this.etu, this.taka, this.pala]) t?.dispose();
    this.etu = this.kartta(n); this.taka = this.kartta(n); this.pala = this.kartta(n / 2); this.palat = []; this.erat = null; this.L = null;
    sun.shadow.map = this.etu; sun.shadow.camera.updateProjectionMatrix();
  }

  // r = [x, y, leveys, korkeus, talteen x, talteen y]
  kopioi(mista, mihin, takaisin) {
    if (!this.palat.length) return;
    const gl = this.gl, R = this.R; R.state.setScissorTest(false);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fb(mista)); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fb(mihin));
    for (const [x, y, w, h, u, v] of this.palat) { const a = [x, y, x + w, y + h], b = [u, v, u + w, v + h]; gl.blitFramebuffer(...(takaisin ? b : a), ...(takaisin ? a : b), gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); R.state.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // Kevyet puumallit varjokarttaan (sama varjo, neljäsosa kolmioista)
  piirra(L, lista, camera, tyhjenna) {
    const R = this.R, vaihto = [], clear = R.clear; this.kehys.children = lista;
    for (const o of lista) { const lo = o.userData.lo; if (lo?.isBufferGeometry && o.geometry !== lo) { o.geometry = lo; vaihto.push(o); } }
    if (!tyhjenna) R.clear = () => {};
    const sm = R.shadowMap, u = sm.needsUpdate; sm.needsUpdate = true; this.sun.shadow.needsUpdate = true;
    try { this.piirto.call(sm, [L], this.kehys, camera); } finally { R.clear = clear; for (const o of vaihto) o.geometry = o.userData.hi; this.kehys.children = []; sm.needsUpdate = u; }
  }

  liikkuva(o) {
    let q = this.luu.get(o), l = !!q; if (!l) o.traverse((m) => { if (m.isSkinnedMesh) l = true; }); if (!l) return false;
    if (!q) this.luu.set(o, q = { luut: [], r: 0, x: 0, y: 0, z: 0 }); q.luut.length = 0; o.traverse((m) => { if (m.isBone) q.luut.push(m); });
    return true;
  }

  // Uusi kierros: maiseman varjostavat osat, jotka osuvat karttaan, jaettuna yhtä raskaisiin eriin
  aloita(scene, camera, n) {
    const sh = this.sun.shadow, L = this.valo(this.sun), E = Array.from({ length: n }, () => ({ w: 0, l: [] })), O = []; sh.updateMatrices(L); const F = sh.getFrustum();
    const lue = (o) => {
      if (!o.visible) return;
      if (o.isMesh && o.castShadow && o.layers.test(camera.layers) && (!o.frustumCulled || F.intersectsObject(o))) { const g = o.userData.lo?.isBufferGeometry ? o.userData.lo : o.geometry; O.push([600 + (g.index?.count || g.attributes.position?.count || 0) / 3 * (o.isInstancedMesh ? o.count : 1), o]); }
      for (const c of o.children) lue(c);
    };
    for (const o of scene.children) if (!this.liikkuva(o) && !this.nopeat.has(o)) lue(o);
    O.sort((a, b) => b[0] - a[0]); for (const [w, o] of O) { let e = E[0]; for (const q of E) if (q.w < e.w) e = q; e.w += w; e.l.push(o); }
    this.L2 = L; this.erat = E.map((e) => e.l); this.era = 0; this.maara = O.length;
  }
  jatka(camera) {
    this.sun.shadow.map = this.taka;
    this.piirra(this.L2, this.erat[this.era].filter((o) => o.parent), camera, this.era === 0); this.era++;
    if (this.era < this.erat.length) return false;
    [this.etu, this.taka] = [this.taka, this.etu]; this.L = this.L2; this.erat = null; this.palat = []; return true;   // uusi etukartta on puhdas
  }

  // Liikkuvan alue kartassa
  alue(o) {
    const n = this.n, sh = this.sun.shadow, m = n / (sh.camera.right - sh.camera.left);
    if (this.luu.has(o)) {   // luiden ympärys
      const L = this.luu.get(o).luut; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
      for (const b of L) { const e = b.matrixWorld.elements, x = e[12], y = e[13], z = e[14]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      if (!L.length) return null; const h = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2; _s.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); _s.radius = h + Math.min(VARA, 0.2 + h) + (o === this.g.player?.model?.root ? 1.6 : 0);
    }
    else { _s.makeEmpty(); o.traverse((c) => { if (!c.isMesh) return; const g = c.geometry; if (c.isInstancedMesh) { if (!c.boundingSphere) c.computeBoundingSphere(); _k.copy(c.boundingSphere); } else { if (!g.boundingSphere) g.computeBoundingSphere(); _k.copy(g.boundingSphere); } _s.union(_k.applyMatrix4(c.matrixWorld)); }); _s.radius += 0.2; }
    _p.copy(_s.center).applyMatrix4(sh.matrix); const r = _s.radius * m, x0 = Math.max(0, Math.floor(_p.x * n - r)), y0 = Math.max(0, Math.floor(_p.y * n - r)), x1 = Math.min(n, Math.ceil(_p.x * n + r)), y1 = Math.min(n, Math.ceil(_p.y * n + r));
    return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0, 0, 0] : null;
  }
  // Talletuspaikat riveittäin; mikä ei mahdu, saa varjonsa maiseman mukana
  pakkaa(A) {
    A.sort((a, b) => b.r[3] - a.r[3]); const N = this.n / 2, ulos = []; let x = 0, y = 0, k = 0;
    for (const q of A) { const r = q.r; if (r[2] > N || r[3] > N) continue; if (x + r[2] > N) { x = 0; y += k; k = 0; } if (y + r[3] > N) continue; r[4] = x; r[5] = y; x += r[2]; k = Math.max(k, r[3]); ulos.push(q); }
    return ulos;
  }

  render(lights, scene, camera) {
    const g = this.g, sm = this.R.shadowMap, sun = g.sky?.sun;
    if (!sm.enabled || (!sm.autoUpdate && !sm.needsUpdate) || !lights.length) return;
    if (lights.length !== 1 || lights[0] !== sun || !sun.shadow.autoUpdate) { this.piirto.call(sm, lights, scene, camera); return; }
    const sh = sun.shadow, rt = this.R.getRenderTarget(), nyt = performance.now(), dt = Math.min(0.1, (nyt - this.t) / 1000); this.t = nyt;
    // pysähtynyt pysyy liikkuvien joukossa vielä hetken, kunnes se on ehtinyt maiseman karttaan
    for (const a of g.arrows?.list || []) if (!a.stuck) this.nopeat.set(a.m, nyt); for (const o of g.kaato?.liikkeessa() || []) this.nopeat.set(o, nyt);
    for (const [o, t] of this.nopeat) if (nyt - t > 600 || !o.parent) this.nopeat.delete(o);
    if (this.sun !== sun || this.n !== sh.mapSize.x || (sh.map !== this.etu)) this.alusta(sun, sh.mapSize.x);
    // ensimmäinen kerta ja pitkä siirtymä (uusi paikka, luolasta ulos): koko kartta heti
    if (!this.L || _m.setFromMatrixPosition(sun.target.matrixWorld).distanceTo(_p.setFromMatrixPosition(this.L.target.matrixWorld)) > 16) { this.aloita(scene, camera, 1); this.jatka(camera); }
    else {
      if (!this.erat) this.aloita(scene, camera, Math.max(2, Math.min(8, Math.round(KIERTO / Math.max(0.004, dt)))));
      if (!this.jatka(camera)) { this.kopioi(this.pala, this.etu, true); this.palat = []; }
    }
    sh.map = this.etu; sh.updateMatrices(this.L);
    const F = sh.getFrustum(), A = [];
    for (const o of scene.children) {
      if (!o.visible || !(this.luu.has(o) || this.nopeat.has(o))) continue;
      const r = this.alue(o); if (r && F.intersectsSphere(_s)) A.push({ o, r });
    }
    const D = this.pakkaa(A); this.palat = D.map((q) => q.r);
    if (D.length) { this.kopioi(this.etu, this.pala, false); this.piirra(this.L, D.map((q) => q.o), camera, false); }
    this.R.setRenderTarget(rt);
    sh.needsUpdate = false;
  }
}
