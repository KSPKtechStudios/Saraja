// Lapio muokkaa maastoa (ohje 562): nosto, lasku ja polku. Muutokset ovat 0,5 m:n ruudukossa lähimaaston verkon pisteissä: korkeusero (m)
// ja paljaus 0-1 (ruoho pois, multa näkyviin). terrain.height palauttaa muokatun korkeuden, joten kaikki seisovat muokatulla maalla.
// Maailma luodaan aina muokkaamattomasta maastosta (world.pohja), jotta puut, kivet ja luolat pysyvät paikoillaan.
import * as THREE from 'three';
import { A as AS, aseta } from './asetukset.js';
import { sisaan, ulos } from './liitos.js';
import { vihjeSana } from './nappaimet.js';
import { column } from './kivet.js';
import { MAA_U } from './materials.js';

const G = 0.5, L = 32;                         // ruudun koko (m), laatan sivu ruutuina
const VIIVA = 0.25;                            // korkeusviivojen väli (m)
const KOOT = { pieni: 0.85, keski: 1.35, iso: 2 }, POLKU = 0.7;   // siveltimen säde (m), polku on kapeampi
const RUUDUT = { pois: 0, puoli: 0.5, metri: 1 }, ASKELET = [10, 25, 50];
// asetukset pienessä ikkunassa (ohje 563): [avain, nimi, vaihtoehdot]
const ASETUKSET = [
  ['lapioTaso', 'Tartu tasoihin', [[true, 'Päällä'], [false, 'Pois']]],
  ['lapioRuutu', 'Tartu ruudukkoon', [['pois', 'Pois'], ['puoli', '0,5 m'], ['metri', '1 m']]],
  ['lapioMuoto', 'Jäljen muoto', [['pyorea', 'Pyöreä'], ['nelio', 'Neliö']]],
  ['lapioKoko', 'Jäljen koko', [['pieni', 'Pieni'], ['keski', 'Keski'], ['iso', 'Iso']]],
  ['lapioAskel', 'Iskun korkeus', ASKELET.map((a) => [a, a + ' cm'])],
];
const RAJA = 3, JYRKKA = 1.1, VESI = 0.4;      // suurin muutos (m), suurin nousu metrillä (multa valuu loivemmaksi, joten rinnettä pääsee aina ylös), alin korkeus
const ALA = 13;                                // muutosalueen säde ruutuina (6,5 m): sivellin ja sen ympärille valunut maa
const YLTTO = 3.2, NAKYY = 11;                 // kuinka kauas lapio yltää, korkeusviivojen säde
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const avain = (a, b) => a * 65536 + b;

export class Maasto {
  constructor(terrain) {
    this.T = terrain; this.laatat = new Map(); this.muisti = new Map();
    const alku = terrain.height;
    this.pohja = Object.create(terrain); this.pohja.height = (x, z) => alku.call(terrain, x, z); this.pohja.paljas = null;
    terrain.height = (x, z) => { const h = alku.call(terrain, x, z); return this.laatat.size ? h + this.ero(x, z) : h; };
    terrain.paljas = (x, z) => (this.laatat.size ? this.lue(x, z, 1) : 0);
  }
  laatta(i, j, luo) {
    const k = avain(Math.floor(i / L), Math.floor(j / L)); let q = this.laatat.get(k);
    if (!q && luo) this.laatat.set(k, q = { a: Math.floor(i / L), b: Math.floor(j / L), v: new Float32Array(L * L * 2) });
    return q;
  }
  arvo(i, j, n) { const q = this.laatta(i, j); return q ? q.v[((j - q.b * L) * L + i - q.a * L) * 2 + n] : 0; }
  pane(i, j, n, v) { const q = this.laatta(i, j, true); q.v[((j - q.b * L) * L + i - q.a * L) * 2 + n] = v; }
  lue(x, z, n) {
    const u = x / G, w = z / G, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j;
    if (!this.laatta(i, j) && !this.laatta(i + 1, j + 1) && !this.laatta(i + 1, j) && !this.laatta(i, j + 1)) return 0;
    return (this.arvo(i, j, n) * (1 - a) + this.arvo(i + 1, j, n) * a) * (1 - b) + (this.arvo(i, j + 1, n) * (1 - a) + this.arvo(i + 1, j + 1, n) * a) * b;
  }
  ero(x, z) { return this.lue(x, z, 0); }
  alku(i, j) { const k = avain(i, j); let h = this.muisti.get(k); if (h === undefined) { if (this.muisti.size > 20000) this.muisti.clear(); this.muisti.set(k, h = this.pohja.height(i * G, j * G)); } return h; }

