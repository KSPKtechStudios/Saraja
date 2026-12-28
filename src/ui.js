import { FOODS, foodTime } from './food.js';
import { ITEMS, vkey } from './inventory.js';
const ITEMS_NAME = (k) => ITEMS[k]?.name || k;
// HUD ja valikot (DOM-pohjainen käyttöliittymä).
import { Lista } from './valikko/lista.js';
import { PixelHud, HOTBAR_N } from './hud.js';
import { InvUI } from './invui.js';
import { AsetusUI } from './asetusui.js';
import { UlkoUI } from './ulkoui.js';
import { onAsetus } from './asetukset.js';
import { tayta } from './nappaimet.js';
import { linjaan } from './menu.js';
import { keyRow, ikkuna, fitUnit } from './uiskin.js';
const PI2 = Math.PI * 2;
const wrap = (a) => { while (a > Math.PI) a -= PI2; while (a < -Math.PI) a += PI2; return a; };

export class UI {
  constructor(game) {
    this.g = game;
    this.$ = (id) => document.getElementById(id);
    this.last = {};
    this.toastBox = this.$('toasts');
    this.hud = new PixelHud();
    this.invui = new InvUI(game);
    this.sel = 0;
    this.lastT = performance.now();
    this.$('pause').onclick = (e) => { if (!e.target.closest('.palsta')) game.resume(); };   // napsautus pelin päälle jatkaa
    this.runeTimer = null;
    this.asetukset = new AsetusUI(game); this.hahmo = new UlkoUI(game);
    onAsetus((k) => { if (!k || k === 'napit') this.hintKey = null; });   // vihjeet uusilla näppäimillä
  }

  set(el, prop, val) {
    const key = el.id + prop;
    if (this.last[key] === val) return;
    this.last[key] = val;
    if (prop === 'width') el.style.width = val; else el[prop] = val;
  }

  showMenu() {
    this.$('menu').classList.remove('hidden');
    this.$('hud').classList.add('hidden');
    this.g.menu?.setActive(true);
  }
  hideMenu() {
    this.hud.scale();
    this.$('menu').classList.add('hidden');
    this.$('hud').classList.remove('hidden');
    this.g.menu?.setActive(false);
  }
  toggleSettings(v) {
    if (v ?? !this.asetukset.auki) this.asetukset.avaa(); else this.asetukset.sulje();
  }
  showPause(v) {
    const p = this.$('pause'), g = this.g; if (v === !p.classList.contains('hidden')) return;
    p.classList.toggle('hidden', !v); this.tauko?.pois(); this.tauko = null; if (!v) return;
    this.tauko = new Lista({ nimi: 'Tauko', alku: 'jatka', esc: null, aani: g.menu.aani, paalla: () => g.state === 'play' && !this.asetukset.auki && !this.hahmo.auki, kohdat: [
      { id: 'jatka', nimi: 'Jatka', aja: () => g.resume() }, { id: 'hahmo', nimi: 'Hahmo', aja: () => this.hahmo.avaa() }, { id: 'asetukset', nimi: 'Asetukset', aja: () => this.toggleSettings(true) },
      { id: 'valikko', nimi: 'Päävalikkoon', aja: () => g.valikkoon() } ] });
    linjaan(p.querySelector('h2')); p.querySelector('.sisus').append(this.tauko.el); this.tauko.kohdista();
  }
  showDeath(v) { linjaan(this.$('death').querySelector('h2')); this.$('death').classList.toggle('hidden', !v); }
  showWin() {
    const w = this.$('win'), g = this.g, jatka = () => { if (!this.voitto) return; this.voitto.pois(); this.voitto = null; w.classList.add('hidden'); g.resume(); };
    if (this.voitto) return;
    this.voitto = new Lista({ nimi: 'Sampo herää', esc: jatka, aani: g.menu.aani, paalla: () => !this.asetukset.auki, kohdat: [{ id: 'jatka', nimi: 'Jatka matkaa', aja: jatka }] });
    linjaan(w.querySelector('h2')); w.querySelector('.sisus').append(this.voitto.el); w.classList.remove('hidden'); this.voitto.kohdista();
  }

