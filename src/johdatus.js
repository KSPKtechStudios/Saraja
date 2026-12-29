// Valkoinen poro johdattaa vuorossa olevalle seidalle (ohjeet 513-516 ja 617). Reitti haetaan karkeasta ruudukosta niin, että se kiertää vedet ja
// jyrkänteet. Poro kulkee edellä, odottaa jälkeen jäänyttä ja haihtuu siksi yöksi, jos sen päälle juoksee. Matka jatkuu seuraavana yönä.
const { hypot, abs, min, max, sin, cos, atan2, random } = Math;
export const VUORO = ['tapio', 'mielikki', 'ahti', 'ukko', 'vainamoinen'], VALI = 3;   // seitojen välissä vähintään näin monta päivää
const R = 12, SUUNNAT = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

/** A* paikasta (x0, z0) seidalle. Askel kerrallaan: reitti.askel(n) palauttaa true, kun pisteet ovat valmiina. */
export class Reitti {
  constructor(T, x0, z0, x1, z1) {
    this.T = T; this.x0 = x0; this.z0 = z0; this.x1 = x1; this.z1 = z1; this.mi = Math.round((x1 - x0) / R); this.mj = Math.round((z1 - z0) / R); this.pisteet = null; this.n = 0;
    this.solmut = new Map(); this.keko = []; const s = { i: 0, j: 0, g: 0, ed: null, kiinni: false, h: T.height(x0, z0) }; this.solmut.set('0,0', s); this.lisaa(s, this.arvio(0, 0)); this.lahin = s; this.lahinM = Infinity;
  }
  arvio(i, j) { return hypot(this.mi - i, this.mj - j) * 1.15; }
  lisaa(s, f) { const K = this.keko; let k = K.length; K.push([f, s]); while (k) { const p = (k - 1) >> 1; if (K[p][0] <= f) break; [K[p], K[k]] = [K[k], K[p]]; k = p; } }
  ota() { const K = this.keko, a = K[0], b = K.pop(); if (K.length) { K[0] = b; for (let k = 0; ;) { let m = k; for (const c of [2 * k + 1, 2 * k + 2]) if (c < K.length && K[c][0] < K[m][0]) m = c; if (m === k) break; [K[m], K[k]] = [K[k], K[m]]; k = m; } } return a[1]; }
  askel(maara) {
    if (this.pisteet) return true;
    while (maara-- > 0) {
      if (!this.keko.length || ++this.n > 60000) return this.valmis(this.lahin);
      const s = this.ota(); if (s.kiinni) continue; s.kiinni = true; const m = this.arvio(s.i, s.j); if (m < this.lahinM) { this.lahinM = m; this.lahin = s; }
      if (s.i === this.mi && s.j === this.mj) return this.valmis(s);
      for (const [a, b, l] of SUUNNAT) {
        const i = s.i + a, j = s.j + b, k = i + ',' + j; let q = this.solmut.get(k); if (!q) this.solmut.set(k, q = { i, j, g: Infinity, ed: null, kiinni: false, h: this.T.height(this.x0 + i * R, this.z0 + j * R) }); if (q.kiinni) continue;
        const jyrk = abs(q.h - s.h) / (l * R), g = s.g + l * (1 + (q.h < 0.5 ? 9 : 0) + (jyrk > 0.55 ? 14 : jyrk * jyrk * 8)); if (g < q.g) { q.g = g; q.ed = s; this.lisaa(q, g + this.arvio(i, j)); }
      }
    }
    return false;
  }
  valmis(s) { const P = []; for (; s; s = s.ed) P.push({ x: this.x0 + s.i * R, z: this.z0 + s.j * R, h: s.h }); P.reverse(); P.push({ x: this.x1, z: this.z1, h: 5 }); this.solmut = this.keko = null; this.pisteet = P; return true; }
}

/** Seita, jolle poro nyt johdattaa, tai null. Tapion ehto on ilmestykset.js:ssä; muut odottavat omia ehtojaan, siihen asti ne aukeavat päivien välein. */
export function vuorossa(I) {
  const g = I.g, s = VUORO.map((id) => g.world.seitas.find((q) => q.god.id === id)).find((q) => q && !q.awake); if (!s || !I.nahty) return null;
  return s.god.id === 'tapio' ? (I.tapio ? s : null) : g.sky.day - I.heratty >= VALI ? s : null;
}