  // tallennus: laatta kerrallaan [a, b, ruutu, ero senteissä, paljaus prosentteina, ruutu, ...]
  toJSON() {
    const out = [];
    for (const q of this.laatat.values()) { const r = [q.a, q.b]; for (let n = 0; n < L * L; n++) { const e = Math.round(q.v[n * 2] * 100), p = Math.round(q.v[n * 2 + 1] * 100); if (e || p) r.push(n, e, p); } if (r.length > 2) out.push(r); }
    return out.length ? out : undefined;
  }
  load(d) { for (const r of Array.isArray(d) ? d : []) { const q = this.laatta(r[0] * L, r[1] * L, true); for (let n = 2; n + 2 < r.length; n += 3) { q.v[r[n] * 2] = r[n + 1] / 100; q.v[r[n] * 2 + 1] = r[n + 2] / 100; } } }
}

// Kasvi, joka lähtee paljaalta maalta: ei kaadettava, poimittava eikä kiinteä
const lahtee = (def) => !def.hp && !def.r && !def.pick && !def.marja && !def.float && !def.log;

// Uuden lohkon kasvit ja esineet muokatun maan korkeudelle (world.js genChunk)
export function sovitaLohko(M, TYPES, lists, items) {
  if (!M.laatat.size) return;
  let pois = false;
  for (const type in lists) {
    const def = TYPES[type];
    lists[type] = lists[type].filter((e) => {
      const it = e.item; if (!it || it.onRock) return true;
      if (lahtee(def) && M.lue(it.x, it.z, 1) > 0.3) { it.alive = false; pois = true; return false; }
      const d = def.float ? 0 : M.ero(it.x, it.z); if (d) { e.m.elements[13] += d; it.y += d; if (it.cyl) it.cyl.top += d; if (it.log) { it.log.ay += d; it.log.by += d; } }
      return true;
    });
    if (!lists[type].length) delete lists[type];
  }
  if (pois) for (let i = items.length - 1; i >= 0; i--) if (!items[i].alive) items.splice(i, 1);
}

const m4 = new THREE.Matrix4(), NOLLA = new THREE.Matrix4().makeScale(0, 0, 0), kd = new THREE.Vector3();

// Lapio kädessä: kohta, este, isku ja näkymä
export class Lapiotyo {
  constructor(game, TYPES) {
    this.g = game; this.TYPES = TYPES; this.k = 0; this.este = ''; this.kohta = null; this.pyynto = null;
    // siveltimen kehä maan pinnassa: jää hahmon taakse, ja ruoho on sen kohdalla matala
    const n = 56, pos = new Float32Array((n + 1) * 6), idx = []; for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
    this.keha = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.keha.frustumCulled = false; this.keha.renderOrder = 6; this.keha.visible = false;
  }
  get M() { return this.g.world.maasto; }

