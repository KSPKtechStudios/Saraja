// Kehittäjätyökalut (§ tai F2). Toimivat vain, kun ne on kytketty päälle asetuksista (Peli-välilehden alareuna, ohje 539), joten
// näppäin ei voi vahingossa avata niitä tavallisessa pelissä. Toiminnot ovat devtyokalut.js:ssä ja kuvakkeet devkuvat.js:ssä.
//
// Paneeli on oikeassa reunassa ja peli jatkuu sen vieressä: hahmo siirtyy näkyvän alueen keskelle. Napsautus peliin ottaa hiiren
// pelille paneelin jäädessä auki, ja Esc antaa hiiren takaisin. Haku löytää sekä esineet että työkalut.
import * as THREE from 'three';
import { A, onAsetus } from './asetukset.js';
import { ITEMS, FILL_KEYS, itemInfoKey } from './inventory.js';
import { itemIcon, renderIcon } from './itemicons.js';
import { pixIcon, fitUnit, dprOf, paneeli, keyCap } from './uiskin.js';
import { MENU_VOL } from './audio.js';
import { tyokalut, tiedot, kello } from './devtyokalut.js';
import { merkki } from './devkuvat.js';
import { BIOME_NAMES } from './terrain.js';
import { PRESETS } from './weather.js';
import { makeAnimal } from './animals.js';
import { makeHiisi } from './hiisi.js';
import { makeWolf } from './wolves.js';
import { maahisenKuva } from './maahinen.js';
import { janiksenKuva } from './hares.js';
import { valvottajanKuva } from './valvottaja.js';
import { pyovelinKuva } from './pyoveli.js';
import { makeBird } from './wildbirds.js';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const pelk = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');   // haku ei välitä ääkkösten pisteistä
const LAJIT = [['', 'Kaikki'], ['Materiaali', 'Materiaalit'], ['Ruoka', 'Ruoat'], ['Työkalu', 'Työkalut'], ['Ase', 'Aseet'], ['Vaate', 'Vaatteet']];
const lajissa = (o, l) => !l || o.kind === l || (l === 'Ase' && (o.kind === 'Ammus' || o.kind === 'Suoja'));
const MAARAT = [[1, '1'], [10, '10'], [50, '50'], [0, 'Pino']];
const MUISTI = 'saraja-kehittaja';

// olentojen kuvat otetaan pelin omista malleista: [malli, asento]
const OLENNOT = {
  hiisi: [() => makeHiisi().group, [0.05, 0.45, 0]], susi: [() => makeWolf().group, [0.1, 0.95, 0]], maahinen: [maahisenKuva, [0.05, 0.45, 0]], valvottaja: [valvottajanKuva, [0, 0.4, 0]], pyoveli: [() => pyovelinKuva('Valmis', 1.1), [0, 0.35, 0]],
  hirvi: [() => makeAnimal('hirvi').group, [0.08, 0.95, 0]], peura: [() => makeAnimal('peura').group, [0.08, 0.95, 0]], valkoporo: [() => { const m = makeAnimal('valkoporo'); m.group.children.filter((c) => c !== m.inner).forEach((c) => m.group.remove(c)); return m.group; }, [0.08, 0.95, 0]], janis: [janiksenKuva, [0.1, 0.95, 0]],
  ...Object.fromEntries(['harakka', 'varis', 'korppi', 'kuukkeli', 'teeri', 'rastas'].map((k) => [k, [() => makeBird(k).group, [0.1, 0.95, 0]]])),
};

