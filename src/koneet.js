// Koneet (ohje 447): köydet, väkipyörät, painot, vivut, salvat, astinlaudat, nostoportit ja pudotustukit.
// Laskenta on koneverkko.js:ssä. Tässä ovat laitteiden voimat, köysien vetäminen, liikkuvat osat ja tallennus.
import { KEHI } from './kehitys.js';
import * as THREE from 'three';
import { tasapaino, liikuta } from './koneverkko.js';
import { koysiaine, asetaKivet, asetaTapa } from './konemallit.js';
import { ulos, sisaan } from './liitos.js';

const KIVI = 10, KOYSI_MAX = 12, KANTAMA = 9, NUKKUU = 70;   // kg säätökiveä kohti, köyden pituus (m), koukun etäisyys (m), kaukaiset koneet eivät liiku
const NOSTO = { portti: 1.78, kivikori: 1.5 };
// Laitteet. voima(b, kuorma) = kg, koukut = köyden paikat palassa (asennon e mukaan), kivia = säätökivien yläraja
const vipuKulma = (e) => 0.62 - 1.24 * e;
export const KONEET = {
  portti: { voima: (b) => 40 + KIVI * b.kivia, kivia: 6, paino: true, koukut: [() => [0, 3.86, 0]] },
  kivikori: { voima: (b) => 5 + KIVI * b.kivia, kivia: 12, paino: true, koukut: [(e) => [0, 0.82 + NOSTO.kivikori * (1 - e), 0]] },
  vipu: { voima: (b) => b.paalla ? 50 : 0, koukut: [(e) => { const a = vipuKulma(e); return [0, 0.5 + Math.cos(a) * 0.8, Math.sin(a) * 0.8]; }] },
  astinlauta: { voima: (b) => (b.kuorma || 0) - 5 - KIVI * b.kivia, kivia: 9, koukut: [() => [0, 0.4, -0.57]] },
  vakipyora: { pyora: true, kiinnike: true, koukut: [() => [0, 0, 0.28]] },
  salpa: { voima: () => 3, kiinnike: true, koukut: [() => [-0.24, 0, 0.09], () => [0.2, -0.1, 0.1]] },   // 0 = pidettävä köysi, 1 = laukaisu
  tukki: { voima: () => 8, koukut: [() => [1.2, 1.3, 0.1]] },
};
const LAUKAISU = { salpa: 1, tukki: 0 };
export const onKone = (id) => !!KONEET[id];
const PAINO = { player: 80, hiisi: 110, wolves: 40, maahiset: 30, hares: 4, valvottaja: 60, pyoveli: 130 };

export class Koneet {
  constructor(B) { this.B = B; this.g = B.g; this.koydet = []; this.alku = null; this.merkit = null; this.muuttui = true; }
  get laitteet() { return this.B.list.filter((b) => KONEET[b.id]); }
  lisatty(b, t = {}) {
    b.kone = true; b.kivia = t.kivia || 0; b.paalla = !!t.paalla; b.tapa = t.tapa || 0; b.lukko = !!t.lukko; b.viritetty = t.viritetty ?? true; b.e = t.e ?? (b.id === 'vipu' || b.id === 'astinlauta' ? 0 : 1); b.py = b.viritetty ? 2.35 : 0.17;
    b.eka = b.e; asetaTapa(b.obj, b.tapa); this.muuttui = true; this.asento(b);
  }

  // ---------- paikat ----------
  koukku(b, h) {
    let [x, y, z] = KONEET[b.id].koukut[h](b.e ?? 1);
    if (b.tapa === 1) [y, z] = [-z, y]; else if (b.tapa === 2) [y, z] = [z, -y];
    const [X, Z] = ulos(b, x, z); return new THREE.Vector3(X, b.y + y, Z);
  }
  // kiinnitettävä pala: kylkeen, alle tai päälle sen mukaan, mihin pintaan tähdätään
  kiinnitys(id, A, rot) {
    const n = A.n; if (!A.b || A.b.fire || !n) return null;
    if (Math.abs(n[1]) > 0.5) return { id, x: A.P.x, y: A.P.y, z: A.P.z, rot, tapa: n[1] > 0 ? 2 : 1 };
    return { id, x: A.P.x, y: A.P.y, z: A.P.z, rot: (Math.atan2(n[0], n[2]) * 180 / Math.PI + 360) % 360, tapa: 0 };
  }
  tuettu(b) { return this.B.list.some((q) => q !== b && !q.kone && q.boxes.some((K) => b.x > K.x0 - 0.12 && b.x < K.x1 + 0.12 && b.y > K.y0 - 0.12 && b.y < K.y1 + 0.12 && b.z > K.z0 - 0.12 && b.z < K.z1 + 0.12)); }