  // Siveltimen mitat: r = säde, kaanto = ruudukon ja neliön suunta (lähimmän rakennuksen mukaan, muuten pohjoiseen)
  sade(tapa) { return KOOT[AS.lapioKoko] * (tapa === 'polku' ? POLKU : 1) || 1.35; }
  matka(c, x, z) { const dx = x - c.x, dz = z - c.z; if (AS.lapioMuoto !== 'nelio') return Math.hypot(dx, dz); const [u, v] = sisaan({ x: c.x, z: c.z, rot: c.rot || 0 }, x, z); return Math.max(Math.abs(u), Math.abs(v)); }
  // Tarttuminen ruudukkoon: rakennuksen lähellä ruudukko lähtee sen palasta ja on samassa suunnassa
  tartu(c) {
    const g = this.g, vapaa = g.input?.down('Vapaa'); let b = null, bd = 9;
    if (AS.lapioRuutu !== 'pois' || AS.lapioMuoto === 'nelio') for (const q of g.builds.list) { const d = Math.hypot(q.x - c.x, q.z - c.z); if (d < bd && g.builds.reunat(q.id)[2] >= 0.5) { bd = d; b = q; } }
    const S = b ? { x: b.x, z: b.z, rot: b.rot } : { x: 0, z: 0, rot: 0 }, r = vapaa ? 0 : RUUDUT[AS.lapioRuutu];
    let [u, v] = sisaan(S, c.x, c.z); if (r) { u = Math.round(u / r) * r; v = Math.round(v / r) * r; }
    const [x, z] = ulos(S, u, v); return { x, z, rot: S.rot, vapaa };
  }
  asetukset(inp) {
    if (inp.consume('Rakas')) this.nayta(!this.ikkuna);
    if (!this.ikkuna) return;
    if (inp.consume('Escape')) return this.nayta(false);
    ASETUKSET.forEach(([k, , V], i) => { if (inp.consume('Digit' + (i + 1))) { aseta(k, V[(V.findIndex((q) => q[0] === AS[k]) + 1) % V.length][0]); this.vanha = null; this.g.sfx.uiSound?.('klikkaus', 0.3); this.nayta(true); } });
  }
  nayta(on) {
    this.ikkuna = on; const el = document.getElementById('rakas'); if (!el) return; el.classList.toggle('hidden', !on); el.classList.toggle('lapio', on); if (!on) return;
    el.innerHTML = `<h3>Lapion asetukset</h3>${ASETUKSET.map(([k, nimi, V], i) => `<div class="r"><kbd>${i + 1}</kbd><span>${nimi}</span><span class="a">${V.map(([a, n]) => `<b class="${a === AS[k] ? 'on' : ''}">${n}</b>`).join('')}</span></div>`).join('')}<div class="r"><kbd>${vihjeSana('rakas')}</kbd><span>Sulje</span></div>`;
  }

  // Vihollinen lähellä: lapio on hätäase, ja hiiren napit lyövät ja suojaavat tavalliseen tapaan
  vihollinen() {
    const g = this.g, p = g.player.pos;
    return [g.hiisi, g.wolves, g.maahiset, g.valvottaja].some((M) => M.list.some((o) => !o.dead && o.st !== 'mound' && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < 8 && Math.abs(o.pos.y - p.y) < 4));
  }

  update(dt, inp, paalla) {
    const g = this.g, p = g.player; if (this.keha.parent !== g.scene) g.scene.add(this.keha);
    this.paalla = paalla && !g.world.caves.inside && !p.swimming && p.alive && !this.vihollinen();
    p.maatyo = this.paalla; p.maapyynto = null;
    this.k += ((this.paalla ? 1 : 0) - this.k) * Math.min(1, dt * 7); if (this.k < 0.004) this.k = 0;
    const viivat = AS.korkeusviivat ? this.k : 0;
    MAA_U.uKorkeus.value.set(p.pos.x, p.pos.z, NAKYY, viivat); MAA_U.uMatala.value.set(p.pos.x, p.pos.z, AS.korkeusviivat ? NAKYY : 6.5, this.k);
    if (!this.paalla) { if (this.ikkuna) this.nayta(false); this.kohta = null; this.este = ''; this.keha.visible = false; return; }
    if (inp.consume('Korkeus')) { aseta('korkeusviivat', !AS.korkeusviivat); g.sfx.uiSound?.('naps', 0.3); }
    this.asetukset(inp);
    const c = this.kohta = this.tartu(this.tahtaa());
    const nosta = inp.lmb || inp.keys.has('Attack'), laske = inp.rmb || inp.keys.has('Attack2') || inp.keys.has('Block'), polku = inp.keys.has('Polku');
    const tapa = polku ? 'polku' : laske ? 'laske' : nosta ? 'nosta' : null; if (tapa) this.tapa = tapa;
    inp.consume('Attack2'); inp.consume('Polku'); inp.consume('Attack');
    const v = this.vanha, tp = this.tapa || 'nosta'; this.vt = (this.vt || 0) + dt;   // esteet lasketaan uudestaan vain, kun kohta tai tapa vaihtuu
    if (!v || v.tapa !== tp || Math.hypot(v.x - c.x, v.z - c.z) > 0.06 || v.rot !== c.rot || v.vapaa !== c.vapaa || this.vt > 0.4) { this.este = this.estaa(tp, c); this.vanha = { tapa: tp, ...c }; this.vt = 0; }
    if (tapa && !this.este) p.maapyynto = { tapa, ...c };
    this.piirra(c, this.sade(tp), !!this.este);
  }

