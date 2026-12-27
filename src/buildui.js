// Rakentaminen (rakennusvalikko): osastot ylhäällä välilehtinä, vasemmalla palat ja asetukset, oikealla valitun
// palan tekninen kortti: mittapiirros tuohella (edestä ja ylhäältä, mitat metreinä) tai pyörivä 3D-malli,
// kantavuus ja aineet. Palojen kuvat ovat joko niiden omia 3D-malleja tai pikselipiirroksia (kytkin 3D-näkymä palojen
// alapuolella). Ulkoasu ja ruudukko ovat samat kuin valikoissa (index.html: .ui): otsikko, osastot ja palat alkavat
// vasemmalta linjalta, ja alarivillä on vaihtuva vanhan kansan rakentamisuskomus.
import * as THREE from 'three';
import { kesto, kestoSuojassa } from './laho.js';
import { toinenPituus, PIECES, BUILD_CATS, BUILD_LORE, WOOD, pieceWood } from './building.js';
import { BP } from './builds.js';
import { palaTuttu, tarkastelu } from './avaus.js';
import { ITEMS } from './inventory.js';
import { itemIcon, renderIcon } from './itemicons.js';
import { installSkin, onSkin, fitUnit, skinVars, panelSkin, pixIcon, blit, dprOf, K, keyRow, keyCap, nappi, paneeli, REUNUS, tarkasteltava } from './uiskin.js';
import { linjaan } from './menu.js';
import { rivi } from './valikko/rivi.js';
import { MENU_VOL } from './audio.js';
import { vihje } from './nappaimet.js';

const PLAN = { w: 130, h: 62 };
const PALA = 264, VALI = REUNUS * 2 + 6;                    // palojen osion leveys ja osioiden väli
// 2D-kuvat ovat suoraan edestä; poikkeukset [kallistus, kierto]: lattiat ylhäältä, portaat ja harja sivulta, katto lappeen puolelta, laveri yläviistosta
const KUVAKULMA = { koysi: [Math.PI / 2, 0], vakipyora: [0, -Math.PI / 2], salpa: [0, 0], astinlauta: [0, -Math.PI / 2], vipu: [0, -Math.PI / 2], lattia: [Math.PI / 2, 0], kivilattia: [Math.PI / 2, 0], portaat: [0, Math.PI / 2], katto: [0, Math.PI], seinasoihtu: [0, -Math.PI / 2], harja: [0, Math.PI / 2], vuode: [Math.PI / 2, 0] };

const NON_STRUCT = PIECES.filter((p) => p.cat && p.id !== 'portti').map((p) => p.id);
// kantavuus kerroksina / ulokepaloina puulaadun menetyksistä (builds.js computeStab)
const stabOf = (p) => { const w = WOOD[pieceWood(p)], k = p.lyhyt || p.metri ? 2 : 1; return { up: Math.floor(k / w.v + 1e-6), out: Math.floor(k / w.h + 1e-6), m: 2 / k, mat: w.name }; };
const fmt = (v) => v.toFixed(1).replace('.', ',');
// Palan luvut kortille ja tarkasteluikkunaan: [nimi, arvo] tai [nimi, null, pisteet 0-5]
export function palanSpeksit(p) {
  const sp = p.spec || {}, S = stabOf(p), kg = (v) => v >= 1000 ? `${fmt(v / 1000)} t` : `${v} kg`;
  return [...(!NON_STRUCT.includes(p.id) && sp.kanto ? [['Kantokyky', kg(sp.kanto)], ['Kantaa ylös', `${S.up} kerrosta, ${S.up * S.m} m`], ['Kantaa ulos', `${S.out} palaa, ${S.out * S.m} m`]] : [['Kantavuus', 'Ei kantava osa']]),
    ...(kesto(p.id) ? [['Kestää ulkona', `enintään ${kesto(p.id)} päivää`], ['Katon alla', `enintään ${kestoSuojassa(p.id)} päivää`]] : [['Käyttöikä', p.id === 'nuotio' ? sp.ika : 'Ei lahoa']]),
    ['Sään kesto', null, sp.saa || 0], ['Lujuus', null, sp.luja || 0]];
}
// Mitat metreinä [leveys, syvyys, korkeus]
export function palanMitat(id) { const P = planOf(id); return ['x', 'z', 'y'].map((a) => P.hi[a] - P.lo[a]); }
export function palanLaji(p) { const S = stabOf(p); return NON_STRUCT.includes(p.id) ? (p.cat === 2 ? 'Kone, ' : 'Kaluste, ') + S.mat.toLowerCase() : S.mat; }

