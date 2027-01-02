// Pyöveli (ohje 659): huppupäinen mies, joka raahaa mestauskirvestä perässään. Ei juokse eikä karju: lähestyy kävellen, ja jokainen isku on raskas.
// Tarkoitus maailmassa on vielä auki, joten se ei ilmesty itsestään vaan kutsutaan kehittäjätyökaluista. Ei pudota mitään.
// Malli: pyovelimalli.js, liikkeet: pyoveliliike.js.
import * as THREE from 'three';
import { floatDamage, osuma } from './plates.js';
import { kimpoa, avoimuus, horju, nytkayta, horjuAika } from './horjahdus.js';
import { pressGrass } from './materials.js';
import { teePyovelinMalli } from './pyovelimalli.js';
import { LIIKE, ASKEL, IX, N, ratkaise, teranSuu } from './pyoveliliike.js';

const S = 1.12, HP = 380, RAJA = 220, VALO = 2.4;                    // koko, elinvoima, horjahdusmittari ja vaalennus (nahka ja säkkikangas ovat tummia)
const HUOMAA = 16, HIIPIEN = 8, KADOTA = 34, KOTI = 9;                // m: huomaa pelaajan, hiipivän, luopuu jahdista, vartioalueen säde
const V_JAHTI = 1.95, V_LAAHAA = 0.82, TURN = 2.3, TURN_ISKU = 1.9;   // m/s ja rad/s: pelaaja pääsee kävellenkin karkuun
// hit = osuman hetki animaatiossa, lukko = siitä eteenpäin suunta ei muutu (sivulle ehtii astua), ryntays = askel iskuun [alku, pisin matka m, tavoite-etäisyys m],
// avoin = mihin asti oma isku jättää suojan auki, ulos = kohta, johon kirves kimpoaa kilvestä, pito = pisin lisähetki kirves ylhäällä (s), jolla ajoitus vaihtelee
const RANNE = 30;
const ISKUT = {
  Mestaus: { dmg: 30, raskas: 2.2, hit: 1.36, lukko: 1.12, ryntays: [1.14, 0.95, 1.75], avoin: 2.5, ulos: 2.28, pito: [1.02, 0.4], kauas: 3.5, tauko: 0.5 },
  Pyyhkaisy: { dmg: 21, raskas: 1.6, hit: 1.1, lukko: 0.92, ryntays: [0.92, 0.75, 1.6], avoin: 2.15, ulos: 2.12, pito: [0.78, 0.28], kauas: 3.1, tauko: 0.5 },
  Tyonto: { dmg: 7, raskas: 2.6, hit: 0.5, lukko: 0.34, ryntays: [0.34, 0.8, 0.95], avoin: 0.95, ulos: 0.72, pito: [0.3, 0.1], kauas: 1.95, tauko: 0.15 },
};
const KUOLLUT = 5.2, SAVU = 1.1;                                     // s: makaa maassa, haihtuu
const JALAT = ['Lx', 'Ly', 'Lz', 'Lp', 'La', 'Rx', 'Ry', 'Rz', 'Rp', 'Ra'].map((n) => IX[n]);
const rnd = (a, b) => a + Math.random() * (b - a), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), sat = (x) => Math.min(1, Math.max(0, x)), s01 = (x) => { const q = sat(x); return q * q * (3 - 2 * q); };
const g1 = new Float32Array(N), _t = new THREE.Vector3(), L = { paaY: 0, paaP: 0, maaL: 0, maaR: 0, esi: [0, 0] };

// kehittäjätyökalujen kuva ja esilämmitys
export function pyovelinKuva(asento = 'Vartio', valo = VALO) { const M = teePyovelinMalli(), b = new Float32Array(N); LIIKE[asento](0, b); ratkaise(b, M); M.mat.color.setScalar(valo); return M.juuri; }

export class Pyovelit {
  constructor(scene, world, particles, sfx) { this.scene = scene; this.world = world; this.particles = particles; this.sfx = sfx; this.list = []; }
  clear() { for (const o of [...this.list]) this.remove(o); }
  remove(o) { this.scene.remove(o.group); o.M.mat.dispose(); o.M.verkko.skeleton.dispose(); this.list = this.list.filter((q) => q !== o); }

