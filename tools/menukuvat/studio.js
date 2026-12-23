// Menukuvien kuvausstudio: koko peli ja siihen lavastuksen apurit (window.S). Ei kuulu peliin; ks. kuvaa.mjs.
import * as THREE from 'three';
import '../../src/main.js';
import { asetaMonta, TASOT } from '../../src/asetukset.js';
import { PRESETS } from '../../src/weather.js';
import { BIOME } from '../../src/terrain.js';
import { windState, wind } from '../../src/materials.js';
import { TYPES } from '../../src/world.js';
import { ITEMS } from '../../src/inventory.js';

window.THREE = THREE;
const S = window.S = { THREE, BIOME, PRESETS, TYPES, ITEMS, windState, wind };
let g, piirto, dt = 0;

// toistettava satunnaisuus: sama kohtaus näyttää joka ajolla samalta
S.siemen = (n) => { let a = n >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

S.alku = (seed) => {
  g = window.g = window.__saraja;
  g.renderer.setAnimationLoop(null);
  asetaMonta({ ...TASOT.ultra, autotarkkuus: false, tarkkuus: 100, pikselit: 1, dof: true, aanet: false });
  S.siemen(7); g.setupWorld(seed, null);
  g.ui.hideMenu(); g.state = 'play'; g.paused = false; g.input.noLock = true;
  piirto = g.post.render; g.clock.getDelta = () => dt;
  g.sfx.init = () => {};
  g.renderer.domElement.style.display = 'none';
  g.world.preload(g.player.pos.x, g.player.pos.z, 2);
};
// aika etenee ilman piirtämistä
S.askel = (n, d = 1 / 30, f = null) => { dt = d; g.post.render = () => {}; for (let i = 0; i < n; i++) { f?.(i); g.loop(); } g.post.render = piirto; };
// maasto valmiiksi pisteen ympärille
S.lataa = (x, z) => { const W = g.world; W.update(x, z, 0); for (let i = 0; i < 4000 && W.busy; i++) W.update(x, z, 0); g.grass.last = null; g.grass.update(x, z); };
S.pelaaja = (x, z, facing) => { const p = g.player; p.pos.set(x, g.world.terrain.height(x, z), z); p.vel?.set(0, 0, 0); if (facing != null) p.facing = facing; };
// kamera: paikka, katseen kohde ja kuvakulma (pieni = pitkä putki)
S.kamera = (P, K, fov = 40, kallistus = 0) => {
  S.kam = { P, K, fov }; g.camera.fov = fov;
  g.camHook = (c) => { c.position.set(...P); c.lookAt(...K); if (kallistus) c.rotateZ(kallistus); };
};
S.maa = (x, z) => g.world.terrain.height(x, z);
S.valo = (tyyppi, vari, voima, P, o = {}) => {
  const L = tyyppi === 'kohde' ? new THREE.SpotLight(vari, voima, o.d || 0, o.kulma || 0.6, o.pehmeys ?? 0.6, o.decay ?? 1.5) : new THREE.PointLight(vari, voima, o.d || 0, o.decay ?? 1.6);
  L.position.set(...P); if (o.K) { L.target.position.set(...o.K); g.scene.add(L.target); } g.scene.add(L); (S.valot ||= []).push(L); return L;
};
S.valotPois = () => { for (const L of S.valot || []) { g.scene.remove(L); if (L.target) g.scene.remove(L.target); } S.valot = []; };
// valmis kuva; pelin tila ei etene
S.kuva = (w, h, laatu = 0.95, tyyppi = 'image/webp') => {
  const r = g.renderer; dt = 0; g.paused = true;
  r.setPixelRatio(1); r.setSize(w, h, false); g.post.setSize(w, h); g.camera.aspect = w / h; g.camera.updateProjectionMatrix();
  g.loop(); const u = r.domElement.toDataURL(tyyppi, laatu); g.paused = false; return u;
};
