// Lapio muokkaa maastoa (ohje 562): nosto, lasku ja polku. Muutokset ovat 0,5 m:n ruudukossa lähimaaston verkon pisteissä: korkeusero (m)
// ja paljaus 0-1 (ruoho pois, multa näkyviin). terrain.height palauttaa muokatun korkeuden, joten kaikki seisovat muokatulla maalla.
// Maailma luodaan aina muokkaamattomasta maastosta (world.pohja), jotta puut, kivet ja luolat pysyvät paikoillaan.
import * as THREE from 'three';
import { A as AS, aseta } from './asetukset.js';
import { sisaan, ulos } from './liitos.js';
import { vihjeSana } from './nappaimet.js';
import { column } from './kivet.js';
import { MAA_U } from './materials.js';
import { WATER_LEVEL } from './terrain.js';

const PELTO_VALMIS = 16;   // ruutua: saavutus ensimmäisestä pellosta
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
const KUOKKA_ASETUKSET = [
  ['kuokkaTartu', 'Tartu viereiseen', [[true, 'Päällä'], [false, 'Pois']]],
  ['kuokkaKoko', 'Ruohoalan koko', [['pieni', 'Pieni'], ['keski', 'Keski'], ['iso', 'Iso']]],
];
const KASVU = 4;                               // s, jossa multa peittyy ruohoon
const RAJA = 3, JYRKKA = 1.1, VESI = 0.4;      // suurin muutos (m), suurin nousu metrillä (multa valuu loivemmaksi, joten rinnettä pääsee aina ylös), alin korkeus
const ALA = 13;                                // muutosalueen säde ruutuina (6,5 m): sivellin ja sen ympärille valunut maa
const YLTTO = 1.35, NAKYY = 11;                 // jäljen lähireuna on enintään näin kaukana (m), jotta terä osuu siihen; korkeusviivojen säde
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const avain = (a, b) => a * 65536 + b;