  // ---------- verkko ----------
  kokoa() {
    this.muuttui = false; const L = this.L = [], avain = new Map(), D = (b) => { if (!avain.has(b)) { avain.set(b, L.length); L.push(b); } return avain.get(b); };
    for (const b of this.laitteet) if (KONEET[b.id].voima) D(b);
    const juuri = new Map(), hae = (k) => { while (juuri.get(k) !== k) k = juuri.get(k); return k; }, solmu = (b, h) => { const k = KONEET[b.id].pyora ? b : `${this.B.list.indexOf(b)}/${h}/${solmu.n++}`; if (!juuri.has(k)) juuri.set(k, k); return k; }; solmu.n = 0;
    const paat = [];
    for (const k of this.koydet) { const a = solmu(k.a, k.h), b = solmu(k.b, k.j); juuri.set(hae(a), hae(b)); paat.push([a, k.a, k.h, k], [b, k.b, k.j, k]); }
    const V = new Map(); for (const [s, b, h, k] of paat) { const r = hae(s); if (!V.has(r)) V.set(r, { laitteet: new Set(), salvat: new Set(), koydet: new Set(), pyorat: new Set() }); const v = V.get(r); v.koydet.add(k); if (KONEET[b.id].pyora) { v.pyorat.add(b); continue; } if (b.id === 'salpa' && h === 0) v.salvat.add(b); else v.laitteet.add(b); }
    this.verkot = [...V.values()]; this.vi = this.verkot.map((v) => [...v.laitteet].map(D));
    for (const v of this.verkot) for (const k of v.koydet) k.verkko = v;
  }
  // Palat ovat muuttuneet: köysi, jonka pää katosi, putoaa pois, samoin kiinnike, jonka alta seinä purettiin
  siivoa() {
    for (const b of this.laitteet) if (KONEET[b.id].kiinnike && !this.tuettu(b)) this.B.irtoaa(b);
    const on = new Set(this.B.list); for (const k of this.koydet) if (!on.has(k.a) || !on.has(k.b)) this.poista(k);
    this.muuttui = true;
  }
  poista(k, takaisin = true) { this.koydet = this.koydet.filter((q) => q !== k); this.B.scene.remove(k.m); k.m.geometry.dispose(); if (takaisin && !KEHI.ilmainen) this.g.gain?.('tuohi', 1); this.muuttui = true; }
  kuormat() {
    const laudat = this.laitteet.filter((b) => b.id === 'astinlauta'); if (!laudat.length) return;
    const g = this.g; for (const b of laudat) b.uusi = 0;
    const lisaa = (o, kg) => { for (const b of laudat) { if (Math.abs(o.x - b.x) > 1.2 || Math.abs(o.z - b.z) > 1.2 || Math.abs(o.y - b.y) > 0.5) continue; const [u, v] = sisaan(b, o.x, o.z); if (Math.abs(u) < 0.58 && Math.abs(v) < 0.58) b.uusi += kg; } };
    if (g.player.alive) lisaa(g.player.pos, PAINO.player);
    for (const k of ['hiisi', 'wolves', 'maahiset', 'hares', 'valvottaja', 'pyoveli']) for (const o of g[k]?.list || []) if (!o.dead || k === 'hares') lisaa(o.pos, PAINO[k] * (o.s || 1));
    for (const a of g.animals?.list || []) lisaa(a.pos, (a.S?.hp > 80 ? 300 : 90) * (a.s || 1));
    for (const b of laudat) b.kuorma = b.uusi;
  }
  tick(dt) {
    const B = this.B; if (this.lista !== B.list || this.n !== B.list.length) { this.siivoa(); this.lista = B.list; this.n = B.list.length; }
    if (this.muuttui) this.kokoa(); if (!this.L.length) return;
    const p = this.g.player.pos; if (!this.L.some((b) => Math.abs(b.x - p.x) < NUKKUU && Math.abs(b.z - p.z) < NUKKUU)) return;
    this.kuormat();
    for (const b of this.L) b.F = KONEET[b.id].voima(b);
    // salpa tarttuu nostettuun painoon ja päästää sen, kun laukaisuköydestä vedetään
    for (const b of this.L) b.lukko = false;
    for (const v of this.verkot) for (const s of v.salvat) {
      const painot = [...v.laitteet].filter((b) => KONEET[b.id].paino); if (s.e < 0.15) s.pito = false; else if (s.e > 0.85 && painot.some((b) => b.e < 0.04)) { if (!s.pito) this.aani(s, 'salpa'); s.pito = true; }
      if (s.pito) for (const b of painot) if (b.e < 0.06) b.lukko = true;
    }
    for (const s of this.L) if (s.id === 'salpa' && !this.verkot.some((v) => v.salvat.has(s))) s.pito = false;
    const avain = this.L.map((b) => `${Math.round(b.F)}${b.lukko ? 'L' : ''}${b.e > 0.5 ? 1 : 0}`).join() + this.vi.length; if (avain !== this.avain || !this.tav) { this.avain = avain; this.tav = tasapaino(this.L, this.vi); }
    if (liikuta(this.L, this.vi, this.tav, Math.min(dt, 0.05))) this.liikkui = true;
    this.L.forEach((b, i) => {
      if (b.e !== b.ve || b.tk) { this.asento(b, dt); if (b.id === 'portti') this.portinAani(b); b.ve = b.e; }
      if (b.id === 'tukki') this.putoa(b, dt);
      if (b.id === 'salpa') { const k = b.obj.getObjectByName('kieli'), t = b.pito ? 0 : -0.5; if (k && Math.abs(k.rotation.z - t) > 0.001) k.rotation.z += (t - k.rotation.z) * Math.min(1, dt * 14); }
      b.voittaa = !!this.tav[i];
    });
    for (const v of this.verkot) if (v.pyorat.size) { let s = 0; for (const b of v.laitteet) s = s * 2 + b.e; if (v.s != null && s !== v.s) { const b = [...v.laitteet][0], d = (b.e - (v.e0 ?? b.e)) * 12; for (const q of v.pyorat) q.obj.getObjectByName('pyora').rotation.x += d; } v.s = s; v.e0 = [...v.laitteet][0]?.e; }
    this.suuntaa(); for (const k of this.koydet) this.piirraKoysi(k);
    if (this.odottaa && !this.koydet.some((k) => k.elaa)) { this.odottaa = false; this.g.save(); }
  }
  kireys(v) { let s = 0; for (const b of v.laitteet) s += b.e; return [...v.salvat].some((q) => q.pito) ? 1 : v.laitteet.size > 1 ? s : 0; }

