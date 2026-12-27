// Hahmo-näkymä (ohje 495, 499): pelaajan tukka, parta, hiusten väri, ihonsävy ja silmät. Avataan päävalikosta ja tauolta, ja valinta näkyy heti
// keskellä olevassa hahmossa. Hahmoa pyöritetään hiirellä, ja rullalla kuva lähenee kasvoihin tai loittonee koko vartaloon.
// Valinnat ja niiden vaikutus peliin ovat ulkonako.js:ssä. Oma piirtäjä luodaan ensimmäisellä avauksella, kuten tarkasteluikkunassa (tutki.js).
import * as THREE from 'three';
import { TUKAT, PARRAT, VIIKSET } from './hiukset.js';
import { VARIT, IHOT, SILMAT, OSAT, U, rivi as arvo, valitse, onUlkonako, karvat, ketjut, asetaHattu } from './ulkonako.js';
import { buildRPModel } from './player.js';
import { playerRP } from './models.js';
import { Karvat, asetaKetjut } from './karvat.js';
import { Ilme } from './ilme.js';
import { installSkin, onSkin, fitUnit, skinVars, dprOf, paneeli, keyRow, keyCap, LINJA, REUNUS } from './uiskin.js';
import { linjaan } from './menu.js';
import { rivi } from './valikko/rivi.js';
import { MENU_VOL } from './audio.js';

const PW = 113, YLA = 32 + REUNUS, ALA = 14 + REUNUS, FOV = 24;
const mix = (a, b, t) => a + (b - a) * t, hex = (h) => '#' + h.toString(16).padStart(6, '0');

const _v = new THREE.Vector3(), _s = new THREE.Vector3();

