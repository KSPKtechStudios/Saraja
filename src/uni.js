// Nukkuminen (ohjeet 402 ja 491): hahmo kävelee laverin viereen, istuu laidalle ja käy selälleen. Silmät painuvat kiinni, kuva häipyy
// mustaan ja aika hyppää aamuun. Aamulla luomet aukeavat hahmon omista silmistä katsottuna, kamera irtoaa taakse ja hahmo nousee.
// Kaikki, mikä yössä kuluu (nuotiot, lahoaminen, ruokien vaikutukset), kuluu myös nukkuessa. Samat luomet räpsähtävät valvottajan haukotuksesta.
import * as THREE from 'three';
import { piirraVaakuna, vaakunaKuvat, VAAKUNA_TAHTI } from './vaakuna.js';
const RAPAYS = 1.7;                // s
const AAMU = 0.249;                // juuri ennen auringonnousua: päivä vaihtuu itse (sky.js)
const ISTU = 0.95, MAATE = 1.45, HAIVE = 1.3, PIMEA = 7, HERAA = 2.5, SEIS = 0.94;   // s, m laverin keskeltä
const pehmea = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, kulma = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const V = () => new THREE.Vector3(), _a = V(), _b = V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
// Teksti pimeän aikana. Sateella mukana ovat myös sadetekstit; sama ei tule kahta kertaa peräkkäin.
const TEKSTIT = ['Nukutaan yön yli...', 'Kuorsataan...', 'Käännetään kylkeä...', 'Haudataan pää olkiin...', 'Vedetään taljaa korville...', 'Odotetaan aamua...', 'Lepuutetaan jalkoja...',
  'Nukutaan toinen silmä raollaan...', 'Nukutaan kuin tukki...', 'Potkitaan talja lattialle...', 'Annetaan hiisien valvoa...', 'Unohdetaan hetkeksi työt...', 'Kaivetaan olkea selän alta...', 'Vielä hetki...'];
const SATEELLA = ['Kuunnellaan sadetta...', 'Nukutaan sateen yli...', 'Toivotaan, että katto pitää...'];
const LIIKE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'];
const ESTO = ['KeyE', 'KeyB', 'KeyF', 'KeyQ', 'KeyT', 'KeyM', 'Tab', 'Tutki', 'Attack', 'Attack2', 'Space', 'PvEd', 'PvSe', ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => 'Digit' + i)];

// Asento laverilla: s = 0 seisoo vieressä selkä laveriin, 1 istuu laidalla, 2 makaa selällään pää tyynyllä.
// Palauttaa lantion paikan laverin omassa suunnassa (u jalkopäähän, v sivulle, h lattiasta), suunnan, kallistuksen ja raajat.
const mix = (a, b, t) => Array.isArray(a) ? a.map((q, i) => mix(q, b[i], t)) : a + (b - a) * t;
export function lepoAsento(L, mitat, legIK) {
  const s = L.s, a = Math.min(1, s), b = Math.max(0, s - 1), kaari = Math.sin(Math.PI * a), nosto = Math.sin(Math.PI * b), sd = L.sivu;
  const c = Math.cos(L.rot), n = Math.sin(L.rot), ulos = Math.atan2(sd * n, sd * c), jalat = Math.atan2(c, -n);
  const u = mix(L.u0, 0.12, a), v = mix(mix(L.v0, sd * 0.3, a), 0, b), h = mix(mix(L.h0, 0.53, a), 0.51, b);
  const nojaa = 0.55 * kaari * (1 - b), [th, kn] = legIK(mitat, Math.abs(L.v0) - Math.min(Math.abs(L.v0), Math.abs(mix(L.v0, sd * 0.3, a))), 0, mix(L.h0, 0.53, a));
  const istu = { leg: [0, 1].map(() => [th - nojaa, kn, -(th + kn)]), arm: [0, 1].map(() => [0.1 + 0.1 * a, -0.5 * a - 0.35 * kaari, -0.25 - 0.45 * a, 0]), sp: 0.12 * a, ni: -0.25 * kaari };
  // makuulla: polvet koukussa eri verran, toinen käsi vatsan päällä, toinen kyljellä, pää tyynyn varassa
  const maa = { leg: [[-0.86, 1.74, 0.5], [-0.6, 1.24, 0.4]], arm: [[0.22, 0.12, -1.2, 0], [0.1, 0.08, -0.2, 0]], sp: 0.05, ni: 0.2 };
  const P = mix2(istu, maa, b);
  for (const l of P.leg) { l[0] -= 0.45 * nosto; l[1] -= 0.2 * nosto; }
  for (const k of P.arm) { k[1] += 0.55 * nosto; k[0] += 0.15 * nosto; }   // kädet tukevat laitaan jalkoja nostettaessa
  P.sp += 0.25 * nosto; P.ni += 0.2 * nosto;
  const kallistus = nojaa - 1.5 * pehmea(b * 1.08 - 0.08);
  return { sisaan: 1.18 * pehmea(b * 1.6 - 0.6), pitkin: [0, Math.cos(kallistus), Math.sin(kallistus)], u, v, h, yaw: ulos + kulma(jalat - ulos) * pehmea(b * 1.15), kallistus, ni: P.ni, P: { leg: P.leg.map(([t, k, f]) => [t, k, f + t + k]), arm: P.arm, spine: P.sp, abAxis: [0, -Math.sin(kallistus), Math.cos(kallistus)] } };
}
const mix2 = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], t)]));

