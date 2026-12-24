// Jousen nuolet: lentävät painovoiman kaarella, osuvat eläimiin, jäniksiin ja hiisiin; maahan osuessaan jäävät
// pystyyn hetkeksi. Tähtäys kameran keskeltä (pelaajan rinnalta kohti kameran säteen pistettä).
import * as THREE from 'three';
import { TYPES } from './world.js';
import { makeArrow } from './bow.js';
import { WEAPONS } from './inventory.js';
import { valtti } from './valtti.js';
import { osuma } from './plates.js';

const SPEED = 36, GRAV = 9.8, LIFE_STUCK = 25;
const _v = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _z = new THREE.Vector3(0, 0, 1);

export class Arrows {
  constructor(scene, world) {
    this.scene = scene; this.T = world.terrain; this.list = [];
    // sama puunuoli kuin esinekuvassa (bow.js): malli kulkee +Y:hen, lennossa +Z:hen. Hieman paksunnettu, jotta
    // ohut oksa erottuu lennossa.
    const g = new THREE.Group(), a = makeArrow();
    a.rotation.x = Math.PI / 2; a.scale.set(1.6, 1.05, 1.6);
    g.add(a);
    this.proto = g;
  }

  shoot(from, dir) {
    const m = this.proto.clone();
    m.position.copy(from);
    this.scene.add(m);
    this.list.push({ m, pos: from.clone(), vel: dir.clone().normalize().multiplyScalar(SPEED), stuck: false, t: 0 });
  }