// Palan mittapiirros: mallin laatikoiden särmät ortografisesti (edestä x–y, ylhäältä x–z)
const DUMMY = new Proxy({}, { get: () => new THREE.MeshBasicMaterial() });
const planCache = {};
function planOf(id) {
  if (planCache[id]) return planCache[id];
  const root = new THREE.Group();
  for (const m of (BP[id].kaavio || BP[id].make)(DUMMY)) root.add(m);
  root.updateMatrixWorld(true);
  const edges = [], lo = new THREE.Vector3(Infinity, Infinity, Infinity), hi = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  root.traverse((m) => {
    if (!m.isMesh) return;
    const g = m.geometry; g.computeBoundingBox(); const q = g.boundingBox;
    for (const [x0, y0, z0, x1, y1, z1] of m.userData.osat || [[...q.min, ...q.max]]) {   // yhdeksi verkoksi kootulla mallilla on omat laatikot
      const P = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0).applyMatrix4(m.matrixWorld));
      for (const p of P) { lo.min(p); hi.max(p); }
      for (const [a, c] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) edges.push([P[a], P[c]]);
    }
  });
  return (planCache[id] = { edges, lo, hi });
}

export class BuildUI {
  constructor(game) {
    installSkin();
    this.g = game; this.open = false; this.sc = 0; this.sel = 0; this.cat = 0; this.icons = {}; this.lore = 0;
    const root = this.root = document.createElement('div');
    root.id = 'bld'; root.className = 'ui vp hidden';
    const kytkin = (nimi) => `<button class="kyt"><span>${nimi}</span><i></i></button>`;
    root.innerHTML = `<div class="nav iso">${BUILD_CATS.map((n, i) => `<button class="tab" data-i="${i}"><span>${n}</span></button>`).join('')}</div>
      <div class="osa pal"><div class="ots"><span>Rakentaminen</span></div><div class="pieces"></div>
      <div class="sets">${kytkin('3D-kuvat')}</div></div>
      <div class="osa det"><div class="ots"><span></span><div class="vtog"><button data-m="0">Mitat</button><button data-m="1">3D</button></div></div>
        <div class="pv"><canvas class="plan"></canvas><canvas class="v3d"></canvas></div>
        <div class="mitta"><span>Pituus</span><div class="vtog"><button data-p="0">2 m</button><button data-p="1">1 m</button></div></div>
        <p class="ds"></p><div class="kd"></div><div class="spec"></div><div class="need"></div></div>
      <div class="ali"></div>
      <div class="keys"></div>`;
    document.body.appendChild(root);
    const $ = (q) => root.querySelector(q);
    this.pieces = $('.pieces'); this.tabEls = [...root.querySelectorAll('.tab')];
    this.pal = $('.pal'); this.detEl = $('.det'); this.keys = $('.keys');
    this.det = { nm: $('.det .ots span'), sub: $('.det .kd'), plan: $('.det .plan'), v3d: $('.det .v3d'), pv: $('.det .pv'), ds: $('.det .ds'), spec: $('.det .spec'), need: $('.det .need') };
    this.btn = rivi('Rakenna', { luokka: 'mk', aja: () => this.choose(), vaihtui: (v) => v && this.snd('naps') }); $('.det').append(this.btn);
    tarkasteltava(this.detEl, () => (palaTuttu(this.g.inv, PIECES[this.sel]) ? { pala: PIECES[this.sel].id } : null));
    this.hint = document.createElement('p'); this.hint.className = 'lore';
    this.sulje = rivi('Sulje', { aja: () => this.g.toggleBuild(false), vaihtui: (v) => v && this.snd('naps') }); $('.ali').append(this.sulje); this.sulje.insertAdjacentHTML('beforeend', `<span class="nappain">${keyCap('Esc')}</span>`); root.append(this.hint);
    linjaan($('.pal .ots span')); this.tabEls.forEach((el) => linjaan(el.firstChild));
    // mittakuva / pyörivä 3D-malli (valinta muistetaan)
    this.view = +(localStorage.getItem('saraja-build-view') || 0);
    this.togs = [...root.querySelectorAll('.ots .vtog button')];
    this.mitta = $('.mitta'); this.mitat2 = [...this.mitta.querySelectorAll('button')];
    this.mitat2.forEach((b) => b.addEventListener('click', () => { const p = PIECES[this.sel]; if (!!p.lyhyt === (b.dataset.p === '1')) return; this.valitse(toinenPituus(p.id)); }));
    this.togs.forEach((b) => b.addEventListener('click', () => {
      this.view = +b.dataset.m; try { localStorage.setItem('saraja-build-view', this.view); } catch { /* */ }
      this.snd('klikkaus'); this.render();
    }));
    // palojen kuvat: malli suoraan edestä (2D) tai vinosti (3D); valinta muistetaan
    this.k3d = localStorage.getItem('saraja-palakuvat') !== '2d';   // oletuksena 3D (ohje 552)
    const kuvat3d = () => { this.k3d = !this.k3d; try { localStorage.setItem('saraja-palakuvat', this.k3d ? '3d' : '2d'); } catch { /* */ } };
    this.setBtns = [...root.querySelectorAll('.sets button')];
    const acts = [kuvat3d];
    this.setBtns.forEach((el, i) => el.addEventListener('click', () => { acts[i](); this.snd('klikkaus'); this.render(); }));
    this.tabEls.forEach((el, i) => el.addEventListener('click', () => {
      if (this.cat !== i) { this.cat = i; this.sel = this.eka(i); this.snd('klikkaus'); this.render(); }
    }));
    this.cards = PIECES.map((p, i) => {
      const el = document.createElement('button'); el.className = 'card';
      el.innerHTML = `<canvas class="ic"></canvas><span class="nm">${p.name}</span><span class="cost">${Object.entries(p.cost).map(([k, n]) => `<span data-k="${k}" title="${ITEMS[k]?.name || k}"><canvas class="ic"></canvas>${n}</span>`).join('')}</span>`;
      el.addEventListener('click', () => { const q = PIECES[this.sel]; if (this.sel !== i && q.lyhyt !== p.id) this.valitse((q.lyhyt && toinenPituus(p.id)) || p.id); });
      el.addEventListener('dblclick', () => { if (PIECES[this.sel].lyhyt !== p.id) this.sel = i; this.choose(); });
      tarkastelu(el, 'p:' + p.id, () => (palaTuttu(this.g.inv, p) ? this.g.avaus : null), () => this.merkit());
      tarkasteltava(el, () => (palaTuttu(this.g.inv, p) ? { pala: p.id } : null)); el.querySelectorAll('.cost > span').forEach((c) => tarkasteltava(c, () => ({ k: c.dataset.k })));
      this.pieces.appendChild(el); return el;
    });
    root.querySelectorAll('button:not(.rivi)').forEach((el) => el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.snd('naps'); }));
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('resize', () => { if (this.open) { this.layout(); this.render(); } });
    onSkin(() => { this.sc = 0; if (this.open) { this.layout(); this.render(); } });
  }

  // osaston ensimmäinen tuttu pala
  eka(cat) { const i = PIECES.findIndex((p) => p.cat === cat && palaTuttu(this.g.inv, p)); return i >= 0 ? i : PIECES.findIndex((p) => p.cat === cat); }
  // vihreä merkki uusissa paloissa ja niiden osastossa, kunnes ne on tarkasteltu
  merkit() {
    const n = BUILD_CATS.map(() => 0), A = this.g.avaus;
    PIECES.forEach((p, i) => { const u = !!A && !p.lyhyt && !p.muoto && palaTuttu(this.g.inv, p) && A.uusi('p:' + p.id); this.cards[i].classList.toggle('uutta', u); if (u) n[p.cat]++; });
    this.tabEls.forEach((el, i) => el.classList.toggle('uutta', n[i] > 0));
  }
  valitse(id) { this.sel = PIECES.findIndex((p) => p.id === id); this.snd('klikkaus'); this.render(); }
  snd(name) {
    const t = performance.now();
    if (name === 'naps') { if (t - (this.lastNaps || 0) < 90) return; this.lastNaps = t; }
    this.g.sfx.uiSound(name, name === 'naps' ? MENU_VOL.hover : MENU_VOL.press);
  }
  show(v) {
    this.open = v; this.root.classList.toggle('hidden', !v);
    if (!v) { this.btn.sammu(); this.sulje.sammu(); }
    if (v) {
      const cur = PIECES.findIndex((p) => p.id === this.g.buildSel);
      if (cur >= 0) { this.sel = cur; this.cat = PIECES[cur].cat; }
      if (!palaTuttu(this.g.inv, PIECES[this.sel])) this.sel = this.eka(this.cat);
      this.lore = Math.floor(Math.random() * BUILD_LORE.length);
      this.layout(); this.render();
    }
  }

  layout() {
    const sc = fitUnit(), h = innerHeight / sc, key = sc + ',' + h;
    if (this.sc && key === this.mitat) return;
    this.mitat = key; this.sc = sc; this.icons = {};
    skinVars(this.root, sc);
    // paneelit ovat samalla korkeudella kuin repussa, ja pari on ruudun keskellä
    const y = 32 + REUNUS, kork = h - 14 - REUNUS - y, vas = (innerWidth / sc - PALA - VALI - PLAN.w) / 2, px = (u) => u * sc + 'px';
    [[this.pal, vas, PALA, [kork - 20]], [this.detEl, vas + PALA + VALI, PLAN.w, []]].forEach(([el, x, w, jaot]) => { Object.assign(el.style, { left: px(x), top: px(y), width: px(w), height: px(kork) }); paneeli(el, w, kork, sc, jaot); });
    this.hint.style.left = px(vas);
    panelSkin(this.det.pv, 'tuohi', sc, 3, 3);
    this.cards.forEach((el) => {
      this.iconCv(el.querySelector(':scope > canvas'), 36);
      el.querySelectorAll('.cost canvas').forEach((cv) => this.iconCv(cv, 7));
    });
    const pc = this.det.plan, d = dprOf(); pc.width = Math.round(PLAN.w * sc * d); pc.height = Math.round(PLAN.h * sc * d); pc._k = null;
  }

  iconCv(cv, u) {
    const n = u * this.sc;
    cv.width = cv.height = Math.round(n * dprOf()); cv._k = undefined; cv._u = u;
    Object.assign(cv.style, { width: n + 'px', height: n + 'px' });
  }
  draw(cv, key, make, colors) {
    if (cv._k === key) return;
    cv._k = key;
    const n = cv.width, img = this.icons[key + n] ||= pixIcon(make, cv._u, n, colors), g = cv.getContext('2d');
    g.clearRect(0, 0, n, n); if (img) g.drawImage(img, 0, 0);
  }
  // palan kuva: pelin oma malli näytön tarkkuudella, ei pikseliksi muunnettuna
  drawPiece(cv, id) {
    const k = 'pala:' + id + this.k3d, n = cv.width; if (cv._k === k) return; cv._k = k;
    const kulma = this.k3d ? [0.42, id === 'portaat' ? 2.5 : -0.62] : KUVAKULMA[id] || [0, 0];
    const img = this.icons[k + n] ||= renderIcon(this.g.builds.build(id), n, [...kulma, 0], 0.54), g = cv.getContext('2d');
    g.clearRect(0, 0, n, n); g.drawImage(img, 0, 0);
  }
  drawItem(cv, k) { this.draw(cv, 'e:' + k, (n) => itemIcon(k, n)); }

  // mittapiirros tuohelle: viivat taidepikseleinä (piirustusruudukko 0,5 m, särmät ja mittaviivat), luvut terävänä tekstinä
  drawPlan(id) {
    const cv = this.det.plan, g = cv.getContext('2d'), w = cv.width, h = cv.height, u = w / PLAN.w;
    if (cv._k === id + w) return;
    cv._k = id + w;
    const L = document.createElement('canvas'); L.width = PLAN.w * K; L.height = PLAN.h * K;
    const q = L.getContext('2d', { willReadFrequently: true });
    const P = planOf(id), lo = P.lo, hi = P.hi, dx = hi.x - lo.x, dy = hi.y - lo.y, dz = hi.z - lo.z;
    const k = Math.min(43 / Math.max(dx, 0.5), 36 / Math.max(dy, dz, 0.5)) * K;
    const views = [
      { cx: 41 * K, a: (p) => p.x, b: (p) => p.y, da: dx, db: dy, la: lo.x, lb: lo.y, name: 'Edestä' },
      { cx: 101 * K, a: (p) => p.x, b: (p) => p.z, da: dx, db: dz, la: lo.x, lb: lo.z, name: 'Ylhäältä' },
    ], cy = 30.5 * K, T = [];
    const line = (col, segs) => {   // 1 px viiva ilman pehmennystä (Bresenham)
      q.fillStyle = col;
      for (let [x0, y0, x1, y1] of segs) {
        x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        for (let i = 0; i <= n; i++) q.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1);
      }
    };
    for (const V of views) {
      const x0 = V.cx - V.da * k / 2, y1 = cy + V.db * k / 2, X = (a) => x0 + (a - V.la) * k, Y = (b) => y1 - (b - V.lb) * k;
      const xl = Math.round(X(V.la)), xr = Math.round(X(V.la + V.da)), yb = Math.round(Y(V.lb)), yt = Math.round(Y(V.lb + V.db));
      q.fillStyle = 'rgba(150,88,36,.26)'; q.fillRect(xl, yt, xr - xl, yb - yt);
      const gr = [];
      for (let t = 0.5; t < V.da - 0.01; t += 0.5) gr.push([X(V.la + t), yb, X(V.la + t), yt]);
      for (let t = 0.5; t < V.db - 0.01; t += 0.5) gr.push([xl, Y(V.lb + t), xr, Y(V.lb + t)]);
      line('rgba(92,50,20,.32)', gr);
      line('#2c170c', P.edges.map(([p, r]) => [X(V.a(p)), Y(V.b(p)), X(V.a(r)), Y(V.b(r))]));
      const ya = yb + 4 * K, xa = xl - 4 * K, t = K;   // mittaviivat: leveys alle, korkeus tai syvyys vasemmalle
      line('#7a4a26', [[xl, ya, xr, ya], [xl, ya - t, xl, ya + t], [xr, ya - t, xr, ya + t], [xa, yb, xa, yt], [xa - t, yb, xa + t, yb], [xa - t, yt, xa + t, yt]]);
      T.push([fmt(V.da) + ' m', V.cx / K, ya / K + 4.4, 0], [fmt(V.db) + ' m', V.db * k < 13 * K ? xa / K - 2 : xa / K - 3.4, cy / K, V.db * k < 13 * K ? 1 : 2], [V.name, V.cx / K, 5.4, 3]);
    }
    g.clearRect(0, 0, w, h); blit(g, L, 0, 0, w, h);
    g.font = `600 ${Math.max((this.sc < 1.9 ? 8 : 10) * dprOf(), 4.8 * u).toFixed(1)}px 'EB Garamond', Georgia, serif`; g.textBaseline = 'middle';
    for (const [s, x, y, m] of T) {
      g.fillStyle = m === 3 ? '#5a3216' : '#2c170c'; g.save(); g.translate(x * u, y * u);
      if (m === 2) g.rotate(-Math.PI / 2);
      g.textAlign = m === 1 ? 'right' : 'center'; g.fillText(s, 0, 0); g.restore();
    }
  }

  render() {
    if (!this.open) return;
    const inv = this.g.inv, p = PIECES[this.sel], cls = (el, c, v) => el.classList.toggle(c, !!v);
    this.tabEls.forEach((el, i) => el.setAttribute('aria-selected', i === this.cat));
    this.cards.forEach((el, i) => {
      const q = PIECES[i], vis = q.cat === this.cat && !q.lyhyt && !q.muoto; el.style.display = vis ? '' : 'none'; cls(el, 'on', i === this.sel || p.lyhyt === q.id);
      if (!vis) return;
      cls(el, 'poor', !Object.entries(q.cost).every(([k, n]) => inv.riittaa(k, n)));
      this.drawPiece(el.firstChild, q.id);
      el.querySelectorAll('.cost > span').forEach((c) => { cls(c, 'no', !inv.riittaa(c.dataset.k, q.cost[c.dataset.k])); this.drawItem(c.firstChild, c.dataset.k); });
    });
    this.cards.forEach((el, i) => { const L = !palaTuttu(inv, PIECES[i]); cls(el, 'lukko', L); el.querySelector('.nm').textContent = L ? 'Tuntematon' : PIECES[i].name; });
    this.merkit();
    // tekninen kortti
    const lukko = !palaTuttu(inv, p); cls(this.detEl, 'lukko', lukko); this.btn.disabled = lukko; if (lukko) { this.lukittu(p); return; }
    const D = this.det, P = planOf(p.id);
    D.nm.textContent = p.name; linjaan(D.nm);
    D.sub.textContent = `${palanLaji(p)}. Koko ${fmt(P.hi.x - P.lo.x)} × ${fmt(P.hi.z - P.lo.z)} × ${fmt(P.hi.y - P.lo.y)} m.`;
    this.drawPlan(p.id);
    this.mitta.style.display = toinenPituus(p.id) ? '' : 'none'; this.mitat2.forEach((b) => cls(b, 'on', !!p.lyhyt === (b.dataset.p === '1')));
    cls(D.pv, 'm3d', this.view);
    this.togs.forEach((b) => cls(b, 'on', +b.dataset.m === this.view));
    if (this.view) this.start3d(p.id);
    D.ds.textContent = p.desc;
    const pips = (v) => `<i class="niitit">${[0, 1, 2, 3, 4].map((j) => `<u class="${j < v ? 'on' : ''}"></u>`).join('')}</i>`;
    D.spec.innerHTML = palanSpeksit(p).map(([a, b, n]) => `<div><span>${a}</span><b>${n == null ? b : pips(n)}</b></div>`).join('');
    D.need.innerHTML = Object.entries(p.cost).map(([k, n]) => {
      const have = inv.count(k);
      return `<div class="nd ${inv.riittaa(k, n) ? 'ok' : 'no'}"><span class="a"><canvas class="ic"></canvas>${ITEMS[k]?.name || k}</span><span class="b">${Math.min(have, 999)} / ${n}</span></div>`;
    }).join('');
    Object.keys(p.cost).forEach((k, i) => { const cv = D.need.children[i].querySelector('canvas'); this.iconCv(cv, 8); this.drawItem(cv, k); tarkasteltava(D.need.children[i], () => ({ k })); });
    // asetukset
    this.keys.innerHTML = keyRow([['Valitse pala', 'LMB'], ['Rakenna heti', '2×+LMB'], ['Tarkastele', vihje('tutki')]]);
    this.setBtns[0].setAttribute('aria-checked', this.k3d);
    nappi(this.btn);
    this.hint.textContent = BUILD_LORE[this.lore % BUILD_LORE.length];
  }
  // Tuntematon pala: nimi, piirros ja mitat ovat piilossa, ja puuttuvien aineiden tilalla on kysymysmerkki
  lukittu(p) {
    const D = this.det, g = D.plan.getContext('2d'), w = D.plan.width, h = D.plan.height;
    D.nm.textContent = 'Tuntematon'; linjaan(D.nm); D.sub.textContent = D.spec.innerHTML = ''; this.mitta.style.display = 'none';
    D.ds.textContent = 'Et ole löytänyt vielä kaikkia aineita, joita tähän tarvitaan.';
    D.pv.classList.remove('m3d'); D.plan._k = 'lukko'; g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(44,23,12,.75)'; g.font = `600 ${Math.round(h * 0.5)}px Cinzel, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', w / 2, h * 0.53);
    D.need.innerHTML = Object.keys(p.cost).map((k) => `<div class="nd"><span class="a">${this.g.inv.found.has(k) ? ITEMS[k].name : '?'}</span></div>`).join('');
    this.setBtns[0].setAttribute('aria-checked', this.k3d); this.btn.sammu(); nappi(this.btn); this.hint.textContent = BUILD_LORE[this.lore % BUILD_LORE.length];
  }
  // pyörivä 3D-malli: oma pieni renderöijä (luodaan ensimmäisellä käyttökerralla), pyörii valikon ollessa auki
  start3d(id) {
    const cv = this.det.v3d;
    if (!this.r3d) {
      this.r3d = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
      this.r3d.setPixelRatio(1);
      this.r3d.outputColorSpace = THREE.SRGBColorSpace;
      this.s3d = new THREE.Scene();
      this.s3d.add(new THREE.HemisphereLight(0xfff1d6, 0x5a4430, 2.4));
      const sun = new THREE.DirectionalLight(0xffe8c4, 3.6); sun.position.set(-3, 5, 4); this.s3d.add(sun);
      this.c3d = new THREE.PerspectiveCamera(30, PLAN.w / PLAN.h, 0.1, 100);
    }
    const tark = this.sc * dprOf(); this.r3d.setSize(Math.round(PLAN.w * tark), Math.round(PLAN.h * tark), false);   // näytön tarkkuus
    if (this.m3dId !== id) {
      if (this.m3d) this.s3d.remove(this.m3d);
      const o = this.g.builds.build(id), box = new THREE.Box3().setFromObject(o), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
      const pivot = new THREE.Group(); o.position.sub(c); pivot.add(o); this.s3d.add(pivot);
      this.m3d = pivot; this.m3dId = id;
      // sovitus: pallosäde näkökenttään (fov 30°) pienellä marginaalilla
      const r = sz.length() / 2, d = r / Math.sin(THREE.MathUtils.degToRad(15)) * 1.05;
      this.c3d.position.set(0, d * 0.22, d * 0.975); this.c3d.lookAt(0, 0, 0);
    }
    if (this.raf) return;
    let last = performance.now();
    const loop = (t) => {
      if (!this.open || !this.view) { this.raf = 0; return; }
      this.m3d.rotation.y += (t - last) / 1000 * 0.7; last = t;
      this.r3d.render(this.s3d, this.c3d);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  choose() {
    const p = PIECES[this.sel]; if (!palaTuttu(this.g.inv, p)) return;
    this.g.buildSel = p.id; this.snd('klikkaus'); this.g.toggleBuild(false);
    this.g.ui.toast(`${p.name} valittu.`, 'myth');
  }
}