  bars(p) {
    const now = performance.now(), dt = Math.min(0.1, (now - this.lastT) / 1000);
    this.lastT = now;
    this.hud.vitalsUpdate(p.hp, p.maxHp, p.stamina, p.maxSt, dt, p.maxHp - (p.bonusHp || 0), p.maxSt - (p.bonusSt || 0));
    this.bonusIcons(p);
  }
  // pikavalikko = repun paikat 0–7
  inv(inv) {
    const p = this.g.player; if (p?.left && !inv.count(p.left)) p.left = null;   // vasemman käden esine annettiin pois tai putosi
    for (const o in p?.puku || {}) if (p.puku[o] && !inv.count(p.puku[o])) p.puku[o] = null;   // samoin vaate
    const ls = this.g.leftSlot?.() ?? -1, pp = this.g.pukuPaikat?.() || [];
    const items = inv.slots.slice(0, HOTBAR_N).map((s, i) => (s ? { key: vkey(s), count: s.n, on: i === ls || pp.includes(i) } : null));
    this.hud.hotbarUpdate(items, this.sel);
    if (this.invui.open) this.invui.render();
  }
  // hiiren rulla tai edellinen ja seuraava paikka: valinta siirtyy, mutta ruokaa ei syödä
  askel(d) { this.selectSlot((((this.sel + d) % HOTBAR_N) + HOTBAR_N) % HOTBAR_N); }
  // user: pelaaja valitsi itse (kosketusnäytön napautus) -> ruoka syödään saman tien
  selectSlot(i, user = false) {
    if (!(i >= 0 && i < HOTBAR_N)) return;
    const k = this.g.inv.slots[i]?.k;
    this.sel = i;
    if (user && k && FOODS[k]) this.g.eatItem(k, i);
  }
  // Ruokabonukset: kuvake sen palkin perässä, jota bonus pidentää (kestävyys tai elinvoima); kehä = jäljellä oleva aika
  food(p) { this.foodP = p; }
  bonusIcons(p) {
    const v = this.$('vitals');
    if (!v || !this.hud.bonusAnchor) return;
    this.bonusEl ||= [];
    const list = Array.isArray(p.buffs) ? p.buffs : [], n = { hp: 0, st: 0 };
    for (let i = 0; i < 3; i++) {
      const b = list[i];
      let el = this.bonusEl[i];
      if (!el) {
        el = this.bonusEl[i] = document.createElement('div'); el.className = 'bonus';
        el.innerHTML = '<i></i><canvas width="28" height="28"></canvas>'; v.appendChild(el);
      }
      el.style.display = b ? '' : 'none';
      if (!b) continue;
      const sd = FOODS[b.k].hp ? 'hp' : 'st', A = this.hud.bonusAnchor(sd), sz = Math.round(A.s + 4), x = A.x + n[sd]++ * (sz + 3);
      const pos = `${x.toFixed(0)}|${A.y.toFixed(0)}|${sz}`;
      if (el._pos !== pos) { el._pos = pos; Object.assign(el.style, { left: x.toFixed(0) + 'px', top: A.y.toFixed(0) + 'px', width: sz + 'px', height: sz + 'px' }); }
      const cv = el.querySelector('canvas');
      if (cv._k !== b.k) { cv._k = b.k; const g = cv.getContext('2d'); g.clearRect(0, 0, 28, 28); g.drawImage(this.invui.iconImg(b.k, 28), 0, 0); }
      const r = Math.max(0, b.t / foodTime(b.k));
      el.querySelector('i').style.setProperty('--p', (r * 100).toFixed(1));
      el.classList.toggle('low', r < 0.15);
      el.title = `${ITEMS_NAME(b.k)}: ${Math.ceil(b.t / 60)} min jäljellä`;
    }
  }
  // oikean käden esine; vasempaan käteen otettu ei ole samalla oikeassa (ellei niitä ole kahta)
  selectedItem() { const k = this.g.inv.slots[this.sel]?.k || null; return k && k === this.g.player?.left && this.g.inv.count(k) < 2 ? null : k; }
  prompt(text) {
    const el = this.$('prompt');
    this.set(el, 'innerHTML', text || '');
    el.style.display = text ? '' : 'none';
  }
  info(paikka, aika) {   // paikan nimi häipyy ja uusi nousee tilalle, kun uudessa paikassa on oltu hetki (ohje 464)
    const [b, s] = this.$('info').children, T = performance.now();
    if (!b.textContent) { b.textContent = paikka; this.paikka = paikka; }
    if (paikka === this.paikka) this.paikkaT = 0;
    else if (paikka !== this.paikkaU || !this.paikkaT) { this.paikkaU = paikka; this.paikkaT = T; }
    else if (T - this.paikkaT > 700) {
      this.paikka = paikka; this.paikkaT = 0; b.classList.add('vaihtuu'); clearTimeout(this.paikkaA);
      this.paikkaA = setTimeout(() => { b.textContent = this.paikka; b.classList.remove('vaihtuu'); }, 520);
    }
    if (s.textContent !== aika) s.textContent = aika;
  }
  // Näppäinvihjeet: [[toiminto, näppäin]]. Uudet rivit ponnahtavat esiin; DOM päivitetään vain muuttuessa.
  keyHints(list) {
    const key = list.map((r) => r.join(':')).join('|');
    if (key === this.hintKey) return;
    const before = new Set((this.hintKey || '').split('|')), first = this.hintKey == null;
    this.hintKey = key;
    this.$('help').innerHTML = keyRow(list, (r) => !first && !before.has(r.join(':')));
  }

