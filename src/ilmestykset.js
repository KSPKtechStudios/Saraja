// Valkoisen poron ensikohtaaminen ja haltijoiden ilmestykset (ohjeet 513-516 ja 616).
// Poro näkyy vain yöllä. Ensimmäisen kerran se näyttäytyy 2.-5. yönä: hohtaa kaukana, huomaa pelaajan ja pakenee pimeään. Vasta sen jälkeen
// haltijat alkavat joskus näkyä kaukana: Ahti kohoaa aamulla vedestä, ja Ukko näkyy myrskyn pilvissä salaman välähtäessä.
// Peli ei ilmoita näistä mitään. Hahmot ovat valmiiksi asetettuja siluetteja pelaajan mallista, joten mitään ei luoda kesken pelin.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { playerRP } from './models.js';
import { karvat } from './ulkonako.js';

import { hehkuKuva } from './textures.js';
import { tapionHahmo } from './tapio.js';
import { Reitti, vuorossa, johda, VUORO } from './johdatus.js';

const { sin, cos, min, max, abs, PI, hypot, random } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => min(b, max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, rnd = (a, b) => a + random() * (b - a);
export const hash = (n) => { const h = sin(n * 91.7 + 4.1) * 43758.5453; return h - Math.floor(h); };
export const YOT_TAPIO = 8;   // Tapion seita: näin monta yötä selvittävä ennen kuin se voi herätä (ohje 516)

// ---------- Siluetit ----------
// Luun suunta maailmassa: luu käännetään niin, että se osoittaa lapsensa kautta annettuun suuntaan.
export function osoita(luut, luu, lapsi, x, y, z) {
  const a = luut(luu), b = luut(lapsi), p = a.getWorldPosition(V()), d = b.getWorldPosition(V()).sub(p).normalize(), q = new THREE.Quaternion().setFromUnitVectors(d, V(x, y, z).normalize()), w = a.getWorldQuaternion(new THREE.Quaternion()), v = a.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  a.quaternion.copy(v.multiply(q.multiply(w))); a.updateMatrixWorld(true);
}
// Vartalo ja karvat yhdeksi pistejoukoksi annetussa asennossa. L = kuinka paljon kohta hulmuaa (0..1).
export function asento(aseta) {
  const m = SkeletonUtils.clone(playerRP.scene || playerRP), P = [], L = [], v = V(); m.updateMatrixWorld(true); const luut = (n) => { let f = null; m.traverse((o) => { if (o.isBone && o.name.endsWith('_' + n)) f = o; }); return f; };
  aseta(luut); m.updateMatrixWorld(true);
  m.traverse((o) => {
    if (!o.isSkinnedMesh || o.userData.vaate) return; const tukka = o.name === 'tukka'; if (tukka) { o.geometry = karvat('pitka', 'pitka'); o.skeleton.boneInverses = o.skeleton.boneInverses.map(() => o.skeleton.boneInverses[0]); } o.skeleton.update();
    const g = o.geometry, A = g.attributes.position, n = g.index ? g.index.count : A.count, paa = luut('head');
    const M = tukka ? new THREE.Matrix4().multiplyMatrices(paa.matrixWorld, o.skeleton.boneInverses[0]).multiply(o.bindMatrix) : null;
    for (let i = 0; i < n; i++) { const k = g.index ? g.index.getX(i) : i; v.fromBufferAttribute(A, k); const y0 = v.y; if (tukka) v.applyMatrix4(M); else { o.applyBoneTransform(k, v); v.applyMatrix4(o.matrixWorld); } P.push(v.x, v.y, v.z); L.push(tukka ? ss(1.64, 1.42, y0) : 0); }
  });
  const kohta = (n) => luut(n).getWorldPosition(V()); return { P, L, kohta };
}
export const kolmio = (o, a, b, c, l) => { for (const [p, q] of [[a, l[0]], [b, l[1]], [c, l[2]]]) { o.P.push(p.x, p.y, p.z); o.L.push(q); } };
// Suippo sauva a -> b, säteet r0 ja r1 (kolme sivua riittää siluetille)
export function sauva(o, a, b, r0, r1, l0 = 0, l1 = l0) { const d = b.clone().sub(a).normalize(), s = V(0, 0, 1).cross(d); if (s.lengthSq() < 1e-4) s.set(1, 0, 0); s.normalize(); const t = d.clone().cross(s), k = (p, r, i) => p.clone().addScaledVector(s, cos(i * 2.094) * r).addScaledVector(t, sin(i * 2.094) * r); for (let i = 0; i < 3; i++) { const p = k(a, r0, i), q = k(a, r0, i + 1), u = k(b, r1, i), w = k(b, r1, i + 1); kolmio(o, p, q, u, [l0, l0, l1]); kolmio(o, q, w, u, [l0, l1, l1]); } }
// Pitkä parta: leuasta alas ja vähän eteen lähtevät suipot suortuvat
function parta(o, pituus) { const h = o.kohta('head'); for (let i = 0; i < 15; i++) { const x = (i / 14 - 0.5) * 0.17, l = pituus * (1 - abs(x) * 5) * (0.8 + hash(i) * 0.35), a = V(h.x + x, h.y + 0.02 - abs(x) * 0.1, h.z + 0.09); sauva(o, a, a.clone().add(V(x * 0.5, -l, 0.05 + hash(i + 9) * 0.05)), 0.028, 0.003, 0.05, 0.9); } }

function teeAhti() {
  const o = asento((l) => { osoita(l, 'upperarm_r', 'lowerarm_r', -0.85, -0.12, 0.35); osoita(l, 'lowerarm_r', 'hand_r', -0.25, 0.95, 0.25); osoita(l, 'upperarm_l', 'lowerarm_l', 0.75, -0.6, 0.3); osoita(l, 'lowerarm_l', 'hand_l', 0.45, -0.75, 0.5); });
  const h = o.kohta('head'), k = o.kohta('hand_r'); parta(o, 0.62);
  for (let i = 0; i < 15; i++) { const a = i / 15 * 2 * PI, r = 0.105, p = V(h.x + sin(a) * r, h.y + 0.13, h.z + 0.01 + cos(a) * r * 1.1), l = 0.2 + 0.16 * hash(i + 30) + 0.08 * max(0, cos(a)); sauva(o, p, p.clone().add(V(sin(a) * 0.09, l, cos(a) * 0.07)), 0.017, 0.002, 0, 0.12); }   // kaislakruunu
  const s = V(k.x, 0.2, k.z + 0.03), y = k.y + 0.75; sauva(o, s, V(s.x, y, s.z), 0.022, 0.018);   // ahingas
  sauva(o, V(s.x - 0.17, y - 0.02, s.z), V(s.x + 0.17, y - 0.02, s.z), 0.016, 0.016); for (const [x, l] of [[-0.17, 0.3], [0, 0.42], [0.17, 0.3]]) sauva(o, V(s.x + x, y - 0.03, s.z), V(s.x + x * 1.05, y + l, s.z), 0.019, 0.002);
  for (const [n, m] of [['upperarm_r', 'lowerarm_r'], ['lowerarm_r', 'hand_r'], ['upperarm_l', 'lowerarm_l'], ['lowerarm_l', 'hand_l']]) { const a = o.kohta(n), b = o.kohta(m); for (let i = 0; i < 6; i++) { const p = a.clone().lerp(b, (i + 0.4) / 6), l = 0.14 + 0.3 * hash(i * 7 + p.x * 50); sauva(o, p, p.clone().add(V((hash(i + 60) - 0.5) * 0.06, -l, 0)), 0.026, 0.003, 0.1, 0.8); } }   // vesikasvit käsivarsilta
  return o;
}
function teeUkko(isku) {
  const o = asento((l) => {
    if (isku) { osoita(l, 'upperarm_r', 'lowerarm_r', -0.6, -0.35, 0.75); osoita(l, 'lowerarm_r', 'hand_r', -0.1, -0.75, 0.65); } else { osoita(l, 'upperarm_r', 'lowerarm_r', -0.75, 0.62, -0.15); osoita(l, 'lowerarm_r', 'hand_r', -0.12, 0.95, -0.3); }
    osoita(l, 'upperarm_l', 'lowerarm_l', 0.8, -0.25, 0.5); osoita(l, 'lowerarm_l', 'hand_l', 0.5, 0.05, 0.85); osoita(l, 'upperleg_r', 'lowerleg_r', -0.1, -0.8, 0.55); osoita(l, 'lowerleg_r', 'foot_r', -0.02, -0.9, -0.5);
  });
  parta(o, 0.78); const k = o.kohta('hand_r'), e = o.kohta('lowerarm_r'), d = isku ? V(-0.1, -0.55, 0.85) : V(0.1, 0.85, -0.5), a = k.clone().addScaledVector(d.normalize(), -0.12), b = k.clone().addScaledVector(d, 0.62), s = V(0, 0, 1).cross(d).normalize(), t = d.clone().cross(s); sauva(o, a, b, 0.024, 0.024);
  const c = b.clone().addScaledVector(d, -0.05); for (const w of [t, s]) { sauva(o, c.clone().addScaledVector(w, -0.0), c.clone().addScaledVector(t, 0.3), 0.13, 0.17); sauva(o, c.clone(), c.clone().addScaledVector(t, -0.3), 0.13, 0.17); }   // vasara
  // viitta: hartioista taakse ja alas, liepeet repaleiset
  const hr = o.kohta('upperarm_r'), hl = o.kohta('upperarm_l'), R = 9, Q = 7, p = (i, j) => { const u = i / R, v = j / Q, q = hr.clone().lerp(hl, u); return V(q.x + (u - 0.5) * v * 0.7, q.y + 0.06 - v * 1.3 - (j === Q ? 0.25 * hash(i + 80) : 0), q.z - 0.1 - v * (0.3 + 0.16 * sin(u * 9))); };
  for (let i = 0; i < R; i++) for (let j = 0; j < Q; j++) { const l0 = j / Q, l1 = (j + 1) / Q; kolmio(o, p(i, j), p(i + 1, j), p(i, j + 1), [l0, l0, l1]); kolmio(o, p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), [l0, l1, l1]); }
  return o;
}

