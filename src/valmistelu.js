import * as THREE from 'three';
import { TYPES, THIN } from './world.js';
import { makeAnimal, SPECIES as ELAIMET } from './animals.js';
import { makeWolf } from './wolves.js';
import { makeHiisi } from './hiisi.js';
import { maahisenKuva } from './maahinen.js';
import { valvottajanKuva } from './valvottaja.js';
import { pyovelinKuva } from './pyoveli.js';
import { makeBird, SPECIES as LINNUT } from './wildbirds.js';
import { janiksenKuva } from './hares.js';
import { ITEMS } from './inventory.js';
import { groundModel } from './drops.js';
import { BP } from './builds.js';
import { lahoAineet } from './laho.js';
import { makeHearth } from './nuotio.js';
import { makeTorch } from './torch.js';
import { VAATTEET } from './vaatteet.js';

// Kaikki, mitä pelissä voi tulla näkyviin, piirretään kerran latausnäytön takana (ohje 603). Näytönohjain kääntää varjostimen, kun
// materiaali piirtyy ensimmäisen kerran, ja se pysäytti kuvan kesken pelin: uuteen maastoon tullessa kääntyi jopa 20 ohjelmaa peräkkäin.
// Vaiheet: 1) mallit kootaan muutama kuvaa kohden, 2) ohjelmat käännetään rinnakkain (compileAsync), 3) mallit piirretään erissä,
// jolloin valmistuvat myös varjokartan ohjelmat ja kolmiot ja kuvat siirtyvät näytönohjaimelle.
const ERA = 14, TYO = 10;
let tehty = null;   // ohjelmat ovat yhteisiä kaikille maailmoille; viite pitää ne muistissa

export class Valmistelu {
  constructor(game) {
    this.g = game; this.ryhma = new THREE.Group(); this.ryhma.scale.setScalar(1e-4); this.vaihe = 'kokoa'; this.osat = []; this.i = 0; this.kierros = 0;   // kierros 0: maailman valot, kierros 1: repun esikuva piirtyy samassa kuvassa, jolloin valojen määrä ja ohjelmat ovat eri
    this.tyot = tehty ? [] : [...this.luettelo()]; if (tehty) this.vaihe = 'valmis';
  }
  get valmis() { return this.vaihe === 'valmis'; }

