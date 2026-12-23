// Inventaario (Tab): koko ruudun näkymä pelimaailman päällä. Maailma himmennetään ja hahmo seisoo vapaana
// keskellä (main.js piirtää sen WebGL:llä omalla kameralla). Vasemmalla valmistus, oikealla reppu, alhaalla
// pikavalikko. Ylhäällä välilehdet: Reppu, Taidot, Löydöt, Seidat.
//
// Ulkoasu on yhteinen rakennusvalikon ja kartan kanssa (uiskin.js + index.html: .villa, .kolo, .nappi): tasainen
// tumma pinta ilman kehyksiä. Otsikot ovat Cinzeliä kuten päävalikossa ja leipäteksti EB Garamondia. Mitat annetaan yksiköissä
// (näkymä W × H), ja CSS saa yksikön pikselikoon muuttujana --u.
//
// Siirtely: napsautus valitsee esineen (ponnahtaa ja välkkyy) ja toinen napsautus vie sen ruutuun (tyhjään siirtyy,
// samaan pinoutuu, muuten vaihtaa paikkaa). Painike pohjassa raahaaminen siirtää vetämällä. Shift+napsautus on
// pikasiirto pikavalikon ja repun välillä. Numeronäppäin kursorin ollessa ruudun päällä vie esineen pikavalikkoon.
import { itemIcon } from './itemicons.js';
import { ITEMS, RECIPES, HOTBAR_N, INV_N, CHEST_N, itemStats, cellOf, vkey, itemInfo } from './inventory.js';
import { TYOKALUT } from './tyokalut.js';
import { LEFT_ITEMS } from './kilpi.js';
import { Canvas, pixelize, iconPainter } from './hud.js';
import { installSkin, onSkin, fitUnit, skinVars, panelSkin, pixIcon, blit, dprOf, IMG, keyRow } from './uiskin.js';
import { GODS } from './lore.js';
import { MENU_VOL } from './audio.js';
import { FOODS, COOKS } from './food.js';

// ---------- mitat yksiköissä (koko näkymä W × H, keskitetään ruutuun) ----------
const W = 480, H = 270;
const S = 18, STEP = 18;                                  // ruutu ja ruutuväli (lokeron kuva 36 taidepikseliä)
const CRP = { x0: 20, y0: 32, x1: 140, y1: 228 };         // valmistuspaneeli (koko kuten tools/ui_draw.py PANELS)
const BAG = { x0: 340, y0: 32, x1: 460, y1: 228 };        // reppupaneeli
const GX = BAG.x0 + 6, GY = 51;                           // repun ruudukko 6 × 4
const HBX = 168, HBY = 243;                               // pikavalikko
const VIEW = { x0: 152, y0: 30, x1: 328, y1: 216 };       // hahmon alue (läpinäkyvä, WebGL näkyy)
// Kirstun oma ikkuna: päällekkäin kirstu (8 × 3 = 24) ja reppu (8 × 3) + pikavalikko (8)
const KT = { x0: 158, y0: 26, x1: 322, y1: 106 }, KB = { x0: 158, y0: 121, x1: 322, y1: 225 };
const KX = 168, KCY = 44, KBY = 139, KHY = 199;
const TABS = ['Reppu', 'Taidot', 'Löydöt', 'Seidat'];
const SKILLS = [
  ['Puunkaato', 'Puiden kaato.'], ['Louhinta', 'Kiven hakkaaminen.'],
  ['Keräily', 'Marjojen poiminta.'], ['Juoksu', 'Nopeus ja kestävyys.'],
  ['Uinti', 'Vedessä liikkuminen.'], ['Hiipiminen', 'Huomaamatta liikkuminen.'],
  ['Hyppääminen', 'Hypyt.'], ['Runonlaulu', 'Loitsut.'],
];
export const C = {
  text: '#eadec4', dim: '#b0a288', faint: '#8d816c', head: '#e6bf7c', ok: '#abc97c', no: '#e07a5c',
};

function slotPos(i, chest = false) {
  if (i >= INV_N) { const j = i - INV_N; return [KX + (j % 8) * STEP, KCY + ((j / 8) | 0) * STEP]; }
  if (chest) { if (i < HOTBAR_N) return [KX + i * STEP, KHY]; const j = i - HOTBAR_N; return [KX + (j % 8) * STEP, KBY + ((j / 8) | 0) * STEP]; }
  if (i < HOTBAR_N) return [HBX + i * STEP, HBY];
  const j = i - HOTBAR_N;
  return [GX + (j % 6) * STEP, GY + ((j / 6) | 0) * STEP];
}