  // Kohta maassa katseen suunnassa, enintään YLTTO metrin päässä pelaajasta
  tahtaa() {
    const g = this.g, T = g.world.terrain, p = g.player.pos, o = g.camera.position; g.camera.getWorldDirection(kd);
    let x = p.x + kd.x * 40, z = p.z + kd.z * 40;
    const t0 = Math.max(0, (p.x - o.x) * kd.x + (p.y + 1.3 - o.y) * kd.y + (p.z - o.z) * kd.z - 0.5);
    for (let t = t0; t < t0 + 14; t += 0.12) { const a = o.x + kd.x * t, b = o.z + kd.z * t; if (o.y + kd.y * t < T.height(a, b)) { x = a; z = b; break; } }
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1, q = Math.min(YLTTO, Math.max(1.1, d)), l = d < 0.3 ? [Math.sin(g.player.facing), Math.cos(g.player.facing)] : [dx / d, dz / d];
    return { x: p.x + l[0] * q, z: p.z + l[1] * q };
  }

  // Miksi tähän ei voi kaivaa ('' = voi)
  estaa(tapa, c) {
    const { x, z } = c, R = this.sade(tapa), g = this.g, W = g.world, T = W.terrain, h = T.height(x, z), polku = tapa === 'polku';
    if (h < VESI) return 'Maa on liian märkää';
    if (W.caves.near(x, z, polku ? 5 : 9).length) return 'Luolan suu on liian lähellä';
    if (!polku && W.caves.near(x, z, 130).some((c) => { const s = c.sample(x, z); return s && s.t > -1 && s.c > h - RAJA - 1.5; })) return 'Alla on luola';
    if (W.crags(x, z, 0.3).some((S) => { const c = column(S, x, z, polku ? 0.2 : R * 0.8); return c && c.h > h - 0.4; })) return 'Kallio on tiellä';
    if (polku) return '';
    const Q = this.lasketaan(tapa, c); if (Q.este) return Q.este;
    const muuttuu = (ax, az, r) => Q.muutos.some(([i, j, u, d]) => Math.abs(u - d) > 0.03 && (i * G - ax) ** 2 + (j * G - az) ** 2 < r * r);
    for (const it of W.nearbyItems(x, z, 7)) {
      const def = this.TYPES[it.type];
      if (it.type === 'seita') { if (muuttuu(it.x, it.z, 3)) return 'Seidan maata ei kaiveta'; continue; }
      if (it.log) { const o = it.log; for (let t = 0; t <= 1; t += 0.125) if (muuttuu(o.ax + (o.bx - o.ax) * t, o.az + (o.bz - o.az) * t, 0.55)) return 'Maapuu on tiellä'; continue; }
      if (it.r > 0 && muuttuu(it.x, it.z, Math.min(it.r, 1.4) + 0.3)) return def?.rock ? 'Kivi on tiellä' : it.type === 'kanto' || it.type === 'kaatokanto' ? 'Kanto on tiellä' : it.type === 'keko' ? 'Muurahaiskeko on tiellä' : 'Puu on tiellä';
    }
    for (const f of g.campfires.list) if (Math.abs(f.y - h) < 3 && muuttuu(f.x, f.z, 1)) return 'Nuotio on tiellä';
    for (const b of g.builds.list) {
      if (Math.abs(b.x - x) > 10 || Math.abs(b.z - z) > 10 || b.y > h + 3.5 || b.y < h - 5) continue;
      const [ax, az, bx, bz] = g.builds.reunat(b.id), e = 0.35;
      if (Q.muutos.some(([i, j, u, d]) => { if (Math.abs(u - d) < 0.03 || b.y > Math.max(this.M.alku(i, j) + u, this.M.alku(i, j) + d) + 0.6) return false; const [p, q] = sisaan(b, i * G, j * G); return p > ax - e && p < bx + e && q > az - e && q < bz + e; })) return 'Rakennus on tiellä';
    }
    return '';
  }