  *luettelo() {
    const g = this.g, W = g.world, B = g.builds, I = new THREE.Matrix4(), valk = new THREE.Color(1, 1, 1);
    const inst = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, 1); m.setMatrixAt(0, I); m.setColorAt(0, valk); return m; };
    for (const k in TYPES) {
      const d = TYPES[k]; if (!d.geo) continue;
      const mats = d.mats.map((m) => W.mats[m]), M = mats.length > 1 ? mats : mats[0];
      yield () => { const o = new THREE.Group(); o.add(inst(W.geos[d.geo], M)); if (d.lod) o.add(inst(W.geos[d.lod], M)); if (THIN.has(k)) o.add(inst(W.thin(d.geo), M)); if (d.marja) o.add(inst(W.geos[d.marja[0]], W.mats[d.marja[1]])); return o; };
    }
    yield () => { const o = new THREE.Group(), G = g.grass; o.add(inst(G.geo, G.mat), inst(G.fernGeo, G.fernMat), inst(G.geo, G.cottonMat)); o.children[2].instanceColor = null; return o; };
    for (const k in ELAIMET) yield () => makeAnimal(k).group;
    yield () => makeWolf().group; yield () => makeHiisi().group; yield () => maahisenKuva(); yield () => valvottajanKuva(); yield () => pyovelinKuva(); yield () => janiksenKuva();
    for (const k in LINNUT) yield () => makeBird(k).group;
    for (const k in ITEMS) yield () => groundModel(k, 1);
    yield () => makeTorch(true); yield () => { const h = makeHearth(); return h.isObject3D ? h : h.group || h.g || h.m; };
    yield () => g.kaato.lammitin();
    const puut = new Set();
    for (const id in BP) yield () => {
      const o = B.build(id), M = new Set(); o.traverse((m) => { if (m.isMesh && !Array.isArray(m.material)) M.add(m.material); });
      const geo = new THREE.BoxGeometry(1, 1, 1); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(72).fill(1), 3));
      for (const m of M) if (!puut.has(m)) { puut.add(m); o.add(new THREE.Mesh(geo, B.tintMat(m, 0xffffff))); for (const l of lahoAineet(m)) o.add(new THREE.Mesh(geo, l)); }
      return o;
    };
    if (B.ghostMat) yield () => { const o = new THREE.Group(), geo = new THREE.BoxGeometry(1, 1, 1); o.add(new THREE.Mesh(geo, B.ghostMat), new THREE.Mesh(geo, B.badMat)); return o; };
  }

  lisaa(o) { o.traverse((m) => { m.frustumCulled = false; if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.layers.enable(0); } if (m.isLight) m.visible = false; }); o.visible = false; this.ryhma.add(o); this.osat.push(o); }

  // Vaatteetkin puetaan vuorollaan latausnäytön takana, ettei pukeminen pysäytä peliä (ohje 592)
  pue(i) {
    const p = this.g.player, S = {}; if (!p?.model?.rp) return; p.sovitus = null;
    if (i >= 0) { for (const k in VAATTEET) (S[VAATTEET[k].osa] ||= []).push(k); p.sovitus = {}; for (const o in S) p.sovitus[o] = S[o][i % S[o].length]; }
    p.karvat(0);
  }

  // joka kuvassa ennen piirtoa
  askel() {
    const g = this.g; if (this.valmis) return;
    if (this.ryhma.parent !== g.scene) g.scene.add(this.ryhma);
    const c = g.camera; this.ryhma.position.copy(c.position).addScaledVector(c.getWorldDirection(new THREE.Vector3()), 3);
    if (this.vaihe === 'kokoa') {
      const nyt = performance.now(), loppu = nyt + Math.max(TYO, Math.min(150, (nyt - (this.ed || nyt)) / 2)); this.ed = nyt;
      while (this.i < this.tyot.length && performance.now() < loppu) { try { const o = this.tyot[this.i](); if (o) this.lisaa(o); } catch (e) { console.warn('valmistelu', e.message); } this.i++; }
      if (this.i < this.tyot.length) return;
      this.vaihe = 'kaanna'; this.i = 0;
      const R = g.renderer, rt = R.getRenderTarget(); if (g.quality) R.setRenderTarget(g.post.rtScene);
      const p = R.compileAsync(g.scene, c); R.setRenderTarget(rt);
      g.tutki?.lammita(); const jatka = () => { this.vaihe = 'piirra'; }; p.then(jatka, jatka); setTimeout(() => { if (this.vaihe === 'kaanna') jatka(); }, 12000);
    } else if (this.vaihe === 'piirra') {
      for (const o of this.osat.slice(Math.max(0, this.i - ERA), this.i)) o.visible = false;
      const S = g.weather.rain; S.lines.visible = true; S.geo.instanceCount = Math.max(1, S.geo.instanceCount); g.ukkonen.lammita(true); g.post.lammitys = true;   // sade, höyry ja salama
      this.pue(this.i / ERA);
      if (this.i >= this.osat.length && !this.kierros) { this.kierros = 1; this.i = 0; return; }
      if (this.i >= this.osat.length) { this.pue(-1); g.ukkonen.lammita(false); g.post.lammitys = false; this.vaihe = 'valmis'; g.scene.remove(this.ryhma); tehty = this.ryhma; this.osat = this.tyot = []; return; }
      for (const o of this.osat.slice(this.i, this.i + ERA)) o.visible = true;
      this.i += ERA;
    }
  }
}