export class DevTools {
  constructor(game) {
    this.g = game; this.open = false; this.painallus = 0;
    this.god = this.fly = this.noFoes = this.axe2 = this.aurora = false; this.speed = this.timeScale = this.fogMul = 1; this.windOverride = null;
    this.fps = 60; this.frames = this.acc = 0; this.maara = 1; this.n = 10; this.laji = '';
    this.kuvat = new Map(); this.jono = []; this.osat = tyokalut(this); this.rivit = [];
    this.kaikki = this.osat.flatMap((s) => s.osat.flatMap(([ots, l]) => l.map((d) => ({ d, avain: pelk(`${d.nm} ${d.haku || ''} ${ots || ''} ${s.nm}`), nimi: pelk(d.nm) }))));
    this.esineet = [...Object.keys(ITEMS), ...FILL_KEYS].map((k) => { const o = itemInfoKey(k); return { k, o, nimi: pelk(o.name), avain: pelk(`${o.name} ${o.kind} ${k}`) }; });
    this.lista = [{ id: 'esineet', nm: 'Esineet', ku: 'esineet' }, ...this.osat, { id: 'tiedot', nm: 'Tiedot', ku: 'tiedot' }];
    this.sivu = (() => { try { return localStorage.getItem(MUISTI); } catch { return null; } })(); if (!this.lista.some((s) => s.id === this.sivu)) this.sivu = 'esineet';

    const root = this.el = el('div', 'vp hidden', `<div class="yla"><h2>Kehittäjätyökalut</h2><button class="kiinni">Sulje${keyCap('§')}</button>
      <label class="haku"><input type="text" spellcheck="false" autocomplete="off" placeholder="Hae esinettä tai työkalua" aria-label="Hae esinettä tai työkalua"><button aria-label="Tyhjennä haku" hidden>×</button></label></div>
      <div class="osiot" role="tablist" aria-orientation="vertical"></div><div class="sisus"></div>
      <div class="ala"><span class="viesti" aria-live="polite"></span><span class="nyt"></span></div>`);
    root.id = 'devtools'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Kehittäjätyökalut'); document.body.appendChild(root);
    const $ = (q) => root.querySelector(q);
    this.sis = $('.sisus'); this.haku = $('.haku input'); this.tyhj = $('.haku button'); this.viesti = $('.viesti'); this.nyt = $('.nyt'); $('.haku').prepend(merkki('haku'));
    this.tabs = this.lista.map((s) => { const b = el('button', '', s.nm); b.setAttribute('role', 'tab'); b.prepend(merkki(s.ku)); b.onclick = () => { this.haku.value = ''; this.snd('klikkaus'); this.avaaSivu(s.id); }; $('.osiot').append(b); return b; });
    this.paalla = el('div', 'paalla'); $('.osiot').append(this.paalla);
    $('.kiinni').onclick = () => this.toggle();
    this.haku.oninput = () => this.piirra(); this.tyhj.onclick = () => { this.haku.value = ''; this.piirra(); this.haku.focus(); };
    root.addEventListener('mousedown', (e) => e.stopPropagation());
    root.addEventListener('contextmenu', (e) => { e.preventDefault(); const b = e.target.closest('.es'); if (b) this.anna(b._es, true); });
    root.addEventListener('pointerover', (e) => { const r = e.target.closest('.r, .lt, .es'); if (r?._sel) this.kerro(r._sel); });
    root.addEventListener('focusin', (e) => { const r = e.target.closest('.r, .lt, .es'); if (r?._sel && e.target.matches(':focus-visible')) this.kerro(r._sel); });
    // hiirellä painettu säädin ei jää valituksi: muuten välilyönti (hyppy ja lento) painaisi sitä uudestaan
    root.addEventListener('click', (e) => { if (e.detail > 0) e.target.closest('button')?.blur(); });
    root.addEventListener('change', (e) => { if (e.target.type === 'range') e.target.blur(); });
    addEventListener('keydown', (e) => this.nappain(e), true);
    onAsetus((k) => { if (k === 'kehittaja' && !A.kehittaja) { this.nollaa(); if (this.open) this.sulje(); } });
  }

  snd(n) { this.g.sfx.uiSound(n, n === 'asetus' ? MENU_VOL.setting : MENU_VOL.press); }
  kerro(t, tulos = false) { this.viesti.textContent = t; this.viesti.classList.toggle('tulos', tulos); }