  // ---------- liikkuvat osat ----------
  asento(b) {
    const o = b.obj, k = b.kivia; if (b.nk !== k) { b.nk = k; asetaKivet(o, k); }
    if (NOSTO[b.id]) {
      const y = NOSTO[b.id] * (1 - b.e); o.getObjectByName('nouseva').position.y = y;
      if (b.id === 'portti') {
        const n = o.getObjectByName('porttinaru'); n.scale.y = Math.max(0.05, 2.1 - y); n.position.y = 3.72 - n.scale.y / 2; b.open = b.e < 0.35;
        const L = this.B.boxesOf(b), q = L[L.length - 1]; q.y0 += y; q.y1 += y; b.boxes = L;
      }
    } else if (b.id === 'vipu') o.getObjectByName('varsi').rotation.x = vipuKulma(b.e);
    else if (b.id === 'astinlauta') o.getObjectByName('painuva').position.y = -0.04 * b.e;
    else if (b.id === 'tukki') { const g = o.getObjectByName('putoava'); g.position.y = b.py; g.rotation.x = b.viritetty ? 0 : (2.35 - b.py) * 0.12; for (const n of ['tnaru1', 'tnaru2']) { const m = o.getObjectByName(n), L = 2.95 - b.py; m.scale.y = L; m.position.y = 2.95 - L / 2; } }
  }
  putoa(b, dt) {
    if (b.viritetty && b.e < 0.2) { b.viritetty = false; b.vy = 0; this.g.sfx.paikasta(b, 30).swish(); this.odottaa = true; }
    if (b.viritetty) { if (b.py < 2.35) { b.py = Math.min(2.35, b.py + dt * 1.6); this.asento(b); } return; }
    if (b.py <= 0.171) return;
    b.vy = (b.vy || 0) - 16 * dt; b.py = Math.max(0.17, b.py + b.vy * dt); this.asento(b);
    if (!b.osui && b.py < 1.5) { b.osui = true; this.iske(b); }
    if (b.py <= 0.171) { b.osui = false; this.aani(b, 'tomahdys'); this.g.particles.emit(b.x, b.y + 0.15, b.z, 22, 0x9c8a6c, { speed: 3, up: 1.4, life: 0.9 }); }
  }
  iske(b) {
    const g = this.g, alla = (o) => { if (Math.abs(o.y - b.y) > 1.5) return false; const [u, v] = sisaan(b, o.x, o.z); return Math.abs(u) < 1.05 && Math.abs(v) < 0.6; }, n = 85;
    for (const h of [...g.hiisi.list]) if (!h.dead && alla(h.pos)) g.hiisi.damage(h, n, 0, 0);
    for (const h of [...g.wolves.list]) if (!h.dead && alla(h.pos)) g.wolves.damage(h, n, 0, 0, g);
    for (const h of [...g.maahiset.list]) if (!h.dead && alla(h.pos)) g.maahiset.damage(h, 30, 0, 0, g);
    for (const h of [...g.animals.list]) if (!h.dead && alla(h.pos)) g.animals.damage(h, n, b.x, b.z, g);
    for (const h of [...g.hares.list]) if (!h.dead && alla(h.pos)) g.hares.damage(h, n, b.x, b.z, g);
    if (g.player.alive && alla(g.player.pos)) g.player.damage(45, g, { x: b.x, z: b.z });
  }
  aani(b, laji) { const p = this.g.player.pos, v = Math.max(0, 1 - Math.hypot(b.x - p.x, b.z - p.z) / 30); if (v < 0.05) return; const S = this.g.sfx.paikasta(b); if (laji === 'tomahdys') S.hajoaa(v); else if (laji === 'salpa') S.poimi?.('risu'); }
  portinAani(b) { const alas = b.e > b.ve, nyt = b.e > 0.98 ? 2 : b.e < 0.02 ? 0 : 1; if (nyt === 2 && b.pa === 1 && alas) this.aani(b, 'tomahdys'); b.pa = nyt; }