// ---------- käyttöliittymä ----------
export class InvUI {
  constructor(game) {
    installSkin();
    this.g = game;
    this.open = false; this.page = 0; this.sel = null; this.press = null; this.drag = null; this.hover = null;
    this.recipe = 0; this.ver = -1; this.sc = 0; this.rot = 0; this.icons = {};
    const root = this.root = document.createElement('div');
    root.id = 'inv';
    root.className = 'ui hidden';
    const sl = Array.from({ length: INV_N + CHEST_N }, (_, i) => `<div class="kolo slot${i < HOTBAR_N ? ' hb' : ''}" data-i="${i}"><canvas class="ic"></canvas><span class="n"></span>${i < HOTBAR_N ? '<span class="hk"></span>' : ''}</div>`).join('');
    root.innerHTML = `<div class="panel">
      <div class="tabs">${TABS.map((t, i) => `<button class="tab" data-t="${i}">${t}</button>`).join('')}</div>
      <button class="sulje" title="Sulje (Tab)"></button>
      <div class="pg" data-p="0">
        <div class="villa cr"><h2></h2><div class="recs"></div>
          <div class="det"><div class="nm"></div><div class="kd"></div><div class="need"></div></div>
          <button class="nappi mk"></button></div>
        <div class="view"></div><div class="vit"><div><p><span>Elinvoima</span><b></b></p><div class="palkki hp"><i></i></div></div><div><p><span>Kestävyys</span><b></b></p><div class="palkki"><i></i></div></div></div>
        <div class="villa bag"><h2></h2><span class="bagn"></span>
          <div class="info"><div class="top"><div class="kolo"><canvas class="ic"></canvas></div><div><div class="nm"></div><div class="kd"></div></div></div><div class="ds"></div><div class="sp"></div></div></div>
        <div class="villa ch"><h2>Kirstu</h2><span class="bagn"></span><button class="pikku cb">Ota kaikki</button></div>
        <div class="slots">${sl}</div>
        <div class="keys"></div>
        <div class="qty"><input type="range" min="1" value="1"><span class="qn"></span><button class="pikku qok">Ota</button></div></div>
      <div class="pg" data-p="1"><div class="villa big sk"></div></div>
      <div class="pg" data-p="2"><div class="villa big fd"></div></div>
      <div class="pg" data-p="3"><div class="villa big sd"></div></div></div>
      <div class="ghost"><canvas class="ic"></canvas><span class="n"></span></div>`;
    document.body.appendChild(root);
    const $ = (q) => root.querySelector(q);
    this.panel = $('.panel');
    this.pgEls = [...root.querySelectorAll('.pg')];
    this.tabEls = [...root.querySelectorAll('.tab')];
    this.view = $('.view');
    this.ghost = $('.ghost');
    this.slots = [...root.querySelectorAll('.slot')].map((el) => ({ el, cv: el.querySelector('canvas'), n: el.querySelector('.n'), hk: el.querySelector('.hk'), key: '' }));
    this.vit = { el: $('.vit'), n: [...root.querySelectorAll('.vit b')], i: [...root.querySelectorAll('.vit i')] };
    this.bag = $('.bag'); this.bagTtl = $('.bag h2'); this.bagN = $('.bag .bagn'); this.keys = $('.keys');
    this.info = { el: $('.info'), ic: $('.info canvas'), nm: $('.info .nm'), kd: $('.info .kd'), ds: $('.info .ds'), sp: $('.info .sp') };
    this.cr = { el: $('.cr'), ttl: $('.cr h2'), recs: $('.cr .recs'), nm: $('.det .nm'), kd: $('.det .kd'), need: $('.det .need') };
    this.btn = $('button.mk');
    this.ch = { el: $('.ch'), n: $('.ch .bagn'), btn: $('button.cb') };
    this.ch.btn.addEventListener('click', () => this.chestAll()); this.hoverSnd(this.ch.btn);
    // määrävalitsin (Ctrl + vasen): liukusäädin, määrä ja Ota
    const q = this.qty = { el: $('.qty'), r: $('.qty input'), n: $('.qty .qn'), ok: $('.qty .qok') };
    q.r.addEventListener('input', () => this.txt(q.n, q.r.value));
    q.ok.addEventListener('click', () => this.qtyTake());
    q.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.hand = null;
    this.chest = null; this.bench = null;
    this.btn.addEventListener('click', () => this.craft());
    this.hoverSnd(this.btn);
    const cl = $('.sulje'); this.hoverSnd(cl); onSkin(() => { this.sc = 0; if (this.open) this.render(true); });
    cl.addEventListener('pointerdown', (e) => { e.preventDefault(); this.g.toggleInventory(false); });   // sulkemisessa soi vetoketju
    this.tabEls.forEach((t, i) => {
      this.hoverSnd(t);
      t.addEventListener('pointerdown', (e) => { e.preventDefault(); if (i !== this.page) { this.setPage(i); this.snd('klikkaus'); } });
    });
    root.addEventListener('pointerdown', (e) => {   // käsi täynnä, napsautus paneelien ohi: maahan
      const h = this.hand; if (!h || this.drag || !this.outside(e)) return;
      const n = e.button === 2 ? 1 : h.n;
      if (this.g.dropItem(h.k, n, h.f || null, h.w)) { h.n -= n; if (h.n <= 0) this.hand = null; this.inv.changed(); this.showHand(); this.render(); }
    });
    $('.info .sp').addEventListener('click', (e) => { if (e.target.closest('.ter') && this.info.i != null) this.sharpen(this.info.i); });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    root.addEventListener('wheel', (e) => { if (!e.target.closest('.recs, .rows, .info')) e.preventDefault(); }, { passive: false });
    $('.slots').addEventListener('pointerdown', (e) => this.down(e));
    this.view.addEventListener('pointerdown', (e) => { e.preventDefault(); this.spin = { x: e.clientX, id: e.pointerId }; this.view.classList.add('grab'); });
    addEventListener('pointermove', (e) => this.moveP(e));
    addEventListener('pointerup', (e) => this.up(e));
    addEventListener('pointercancel', () => { this.endDrag(true); this.spin = null; this.view.classList.remove('grab'); });
  }

  get inv() { return this.g.inv; }

  show(v) {
    this.open = v;
    this.root.classList.toggle('hidden', !v);
    this.endDrag(true);
    this.sel = null; this.hover = null; this.spin = null;
    if (v) { this.layout(); this.setPage(this.page); }
  }

