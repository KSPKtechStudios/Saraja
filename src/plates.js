import * as THREE from 'three';
import { A } from './asetukset.js';
import { HP as MAAHINEN_HP } from './maahinen.js';

// Olentojen nimikyltit ja vahinkoluvut (v0.88): pieni nimi, sen alla ohut elinvoimapalkki ja havainnon silmä.
// Kyltti näkyy lähimmän katsotun olennon (eläin, jänis tai hiisi) päällä enintään 28 m päässä; lyöty olento pysyy
// kyltissä hetken, vaikka katse lipsuisi. Iskusta nousee hento, läpikuultava luku, joka häipyy alle sekunnissa.
const _ndc = new THREE.Vector3(), _cf = new THREE.Vector3(), _to = new THREE.Vector3();
const NUM_LIFE = 0.75;
let active = null;

// Kutsutaan olentojen damage()-funktioista: luku nousee osumakohdasta, ja lyöty olento jää kylttiin hetkeksi
// Aseen valtti osui: seuraava luku näkyy isompana ja keltaisena (valtti.js)
export const osuma = { valtti: false, paino: 0, horjui: false, heikko: false, nuoli: false };

export function floatDamage(kind, o, x, y, z, amount) { if (!active) return; active.hitBy(kind, o); active.number(x, y, z, amount); }

export class Plates {
  constructor(game) {
    this.g = game;
    document.getElementById('mob-plate')?.remove();   // uusi maailma: edellinen kyltti ja luvut pois
    document.getElementById('dmg-layer')?.remove();
    this.el = this.makePlate();
    this.layer = document.createElement('div');
    this.layer.id = 'dmg-layer';
    document.getElementById('hud')?.appendChild(this.layer);
    this.nums = [];
    this.target = null;      // { kind, o }
    this.hit = null; this.hitT = 0;
    active = this;
  }

  makePlate() {
    const hud = document.getElementById('hud');
    const el = document.createElement('div');
    el.id = 'mob-plate';
    el.innerHTML = '<div class="mp-name"></div><div class="mp-bar"><i class="mp-ghost"></i><i class="mp-fill"></i></div>'
      + '<svg class="mp-eye" viewBox="0 0 32 18" width="18" height="10">'
      + '<path class="al-lid" d="M2 9 Q16 -3 30 9 Q16 21 2 9 Z"/><circle class="al-iris" cx="16" cy="9" r="4.6"/><circle class="al-pupil" cx="16" cy="9" r="2"/>'
      + '<path class="al-half" d="M1 9 Q16 -4 31 9 L31 0 L1 0 Z"/></svg>';
    hud?.appendChild(el);
    this.nameEl = el.querySelector('.mp-name');
    this.fillEl = el.querySelector('.mp-fill');
    this.ghostEl = el.querySelector('.mp-ghost');
    return el;
  }

  // Olennon tiedot yhteiseen muotoon: nimi, kyltin korkeus, elinvoima ja havaintotila
  info(kind, o) {
    if (kind === 'animal') return { name: o.S.name, y: o.pos.y + (o.S.plateY || o.S.labelY * 0.7) * o.s - (o.lie || 0) * 0.9 * o.s, hp: o.hp, max: o.maxHp || o.S.hp, seen: o.seen, sus: !o.seen && o.aw > 0.3 };
    if (kind === 'hare') return { name: 'Jänis', y: o.pos.y + 0.5, hp: o.hp, max: 8, seen: o.state === 'flee', sus: !(o.state === 'flee') && o.aw > 0.3 };
    if (kind === 'bird') return { name: 'Lintu', y: o.pos.y + 0.34 * o.s, hp: o.hp, max: o.max, seen: o.state === 'fly' || o.fear >= 0, sus: false };
    if (kind === 'maahinen') return { name: 'Maahinen', y: o.pos.y + 1.04 * o.s, hp: o.hp, max: MAAHINEN_HP, seen: false, sus: false };
    if (kind === 'valvottaja') return { name: 'Valvottaja', y: o.pos.y + 3.2, hp: o.hp, max: o.maxHp, seen: true, sus: false };
    if (kind === 'pyoveli') return { name: 'Pyöveli', y: o.pos.y + 2.75, hp: o.hp, max: o.maxHp, seen: o.noticed, sus: false };
    if (kind === 'wolf') return { name: 'Susi', y: o.pos.y + 1.3 * o.s, hp: o.hp, max: o.maxHp, seen: o.pack.mood === 'hunt', sus: o.pack.mood === 'stalk' || o.pack.mood === 'watch' };
    return { name: 'Hiisi', y: o.pos.y + 3.15 * o.s, hp: o.hp, max: o.maxHp, seen: o.noticed, sus: false };
  }

  // Lyöty olento pysyy kyltissä 4 s
  hitBy(kind, o) { this.hit = { kind, o }; this.hitT = 4; }

  number(x, y, z, amount) {
    const n = Math.round(amount);
    if (n <= 0 || !A.luvut) return;
    const el = document.createElement('div');
    el.className = osuma.heikko ? 'dmg-num hk' : osuma.valtti ? 'dmg-num vlt' : 'dmg-num';
    el.textContent = n;
    this.layer.appendChild(el);
    this.nums.push({ el, x, y, z, t0: performance.now(), jx: (Math.random() - 0.5) * 22, jy: (Math.random() - 0.5) * 6 });
  }