  spawn(x, z, facing = 0) {
    const M = teePyovelinMalli(), group = new THREE.Group(); M.juuri.scale.setScalar(S); group.add(M.juuri); this.scene.add(group);
    const o = { group, M, s: S, pos: new THREE.Vector3(x, this.world.terrain.height(x, z), z), koti: { x, z, f: facing }, facing, hp: HP, maxHp: HP, dead: false, noticed: false, speed: 0, kx: 0, kz: 0, flash: 0, vaan: 0,
      st: 'vartio', t: 0, kesto: rnd(8, 16), atk: null, cd: 0, u: 0, w: 0, B: new Float32Array(N), A: new Float32Array(N), P: new Float32Array(N), f: 0, fT: 1, anim: 'Vartio', at: 0, maaL: 0, maaR: 0, paaY: 0, esi: [0, 0], esiV: [0, 0], ranne: {}, veto: 0, lost: 0 };
    LIIKE.Vartio(0, o.P); this.list.push(o); return o;
  }

  // Uusi liike: edellinen asento sekoittuu siihen f sekunnissa. at = kohta, josta liike alkaa
  liike(o, anim, f, at = 0) { o.A.set(o.P); o.anim = anim; o.at = at; o.f = f; o.fT = 0; }
  tila(o, st) {
    const ennen = o.st; o.st = st; o.t = 0; o.atk = null; o.ohje = null;
    const [n, f] = { vartio: ['Vartio', 1.1], laahaa: ['Seisoo', ennen === 'vartio' ? 1.1 : 0.9], huomaa: ['Huomaa', 0.75], jahti: ['Valmis', 0.3], horjuu: ['Horjuu', ennen === 'vartio' || ennen === 'laahaa' ? 0.35 : 0.12], kuolee: ['Kuolee', ennen === 'vartio' || ennen === 'laahaa' ? 0.4 : 0.2] }[st];
    if (st !== 'jahti' || o.anim !== 'Valmis') this.liike(o, n, f);
    if (st === 'vartio') o.kesto = rnd(12, 24);
  }
  aani(o, laji, v = 1) { const k = Math.max(0, 1 - (o.d ?? 10) / 34); if (k > 0) this.sfx.paikasta(o.pos).pyoveli(laji, v * (0.15 + 0.85 * k * k)); }
  isku(o, nimi, alku = 0) {
    const A = ISKUT[nimi]; o.st = 'isku'; o.t = 0; o.edel = nimi;
    o.atk = { nimi, A, done: false, osui: false, suoja: false, tahti: 0.92 + Math.random() * 0.2, pito: Math.random() * A.pito[1], matka: null, kuljettu: 0 };
    this.liike(o, nimi, alku ? 0.22 : 0.16, alku); this.aani(o, nimi);
  }
  horjahda(o) { this.tila(o, 'horjuu'); o.cd = 0.25; o.speed = 0; this.aani(o, 'horjahdus'); }

  damage(o, n, fx, fz, game) {
    if (o.dead) return;
    const K = o.atk; if (K?.done && K.suoja) osuma.puoli = true;
    n *= avoimuus(o, !o.noticed || o.st === 'horjuu' || (!!K?.done && !K.osui && !K.suoja && o.at < K.A.avoin), fx, fz);
    o.hp -= n; o.flash = 0.15; const kn = o.st === 'horjuu' ? 0.5 : 0.8; o.kx = fx * kn; o.kz = fz * kn;
    floatDamage('pyoveli', o, o.pos.x, o.pos.y + 2.2 * S, o.pos.z, n);
    this.sfx.paikasta(o.pos).hit(); this.particles.emit(o.pos.x, o.pos.y + 1.35, o.pos.z, 9, 0x5a1210, { speed: 2.3, up: 1.5, grav: -9, life: 0.6 });
    nytkayta(o, fx, fz);
    if (o.hp <= 0) { o.dead = true; this.tila(o, 'kuolee'); o.speed = 0; this.aani(o, 'kuolee'); game?.ui?.toast('Pyöveli kaatui.', 'good'); return; }
    if (horju(o, RAJA)) { o.noticed = true; this.horjahda(o); }
    else if (!o.noticed) { o.noticed = true; o.lost = 0; this.tila(o, 'huomaa'); this.aani(o, 'nosto'); }
  }

