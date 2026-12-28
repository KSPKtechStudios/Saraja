// Palavat olennot (ohje 309): palavan soihdun osuma sytyttää olennon. Turkki leimahtaa liekkeihin (palokuori.js), ja pinnan
// näytepisteistä lentää kipinöitä ja savua. Olento joutuu paniikkiin (jokaisen lajin oma pako lukee
// tilan o.fire) ja ottaa hitaasti vahinkoa. Vesi sammuttaa heti, sade nopeammin. Valo tulee nuotioiden valoista (campfires.extra),
// joten palava olento ei lisää yhtään uutta valonlähdettä.
import * as THREE from 'three';
import { PaloKuori } from './palokuori.js';
import { floatDamage } from './plates.js';
import { WATER_LEVEL } from './terrain.js';

const T_BURN = 6, TICK = 1, DMG = 4, T_DEAD = 2.2, MAX = 6;
// h = liekkien korkeus (m), y = vahinkoluvun korkeus
const KIND = {
  wolf: { h: 0.5, y: 1.15 }, hiisi: { h: 0.75, y: 2.4 }, maahinen: { h: 0.34, y: 1.3 },
  animal: { h: 0.55, y: 1.7 }, hare: { h: 0.24, y: 0.6 }, bird: { h: 0.14, y: 0.3 },
};
// turkin tummuus: 1 = terve, 0,4 = täysin hiiltynyt
export const charK = (o) => 1 - 0.6 * (o.char || 0);
const _v = new THREE.Vector3(), _b = new THREE.Box3();

// Kipinöiden ja savun paikat: hajallaan olevat verteksit vartalon yläpuoliskolta, ensimmäinen lähinnä osumakohtaa
function spots(o, n, from) {
  o.group.updateMatrixWorld(true);
  let mesh = null, big = 0;
  o.group.traverse((m) => { if (m.isMesh && m.visible && m.geometry.attributes.position.count > big) { big = m.geometry.attributes.position.count; mesh = m; } });
  if (!mesh) return [];
  const all = [], step = Math.max(1, Math.floor(big / 260));
  for (let i = 0; i < big; i += step) all.push({ m: mesh, i, p: mesh.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(mesh.matrixWorld) });
  _b.makeEmpty(); for (const s of all) _b.expandByPoint(s.p);
  const lo = _b.min.y + (_b.max.y - _b.min.y) * 0.42, pool = all.filter((s) => s.p.y > lo), out = [];
  let next = pool.reduce((a, s) => (!a || s.p.distanceToSquared(from) < a.p.distanceToSquared(from) ? s : a), null);
  while (next && out.length < n) {
    out.push(next); let bd = 0; next = null;
    for (const s of pool) { let d = 1e9; for (const q of out) d = Math.min(d, s.p.distanceToSquared(q.p)); if (d > bd) { bd = d; next = s; } }
  }
  return out;
}

export class Palo {
  constructor(game) { this.g = game; this.list = []; }

  manager(kind) { const g = this.g; return { wolf: g.wolves, hiisi: g.hiisi, maahinen: g.maahiset, animal: g.animals, hare: g.hares, bird: g.wild }[kind]; }

  ignite(kind, o, from) {
    const K = KIND[kind], g = this.g;
    if (!K || !o?.group || o.pos.y < WATER_LEVEL - 0.25) return;
    if (o.fire) { o.fire.t = Math.max(o.fire.t, o.dead ? T_DEAD : T_BURN); this.panic(o.fire); return; }
    if (this.list.length >= MAX) this.end(this.list[0]);
    const src = _v.copy(from).setY(from.y + 1.1).lerp(o.pos, 0.6), pts = spots(o, 6, src);
    if (!pts.length) return;
    const f = { kind, o, K, t: o.dead ? T_DEAD : T_BURN, age: 0, tick: TICK, k: 0, seed: Math.random() * 50, pts, puff: 0, x: o.pos.x, y: o.pos.y, z: o.pos.z };
    f.kuori = new PaloKuori(o.group, K.h * (o.s || 1));
    o.fire = f; this.list.push(f);
    // jaettu materiaali (eläimet, linnut): palavalle oma kopio, jotta vain sen turkki hiiltyy
    if (!o.skin && !o.mats && !o.charMats) { o.charMats = []; o.group.traverse((m) => { if (m.isMesh && m.material.color && !Array.isArray(m.material)) { m.material = m.material.clone(); o.charMats.push([m.material, m.material.color.clone()]); } }); }
    g.sfx.paikasta(o.pos, 60).fire();
    g.campfires.sparks.emit(src.x, src.y, src.z, 14, 0xffa040, { speed: 1.6, up: 1.8, grav: 0.8, life: 0.7 });
    this.panic(f, true);
  }