  status(text) { this.set(this.$('status'), 'innerHTML', text); }
  toast(text, cls = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + cls;
    el.textContent = text;
    this.toastBox.prepend(el);
    setTimeout(() => el.classList.add('fade'), 4200);
    setTimeout(() => el.remove(), 5000);
    while (this.toastBox.children.length > 6) this.toastBox.lastChild.remove();
  }

  rune(god) {
    const el = this.$('rune');
    const hex = '#' + god.color.toString(16).padStart(6, '0');
    el.querySelector('h2').textContent = god.name;
    el.querySelector('h2').style.color = hex;
    el.querySelector('.title').textContent = god.title;
    el.querySelector('pre').textContent = god.verse.join('\n');
    el.querySelector('.bless').textContent = tayta(god.blessing);
    el.classList.remove('hidden', 'fade'); const s = el.querySelector('.bless'); ikkuna(el, [(s.offsetTop - parseFloat(getComputedStyle(s).marginTop) / 2) / fitUnit()]);
    clearTimeout(this.runeTimer);
    this.runeTimer = setTimeout(() => { el.classList.add('fade'); setTimeout(() => el.classList.add('hidden'), 900); }, 9000);
  }

  blessings(gods) {
    const html = gods.map((g) => `<span><i style="--c:#${g.color.toString(16).padStart(6, '0')}"></i>${g.name}</span>`).join('');
    this.set(this.$('blessings'), 'innerHTML', html);
  }

  hurt(maara = 12) {   // näytön reunat hehkuvat punaisina sitä vahvemmin, mitä kovempi osuma oli (ohje 591)
    const el = this.$('vignette'); el.style.setProperty('--osuma', Math.min(1, 0.42 + maara / 50).toFixed(2));
    el.classList.remove('hit');
    void el.offsetWidth;
    el.classList.add('hit');
  }
}

// Pikselikuvakkeet tilavaikutuksille (12 x 14, piirretään kerran)
const FX_ICONS = {};
export function fxIcon(name) {
  if (FX_ICONS[name]) return FX_ICONS[name];
  const D = {
    drop: ['.....11.....', '....1221....', '....1221....', '...122331..', '...1223331.', '..12233331.', '..12233331.', '.1223333331', '.1243333331', '.1244333331', '.1224333331', '..12233331.', '...122221..', '....1111...'],
    fire: ['.....1......', '....121.....', '....1221....', '...12321..1.', '..1233321.1.', '..12334321.1', '.123344321..', '.1233443211.', '.12334443321', '.12334443321', '..123444321.', '..12333321..', '...122221...', '....1111....'],
  }[name];
  const pal = name === 'drop' ? { 1: '#0e2238', 2: '#2f6fa8', 3: '#5aa6e0', 4: '#d8f0ff' } : { 1: '#3a1206', 2: '#b8380e', 3: '#f08a1e', 4: '#ffe27a' };
  const c = document.createElement('canvas'); c.width = 12; c.height = 14;
  const x = c.getContext('2d');
  D.forEach((row, y) => [...row].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, y, 1, 1); } }));
  return (FX_ICONS[name] = c.toDataURL());
}

