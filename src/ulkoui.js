// Hahmo-näkymä (ohje 495): pelaajan tukka, parta, hiusten väri, ihonsävy ja silmät. Avataan päävalikosta ja tauolta, ja valinta näkyy heti
// keskellä olevassa hahmossa. Hahmoa pyöritetään hiirellä, ja rullalla kuva lähenee kasvoihin tai loittonee koko vartaloon.
// Valinnat ja niiden vaikutus peliin ovat ulkonako.js:ssä. Oma piirtäjä luodaan ensimmäisellä avauksella, kuten tarkasteluikkunassa (tutki.js).
import * as THREE from 'three';
import { VARIT, IHOT, SILMAT, OSAT, U, rivi as arvo, valitse, onUlkonako, paaKuva, hiusKuva, paaGeo, vartaloGeo, tukkaGeo, partaGeo, hahmoTekstuurit } from './ulkonako.js';
import { buildRPModel } from './player.js';
import { playerRP } from './models.js';
import { installSkin, onSkin, fitUnit, skinVars, dprOf, paneeli, keyRow, keyCap, LINJA, REUNUS } from './uiskin.js';
import { linjaan } from './menu.js';
import { rivi } from './valikko/rivi.js';
import { MENU_VOL } from './audio.js';

const PW = 113, YLA = 32 + REUNUS, ALA = 14 + REUNUS, FOV = 24, KUVA = 56;   // KUVA = pikkukuvan koko taidepikseleinä
const mix = (a, b, t) => a + (b - a) * t, hex = (h) => '#' + h.toString(16).padStart(6, '0');
// mistä suunnasta pikkukuvan pää näkyy (asteina): takana sidotut tukat takaviistosta
const SUUNTA = { ponnari: 118, nuttura: 112, palmikko: 138, ajeltu: 112 };