export class Maasto {
  constructor(terrain) {
    this.T = terrain; this.laatat = new Map(); this.haipyy = new Map(); this.muisti = new Map();
    const alku = terrain.height;
    this.pohja = Object.create(terrain); this.pohja.height = (x, z) => alku.call(terrain, x, z); this.pohja.paljas = null;
    terrain.height = (x, z) => { const h = alku.call(terrain, x, z); return this.laatat.size ? h + this.ero(x, z) : h; };
    terrain.paljas = (x, z) => (this.laatat.size ? this.lue(x, z, 1) : 0);
    terrain.paljasVari = (x, z) => (this.laatat.size ? this.lue(x, z, 1, this.haipyy.size > 0) : 0);   // haipyy: ruohottuvan maan vielä näkyvä multa
  }
  laatta(i, j, luo) {
    const k = avain(Math.floor(i / L), Math.floor(j / L)); let q = this.laatat.get(k);
    if (!q && luo) this.laatat.set(k, q = { a: Math.floor(i / L), b: Math.floor(j / L), v: new Float32Array(L * L * 2) });
    return q;
  }
  arvo(i, j, n, h) { if (h) return Math.min(1, this.arvo(i, j, n) + (this.haipyy.get(avain(i, j)) || 0)); const q = this.laatta(i, j); return q ? q.v[((j - q.b * L) * L + i - q.a * L) * 2 + n] : 0; }
  pane(i, j, n, v) { const q = this.laatta(i, j, true); q.v[((j - q.b * L) * L + i - q.a * L) * 2 + n] = v; }
  lue(x, z, n, h) {
    const u = x / G, w = z / G, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j;
    if (!this.laatta(i, j) && !this.laatta(i + 1, j + 1) && !this.laatta(i + 1, j) && !this.laatta(i, j + 1)) return 0;
    return (this.arvo(i, j, n, h) * (1 - a) + this.arvo(i + 1, j, n, h) * a) * (1 - b) + (this.arvo(i, j + 1, n, h) * (1 - a) + this.arvo(i + 1, j + 1, n, h) * a) * b;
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

// Mikä lähtee paljaalta maalta (ohje 567): ruoho, varvut, sienet, risut ja pikkukivet, mutta eivät puut eivätkä pensaat. Kannot nousevat erikseen (raivaa).
const PENSAAT = new Set(['pensas', 'pajupuska', 'kataja']), KANNOT = new Set(['kanto', 'kaatokanto']);
const lahtee = (type, def) => !def.hp && !def.r && !def.marja && !def.float && !def.log && !PENSAAT.has(type);

// Uuden lohkon kasvit ja esineet muokatun maan korkeudelle (world.js genChunk)
export function sovitaLohko(M, TYPES, lists, items) {
  if (!M.laatat.size) return;
  let pois = false;
  for (const type in lists) {
    const def = TYPES[type];
    lists[type] = lists[type].filter((e) => {
      const it = e.item; if (!it || it.onRock) return true;
      if (lahtee(type, def) && M.lue(it.x, it.z, 1) > 0.3) { it.alive = false; pois = true; return false; }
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
  get rivit() { return this.kuokka ? KUOKKA_ASETUKSET : ASETUKSET; }
  get M() { return this.g.world.maasto; }

  // Siveltimen mitat: r = säde, kaanto = ruudukon ja neliön suunta (lähimmän rakennuksen mukaan, muuten pohjoiseen)
  sade(tapa) { if (tapa === 'pelto') return 0.5; if (tapa === 'ruoho') return KOOT[AS.kuokkaKoko] || 1.35; return KOOT[AS.lapioKoko] * (tapa === 'polku' ? POLKU : 1) || 1.35; }
  matka(c, x, z) { const dx = x - c.x, dz = z - c.z; if (!(c.nelio ?? AS.lapioMuoto === 'nelio')) return Math.hypot(dx, dz); const [u, v] = sisaan({ x: c.x, z: c.z, rot: c.rot || 0 }, x, z); return Math.max(Math.abs(u), Math.abs(v)); }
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
    this.rivit.forEach(([k, , V], i) => { if (inp.consume('Digit' + (i + 1))) { aseta(k, V[(V.findIndex((q) => q[0] === AS[k]) + 1) % V.length][0]); this.vanha = null; this.g.sfx.uiSound?.('klikkaus', 0.3); this.nayta(true); } });
  }
  nayta(on) {
    this.ikkuna = on; const el = document.getElementById('rakas'); if (!el) return; el.classList.toggle('hidden', !on); el.classList.toggle('lapio', on); if (!on) return;
    el.innerHTML = `<h3>${this.kuokka ? 'Kuokan' : 'Lapion'} asetukset</h3>${this.rivit.map(([k, nimi, V], i) => `<div class="r"><kbd>${i + 1}</kbd><span>${nimi}</span><span class="a">${V.map(([a, n]) => `<b class="${a === AS[k] ? 'on' : ''}">${n}</b>`).join('')}</span></div>`).join('')}<div class="r"><kbd>${vihjeSana('rakas')}</kbd><span>Sulje</span></div>`;
  }

  // Vihollinen lähellä: lapio on hätäase, ja hiiren napit lyövät ja suojaavat tavalliseen tapaan
  vihollinen() {
    const g = this.g, p = g.player.pos;
    return [g.hiisi, g.wolves, g.maahiset, g.valvottaja, g.pyoveli].some((M) => M.list.some((o) => !o.dead && o.st !== 'mound' && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < 8 && Math.abs(o.pos.y - p.y) < 4));
  }

  update(dt, inp, esine) {
    const g = this.g, p = g.player, kuokka = esine === 'kivikuokka', paalla = kuokka || esine === 'kivilapio'; this.kasva(dt);
    if (paalla && kuokka !== this.kuokka) { this.kuokka = kuokka; this.tapa = null; this.vanha = null; if (this.ikkuna) this.nayta(false); } if (this.keha.parent !== g.scene) g.scene.add(this.keha);
    this.paalla = paalla && !g.world.caves.inside && !p.swimming && p.alive && !this.vihollinen();
    p.maatyo = this.paalla; p.maapyynto = null;
    this.k += ((this.paalla ? 1 : 0) - this.k) * Math.min(1, dt * 7); if (this.k < 0.004) this.k = 0;
    const viivat = AS.korkeusviivat && !this.kuokka ? this.k : 0;
    MAA_U.uKorkeus.value.set(p.pos.x, p.pos.z, NAKYY, viivat); MAA_U.uMatala.value.set(p.pos.x, p.pos.z, viivat ? NAKYY : 6.5, this.k);
    if (!this.paalla) { if (this.ikkuna) this.nayta(false); this.kohta = null; this.este = ''; this.keha.visible = false; return; }
    if (!this.kuokka && inp.consume('Korkeus')) { aseta('korkeusviivat', !AS.korkeusviivat); g.sfx.uiSound?.('naps', 0.3); }
    this.asetukset(inp);
    const t0 = this.tahtaa();
    const nosta = inp.lmb || inp.keys.has('Attack'), laske = inp.rmb || inp.keys.has('Attack2') || inp.keys.has('Block'), polku = inp.keys.has('Polku');
    const tapa = this.kuokka ? (laske ? 'ruoho' : nosta ? 'pelto' : null) : polku ? 'polku' : laske ? 'laske' : nosta ? 'nosta' : null; if (tapa) this.tapa = tapa;
    inp.consume('Attack2'); inp.consume('Polku'); inp.consume('Attack');
    const v = this.vanha, tp = this.tapa || (this.kuokka ? 'pelto' : 'nosta'), c = this.kohta = tp === 'pelto' ? this.tartuPelto(t0) : tp === 'ruoho' ? { ...t0, rot: 0, nelio: false } : this.tartu(t0); this.vt = (this.vt || 0) + dt;   // esteet lasketaan uudestaan vain, kun kohta tai tapa vaihtuu
    if (!v || v.tapa !== tp || Math.hypot(v.x - c.x, v.z - c.z) > 0.06 || v.rot !== c.rot || v.vapaa !== c.vapaa || this.vt > 0.4) { this.este = this.estaa(tp, c); this.vanha = { tapa: tp, ...c }; this.vt = 0; }
    if (tapa && !this.este) p.maapyynto = { tapa, ...c };
    this.piirra(c, this.sade(tp), !!this.este);
    if (tp === 'ruoho' && !tapa) this.este = '';   // ruohon kohdalla ei huomauteta turhaan
  }

  // Kohta maassa katseen suunnassa, jäljen reuna enintään YLTTO metrin päässä pelaajasta
  tahtaa() {
    const g = this.g, T = g.world.terrain, p = g.player.pos, o = g.camera.position; g.camera.getWorldDirection(kd);
    let x = p.x + kd.x * 40, z = p.z + kd.z * 40;
    const t0 = Math.max(0, (p.x - o.x) * kd.x + (p.y + 1.3 - o.y) * kd.y + (p.z - o.z) * kd.z - 0.5);
    for (let t = t0; t < t0 + 14; t += 0.12) { const a = o.x + kd.x * t, b = o.z + kd.z * t; if (o.y + kd.y * t < T.height(a, b)) { x = a; z = b; break; } }
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1, q = Math.min(YLTTO + this.sade(this.tapa || (this.kuokka ? 'pelto' : 'nosta')), Math.max(1.1, d)), l = d < 0.3 ? [Math.sin(g.player.facing), Math.cos(g.player.facing)] : [dx / d, dz / d];
    return { x: p.x + l[0] * q, z: p.z + l[1] * q };
  }

  // Miksi tähän ei voi kaivaa ('' = voi)
  estaa(tapa, c) {
    if (tapa === 'pelto') return this.estaaPelto(c);
    if (tapa === 'ruoho') return this.mullat(c).length || this.g.world.pellot.list.some((p) => this.matka(c, p.x, p.z) < this.sade('ruoho')) ? '' : 'Tässä kasvaa jo ruoho';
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
      if (KANNOT.has(it.type)) continue;   // kanto nousee juurineen
      if (it.r > 0 && muuttuu(it.x, it.z, Math.min(it.r, 1.4) + 0.3)) return def?.rock ? 'Kivi on tiellä' : it.type === 'keko' ? 'Muurahaiskeko on tiellä' : 'Puu on tiellä';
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
    if (tapa === 'pelto') return this.teePelto(c); if (tapa === 'ruoho') return this.teeRuoho(c);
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
    this.raivaa(x, z, r, (it) => muutos.some(([i, j, u, d]) => Math.abs(u - d) > 0.03 && (i * G - it.x) ** 2 + (j * G - it.z) ** 2 < (it.r + 0.1) ** 2));
    W.pellot.poista((p) => this.matka(c, p.x, p.z) < rb + 0.4 || muutos.some(([i, j]) => sisaan(p, i * G, j * G).every((q) => Math.abs(q) < 0.6)));   // lapio tasoittaa vaot
    W.maaMuuttui(x - r - 1, z - r - 1, x + r + 1, z + r + 1); g.grass?.paljasta(x, z, r + 0.5); this.vanha = null;
    const y = W.terrain.height(x, z); g.sfx.lapio(tapa); g.particles.emit(x, y + 0.1, z, polku ? 9 : 15, 0x5a4632, { speed: polku ? 1.5 : 2, up: tapa === 'nosta' ? 1.6 : 2.6, spread: 0.5 });
  }
  // Paljastetulta alalta lähtee kaikki irtain. Risut, kivet, sienet ja kantojen puu menevät reppuun. alta(kanto) = maa muuttui kannon alta.
  raivaa(x, z, r, alta) {
    const g = this.g, W = g.world, M = this.M;
    for (const it of W.nearbyItems(x, z, r)) {
      const def = this.TYPES[it.type]; if (!it.alive || !def || it.onRock) continue; const paljas = M.lue(it.x, it.z, 1) > 0.3;
      if (KANNOT.has(it.type)) {
        if (!paljas && !alta?.(it)) continue;
        if (it.kanto) g.kaato.poistaKanto(it.kanto); else W.removeItem(it);
        g.gain('puu', 1); g.sfx.hajoaa(0.4); g.particles.emit(it.x, it.y + 0.3, it.z, 18, 0x6a4c34, { speed: 2.6, up: 3, spread: 0.5 });
      } else if (paljas && it.mesh && lahtee(it.type, def)) {
        if (def.pick) { W.removeItem(it); g.gain(...def.pick); } else { it.alive = false; it.mesh.setMatrixAt(it.index, NOLLA); it.mesh.instanceMatrix.needsUpdate = true; }
      }
    }
  }

  // ---------- Kuokka (ohje 568): viljelymaa ja ruohon palautus ----------
  // Viljelymaan ruutu tarttuu viereiseen ruutuun tai rakennukseen. Muuten vaot kulkevat katseen suuntaan.
  tartuPelto(c) {
    const g = this.g, vapaa = g.input?.down('Vapaa'), W = g.world, katse = Math.atan2(kd.x, kd.z) * 180 / Math.PI, vapaana = { x: c.x, z: c.z, rot: Math.round(katse / 15) * 15, nelio: true, vapaa };
    if (vapaa || !AS.kuokkaTartu) return vapaana;
    const n = W.pellot.lahin(c.x, c.z, 4);
    if (n) { const [u, v] = sisaan(n, c.x, c.z), [x, z] = ulos(n, Math.round(u), Math.round(v)); return { x, z, rot: n.rot, nelio: true, vapaa }; }
    let b = null, bd = 7; for (const q of g.builds.list) { const d = Math.hypot(q.x - c.x, q.z - c.z); if (d < bd && g.builds.reunat(q.id)[2] >= 0.5) { bd = d; b = q; } }
    if (!b) return vapaana;
    const L = g.builds.reunat(b.id), [u, v] = sisaan(b, c.x, c.z), k = (a, reuna) => { const o = reuna + 0.5; return Math.round(a - o) + o; }, [x, z] = ulos(b, k(u, L[2]), k(v, L[3]));   // ruutujen reunat palan reunojen linjassa
    return { x, z, rot: b.rot + 90 * Math.round((katse - b.rot) / 90), nelio: true, vapaa };
  }
  estaaPelto(c) {
    const g = this.g, W = g.world, T = W.terrain, { x, z } = c, h = T.height(x, z), P = []; for (const u of [-0.45, 0, 0.45]) for (const v of [-0.45, 0, 0.45]) P.push(ulos(c, u, v));
    const H = P.map(([a, b]) => T.height(a, b)), ala = (it, r) => { const [u, v] = sisaan(c, it.x, it.z); return Math.hypot(Math.max(0, Math.abs(u) - 0.5), Math.max(0, Math.abs(v) - 0.5)) < r; };
    if (Math.min(...H) < WATER_LEVEL + 0.02) return 'Vedessä ei voi viljellä';   // kaikki maa kelpaa, märkäkin (ohje 571)
    if (P.some(([a, b]) => W.pellot.kohdassa(a, b, -0.06))) return 'Tämä on jo viljelymaata';
    if (Math.max(...H) - Math.min(...H) > 0.55) return 'Rinne on liian jyrkkä';
    if (W.caves.near(x, z, 5).length) return 'Luolan suu on liian lähellä';
    if (W.crags(x, z, 0.3).some((S) => { const k = column(S, x, z, 0.7); return k && k.h > h - 0.4; })) return 'Kallio on tiellä';
    for (const it of W.nearbyItems(x, z, 5)) {
      const def = this.TYPES[it.type]; if (!def || KANNOT.has(it.type)) continue;
      if (it.type === 'seita') { if (ala(it, 3)) return 'Seidan maata ei kaiveta'; continue; }
      if (it.log) { const o = it.log; for (let t = 0; t <= 1; t += 0.1) if (ala({ x: o.ax + (o.bx - o.ax) * t, z: o.az + (o.bz - o.az) * t }, 0.35)) return 'Maapuu on tiellä'; continue; }
      if (it.r > 0 && ala(it, Math.min(it.r, 1.4) + 0.05)) return def.rock ? 'Kivi on tiellä' : it.type === 'keko' ? 'Muurahaiskeko on tiellä' : 'Puu on tiellä';
      if (def.marja && it.type !== 'lakka' && ala(it, 0.15)) return 'Marjapensas on tiellä';
    }
    for (const f of g.campfires.list) if (Math.abs(f.y - h) < 3 && ala(f, 0.7)) return 'Nuotio on tiellä';
    for (const b of g.builds.list) {
      if (Math.abs(b.x - x) > 6 || Math.abs(b.z - z) > 6 || b.y > h + 1.4 || b.y < h - 4) continue;
      const [ax, az, bx, bz] = g.builds.reunat(b.id); if (P.some(([a, d]) => { const [p, q] = sisaan(b, a, d); return p > ax + 0.02 && p < bx - 0.02 && q > az + 0.02 && q < bz - 0.02; })) return 'Rakennus on tiellä';
    }
    return '';
  }
  // paljas multa pellon ympärillä levenee ja kapenee kohinan mukaan (n)
  teePelto(c) {
    const g = this.g, W = g.world, M = this.M, { x, z, rot } = c; if (this.estaaPelto(c)) return;
    for (let j = Math.ceil((z - 1.2) / G); j <= (z + 1.2) / G; j++) for (let i = Math.ceil((x - 1.2) / G); i <= (x + 1.2) / G; i++) { const n = Math.max(0, W.terrain.nDetail(i * 0.33 + 13, j * 0.33 - 7) + 0.6) * 0.3, p = 1 - ss(0.44 + n, 0.9 + n, this.matka(c, i * G, j * G)); if (p > M.arvo(i, j, 1)) M.pane(i, j, 1, p); this.M.haipyy.delete(avain(i, j)); }
    for (const it of W.nearbyItems(x, z, 2)) if (PENSAAT.has(it.type) && it.alive && sisaan(c, it.x, it.z).every((q) => Math.abs(q) < 0.65)) { W.removeItem(it); if (it.type === 'kataja') g.gain('puu', 1); g.particles.emit(it.x, it.y + 0.5, it.z, 14, 0x5b7a34, { speed: 2, up: 2, spread: 0.5 }); }   // pensas nousee juurineen
    this.raivaa(x, z, 2, (it) => sisaan(c, it.x, it.z).every((q) => Math.abs(q) < 0.5 + it.r)); W.pellot.lisaa({ x, z, rot }); if (W.pellot.list.length >= PELTO_VALMIS) g.ach?.unlock('pelto');
    W.maaMuuttui(x - 2, z - 2, x + 2, z + 2); g.grass?.paljasta(x, z, 1.8); this.vanha = null;
    g.sfx.lapio('pelto'); g.particles.emit(x, W.terrain.height(x, z) + 0.12, z, 16, 0x4e3826, { speed: 1.8, up: 2.2, spread: 0.45 });
  }
  // Mullalla olevat ruudukon pisteet siveltimen alla: [i, j, uusi paljaus, vanha]
  mullat(c, pois = []) {
    const M = this.M, W = this.g.world, R = this.sade('ruoho'), out = [];
    for (let j = Math.ceil((c.z - R - 1.5) / G); j <= (c.z + R + 1.5) / G; j++) for (let i = Math.ceil((c.x - R - 1.5) / G); i <= (c.x + R + 1.5) / G; i++) {
      const v = M.arvo(i, j, 1); if (v < 0.02) continue; const x = i * G, z = j * G, w = Math.max(1 - ss(R * 0.75, R + 0.15, this.matka(c, x, z)), pois.some((p) => sisaan(p, x, z).every((q) => Math.abs(q) < 0.95)) ? 1 : 0);
      if (w < 0.1 || W.pellot.list.some((p) => !pois.includes(p) && Math.abs(p.x - x) < 1.5 && Math.abs(p.z - z) < 1.5 && this.matka(c, p.x, p.z) >= R && sisaan(p, x, z).every((q) => Math.abs(q) < 0.8))) continue;   // viereinen pelto pysyy mullalla
      const u = v * (1 - w); out.push([i, j, u < 0.12 ? 0 : u, v]);
    }
    return out.some((q) => q[3] - q[2] > 0.1) ? out : [];
  }
  teeRuoho(c) {
    const g = this.g, W = g.world, M = this.M, R = this.sade('ruoho'), { x, z } = c, pois = W.pellot.poista((p) => this.matka(c, p.x, p.z) < R), L = this.mullat(c, pois), r = R + 1.6; this.vanha = null;
    if (!L.length && !pois.length) return;
    for (const [i, j, u] of L) M.pane(i, j, 1, u);
    (this.kasvavat ||= []).push({ L, t: 0, n: 0, box: [x - r, z - r, x + r, z + r] }); for (const [i, j, u, v] of L) M.haipyy.set(avain(i, j), v - u);
    g.grass?.kasvata(x, z, r);
    g.sfx.lapio('polku'); g.particles.emit(x, W.terrain.height(x, z) + 0.1, z, 14, 0x5a4632, { speed: 1.6, up: 1.4, spread: R * 0.6 }); g.particles.emit(x, W.terrain.height(x, z) + 0.2, z, 8, 0x8fae4a, { speed: 1.2, up: 1.6, spread: R * 0.6 });
  }
  // Multa peittyy ruohoon vähitellen: tieto on heti valmis, vain väri seuraa perässä
  kasva(dt) {
    const K = this.kasvavat; if (!K?.length) return; const M = this.M;
    for (const k of K) {
      k.t += dt; const n = Math.min(16, Math.floor(k.t / KASVU * 16)); if (n === k.n) continue; k.n = n;
      for (const [i, j, u, v] of k.L) { const a = avain(i, j); if (M.haipyy.has(a)) { const q = (v - u) * (1 - ss(0, 1, n / 16)); if (q > 0.004 && n < 16) M.haipyy.set(a, q); else M.haipyy.delete(a); } }
      this.g.world.maaMuuttui(...k.box);
    }
    this.kasvavat = K.filter((k) => k.n < 16);
  }

  siirra(it, d) {
    if (!d) return; it.y += d;
    it.mesh.getMatrixAt(it.index, m4); m4.elements[13] += d; it.mesh.setMatrixAt(it.index, m4); it.mesh.instanceMatrix.needsUpdate = true;
    if (it.marja) { it.marja.m.elements[13] += d; if (!it.tyhja) { it.marja.mesh.setMatrixAt(it.marja.i, it.marja.m); it.marja.mesh.instanceMatrix.needsUpdate = true; } }
  }

  piirra(c, r, huono) {
    const T = this.g.world.terrain, a = this.keha.geometry.attributes.position, n = a.count / 2;
    for (let i = 0; i < n; i++) { const w = i / (n - 1) * Math.PI * 2, m = c.tapa === 'pelto' || (this.kuokka && c.nelio) ? (Math.sin(w) ** 6 + Math.cos(w) ** 6) ** (-1 / 6) : (c.nelio ?? AS.lapioMuoto === 'nelio') ? 1 / Math.max(Math.abs(Math.sin(w)), Math.abs(Math.cos(w))) : 1, s = Math.sin(w) * m, k = Math.cos(w) * m; for (const [q, e] of [[0, -0.022], [1, 0.022]]) { const [x, z] = ulos({ x: c.x, z: c.z, rot: c.rot || 0 }, s * (r + e), k * (r + e)); a.setXYZ(i * 2 + q, x, T.height(x, z) + 0.13, z); } }
    a.needsUpdate = true; this.keha.visible = true; this.keha.material.color.setHex(huono ? 0xb8452e : 0xe8dfc6); this.keha.material.opacity = 0.75 * this.k;
  }

  vihjeet(vihje) { return this.kuokka ? [['Käännä viljelymaaksi', vihje('lyo')], ['Kasvata ruohoa', vihje('suojaa')], ['Asetukset', vihje('rakas')]] : [['Nosta maata', vihje('lyo')], ['Laske maata', vihje('suojaa')], ['Tee polkua', vihje('polku')], [AS.korkeusviivat ? 'Piilota korkeusviivat' : 'Näytä korkeusviivat', vihje('korkeus')], ['Asetukset', vihje('rakas')]]; }
}
