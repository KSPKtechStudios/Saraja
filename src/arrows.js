// Jousen nuolet: lentävät painovoiman kaarella, osuvat eläimiin, jäniksiin ja hiisiin; maahan osuessaan jäävät
// pystyyn hetkeksi. Tulinuoli (ohje 563) valaisee lentäessään, sytyttää osuman saaneen (palo.js) ja sammuneen soihdun
// ja jää palamaan maahan. Sen valo:
//   - jousella soihdun valo (main.js torchLight), lennossa yksi oma valo, joka on luotu valmiiksi, osuman jälkeen nuotioiden valot
//     (campfires.nuolet). Vaihdossa toinen himmenee samalla kun toinen syttyy, joten mikään ei välähdä.
//   - lento painaa liekin taakse ja pieneksi; pysähtyessään liekki leimahtaa ja valo kirkastuu.
// Tähtäys kameran keskeltä (pelaajan rinnalta kohti kameran säteen pistettä).
import * as THREE from 'three';
import { TYPES } from './world.js';
import { makeArrow, makeFireArrow, TULI_Y } from './bow.js';
import { WEAPONS, NUOLET } from './inventory.js';
import { TULET } from './valaisimet.js';
import { WATER_LEVEL } from './terrain.js';
import { canvasTex } from './textures.js';
import { valtti } from './valtti.js';
import { osuma } from './plates.js';

const GRAV = 9.8, LIFE_STUCK = 25, L_LENTO = 14, L_YO = 32;
const _v = new THREE.Vector3(), _d = new THREE.Vector3(), _f = new THREE.Vector3(), _e = new THREE.Vector3(), _g = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1);

export class Arrows {
  constructor(scene, world) {
    this.scene = scene; this.T = world.terrain; this.list = [];
    // sama puunuoli kuin esinekuvassa (bow.js): malli kulkee +Y:hen, lennossa +Z:hen. Hieman paksunnettu, jotta
    // ohut oksa erottuu lennossa.
    const g = new THREE.Group(), a = makeArrow();
    a.rotation.x = Math.PI / 2; a.scale.set(1.6, 1.05, 1.6);
    g.add(a);
    this.proto = g;
    this.valo = new THREE.PointLight(0xff9440, 0, 24, 1.3); scene.add(this.valo); this.valoK = 0; this.lentava = null; this.t = 0;
    // hohde: pehmeä pallo liekin ympärillä, jotta nuoli erottuu yössä kaukaakin
    this.hohde = new THREE.SpriteMaterial({ map: canvasTex(64, 64, (c) => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,190,110,1)'); q.addColorStop(0.25, 'rgba(255,130,50,.42)'); q.addColorStop(1, 'rgba(255,90,20,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }, { mip: false }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0 });
  }

  shoot(from, dir, k = 'puunuoli') {
    const palava = !!NUOLET[k].palo, m = palava ? new THREE.Group() : this.proto.clone(); let tuli = null;
    if (palava) {
      const a = makeFireArrow(); a.rotation.x = Math.PI / 2; a.scale.set(1.6, 1.05, 1.6); m.add(a);
      const h = new THREE.Sprite(this.hohde.clone()); h.scale.setScalar(1.5); h.position.z = TULI_Y; m.add(h);
      tuli = { t: NUOLET[k].palo, k: 0.6, liekki: a.getObjectByName('liekki'), hohde: h, puff: 0, seed: Math.random() * 40, x: from.x, y: from.y, z: from.z };
    }
    m.position.copy(from);
    this.scene.add(m);
    const a = { m, k, tuli, pos: from.clone(), vel: dir.clone().normalize().multiplyScalar(NUOLET[k].v), stuck: false, t: 0 }; this.list.push(a);
    if (tuli) { this.lentava = a; this.valoK = 0.55; m.quaternion.setFromUnitVectors(_z, _d.copy(dir).normalize()); this.karki(a); }
  }