  pick(player, camera) {
    if (this.hit && (this.hitT <= 0 || this.hit.o.dead || Math.hypot(this.hit.o.pos.x - player.pos.x, this.hit.o.pos.z - player.pos.z) > 28)) this.hit = null;
    if (this.hit) return this.hit;
    const g = this.g;
    // Kyltti tulee vasta, kun katse (ruudun keskikohta) osuu olentoon: kameran keskisäteen etäisyys olennon
    // keskipisteestä verrataan sen kokoon. Näkyvissä oleva kyltti pysyy hieman väljemmällä rajalla, ettei se välky.
    let best = null, bs = 1e9;
    camera.getWorldDirection(_cf);
    const consider = (kind, o, midY, size) => {
      if (o.dead) return;
      const d = Math.hypot(o.pos.x - player.pos.x, o.pos.z - player.pos.z);
      if (d > 28) return;
      _to.set(o.pos.x, midY, o.pos.z).sub(camera.position);
      const along = _to.dot(_cf);
      if (along < 0.5) return;
      const perp = Math.sqrt(Math.max(0, _to.lengthSq() - along * along));
      const r = perp / ((size + 0.15) * (this.target?.o === o ? 1.5 : 1));
      if (r < 1 && r < bs) { bs = r; best = { kind, o }; }
    };
    for (const a of g.animals?.list || []) if (!a.hohto) consider('animal', a, a.pos.y + a.S.legLen * a.s * 1.1, Math.max(a.S.half, a.S.labelY * 0.32) * a.s);
    for (const h of g.hares?.list || []) consider('hare', h, h.pos.y + 0.22, 0.32);
    for (const w of g.wolves?.list || []) consider('wolf', w, w.pos.y + 0.6 * w.s, 0.55 * w.s);
    for (const b of g.wild?.list || []) consider('bird', b, b.pos.y + 0.12 * b.s, 0.3 * b.s);
    for (const m of g.maahiset?.list || []) if (m.st !== 'mound' && m.st !== 'hide' && m.st !== 'dive') consider('maahinen', m, m.pos.y + 0.46 * m.s, 0.34 * m.s);
    for (const o of g.valvottaja?.list || []) if (o.st !== 'nousu') consider('valvottaja', o, o.pos.y + 1.6, 0.8);
    for (const o of g.pyoveli?.list || []) consider('pyoveli', o, o.pos.y + 1.2, 0.7);
    for (const h of g.hiisi?.list || []) if (!h.stalk) consider('hiisi', h, h.pos.y + 1.15 * h.s, 0.75 * h.s);
    return best;
  }

  update(dt, player, camera) {
    if (!camera || !this.el) return;
    this.hitT -= dt;
    const W = innerWidth, H = innerHeight;
    const best = A.kyltit ? this.pick(player, camera) : null;
    if (!best) {
      if (this.target) { this.el.classList.remove('on'); this.target = null; }
    } else {
      const I = this.info(best.kind, best.o);
      if (!this.target || this.target.o !== best.o) {
        this.target = best; this.nameEl.textContent = I.name;
        this.el.classList.add('snap');                      // uuden olennon palkki asettuu heti ilman liukua
      }
      const f = Math.max(0, Math.min(1, I.hp / I.max));
      this.fillEl.style.width = (f * 100).toFixed(1) + '%';
      this.ghostEl.style.width = (f * 100).toFixed(1) + '%';
      if (this.el.classList.contains('snap')) { void this.el.offsetWidth; this.el.classList.remove('snap'); }
      this.el.classList.add('on');
      this.el.classList.toggle('low', f < 0.3);
      this.el.classList.toggle('seen', !!I.seen);
      this.el.classList.toggle('sus', !!I.sus);
      _ndc.set(best.o.pos.x, I.y, best.o.pos.z).project(camera);
      this.el.style.transform = `translate(${((_ndc.x + 1) / 2 * W).toFixed(1)}px, ${((1 - _ndc.y) / 2 * H).toFixed(1)}px) translate(-50%, -100%)`;
    }
    // vahinkoluvut: välähtävät esiin, nousevat vähän ja häipyvät
    const now = performance.now();   // seinäkello: luku katoaa nopeasti, vaikka ruudunpäivitys hidastelisi
    for (let i = this.nums.length - 1; i >= 0; i--) {
      const n = this.nums[i];
      const k = (now - n.t0) / 1000 / NUM_LIFE;
      _ndc.set(n.x, n.y, n.z).project(camera);
      if (k >= 1 || _ndc.z > 1) { n.el.remove(); this.nums.splice(i, 1); continue; }
      const sx = (_ndc.x + 1) / 2 * W + n.jx, sy = (1 - _ndc.y) / 2 * H + n.jy - 26 * (1 - (1 - k) * (1 - k));
      const op = k < 0.1 ? k / 0.1 : 1 - Math.max(0, (k - 0.35) / 0.65);
      const sc = k < 0.1 ? 1.25 - k * 2.5 : 1;
      n.el.style.opacity = op.toFixed(3);
      n.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%) scale(${sc.toFixed(3)})`;
    }
  }
}