  update(dt, game) {
    if (dt <= 0) return;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const a = this.list[i];
      a.t += dt;
      if (a.stuck) { if (a.t > LIFE_STUCK) { this.scene.remove(a.m); this.list.splice(i, 1); } continue; }
      if (a.t > 6) { this.scene.remove(a.m); this.list.splice(i, 1); continue; }
      a.vel.y -= GRAV * dt;
      const steps = 3;
      let hit = false;
      for (let s = 0; s < steps && !hit; s++) {
        a.pos.addScaledVector(a.vel, dt / steps);
        hit = this.collide(a, game);
      }
      if (hit === 'gone') { this.scene.remove(a.m); this.list.splice(i, 1); continue; }
      a.m.position.copy(a.pos);
      _d.copy(a.vel).normalize();
      a.m.quaternion.setFromUnitVectors(_z, _d);
    }
  }

  collide(a, game) {
    const p = a.pos;
    // vahinko = jousen vahinko + yllätys, jos kohde ei ole huomannut ampujaa (valtti.js)
    const osui = (kind, o, fn) => { const v = valtti('jousi', kind, o, game.player, 9); osuma.valtti = v > 0; osuma.paino = WEAPONS.jousi.paino; osuma.nuoli = true; try { fn(WEAPONS.jousi.dmg + v); } finally { osuma.valtti = osuma.heikko = osuma.nuoli = false; osuma.paino = 0; } };
    // eläimet: pallo rungon kohdalla
    for (const an of game.animals.list) {
      if (an.dead) continue;
      const r = an.S.r * an.s * 1.5, cy = an.pos.y + an.S.legLen * an.s * 1.15;
      if ((p.x - an.pos.x) ** 2 + (p.y - cy) ** 2 + (p.z - an.pos.z) ** 2 < r * r) { osui('animal', an, (n) => game.animals.damage(an, n, p.x - a.vel.x, p.z - a.vel.z, game)); return 'gone'; }
    }
    for (const h of game.hares.list) {
      if (h.dead) continue;
      if ((p.x - h.pos.x) ** 2 + (p.y - h.pos.y - 0.27) ** 2 + (p.z - h.pos.z) ** 2 < 0.43 * 0.43) { osui('hare', h, (n) => game.hares.damage(h, n, p.x - a.vel.x, p.z - a.vel.z, game)); return 'gone'; }
    }
    for (const b of game.wild.list) {
      if (b.dead) continue;
      if ((p.x - b.pos.x) ** 2 + (p.y - b.pos.y - 0.12 * b.s) ** 2 + (p.z - b.pos.z) ** 2 < (0.2 + 0.12 * b.s) ** 2) { osui('bird', b, (n) => game.wild.damage(b, n, p.x - a.vel.x, p.z - a.vel.z, game, a.vel)); return 'gone'; }
    }
    for (const w of game.wolves.list) {
      if (w.dead) continue;
      const fx = Math.sin(w.facing), fz = Math.cos(w.facing), ox = p.x - w.pos.x, oz = p.z - w.pos.z, u = Math.max(-0.4, Math.min(0.55, ox * fx + oz * fz)) * w.s;   // vartalo on pitkulainen
      if ((ox - fx * u) ** 2 + (oz - fz * u) ** 2 + (p.y - w.pos.y - 0.62 * w.s) ** 2 < (0.36 * w.s) ** 2) { const l = Math.hypot(a.vel.x, a.vel.z) || 1; osui('wolf', w, (n) => game.wolves.damage(w, n, a.vel.x / l, a.vel.z / l, game)); return 'gone'; }
    }
    for (const m of game.maahiset.list) {
      if (m.dead || m.st === 'dive') continue;
      const low = m.st === 'mound' || m.st === 'hide';
      if ((p.x - m.pos.x) ** 2 + (p.z - m.pos.z) ** 2 < (0.3 * m.s) ** 2 && p.y > m.pos.y - 0.05 && p.y < m.pos.y + (low ? 0.42 : 0.88) * m.s) { const l = Math.hypot(a.vel.x, a.vel.z) || 1; osui('maahinen', m, (n) => game.maahiset.damage(m, Math.min(30, n), a.vel.x / l, a.vel.z / l, game)); return 'gone'; }
    }
    for (const o of game.valvottaja.list) {
      if (!o.dead && (p.x - o.pos.x) ** 2 + (p.z - o.pos.z) ** 2 < 0.55 * 0.55 && p.y > o.pos.y + 0.2 && p.y < o.pos.y + 2.6) { const l = Math.hypot(a.vel.x, a.vel.z) || 1; osui('valvottaja', o, (n) => game.valvottaja.damage(o, n, a.vel.x / l, a.vel.z / l, game)); return 'gone'; }
    }
    for (const h of game.hiisi.list) {
      if (h.dead) continue;
      if ((p.x - h.pos.x) ** 2 + (p.z - h.pos.z) ** 2 < 0.6 * 0.6 && p.y > h.pos.y && p.y < h.pos.y + 2.3 * h.s) {
        const l = Math.hypot(a.vel.x, a.vel.z) || 1;
        osui('hiisi', h, (n) => game.hiisi.damage(h, n, a.vel.x / l, a.vel.z / l));
        return 'gone';
      }
    }
    if (game.builds?.inside(p.x, p.y, p.z)) { a.stuck = true; a.t = 0; this.thud(p, game); return true; }   // seinä, ovi, lattia
    // maa tai vesi: nuoli jää pystyyn maahan, vedessä uppoaa
    const cv = game.world.caves;
    if (cv.inside) { if (cv.open(p.x, p.y, p.z)) return false; a.stuck = true; a.t = 0; game.sfx?.chop?.(); return true; }   // luolan seinä, katto tai lattia
    const g = this.T.height(p.x, p.z);
    if (p.y <= Math.max(g, 0)) {
      if (g < 0) return 'gone';
      p.y = g + 0.05; a.stuck = true; a.t = 0; this.thud(p, game);
      game.sfx?.chop?.();
      return true;
    }
    if (game.world.inCrag(p.x, p.y, p.z)) { a.stuck = true; a.t = 0; this.thud(p, game); return true; }   // kallioseinä
    // puut runkoon asti, kivet, kannot ja maapuut todelliseen pintaansa, muut (taimet, juurakot, keot) matalina
    for (const it of game.world.nearbyItems(p.x, p.z, 0.1)) {
      if (!it.type) continue;
      let hit;
      if (it.s || it.cyl || it.log) { const S = game.world.solidAt(it, p.x, p.z, 0); hit = S && p.y < S.h && !(p.y < S.bot); }
      else hit = it.r > 0.1 && Math.hypot(it.x - p.x, it.z - p.z) < it.r && p.y < it.y + (TYPES[it.type]?.tree ? 8 : 1.6);
      if (hit) { a.stuck = true; a.t = 0; this.thud(p, game); return true; }
    }
    return false;
  }

  // ohi mennyt nuoli säikäyttää lähellä olevat eläimet
  thud(p, game) { game.animals.scare(p.x, p.z); game.hares.scare(p.x, p.z); game.wild.scare(p.x, p.z); }

  clear() { for (const a of this.list) this.scene.remove(a.m); this.list = []; }
}