  // ---------- köydet ----------
  yhdista(a, h, b, j) { const m = new THREE.Mesh(new THREE.BufferGeometry(), koysiaine()); m.castShadow = true; m.frustumCulled = false; const k = { a, h, b, j, m }; this.B.scene.add(m); this.koydet.push(k); this.muuttui = true; return k; }
  piirraKoysi(k) {
    const A = this.koukku(k.a, k.h), C = this.koukku(k.b, k.j); if (k.pa) A.add(k.pa); if (k.pb) C.add(k.pb); const s = k.verkko ? this.kireys(k.verkko) : 0, avain = [A.x, A.y, A.z, C.x, C.y, C.z, s].map((v) => v.toFixed(3)).join(); if (avain === k.avain) return; k.avain = avain;
    const L = A.distanceTo(C); kaari(k.m.geometry, A, C, 0.015 * L + Math.max(0, Math.min(1, 1 - s)) * Math.min(0.5, 0.11 * L)); k.kirea = s > 0.96;
  }
  // Väkipyörän haarukka kääntyy köysien suuntaan, ja köysi kulkee pyörän urassa eikä navan läpi. Kaikki lasketaan kiinnikkeen omassa avaruudessa (z = pinnasta poispäin).
  suuntaa() {
    for (const k of this.koydet) k.pa = k.pb = null;
    for (const b of this.laitteet) {
      if (b.id !== 'vakipyora') continue;
      const K = this.koydet.filter((k) => k.a === b || k.b === b), P = this.koukku(b, 0), suunnat = K.map((k) => this.koukku(...(k.a === b ? [k.b, k.j] : [k.a, k.h])).sub(P).normalize());
      const avain = suunnat.map((d) => d.toArray().map((v) => v.toFixed(3))).join(), kiin = b.obj.getObjectByName('kiinnike'); if (!kiin) continue;
      if (avain !== b.suuntaus) {
        b.suuntaus = avain; kiin.updateWorldMatrix(true, false); const Q = kiin.getWorldQuaternion(new THREE.Quaternion()), QI = Q.clone().invert(), L = suunnat.map((d) => d.clone().applyQuaternion(QI));
        let xx = 0, yy = 0, xy = 0; for (const d of L) { xx += d.x * d.x; yy += d.y * d.y; xy += d.x * d.y; }
        const kulma = xx + yy < 0.02 ? 0 : 0.5 * Math.atan2(2 * xy, xx - yy) - Math.PI / 2; b.obj.getObjectByName('kaanto').rotation.z = kulma;
        const n = new THREE.Vector3(Math.cos(kulma), Math.sin(kulma), 0), U = L.map((d) => { const u = d.clone().addScaledVector(n, -d.dot(n)); return u.lengthSq() < 1e-4 ? new THREE.Vector3(0, 0, 1) : u.normalize(); });
        const ylos = new THREE.Vector3(0, 1, 0).applyQuaternion(QI).multiplyScalar(0.1); ylos.z += 0.03;   // suora köysi lepää pyörän päällä
        b.siirto = []; b.kaaret ||= []; for (const m of b.kaaret) m.visible = false;
        const poikki = (d, s) => n.clone().cross(d).multiplyScalar(s * URA);
        for (let i = 1; i < Math.max(2, U.length) && U.length; i++) {
          const d1 = U[0].clone().negate(), d2 = U[i] || d1, w = ylos.clone().sub(U[0]); if (U[i]) w.sub(U[i]);
          const s = poikki(d1, 1).add(poikki(d2, 1)).dot(w) >= 0 ? 1 : -1, p1 = poikki(d1, s), p2 = poikki(d2, s);
          if (i === 1) b.siirto[0] = p1; if (!U[i]) break; b.siirto[i] = p2;
          let a = Math.atan2(d1.clone().cross(d2).dot(n) * -s, d1.dot(d2)); if (a < -0.01) a += Math.PI * 2; if (a < 0.02) continue;
          const m = b.kaaret[i - 1] ||= (() => { const q = new THREE.Mesh(new THREE.BufferGeometry(), koysiaine()); q.castShadow = true; q.frustumCulled = false; q.userData.osat = []; q.name = 'koysikaari'; kiin.add(q); return q; })();
          m.visible = true; putki(m.geometry, (t) => p1.clone().applyAxisAngle(n, -s * a * t).add(new THREE.Vector3(0, 0, 0.28)), n, a * URA);
        }
        b.siirto = b.siirto.map((v) => v.applyQuaternion(Q));
      }
      K.forEach((k, i) => { if (k.a === b) k.pa = b.siirto[i]; else k.pb = b.siirto[i]; });
    }
  }
  // tähdätty koukku: pienin kulma katseeseen
  tahdatty(paitsi) {
    const c = this.g.camera, o = c.position, d = new THREE.Vector3(), p = this.g.player.pos; c.getWorldDirection(d); let best = null, bk = 0.11;
    for (const b of this.laitteet) for (let h = 0; h < KONEET[b.id].koukut.length; h++) {
      if (b === paitsi) continue; const q = this.koukku(b, h); if (Math.hypot(q.x - p.x, q.z - p.z) > KANTAMA) continue;
      const v = q.clone().sub(o), t = v.length(), k = Math.acos(Math.min(1, v.dot(d) / t)) - 0.12 / t; if (k < bk) { bk = k; best = { b, h, q }; }
    }
    return best;
  }
  peru() { this.alku = null; if (this.luonnos) this.luonnos.visible = false; if (this.merkit) this.merkit.visible = false; }
  // Köysi valittuna: ensimmäinen napsautus valitsee koukun, toinen vetää köyden. Väkipyörältä matka jatkuu suoraan seuraavaan.
  vedaKoytta(inp) {
    const g = this.g, alku = this.alku && this.B.list.includes(this.alku.b) ? this.alku : this.alku = null, T = this.tahdatty(alku?.b), d = new THREE.Vector3(); g.camera.getWorldDirection(d);
    if (!this.merkit) { this.merkit = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({ color: 0xffb14a, transparent: true, opacity: 0.85, depthTest: false })); this.merkit.renderOrder = 9; this.B.scene.add(this.merkit); this.luonnos = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); this.luonnos.frustumCulled = false; this.B.scene.add(this.luonnos); }
    this.merkit.visible = !!T; if (T) this.merkit.position.copy(T.q);
    let syy = null, L = 0; const A = alku && this.koukku(alku.b, alku.h);
    if (alku && T) { L = A.distanceTo(T.q); if (L > KOYSI_MAX) syy = 'Köysi ei yllä'; else if (this.koydet.some((k) => (k.a === alku.b && k.b === T.b) || (k.b === alku.b && k.a === T.b))) syy = 'Näiden välissä on jo köysi'; }
    if (!syy && !this.B.canAfford('koysi')) syy = 'Tuohi ei riitä';
    this.luonnos.visible = !!alku; if (alku) kaari(this.luonnos.geometry, A, T ? T.q : g.camera.position.clone().addScaledVector(d, 4.5), T ? 0.03 * L : 0.15);
    const nimi = (t) => this.B.name(t.b.id).toLowerCase() + (t.b.id === 'salpa' ? (t.h ? ' (laukaisu)' : ' (pito)') : '');
    this.B.showHud({ id: 'koysi', ohje: syy ? null : alku ? T ? `Vedä: ${nimi(T)}, ${L.toFixed(1).replace('.', ',')} m` : `Alkaa: ${nimi(alku)}. Tähtää toiseen koukkuun` : T ? `Aloita: ${nimi(T)}` : 'Tähtää koneen koukkuun', reason: syy });
    if (inp.consume('Attack')) {
      if (syy) g.ui.toast(syy, 'bad');
      else if (T && !alku) { this.alku = { b: T.b, h: T.h }; g.sfx.uiSound?.('klikkaus', 0.3); }
      else if (T) { g.inv.kuluta('tuohi', 1); this.yhdista(alku.b, alku.h, T.b, T.h); this.alku = KONEET[T.b.id].pyora ? { b: T.b, h: T.h } : null; g.sfx.poimi?.('risu'); g.ui.inv(g.inv); g.save(); }
    }
    if (inp.consume('KeyX')) {
      if (alku) this.alku = null;
      else { const k = T && this.koydet.findLast((q) => (q.a === T.b && q.h === T.h) || (q.b === T.b && q.j === T.h)); if (k) { this.poista(k); g.sfx.poimi?.('risu'); g.save(); } else this.B.removeAimed(); }
    }
  }
  korosta(on) {   // vasara kädessä: kireä köysi hehkuu, löysä ei
    if (!this.kireaAine) { this.kireaAine = koysiaine().clone(); this.kireaAine.emissive = new THREE.Color(0xff9a3a); this.kireaAine.emissiveIntensity = 0.45; }
    for (const k of this.koydet) k.m.material = on && k.kirea ? this.kireaAine : koysiaine();
    if (!on) this.peru();
  }

  // ---------- käyttö ----------
  use(b) {
    const g = this.g, K = KONEET[b.id];
    if (b.id === 'vipu') { b.paalla = !b.paalla; g.sfx.paikasta(b).ovi(b.paalla, 0.3); }
    else if (b.id === 'tukki') { if (b.viritetty) return; if (b.e < 0.5) { g.ui.toast('Laukaisuköysi on yhä kireällä.', 'bad'); return; } b.viritetty = true; g.sfx.vasara(); }
    else if (K.kivia) {
      if (g.player.sneak) { if (!b.kivia) return; b.kivia--; g.gain('kivi', 1); }
      else if (b.kivia >= K.kivia) { g.ui.toast('Enempää kiviä ei mahdu.', 'bad'); return; } else if (!g.inv.count('kivi')) { g.ui.toast('Tarvitset kiven.', 'bad'); return; } else { b.kivia++; g.inv.remove('kivi', 1); g.sfx.stone(); }
      this.asento(b); g.ui.inv(g.inv);
    }
    g.save();
  }
  label(b) {
    if (b.id === 'vipu') return b.paalla ? 'Päästä vipu' : 'Vedä vivusta';
    if (b.id === 'tukki') return b.viritetty ? 'Viritetty' : 'Viritä pudotustukki';
    const kg = b.id === 'astinlauta' ? `laukeaa yli ${5 + KIVI * b.kivia} kg` : `${KONEET[b.id].voima(b)} kg`;
    return `${this.g.player.sneak ? 'Ota kivi pois' : 'Lisää kivi'} (${kg})`;
  }
  kaytettava(b) { return b.id === 'vipu' || b.id === 'tukki' || !!KONEET[b.id]?.kivia; }
  // yhden rivin selitys tähdätylle koneelle: paljonko se vetää ja mikä on vastassa
  tila(b) {
    const K = KONEET[b.id]; if (!K) return null; const v = (this.verkot || []).filter((q) => q.laitteet.has(b));
    if (b.id === 'salpa') return b.pito ? 'Pitää painoa ylhäällä' : 'Auki';
    if (K.pyora) return null; if (!v.length) return 'Ei köyttä';
    const F = Math.max(0, Math.round(K.voima(b))), vastus = Math.round(v.reduce((s, q) => s + [...q.laitteet].reduce((a, o) => a + (o !== b && !o.lukko ? Math.max(0, KONEET[o.id].voima(o)) : 0), 0), 0));
    if (b.lukko) return `${F} kg, salpa pitää`;
    if (!F) return 'Ei vedä';
    return b.voittaa ? `Vetää ${F} kg, vastassa ${vastus} kg` : `Vetää ${F} kg, ${Math.max(1, vastus - F)} kg liian kevyt`;
  }

  // ---------- tallennus ----------
  toJSON() {
    const L = this.B.list, i = (b) => L.indexOf(b);
    return { k: this.koydet.map((k) => [i(k.a), k.h, i(k.b), k.j]), t: L.flatMap((b, n) => b.kone ? [[n, b.kivia, +b.paalla, b.tapa, +b.viritetty, +(b.e ?? 1).toFixed(2), +!!b.pito]] : []) };
  }
  load(o) {
    const L = this.B.list;
    for (const [n, kivia, paalla, tapa, viritetty, e, pito] of o?.t || []) if (KONEET[L[n]?.id]) { this.lisatty(L[n], { kivia, paalla, tapa, viritetty: !!viritetty, e }); L[n].pito = !!pito; }
    for (const [a, h, b, j] of o?.k || []) if (KONEET[L[a]?.id]?.koukut[h] && KONEET[L[b]?.id]?.koukut[j]) this.yhdista(L[a], h, L[b], j);
  }
  clear() { for (const k of this.koydet) this.B.scene.remove(k.m); this.koydet = []; this.muuttui = true; this.peru(); }
}