const PINTA = {
  vertexShader: `attribute vec3 toinen; attribute float loysa; uniform float siirto, aika, tuuli; varying float vY; varying vec3 vN;
  void main() { vec3 p = mix(position, toinen, siirto); float a = loysa * tuuli; p.x += a * (0.10 * sin(aika * 1.3 + p.y * 5.0) + 0.05 * sin(aika * 2.9 + p.y * 11.0 + p.x * 7.0)); p.z -= a * (0.12 + 0.07 * sin(aika * 1.7 + p.x * 6.0)); p.y += a * 0.05 * sin(aika * 2.1 + p.x * 8.0);
    vec4 w = modelMatrix * vec4(p, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }`,
  // Läpinäkyvyys rasterina: päällekkäiset osat eivät tummu, ja ääriviiva hajoaa pikseleiksi usvaan
  fragmentShader: `uniform vec3 vari, vari2; uniform float nakyy, pohja, haive, huippu; varying float vY;
  float b2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); } float b4(vec2 a) { return b2(0.5 * a) * 0.25 + b2(a); }
  void main() { if (vY < pohja) discard; float h = clamp((vY - pohja) / haive, 0.0, 1.0), a = nakyy * h; if (a <= b4(gl_FragCoord.xy) + 0.03) discard; gl_FragColor = vec4(mix(vari2, vari, clamp((vY - pohja) / huippu, 0.0, 1.0)), 1.0); }`,
};
function hahmo(a, b = a) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.P, 3)); g.setAttribute('toinen', new THREE.Float32BufferAttribute(b.P, 3)); g.setAttribute('loysa', new THREE.Float32BufferAttribute(a.L, 1));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...PINTA, uniforms: { siirto: { value: 0 }, aika: { value: 0 }, tuuli: { value: 1 }, vari: { value: new THREE.Color() }, vari2: { value: new THREE.Color() }, nakyy: { value: 0 }, pohja: { value: -1e4 }, haive: { value: 1 }, huippu: { value: 1 } }, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false }));
  m.frustumCulled = false; m.renderOrder = 6; return m;
}
function pilviKuva() {   // salaman valaisema pilvi: rosoinen, tummia aukkoja
  const n = 96, cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'), D = c.createImageData(n, n), k = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), f = (t) => t * t * (3 - 2 * t), h = (i, j) => hash((X + i) * 17.3 + (Y + j) * 71.9), u = f(x - X), v = f(y - Y); return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = hypot(x - n / 2, (y - n / 2) * 1.35) / (n / 2), s = k(x / 15, y / 9) * 0.6 + k(x / 7 + 9, y / 4) * 0.4, a = max(0, 1 - r) ** 1.2 * clamp(s * 2.2 - 0.45, 0, 1.2); D.data.set([255, 255, 255, min(255, Math.round(a * 10) / 10 * 255)], (y * n + x) * 4); }
  c.putImageData(D, 0, 0); const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; return t;
}
let siluetit = null;