  update(dt, player, game) { if (dt > 0) for (const o of [...this.list]) this.yksi(o, dt, player, game); }

  yksi(o, dt, player, game) {
    const T = this.world.terrain, B = game.builds, p = player.pos, dx = p.x - o.pos.x, dz = p.z - o.pos.z, d = o.d = Math.hypot(dx, dz) || 0.001;
    if (d > 130) { this.remove(o); return; }
    o.t += dt; o.fT += dt;
    if (o.dead) {
      o.at = Math.min(LIIKE.Kuolee.kesto, o.at + dt); if (!o.kumahti && o.at > 2.28) { o.kumahti = true; this.aani(o, 'rojahdus'); this.particles.emit(o.pos.x + Math.sin(o.facing), o.pos.y + 0.1, o.pos.z + Math.cos(o.facing), 10, 0x4a3a26, { speed: 1.6, up: 1 }); }
      const u = sat((o.t - KUOLLUT) / SAVU); if (u >= 1) { this.remove(o); return; }
      o.M.mat.color.setScalar(VALO * (1 - 0.75 * u));
      if (u > 0 && Math.random() < dt * 60) { const a = rnd(0, 6.28), q = rnd(0, 0.9); this.particles.emit(o.pos.x + Math.sin(o.facing) * 0.5 + Math.cos(a) * q, o.pos.y + 0.25, o.pos.z + Math.cos(o.facing) * 0.5 + Math.sin(a) * q, 2, 0x201c1a, { speed: 0.5, up: 1.3, grav: -0.3, life: 1.1 }); }
      this.piirra(o, dt, 0, T, u * u * 0.7); return;
    }
    const face = Math.atan2(dx, dz), edessa = (dx * Math.sin(o.facing) + dz * Math.cos(o.facing)) / d, nakee = player.alive && Math.abs(p.y - o.pos.y) < 5;
    o.cd -= dt;
    if (!o.noticed) {
      const raja = (player.sneak ? HIIPIEN : HUOMAA) * (edessa > 0 ? 1 : 0.55);
      if (nakee && d < raja && o.lost <= 0) { o.noticed = true; o.poissa = 0; this.tila(o, 'huomaa'); this.aani(o, 'nosto'); }
      o.lost -= dt;
    } else if (o.st === 'jahti') {
      o.poissa = !nakee || d > KADOTA ? (o.poissa || 0) + dt : 0;
      if (o.poissa > 2.5 || !player.alive) { o.noticed = false; o.lost = 4; o.poissa = 0; this.tila(o, 'laahaa'); o.ohje = { ...o.koti, koti: true }; }
    }

    let v = 0, mx = 0, mz = 0, kohti = null, turn = TURN;   // v = tavoitevauhti, m = suunta, kohti = mihin päin käännytään
    const suunta = (x, z) => { const ex = x - o.pos.x, ez = z - o.pos.z, l = Math.hypot(ex, ez) || 0.001; mx = ex / l; mz = ez / l; kohti = Math.atan2(mx, mz); return l; };
    switch (o.st) {
      case 'vartio':   // seisoo kirveeseensä nojaten; pää seuraa jo ennen kuin mies liikkuu
        kohti = o.koti.f; turn = 0.8;
        if (o.t > o.kesto) { this.tila(o, 'laahaa'); this.uusiPaikka(o); }
        break;
      case 'laahaa': {
        if (!o.ohje) { o.seis = (o.seis ?? 3) - dt; if (o.seis < 0) { if (Math.random() < 0.4) o.ohje = { ...o.koti, koti: true }; else this.uusiPaikka(o); } break; }
        const l = suunta(o.ohje.x, o.ohje.z); turn = 1.3; if (Math.abs(wrap(kohti - o.facing)) < 0.9) v = V_LAAHAA;
        if (l < 0.5 || o.t > 40) { const k = o.ohje.koti; o.ohje = null; o.seis = rnd(3, 7); if (k) this.tila(o, 'vartio'); else o.t = 0; }
        break;
      }
      case 'huomaa': kohti = face; turn = 1.7; if (o.at >= LIIKE.Huomaa.kesto - 0.1) { this.tila(o, 'jahti'); o.cd = Math.min(o.cd, 0.2); } break;
      case 'jahti': {
        suunta(p.x, p.z); v = d > 1.75 * S ? V_JAHTI * (d < 3 ? 0.75 : 1) : 0;
        const via = d < 14 ? B?.doorway(o.pos, p) : null; if (via) { suunta(via.x, via.z); v = 1.2; o.kx += (via.sx * 3 - o.kx) * Math.min(1, dt * 8); o.kz += (via.sz * 3 - o.kz) * Math.min(1, dt * 8); o.seinaT = 0; }
        else if (o.seinaT > 0) { o.seinaT -= dt; const x = mx, c = 0.2, s = 0.98 * o.seinaS; mx = x * c + mz * s; mz = mz * c - x * s; kohti = Math.atan2(mx, mz); }
        if (o.cd <= 0 && player.alive && game.state === 'play' && Math.abs(p.y - o.pos.y) < 1.9 && !via) { const k = this.valitse(o, d, edessa, player); if (k && !B?.wallBetween(o.pos, p)) this.isku(o, k); }
        break;
      }
      case 'isku': {
        const K = o.atk, A = K.A; suunta(p.x, p.z); turn = o.at < A.lukko ? TURN_ISKU : 0;
        // kirves nousee kävellessä: mies tulee päälle koko ennakon ajan
        if (o.at < A.pito[0] && d > A.ryntays[2] + 0.35) v = V_JAHTI * 0.8;
        break;
      }
      case 'horjuu': if (o.at >= LIIKE.Horjuu.kesto) this.tila(o, 'jahti'); break;
    }

    // ---------- kulku ----------
    const ed = o.facing;
    if (kohti !== null) { const q = wrap(kohti - o.facing), m = turn * dt; o.facing += Math.max(-m, Math.min(m, q * Math.min(1, dt * 7))); }
    const kier = Math.abs(wrap(o.facing - ed)) / dt;
    o.speed += (v - o.speed) * Math.min(1, dt * (v > o.speed ? 3 : 6));
    const sx = Math.sin(o.facing), sz = Math.cos(o.facing), suora = sat(mx * sx + mz * sz); let vx = sx * o.speed * suora, vz = sz * o.speed * suora;
    if (o.st === 'isku') {   // askel iskuun: matka lukitaan alussa eikä seuraa väistäjää
      const K = o.atk, [alku, matka, tavoite] = K.A.ryntays;
      if (o.at >= alku && o.at < K.A.hit) { const aika = (K.A.hit - alku) / K.tahti; K.matka ??= Math.max(0, Math.min(matka, d - tavoite)); const q = d > 0.9 ? K.matka / aika : 0; vx = sx * q; vz = sz * q; o.veto = Math.min(0.5, o.veto + q * dt / S); }
    }
    for (const q of this.list) { if (q === o || q.dead) continue; const ox = o.pos.x - q.pos.x, oz = o.pos.z - q.pos.z, od = Math.hypot(ox, oz) || 0.01; if (od < 1.7) { vx += ox / od * (1.7 - od) * 3; vz += oz / od * (1.7 - od) * 3; } }
    const x0 = o.pos.x, z0 = o.pos.z, nx = x0 + (vx + o.kx) * dt, nz = z0 + (vz + o.kz) * dt;
    if (T.height(nx, nz) > -0.6) { o.pos.x = nx; o.pos.z = nz; }
    this.world.resolveCollisions(o.pos, 0.42);
    const lattia = B?.collide(o.pos, o.pos.y, 0.38) ?? -Infinity, maa = T.height(o.pos.x, o.pos.z), kulki = Math.hypot(o.pos.x - x0, o.pos.z - z0);
    if (o.st === 'jahti' && o.speed > 0.5 && !(o.seinaT > 0)) { o.jumi = kulki < o.speed * dt * 0.4 ? (o.jumi || 0) + dt : 0; if (o.jumi > 0.5) { o.jumi = 0; o.seinaS = o.seinaS ? -o.seinaS : Math.random() < 0.5 ? 1 : -1; o.seinaT = rnd(1.5, 3); } }
    const jarru = Math.pow(0.01, dt); o.kx *= jarru; o.kz *= jarru;
    const ty = Math.max(maa, lattia); o.pos.y += (ty - o.pos.y) * Math.min(1, dt * 14); o.lattia = lattia > maa + 0.05;

    // ---------- liikkeen aika ja iskun osuma ----------
    if (o.st === 'isku') {
      const K = o.atk, A = K.A;
      if (K.pito > 0 && o.at >= A.pito[0]) K.pito -= dt; else o.at += dt * K.tahti;
      if (!K.viuhu && o.at > A.hit - 0.13) { K.viuhu = true; this.aani(o, K.nimi === 'Tyonto' ? 'tuuppaus' : 'viuhu'); }
      if (!K.done && o.at >= A.hit) this.osuma(o, K, player, game, d, dx, dz, edessa);
      if (o.atk === K && K.nimi === 'Mestaus' && !K.maahan && o.at >= 1.41 && o.at < 2) {
        K.maahan = true; teranSuu(_t); const x = o.pos.x + sx * 1.56 * S, z = o.pos.z + sz * 1.56 * S; this.aani(o, 'maahan');
        this.particles.emit(x, T.height(x, z) + 0.1, z, 18, 0x4a3a26, { speed: 2.8, up: 2.2 }); if (d < 7) game.tuntuma?.tonaise(-0.28 * (1 - d / 7), 0, 0);
      }
      if (o.atk === K && o.at >= LIIKE[K.nimi].kesto) { o.cd = K.osui || K.suoja ? 0.1 : A.tauko; this.tila(o, 'jahti'); }
      else if (o.atk === K && K.ketju && o.at >= K.ketju) { K.ketju = 0; if (player.alive && d < 2.9) this.isku(o, 'Mestaus', 0.3); }   // tuupattu pelaaja ehtii juuri ja juuri alta pois
    } else o.at += dt;
    this.piirra(o, dt, kier, T, 0, face, d);
  }