  // ---------- avaus ja sulkeminen ----------
  toggle() {
    const g = this.g;
    if (this.open) { this.sulje(); if (g.state === 'play' && !g.paused && !g.input.noLock && !g.invOpen && !g.mapOpen && !g.buildOpen) g.resume(); return; }
    if (!A.kehittaja || g.state !== 'play' || g.paused || g.invOpen || g.mapOpen || g.buildOpen) return;
    this.open = true; this.el.classList.remove('hidden'); document.body.classList.add('dev-auki');
    if (document.pointerLockElement) document.exitPointerLock();
    this.asettele(); this.avaaSivu(this.sivu); this.kerro('Napsauta peliä, niin voit pelata paneelin ollessa auki. Esc antaa hiiren takaisin.');
  }
  sulje() {
    this.open = false; this.jono.length = 0; this.el.classList.add('hidden'); document.body.classList.remove('dev-auki'); if (this.el.contains(document.activeElement)) document.activeElement.blur();
    this.g.camera.clearViewOffset(); this.g.resize();
  }
  // pelin kuva siirtyy näkyviin jäävän alueen keskelle
  asettele() {
    const w = this.lev = innerWidth, h = this.kor = innerHeight, sc = fitUnit(), p = this.el.offsetWidth;
    document.documentElement.style.setProperty('--dev', p + 'px'); paneeli(this.el, p / sc + 4, h / sc + 8, sc, [], 2); const c = this.el._pa; c.style.left = '0px'; c.style.top = -4 * sc + 'px';
    if (p < w * 0.85) this.g.camera.setViewOffset(w, h, p / 2, 0, w, h);
  }