export class Ilmestykset {
  constructor(game, save) {
    this.g = game; const d = save?.ilmestykset || {}; this.nahty = d.nahty || 0; this.yot = d.yot ?? max(0, (save?.day || 1) - 1); this.viime = d.viime || {}; this.vihainen = d.vihainen || 0;
    this.poro = null; this.nyt = null; this.t = rnd(15, 30); this.kuoli = false;
    this.heratty = d.heratty || 0; this.yoNro = 0; this.eiYona = -1; this.valmiina = 0;
    siluetit ||= (() => { const ahti = hahmo(teeAhti()), ukko = hahmo(teeUkko(false), teeUkko(true)), pilvi = new THREE.Sprite(new THREE.SpriteMaterial({ map: pilviKuva(), color: 0xbcd2ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); pilvi.renderOrder = 5; const salama = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(14 * 6 * 3), 3)), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3.4, 4), side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: false })); salama.frustumCulled = false; salama.renderOrder = 7; return { ahti, ukko, pilvi, salama, tapio: tapionHahmo(), usva: new THREE.Sprite(new THREE.SpriteMaterial({ map: hehkuKuva(), color: 0x9fb8ae, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })) }; })();
    // Kaikki ovat mukana alusta asti ja piirtyvät hetken latauksessa, jotta varjostimet ovat valmiina
    for (const k in siluetit) { const m = siluetit[k]; m.scale.setScalar(1e-4); m.position.set(game.player.pos.x, game.player.pos.y, game.player.pos.z); m.visible = true; game.scene.add(m); } this.lammin = 6;
  }
  toJSON() { return { nahty: this.nahty, yot: this.yot, viime: this.viime, vihainen: this.vihainen, heratty: this.heratty }; }
  /** Tapion seita voi herätä vasta, kun poro on nähty ja öitä on selvitty tarpeeksi. */
  get tapio() { return this.nahty > 0 && this.yot >= YOT_TAPIO; }
  yoVaihtui(yo) { if (yo) { this.kuoli = false; this.yoNro++; } else if (!this.kuoli) this.yot++; }

  update(dt) {
    const g = this.g; if (this.lammin > 0 && --this.lammin === 0) for (const k in siluetit) siluetit[k].visible = false;
    if (this.poro) { if (this.poro.reitti) this.johtaa(dt); else this.poroAskel(dt); }
    if (this.herays) this.hehkuu(dt);
    if (this.nyt) { this.nyt.t += dt; if (this[this.nyt.k === 'tapio' ? 'tapio_' : this.nyt.k](this.nyt, dt)) this.lopeta(); }
    if (dt <= 0 || (this.t -= dt) > 0) return; this.t = 4;
    if (this.poro || this.nyt || g.uni.t >= 0 || g.world.caves?.inside || g.sky.cave > 0.05 || !g.player.alive) return;
    const pv = g.sky.day, t = g.sky.t, yo = g.sky.night > 0.8;
    if (!this.nahty) { if (yo && pv >= 2 && pv > this.vihainen && random() < (pv >= 5 ? 0.35 : 0.04)) this.poroTulee(); return; }
    if (yo && this.eiYona !== this.yoNro && pv > this.vihainen && random() < 0.16) { const s = vuorossa(this); if (s && this.kutsu(s)) return; }
    const w = g.weather, vali = (k) => pv - (this.viime[k] ?? -9) >= 3;
    if (t > 0.225 && t < 0.33 && w.cur.rain < 0.1 && vali('ahti') && random() < (w.cur.mist > 0.2 ? 0.12 : 0.05)) this.alkaa('ahti');
    else if (g.sky.night > 0.35 && (g.biome === 2 || g.biome === 6) && vali('tapio') && random() < 0.04) this.alkaa('tapio');
    else if (w.cur.rain > 0.75 && w.target === 'myrsky' && vali('ukko') && random() < 0.05) this.alkaa('ukko');
  }

  katse() { return this.g.camera.getWorldDirection(V()).setY(0).normalize(); }

  // ---------- Valkoinen poro ----------
  poroTulee(pakko = false) {
    const g = this.g, T = g.world.terrain, A = g.animals, P = g.player.pos, d0 = this.katse(), a0 = Math.atan2(d0.x, d0.z); let paras = null, pp = -1e9;
    for (let i = 0; i < 26; i++) { const a = a0 + rnd(-0.75, 0.75), r = rnd(22, 32), x = P.x + sin(a) * r, z = P.z + cos(a) * r, y = T.height(x, z); if (y < 0.7 || T.normal(x, z).y < 0.85 || g.world.nearbyItems(x, z, 1.4).some((q) => q.r > 0.1)) continue; const nak = A.los({ pos: V(x, y, z), S: { legLen: 0.8 }, s: 1.2, graze: 0 }, g.player), p = nak * 3 + clamp((y - P.y) * 0.12, -1, 1) - abs(a - a0) * 0.6; if ((nak > 0.6 || pakko) && p > pp) { pp = p; paras = [x, z]; } }
    if (!paras) return false;
    const a = A.luo('valkoporo', paras[0], paras[1]); a.facing = Math.atan2(P.x - a.pos.x, P.z - a.pos.z) + (random() < 0.5 ? 1 : -1) * rnd(0.7, 1.2); a.ohjattu = this; this.poro = { a, pakko, t: 0, nakyi: 0, f: 0, vaihe: 'katsoo', ensi: !this.nahty || pakko }; return true;
  }
  poroAskel(dt) {
    const g = this.g, q = this.poro, a = q.a, P = g.player.pos; if (!g.animals.list.includes(a)) { this.poro = null; return; }
    q.t += dt; const dx = a.pos.x - P.x, dz = a.pos.z - P.z, d = hypot(dx, dz), c = g.camera, v = V(a.pos.x, a.pos.y + 1, a.pos.z).sub(c.position).normalize(), osuu = v.dot(c.getWorldDirection(V())) > 0.955;
    if (q.vaihe === 'katsoo') {
      q.f = min(1, q.f + dt / 3); a.state = 'alert'; a.seen = true; a.aw = 1; a.graze = 0; a.tgtSpeed = 0; a.tx = P.x; a.tz = P.z; a.t = 5;
      if (osuu && q.f > 0.5 && (a.vis = g.animals.los(a, g.player)) > 0.3) q.nakyi += dt;
      if (q.nakyi > 1.2 && !this.nahty) { this.nahty = g.sky.day; g.save(); }
      const lahi = d < 15, aamu = g.sky.night < 0.6 && !q.pakko;
      if (q.nakyi > (q.ensi ? 2.2 : 6) || lahi || q.saikahti || q.t > 70 || aamu) { q.vaihe = 'lahtee'; q.t = 0; q.pako = q.ensi && q.nakyi > 0.6; q.kiire = lahi || q.saikahti; const s = Math.atan2(dx, dz) + rnd(-0.5, 0.5); const m = q.pako ? 160 : 60; a.target = { x: a.pos.x + sin(s) * m, z: a.pos.z + cos(s) * m }; }
    } else {
      a.state = 'walk'; a.leaving = true; a.seen = false; a.aw = 0; a.tgtSpeed = q.pako ? a.S.flee : q.kiire ? 4.2 : 1.1; const alku = q.pako ? 3.2 : q.kiire ? 0.8 : 4; if (q.t > alku) { q.f -= dt / (q.pako ? 1.1 : q.kiire ? 0.9 : 1.6); this.usvaksi(a, dt); }   // ensi kerralla laukkaa pois ja hohto katoaa pimeään
      if (q.f <= 0) { g.animals.poista(a); this.poro = null; this.t = 60; return; }
    }
    a.hohto.f = clamp(q.f, 0, 1); a.hohto.kauko = clamp((d - 10) / 30, 0, 1);
  }
  /** Poro hajoaa usvaksi (ohje 622): kiehkurat irtoavat koko kehosta, jatkavat hetken sen liikettä ja jäävät leijumaan maan ylle. */
  usvaksi(a, dt, k = 1) {
    this.uk = (this.uk || 0) + dt * 75 * k; const S = this.g.campfires.smoke, sx = sin(a.facing), sz = cos(a.facing), v = a.speed || 0;
    for (; this.uk > 1; this.uk--) { const u = rnd(-0.85, 0.85), h = random(), w = rnd(-0.22, 0.22), e = 0.5 + 0.5 * random(); S.emit(a.pos.x + sx * u + sz * w, a.pos.y + 0.1 + h * 1.25, a.pos.z + sz * u - sx * w, { size: 0.35, grow: 1.7 + random(), life: 4.5 + random() * 3, heat: 0, alpha: 0.2, color: h > 0.7 ? 0x8099b2 : 0x4a5f76, vel: [sx * v * e, -0.35 - h * 0.5, sz * v * e], drag: 1.1 }); }
  }
  /** Poroa ei voi satuttaa: se haihtuu, eikä näyttäydy moneen päivään. */
  osui(a) { const g = this.g; this.usvaksi(a, 0.9); g.animals.poista(a); this.poro = null; this.vihainen = g.sky.day + 4; g.save(); }

  /** Onko eläin keskellä kuvaa ja näkyvissä. */
  osuu(a) { const c = this.g.camera, v = V(a.pos.x, a.pos.y + 1, a.pos.z).sub(c.position).normalize(); return v.dot(c.getWorldDirection(V())) > 0.93 && (a.vis = this.g.animals.los(a, this.g.player)) > 0.3; }

  // ---------- Johdattaminen seidalle (johdatus.js) ----------
  seuraava() { return VUORO.map((id) => this.g.world.seitas.find((s) => s.god.id === id)).find((s) => s && !s.awake); }
  kutsu(s, pakko = false) {
    if (!this.poroTulee(pakko)) return false; const a = this.poro.a;
    this.poro = { a, seita: s, t: 0, f: 0, nakyi: 0, jumi: 0, vaihe: 'kutsuu', reitti: new Reitti(this.g.world.terrain, a.pos.x, a.pos.z, s.x, s.z) }; return true;
  }
  johtaa(dt) {
    const g = this.g, q = this.poro, a = q.a, P = g.player.pos; if (!g.animals.list.includes(a)) { this.poro = null; return; }
    const loppu = johda(this, q, dt); if (q.pois && q.f > 0) this.usvaksi(a, dt, min(1, 1.3 / q.pois)); a.hohto.f = q.f; a.hohto.kauko = clamp((hypot(a.pos.x - P.x, a.pos.z - P.z) - 10) / 30, 0, 1);
    if (loppu) { g.animals.poista(a); this.poro = null; this.t = 25; }
  }
  /** Poro on astunut kiveen: maalaus syttyy, ja haltija näyttäytyy. */
  heraa(s) { this.herays = { s, t: 0 }; this.heratty = this.g.sky.day; if (s.god.id === 'tapio') { this.lopeta(); this.alkaa('tapio'); } }
  hehkuu(dt) {
    const g = this.g, h = this.herays, s = h.s; h.t += dt; g.world.seidanHehku(s, ss(1.6, 6, h.t));
    if (h.t > 3.4 && !h.tehty) { h.tehty = true; g.awaken(s, true); }
    if (h.t > 8 && !this.nyt) { this.herays = null; g.ui.rune(s.god); }
  }

  // ---------- Haltijat ----------
  alkaa(k, pakko = false) {
    const g = this.g, T = g.world.terrain, P = g.player.pos, d = this.katse(), a0 = Math.atan2(d.x, d.z), n = { k, t: 0 };
    if (k === 'ahti') {   // avovettä pelaajan katseen suunnassa
      let ok = false; for (let i = 0; i < 26 && !ok; i++) for (const r of [190, 150, 115]) { const a = a0 + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * (pakko ? 0.24 : 0.07), x = P.x + sin(a) * r, z = P.z + cos(a) * r; let vetta = 0, maata = false; for (let q = r + 12; q > 26; q -= 9) { const h = T.height(P.x + sin(a) * q, P.z + cos(a) * q); if (h < -0.4) vetta++; else if (q > r * 0.45 || h > P.y + 1.2) { maata = true; break; } } if (maata || vetta < 5 || T.height(x, z) > -0.8) continue; Object.assign(n, { x, z, r, a }); ok = true; break; }
      if (!ok) return false; n.puoli = random() < 0.5 ? 1 : -1;
    } else if (k === 'tapio') { n.d0 = 0;
    } else { Object.assign(n, { a: a0 + rnd(-0.3, 0.3), puoli: random() < 0.5 ? 1 : -1, iskut: [1, 3.6, 5.1, 8.2, 9.9, 12.6], i: 0, f: 0 }); }
    this.nyt = n; this.viime[k] = g.sky.day; return true;
  }
  lopeta() { this.nyt = null; for (const k in siluetit) siluetit[k].visible = false; this.t = 30; }

  // Tapio on pieni hahmo kaukana puiden välissä (ohje 618). Sitä luulee kuuseksi, kunnes silmät kiiluvat ja kädet laskeutuvat. Se seisoo
  // paikallaan hetken ja hajoaa savuksi, heti jos sitä lähestyy.
  tapioPaikka(n, L2) {
    const g = this.g, T = g.world.terrain, P = g.player.pos, s = this.herays?.s, d0 = s ? V(s.x - P.x, 0, s.z - P.z).normalize() : this.katse(), a0 = Math.atan2(d0.x, d0.z), py = P.y + 1.5;
    for (let i = 0; i < 26; i++) {
      const a = a0 + (random() < 0.5 ? 1 : -1) * rnd(s ? 0.2 : 0.05, 0.6), r = rnd(30, 54), x = P.x + sin(a) * r, z = P.z + cos(a) * r, y = T.height(x, z); if (y < 0.6 || T.normal(x, z).y < 0.75) continue;
      let ok = true; for (let q = 0.15; q < 0.95 && ok; q += 0.13) if (T.height(P.x + (x - P.x) * q, P.z + (z - P.z) * q) > py + (y + 1.2 - py) * q) ok = false; if (!ok) continue;
      const L = g.world.nearbyItems(x, z, 5); if (L.some((q) => q.r > 0.1 && hypot(q.x - x, q.z - z) < q.r + 0.7)) continue;
      const nak = g.animals.los({ pos: V(x, y + 0.6, z), S: { legLen: 0.8 }, s: 1.2, graze: 0 }, g.player); if (nak < 0.4) continue;
      const p = nak * 2 + min(4, L.filter((q) => q.r > 0.15).length) * 0.25 + r * 0.015 - abs(a - a0) * 0.4; L2.push({ p, x, y, z, d0: r });
    }
  }
  // Kamerasta todella näkyvä paikka oksien ja runkojen lomasta: yksi ehdokas kuvaa kohden, ettei haku nykäise peliä
  tapioNakyy(n, q) {
    const g = this.g, s = this.herays?.s, P = g.player.pos, S = n.S ||= new THREE.Raycaster(), paa = V(P.x, P.y + 1.7, P.z); S.layers.enableAll();
    if (!n.kohteet) { n.kohteet = s ? [s.group.children[0]] : []; for (const ch of g.world.chunks.values()) if (g.world.chunkDist(ch.cx, ch.cz) <= 2) n.kohteet.push(...ch.inst); }
    const nakee = (h, sivu, c = g.camera.position) => { const e = V(q.x - c.x, 0, q.z - c.z).normalize(), v = V(q.x - e.z * sivu, q.y + h, q.z + e.x * sivu).sub(c), l = v.length(); S.set(c, v.normalize()); S.near = 0.5; S.far = l - 0.6; return !S.intersectObjects(n.kohteet, false).length; };
    return nakee(3, 0) && nakee(2.2, 0.35) && nakee(2.2, -0.35) && nakee(2.8, 0, paa);
  }
  /** Palauttaa true, kun haku päättyi ilman paikkaa. */
  tapioHaku(n) {
    n.t = 0; n.nahty = 0; n.haku = (n.haku || 0) + 1; n.L2 ||= []; if (n.haku <= 6) { this.tapioPaikka(n, n.L2); return false; }
    if (n.haku === 7) n.L2 = n.L2.sort((a, b) => b.p - a.p).slice(0, 24); const q = n.L2.shift(); if (!q) { if (!this.herays) delete this.viime.tapio; return true; }
    if (this.tapioNakyy(n, q)) { Object.assign(n, q); n.kohteet = n.L2 = n.S = null; } return false;
  }
  tapio_(n, dt) {
    if (!n.d0) return this.tapioHaku(n);
    const g = this.g, m = siluetit.tapio, us = siluetit.usva, u = m.material.uniforms, P = g.player.pos, S = 1.95, d = hypot(P.x - n.x, P.z - n.z), c = g.camera, yo = g.sky.night;
    if (V(n.x - c.position.x, n.y + 2 - c.position.y, n.z - c.position.z).normalize().dot(c.getWorldDirection(V())) > 0.86) n.nahty += dt;
    if (n.savu == null && (d < n.d0 - 8 || d < 24 || n.nahty > 13 || n.t > (this.herays ? 17 : 45))) { n.savu = 0; g.sfx.paikasta(V(n.x, n.y + 2, n.z)).noise(1.1, 420, 0.5, 0.05); }
    if (n.savu != null) {
      n.savu += dt; if (n.savu < 0.9) for (let i = random() < dt * 70 - 1 ? 3 : 2; i--;) { const h = random(); g.campfires.smoke.emit(n.x + rnd(-0.7, 0.7) * (1.1 - h * 0.6), n.y + 0.3 + h * 3.1, n.z + rnd(-0.5, 0.5), { size: 0.5, grow: 2.3, life: 3.2, heat: 0.5, alpha: 0.34, color: yo > 0.5 ? 0x5a6e70 : 0x7c8682, drag: 1.4 }); }
    }
    const f = min(ss(0, 3, n.t), n.savu == null ? 1 : 1 - ss(0.1, 1.1, n.savu)), e = n.nahty;
    m.visible = us.visible = true; m.scale.setScalar(S); m.position.set(n.x, n.y - 0.1, n.z); m.rotation.y = Math.atan2(P.x - n.x, P.z - n.z);
    us.position.set(n.x + (n.x - P.x) / d * 1.5, n.y + 2, n.z + (n.z - P.z) / d * 1.5); us.scale.set(9, 7.5, 1); us.material.opacity = 0.2 * f * yo;   // heikko usva takana, josta tumma hahmo juuri ja juuri erottuu
    u.siirto.value = ss(5.5, 9, e); u.aika.value = n.t; u.nakyy.value = f; const r = abs(e - 6.4) < 0.08 || abs(e - 9.7) < 0.08 ? 0 : 1; u.silma.value = 0.9 * ss(3, 4.2, e) * r * (n.savu == null ? 1 : 0);
    u.hehku.value = 0; u.yla.value.setRGB(0.6 - 0.585 * yo, 0.65 - 0.63 * yo, 0.65 - 0.63 * yo); u.usva.value.copy(g.sky.fogColor); u.usvaa.value = clamp(d / 90, 0, 0.55) * (1 - yo);
    return n.savu > 1.2;
  }
  ahti(n, dt) {
    const g = this.g, m = siluetit.ahti, u = m.material.uniforms, S = n.r * 0.15, P = g.player.pos, d = hypot(P.x - n.x, P.z - n.z); if (d < n.r * 0.62) n.pois = true;   // haihtuu, kun lähestyy
    n.h = clamp((n.h || 0) + (n.pois ? -dt / 2.5 : dt / 5), 0, 1); const nousu = ss(0, 6.5, n.t) * (1 - ss(17, 24, n.t)), kohti = Math.atan2(P.x - n.x, P.z - n.z);
    m.visible = true; m.scale.setScalar(S); m.position.set(n.x, -S * (1.95 - 0.98 * nousu), n.z); m.rotation.y = kohti + n.puoli * (1.15 - 1.05 * ss(6, 13, n.t));
    u.aika.value = n.t * 0.5; u.tuuli.value = 0.6; u.pohja.value = 0.05; u.haive.value = S * 0.3; u.huippu.value = S * 1.1; u.nakyy.value = 0.97 * n.h * (1 - ss(20, 24, n.t));
    const usva = g.sky.fogColor; u.vari.value.copy(usva).multiplyScalar(0.42); u.vari2.value.copy(usva).multiplyScalar(0.8); return n.t > 24 || (n.pois && n.h <= 0);
  }
  ukko(n, dt) {
    const g = this.g, m = siluetit.ukko, pv = siluetit.pilvi, s = siluetit.salama, u = m.material.uniforms, c = g.camera.position, R = min(300, g.camera.far * 0.7), S = R * 0.15, a = n.a + n.puoli * (0.2 - n.t * 0.03), y = c.y + R * (0.36 + 0.015 * sin(n.t * 0.6)), vika = n.i >= n.iskut.length;
    if (n.i < n.iskut.length && n.t > n.iskut[n.i]) { n.i++; n.ft = 0; n.v = n.i === n.iskut.length ? 1 : rnd(0.6, 0.85); g.sky.flash = max(g.sky.flash, 0.3 * n.v); if (n.i === n.iskut.length) this.salamoi(s, n, V(c.x + sin(a - n.puoli * 0.13) * R * 0.97, y + S * 0.55, c.z + cos(a - n.puoli * 0.13) * R * 0.97)); else g.sfx.noise(2.6, 110, 0.4, 0.4, 'lowpass', 1.4); }
    if (vika && !n.jyly && n.ft > 1.1) { n.jyly = true; g.sfx.thunder(); }
    n.ft = (n.ft ?? 9) + dt; const f = (n.v || 0) * max(Math.exp(-n.ft * 5), n.ft > 0.16 ? 0.85 * Math.exp(-(n.ft - 0.16) * 2.6) : 0);
    m.visible = pv.visible = true; m.scale.setScalar(S); m.position.set(c.x + sin(a) * R, y, c.z + cos(a) * R); m.rotation.set(0.08, a + PI + n.puoli * 0.9, 0, 'YXZ');
    pv.scale.set(S * 5.6, S * 3.6, 1); pv.position.set(c.x + sin(a) * R * 1.06, y + S * 1.15, c.z + cos(a) * R * 1.06); pv.material.opacity = min(1, f * 1.15); pv.material.color.setRGB(0.95, 1.1, 1.45);
    u.siirto.value = ss(n.iskut.at(-1) - 0.12, n.iskut.at(-1) + 0.1, n.t); u.aika.value = n.t * 1.5; u.tuuli.value = 1.3; u.pohja.value = y - S * 0.1; u.haive.value = S * 1.15; u.huippu.value = S * 1.8; u.nakyy.value = clamp(f * 2.4, 0, 1);
    u.vari.value.setRGB(0.02, 0.028, 0.045); u.vari2.value.copy(g.sky.fogColor).multiplyScalar(0.5); s.visible = vika && n.ft < 0.4; s.material.opacity = clamp(1.3 - n.ft * 3.2, 0, 1); return n.t > n.iskut.at(-1) + 4;
  }
  // Ukon viimeinen isku: salama vasarasta maahan
  salamoi(m, n, a) {
    const g = this.g, c = g.camera.position, P = m.geometry.attributes.position, s = V(cos(n.a), 0, -sin(n.a)), y1 = g.world.terrain.height(a.x, a.z); let p = a.clone(), k = 0;
    for (let i = 0; i < 14; i++) { const q = V(a.x, a.y + (y1 - a.y) * (i + 1) / 14, a.z).addScaledVector(s, (random() - 0.5) * 16 * (1 - i / 18)), w = 0.75 * (1 - i / 20); for (const [z, e] of [[p, -w], [p, w], [q, -w], [p, w], [q, w], [q, -w]]) { const x = z.clone().addScaledVector(s, e); P.setXYZ(k++, x.x, x.y, x.z); } p = q; }
    P.needsUpdate = true; m.position.set(0, 0, 0); m.scale.setScalar(1); g.sky.flash = 0.7;
  }
}
