// Esineen tarkastelu (ohje 484): osoita esinettä missä tahansa ikkunassa (reppu, arkku, valmistus, löydöt, rakennusvalikko) ja paina
// Tarkastele (oletus T). Malli on keskellä isona ja sitä voi pyöritellä joka suuntaan, vasemmalla ovat kuvaus, käyttö ja toiminnot,
// oikealla kaikki luvut. Ikkuna tulee muiden päälle, ja Esc palaa siihen, mistä tultiin.
//
// Osoitettava elementti saa funktion _esine (tarkasteltava), joka palauttaa viitteen: { i } repun tai arkun ruutu, { r } resepti,
// { k, f } pelkkä esine tai { pala } rakennuspala. null = ei löydetty vielä. Uusi ikkuna tarvitsee vain tämän merkinnän.
//
// Mallilla on oma pieni piirtäjä, joka luodaan ensimmäisellä avauksella ja pyörii vain ikkunan ollessa auki.
import * as THREE from 'three';
import { ITEMS, RECIPES, WEAPONS, INV_N, HOTBAR_N, ANY_WOOD, itemStats, itemInfo, vkey } from './inventory.js';
import { TYOKALUT } from './tyokalut.js';
import { FOODS, COOKS, FOOD_MAX, foodTime } from './food.js';
import { LEFT_ITEMS, KILVET, TWO_HANDED } from './kilpi.js';
import { FIRE_WOOD } from './campfires.js';
import { PIECES, WOOD } from './building.js';
import { PUUN_KESTO } from './laho.js';
import { palaTuttu } from './avaus.js';
import { palanSpeksit, palanLaji, palanMitat } from './buildui.js';
import { itemModel, itemIcon, ASENTO } from './itemicons.js';
import { installSkin, onSkin, fitUnit, skinVars, dprOf, paneeli, nappi, keyRow, keyCap, pixIcon, LINJA, REUNUS } from './uiskin.js';
import { linjaan } from './menu.js';
import { rivi } from './valikko/rivi.js';
import { vihje } from './nappaimet.js';
import { MENU_VOL } from './audio.js';

const PW = 113, YLA = 32 + REUNUS, ALA = 14 + REUNUS;      // paneelien leveys ja etäisyys ruudun ylä- ja alareunasta (yksikköä, sama kuin repussa)
const AVAIN = 4, HEMI = 1.8, YLHAALTA = 0.44;                          // päävalon voimakkuus; rakennuspalaa katsotaan ylhäältä näin paljon (rad)
const FOV = 26, ALKU = 0.55, OMA = 0.5;                    // kameran kulma, avausliikkeen kesto (s) ja oma pyörintä (rad/s)
const pil = (n, d = 1) => n.toFixed(d).replace('.', ',');
const aika = (s) => (s >= 60 ? `${Math.floor(s / 60)} min${s % 60 >= 1 ? ` ${Math.floor(s % 60)} s` : ''}` : `${Math.ceil(s)} s`);
const pieni = (s) => s[0].toLowerCase() + s.slice(1);