  // Lajien pako: alku. Jatko on kunkin omassa ajattelussa (o.fire).
  panic(f, first = false) {
    const { kind, o } = f, g = this.g, p = g.player.pos;
    if (o.dead) return;
    const v = Math.max(0.3, 1 - Math.hypot(p.x - o.pos.x, p.z - o.pos.z) / 40);
    if (kind === 'wolf') { o.atk = null; o.howl = 0; if (o.pack.turn === o) o.pack.turn = null; g.wolves.flee(o.pack, 9); if (first) g.sfx.paikasta(o.pos).susivinku(v); }   // muu lauma säikähtää tulta
    else if (kind === 'hiisi') { o.atk = null; o.stalk = false; o.noticed = true; if (first) { o.zig = Math.random() * 6; g.sfx.paikasta(o.pos).shriek(v); } }
    else if (kind === 'maahinen') { if (o.st !== 'dive' && !o.beaten) g.maahiset.set(o, 'burn'); }
    else if (kind === 'hare') { o.panic = 8; }
    else if (kind === 'animal') o.panic = Math.max(o.panic || 0, T_BURN + 2);
  }

  end(f, steam = false) {
    f.kuori.dispose();
    f.o.fire = null;
    if (steam) { this.g.sfx.paikasta(f, 45).hiss(); for (let i = 0; i < 6; i++) this.g.campfires.puff(f.x + (Math.random() - 0.5) * 0.6, f.y + 0.4 + Math.random() * 0.5, f.z + (Math.random() - 0.5) * 0.6, 'steam'); }
    const i = this.list.indexOf(f); if (i >= 0) this.list.splice(i, 1);
  }
  clear() { while (this.list.length) this.end(this.list[0]); }

  update(dt) {
    const g = this.g, fires = g.campfires, rain = g.world.caves.inside ? 0 : g.weather.cur.rain;
    for (const f of [...this.list]) {
      const { o, K } = f, M = this.manager(f.kind);
      if (!M || !M.list.includes(o)) { this.end(f); continue; }
      if (o.dead && !f.dead) { f.dead = true; f.t = Math.min(f.t, T_DEAD); }
      f.age += dt; f.t -= dt * (1 + rain * 1.2);
      if (o.pos.y < WATER_LEVEL - 0.25 || (f.kind === 'maahinen' && o.st === 'dive' && o.t > 0.7)) { this.end(f, o.pos.y < WATER_LEVEL); continue; }
      if (f.t <= 0) { this.end(f); continue; }
      if (!o.dead && (f.tick -= dt) <= 0) {
        f.tick += TICK;
        if (o.hp > DMG) { o.hp -= DMG; floatDamage(f.kind, o, o.pos.x, o.pos.y + K.y * (o.s || 1), o.pos.z, DMG); }
        else M.damage(o, DMG, f.kind === 'animal' || f.kind === 'hare' || f.kind === 'bird' ? o.pos.x : 0, f.kind === 'animal' || f.kind === 'hare' || f.kind === 'bird' ? o.pos.z : 0, g);
        if (!M.list.includes(o)) { this.end(f); continue; }
      }
      if (!o.dead) {
        o.char = Math.min(1, (o.char || 0) + dt / T_BURN);   // turkki hiiltyy
        if (f.kind === 'animal') o.panic = Math.max(o.panic || 0, 1);
        else if (f.kind === 'hare') { o.panic = Math.max(o.panic || 0, 1); o.t = Math.max(o.t, 2); if (o.state !== 'flee') { o.state = 'flee'; o.zig = 0; } }
      }
      if (o.charMats) for (const [m, c] of o.charMats) m.color.copy(c).multiplyScalar(charK(o));
      const near = Math.hypot(o.pos.x - g.player.pos.x, o.pos.z - g.player.pos.z) < 60, out = Math.min(1, f.t / 0.9);
      f.k = Math.min(1, 0.35 + f.age / 0.7) * out; f.x = o.pos.x; f.y = o.pos.y; f.z = o.pos.z;
      f.kuori.visible = near; f.kuori.update(dt, o.pos, f.k);
      if (!near) continue;
      const s = f.pts[(Math.random() * f.pts.length) | 0]; s.m.getVertexPosition(s.i, s.p).applyMatrix4(s.m.matrixWorld);
      if (Math.random() < dt * 9 * f.k) fires.sparks.emit(s.p.x, s.p.y + K.h * 0.4, s.p.z, 1, Math.random() < 0.5 ? 0xffc050 : 0xff7a24, { speed: 0.5, up: 1.5, grav: 0.3, life: 0.6 + Math.random() * 0.5 });
      if ((f.puff += dt * 7) > 1) { f.puff -= 1; fires.puff(s.p.x, s.p.y + K.h * 0.8, s.p.z, K.h > 0.4 ? 'fire' : 'torch'); }
    }
    fires.extra = this.list;
  }
}