export class Uni {
  constructor(game) {
    this.g = game; this.t = -1; this.r = -1;
    this.el = document.createElement('div'); this.el.id = 'luomet'; this.el.innerHTML = '<b></b><i></i><i></i><canvas width="34" height="34"></canvas><p></p>'; [this.merkki, this.teksti] = [...this.el.children].slice(3); vaakunaKuvat().then((K) => { this.kuvat = K; }); document.body.appendChild(this.el);
  }
  alku(paiva) { this.t = this.r = -1; this.nukuttu = false; this.paiva = paiva; this.vaihe = ''; if (this.g.player) this.g.player.lepo = null; this.luomet(0); this.pyorita(null); }

  get vasynyt() { const t = this.g.sky.t; return t > 0.74 || t < 0.21; }
  luomet(k, musta = 0) {
    const [b, ...L] = [...this.el.children].slice(0, 3);
    this.el.style.visibility = k > 0.001 || musta > 0.001 ? 'visible' : 'hidden'; b.style.opacity = musta;
    for (const [i, e] of L.entries()) e.style.transform = `translateY(${(i ? -1 : 1) * k * 100}%)`;
  }
  // pimeän aikana nurkassa pyörii latausruudun hannunvaakuna; v = s pimeän alusta (null = piilossa)
  pyorita(v) {
    if (v !== null && this.teksti.hidden) { const T = this.g.weather.cur.rain > 0.3 ? [...SATEELLA, ...SATEELLA, ...TEKSTIT] : TEKSTIT, S = T.filter((q) => q !== this.teksti.textContent); this.teksti.textContent = S[Math.random() * S.length | 0]; }
    this.teksti.hidden = v === null;
    this.teksti.style.opacity = this.merkki.style.opacity = v === null ? 0 : pehmea(v / 0.8) * (1 - pehmea((v - PIMEA + 0.8) / 0.7));
    const i = Math.floor((v || 0) / VAAKUNA_TAHTI); if (v !== null && this.kuvat && i !== this.kuva) { this.kuva = i; piirraVaakuna(this.merkki, this.kuvat, Math.max(0, i)); }
  }
  rapayta() { if (this.t < 0) this.r = 0; }
  kohta(u, v) { const S = this.S, c = Math.cos(S.r), s = Math.sin(S.r); return [S.x + u * c + v * s, S.z - u * s + v * c]; }