// köysi kolmisärmäisenä putkena, roikkuu keskeltä notkon verran
const N = 8, S = 4;
const URA = 0.128;   // köyden keskilinja väkipyörän urassa (m)
function kaari(g, A, C, notko) {
  const D = C.clone().sub(A), X = new THREE.Vector3(-D.z, 0, D.x); if (X.lengthSq() < 1e-6) X.set(1, 0, 0);
  putki(g, (t) => { const c = A.clone().addScaledVector(D, t); c.y -= 4 * notko * t * (1 - t); return c; }, X.normalize(), D.length() || 1);
}
// putki käyrää pitkin: paikka(t) = keskilinja, X = kohtisuora suunta, L = pituus (m)
function putki(g, paikka, X, L) {
  let p = g.getAttribute('position');
  if (!p) {
    g.setAttribute('position', p = new THREE.BufferAttribute(new Float32Array((N + 1) * (S + 1) * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((N + 1) * (S + 1) * 2), 2));
    const I = []; for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(I);
  }
  const u = g.getAttribute('uv');
  for (let i = 0; i <= N; i++) { const t = i / N, c = paikka(t), Y = X.clone().cross(paikka(Math.min(1, t + 0.05)).sub(paikka(Math.max(0, t - 0.05)))).normalize(); for (let j = 0; j <= S; j++) { const a = j / S * Math.PI * 2, k = i * (S + 1) + j; p.setXYZ(k, c.x + (X.x * Math.cos(a) + Y.x * Math.sin(a)) * 0.022, c.y + (X.y * Math.cos(a) + Y.y * Math.sin(a)) * 0.022, c.z + (X.z * Math.cos(a) + Y.z * Math.sin(a)) * 0.022); u.setXY(k, t * L * 6, j / S * 1); } }
  p.needsUpdate = u.needsUpdate = true; g.computeVertexNormals();
}