  nappain(e) {
    if (!this.open || document.body.classList.contains('aset-auki')) return;
    const c = e.code, sis = this.el.contains(e.target), teksti = sis && e.target.type === 'text';
    if (sis && (c === 'F2' || c === 'Backquote')) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.toggle(); return; }
    if (c === 'Escape' && !document.pointerLockElement && !this.g.invOpen && !this.g.mapOpen && !this.g.buildOpen) {
      e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
      if (this.haku.value) { this.haku.value = ''; this.piirra(); } else if (teksti) e.target.blur(); else this.toggle();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && c === 'KeyF' && !document.pointerLockElement) { e.preventDefault(); e.stopImmediatePropagation(); this.haku.focus(); this.haku.select(); return; }
    if (!sis) return;
    e.stopImmediatePropagation();
    if (e.target === this.haku) {
      if (c === 'Enter' || c === 'NumpadEnter') { e.preventDefault(); this.eka?.click(); } else if (c === 'ArrowDown') { e.preventDefault(); this.sis.querySelector('button, input')?.focus({ focusVisible: true }); }
      return;
    }
    if (e.target._tee && (c === 'Enter' || c === 'NumpadEnter')) { e.preventDefault(); e.target._tee(); return; }
    // nuolet kulkevat laatoissa ja luettelossa paikan mukaan
    const d = { ArrowDown: [0, 1], ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowLeft: [-1, 0] }[c]; if (!d || e.target.tagName === 'INPUT') return;
    e.preventDefault(); const a = e.target.getBoundingClientRect(); let best = null, bs = 1e9;
    for (const b of this.el.querySelectorAll('button:not([hidden]), input')) {
      if (b === e.target) continue; const r = b.getBoundingClientRect(), x = (r.left - a.left) * d[0] + (r.top - a.top) * d[1], y = Math.abs((r.left - a.left) * d[1] + (r.top - a.top) * d[0]);
      if (x > 4 && x + y * 2.5 < bs) { bs = x + y * 2.5; best = b; }
    }
    best?.focus({ focusVisible: true }); best?.scrollIntoView({ block: 'nearest' });
  }

  // ---------- sisältö ----------
  avaaSivu(id) {
    this.sivu = id; try { localStorage.setItem(MUISTI, id); } catch { /* ei lupaa */ }
    this.piirra(); this.sis.scrollTop = 0; this.kerro('');
  }
  piirra() {
    const q = pelk(this.haku.value.trim()); this.tyhj.hidden = !q; this.rivit = []; this.eka = null; this.jono.length = 0; this.sis.replaceChildren();
    this.tabs.forEach((b, i) => b.setAttribute('aria-selected', !q && this.lista[i].id === this.sivu));
    if (q) this.piirraHaku(q); else if (this.sivu === 'esineet') this.piirraEsineet(); else if (this.sivu === 'tiedot') this.piirraTiedot();
    else for (const [ots, l] of this.osat.find((s) => s.id === this.sivu).osat) this.osio(ots, l);
    this.paivita();
  }
  osio(ots, l) {
    if (ots) this.sis.append(el('h3', '', ots));
    let laatat = null;   // peräkkäiset laatat samaan ruudukkoon
    for (const d of l) {
      if (d.t !== 'laatta') { laatat = null; this.sis.append(this.rivi(d)); continue; }
      if (!laatat) this.sis.append(laatat = el('div', 'laatat')); laatat.append(this.laatta(d));
    }
  }
  piirraHaku(q) {
    const osuu = (L) => L.filter((x) => q.split(/\s+/).every((s) => x.avain.includes(s))).sort((a, b) => (b.nimi.startsWith(q) - a.nimi.startsWith(q)) || (b.nimi.includes(q) - a.nimi.includes(q)));
    const E = osuu(this.esineet), T = osuu(this.kaikki);
    const es = () => { if (!E.length) return; this.sis.append(el('h3', '', 'Esineet'), this.maarat(), this.luettelo(E)); }, ty = () => { if (T.length) this.osio('Työkalut', T.map((x) => x.d)); };
    if (T[0]?.nimi.includes(q) && !E[0]?.nimi.includes(q)) { ty(); es(); this.eka = this.sis.querySelector('.kyt, .lt'); } else { es(); ty(); this.eka = this.sis.querySelector('.es') || this.sis.querySelector('.kyt, .lt'); }
    if (!E.length && !T.length) this.sis.append(el('p', 'tyhja', 'Ei osumia. Kokeile lyhyempää sanaa.'));
  }
  piirraEsineet() {
    const laji = el('div', 'laji'); laji.setAttribute('role', 'radiogroup'); laji.setAttribute('aria-label', 'Esineen laji');
    for (const [l, nm] of LAJIT) { const b = el('button', '', nm); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', l === this.laji); b.onclick = () => { this.laji = l; this.snd('klikkaus'); this.piirra(); }; laji.append(b); }
    const L = this.esineet.filter((x) => lajissa(x.o, this.laji));
    const t = el('div', 'laatat'); t.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
    t.append(this.laatta({ nm: this.laji ? `Anna kaikki ${LAJIT.find(([l]) => l === this.laji)[1].toLowerCase()}` : 'Anna kaikkea', sel: 'Jokaista alla näkyvää esinettä valittu määrä, kunnes reppu täyttyy.', tee: () => this.annaKaikki(L) }),
      this.laatta({ nm: 'Tyhjennä reppu', sel: 'Poistaa kaiken repusta ja pikavalikosta. Tätä ei voi perua.', tee: () => { const g = this.g; g.inv.slots.fill(null); g.inv.changed(); g.ui.inv(g.inv); return 'Reppu on tyhjä.'; } }));
    this.sis.append(laji, this.maarat(), t, this.luettelo(L));
  }
  maarat() { return this.rivi({ t: 'valinta', nm: 'Määrä kerralla', v: MAARAT, sel: 'Pino on niin monta kuin yhteen ruutuun mahtuu.', get: () => this.n, set: (v) => { this.n = v; } }); }
  luettelo(L) {
    const e = el('div', 'esineet');
    for (const x of L) {
      const b = el('button', 'es'), t = el('span'), n = el('b'); t.textContent = x.o.name; t.append(el('small', '', x.o.kind)); b._es = x; b._sel = 'Napsautus antaa esineen, ja hiiren oikea painike ottaa sen pois.';
      b.append(this.kuva('e:' + x.k, 15), t, n); b.onclick = () => this.anna(x); e.append(b);
      this.rivit.push(() => { const [k, f] = x.k.split('.'), m = this.g.inv.countFill(k, f || null); n.textContent = m ? m : ''; });
    }
    return e;
  }
  piirraTiedot() {
    const arvot = [];
    for (const [ots, l] of tiedot(this)) { this.sis.append(el('h3', '', ots)); for (const [nm] of l) { const r = el('div', 'r', `<span>${nm}</span><span class="tieto"></span>`); arvot.push(r.lastChild); this.sis.append(r); } }
    const t = el('div', 'laatat'); t.style.marginTop = 'calc(var(--v) * 26)'; t.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
    t.append(this.laatta({ nm: 'Kopioi tiedot', sel: 'Kopioi yllä olevat tiedot ja pelin version leikepöydälle, esimerkiksi virheilmoitusta varten.', tee: () => {
      navigator.clipboard?.writeText([document.getElementById('versio')?.textContent, ...tiedot(this).flatMap(([, l]) => l.map(([a, b]) => `${a}: ${b}`))].join('\n')).catch(() => this.kerro('Selain ei antanut lupaa kopioida.', true)); return 'Tiedot ovat leikepöydällä.'; } }));
    this.sis.append(t); this.rivit.push(() => tiedot(this).flatMap(([, l]) => l).forEach(([, v], i) => { if (arvot[i].textContent !== String(v)) arvot[i].textContent = v; }));
  }

  // ---------- säätimet ----------
  rivi(d) {
    const e = el('div', 'r'); e._sel = d.sel; e.append(el('span', 'l', d.nm));
    if (d.t === 'kytkin') {
      const b = el('button', 'kyt', '<span class="a"></span><i></i>'); b.setAttribute('role', 'switch'); b.setAttribute('aria-label', d.nm); b.id = 'dv-' + d.k;
      b.onclick = () => { d.set(!d.get()); this.snd('asetus'); this.paivita(); }; e.append(b);
      this.rivit.push(() => { const on = d.get(); b.setAttribute('aria-checked', on); b.firstChild.textContent = on ? 'Päällä' : 'Pois'; });
    } else if (d.t === 'valinta') {
      const w = el('div', 'vaih'); w.setAttribute('role', 'radiogroup'); w.setAttribute('aria-label', d.nm);
      const B = d.v.map(([x, nm]) => { const b = el('button', '', nm); b.setAttribute('role', 'radio'); b.onclick = () => { d.set(x); this.snd('asetus'); this.paivita(); }; w.append(b); return b; }); e.append(w);
      this.rivit.push(() => { const x = d.get(); B.forEach((b, i) => b.setAttribute('aria-checked', d.v[i][0] === x)); });
    } else if (d.t === 'liuku') {
      const w = el('div', 'sad', '<span class="a"></span>'), i = el('input'), [a, b, st] = d.r; Object.assign(i, { type: 'range', min: a, max: b, step: st }); i.setAttribute('aria-label', d.nm); w.append(i); e.append(w);
      i.oninput = () => { d.set(+i.value); this.paivita(); };
      if (d.pois) { const o = w.firstChild; o.style.cursor = 'pointer'; o.title = 'Palauta'; o.onclick = () => { d.pois(); this.paivita(); }; }
      this.rivit.push(() => { const v = d.get(); if (document.activeElement !== i) i.value = v; i.style.setProperty('--p', (v - a) / (b - a) * 100 + '%'); w.firstChild.textContent = d.arvo(v); e.classList.toggle('muutettu', !!d.paalla?.()); });
    } else if (d.t === 'kentta') {
      const i = el('input', 'kentta'); Object.assign(i, { type: 'text', placeholder: d.ohje, spellcheck: false }); i.setAttribute('aria-label', d.nm); e.append(i);
      i._tee = () => { this.painallus++; this.kerro(d.tee(i.value), true); };
    }
    return e;
  }
  laatta(d) {
    const b = el('button', 'lt'); b._sel = d.sel; if (d.el) b.append(this.kuva('o:' + d.el, 22)); else if (d.ku) b.append(merkki(d.ku)); b.append(el('span', '', d.nm));
    b.onclick = () => { this.painallus++; this.snd('klikkaus'); const v = d.tee(); this.paivita(); if (v) this.kerro(v, true); };
    if (d.get) this.rivit.push(() => b.classList.toggle('on', d.get()));
    return b;
  }

  // Kuvat piirtyvät jonosta muutama kerrallaan, jotta avaus ei nykäise. u = koko yksikköinä (4 x --v)
  kuva(id, u) {
    const n = Math.round(u * fitUnit() * dprOf()), c = el('canvas'); c.width = c.height = n; const k = id + n, v = this.kuvat.get(k);
    if (v) c.getContext('2d').drawImage(v, 0, 0); else this.jono.push([c, k, id, u, n]); return c;
  }
  piirraKuvia() {
    const t = performance.now();
    while (this.jono.length && performance.now() - t < 7) {
      const [c, k, id, u, n] = this.jono.shift(); let v = this.kuvat.get(k);
      if (!v) {
        const nm = id.slice(2);
        try { v = pixIcon(id[0] === 'e' ? (q) => itemIcon(nm, q) || this.g.invui?.oldIcon?.(nm, q) : (q) => { const [f, asento] = OLENNOT[nm], w = new THREE.Group(); const o = f(); w.add(o); o.traverse((m) => { m.frustumCulled = false; }); return renderIcon(w, q, asento); }, u, n); } catch (e) { console.warn('kuva', nm, e); }
        if (v) this.kuvat.set(k, v); else continue;
      }
      c.getContext('2d').drawImage(v, 0, 0);
    }
  }

  paivita() {
    for (const f of this.rivit) f();
    const g = this.g, P = this.kaikki.map((x) => x.d).filter((d) => (d.paalla ? d.paalla() : d.t === 'kytkin' && d.get())), av = P.map((d) => d.lyhyt?.() || d.nm).join('|');
    if (av !== this.pav) {
      this.pav = av; this.paalla.replaceChildren(); if (P.length) this.paalla.append(el('b', '', 'Päällä nyt'));
      for (const d of P) { const b = el('button', '', d.lyhyt?.() || d.nm); b.setAttribute('aria-label', `Kytke pois: ${d.nm}`); b.onclick = () => { this.palauta(d); this.snd('asetus'); this.paivita(); }; this.paalla.append(b); }
      if (P.length > 1) { const b = el('button', 'kaikki', 'Kaikki pois'); b.onclick = () => { this.nollaa(); this.snd('asetus'); this.paivita(); this.kerro('Kaikki tehosteet ovat pois päältä.', true); }; this.paalla.append(b); }
    }
    this.nyt.innerHTML = `${BIOME_NAMES[g.biome] || ''}, ${PRESETS[g.weather.target].name.toLowerCase()}<br>klo ${kello(g.sky.t)}, ${this.fps.toFixed(0)} kuvaa/s`;
  }
  palauta(d) { if (d.pois) d.pois(); else d.set(false); }
  paallaOlevat() { return this.kaikki.map((x) => x.d).filter((d) => (d.paalla ? d.paalla() : d.t === 'kytkin' && d.get())); }

  // Valinnat tallentuvat maailman mukana ja palaavat, kun peliä jatketaan (ohje 594). Uusi maailma alkaa ilman niitä.
  tilat() { const o = {}; for (const d of this.paallaOlevat()) if (d.k) o[d.k] = d.get(); const s = this.g.weather?.mode; if (s && s !== 'auto') o.saa = s; return Object.keys(o).length ? o : undefined; }
  palautaTilat(o) {
    this.nollaa();
    if (!A.kehittaja) return;
    for (const { d } of this.kaikki) if (d.k && o && d.k in o) d.set(o[d.k]);
    if (o?.saa && PRESETS[o.saa]) this.g.weather.set(o.saa);
  }

  // Kaikki tehosteet pois. Lentävä hahmo lasketaan maahan, ettei se putoa kuoliaaksi.
  nollaa() {
    const p = this.g.player, lensi = this.fly;
    if (this.g.world) for (const { d } of this.kaikki) if (d.paalla ? d.paalla() : d.t === 'kytkin' && d.get()) this.palauta(d);
    if (lensi && p) { const y = Math.max(this.g.world.ground.height(p.pos.x, p.pos.z), 0); if (p.pos.y > y + 2) { p.pos.y = y + 0.1; p.vel.set(0, 0, 0); } }
  }

  // ---------- esineet ----------
  anna(x, pois = false) {
    const g = this.g, inv = g.inv, [k, f] = x.k.split('.'), pino = f ? 1 : ITEMS[k].stack || 1, n = this.n || pino;
    this.snd('klikkaus'); let jai = 0, ote = n;
    if (pois) {
      ote = Math.min(n, inv.countFill(k, f || null)); let j = ote;
      for (let i = inv.slots.length - 1; i >= 0 && j > 0; i--) { const s = inv.slots[i]; if (!s || s.k !== k || (s.f || '') !== (f || '')) continue; const m = Math.min(j, s.n); s.n -= m; j -= m; if (!s.n) inv.slots[i] = null; }
      inv.changed();
    } else if (f) { ote = 1; jai = inv.addCell({ k, n: 1, f }); } else jai = inv.add(k, n) || 0;
    g.ui.inv(inv); this.paivita();
    this.kerro(pois ? (ote ? `${x.o.name}: ${ote} otettiin pois.` : `${x.o.name}: sitä ei ole repussa.`) : jai >= ote ? 'Reppu on täynnä.' : `${x.o.name}: sait ${ote - jai}.${jai ? ' Loput eivät mahtuneet.' : ''}`, true);
  }
  annaKaikki(L) {
    const inv = this.g.inv; let ei = 0;
    for (const x of L) { const [k, f] = x.k.split('.'); if (f) continue; const n = Math.min(this.n || 1e9, ITEMS[k].stack || 1); if ((inv.add(k, n) || 0) > 0) ei++; }   // enintään yksi ruutu esinettä kohden
    this.g.ui.inv(inv); return ei ? `Reppu tuli täyteen, ${ei} esinettä jäi kokonaan tai osin pois.` : 'Esineet ovat repussa.';
  }

  // ---------- apurit työkaluille ----------
  katse() { const v = this.g.camera.getWorldDirection(new THREE.Vector3()).setY(0); return v.lengthSq() > 1e-6 ? v.normalize() : v.set(0, 0, 1); }
  lahin(L) { const p = this.g.player.pos; return L.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; }
  poistaViholliset() { const g = this.g; g.hiisi.clearAll(); g.wolves?.clear(); g.maahiset?.clear(); g.valvottaja?.clear(); g.pyoveli?.clear(); }
  vihollisetPois(v) { this.noFoes = v; if (v) this.poistaViholliset(); else if (this.g.hiisi) this.g.hiisi.spawnT = Math.min(this.g.hiisi.spawnT, 40); }
  kohti(x, z) { const g = this.g, p = g.player, dx = x - p.pos.x, dz = z - p.pos.z; p.facing = Math.atan2(dx, dz); g.camYaw = Math.atan2(-dx, -dz); }

  teleport(x, z) {
    const g = this.g, p = g.player, T = g.world.terrain;
    this.edellinen = [p.pos.x, p.pos.z];
    p.pos.set(x, Math.max(T.height(x, z), 0) + 0.5, z);
    p.vel.set(0, 0, 0);
    g.world.caves.prime(p.pos);
    g.world.preload(x, z, 2);
  }
  toBiome(b) {
    const T = this.g.world.terrain, p = this.g.player.pos;
    for (let r = 20; r < 900; r += 10) for (let a = 0; a < 6.28; a += 0.2) {
      const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, h = T.height(x, z);
      if (h > 0.5 && T.biome(x, z, h) === b && T.normal(x, z).y > 0.9) { this.teleport(x, z); return true; }
    }
    return false;
  }
  // lähin jyrkkä maastonreuna (ei tunturi), pelaaja sen alapuolelle
  kalliolle() {
    const p = this.g.player.pos, T = this.g.world.terrain;
    for (let r = 20; r < 1200; r += 8) for (let a = 0; a < 64; a++) {
      const x = p.x + Math.cos(a / 64 * 6.283) * r, z = p.z + Math.sin(a / 64 * 6.283) * r;
      if (T.height(x, z) < 0.5 || T.mountainMask(x, z) > 0.3) continue;
      const n = T.normal(x, z); if (n.y > 0.72) continue;
      const l = Math.hypot(n.x, n.z); this.teleport(x + n.x / l * 12, z + n.z / l * 12); this.kohti(x, z); return true;
    }
    return false;
  }

  update(dt) {
    const g = this.g; this.frames++; this.acc += dt;
    const puoli = this.acc >= 0.5; if (puoli) { this.fps = this.frames / this.acc; this.frames = 0; this.acc = 0; }
    if (this.god) { const p = g.player; p.hp = p.maxHp; p.stamina = p.maxSt; }
    if (this.aurora && !g.sky.aur && g.sky.night > 0.25) g.sky.startAurora(1, 1e9);
    if (!this.open) return;
    if (g.state !== 'play') { this.sulje(); return; }
    if (!document.body.classList.contains('aset-auki') && (this.lev !== innerWidth || this.kor !== innerHeight || !g.camera.view?.enabled)) { const uusi = this.lev !== innerWidth || this.kor !== innerHeight; this.asettele(); if (uusi) this.piirra(); }
    this.piirraKuvia();
    if (puoli || (this.tick = (this.tick || 0) + 1) % 12 === 0) this.paivita();
  }
}