  // Laverin E: true, jos uni alkoi
  nukahda(S) {
    const g = this.g, pl = g.player, p = pl.pos;
    if (this.t >= 0) return true;
    if (!this.vasynyt) { g.ui.toast('Heräät nyt tästä. Nukkua voi illalla.', 'good'); return false; }
    const lahi = (L, r) => (L?.list || []).some((o) => !o.dead && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < r);
    if (lahi(g.hiisi, 16) || lahi(g.wolves, 16) || lahi(g.valvottaja, 9) || lahi(g.pyoveli, 16)) { g.ui.toast('Et saa unta, kun jokin vaanii näin lähellä.', 'bad'); return false; }
    this.t = 0; this.r = -1; this.hp = pl.hp; this.nukkui = this.vapaa = false; this.S = { x: S.x, y: S.y, z: S.z, r: S.rot * Math.PI / 180 };
    // vapaa laita: ensin pelaajan puoli, toinen puoli jos seinä tai kaluste on tiellä
    const c = Math.cos(this.S.r), s = Math.sin(this.S.r), oma = (p.x - S.x) * s + (p.z - S.z) * c >= 0 ? 1 : -1;
    const tilaa = (q) => { const [x, z] = this.kohta(0.07, q * SEIS), P = { x, y: S.y, z }; g.builds?.collide(P, S.y + 0.1, 0.4); return Math.hypot(P.x - x, P.z - z) < 0.12; };
    this.sivu = tilaa(oma) || !tilaa(-oma) ? oma : -oma; [this.tx, this.tz] = this.kohta(0.07, this.sivu * SEIS);
    if (pl.sneak) pl.setSneak(false);
    this.uusi('mene'); return true;
  }
  uusi(v) { this.vaihe = v; this.vt = 0; }
  // kävely laverin viereen (player.js): [suunta x, suunta z, vauhti] tai null
  ohjaa(p) {
    if (this.vaihe !== 'mene') return null;
    const dx = this.tx - p.pos.x, dz = this.tz - p.pos.z, d = Math.hypot(dx, dz);
    this.perilla = d < 0.13; return this.perilla ? null : [dx / d, dz / d, Math.min(0.75, 0.25 + d)];
  }

  yli() {
    const g = this.g, d = (AAMU - g.sky.t + 1) % 1, s = d * g.sky.dayLength, p = g.player, W = g.weather.cur;
    g.sky.t = AAMU; this.nukuttu = true;
    for (const f of g.campfires.list) if (f.fuel > 0) f.fuel = Math.max(0.05, f.fuel - s);
    if (g.builds) { g.builds.pv += d; g.builds.sade += d * Math.min(1, W.rain); }
    for (const b of p.buffs || []) b.t = Math.max(0.05, b.t - s);
    p.hp = p.maxHp; p.stamina = p.maxSt;
    g.hiisi.clearAll(); g.wolves.clear(); g.valvottaja.clear(); g.pyoveli.clear();
  }

  // kesken jäävä nukahtaminen: hahmo nousee siitä asennosta, johon ehti
  keskeyta() { const L = this.g.player.lepo; this.luomet(0); this.pyorita(null); if (!L) { this.loppu(); return; } this.s0 = L.s; this.oma = false; this.uusi('nouse'); }
  loppu() { this.t = -1; this.vaihe = ''; this.luomet(0); this.g.player.lepoLoppu(); }