  uusiPaikka(o) { for (let i = 0; i < 8; i++) { const a = rnd(-Math.PI, Math.PI), r = rnd(4, KOTI), x = o.koti.x + Math.sin(a) * r, z = o.koti.z + Math.cos(a) * r; if (this.world.terrain.height(x, z) > 0.1) { o.ohje = { x, z }; o.t = 0; return; } } o.ohje = { ...o.koti, koti: true }; }

  // Mikä isku sopii: kilven takana kyyhöttävää tuupataan, sivulla tai selän takana olevaa pyyhkäistään, edessä seisovaa mestataan
  valitse(o, d, edessa, player) {
    const suojassa = player.blocking, E = o.edel;
    if (d < ISKUT.Tyonto.kauas && edessa > 0.75 && E !== 'Tyonto' && Math.random() < (suojassa ? 0.65 : d < 1.35 ? 0.45 : 0.12)) return 'Tyonto';
    if (edessa < 0.45) return d < 2.7 && edessa > -0.6 ? 'Pyyhkaisy' : null;
    if (d > ISKUT.Mestaus.kauas || (d > ISKUT.Pyyhkaisy.kauas && Math.random() > 0.02)) return null;
    return Math.random() < (E === 'Mestaus' ? 0.35 : E === 'Pyyhkaisy' ? 0.68 : 0.55) ? 'Mestaus' : 'Pyyhkaisy';
  }