export class UlkoUI {
  constructor(game) {
    installSkin();
    this.g = game; this.auki = false; this.jono = [];
    const root = this.root = document.createElement('div'); root.id = 'hahmo'; root.className = 'ui vp hidden'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Hahmo');
    const ots = (nimi, osa) => `<div class="ots"><span>${nimi}</span><i data-o="${osa}"></i></div>`, kuvat = (osa) => `<div class="kuvat" role="radiogroup">${OSAT[osa].map(([id, nm]) => `<button type="button" class="kolo" role="radio" data-o="${osa}" data-id="${id}" aria-label="${nm}"><canvas></canvas></button>`).join('')}</div>`;
    const savyt = (osa, L) => `<div class="savyt" role="radiogroup">${L.map(([id, nm, c]) => `<button type="button" class="savy" role="radio" data-o="${osa}" data-id="${id}" aria-label="${nm}" style="--s:${hex(Array.isArray(c) ? c[Math.min(2, c.length - 1)] : c)};--s2:${hex(Array.isArray(c) ? c[Math.min(3, c.length - 1)] : c)};--s0:${hex(Array.isArray(c) ? c[Math.max(0, c.length - 4)] : c)}"></button>`).join('')}</div>`;
    root.innerHTML = `<canvas class="nayttamo"></canvas><div class="otsake"><h2>Hahmo</h2></div>
      <div class="osa vas">${ots('Tukka', 'tukka')}${kuvat('tukka')}${ots('Hiusten väri', 'vari')}${savyt('vari', VARIT)}</div>
      <div class="osa oik">${ots('Parta', 'parta')}${kuvat('parta')}<div class="kaksi"><div>${ots('Iho', 'iho')}${savyt('iho', IHOT)}</div><div>${ots('Silmät', 'silmat')}${savyt('silmat', SILMAT)}</div></div></div>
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
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { this.ote = null; root.classList.remove('grab'); });
    root.addEventListener('wheel', (e) => { e.preventDefault(); this.zoomT = Math.max(0, Math.min(1, this.zoomT + Math.sign(e.deltaY) * 0.12)); }, { passive: false });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('keydown', (e) => this.nappain(e), true);
    addEventListener('resize', () => { if (this.auki) this.asettele(); }); onSkin(() => { this.mitat = null; if (this.auki) this.asettele(); });
    onUlkonako((k) => { if (!this.auki) return; this.merkit(); if (k.some((x) => x !== 'tukka' && x !== 'parta' && x !== 'silmat')) this.kuviksi(); });
  }
  snd(n) {
    const t = performance.now(); if (n === 'naps') { if (t - (this.viime || 0) < 90) return; this.viime = t; }
    this.g.sfx.uiSound(n, n === 'naps' ? MENU_VOL.hover : n === 'asetus' ? MENU_VOL.setting : MENU_VOL.press);
  }

  avaa() {
    if (this.auki || !playerRP) return;
    this.auki = true; this.root.classList.remove('hidden'); this.g.openUis.add('hahmo');
    this.kulma = this.kulmaA = 0.34; this.v = 0; this.zoom = this.zoomT = 0; this.t = 0; this.ote = null; this.oso = null; this.rapays = 1.5;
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
    this.cam = new THREE.PerspectiveCamera(FOV, 1, 0.05, 30); this.scene = new THREE.Scene(); this.kscene = new THREE.Scene(); this.kcam = new THREE.PerspectiveCamera(11, 1, 0.1, 10);
    const valot = (S, k) => { const l = (c, i, x, y, z) => { const v = new THREE.DirectionalLight(c, i * k); v.position.set(x, y + 1.7, z); v.target.position.set(0, 1.7, 0); S.add(v, v.target); return v; };
      S.add(new THREE.HemisphereLight(0xe4eaf2, 0x54402f, 1.15 * k)); l(0xaebfd8, 0.7, 3, 0.8, 2.2); l(0xffc48a, 2.2, 2.0, 1.6, -3.2); return l(0xfff4e6, 2.7, -1.9, 2.3, 2.7); };
    const A = valot(this.scene, 1); valot(this.kscene, 1.1); A.castShadow = true; A.shadow.mapSize.set(2048, 2048); A.shadow.bias = -0.0005; A.shadow.normalBias = 0.004; Object.assign(A.shadow.camera, { left: -1.1, right: 1.1, top: 0.8, bottom: -1.5, near: 0.5, far: 9 });
    // hahmo omilla materiaaleillaan (pelin materiaaleissa on märkyys), mutta samoilla tekstuureilla
    const T = hahmoTekstuurit(), mat = (map, vc) => new THREE.MeshPhongMaterial({ map, specular: 0, vertexColors: vc }), m = { paa: mat(T.paa, false), hius: mat(T.hius, true) }, H = this.H = buildRPModel(m), rp = H.rp;
    rp.model.traverse((o) => { if (o.isSkinnedMesh) { if (o.material.map === T.vartalo) o.material = mat(T.vartalo, false); o.receiveShadow = true; } });
    rp.all.forEach((b, i) => b.quaternion.copy(rp.idleQ[i])); if (rp.idleHip) rp.hip.position.copy(rp.idleHip); H.inner.position.y = 0.9;
    this.lepo = [rp.sp2, rp.sp3, rp.neck, rp.head, rp.lidL, rp.lidR].map((b) => [b, b.quaternion.clone()]); this.scene.add(H.root);
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const varjo = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); varjo.rotation.x = -Math.PI / 2; varjo.position.y = 0.012; this.scene.add(varjo);
    this.kpaa = new THREE.Mesh(paaGeo(), mat(null, false)); this.khius = new THREE.Mesh(paaGeo(), mat(null, true)); this.kvartalo = new THREE.Mesh(vartaloGeo(), mat(T.vartalo, false)); this.kscene.add(this.kpaa, this.khius, this.kvartalo);
    this.kc = Object.assign(document.createElement('canvas'), { width: KUVA * 2, height: KUVA * 2 });
  }
  // Pikkukuvat valitulla värillä ja iholla. Yksi tai kaksi kuvaa ruutua kohden, jotta näkymä avautuu heti.
  kuviksi() { this.jono = [...this.napit.filter((b) => b.dataset.o === 'tukka' || b.dataset.o === 'parta')]; this.kpaat?.forEach((t) => t.dispose()); this.kpaat = new Map(); this.kmap?.dispose(); this.kmap = hiusKuva(U.vari); this.khius.material.map = this.kmap; this.khius.material.needsUpdate = true; }
  pikkukuva(b) {
    const parta = b.dataset.o === 'parta', id = b.dataset.id, u = parta ? { ...U, tukka: 'siili', parta: id } : { ...U, tukka: id, parta: 'ajettu' }, geo = parta ? partaGeo(id) : tukkaGeo(id), av = [arvo('tukka', u.tukka)[2], u.tukka === 'potta', arvo('parta', u.parta)[2]].join();
    if (!this.kpaat.has(av)) this.kpaat.set(av, paaKuva(u)); this.kpaa.material.map = this.kpaat.get(av); if (!this.oli) { this.oli = true; this.kpaa.material.needsUpdate = true; }
    this.khius.visible = !!geo; if (geo) this.khius.geometry = geo;
    const a = (parta ? 28 : SUUNTA[id] ?? 36) * Math.PI / 180, pitka = !parta && (id === 'pitka' || id === 'palmikko' || id === 'ajeltu'), y = parta ? 1.655 : pitka ? 1.69 : 1.735, ko = parta ? 0.30 : pitka ? 0.36 : 0.31, d = ko / 2 / Math.tan(5.5 * Math.PI / 180), C = this.kcam;
    this.kpaa.rotation.y = this.khius.rotation.y = this.kvartalo.rotation.y = -a; C.position.set(0, y + 0.03, 0.01 + d); C.lookAt(0, y, 0.01);
    const R = this.R, n = KUVA * 2, cv = b.firstChild; R.toneMappingExposure = 1; R.setRenderTarget(null); R.setViewport(0, 0, n, n); R.setScissor(0, 0, n, n); R.setScissorTest(true); R.setClearColor(0, 0); R.clear(); R.render(this.kscene, C); R.setScissorTest(false);
    const g = this.kc.getContext('2d'); g.clearRect(0, 0, n, n); g.drawImage(this.cv, 0, this.cv.height - n, n, n, 0, 0, n, n); R.setViewport(0, 0, this.cv.width, this.cv.height);
    if (cv.width !== KUVA) cv.width = cv.height = KUVA; const k = cv.getContext('2d'); k.clearRect(0, 0, KUVA, KUVA); k.imageSmoothingEnabled = true; k.imageSmoothingQuality = 'high'; k.drawImage(this.kc, 0, 0, KUVA, KUVA);
  }
  askel(dt) {
    this.t += dt;
    for (let i = 0; i < 2 && this.jono.length; i++) this.pikkukuva(this.jono.shift());
    if (this.ote) { if (performance.now() - this.ote.t > 90) this.v = 0; } else { this.kulma += this.v * dt; this.v *= Math.exp(-dt * 3); }
    this.zoom += (this.zoomT - this.zoom) * (1 - Math.exp(-dt * 9)); this.kulmaA += (this.kulma - this.kulmaA) * (1 - Math.exp(-dt * 22));
    // hengitys ja räpäytys
    const h = Math.sin(this.t * 1.5), root = this.H.root, L = this.lepo; root.rotation.y = 0; root.updateMatrixWorld(true); for (const [b, q] of L) b.quaternion.copy(q);
    this.rapays -= dt; const lk = this.rapays < 0.16 ? Math.sin(Math.PI * Math.max(0, this.rapays) / 0.16) : 0; if (this.rapays <= 0) this.rapays = 2 + Math.random() * 4;
    for (const [i, k] of [[0, 0.007 * h], [1, 0.009 * h], [2, -0.006 * h], [3, -0.05 - 0.008 * h], [4, lk * 1.0], [5, lk * 1.0]]) kierra(L[i][0], k);
    root.rotation.y = this.kulmaA; root.position.x = 0.028 * (1 - this.zoom);
    const w = innerWidth, hh = innerHeight, z = this.zoom, e = 1 - (1 - Math.min(1, this.t / 0.45)) ** 3, nak = mix(1.0, 2.72, z) * (1.06 - 0.06 * e), y = mix(1.735, 1.03, z), d = nak / 2 / Math.tan(FOV / 2 * Math.PI / 180), C = this.cam;
    C.aspect = w / hh; C.setViewOffset(w, hh, 0, -hh * 0.03, w, hh); C.position.set(0, y + d * 0.055, d); C.lookAt(0, y, 0); C.updateProjectionMatrix();
    this.R.toneMappingExposure = 0.55 + 0.5 * e; this.R.setClearColor(0, 0); this.R.render(this.scene, C);
  }
}
const _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
// luu kiertyy hahmon sivuttaisakselin ympäri
function kierra(b, k) { if (!k) return; b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(_p); _q.setFromAxisAngle(X, k); b.quaternion.premultiply(_p.clone().invert().multiply(_q).multiply(_p)); }