  update(dt, game) {
    if (dt <= 0) return;
    this.t += dt; this.paivita(dt, game); this.palot(dt, game);
  }
  poista(a) { this.scene.remove(a.m); if (a.tuli) { a.tuli.liekki.material.dispose(); a.tuli.hohde.material.dispose(); if (this.lentava === a) this.lentava = null; } }

  // liekin tyven paikka maailmassa
  karki(a) { const T = a.tuli; _v.set(0, 0, TULI_Y * 1.05).applyQuaternion(a.m.quaternion).add(a.m.position); T.x = _v.x; T.z = _v.z; T.py = _v.y; }

  // Palavat nuolet: liekki, valo, kipinät ja savu
  palot(dt, game) {
    const F = game.campfires, yo = F.night, sade = game.world.caves.inside ? 0 : game.weather.cur.rain, valot = [];
    for (const a of this.list) {
      const T = a.tuli; if (!T || T.t <= 0) continue;
      this.karki(a);
      const v = a.stuck ? 0 : a.vel.length(), tavoite = a.stuck ? Math.min(1, T.t / 4) : 1 - 0.45 * Math.min(1, v / 32);   // viima pienentää liekkiä, pysähtyessä se leimahtaa
      T.k += (tavoite * (T.leimu > 0 ? 1.35 : 1) - T.k) * Math.min(1, dt * (a.stuck ? 9 : 16)); T.leimu = Math.max(0, (T.leimu || 0) - dt);
      if (a.stuck) T.t -= dt * (1 + 2.5 * sade);
      const lep = 1 + Math.sin(this.t * 13 + T.seed) * 0.07 + Math.sin(this.t * 29 + T.seed) * 0.05;
      T.liekki.scale.setScalar(Math.max(0.05, T.k) * (a.stuck ? 1.7 : 1.15)); T.hohde.material.opacity = (0.1 + 0.4 * yo) * T.k * lep; T.hohde.scale.setScalar(1.1 + 0.9 * yo * T.k);
      if (T.t <= 0) { T.liekki.visible = T.hohde.visible = false; for (let i = 0; i < 4; i++) F.puff(T.x, T.py + 0.05, T.z, sade > 0.2 ? 'steam' : 'torch'); continue; }
      const L = Math.hypot(T.x - game.player.pos.x, T.z - game.player.pos.z) < 70;
      if (L && Math.random() < dt * (a.stuck ? 3 : 26)) F.sparks.emit(T.x, T.py, T.z, 1, Math.random() < 0.5 ? 0xffc060 : 0xff7a24, { speed: 0.35, up: a.stuck ? 1.3 : 0.3, grav: a.stuck ? 0.3 : -1.6, life: 0.4 + Math.random() * 0.5, spread: 0.03, glow: 1, vel: a.stuck ? null : [a.vel.x * 0.12, a.vel.y * 0.12, a.vel.z * 0.12] });
      if (L && (T.puff += dt * (a.stuck ? 5 : 22)) > 1) { T.puff -= 1; F.puff(T.x, T.py + 0.12, T.z, 'torch'); }
      if (a.stuck) {   // valo irti pinnasta varren suuntaan, jotta maa tai seinä ympärillä valaistuu; campfires.js nostaa valon 1,3 m
        T.f ||= { seed: T.seed }; _d.copy(a.vel).normalize(); T.f.x = T.x - _d.x * 0.45; T.f.z = T.z - _d.z * 0.45; T.f.y = T.py + 0.8 - 1.3; T.f.k = T.k; valot.push(T.f);
      }
    }
    F.nuolet = valot;
    const a = this.lentava, lentaa = a && !a.stuck && this.list.includes(a);
    if (lentaa) { this.valo.position.set(a.tuli.x, a.tuli.py + 0.55, a.tuli.z); this.valoK += (a.tuli.k * 1.15 - this.valoK) * Math.min(1, dt * 14); } else this.valoK = Math.max(0, this.valoK - dt / 0.35);
    this.valo.intensity = this.valoK * (L_LENTO + L_YO * yo) * (1 + Math.sin(this.t * 23) * 0.08 + Math.sin(this.t * 41) * 0.06);
  }
  // Tulinuoli osui johonkin kovaan: kärki jää näkyviin, kipinät lentävät ja lähellä oleva sammunut soihtu syttyy
  osui(a, game) {
    const T = a.tuli; if (!T) return;
    a.pos.addScaledVector(_d.copy(a.vel).normalize(), -0.32); a.m.position.copy(a.pos); a.m.quaternion.setFromUnitVectors(_z, _d); this.karki(a); T.leimu = 0.35;
    if (Math.abs(T.py - this.T.height(T.x, T.z)) < 0.4) game.grass?.polta(T.x, T.z, 0.55);   // ruoho palaa liekin ympäriltä
    game.campfires.sparks.emit(T.x, T.py, T.z, 16, 0xffa040, { speed: 1.8, up: 1.6, grav: -2, life: 0.6 }); game.sfx.tulilento();
  }
  sytyta(p0, p1, game) {
    for (const b of game.builds.near(p1.x, p1.z, 4)) if (TULET[b.id] && !b.open) for (const [x, y, z] of game.builds.liekkiPaikat(b)) {
      _g.set(x, y + 0.1, z); const l = _d.subVectors(p1, p0), t = Math.min(1, Math.max(0, _f.subVectors(_g, p0).dot(l) / (l.lengthSq() || 1)));
      if (_f.copy(p0).addScaledVector(l, t).distanceTo(_g) < 0.5) { game.builds.sytyta(b); game.sfx.fire(); break; }
    }
  }