export class UlkoUI {
  constructor(game) {
    installSkin();
    this.g = game; this.auki = false;
    const root = this.root = document.createElement('div'); root.id = 'hahmo'; root.className = 'ui vp hidden'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Hahmo');
    const ots = (nimi, osa) => `<div class="ots"><span>${nimi}</span><i data-o="${osa}"></i></div>`;
    const savyt = (osa, L) => `<div class="savyt" role="radiogroup">${L.map(([id, nm, c]) => `<button type="button" class="savy" role="radio" data-o="${osa}" data-id="${id}" aria-label="${nm}" style="--s:${hex(Array.isArray(c) ? c[Math.min(2, c.length - 1)] : c)};--s2:${hex(Array.isArray(c) ? c[Math.min(3, c.length - 1)] : c)};--s0:${hex(Array.isArray(c) ? c[Math.max(0, c.length - 4)] : c)}"></button>`).join('')}</div>`;
    const kuvat = (osa, L) => `<div class="kuvat" role="radiogroup">${L.map(([id, nm]) => `<button type="button" class="kolo" role="radio" data-o="${osa}" data-id="${id}" aria-label="${nm}"><canvas></canvas></button>`).join('')}</div>`;
    root.innerHTML = `<canvas class="nayttamo"></canvas><div class="otsake"><h2>Hahmo</h2></div>
      <div class="osa vas">${ots('Tukka', 'tukka')}${kuvat('tukka', TUKAT)}${ots('Väri', 'vari')}${savyt('vari', VARIT)}<div class="kaksi"><div>${ots('Iho', 'iho')}${savyt('iho', IHOT)}</div><div>${ots('Silmät', 'silmat')}${savyt('silmat', SILMAT)}</div></div></div>
      <div class="osa oik">${ots('Parta', 'parta')}${kuvat('parta', PARRAT)}${ots('Viikset', 'viikset')}${kuvat('viikset', VIIKSET)}</div>
      <div class="ali"></div><div class="keys"></div>`;
    document.body.appendChild(root);
    const $ = (q) => root.querySelector(q);
    this.cv = $('.nayttamo'); this.vas = $('.vas'); this.oik = $('.oik'); this.napit = [...root.querySelectorAll('button[data-o]')]; this.nimet = [...root.querySelectorAll('.ots i')];
    root.querySelectorAll('.ots span, h2').forEach((e) => linjaan(e));
    this.arpa = rivi('Arvo hahmo', { aja: () => this.arvo(), vaihtui: (v) => v && this.snd('naps') });
    this.sulkija = rivi('Valmis', { aja: () => this.sulje(), vaihtui: (v) => v && this.snd('naps') }); $('.ali').append(this.arpa, this.sulkija);
    this.sulkija.insertAdjacentHTML('beforeend', `<span class="nappain">${keyCap('Esc')}</span>`);
    $('.keys').innerHTML = matchMedia('(pointer: coarse)').matches ? '' : keyRow([['Pyöritä', 'LMB'], ['Lähennä ja loitonna', 'WHEEL']]);
    root.addEventListener('click', (e) => { const b = e.target.closest('button[data-o]'); if (b && U[b.dataset.o] !== b.dataset.id) { this.snd('asetus'); valitse({ [b.dataset.o]: b.dataset.id }); } });
    root.addEventListener('pointerover', (e) => {   // osoitetun vaihtoehdon nimi näkyy otsikon perässä
      const b = e.target.closest('button[data-o]'); if (b === this.oso) return; this.oso = b; if (b && e.pointerType === 'mouse') this.snd('naps'); this.nimeksi();
    });
    root.addEventListener('focusin', (e) => { const b = e.target.closest('button[data-o]'); if (b?.matches(':focus-visible')) { this.oso = b; this.nimeksi(); } });
    this.cv.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); this.ote = { x: e.clientX, id: e.pointerId, t: performance.now() }; this.v = 0; root.classList.add('grab'); });
    addEventListener('pointermove', (e) => { const O = this.ote; if (!O || e.pointerId !== O.id) return; const t = performance.now(), dx = (e.clientX - O.x) * 0.0085, dt = Math.max(0.004, (t - O.t) / 1000); O.x = e.clientX; O.t = t; this.kulma += dx; this.v += (dx / dt - this.v) * Math.min(1, dt * 24); });
    root.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const m = this.hiiri ||= { px: e.clientX, py: e.clientY }; m.x = e.clientX; m.y = e.clientY; m.paneeli = !!e.target.closest?.('.osa, .ali'); });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { this.ote = null; root.classList.remove('grab'); });
    root.addEventListener('wheel', (e) => { e.preventDefault(); this.zoomT = Math.max(0, Math.min(1, this.zoomT + Math.sign(e.deltaY) * 0.12)); }, { passive: false });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('keydown', (e) => this.nappain(e), true);
    addEventListener('resize', () => { if (this.auki) this.asettele(); }); onSkin(() => { this.mitat = null; if (this.auki) this.asettele(); });
    onUlkonako((k) => { if (!this.auki) return; this.merkit(); if (k.some((x) => x !== 'silmat')) this.kuviksi(k); });
  }
  snd(n) {
    const t = performance.now(); if (n === 'naps') { if (t - (this.viime || 0) < 90) return; this.viime = t; }
    this.g.sfx.uiSound(n, n === 'naps' ? MENU_VOL.hover : n === 'asetus' ? MENU_VOL.setting : MENU_VOL.press);
  }

  avaa() {
    asetaHattu(false);   // tukka näytetään ilman hattua
    if (this.auki || !playerRP) return;
    this.auki = true; this.root.classList.remove('hidden'); this.g.openUis.add('hahmo');
    this.kulma = this.kulmaA = 0.34; this.v = 0; this.zoom = this.zoomT = 0; this.t = 0; this.ote = null; this.oso = null; this.hiiri = null; this.ilme?.alusta();
    this.piirtaja(); this.asettele(); this.merkit(); this.kuviksi();
    this.root.classList.remove('esiin'); void this.root.offsetWidth; this.root.classList.add('esiin');
    this.napit.find((b) => b.dataset.id === U.tukka).focus({ preventScroll: true, focusVisible: false });
    let ed = performance.now(); const ruutu = (t) => { if (!this.auki) return; const dt = Math.min(0.1, (t - ed) / 1000); ed = t; requestAnimationFrame(ruutu); this.askel(dt); }; requestAnimationFrame(ruutu);
  }
  sulje() {
    if (!this.auki) return; const g = this.g;
    this.auki = false; this.jono = []; this.root.classList.add('hidden'); g.openUis.delete('hahmo'); this.sulkija.sammu(); this.snd('klikkaus');
    if (g.state === 'menu') g.menu.lista?.kohdista(); else g.ui.tauko?.kohdista();
  }
  arvo() {
    this.snd('asetus'); const o = {}; for (const k in OSAT) { const L = OSAT[k].filter((r) => r[0] !== U[k]); o[k] = L[Math.floor(Math.random() * L.length)][0]; } valitse(o);
  }
  // Nuolet siirtyvät lähimpään vaihtoehtoon siinä suunnassa, Enter ja välilyönti valitsevat, Esc sulkee
  nappain(e) {
    if (!this.auki || e.ctrlKey || e.metaKey || e.altKey) return; e.stopImmediatePropagation();
    const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
    if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) this.sulje(); return; }
    if (!s) return; e.preventDefault();
    const L = [...this.root.querySelectorAll('button')], a = (document.activeElement?.closest?.('#hahmo button') || L[0]).getBoundingClientRect(), x = a.left + a.width / 2, y = a.top + a.height / 2; let paras = null, pd = 1e9;
    for (const b of L) { const r = b.getBoundingClientRect(), dx = r.left + r.width / 2 - x, dy = r.top + r.height / 2 - y, p = dx * s[0] + dy * s[1], q = Math.abs(dx * s[1]) + Math.abs(dy * s[0]); if (p > 4 && p + q * 2.5 < pd) { pd = p + q * 2.5; paras = b; } }
    if (paras) { paras.focus({ preventScroll: true, focusVisible: true }); this.snd('naps'); }
  }
  merkit() { for (const b of this.napit) { const on = U[b.dataset.o] === b.dataset.id; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); } this.nimeksi(); }
  nimeksi() { for (const i of this.nimet) { const o = i.dataset.o, b = this.oso?.dataset.o === o ? this.oso.dataset.id : U[o], t = arvo(o, b)[1]; if (i.textContent !== t) i.textContent = t; } }

  // ---------- mitoitus ----------
  asettele() {
    const sc = fitUnit(), d = Math.min(2, dprOf()), w = innerWidth / sc, h = innerHeight / sc, px = (u) => u * sc + 'px', key = [sc, w, h, d].join(); if (key === this.mitat) return; this.mitat = key; this.sc = sc;
    skinVars(this.root, sc); this.cv.width = Math.round(innerWidth * d); this.cv.height = Math.round(innerHeight * d); this.R.setSize(this.cv.width, this.cv.height, false);
    const max = h - ALA - YLA, P = [[this.vas, LINJA], [this.oik, w - LINJA - PW]], K = P.map(([el, x]) => { Object.assign(el.style, { left: px(x), top: px(YLA), width: px(PW), height: 'auto' }); return Math.min(max, Math.ceil(el.offsetHeight / sc)); }), top = YLA + (max - Math.max(...K)) / 2;
    P.forEach(([el], i) => { Object.assign(el.style, { height: px(K[i]), top: px(top) }); paneeli(el, PW, K[i], sc); });
  }

  // ---------- kuva ----------
  piirtaja() {
    if (this.R) return;
    const R = this.R = new THREE.WebGLRenderer({ canvas: this.cv, alpha: true, antialias: true }); R.setPixelRatio(1);
    R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NeutralToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    this.cam = new THREE.PerspectiveCamera(FOV, 1, 0.05, 30); this.scene = new THREE.Scene();
    const valot = (S, k) => { const l = (c, i, x, y, z) => { const v = new THREE.DirectionalLight(c, i * k); v.position.set(x, y + 1.7, z); v.target.position.set(0, 1.7, 0); S.add(v, v.target); return v; };
      S.add(new THREE.HemisphereLight(0xe4eaf2, 0x54402f, 1.15 * k)); l(0xaebfd8, 0.7, 3, 0.8, 2.2); l(0xffc48a, 2.2, 2.0, 1.6, -3.2); return l(0xfff4e6, 2.7, -1.9, 2.3, 2.7); };
    const A = valot(this.scene, 1); A.castShadow = true; A.shadow.mapSize.set(2048, 2048); A.shadow.bias = -0.0005; A.shadow.normalBias = 0.004; Object.assign(A.shadow.camera, { left: -1.1, right: 1.1, top: 0.8, bottom: -1.5, near: 0.5, far: 9 });
    // hahmo omilla materiaaleillaan (pelin materiaaleissa on märkyys), mutta samoilla tekstuureilla
    const H = this.H = buildRPModel(), rp = H.rp;
    rp.model.traverse((o) => { if (o.isSkinnedMesh) { o.material = new THREE.MeshPhongMaterial({ map: o.material.map, specular: 0, side: o.material.side }); o.receiveShadow = true; } });
    rp.all.forEach((b, i) => b.quaternion.copy(rp.idleQ[i])); if (rp.idleHip) rp.hip.position.copy(rp.idleHip); H.inner.position.y = 0.9;
    this.ilme = new Ilme(rp, rp.model.getObjectByName('vartalo')); this.scene.add(H.root); this.karvat = new Karvat(rp.model);
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const varjo = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); varjo.rotation.x = -Math.PI / 2; varjo.position.y = 0.012; this.scene.add(varjo);
  }
  // Vaihtoehtojen kuvat: sama hahmo piirretään pieneen ruutuun, yksi ruudunpäivitystä kohden. Tukan kuvissa ei ole partaa.
  kuviksi(k) {
    if (k && !k.some((x) => x === 'vari' || x === 'iho')) k = k.includes('tukka') ? ['parta', 'viikset'] : k.includes('parta') ? ['viikset'] : ['parta'];   // kuvissa näkyvät muut valinnat
    else k = ['tukka', 'parta', 'viikset'];
    const N = this.napit.filter((b) => k.includes(b.dataset.o)); this.jono = [...(this.jono || []).filter((b) => !N.includes(b)), ...N];
  }
  pikkukuva(b) {
    const o = b.dataset.o, S = 128, G = this.karvaG ||= {}, t = o === 'tukka' ? b.dataset.id : U.tukka, p = o === 'parta' ? b.dataset.id : o === 'viikset' ? U.parta : 'ei', w = o === 'viikset' ? b.dataset.id : o === 'parta' ? U.viikset : 'ei', g = G[t + p + w] ||= karvat(t, p, w), T = this.H.rp.model.getObjectByName('tukka'), vanha = T.geometry, R = this.R, root = this.H.root, ry = root.rotation.y, px = root.position.x;
    this.kc ||= new THREE.PerspectiveCamera(20, 1, 0.05, 20); const C = this.kc, tausta = o === 'tukka', v = o === 'viikset', y = tausta ? 1.765 : v ? 1.80 : 1.735, d = tausta ? 1.56 : v ? 0.85 : 1.40;
    T.geometry = g; asetaKetjut(T, g.userData.ketjut); this.karvat.lepo(g.userData.ketjut); root.rotation.y = !tausta ? 0.45 : t === 'sidottu' || t === 'palmikko' ? 2.15 : 0.9; root.position.x = 0; C.position.set(0, y + 0.05, d); C.lookAt(0, y, 0); R.setClearColor(0, 0); R.toneMappingExposure = 1.05;
    R.setViewport(0, 0, S, S); R.setScissor(0, 0, S, S); R.setScissorTest(true); R.clear(); R.render(this.scene, C);
    const c = b.firstElementChild; c.width = c.height = S; c.getContext('2d').drawImage(this.cv, 0, this.cv.height - S, S, S, 0, 0, S, S);
    R.setScissorTest(false); R.setViewport(0, 0, this.cv.width, this.cv.height); T.geometry = vanha; asetaKetjut(T, ketjut); this.karvat.lepo(ketjut); root.rotation.y = ry; root.position.x = px;
  }
  // Kursorin paikka hahmon kasvoista katsottuna: noin puoli metriä kasvojen edessä olevalla tasolla
  kursori(dt) {
    const m = this.hiiri, C = this.cam; if (!m || this.ote || !this.paikka) return null;
    const w = innerWidth, h = innerHeight, v = Math.min(9, Math.hypot(m.x - m.px, m.y - m.py) / h / Math.max(dt, 0.001)); m.px = m.x; m.py = m.y; m.v = (m.v || 0) + (v - (m.v || 0)) * 0.3;
    const p = this.paikka, s = _v.copy(p).project(C), lx = (s.x + 1) / 2 * w, ly = (1 - s.y) / 2 * h, lahi = m.paneeli ? 0 : 1 - Math.hypot(m.x - lx, m.y - ly) / (h * 0.42);
    _s.set(m.x / w * 2 - 1, 1 - m.y / h * 2, 0.5).unproject(C).sub(C.position).normalize(); const t = (p.z + 0.5 - C.position.z) / _s.z; _s.multiplyScalar(t).add(C.position).sub(p);
    let y = Math.atan2(_s.x, _s.z) - this.kulmaA; y = Math.atan2(Math.sin(y), Math.cos(y)); return { y, p: -Math.atan2(_s.y, Math.hypot(_s.x, _s.z)), lahi, liike: m.v };
  }
  askel(dt) {
    this.t += dt;
    if (this.ote) { if (performance.now() - this.ote.t > 90) this.v = 0; } else { this.kulma += this.v * dt; this.v *= Math.exp(-dt * 3); }
    this.zoom += (this.zoomT - this.zoom) * (1 - Math.exp(-dt * 9)); this.kulmaA += (this.kulma - this.kulmaA) * (1 - Math.exp(-dt * 22));
    if (this.jono?.length) this.pikkukuva(this.jono.shift());
    const root = this.H.root; root.rotation.y = 0; root.updateMatrixWorld(true); this.ilme.askel(dt, this.kursori(dt));
    root.rotation.y = this.kulmaA; root.position.x = 0.085 * (1 - this.zoom);
    root.updateMatrixWorld(true); this.karvat.askel(dt, ketjut);
    const w = innerWidth, hh = innerHeight, z = this.zoom, e = 1 - (1 - Math.min(1, this.t / 0.45)) ** 3, nak = mix(1.12, 2.72, z) * (1.06 - 0.06 * e), y = mix(1.70, 1.03, z), d = nak / 2 / Math.tan(FOV / 2 * Math.PI / 180), C = this.cam;
    C.aspect = w / hh; C.setViewOffset(w, hh, 0, -hh * 0.03, w, hh); C.position.set(0, y + d * 0.055, d); C.lookAt(0, y, 0); C.updateProjectionMatrix();
    this.R.toneMappingExposure = 0.55 + 0.5 * e; this.R.setClearColor(0, 0); this.R.render(this.scene, C); this.paikka = this.ilme.luut[4][0].getWorldPosition(this.paikka || new THREE.Vector3());
  }
}