  // ---------- mitoitus ----------
  layout() {
    const touch = matchMedia('(pointer: coarse)').matches;
    const sc = fitUnit(), cw = Math.round(W * sc), ch = Math.round(H * sc);
    if (sc === this.sc && touch === this.touch) return;
    this.sc = sc; this.touch = touch; this.icons = {};
    skinVars(this.root, sc);
    this.px = (u) => u * sc + 'px';
    Object.assign(this.panel.style, { width: cw + 'px', height: ch + 'px' });
    const box = (el, P) => this.place(el, P.x0, P.y0, P.x1 - P.x0, P.y1 - P.y0);
    box(this.view, VIEW); box(this.cr.el, CRP); box(this.ch.el, KT);
    panelSkin(this.cr.el, 'valmistus', sc); panelSkin(this.ch.el, 'arkku', sc); this.place(this.vit.el, VIEW.x0 + 16, 221, VIEW.x1 - VIEW.x0 - 32, 12);
    this.root.querySelectorAll('.big').forEach((el) => { this.place(el, 40, 32, 400, 190); });
    this.slots.forEach((s, i) => {
      this.iconCv(s.cv, 15); s.key = '';
      if (s.hk) this.txt(s.hk, String(i + 1));
    });
    this.iconCv(this.ghost.querySelector('canvas'), 15);
    this.placeMode();
    this.iconCv(this.info.ic, 15);
    this.buildRecs();
    this.buildPages();
  }

  // tila vaihtuu (reppu / kirstun ikkuna): ruutujen ja repun paikat
  placeMode() {
    const k = !!this.chest, P = k ? KB : BAG;
    this.root.classList.toggle('kirstu', k);
    this.slots.forEach((s, i) => { const [x, y] = slotPos(i, k); this.place(s.el, x, y, S, S); });
    this.place(this.bag, P.x0, P.y0, P.x1 - P.x0, P.y1 - P.y0);
    panelSkin(this.bag, k ? 'arkkureppu' : 'reppu', this.sc);
  }
  place(el, x, y, w, h) {
    const px = this.px;
    Object.assign(el.style, { left: px(x), top: px(y), width: w != null ? px(w) : '', height: h != null ? px(h) : '' });
  }

  // teksti elementtiin, päivitetään vain muuttuessa
  txt(el, str, _size, color = '') {
    const key = str + '|' + color;
    if (el._t === key) return;
    el._t = key; el.textContent = str || ''; el.style.color = color;
  }