export class Tutki {
  constructor(game) {
    installSkin();
    this.g = game; this.auki = false; this.sc = 0; this.ed = []; this.mallit = new Map(); this.kuvat = {}; this.mx = this.my = -1;
    const root = this.root = document.createElement('div'); root.id = 'tutki'; root.className = 'ui vp hidden';
    root.innerHTML = `<canvas class="nayttamo"></canvas>
      <div class="otsake"><h2></h2><p class="kd"></p></div>
      <div class="osa vas"><div class="runko vieri"></div><div class="toimet"></div></div>
      <div class="osa oik"><div class="runko vieri"></div></div>
      <div class="ali"></div><div class="keys"></div>`;
    document.body.appendChild(root);
    const $ = (q) => root.querySelector(q);
    this.cv = $('.nayttamo'); this.nm = $('h2'); this.kd = $('.otsake .kd'); this.vas = $('.vas'); this.oik = $('.oik'); this.toimet = $('.toimet'); this.keys = $('.keys');
    this.sulkija = rivi('Takaisin', { aja: () => this.takaisin(), vaihtui: (v) => v && this.snd('naps') }); $('.ali').append(this.sulkija);
    this.sulkija.insertAdjacentHTML('beforeend', `<span class="nappain">${keyCap('Esc')}</span>`);
    addEventListener('pointermove', (e) => { this.mx = e.clientX; this.my = e.clientY; if (this.auki) this.kaanna(e); }, true);
    addEventListener('pointerdown', (e) => { this.mx = e.clientX; this.my = e.clientY; }, true);
    addEventListener('pointerup', () => { this.ote = null; root.classList.remove('grab'); });
    addEventListener('pointercancel', () => { this.ote = null; root.classList.remove('grab'); });
    this.cv.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); this.ote = { x: e.clientX, y: e.clientY, id: e.pointerId, t: performance.now() }; this.vx = this.vy = 0; this.oma = false; this.palaa = false; root.classList.add('grab'); });
    this.cv.addEventListener('dblclick', () => { this.palaa = true; this.zoomT = 1; this.vx = this.vy = 0; });
    root.addEventListener('wheel', (e) => { if (e.target.closest('.vieri')?.scrollHeight > e.target.closest('.vieri')?.clientHeight) return; e.preventDefault(); this.zoomT = Math.max(0.6, Math.min(2.8, this.zoomT * Math.exp(-Math.sign(e.deltaY) * 0.14))); }, { passive: false });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('resize', () => { if (this.auki) this.asettele(true); }); onSkin(() => { this.sc = 0; if (this.auki) this.asettele(true); });
  }
  snd(nimi) {
    const t = performance.now(); if (nimi === 'naps') { if (t - (this.viimeNaps || 0) < 90) return; this.viimeNaps = t; }
    this.g.sfx.uiSound(nimi, nimi === 'naps' ? MENU_VOL.hover : MENU_VOL.press);
  }

  // ---------- avaaminen ----------
  // osoittimen alla oleva esine (mikä tahansa ikkuna)
  osoitettu() {
    const iu = this.g.ui.invui; if (iu.drag || iu.hand || this.mx < 0) return null;
    for (let el = document.elementFromPoint(this.mx, this.my); el; el = el.parentElement) if (el._esine) return el._esine();
    return null;
  }
  avaaOsoitettu() { const v = this.osoitettu(); if (v) this.avaa(v); return !!v; }
  avaa(viite, uusi = true) {
    if (uusi) this.ed = [];
    this.v = viite; if (!this.lue()) return;
    if (viite.r && this.g.avaus?.katso('r:' + viite.r.out)) this.g.ui.invui.merkit();
    if (!this.auki) { this.auki = true; this.root.classList.remove('hidden'); this.g.openUis.add('tutki'); }
    this.snd('klikkaus');
    this.q = new THREE.Quaternion(); this.vx = this.vy = 0; this.kulma = 0; this.oma = true; this.palaa = false; this.zoom = this.zoomT = 1; this.t = 0; this.ote = null;
    this.asettele(true); this.kaynnista();
    this.root.classList.remove('esiin'); void this.root.offsetWidth; this.root.classList.add('esiin');
  }
  // toinen esine tästä ikkunasta (käyttökohteen kuva): Takaisin palaa edelliseen
  seuraa(viite) { this.ed.push(this.v); this.avaa(viite, false); }
  takaisin() { const v = this.ed.pop(); if (v) { this.avaa(v, false); return; } this.sulje(); }
  sulje() {
    if (!this.auki) return;
    this.auki = false; this.ote = null; this.ed = []; this.root.classList.add('hidden'); this.root.classList.remove('grab'); this.g.openUis.delete('tutki');
    this.sulkija.sammu(); this.snd('klikkaus');
  }
  // viitteen esine nyt: ruudun sisältö voi muuttua ikkunan ollessa auki. false = esine loppui
  lue() {
    const v = this.v, s = v.i != null ? this.g.inv.at(v.i) : null;
    if (v.i != null && !s) return false;
    this.pala = v.pala ? PIECES.find((p) => p.id === v.pala) : null;
    this.s = this.pala ? null : s || { k: v.r ? v.r.out : v.k, n: 0, f: v.f };
    this.avain = this.pala ? 'pala:' + v.pala : vkey(this.s);
    return true;
  }

  // ---------- sisältö ----------
  // ryhmät: [otsikko, rivit]; rivi = [nimi, arvo, palkki 0-1 | null, vertailu 0-1, lisä]
  luvut() {
    if (this.pala) {
      const M = palanMitat(this.pala.id);
      return [['Ominaisuudet', [['Leveys', pil(M[0], 1) + ' m'], ['Syvyys', pil(M[1], 1) + ' m'], ['Korkeus', pil(M[2], 1) + ' m'], ...palanSpeksit(this.pala).map(([a, b, n]) => [a, b ?? `${n} / 5`, n == null ? null : n / 5])]]];
    }
    const g = this.g, s = this.s, k = s.k, W = WEAPONS[k], Y = TYOKALUT[k], F = FOODS[k], out = [], kasi = g.ui.selectedItem();
    const omat = itemStats(k, FOODS, s).filter((r) => r[2] !== 'nappi');
    // vertailu: kädessä oleva saman lajin esine viivana palkissa
    const samaLaji = kasi && kasi !== k && W && WEAPONS[kasi] && (Y ? Y.kesto && TYOKALUT[kasi]?.kesto : !TYOKALUT[kasi]);
    const muu = samaLaji ? new Map(itemStats(kasi, FOODS, g.inv.slots[g.ui.sel]).filter((r) => typeof r[2] === 'number').map((r) => [r[0], r[2]])) : null;
    this.muu = muu ? ITEMS[kasi].name : '';
    const paa = omat.filter((r) => r[2] !== 'valtti' && r[0] !== 'Pinoutuu').map(([a, b, p]) => [a, b, p, typeof p === 'number' ? muu?.get(a) : undefined]);
    if (LEFT_ITEMS.includes(k) && !KILVET.includes(k) && k === 'soihtu') paa.push(['Valaisee', '20 m']);
    if (COOKS[k]) { paa.push(['Paistoaika', COOKS[k][1] + ' s']); if (g.inv.found.has(COOKS[k][0])) paa.push(['Kypsänä', pieni(ITEMS[COOKS[k][0]].name)]); }
    if (k === 'puunuoli') paa.push(['Vahinko', String(WEAPONS.jousi.dmg), WEAPONS.jousi.dmg / 36]);
    if (ANY_WOOD.includes(k)) paa.push(['Palaa nuotiossa', aika(FIRE_WOOD)]);
    if (paa.length) out.push(['Ominaisuudet', paa]);
    const V = omat.find((r) => r[2] === 'valtti'); if (V) out.push([null, [V]]);
    if (F) {
      const b = g.player?.buffs?.find?.((q) => q.k === k), siun = F.hp && g.blessed.has('mielikki'), l = [];
      if (siun) l.push(['Mielikin siunaus', '+' + Math.round(F.hp * 0.25) + ' elinvoimaa']);
      if (b) l.push(['Vaikuttaa vielä', aika(b.t)]); if (l.length) out.push(['Nyt', l]);
    }
    if (Y?.kesto) out.push(['Työssä', [...(W.axe ? [['Kaataa', (W.tier || 1) > 1 ? 'kaikki puut' : 'pienet puut']] : [['Louhii', W.pry ? 'kiven ja kvartsin' : 'kiven']]), ['Teroitus', '1 ' + ITEMS[Y.hoito].name.toLowerCase()]]]);
    if (W) {
      const T = [];
      if (Y) T.push(['Vahinko', String(W.dmg)], ['Nopeus', pil(1 / W.t) + ' / s'], ['Ulottuvuus', pil(W.reach) + ' m'], ['Torjunta', Math.round((1 - W.suoja) * 100) + ' %']);
      if (k !== 'jousi') T.push(['Iskun paino', String(W.paino)], ['Isku väsyttää', String(W.st || 18)], ['Torjunta väsyttää', String(W.suojaSt ?? 10)], ['Ajoitettu torjunta', pil(W.parry || 0.25, 2) + ' s'], ['Hudin jälkeen auki', pil((W.huti || 0.6) * 0.75, 2) + ' s']);
      else T.push(['Osuman paino', String(W.paino)]);
      T.push(['Ote', TWO_HANDED.has(k) ? 'kaksi kättä' : LEFT_ITEMS.includes(k) ? 'kumpi käsi vain' : 'yksi käsi']);
      if (k !== 'jousi' && g.blessed.has('ukko')) T.push(['Ukon siunaus', '+10 hiisiin']);
      out.push(['Taistelussa', T]);
    }
    if (WOOD[k]) out.push(['Rakennettuna', [['Kantaa ylös', `${Math.floor(1 / WOOD[k].v + 1e-6)} kerrosta`], ['Kantaa ulos', `${Math.floor(1 / WOOD[k].h + 1e-6)} palaa`], ['Kestää ulkona', PUUN_KESTO[k] ? `noin ${PUUN_KESTO[k]} päivää` : 'ei lahoa']]]);
    const n = g.inv.count(k), l = [['Repussa', n + ' kpl']]; if (ITEMS[k].stack > 1) l.push(['Pinossa enintään', String(ITEMS[k].stack)]);
    if (ITEMS[k].stack > 1 || this.v.i == null) out.push(['Määrä', l]);
    return out;
  }
  // tutut reseptit, joihin esine käy aineeksi, ja tuttujen rakennuspalojen määrä
  kaytto(k) {
    const inv = this.g.inv, kay = (r) => r.need[k] || (!r.vain && r.need.puu && ANY_WOOD.includes(k));
    return { res: RECIPES.filter((r) => inv.knows(r) && kay(r)).map((r) => r.out), pal: PIECES.filter((p) => !p.lyhyt && !p.muoto && p.cost[k] && palaTuttu(inv, p)).length };
  }
  // [nimi, näppäin, tekijä, käytössä]
  teot() {
    const g = this.g, v = this.v, s = this.s, iu = g.ui.invui, T = [];
    if (this.pala) return [['Rakenna', '', () => { this.sulje(); g.buildUI.valitse(this.pala.id); g.buildUI.choose(); }, true]];
    if (v.r) { const m = iu.making; return [[m ? 'Valmistetaan…' : 'Valmista', '', () => { iu.recipe = RECIPES.indexOf(v.r); iu.craft(); this.paivita(true); }, !m && iu.canMake(v.r) && g.inv.canCraft(v.r)]]; }
    if (v.i == null) return T;
    const oma = v.i < INV_N, k = s.k, F = vihje('vasenkasi'), Y = TYOKALUT[k], p = g.player;
    if (oma && FOODS[k]) { const f = FOODS[k], kesto = f.st || f.hp; T.push(['Syö', F, () => this.kayta(), !(kesto && (p.buffs?.some((b) => b.k === k) || p.buffs?.length >= FOOD_MAX))]); }
    if (oma && LEFT_ITEMS.includes(k)) T.push([p.left === k && g.leftSlot() === v.i ? 'Pois vasemmasta kädestä' : 'Vasempaan käteen', F, () => this.kayta(), true]);
    if (oma && WEAPONS[k] && g.ui.sel !== v.i) T.push(['Ota käteen', '', () => this.kateen(), true]);
    if (oma && Y?.kesto && s.w > 0) T.push(['Teroita', '', () => { iu.sharpen(v.i); this.paivita(true); }, g.inv.count(Y.hoito) > 0]);
    if (iu.chest) T.push([oma ? 'Siirrä arkkuun' : 'Ota reppuun', '', () => this.siirra(), true]);
    T.push([s.n > 1 ? 'Pudota yksi' : 'Pudota maahan', vihje('pudota'), () => this.pudota(false), true]);
    if (s.n > 1) T.push(['Pudota kaikki', 'Shift+' + vihje('pudota'), () => this.pudota(true), true]);
    return T;
  }
  // kohteen ruutu hetkeksi osoitetuksi, jolloin repun omat toiminnot tekevät työn
  repussa(f) { const iu = this.g.ui.invui, h = iu.hover; iu.hover = this.v.i; f(iu); iu.hover = h; if (this.lue()) this.paivita(true); else this.takaisin(); }
  kayta() { if (this.v.i != null && this.v.i < INV_N) this.repussa((iu) => iu.kaytaHover()); }
  pudota(kaikki) { if (this.v.i != null) this.repussa((iu) => iu.dropHover(kaikki)); }
  paikkaan(j) { if (this.v.i == null || this.v.i === j) return; this.repussa((iu) => { iu.hotkey(j); this.v = { i: j }; }); }
  kateen() { const g = this.g, i = this.v.i; if (i >= HOTBAR_N) { const j = g.inv.slots.findIndex((s, n) => !s && n < HOTBAR_N); this.paikkaan(j >= 0 ? j : g.ui.sel); } g.ui.selectSlot(this.v.i); this.g.ui.inv(g.inv); this.paivita(true); }
  siirra() { const inv = this.g.inv, h = inv.quick(this.v.i); if (!h.length) return; this.snd('klikkaus'); this.g.ui.invui.render(true); if (this.lue()) this.paivita(true); else { this.v = { i: h.at(-1) }; this.lue(); this.paivita(true); } }
  // näppäimet ikkunan ollessa auki (main.js)
  nappaimet(inp) {
    if (inp.consume('Escape') || inp.consume('Tutki')) this.takaisin(); else if (inp.consume('Tab')) this.sulje();
    if (this.auki && !this.pala && this.v.i != null) {
      for (let i = 0; i < HOTBAR_N; i++) if (inp.consume('Digit' + (i + 1))) this.paikkaan(i);
      if (inp.consume('KeyQ')) this.pudota(inp.shift);
      if (inp.consume('KeyF')) this.kayta();
    }
    for (const c of [...Array.from({ length: HOTBAR_N }, (_, i) => 'Digit' + (i + 1)), 'KeyQ', 'KeyF', 'KeyM', 'Tutki', 'Tab', 'Escape']) inp.consume(c);
  }

  // ---------- piirtäminen sivuille ----------
  kuva(k, u) {
    const cv = document.createElement('canvas'), n = Math.round(u * this.sc * dprOf()), id = k + n; cv.className = 'ic'; cv.width = cv.height = n; Object.assign(cv.style, { width: u * this.sc + 'px', height: u * this.sc + 'px' });
    const im = this.kuvat[id] ||= pixIcon((q) => itemIcon(k, q), u, n); if (im) cv.getContext('2d').drawImage(im, 0, 0); return cv;
  }
  paivita(pakko = false) {
    const g = this.g, s = this.s, p = this.pala, inv = g.inv, it = p ? p : itemInfo(s), T = this.teot(), L = this.luvut();
    const avain = JSON.stringify([this.avain, this.v.i, s?.n, s?.w, inv.ver, g.ui.sel, g.player.left, T.map((t) => [t[0], t[3]]), L, this.sc]);
    if (!pakko && avain === this.tila) return; const sama = this.tilaK === this.avain; this.tila = avain; this.tilaK = this.avain;
    if (this.nm.textContent !== it.name) this.nm.textContent = it.name;
    this.kd.textContent = p ? palanLaji(p) : s.n && it.stack > 1 ? `${it.kind}, ${s.n} / ${it.stack}` : it.kind;
    // oikea: luvut
    const oik = this.oik.querySelector('.runko');
    oik.innerHTML = L.map(([ots, R]) => (ots ? `<div class="ots"><span>${ots}</span></div>` : '') + R.map(([a, b, f, x]) => f === 'valtti'
      ? `<div class="vlt"><b>${a}</b><b>${b}</b><span>${x[0].toUpperCase() + x.slice(1)}.</span></div>`
      : `<div class="sr"><span>${a}</span><b>${b}</b>${typeof f === 'number' ? `<div class="palkki" style="--p:${Math.round(Math.min(1, f) * 100)}%"><i></i>${x != null ? `<u style="left:${(Math.min(1, x) * 100).toFixed(1)}%"></u>` : ''}</div>` : ''}</div>`).join('')).join('')
      + (this.muu && L.some(([, R]) => R.some((r) => typeof r[3] === 'number')) ? `<p class="vrt"><u></u>Kädessä: ${pieni(this.muu)}</p>` : '');
    oik.classList.toggle('kasva', !sama);
    // vasen: kuvaus, aineet ja käyttö
    const vas = this.vas.querySelector('.runko'); vas.replaceChildren();
    const lisaa = (html) => { const d = document.createElement('div'); d.innerHTML = html; const e = d.firstElementChild; vas.append(e); return e; };
    lisaa('<p class="ds"></p>').textContent = it.desc;
    const res = p ? { need: p.cost, vain: true } : this.v.r || (s && RECIPES.find((r) => r.out === s.k && inv.knows(r)));
    if (res) {
      lisaa(`<div class="ots"><span>${p ? 'Rakentaminen' : 'Valmistus'}</span>${res.n > 1 ? `<i>${res.n} kpl</i>` : ''}</div>`);
      for (const [k, n] of Object.entries(res.need)) {
        const have = inv.have(k, res.vain), e = lisaa(`<div class="nd ${have >= n ? 'ok' : 'no'}"><span class="a">${ITEMS[k].name}</span><span class="b">${Math.min(have, 999)} / ${n}</span></div>`);
        e.prepend(this.kuva(k, 9)); this.linkki(e, k);
      }
      if (res.penkki) lisaa('<p class="huom">Tehdään työpöydällä.</p>');
    }
    if (!p) {
      const K = this.kaytto(s.k);
      if (K.res.length || K.pal) {
        lisaa('<div class="ots"><span>Käy aineeksi</span></div>');
        if (K.res.length) { const r = lisaa('<div class="ruudut"></div>'); for (const k of K.res) { const e = document.createElement('div'); e.className = 'kolo'; e.title = ITEMS[k].name; e.append(this.kuva(k, 15)); this.linkki(e, k); r.append(e); } }
        if (K.pal) lisaa(`<p class="huom">${K.res.length ? 'Lisäksi ' : ''}${K.pal} rakennuspalaan.</p>`);
      }
    }
    // toiminnot
    this.napit = T.map(([nimi, nap, aja, ok]) => { const b = rivi(nimi, { luokka: 'toim', aja: () => { this.snd('klikkaus'); aja(); }, vaihtui: (v) => v && this.snd('naps') }); if (nap) b.insertAdjacentHTML('beforeend', `<span class="nappain">${nap.split('+').map(keyCap).join('')}</span>`); b.disabled = !ok; return b; });
    this.toimet.replaceChildren(...this.napit);
    this.keys.innerHTML = keyRow([['Pyöritä', 'LMB'], ['Lähennä', 'WHEEL'], ['Palauta asento', '2×+LMB']]);
    this.sulkija.nimea(this.ed.length ? 'Takaisin' : 'Sulje');
    this.mitoita();
  }
  linkki(e, k) { e.classList.add('linkki'); e.addEventListener('pointerenter', () => this.snd('naps')); e.addEventListener('click', () => { const r = RECIPES.find((q) => q.out === k && this.g.ui.invui.canMake(q)); this.seuraa(r ? { r } : { k }); }); }
  // paneelit ovat sisältönsä korkuiset ja alkavat samalta korkeudelta, korkeampi on keskellä; pitkä sisältö vierii
  mitoita() {
    const sc = this.sc, h = innerHeight / sc, w = innerWidth / sc, max = h - ALA - YLA, px = (u) => u * sc + 'px';
    const P = [[this.vas, LINJA], [this.oik, w - LINJA - PW]];
    const K = P.map(([el, x]) => { Object.assign(el.style, { left: px(x), top: px(YLA), width: px(PW), height: 'auto', maxHeight: px(max) }); return Math.min(max, Math.ceil(el.offsetHeight / sc)); }), top = YLA + (max - Math.max(...K)) / 2;
    P.forEach(([el], i) => {
      Object.assign(el.style, { height: px(K[i]), top: px(top) });
      paneeli(el, PW, K[i], sc, i === 0 && this.napit.length ? [this.toimet.offsetTop / sc + 7] : []);
    });
    this.napit.forEach(nappi);
  }
  asettele(pakko) {
    const sc = fitUnit(), d = Math.min(2, dprOf()), key = [sc, innerWidth, innerHeight, d].join();
    if (key !== this.mitat) { this.mitat = key; this.sc = sc; this.kuvat = {}; skinVars(this.root, sc); this.cv.width = Math.round(innerWidth * d); this.cv.height = Math.round(innerHeight * d); this.R?.setSize(this.cv.width, this.cv.height, false); }
    this.paivita(pakko); this.nayta();
  }

  // ---------- malli ----------
  piirtaja() {
    if (this.R) return;
    const R = this.R = new THREE.WebGLRenderer({ canvas: this.cv, alpha: true, antialias: true }); R.setPixelRatio(1); R.setSize(this.cv.width, this.cv.height, false);
    R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NeutralToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(FOV, 1, 0.01, 60);
    this.hemi = new THREE.HemisphereLight(0xe9eef4, 0x5a4634, HEMI);
    const A = this.avainvalo = new THREE.DirectionalLight(0xfff0d8, AVAIN), B = this.reunavalo = new THREE.DirectionalLight(0xffb469, 5);   // valo vasemmalta ylhäältä, lämmin reuna takaa oikealta
    A.castShadow = true; A.shadow.mapSize.set(1024, 1024); A.shadow.bias = -0.0006; A.shadow.normalBias = 0.012;
    this.vapaa = new THREE.Group(); this.scene.add(this.hemi, A, A.target, B, B.target, this.vapaa);
  }
  // Pelin alettua taustalla: piirtäjä ja sen varjostimet valmiiksi, ettei ensimmäinen avaus nykäise. Näissä ovat kaikki eri materiaalit.
  lammita() {
    const K = [{ k: 'puu' }, { k: 'kivi' }, { k: 'mustikka' }, { k: 'raakaliha' }, { k: 'sarvikuokka' }, { k: 'soihtu' }, { pala: 'arkku' }, { pala: 'nuotio' }];
    const vaihe = async () => {
      const v = K.shift(); if (!v) return;
      if (!this.auki) { this.v = v; this.lue(); this.piirtaja(); const M = this.malli(); if (M) { this.vapaa.add(M.katse); await this.R.compileAsync(this.scene, this.cam).catch(() => 0); if (!this.auki) this.vapaa.clear(); } }
      setTimeout(vaihe, 250);
    };
    vaihe();
  }
  // Mallin ryhmät ulommasta sisimpään: vapaa (pelaajan kierto) > katse (pala hieman ylhäältä) > pysty (oma pyörintä pystyakselin
  // ympäri) > asento > akseli (pitkän esineen pyörintä oman vartensa ympäri) > malli keskitettynä
  malli() {
    const id = this.avain; if (this.mallit.has(id)) return this.mallit.get(id);
    const o = this.pala ? this.g.builds.build(this.pala.id) : itemModel(this.s.k, this.s.f); if (!o) return null;
    const katse = new THREE.Group(), pysty = new THREE.Group(), asento = new THREE.Group(), akseli = new THREE.Group(), box = new THREE.Box3(), sz = new THREE.Vector3(), c = new THREE.Vector3();
    o.updateMatrixWorld(true);
    const mitat = () => {   // näkyvä liekki mukaan, sen laatikko ei
      const tuli = o.getObjectByName('liekki'), par = tuli?.parent; if (tuli) par.remove(tuli);
      box.setFromObject(pysty.children.length ? pysty : o, true);
      if (tuli) { par.add(tuli); tuli.updateWorldMatrix(true, false); box.expandByPoint(tuli.localToWorld(c.set(0, tuli.material.uniforms.uSize.value.y * 0.7, 0))); }
      box.getSize(sz); box.getCenter(c);
    };
    mitat(); const pitka = !this.pala && sz.y > 1.6 * Math.max(sz.x, sz.z); o.position.sub(c);
    if (pitka) asento.rotation.z = -0.5; else if (!this.pala) asento.rotation.set(...(ASENTO[this.s.k] || [0.35, 0.6, 0]), 'ZXY'); else asento.rotation.y = -0.6;
    akseli.add(o); asento.add(akseli); pysty.add(asento); pysty.updateMatrixWorld(true); mitat(); katse.add(pysty);
    const lev = pitka ? sz.x : Math.hypot(sz.x, sz.z), kall = this.pala ? YLHAALTA : 0; katse.rotation.x = kall;
    o.traverse((m) => { if (m.isMesh && m.name !== 'liekki') m.castShadow = m.receiveShadow = true; });
    const M = { katse, pysty, akseli, pitka, kork: sz.y * Math.cos(kall) + lev * Math.sin(kall), lev, r: Math.hypot(sz.x, sz.y, sz.z) / 2 };
    this.mallit.set(id, M); return M;
  }
  nayta() {
    this.piirtaja(); const M = this.M = this.malli(); this.vapaa.clear(); if (!M) return; this.vapaa.add(M.katse);
    const w = innerWidth, h = innerHeight, sc = this.sc, vapaa = (w - 2 * (LINJA + PW + REUNUS) * sc) / h, t = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    this.cam.aspect = w / h; this.d0 = Math.max(M.kork / 0.72, M.lev / (1.02 * vapaa)) / (2 * t) + M.r * 0.35;
    // malli hieman ruudun keskikohdan alapuolelle, koska nimi on ylhäällä
    this.cam.setViewOffset(w, h, 0, -h * 0.022, w, h);
    const A = this.avainvalo, B = this.reunavalo, r = M.r; A.position.set(-1.5 * r, 2.3 * r, 2.6 * r); B.position.set(2 * r, 0.9 * r, -2.4 * r);
    const S = A.shadow.camera; S.left = S.bottom = -r * 1.15; S.right = S.top = r * 1.15; S.near = r * 0.5; S.far = r * 6.5; S.updateProjectionMatrix(); A.shadow.normalBias = r * 0.012;
    this.cam.near = this.d0 * 0.02; this.cam.far = this.d0 * 6;
    M.valotus ??= this.mittaaValo(M); this.R.toneMappingExposure = M.valotus;
  }
  // Valotus mallin oman kirkkauden mukaan: valkoinen kvartsi ei pala puhki eikä tumma nuija huku taustaan. Mitataan kerran mallia kohti.
  mittaaValo(M) {
    const tuli = M.katse.getObjectByName('liekki'), c = this.mitta ||= Object.assign(document.createElement('canvas'), { width: 96, height: 54 }), g = c.getContext('2d', { willReadFrequently: true });
    if (tuli) tuli.visible = false; this.vapaa.quaternion.identity(); this.avainvalo.intensity = AVAIN; this.hemi.intensity = HEMI; this.cam.position.set(0, 0, this.d0); this.cam.updateProjectionMatrix();
    this.R.toneMappingExposure = 1; this.R.render(this.scene, this.cam); g.clearRect(0, 0, 96, 54); g.drawImage(this.cv, 0, 0, 96, 54); if (tuli) tuli.visible = true;
    const D = g.getImageData(0, 0, 96, 54).data; let s = 0, n = 0; for (let i = 0; i < D.length; i += 4) if (D[i + 3] > 200) { s += D[i] * 0.15 + D[i + 1] * 0.3 + D[i + 2] * 0.05 + Math.max(D[i], D[i + 1], D[i + 2]) * 0.5; n++; }
    const ka = n ? s / n : 110; M.kirkkaus = ka; return Math.max(0.7, Math.min(1.6, (118 / ka) ** 1.2));
  }
  kaanna(e) {
    const O = this.ote; if (!O || e.pointerId !== O.id) return;
    const dx = e.clientX - O.x, dy = e.clientY - O.y, t = performance.now(), dt = Math.max(0.004, (t - O.t) / 1000); O.x = e.clientX; O.y = e.clientY; O.t = t;
    const k = 0.0085; this.kierra(dx * k, dy * k); const a = Math.min(1, dt * 24); this.vx += (dx * k / dt - this.vx) * a; this.vy += (dy * k / dt - this.vy) * a;
  }
  kierra(a, b) { this.q.premultiply(_q.setFromEuler(_e.set(b, a, 0))).normalize(); }   // kameran akseleiden ympäri, joten esine seuraa aina kättä
  kaynnista() {
    if (this.raf) return; let ed = performance.now();
    const ruutu = (t) => {
      if (!this.auki) { this.raf = 0; return; }
      const dt = Math.min(0.1, (t - ed) / 1000); ed = t; this.raf = requestAnimationFrame(ruutu); this.askel(dt);
    };
    this.raf = requestAnimationFrame(ruutu);
  }
  askel(dt) {
    const g = this.g; this.t += dt;
    if (!this.lue()) { this.takaisin(); return; }
    if (this.tilaK !== this.avain) this.asettele(true); else if ((this.vt = (this.vt || 0) - dt) <= 0) { this.vt = 0.2; this.paivita(); }
    const m = g.ui.invui.making, b = this.v.r ? this.napit[0] : null; if (b) { b.classList.toggle('teko', !!m); if (m) b.style.setProperty('--p', Math.min(1, (performance.now() - m.t0) / 2000).toFixed(3)); }
    const M = this.M; if (!M) return;
    if (this.ote) { if (performance.now() - this.ote.t > 90) this.vx = this.vy = 0; }
    else if (this.palaa) { this.q.slerp(_q.identity(), 1 - Math.exp(-dt * 9)); if (Math.abs(this.q.w) > 0.9999) { this.q.identity(); this.palaa = false; this.oma = true; } }
    else if (Math.hypot(this.vx, this.vy) > 0.02) { this.kierra(this.vx * dt, this.vy * dt); const k = Math.exp(-dt * 3); this.vx *= k; this.vy *= k; }
    if (this.oma) this.kulma += dt * OMA;
    // avaus: esine kääntyy esiin ja valo syttyy sen päälle
    const a = Math.min(1, this.t / ALKU), e = 1 - (1 - a) ** 3, tulo = (1 - e) * -2.2;
    (M.pitka ? M.akseli : M.pysty).rotation.y = this.kulma + tulo; this.vapaa.quaternion.copy(this.q);
    this.zoom += (this.zoomT - this.zoom) * (1 - Math.exp(-dt * 12));
    this.avainvalo.intensity = AVAIN * e; this.hemi.intensity = HEMI * (0.35 + 0.65 * e);
    this.cam.position.set(0, 0, Math.max(M.r * 1.12, this.d0 / this.zoom * (1.12 - 0.12 * e))); this.cam.updateProjectionMatrix();
    this.R.render(this.scene, this.cam);
  }
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