  osuma(o, K, player, game, d, dx, dz, edessa) {
    K.done = true; const A = K.A, p = player.pos, sx = Math.sin(o.facing), sz = Math.cos(o.facing), eteen = dx * sx + dz * sz, sivu = Math.abs(dx * sz - dz * sx);
    const ylettyy = K.nimi === 'Mestaus' ? eteen > 0.1 && eteen < 2.35 && sivu < 0.58 : K.nimi === 'Pyyhkaisy' ? d < 2.3 && edessa > -0.1 : d < 1.75 && edessa > 0.7;
    if (!ylettyy || !player.alive || Math.abs(p.y - o.pos.y) > 2 || game.builds?.wallBetween(o.pos, p)) { if (K.nimi === 'Tyonto') K.ketju = 0; return; }
    const hp = player.hp, varsi = K.nimi !== 'Tyonto' && d < 1.05 ? 0.6 : 1;   // aivan kiinni olevaan osuu varsi, ei terä
    let torjui = false; player.damage(A.dmg * varsi, game, o.pos, () => { torjui = true; }, (n, x, z) => this.damage(o, n, x, z, game), A.raskas);
    const suoja = player.torjuttu > 0; kimpoa(o, player, 0.4); if (o.dead) return;
    if (torjui) { this.horjahda(o); return; }
    K.suoja = suoja; K.osui = player.hp < hp && !suoja;
    if (K.nimi === 'Tyonto' && (suoja || K.osui)) { player.vel.x += dx / d * 5.5; player.vel.z += dz / d * 5.5; if (!suoja) { player.stamina = Math.max(0, player.stamina - 18); player.stDelay = 0.8; } if (Math.random() < 0.55) K.ketju = 0.74; }
    else if (suoja) { this.liike(o, K.nimi, 0.2, A.ulos); K.maahan = true; K.tahti = 0.68; }   // kirves kimpoaa kilvestä eikä uppoa maahan; ehtii lyödä kerran takaisin
  }

