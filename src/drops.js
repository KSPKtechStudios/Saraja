// Maahan pudotetut esineet (ohje 286). Esine heitetään kädestä pienessä kaaressa, se jää maahan omana mallinaan ja sen voi
// poimia takaisin (E). Maassa oleva tavara houkuttelee maahisen paikalle (maahinen.js). Pudotetut tallentuvat pelin mukana.
import * as THREE from 'three';
import { itemModel } from './itemicons.js';
import { ITEMS, FILLS } from './inventory.js';

const MAX = 60;
export const REACH = 2;
const _box = new THREE.Box3(), _s = new THREE.Vector3(), _c = new THREE.Vector3();

// Esineen malli maassa makaavana: pitkät esineet kyljellään, pienet hieman suurennettuina, pinosta näkyy enintään kolme
export function groundModel(k, n = 1, f = null) {
  const src = itemModel(k, f), g = new THREE.Group();
  if (!src) return g;
  _box.setFromObject(src).getSize(_s);
  const flat = _s.y > 1.5 * Math.max(_s.x, _s.z), big = Math.max(_s.x, _s.y, _s.z) || 1, sc = big < 0.2 ? 0.2 / big : big > 1.1 ? 1.1 / big : 1;
  const one = new THREE.Group(); one.add(src);
  if (flat) src.rotation.z = Math.PI / 2;
  one.scale.setScalar(sc);
  _box.setFromObject(one).getCenter(_c); src.position.x -= _c.x / sc; src.position.z -= _c.z / sc; src.position.y -= _box.min.y / sc;
  _box.getSize(_s);
  const m = Math.min(3, n);
  for (let i = 0; i < m; i++) {
    const c = i ? one.clone() : one;
    c.position.set(i === 1 ? _s.x * 0.18 : 0, i === 2 ? _s.y * 0.7 : 0, i === 1 ? _s.z * 0.85 : i === 2 ? _s.z * 0.4 : 0); c.rotation.y = i * 0.5;
    g.add(c);
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

export class Drops {
  constructor(scene, world, particles) { this.scene = scene; this.world = world; this.particles = particles; this.list = []; }

  // v = lähtönopeus (heitto); ilman sitä esine on heti maassa
  add(k, n, f, x, y, z, v = null) {
    const g = groundModel(k, n, f), T = this.world.terrain;
    const d = { k, n, f: f || null, g, pos: new THREE.Vector3(x, v ? y : T.height(x, z), z), vel: v ? new THREE.Vector3(v.x, v.y, v.z) : null, t: 0, rot: Math.random() * 6.28, glint: Math.random() * 2, by: null };
    g.position.copy(d.pos); g.rotation.y = d.rot;
    this.scene.add(g); this.list.push(d);
    if (!v) this.settle(d);
    if (this.list.length > MAX) this.remove(this.list[0]);
    return d;
  }

  // Asettuu maan, kiven tai kannon pintaan rinteen suuntaisesti; veteen pudonnut kelluu pinnalla
  settle(d) {
    const T = this.world.terrain, h = this.ground(d.pos.x, d.pos.z, d.pos.y), n = T.normal(d.pos.x, d.pos.z);
    d.vel = null; d.pos.y = h; d.g.position.copy(d.pos);
    d.g.quaternion.setFromUnitVectors(_c.set(0, 1, 0), _s.set(n.x, n.y, n.z)).multiply(new THREE.Quaternion().setFromAxisAngle(_c.set(0, 1, 0), d.rot));
  }
  ground(x, z, y) {
    let h = this.world.caves.heightAt(x, z, y); if (h >= this.world.terrain.height(x, z)) h = Math.max(h, 0);
    for (const it of this.world.nearbyItems(x, z, 0.1)) { if (!it.s && !it.cyl && !it.log) continue; const S = this.world.solidAt(it, x, z, 0); if (S && S.h > h && S.h < y + 0.6) h = S.h; }
    return h;
  }

  update(dt, player) {
    for (const d of this.list) {
      d.t += dt;
      if (d.vel) {
        d.vel.y -= 11 * dt; d.pos.addScaledVector(d.vel, dt); d.g.position.copy(d.pos); d.g.rotation.x += dt * 5;
        if (d.vel.y < 0 && d.pos.y <= this.ground(d.pos.x, d.pos.z, d.pos.y)) this.settle(d);
      } else if ((d.glint -= dt) <= 0) {   // pieni välähdys, jotta esineen löytää heinikosta
        d.glint = 1.6 + Math.random();
        if (Math.hypot(d.pos.x - player.pos.x, d.pos.z - player.pos.z) < 22) this.particles.emit(d.pos.x, d.pos.y + 0.35, d.pos.z, 2, 0xffe2a0, { speed: 0.25, up: 0.7, grav: 0.2, life: 0.9, spread: 0.25 });
      }
    }
  }

  near(x, z, r = REACH, y = null) {
    let best = null, bd = r;
    for (const d of this.list) { if (d.vel || (y !== null && Math.abs(d.pos.y - y) > 4)) continue; const q = Math.hypot(d.pos.x - x, d.pos.z - z); if (q < bd) { bd = q; best = d; } }
    return best && { d: best, dist: bd };
  }

  remove(d) { this.scene.remove(d.g); const i = this.list.indexOf(d); if (i >= 0) this.list.splice(i, 1); }

  toJSON() { return this.list.map((d) => [d.k, d.n, d.f || 0, +d.pos.x.toFixed(2), +d.pos.z.toFixed(2), +d.pos.y.toFixed(2), d.w || 0]); }
  load(a) {
    for (const [k, n, f, x, z, y, w] of Array.isArray(a) ? a : []) if (ITEMS[k] && n > 0 && isFinite(x + z)) { const d = this.add(k, n, FILLS[k]?.[f] ? f : null, x, 0, z); d.w = w || 0; if (y > d.pos.y || d.pos.y - y > 3) { d.pos.y = y; d.g.position.y = y; } }
  }
}