/** Yksi askel johdattamista. q = { a, seita, reitti, i, vaihe }. Palauttaa true, kun poro on poissa. */
export function johda(I, q, dt) {
  const g = I.g, a = q.a, P = g.player, T = g.world.terrain, s = q.seita, dx = P.pos.x - a.pos.x, dz = P.pos.z - a.pos.z, d = hypot(dx, dz), hs = hypot(P.vel.x, P.vel.z);
  const seis = () => { a.state = 'alert'; a.seen = true; a.aw = 1; a.graze = 0; a.tgtSpeed = 0; a.tx = P.pos.x; a.tz = P.pos.z; a.t = 5; };
  q.t += dt; q.f = min(1, max(0, q.f + (q.pois ? -dt / q.pois : dt / 2.5)));
  if (q.pois) { if (q.f <= 0) { if (!q.hyppy) return true; const p = q.hyppy; q.hyppy = null; q.pois = 0; a.pos.set(p.x, T.height(p.x, p.z), p.z); a.speed = 0; a.progX = null; a.facing = atan2(dx, dz); q.jumi = 0; q.odota = true; } return false; }
  if (g.sky.night < 0.6 || g.world.caves?.inside) { q.pois = 4; return false; }
  if (q.saikahti || (d < 7 && P.sprinting && q.f > 0.5 && a.speed < 2)) { I.eiYona = I.yoNro; q.pois = 0.9; a.state = 'walk'; a.leaving = true; a.target = { x: a.pos.x - dx * 9, z: a.pos.z - dz * 9 }; a.tgtSpeed = a.S.flee; return false; }
  if (q.vaihe === 'kutsuu') {   // seisoo ja katsoo, kunnes pelaaja huomaa sen
    seis(); const v = I.osuu(a); if (v && q.f > 0.5) q.nakyi += dt; const r = q.reitti.askel(I.nopea || 260);
    if (r && (q.nakyi > 1.6 || d < 14)) { q.vaihe = 'kulkee'; q.odota = false; q.i = 1; } else if (q.t > 90) q.pois = 4;
    return false;
  }
  if (q.vaihe === 'kulkee') {
    const L = q.reitti.pisteet; if (d > 80) { if ((q.kadoksissa = (q.kadoksissa || 0) + dt) > 12) q.pois = 3; } else q.kadoksissa = 0;
    if (hypot(a.pos.x - s.x, a.pos.z - s.z) < 5) { q.vaihe = 'perilla'; q.t = 0; return false; }
    while (q.i < L.length - 1 && hypot(L[q.i].x - a.pos.x, L[q.i].z - a.pos.z) < R * 0.9) q.i++;
    if (q.odota ? d < 23 : d <= 33) q.odota = false; else q.odota = true;
    if (q.odota) { seis(); q.jumi = 0; return false; }
    const seur = L[q.i]; if (seur.h < 0.45 && q.i < L.length - 1) { let k = q.i; while (k < L.length - 1 && L[k].h < 0.6) k++; q.hyppy = L[k]; q.i = k; q.pois = 1.6; return false; }   // vesi: haihtuu ja odottaa toisella rannalla
    a.state = 'walk'; a.leaving = true; a.seen = false; a.aw = 0; a.graze = 0; const p = L[min(L.length - 1, q.i + 1)], u = p.h < 0.6 ? seur : { x: (seur.x + p.x) / 2, z: (seur.z + p.z) / 2 }; a.target = u;
    a.tgtSpeed = d < 9 ? 7.2 : d < 17 ? max(2.4, min(7, hs + 1.3)) : d < 26 ? max(1.8, hs) : max(1.1, hs * 0.7);
    // jumissa kasvuston tai kivien takana: siirtyy haihtumalla reitin seuraavaan pisteeseen
    q.jm = (q.jm || 0) + dt; if (q.jm > 4) { const m = hypot(a.pos.x - (q.jx ?? 1e9), a.pos.z - (q.jz ?? 1e9)); q.jumi = m < 3 ? q.jumi + 1 : 0; q.jm = 0; q.jx = a.pos.x; q.jz = a.pos.z; if (q.jumi >= 2) { q.i = min(L.length - 2, q.i + 1); const e = L[q.i]; if (e.h > 0.6) { q.hyppy = e; q.pois = 1.2; } } }
    return false;
  }
  if (q.vaihe === 'perilla') { seis(); if (hypot(P.pos.x - s.x, P.pos.z - s.z) < 15) { q.vaihe = 'kiveen'; q.t = 0; I.heraa(s); } return false; }
  // kiveen: astuu kiven viereen ja muuttuu valoksi
  a.state = 'walk'; a.leaving = true; a.seen = false; a.target = { x: s.x, z: s.z }; a.tgtSpeed = 1.2; if (q.t > 1.2) q.f = max(0, 1 - (q.t - 1.2) / 2.6);
  if ((q.pt = (q.pt || 0) - dt) < 0) { q.pt = 0.09; const u = random() * 0.7, k = 0.9; g.particles.emit(a.pos.x + (s.x - a.pos.x) * u, a.pos.y + 0.6 + random() * k, a.pos.z + (s.z - a.pos.z) * u, 3, 0xa8ccff, { speed: 0.5, up: 0.8, grav: 0.3, life: 1.3, spread: 0.5 }); }
  return q.f <= 0;
}