  // kuvakkeet näytön todellisella tarkkuudella (3D-renderöinti pysyy terävänä myös tarkoilla näytöillä)
  iconCv(cv, u) {
    const n = u * this.sc;
    cv.width = cv.height = Math.round(n * dprOf()); cv._k = undefined; cv._u = u;
    Object.assign(cv.style, { width: n + 'px', height: n + 'px' });
  }
  iconImg(k, n, u = n / 2) {   // u = koko yksikköinä; ilman sitä kuvasta tuli nollan kokoinen ja syöminen kaatui (ohje 307)
    const id = k + n;
    return (this.icons[id] ||= pixIcon((q) => itemIcon(k, q) || this.oldIcon(k, q), u, n));
  }
  oldIcon(k, n) { const c = new Canvas(); c.size(n, n); c.paint(n / 16, 0, 0, 16, 16, iconPainter(k)); pixelize(c.d, n, 0, 0, n, n, true); c.flush(); return c.c; }
  drawIcon(cv, k, unknown = false) {
    const tag = (k || '') + (unknown ? '?' : '');
    if (cv._k === tag) return;
    cv._k = tag;
    const g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    if (!k || !cv.width) return;
    g.drawImage(this.iconImg(k, cv.width, cv._u), 0, 0);
    if (unknown) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0a0708'; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over'; }
  }

  // pelin alussa taustalla: asettelu ja kuvakkeet valmiiksi yksi kerrallaan, jotta reppu aukeaa heti
  warm() {
    this.layout();
    const n = this.slots[0].cv.width, u = this.slots[0].cv._u, keys = Object.keys(ITEMS);
    const step = () => { if (!keys.length) return; if (!this.open) this.iconImg(keys.pop(), n, u); setTimeout(step, 40); };
    setTimeout(step, 0);
  }

  setPage(p) {
    this.page = p;
    this.pgEls.forEach((el, i) => el.classList.toggle('on', i === p));
    this.tabEls.forEach((t, i) => t.classList.toggle('on', i === p));
    this.render(true);
  }

  buildRecs() {
    this.cr.recs.replaceChildren();
    this.recEls = RECIPES.map((r, i) => {
      const el = document.createElement('div');
      el.className = 'rec';
      el.innerHTML = '<canvas class="ic"></canvas><span class="nm"></span><span class="kpl"></span>';
      const cv = el.querySelector('canvas');
      this.iconCv(cv, 10);
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.recipe = i; this.recInfo = r.out; this.render(true); this.snd('klikkaus'); });
      el.addEventListener('pointerenter', () => { this.hover = null; this.recInfo = r.out; this.renderInfo(); });   // hover nollataan heti: pointermove tulee vasta tämän jälkeen
      this.hoverSnd(el);
      if (r.penkki) el.style.order = -1;   // työpöydällä sen omat reseptit ovat listassa ensin
      this.cr.recs.appendChild(el);
      return { el, cv, nm: el.querySelector('.nm'), kpl: el.querySelector('.kpl'), r };
    });
    this.cr.hint = document.createElement('div'); this.cr.hint.className = 'vihje'; this.cr.hint.textContent = 'Lisää työpöydällä';
    this.cr.recs.appendChild(this.cr.hint);
  }

  buildPages() {
    const [sk, fd, sd] = ['.sk', '.fd', '.sd'].map((q) => this.root.querySelector(q));
    sk.innerHTML = `<h2>Taidot</h2><div class="skills">${SKILLS.map(([a, b]) => `<div><div class="nm"><span>${a}</span><b>0</b></div><div class="palkki"><i></i></div><p>${b}</p></div>`).join('')}</div>
      <p class="huom">Taidot karttuvat tekemällä: kaada, louhi, juokse ja laula. Tulossa myöhemmin.</p>`;
    fd.innerHTML = '<div class="fl"><h2>Löydöt</h2><span class="bagn"></span><div class="finds"></div><div class="fi"><div class="nm"></div><div class="kd"></div><p></p></div></div><div class="fr"><h2>Reseptit</h2><div class="rows"></div></div>';
    this.findEls = Object.keys(ITEMS).map((k) => {
      const el = document.createElement('div'); el.className = 'kolo slot find'; el.dataset.f = k; el.innerHTML = '<canvas class="ic"></canvas>';
      Object.assign(el.style, { width: this.px(S), height: this.px(S) });
      fd.querySelector('.finds').appendChild(el);
      this.iconCv(el.firstChild, 15);
      return { k, el, cv: el.firstChild };
    });
    this.find = { n: fd.querySelector('.bagn'), nm: fd.querySelector('.fi .nm'), kd: fd.querySelector('.fi .kd'), p: fd.querySelector('.fi p') };
    this.recipeRows = RECIPES.map((r) => {
      const row = document.createElement('div'); row.className = 'row';
      row.innerHTML = '<canvas class="ic"></canvas><div><div class="a"></div><div class="b"></div></div>';
      fd.querySelector('.rows').appendChild(row);
      const cv = row.querySelector('canvas'); this.iconCv(cv, 13);
      return { r, row, cv, a: row.querySelector('.a'), b: row.querySelector('.b') };
    });
    for (const el of [sk, fd, sd]) el._sk = null;
    sd.innerHTML = '<h2>Seidat ja siunaukset</h2><span class="bagn"></span><div class="gods"></div>';
    this.godN = sd.querySelector('.bagn');
    this.godEls = GODS.map((god, i) => {
      const el = document.createElement('div'); el.className = 'god';
      el.innerHTML = '<canvas class="ic"></canvas><div class="nm"></div><div class="tt"></div><div class="bl"></div><div class="vs"></div>';
      sd.querySelector('.gods').appendChild(el);
      const st = el.firstChild; st.width = st.height = Math.round(40 * this.sc * dprOf()); st._k = ''; Object.assign(st.style, { width: this.px(40), height: this.px(40) });
      return { god, i, el, cv: el.firstChild, nm: el.children[1], tt: el.children[2], bl: el.children[3], vs: el.children[4] };
    });
  }

  skinBig() { if (this.page) panelSkin(this.root.querySelector(['.sk', '.fd', '.sd'][this.page - 1] + '.big'), 'iso', this.sc); }

  // ---------- sisältö ----------
  render(force = false) {
    if (!this.open) return;
    this.layout();
    this.skinBig();
    if (this.page === 0) this.renderBag(force);
    else if (this.page === 2) this.renderFinds();
    else if (this.page === 3) this.renderGods();
  }

  renderBag(force) {
    const inv = this.inv;
    if (force || this.ver !== inv.ver) {
      this.ver = inv.ver;
      const chest = !!this.chest;
      for (let i = INV_N; i < INV_N + CHEST_N; i++) this.slots[i].el.style.display = chest ? '' : 'none';
      if (chest) {
        const used = this.chest.items.filter(Boolean).length;
        this.txt(this.ch.n, `${used} / ${CHEST_N}`); this.ch.btn.disabled = !used;
      }
      Array.from({ length: INV_N + (chest ? CHEST_N : 0) }, (_, i) => inv.at(i)).forEach((s, i) => {
        const S2 = this.slots[i], key = s ? vkey(s) + ':' + s.n : '';
        if (key === S2.key) return;
        this.drawIcon(S2.cv, vkey(s));
        S2.key = key;
        this.txt(S2.n, s && (s.n > 1 || ITEMS[s.k].stack > 1) ? String(s.n) : '');
      });
      this.txt(this.bagTtl, 'Reppu');
      this.txt(this.bagN, `${inv.slots.filter(Boolean).length} / 32`);
      const known = RECIPES.map((r, i) => [r, i]).filter(([r]) => this.canMake(r));
      this.txt(this.cr.ttl, this.bench ? 'Työpöytä' : 'Valmistus');
      this.cr.hint.style.display = !this.bench && RECIPES.some((r) => r.penkki && inv.knows(r)) ? '' : 'none';
      if (known.length && !known.some(([, i]) => i === this.recipe)) this.recipe = (known.find(([r]) => r.penkki) || known[0])[1];
      this.recEls.forEach((R, i) => {
        const k = this.canMake(R.r);
        R.el.style.display = k ? '' : 'none';
        if (!k) return;
        R.el.classList.toggle('on', i === this.recipe);
        R.el.classList.toggle('can', inv.canCraft(R.r));
        this.drawIcon(R.cv, R.r.out);
        this.txt(R.nm, ITEMS[R.r.out].name); this.txt(R.kpl, R.r.n > 1 ? `${R.r.n} kpl` : '');
      });
      const r = known.length ? RECIPES[this.recipe] : null;
      this.txt(this.cr.nm, r ? ITEMS[r.out].name : 'Ei vielä reseptejä');
      this.txt(this.cr.kd, r ? ITEMS[r.out].kind + (r.n > 1 ? `, ${r.n} kpl` : '') : 'Kerää tavaraa, niin reseptit tulevat näkyviin.');
      const can = !!r && inv.canCraft(r) && !this.making;
      this.renderNeed(this.cr.need, r);
      this.btn.disabled = !can; this.btn.classList.toggle('teko', !!this.making);
      this.txt(this.btn, this.making ? 'Valmistetaan…' : 'Valmista');
      this.keys.innerHTML = this.touch ? '' : keyRow(chest
        ? [['Pikasiirto', 'Shift+LMB'], ['Puolet käteen', 'RMB'], ['Valitse määrä', 'Ctrl+LMB'], ['Sulje', 'Tab']]
        : [['Pikasiirto', 'Shift+LMB'], ['Käytä / puolita', 'RMB'], ['Vasen käsi', 'F'], ['Pikavalikkoon', '1–8'], ['Pudota maahan', 'Q'], ['Sulje', 'Tab']]);
      this.updStats();
    }
    const ls = this.g.leftSlot();
    for (let i = 0; i < INV_N + (this.chest ? CHEST_N : 0); i++) {
      const c = this.slots[i].el.classList;
      c.toggle('sel', this.sel === i);
      c.toggle('src', this.drag?.i === i);
      c.toggle('active', i === this.g.ui.sel);
      c.toggle('worn', i === ls);
    }
    this.renderInfo();
  }

  renderNeed(el, r) {
    const inv = this.inv, need = Object.entries(r?.need || {});
    const key = need.map(([k, n]) => k + n + ':' + inv.have(k, r.vain)).join() + this.sc;
    if (el._need === key) return;
    el._need = key;
    el.replaceChildren();
    for (const [k, n] of need) {
      const have = inv.have(k, r.vain), row = document.createElement('div');
      row.className = 'nd ' + (have >= n ? 'ok' : 'no');
      row.innerHTML = '<div class="kolo"><canvas class="ic"></canvas></div><div><span class="a"></span><span class="b"></span></div>';
      const cv = row.querySelector('canvas'); this.iconCv(cv, 15);
      this.drawIcon(cv, k);
      this.txt(row.querySelector('.a'), ITEMS[k].name);
      this.txt(row.querySelector('.b'), `${Math.min(have, 999)} / ${n}`);
      el.appendChild(row);
    }
  }

  // tiedot: osoittimen alla oleva esine, muuten valittu tai kädessä oleva (ruutu ei jää koskaan tyhjäksi turhaan)
  renderInfo() {
    const inv = this.inv, I = this.info;
    if (this.chest) return;
    let di = this.drag ? this.drag.i : this.hover ?? this.sel;
    const hit = typeof di === 'number' && !!inv.at(di);
    if (hit) this.recInfo = null;
    // reseptin päällä (tai sen valinnan jälkeen) kortti kertoo valmistuvasta esineestä
    const rk = !hit && this.recInfo;
    if (!hit) di = this.g.ui.sel;
    const s = rk ? { k: rk, n: 1 } : inv.at(di), it = s ? itemInfo(s) : null, icon = s ? vkey(s) : null;
    I.el.classList.toggle('empty', !s);
    this.drawIcon(I.ic, icon);
    this.txt(I.nm, it ? it.name : '');
    this.txt(I.kd, it ? (it.stack > 1 && !rk ? `${it.kind}, ${s.n} / ${it.stack}` : it.kind) : '');
    this.txt(I.ds, it ? it.desc : 'Osoita esinettä, niin näet tiedot.');
    const sk = (icon || '') + '|' + (s?.w || 0) + '|' + this.sc; I.i = rk ? null : di;
    if (I.sp._k !== sk) {
      I.sp._k = sk;
      I.sp.innerHTML = s ? itemStats(s.k, FOODS, s).map(([a, v, f, e]) => f === 'nappi' ? `<button class="ter">${a}</button>` : f === 'valtti' ? `<div class="vlt"><b>${a}</b><b>${v}</b><span>${e}</span></div>` :
        `<div class="st${f == null ? ' t' : ''}"><span>${a}</span>${f != null ? `<div class="palkki" style="--p:${Math.round(Math.min(1, f) * 100)}%"><i></i></div>` : ''}<b>${v}</b></div>`).join('') : '';
    }
  }

  renderFinds() {
    const inv = this.inv, F = this.find;
    this.findEls.forEach((f) => this.drawIcon(f.cv, f.k, !inv.found.has(f.k)));
    const h = typeof this.hover === 'string' && this.hover[0] === 'f' ? this.hover.slice(1) : null, known = h && inv.found.has(h);
    this.txt(F.n, `${Object.keys(ITEMS).filter((k) => inv.found.has(k)).length} / ${Object.keys(ITEMS).length}`);
    this.txt(F.nm, h ? (known ? ITEMS[h].name : 'Tuntematon') : '');
    this.txt(F.kd, known ? ITEMS[h].kind : '');
    this.txt(F.p, h ? (known ? ITEMS[h].desc : 'Et ole löytänyt tätä vielä.') : 'Osoita esinettä, niin näet tiedot.');
    this.recipeRows.forEach((R) => {
      const k = inv.knows(R.r);
      this.drawIcon(R.cv, R.r.out, !k); R.row.classList.toggle('un', !k);
      this.txt(R.a, k ? ITEMS[R.r.out].name + (R.r.n > 1 ? `, ${R.r.n} kpl` : '') : 'Tuntematon');
      this.txt(R.b, k ? Object.entries(R.r.need).map(([q, m]) => `${m} ${ITEMS[q].name.toLowerCase()}`).join(', ')
        : 'Tarvitsee: ' + Object.keys(R.r.need).map((q) => (inv.found.has(q) ? ITEMS[q].name.toLowerCase() : '?')).join(', '));
      if (k && R.r.penkki) this.txt(R.b, R.b.textContent + ' (työpöytä)');
    });
  }

  renderGods() {
    const B = this.g.blessed;
    this.txt(this.godN, `${B.size} / ${GODS.length} herätetty`);
    this.godEls.forEach(({ god, i, el, cv, nm, tt, bl, vs }) => {
      const a = B.has(god.id);
      const key = a ? 'a' : 'n';
      if (cv._k !== key && IMG.seidat) { cv._k = key; const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); blit(g, IMG.seidat, 0, 0, cv.width, cv.height, i * 80, a ? 0 : 80, 80, 80); }
      el.classList.toggle('on', a);
      this.txt(nm, god.name); this.txt(tt, god.title);
      this.txt(bl, a ? god.blessing : 'Ei löydetty vielä.');
      this.txt(vs, a ? god.verse.join('\n') : '');
    });
  }

  // elinvoima ja kestävyys hahmon alla yksinkertaisina palkkeina (pelinäkymän koristeelliset palkit: hud.js)
  updStats() {
    const p = this.g.player, V = this.vit; if (!p) return;
    [[p.hp, p.maxHp], [p.stamina, p.maxSt]].forEach(([v, m], k) => {
      this.txt(V.n[k], `${Math.ceil(v)} / ${Math.round(m)}`); V.i[k].style.setProperty('--p', Math.max(0, Math.min(1, v / m)) * 100 + '%');
    });
  }
  frame(dt) {
    this.statT = (this.statT || 0) - dt;
    if (this.page === 0 && this.statT <= 0) { this.statT = 0.1; this.updStats(); }
  }

  // ---------- hahmon esikatselu (main.js piirtää maailman päälle) ----------
  holeRect() { return this.open && this.page === 0 && !this.chest ? this.view.getBoundingClientRect() : null; }

  // ---------- osoitin ----------
  pop(i) {
    const cv = this.slots[i]?.cv;
    if (!cv) return;
    cv.classList.remove('pop'); void cv.offsetWidth; cv.classList.add('pop');
  }
  tick() { this.snd('klikkaus'); }
  // samat äänet kuin päävalikossa: osoitin kohteen päälle = naps (enintään 90 ms välein), painallus = klikkaus
  snd(name) {
    if (name === 'naps') {
      const t = performance.now();
      if (t - (this.lastNaps || 0) < 90) return;
      this.lastNaps = t;
    }
    this.g.sfx.uiSound(name, name === 'naps' ? MENU_VOL.hover : MENU_VOL.press);
  }
  hoverSnd(el) { el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !this.drag) this.snd('naps'); }); }

  hitAt(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el || !this.root.contains(el)) return null;
    const s = el.closest('.slot:not(.find)');
    if (s) return +s.dataset.i;
    const f = el.closest('.find');
    if (f) return 'f' + f.dataset.f;
    return null;
  }
  // paneelien ja ruutujen ohi (maailma näkyy läpi) pudotettu esine putoaa maahan pelaajan eteen
  outside(e) {
    if (this.page) return false;
    const hit = (el, m) => { const r = el.getBoundingClientRect(); return r.width > 0 && e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m; };
    if (this.slots.some((s) => hit(s.el, 10))) return false;
    return ![...this.root.querySelectorAll('.pg.on > .villa, .tabs, .sulje, .vit, .qty')].some((el) => getComputedStyle(el).display !== 'none' && hit(el, 2));
  }
  throwOut(i) {
    const s = this.inv.at(i);
    if (s && this.g.dropItem(s.k, s.n, s.f || null, s.w)) { this.inv.put(i, null); this.inv.changed(); this.g.ui.inv(this.inv); }
  }
  // Q osoittimen alla olevaan ruutuun: yksi maahan, Shift + Q koko pino (peli kutsuu)
  dropHover(all) {
    const i = this.hover, s = typeof i === 'number' && !this.drag && !this.hand ? this.inv.at(i) : null;
    if (!s) return;
    const n = all ? s.n : 1;
    if (!this.g.dropItem(s.k, n, s.f || null, s.w)) return;
    if ((s.n -= n) <= 0) this.inv.put(i, null);
    this.inv.changed(); this.pop(i); this.render(); this.g.ui.inv(this.inv);
  }
  slotFrom(x, y) { const h = this.hitAt(x, y); return typeof h === 'number' ? h : null; }

  down(e) {
    if (this.qty.i != null) this.closeQty();
    if (this.hand && !this.drag) {   // käsi täynnä: vasen pudottaa, oikea pudottaa yhden
      const i = this.slotFrom(e.clientX, e.clientY);
      if (i != null && (e.button === 0 || e.button === 2)) { e.preventDefault(); this.dropHand(i, e.button === 2); }
      return;
    }
    if (e.button === 2 && !this.drag) {   // hiiren oikea: repussa ruoka syödään, muuten puolet pinosta käteen
      const i = this.slotFrom(e.clientX, e.clientY), s = i != null ? this.inv.at(i) : null, k = s?.k;
      if (!this.chest && i < INV_N && k && FOODS[k]) { e.preventDefault(); if (this.g.eatItem(k, i)) { this.pop(i); this.render(true); } }
      else if (!this.chest && i < INV_N && LEFT_ITEMS.includes(k)) { e.preventDefault(); this.g.toggleLeft(k); this.pop(i); this.render(true); }
      else if (!this.chest && i < INV_N && TYOKALUT[k]?.kesto && s.w > 0) { e.preventDefault(); this.sharpen(i); }
      else if (!this.chest && COOKS[k]) this.g.eatItem(k, i);
      else if (s) { e.preventDefault(); this.takeToHand(i, s.n > 1 ? Math.ceil(s.n / 2) : 1, e.clientX, e.clientY); }
      return;
    }
    if (e.button !== 0 || this.drag) return;
    const i = this.slotFrom(e.clientX, e.clientY);
    if (i == null) return;
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) { this.openQty(i, e.clientX, e.clientY); return; }
    if (e.shiftKey) {   // pikasiirto
      const hit = this.inv.quick(i);
      if (hit.length) { hit.forEach((j) => this.pop(j)); this.tick(false); }
      this.sel = null; this.render();
      return;
    }
    this.press = { i, x: e.clientX, y: e.clientY, id: e.pointerId };
  }

  moveP(e) {
    if (!this.open) return;
    if (this.spin && e.pointerId === this.spin.id) { this.rot += (e.clientX - this.spin.x) * 0.012; this.spin.x = e.clientX; return; }
    const h = this.hitAt(e.clientX, e.clientY);
    if (h !== this.hover) {
      this.hover = h; this.render();
      if (e.pointerType === 'mouse' && (typeof h === 'number' ? this.inv.at(h) : h != null)) this.snd('naps');
    }
    if (this.press && !this.drag && e.pointerId === this.press.id && Math.hypot(e.clientX - this.press.x, e.clientY - this.press.y) > 5 && this.inv.at(this.press.i)) {
      // raahaus alkaa: esine irtoaa ruudusta ja seuraa osoitinta
      const i = this.press.i, s = this.inv.at(i);
      this.drag = { i }; this.sel = null;
      this.drawIcon(this.ghost.querySelector('canvas'), vkey(s));
      this.txt(this.ghost.querySelector('.n'), s.n > 1 ? String(s.n) : '', 'c', '#f4e8d0');
      this.ghost.classList.add('on');
      this.tick(true);
      this.render();
    }
    if (this.drag || this.hand) Object.assign(this.ghost.style, { left: e.clientX - 8.2 * this.sc + "px", top: e.clientY - 8.2 * this.sc + "px" });
    this.ghost.classList.toggle('ulos', !!(this.drag || this.hand) && this.outside(e));   // vihje: Pudota maahan
  }

  up(e) {
    if (!this.open) return;
    if (this.spin && e.pointerId === this.spin.id) { this.spin = null; this.view.classList.remove('grab'); return; }
    if (this.drag) {
      const j = this.slotFrom(e.clientX, e.clientY), i = this.drag.i;
      this.endDrag(false);
      if (j != null && j !== i) { this.inv.move(i, j); this.pop(j); if (this.inv.at(i)) this.pop(i); this.tick(false); }
      else if (j == null && this.outside(e)) this.throwOut(i);
      else this.pop(i);   // pudotus ruutujen väliin: esine palaa paikalleen
      this.press = null; this.render();
      return;
    }
    if (!this.press || e.pointerId !== this.press.id) return;
    const i = this.press.i;
    this.press = null;
    this.click(i);
  }

  click(i) {
    const inv = this.inv;
    if (this.sel == null) {
      if (inv.at(i)) { this.sel = i; this.pop(i); this.tick(true); }
    } else if (this.sel === i) { this.sel = null; this.pop(i); }
    else { const a = this.sel; inv.move(a, i); this.sel = null; this.pop(i); if (inv.at(a)) this.pop(a); this.tick(false); }
    this.render();
  }

  // terä kuntoon: hiiren oikea tai tietoruudun nappi (toimii myös kosketuksella)
  sharpen(i) { if (this.g.sharpen(i)) { this.pop(i); this.render(true); } }

  // ---------- kirstu ----------
  // työpöydän reseptit näkyvät vain sen ääressä
  canMake(r) { return this.inv.knows(r) && (!!this.bench || !r.penkki); }
  setBench(b) {
    if (this.bench === b) return;
    this.bench = b; this.making = null;
    if (b) { if (this.chest) this.setChest(null); this.recipe = Math.max(0, RECIPES.findIndex((r) => r.penkki && this.inv.knows(r))); }
    this.ver = -1; if (this.cr.recs) this.cr.recs.scrollTop = 0;
  }

  setChest(b) {
    this.sel = null; this.endDrag(true);   // käsi palautetaan ennen kuin kirstu vaihtuu
    this.chest = b; this.inv.ext = b ? b.items : null;
    if (this.sc) this.placeMode();
    if (this.open) this.render(true);
  }
  // Ota kaikki: kirstun sisältö reppuun (ensin repun paikat, sitten pikavalikko)
  chestAll() {
    const inv = this.inv, ch = this.chest;
    if (!ch) return;
    let moved = 0;
    for (let j = 0; j < CHEST_N; j++) if (ch.items[j]) moved += inv.quick(INV_N + j).length;
    if (ch.items.some(Boolean)) this.g.ui.toast('Reppu on täynnä.', 'bad');
    if (moved) this.tick(false);
    this.render(true);
  }

  // ---------- käsi: osa pinosta osoittimessa (oikea = puolet, Ctrl + vasen = valittu määrä) ----------
  showHand(x, y) {
    const h = this.hand;
    if (!h) { if (!this.drag) this.ghost.classList.remove('on'); return; }
    this.drawIcon(this.ghost.querySelector('canvas'), vkey(h));
    this.txt(this.ghost.querySelector('.n'), h.n > 1 ? String(h.n) : '', 'c', '#f4e8d0');
    this.ghost.classList.add('on');
    if (x != null) Object.assign(this.ghost.style, { left: x - 8.2 * this.sc + 'px', top: y - 8.2 * this.sc + 'px' });
  }
  takeToHand(i, n, x, y) {
    const s = this.inv.at(i);
    if (!s || n <= 0) return;
    n = Math.min(n, s.n);
    s.n -= n; if (s.n <= 0) this.inv.put(i, null);
    this.hand = { k: s.k, n, from: i, f: s.f, w: s.w }; this.sel = null;
    this.inv.changed(); this.pop(i); this.tick(true);
    this.showHand(x, y); this.render();
  }
  // käden pudotus ruutuun: tyhjään tai samaan esineeseen (loput jäävät käteen), muuten vaihto; one = vain yksi
  dropHand(i, one = false) {
    const h = this.hand, inv = this.inv, t = inv.at(i), max = ITEMS[h.k]?.stack || 1;
    if (i >= INV_N && !inv.ext) return;
    const n = one ? 1 : h.n;
    if (!t) { inv.put(i, cellOf(h, n)); h.n -= n; }
    else if (t.k === h.k && (t.f || null) === (h.f || null)) { const m = Math.min(n, max - t.n); t.n += m; h.n -= m; }
    else if (!one) { inv.put(i, cellOf(h, h.n)); this.hand = { k: t.k, n: t.n, from: i, f: t.f, w: t.w }; }
    if (this.hand.n <= 0) this.hand = null;
    inv.changed(); this.pop(i); this.tick(false);
    this.showHand(); this.render();
  }
  // käsi takaisin (ikkunan sulku): lähtöruutuun, sitten reppuun, sitten kirstuun
  returnHand() {
    const h = this.hand; if (!h) return;
    this.hand = null;
    const inv = this.inv, t = inv.at(h.from), max = ITEMS[h.k]?.stack || 1;
    if (!t) { inv.put(h.from, cellOf(h, h.n)); h.n = 0; }
    else if (t.k === h.k && (t.f || null) === (h.f || null)) { const m = Math.min(h.n, max - t.n); t.n += m; h.n -= m; }
    if (h.n > 0 && !h.f && !h.w) h.n = inv.add(h.k, h.n);
    if (h.n > 0 && (h.f || h.w)) for (let j = 0; j < INV_N && h.n > 0; j++) if (!inv.slots[j]) { inv.slots[j] = cellOf(h, h.n); h.n = 0; }
    if (h.n > 0 && inv.ext) for (let j = 0; j < inv.ext.length && h.n > 0; j++) if (!inv.ext[j]) { inv.ext[j] = cellOf(h, h.n); h.n = 0; }
    inv.changed(); this.showHand();
  }
  openQty(i, x, y) {
    const s = this.inv.at(i), q = this.qty;
    if (!s || s.n < 2) return;
    q.i = i; q.r.max = String(s.n); q.r.value = String(Math.ceil(s.n / 2));
    this.txt(q.n, q.r.value);
    const [sx, sy] = slotPos(i, !!this.chest);
    this.place(q.el, Math.min(sx - 10, W - 92), sy + S + 2, 84, 15);
    q.el.classList.add('on');
    this.tick(true);
  }
  closeQty() { this.qty.el.classList.remove('on'); this.qty.i = null; }
  qtyTake() {
    const q = this.qty, i = q.i;
    if (i == null) return;
    this.closeQty();
    const r = this.qty.el.getBoundingClientRect();
    this.takeToHand(i, +q.r.value, r.left, r.top);
  }

  endDrag(cancel) {
    if (this.drag && cancel) this.pop(this.drag.i);
    this.drag = null;
    if (cancel) { this.returnHand(); this.closeQty?.(); }
    if (!this.hand) this.ghost.classList.remove('on');
  }

  // numeronäppäin inventaarion ollessa auki: kursorin alla oleva esine vaihtaa paikkaa pikavalikon paikan kanssa
  hotkey(n) {
    const i = typeof this.hover === 'number' ? this.hover : this.sel;
    if (i == null || i === n || !this.inv.at(i)) { this.g.ui.selectSlot(n); this.render(); return; }
    this.inv.move(i, n); this.pop(n); if (this.inv.at(i)) this.pop(i);
    this.sel = null; this.tick(false); this.render();
  }

  // Valmistus kestää hetken (2 s, napissa edistymispalkki), joten esineitä ei voi tehdä kerralla valtavia määriä
  craft() {
    const r = RECIPES[this.recipe], inv = this.inv;
    if (!this.canMake(r) || this.making) return;
    if (!inv.hasAll(r.need, r.vain)) { this.g.ui.toast('Aineet eivät riitä.', 'bad'); return; }
    const T = 2000, t0 = performance.now();
    this.making = { r, t0 };
    this.snd('klikkaus');
    this.g.sfx.uiSound('valmRasahdus', MENU_VOL.craft); this.g.sfx.uiSound('valmSaha', MENU_VOL.craft);   // kaksi kerrosta päällekkäin
    this.render(true);
    const step = () => {
      if (!this.making) return;
      if (!this.open) { this.making = null; this.btn.style.removeProperty('--p'); return; }   // reppu suljettiin: keskeytyy
      const p = Math.min(1, (performance.now() - t0) / T);
      this.btn.style.setProperty('--p', p.toFixed(3));
      if (p < 1) { requestAnimationFrame(step); return; }
      this.making = null;
      this.btn.style.removeProperty('--p');
      this.finishCraft(r);
    };
    requestAnimationFrame(step);
  }

  finishCraft(r) {
    const inv = this.inv;
    if (!inv.hasAll(r.need, r.vain)) { this.g.ui.toast('Aineet eivät riitä.', 'bad'); this.render(true); return; }
    const at = inv.craft(r);
    if (at < 0) { this.g.ui.toast('Reppu on täynnä.', 'bad'); return; }
    this.pop(at);
    this.g.ui.toast(`Valmistit: ${ITEMS[r.out].name}${r.n > 1 ? ' ×' + r.n : ''}`, 'good');
    this.render(true);
  }
}