  update(dt) {
    const g = this.g, p = g.player;
    if (g.sky.day !== this.paiva) { this.paiva = g.sky.day; g.valvottaja.aamu(this.nukuttu, g); this.nukuttu = false; g.save(); }
    if (this.t >= 0) {
      this.t += dt; this.vt += dt;
      if (!p.alive || p.rag) { p.lepo = null; this.t = -1; this.vaihe = ''; this.luomet(0); this.pyorita(null); return; }
      const paina = LIIKE.some((k) => g.input.down(k)) || g.input.moveMag > 0; if (!paina) this.vapaa = true;
      if ((this.vaihe === 'mene' || this.vaihe === 'laske' || this.vaihe === 'uni' && !this.nukkui) && (p.hp < this.hp || this.vapaa && paina)) { this.keskeyta(); return; }   // osuma tai liikkeelle lähtö keskeyttää
      const v = this.vt, L = p.lepo;
      if (this.vaihe === 'mene') {
        const F = Math.atan2(this.sivu * Math.sin(this.S.r), this.sivu * Math.cos(this.S.r)), d = kulma(F - p.facing), jumissa = v > 2.6;
        if (this.perilla || jumissa) { p.facing += Math.max(-6 * dt, Math.min(6 * dt, d * Math.min(1, dt * 11))); if (Math.abs(d) < 0.06 && v > 0.35 && Math.hypot(p.vel.x, p.vel.z) < 0.5) { p.lepoAlku(this.S, this.sivu); this.uusi('laske'); } }
      } else if (this.vaihe === 'laske') {
        L.s = pehmea(v / ISTU) + pehmea((v - ISTU * 0.92) / MAATE); L.silma = pehmea((v - ISTU - MAATE * 0.9) / 0.7);
        if (!this.olki && v > ISTU + 0.5) { this.olki = true; g.sfx?.rapina?.(0.6); }
        if (v > ISTU + MAATE + 0.55) { this.olki = false; this.uusi('uni'); }
      } else if (this.vaihe === 'uni') {
        L.s = 2; L.silma = 1; this.luomet(0, pehmea(v / HAIVE)); this.pyorita(v > HAIVE ? v - HAIVE : null);
        if (!this.nukkui && v > HAIVE + PIMEA * 0.55) { this.nukkui = true; this.yli(); }
        if (v > HAIVE + PIMEA) { L.silma = 0; this.oma = true; g.camYaw = Math.atan2(-Math.cos(this.S.r), Math.sin(this.S.r)); g.camPitch = 0.3; this.uusi('heraa'); this.luomet(1); this.pyorita(null); }
      } else if (this.vaihe === 'heraa') {   // luomet raolleen, takaisin kiinni ja hitaasti auki
        const q = v / HERAA; this.luomet(q < 0.24 ? 1 - 0.34 * pehmea(q / 0.24) : q < 0.4 ? 0.66 + 0.34 * pehmea((q - 0.24) / 0.16) : 1 - pehmea((q - 0.44) / 0.5));
        if (q >= 1) { this.s0 = 2; this.luomet(0); this.uusi('nouse'); }
      } else if (this.vaihe === 'nouse') {
        const w = this.oma ? v - 0.75 : v; L.silma = Math.max(0, L.silma - dt * 5);
        L.s = this.s0 * (1 - (this.s0 > 1 ? 0.5 * pehmea(w / 1.25) + 0.5 * pehmea((w - 1.12) / 0.95) : pehmea(w / 0.8)));
        if (w > (this.s0 > 1 ? 2.07 : 0.8)) this.loppu();
      }
    } else if (this.r >= 0) {
      // raskas räpäytys: melkein kiinni, raolleen, uudestaan ja hitaasti auki
      this.r += dt; const q = this.r / RAPAYS;
      this.luomet(q < 0.25 ? 0.86 * pehmea(q / 0.25) : q < 0.45 ? 0.86 - 0.4 * pehmea((q - 0.25) / 0.2) : q < 0.6 ? 0.46 + 0.42 * pehmea((q - 0.45) / 0.15) : 0.88 * (1 - pehmea((q - 0.6) / 0.4)));
      if (q >= 1) { this.r = -1; this.luomet(0); }
    }
  }
  // unen aikana muut näppäimet eivät tee mitään
  esta(inp) { if (this.t >= 0) for (const k of ESTO) inp.consume(k); }

  // herätessä katsotaan hahmon silmistä jalkopäähän päin, sitten kamera irtoaa tavalliselle paikalleen
  kamera(cam) {
    if (this.t < 0 || !this.oma || this.vaihe !== 'heraa' && this.vaihe !== 'nouse') { if (this.t < 0) this.oma = false; return; }
    const k = this.vaihe === 'heraa' ? 1 : 1 - pehmea(this.vt / 1.7); if (k <= 0) return;
    const S = this.S, c = Math.cos(S.r), s = Math.sin(S.r), x = -0.5, [px, pz] = this.kohta(x, 0);
    _a.set(px, S.y + 0.78, pz); _b.set(px + c, S.y + 0.78 + 0.12 + 0.25 * (this.vaihe === 'heraa' ? 1 - this.vt / HERAA : 0), pz - s);
    _q.setFromRotationMatrix(_m.lookAt(_a, _b, cam.up));
    cam.position.lerp(_a, k); cam.position.y += 0.7 * Math.sin(Math.PI * k) * (1 - k); cam.quaternion.slerp(_q, k);
  }
}