  paivita(dt, game) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const a = this.list[i];
      a.t += dt;
      if (a.stuck) { if (a.t > LIFE_STUCK + (a.tuli ? 15 : 0)) { this.poista(a); this.list.splice(i, 1); } continue; }
      if (a.t > 6) { this.poista(a); this.list.splice(i, 1); continue; }
      a.vel.y -= GRAV * dt;
      const steps = 3; if (a.tuli) _e.copy(a.pos);
      let hit = false;
      for (let s = 0; s < steps && !hit; s++) {
        a.pos.addScaledVector(a.vel, dt / steps);
        hit = this.collide(a, game);
      }
      if (a.tuli) this.sytyta(_e, a.pos, game);   // lensi sammuneen soihdun ohi
      if (hit === 'gone') { this.poista(a); this.list.splice(i, 1); continue; }
      if (hit && a.tuli) { this.osui(a, game); continue; }
      a.m.position.copy(a.pos);
      _d.copy(a.vel).normalize();
      a.m.quaternion.setFromUnitVectors(_z, _d);
    }
  }

  collide(a, game) {
    const p = a.pos;
    // vahinko = jousen vahinko + yllätys, jos kohde ei ole huomannut ampujaa (valtti.js)
    const osui = (kind, o, fn) => { const v = valtti('jousi', kind, o, game.player, 9); osuma.valtti = v > 0; osuma.paino = WEAPONS.jousi.paino; osuma.nuoli = true; try { fn(NUOLET[a.k].dmg + v); if (a.tuli) { game.palo.ignite(kind, o, _f.copy(a.pos).setY(a.pos.y - 1.1)); game.campfires.sparks.emit(p.x, p.y, p.z, 10, 0xffa040, { speed: 1.6, up: 1.5, grav: -1, life: 0.6 }); } } finally { osuma.valtti = osuma.heikko = osuma.nuoli = false; osuma.paino = 0; } };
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
      if (g < 0) { if (a.tuli) { game.sfx.hiss(); for (let i = 0; i < 6; i++) game.campfires.puff(p.x, WATER_LEVEL + 0.1, p.z, 'steam'); } return 'gone'; }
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

  clear() { for (const a of this.list) this.poista(a); this.list = []; this.scene.remove(this.valo); }
}