  // Maa nousee ja laskee tasoille, jotka ovat korkeusviivojen puolivälissä (tai iskun korkeuden välein), joten vierekkäisistä iskuista tulee tasainen pinta
  taso(h, s, as) { const o = VIIVA / 2, q = (h - o) / as; return (s > 0 ? Math.floor(q + 1.4) : Math.ceil(q - 1.4)) * as + o; }

  // Uudet korkeudet siveltimen alla ja ympärillä: { muutos: [i, j, uusi ero, vanha ero], este }. Liian jyrkkä reuna valuu loivemmaksi.
  lasketaan(tapa, c) {
    const { x, z } = c, R = this.sade(tapa), as = AS.lapioAskel / 100, M = this.M, nosta = tapa === 'nosta', s = nosta ? 1 : -1, taso = AS.lapioTaso && !c.vapaa ? this.taso(M.T.height(x, z), s, as) : null, ci = Math.round(x / G), cj = Math.round(z / G), W = ALA * 2 + 1, N = W * W, B = new Float32Array(N), V = new Float32Array(N), H = new Float32Array(N), jono = [];
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const n = j * W + i, a = ci + i - ALA, b = cj + j - ALA, d = M.arvo(a, b, 0), w = 1 - ss(R * 0.52, R, this.matka(c, a * G, b * G)); B[n] = M.alku(a, b); V[n] = H[n] = B[n] + d;
      if (w > 0) { let u = d + s * w * (taso === null ? as : Math.min(as * 1.4, Math.max(0, (taso - V[n]) * s))); if (Math.abs(u) > RAJA && Math.abs(u) > Math.abs(d)) u = Math.sign(u) * Math.max(RAJA, Math.abs(d)); if (s < 0 && B[n] + u < VESI) u = Math.min(d, VESI - B[n]); H[n] = B[n] + u; if (Math.abs(u - d) > 0.004) jono.push(n); }
    }
    if (!jono.some((n) => Math.abs(H[n] - V[n]) > Math.min(0.05, as * 0.3))) return { este: nosta ? 'Korkeammalle ei voi kasata' : V[ALA * W + ALA] < VESI + 0.1 ? 'Vesi tulee vastaan' : 'Syvemmälle ei voi kaivaa' };
    for (let k = 0; k < jono.length && k < 6000; k++) {
      const n = jono[k], i = n % W, j = (n - i) / W;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        if (!a && !b || i + a < 0 || i + a >= W || j + b < 0 || j + b >= W) continue;
        const m = n + b * W + a, e = Math.max(JYRKKA * G * (a && b ? 1.414 : 1), nosta ? V[n] - V[m] : V[m] - V[n]);   // luonnostaan jyrkempi rinne saa pysyä
        if (nosta ? H[m] < H[n] - e - 0.002 : H[m] > H[n] + e + 0.002) { H[m] = nosta ? H[n] - e : Math.max(H[n] + e, Math.min(VESI, V[m])); jono.push(m); }
      }
    }
    const muutos = [];
    for (let n = 0; n < N; n++) if (Math.abs(H[n] - V[n]) > 0.003) {
      const i = n % W, j = (n - i) / W; if (!i || !j || i === W - 1 || j === W - 1) return { este: nosta ? 'Korkeammalle ei voi kasata' : 'Syvemmälle ei voi kaivaa' };
      muutos.push([ci + i - ALA, cj + j - ALA, H[n] - B[n], V[n] - B[n]]);
    }
    return { muutos };
  }

  // Lapio osui maahan (main.js resolveSwing)
  tee(c) {
    const { tapa, x, z } = c;
    const g = this.g, W = g.world, M = this.M; if (this.estaa(tapa, c)) return;
    const polku = tapa === 'polku', rb = this.sade(tapa) + 0.2, rk = rb * (AS.lapioMuoto === 'nelio' ? 1.45 : 1), muutos = polku ? [] : this.lasketaan(tapa, c).muutos;
    let r = rk + 0.8; for (const [i, j] of muutos) r = Math.max(r, Math.hypot(i * G - x, j * G - z) + 0.75);
    // ennen muutosta: pienet esineet, jotka nousevat tai laskevat maan mukana
    const mukana = polku ? [] : W.nearbyItems(x, z, r).filter((it) => it.mesh && !it.r && !it.log && !it.onRock).map((it) => [it, M.ero(it.x, it.z)]);
    const tavarat = polku ? [] : g.drops.list.filter((d) => !d.vel && Math.hypot(d.pos.x - x, d.pos.z - z) < r).map((d) => [d, M.ero(d.pos.x, d.pos.z)]);
    for (const [i, j, u, d] of muutos) { M.pane(i, j, 0, u); const p = ss(0.03, 0.12, Math.abs(u - d)); if (p > M.arvo(i, j, 1)) M.pane(i, j, 1, p); }
    for (let j = Math.ceil((z - rk - 0.3) / G); j <= (z + rk + 0.3) / G; j++) for (let i = Math.ceil((x - rk - 0.3) / G); i <= (x + rk + 0.3) / G; i++) { const p = 1 - ss(rb - 0.35, rb + 0.25, this.matka(c, i * G, j * G)); if (p > M.arvo(i, j, 1)) M.pane(i, j, 1, p); }
    for (const [it, e] of mukana) this.siirra(it, M.ero(it.x, it.z) - e);
    for (const [d, e] of tavarat) { const q = M.ero(d.pos.x, d.pos.z) - e; d.pos.y += q; d.g.position.y += q; }
    for (const it of W.nearbyItems(x, z, r)) if (it.mesh && it.alive && lahtee(this.TYPES[it.type] || { hp: 1 }) && M.lue(it.x, it.z, 1) > 0.3) { it.alive = false; it.mesh.setMatrixAt(it.index, NOLLA); it.mesh.instanceMatrix.needsUpdate = true; }
    W.maaMuuttui(x - r - 1, z - r - 1, x + r + 1, z + r + 1); g.grass?.paljasta(x, z, r + 0.5); this.vanha = null;
    const y = W.terrain.height(x, z); g.sfx.lapio(tapa); g.particles.emit(x, y + 0.1, z, polku ? 9 : 15, 0x5a4632, { speed: polku ? 1.5 : 2, up: tapa === 'nosta' ? 1.6 : 2.6, spread: 0.5 });
  }
  siirra(it, d) {
    if (!d) return; it.y += d;
    it.mesh.getMatrixAt(it.index, m4); m4.elements[13] += d; it.mesh.setMatrixAt(it.index, m4); it.mesh.instanceMatrix.needsUpdate = true;
    if (it.marja) { it.marja.m.elements[13] += d; if (!it.tyhja) { it.marja.mesh.setMatrixAt(it.marja.i, it.marja.m); it.marja.mesh.instanceMatrix.needsUpdate = true; } }
  }

  piirra(c, r, huono) {
    const T = this.g.world.terrain, a = this.keha.geometry.attributes.position, n = a.count / 2;
    for (let i = 0; i < n; i++) { const w = i / (n - 1) * Math.PI * 2, m = AS.lapioMuoto === 'nelio' ? 1 / Math.max(Math.abs(Math.sin(w)), Math.abs(Math.cos(w))) : 1, s = Math.sin(w) * m, k = Math.cos(w) * m; for (const [q, e] of [[0, -0.022], [1, 0.022]]) { const [x, z] = ulos({ x: c.x, z: c.z, rot: c.rot || 0 }, s * (r + e), k * (r + e)); a.setXYZ(i * 2 + q, x, T.height(x, z) + 0.13, z); } }
    a.needsUpdate = true; this.keha.visible = true; this.keha.material.color.setHex(huono ? 0xb8452e : 0xe8dfc6); this.keha.material.opacity = 0.75 * this.k;
  }

  vihjeet(vihje) { return [['Nosta maata', vihje('lyo')], ['Laske maata', vihje('suojaa')], ['Tee polkua', vihje('polku')], [AS.korkeusviivat ? 'Piilota korkeusviivat' : 'Näytä korkeusviivat', vihje('korkeus')], ['Asetukset', vihje('rakas')]]; }
}