  // ---------- Asento ja piirto ----------
  piirra(o, dt, kier, T, vajoa, face = 0, d = 99) {
    const B = o.B, laahaa = o.st === 'laahaa', G = laahaa ? ASKEL.Laahaa : ASKEL.Kantaa, kavely = laahaa || o.st === 'jahti' || o.st === 'isku';
    LIIKE[o.anim](o.at, B);
    // askel: tahti ja pituus seuraavat todellista vauhtia, joten jalat eivät luista. Paikallaan kääntyvä astelee.
    const q = o.speed / (G.v * S); let w = Math.min(1, Math.sqrt(q)), r = w > 0.05 ? q / w : 0; const k = kavely ? Math.min(0.4, kier * 0.28) : 0; if (w < k) { w = k; r = Math.max(r, 0.9); }
    if (!kavely) w = 0; if (o.st === 'isku') w *= 1 - s01((o.at - o.atk.A.pito[0] + 0.25) / 0.25);
    o.w += (w - o.w) * Math.min(1, dt * 7); const u0 = o.u; if (o.w > 0.02) o.u = (o.u + dt * Math.max(r, 0.35) / G.dur) % 1;
    if (o.w > 0.02) {
      (laahaa ? LIIKE.Laahaa : LIIKE.Kantaa)(o.u, g1);
      if (o.st === 'isku') { for (const i of JALAT) B[i] += (g1[i] - B[i]) * o.w; B[IX.hx] += (g1[IX.hx]) * o.w; } else for (let i = 0; i < N; i++) B[i] += (g1[i] - B[i]) * o.w;
      for (const j of [0, 0.5]) if ((u0 - j + 1) % 1 > (o.u - j + 1) % 1 && o.w > 0.3) { this.aani(o, 'askel', o.w); if (laahaa) this.aani(o, 'raahaus'); }
    }
    // ryntäyksen takajalka jää maahan ja vedetään sitten perään
    if (o.veto > 0) { const vapaa = o.st !== 'isku' || o.at > o.atk.A.hit + 0.35; B[IX.Rz] -= o.veto; if (vapaa) { B[IX.Ry] += 0.05 * Math.min(1, o.veto * 4); o.veto = Math.max(0, o.veto - dt * 1.1); } }
    const e = o.fT < o.f ? s01(o.fT / o.f) : 1; for (let i = 0; i < N; i++) o.P[i] = o.A[i] + (B[i] - o.A[i]) * e;
    // jalat ja terä seuraavat maan muotoa
    const sx = Math.sin(o.facing), sz = Math.cos(o.facing), ero = (x, z) => o.lattia ? 0 : Math.max(-0.3, Math.min(0.3, (T.height(o.pos.x + (x * sz + z * sx) * S, o.pos.z + (z * sz - x * sx) * S) - o.pos.y) / S)), m = Math.min(1, dt * 12);
    o.maaL += (ero(o.P[IX.Lx], o.P[IX.Lz]) - o.maaL) * m; o.maaR += (ero(o.P[IX.Rx], o.P[IX.Rz]) - o.maaR) * m;
    const tx = laahaa ? -0.46 : 0, tz = laahaa ? -1.05 : 1.55, maassa = laahaa ? e : o.anim === 'Mestaus' && o.at > 1.3 && o.at < 2.3 ? 1 : 0; o.tera = (o.tera || 0) + (maassa * ero(tx, tz) - (o.tera || 0)) * m; if (Math.abs(o.tera) > 0.002) o.P[IX.ap] -= o.tera / 1.15 * 57.3;
    if (laahaa && o.w > 0.3) {   // kirves jättää uran ruohoon ja nostaa multaa
      const x = o.pos.x + (tx * sz + tz * sx) * S, z = o.pos.z + (tz * sz - tx * sx) * S; pressGrass(x, z, 0.3, dt, sx, sz);
      if (Math.random() < dt * 7) this.particles.emit(x, T.height(x, z) + 0.05, z, 2, 0x4a3a26, { speed: 0.7, up: 0.8, life: 0.5 });
    }
    pressGrass(o.pos.x, o.pos.z, 0.5, dt, o.speed > 0.2 ? sx : 0, o.speed > 0.2 ? sz : 0);
    // pää kääntyy pelaajaan
    const katso = !o.dead && d < 26 && (o.noticed || o.st === 'vartio') && o.st !== 'horjuu' ? Math.max(-1, Math.min(1, wrap(face - o.facing) - (o.P[IX.nY] * 0.0175))) : 0; o.paaY += (katso * (o.st === 'isku' ? 0.6 : 1) - o.paaY) * Math.min(1, dt * (o.noticed ? 5 : 1.3));
    // esiliina heilahtaa kiihtyvyydestä
    for (const i of [0, 1]) { o.esiV[i] += ((-o.esi[i]) * 60 - o.esiV[i] * 7 + (o.speed - o.vaan) / dt * 0.9) * dt; o.esi[i] = Math.max(-0.25, Math.min(0.5, o.esi[i] + o.esiV[i] * dt)); } o.vaan = o.speed;
    L.paaY = o.paaY; L.maaL = o.maaL; L.maaR = o.maaR; L.esi = o.esi; ratkaise(o.P, o.M, L);
    // ranne kääntyy enintään RANNE rad/s, ettei kämmen käänny ympäri yhdessä kuvassa, kun isku katkeaa kesken
    for (const n of ['ranneL', 'ranneR']) { const q = o.M.luut[n].quaternion, v = o.ranne[n]; if (v) q.copy(v.rotateTowards(q, RANNE * dt)); else o.ranne[n] = q.clone(); }
    const Nk = horjuAika(o, dt); o.group.position.copy(o.pos); o.group.position.y -= vajoa; o.group.rotation.set(Nk[0] * 0.7, o.facing, Nk[1] * 0.7, 'YXZ');
    if (!o.dead || o.flash > 0) { o.flash -= dt; if (o.flash > 0) o.M.mat.color.setRGB(VALO * 1.7, VALO, VALO * 0.85); else o.M.mat.color.setScalar(VALO); }
  }
}
