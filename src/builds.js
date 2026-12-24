// Rakentaminen (v0.70): valitun palan haamu kameran keskisäteen osumakohtaan.
// - Napsautus lukee tähdätyn pinnan: palan päälle (yläpinta), viereen samaan tasoon (sivupinta) tai maastoon.
//   2 m:n ruudukko: lattiat ruutujen keskelle, seinät lähimmälle ruudun reunalle (suunta valitaan itse), pylväät
//   kulmiin, kalusteet 0,5 m:n ruudukkoon. Ctrl pohjassa: vapaa sijoitus ilman ruudukkoa.
// - Kierto rullalla (90°, 45° tai 15° askel; rakenneosat ruudukossa aina 90°), Shift + rulla vaihtaa palaa.
// - Kantavuus: ks. WOOD (building.js), menetys puulaadun mukaan. Haamu ja (asetuksesta) kaikki palat värjätään kantavuuden mukaan; tuen purku romahduttaa
//   tuettomat palat (putoamisanimaatio, aineet palautuvat).
// Törmäykset: palat ovat akselinsuuntaisia laatikoita (vino kierto -> ympäröivä laatikko), joiden päällä voi kävellä
// ja joiden läpi ei pääse (askel enintään 0,55 m, joten portaat nousevat).
import { vihje, vihjeSana } from './nappaimet.js';
import { keyRow } from './uiskin.js';
import * as THREE from 'three';
import { toinenPituus, PIECES, WOOD, pieceWood } from './building.js';
import { ITEMS, CHEST_N, readCell, writeCell } from './inventory.js';
import { makeHearth } from './nuotio.js';
import { makeWorkbench } from './tyopoyta.js';
import { makeChest } from './kirstu.js';
import { makeTolppa, asetaTolppa } from './tolppa.js';
import { makeOrsi, asetaOrsi } from './orsi.js';
import { VAIHEET, HEIKKO, JUURI, kesto, vaihe, lahoaa, korjausHinta, palautus, naytaLaho } from './laho.js';
import { makeLattia, asetaLattia } from './lattia.js';
import { makeKiveys, asetaKiveys } from './kiveys.js';
import { makeSeina, asetaSeina } from './hirsiseina.js';
import { makePuuseina, asetaPuuseina } from './puuseina.js';
import { makeKatto, asetaKatto } from './katto.js';
import { makeMuuri, asetaMuuri } from './kivimuuri.js';
import { makeAkkuna, makeHirsiakkuna, makeKiviakkuna, makeKarmi, makeOvilehti, karmiGeo, lehtiGeo, KARMI, makePaaty } from './seinaosat.js';
import { makeLaveri } from './laveri.js';
import { makeAita } from './riukuaita.js';
import { makePortaat, asetaPortaat } from './portaat.js';
import { FIRE_START } from './campfires.js';

const G = 2;                 // ruudukko (m)
const STEP_UP = 0.55;
const REACH = 9;             // asetusmatka pelaajasta (m)
const STRUCTURAL = new Set(['lattia', 'kivilattia', 'portaat', 'pylvas', 'palkki', 'seina', 'ikkuna', 'honkaikkuna', 'kiviikkuna', 'ovi', 'kiviseina', 'katto', 'harja', 'paaty', 'harjapaaty', 'matala', 'aita', 'honkapylvas', 'honkaorsi', 'honkaseina']);
// Kantavuus (Valheimin tapaan): maahan tukeutuva pala = 100 %. Tuki heikkenee jokaisessa liitoksessa: pystysuunnassa
// (pala toisen päällä) vähän, sivusuunnassa (uloke) paljon. Kivi kantaa pystyyn pitkälle mutta huonosti ulokkeena.
// Menetys riippuu palan puulaadusta (building.js WOOD): puu heikoin, ydinpuu (honka) vahvin puista, kivi kantaa
// pystyyn pitkälle mutta huonosti ulokkeena.
const ROT_STEPS = [90, 45, 15];
// kantavuuden värit: sininen (vahva) -> vihreä -> keltainen -> punainen (heikko)
const STAB_COL = [[0.75, 0x6ab4ff], [0.5, 0x86d860], [0.25, 0xe8c64a], [0, 0xe0703a]];
export const stabColor = (s) => (STAB_COL.find(([t]) => s >= t) || STAB_COL[3])[1];

// ---------- pikselitekstuurit ----------
function tex(draw, n = 32) {
  const c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'); const im = g.createImageData(n, n);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const [R, Gc, B] = draw(x, y, r); const o = (y * n + x) * 4; im.data[o] = R; im.data[o + 1] = Gc; im.data[o + 2] = B; im.data[o + 3] = 255; }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
// puulaadun sävy tekstuuriin: ydinpuu punertava männyn sydänpuu, jalopuu vaalea koivu
const TONE = { ydinpuu: (c) => [c[0] * 1.02, c[1] * 0.7, c[2] * 0.52], jalopuu: (c) => mix(c, [238, 216, 176], 0.6) };
function makeMats(wood) {
  const tone = TONE[wood] || ((c) => c);
  const plank = tex((x, y, r) => {   // lankut: 4 lankkua / 32 px, saumat ja syyt
    const row = y >> 3, seam = (y & 7) === 0, k = Math.sin(x * 0.4 + row * 3.1) * 0.06 + r() * 0.08;
    let c = mix([112, 74, 42], [156, 108, 64], 0.4 + k + (row % 2) * 0.15);
    if (seam) c = c.map((q) => q * 0.45);
    if (((x + row * 11) % 32) === 0) c = c.map((q) => q * 0.6);
    return tone(c);
  });
  const log = tex((x, y, r) => {     // hirret: pyöreä varjostus pystysuunnassa, 4 hirttä / 32 px
    const v = (y & 7) / 7, q = 1 - Math.pow(Math.abs(v - 0.45) * 2, 2) * 0.55;
    let c = mix([92, 60, 34], [150, 104, 60], 0.45 + r() * 0.15 + Math.sin(x * 0.5 + (y >> 3) * 2) * 0.05).map((z) => z * q);
    if ((y & 7) === 7) c = [38, 26, 16];
    return tone(c);
  });
  const stone = tex((x, y, r) => {
    const row = y >> 3, xo = (x + (row % 2) * 6) % 12, seam = (y & 7) === 0 || xo === 0;
    let c = mix([96, 94, 88], [156, 150, 140], 0.35 + r() * 0.35);
    if (r() < 0.06) c = mix(c, [110, 122, 86], 0.5);
    return seam ? c.map((q) => q * 0.42) : (y & 7) === 1 ? c.map((q) => q * 1.12) : c;
  });
  const roof = tex((x, y, r) => {    // turvekatto: vihreä ja ruskea nurmi tuohen päällä, reunoilta tuohta näkyvissä
    const n = r(), w = Math.sin(x * 0.9 + y * 0.35) * 0.5 + 0.5;
    let c = mix([58, 78, 34], [104, 126, 54], n * 0.6 + w * 0.3);
    if (n > 0.86) c = mix(c, [132, 108, 66], 0.7);
    if (y > 28) c = mix([186, 176, 156], [224, 216, 200], n);   // tuohireuna
    return c;
  });
  const straw = tex((x, y, r) => mix([168, 132, 62], [222, 190, 112], r() * 0.6 + Math.sin(x * 1.7 + y * 0.3) * 0.15));
  const wool = tex((x, y, r) => mix([168, 156, 128], [214, 204, 180], r() * 0.5));
  const iron = tex((x, y, r) => mix([60, 58, 56], [110, 106, 100], r()));
  const L = (map) => new THREE.MeshLambertMaterial({ map });
  return { plank: L(plank), log: L(log), stone: L(stone), roof: L(roof), straw: L(straw), wool: L(wool), iron: L(iron) };
}

// laatikko, jonka UV:t ovat metreinä (1 tekstuuri = 1 m)
function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); }
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}

// Palojen rakenne paikallisissa koordinaateissa (pohja y = 0, keskellä; seinä X-akselin suuntaan, z = 0).
// kind: 'floor' ruudun keskelle, 'wall' ruudun reunalle, 'post' kulmaan, 'item' 0,5 m:n ruudukkoon.
// cols: törmäyslaatikot [x0, y0, z0, x1, y1, z1]
export const BP = {
  lattia: { kind: 'floor', make: () => [makeLattia()], aseta: asetaLattia, cols: [[-1, 0, -1, 1, 0.2, 1]] },
  kivilattia: { kind: 'floor', make: () => [makeKiveys()], aseta: asetaKiveys, cols: [[-1, 0, -1, 1, 0.2, 1]] },
  portaat: { kind: 'floor', make: () => [makePortaat()], aseta: asetaPortaat,
    cols: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [-1, 0, -1 + 0.25 * k - (k === 7 ? 0.17 : 0), 1, 0.25 * (k + 1), -0.75 + 0.25 * k]) },   // ylin alkaa aiemmin: siltä yltää orsien päällä olevalle lattialle, ennen kuin lattian reuna pysäyttää
  pylvas: { kind: 'post', make: () => [makeTolppa()], aseta: asetaTolppa, cols: [[-0.13, 0, -0.13, 0.13, 2, 0.13]] },
  palkki: { kind: 'wall', make: () => [makeOrsi()], aseta: asetaOrsi, cols: [[-1, 0, -0.13, 1, 0.26, 0.13]] },
  seina: { kind: 'wall', make: () => [makePuuseina()], aseta: asetaPuuseina, cols: [[-1, 0, -0.11, 1, 2, 0.11]] },
  ikkuna: { kind: 'wall', lyhyt: true, make: makeAkkuna, cols: [[-0.5, 0, -0.11, 0.5, 2, 0.11]] },
  honkaikkuna: { kind: 'wall', lyhyt: true, make: makeHirsiakkuna, cols: [[-0.5, 0, -0.15, 0.5, 2, 0.15]] },
  kiviikkuna: { kind: 'wall', lyhyt: true, make: makeKiviakkuna, cols: [[-0.5, 0, -0.15, 0.5, 2, 0.15]] },
  // karmi ei törmää, jotta metrin aukosta mahtuu; auki = avoimen lehden paikka tähtäystä varten
  ovi: { kind: 'wall', lyhyt: true, door: true, make: () => [], kaavio: () => [makeKarmi(), makeOvilehti()], cols: [], leaf: [[-0.5, 0, -0.08, 0.5, 2, 0.08]] },
  kiviseina: { kind: 'wall', make: () => [makeMuuri()], aseta: asetaMuuri, cols: [[-1, 0, -0.15, 1, 2, 0.15]] },
  katto: { kind: 'floor', make: () => makeKatto('katto'), aseta: asetaKatto, cols: [] },
  harja: { kind: 'floor', make: () => makeKatto('harja'), aseta: asetaKatto, cols: [] },
  // päätykolmiot: törmäys portaittain lappeen alle
  matala: { kind: 'wall', make: () => makePaaty('matala'), cols: [[-1, 0, -0.05, 1, 1.1, 0.05]] },
  paaty: { kind: 'wall', make: () => makePaaty('paaty'), cols: [0, 1, 2, 3].map((k) => [-1 + k / 2, 0, -0.05, -0.5 + k / 2, 0.275 * (k + 0.5), 0.05]) },
  harjapaaty: { kind: 'wall', make: () => makePaaty('harjapaaty'), cols: [[-0.5, 0, -0.05, 0.5, 0.41, 0.05], [-1, 0, -0.05, -0.5, 0.14, 0.05], [0.5, 0, -0.05, 1, 0.14, 0.05]] },
  tyopenkki: { kind: 'item', make: () => makeWorkbench(),
    cols: [[-0.8, 0, -0.35, 0.8, 0.92, 0.35]] },
  arkku: { kind: 'item', make: () => makeChest(), cols: [[-0.5, 0, -0.3, 0.5, 0.64, 0.3]] },
  vuode: { kind: 'item', make: makeLaveri, cols: [[-1, 0, -0.5, 1, 0.45, 0.5]] },
  aita: { kind: 'wall', make: () => makeAita(), cols: [[-1, 0, -0.06, 1, 1, 0.06]] },
  // Nuotio käyttää samaa tulisijan mallia myös haamun kuvana.
  nuotio: { kind: 'item', make: () => [makeHearth(0.8)], cols: [[-0.7, 0, -0.7, 0.7, 0.5, 0.7]] },
};
// Puulaatuversiot (esim. Honkapylväs = Tukipylvään malli ydinpuusta) ja jokaisen palan puulaatu
for (const p of PIECES) { if (p.base && BP[p.base]) BP[p.id] = { ...BP[p.base] }; if (BP[p.id]) BP[p.id].wood = pieceWood(p); }
Object.assign(BP.honkapylvas, { make: (M) => [box(0.26, 2, 0.26, M.log, 0, 1)], aseta: null });   // järeä honka on oma mallinsa, ei hento tukipylväs
Object.assign(BP.honkaorsi, { make: (M) => [box(2, 0.26, 0.26, M.log, 0, 0.13)], aseta: null });
Object.assign(BP.honkaseina, { make: () => [makeSeina()], aseta: asetaSeina, cols: [[-1, 0, -0.15, 1, 2, 0.15]] });

// 1 m:n versiot: sama rakenne, puolet mitasta. Ne asettuvat 1 m:n ruudukkoon, ja liitos vie puolet kantavuudesta, joten metreissä kantavuus on sama.
const vaaka = (d, h) => [[-0.5, 0, -d, 0.5, h, d]], LYHYET = {
  lattia: { make: () => [makeLattia(1)], cols: vaaka(0.5, 0.2) }, kivilattia: { make: () => [makeKiveys(1)], cols: vaaka(0.5, 0.2) },
  portaat: { make: () => [makePortaat(4)], cols: [0, 1, 2, 3].map((k) => [-1, 0, -0.5 + 0.25 * k - (k === 3 ? 0.17 : 0), 1, 0.25 * (k + 1), -0.25 + 0.25 * k]) },
  pylvas: { make: () => [makeTolppa(1)], cols: [[-0.13, 0, -0.13, 0.13, 1, 0.13]] }, honkapylvas: { make: (M) => [box(0.26, 1, 0.26, M.log, 0, 0.5)], cols: [[-0.13, 0, -0.13, 0.13, 1, 0.13]] },
  palkki: { make: () => [makeOrsi(1)], cols: vaaka(0.13, 0.26) }, honkaorsi: { make: (M) => [box(1, 0.26, 0.26, M.log, 0, 0.13)], cols: vaaka(0.13, 0.26) },
  seina: { make: () => [makePuuseina(1)], cols: vaaka(0.11, 2) }, kiviseina: { make: () => [makeMuuri(1)], cols: vaaka(0.15, 2) },
  aita: { make: () => makeAita(1), cols: vaaka(0.06, 1) },
};
LYHYET.honkaseina = { make: () => [makeSeina(1)], cols: vaaka(0.15, 2) };
for (const p of PIECES) if (p.lyhyt) { BP[p.id] = { ...BP[p.lyhyt], ...LYHYET[p.lyhyt], lyhyt: true }; STRUCTURAL.add(p.id); }

const ORRET = new Set(['palkki', 'palkki1', 'honkaorsi', 'honkaorsi1']), LATTIAT = new Set(['lattia', 'lattia1', 'kivilattia', 'kivilattia1']);
const LAPPEET = new Set(['katto', 'harja']), PAADYT = new Set(['paaty', 'harjapaaty']);
// seinien aine: akkuna tehdään viereisen seinän aineesta, ja oven karmi on seinän syvyinen
const AINE = { seina: 'lauta', seina1: 'lauta', matala: 'lauta', ikkuna: 'lauta', honkaseina: 'hirsi', honkaseina1: 'hirsi', honkaikkuna: 'hirsi', kiviseina: 'kivi', kiviseina1: 'kivi', kiviikkuna: 'kivi' };
const AKKUNA = { lauta: 'ikkuna', hirsi: 'honkaikkuna', kivi: 'kiviikkuna' }, KAPEA = { lauta: 'seina1', hirsi: 'honkaseina1', kivi: 'kiviseina1' };
const taysi = (id) => !!AINE[id] && id !== 'matala' || id === 'ovi';   // kerroksen korkuinen seinä, akkuna tai ovi
const puolikas = (id) => BP[id].lyhyt ? 0.5 : 1, suunta = (rot) => { const a = rot * Math.PI / 180; return [Math.cos(a), -Math.sin(a)]; };
// Hirsien ja muurin päät jatkuvat yli ruudun nurkkia varten. Katkaistu muoto päättyy ruudun reunaan (oven tai toisenlaisen seinän vieressä).
const katkaistut = new Map();
// matala: yläpää on orren sisällä, joten muoto päättyy orren keskelle eikä pilkota sen päältä.
function katkaise(g, E, vas, oik, matala = false) {
  if (!vas && !oik && !matala) return g;
  const k = g.uuid + E + vas + oik + matala; if (katkaistut.has(k)) return katkaistut.get(k);
  const u = g.clone(), p = u.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); if (oik && x > E + 1e-4) p.setX(i, E - 0.003); else if (vas && x < -E - 1e-4) p.setX(i, -E + 0.003); if (matala && p.getY(i) > 1.87) p.setY(i, 1.87); }
  u.computeVertexNormals(); katkaistut.set(k, u); return u;
}
// vaihtaa muodon myös lahonneelta palalta; palauttaa true, jos muoto muuttui
function vaihdaMuoto(m, g) {
  const t = m.userData.terveGeo; if ((t || m.geometry) === g) return false;
  if (t) { if (m.geometry !== t) m.geometry.dispose(); m.userData.terveGeo = g; }
  m.geometry = g; return true;
}
const UPOTUS = 0.04;   // lattian pohja orren pohjasta: lankut jäävät kaksi senttiä orren yläpinnan alle, joten orret näkyvät kehyksenä

const kivea = (id) => !!PIECES.find((p) => p.id === id)?.cost.kivi;   // kivestä tehdyt palat kolahtavat, puisia vasaroidaan

export class BuildSystem {
  constructor(game) {
    this.g = game; this.scene = game.scene; this.T = game.world.terrain;
    this.M = makeMats(); this.tints = new Map();
    this.list = []; this.rot = 0; this.ghost = null; this.ghostId = null;
    const st = (() => { try { return JSON.parse(localStorage.getItem('saraja-build') || '{}'); } catch { return {}; } })();
    this.snapEnabled = st.snap ?? true; this.rotStep = ROT_STEPS.includes(st.step) ? st.step : 90; this.showStab = st.stab ?? true;
    this.ghostMat = new THREE.MeshBasicMaterial({ color: 0x86d860, transparent: true, opacity: 0.5, depthWrite: false });
    this.badMat = new THREE.MeshBasicMaterial({ color: 0xe0503a, transparent: true, opacity: 0.45, depthWrite: false });
    this.anims = []; this.falling = []; this.kannet = new Set(); this.ovet = new Set(); this.stab = new Map(); this.dirty = true; this.tinted = false; this.t = 0;
    this.pv = 0; this.sade = 0; this.lahoI = 0; this.suojat = null;   // kuluneet vuorokaudet ja sade (vuorokausia x voimakkuus) tämän istunnon alusta
    this.hud = document.getElementById('bhud');
  }
  // puulaadun materiaalit: puu ja hirsi sävytetään (ydinpuu punertava, jalopuu vaalea), muut ennallaan
  matsFor(w) {
    const t = WOOD[w]?.tint;
    if (!t) return this.M;
    if (!this.mw) this.mw = {};
    if (!this.mw[w]) { const W = makeMats(w); this.mw[w] = { ...this.M, plank: W.plank, log: W.log }; }
    return this.mw[w];
  }
  saveSettings() { try { localStorage.setItem('saraja-build', JSON.stringify({ snap: this.snapEnabled, step: this.rotStep, stab: this.showStab })); } catch { /* ei tilaa */ } }
  setSnap(v) { this.snapEnabled = v; this.saveSettings(); }
  setStep(v) { this.rotStep = v; this.saveSettings(); }
  setShowStab(v) { this.showStab = v; this.saveSettings(); this.applyTint(this.tinted); }

  // ---------- tallennus: 7. kenttä 1 = kierto asteina (vanhemmissa 90°:n askelina), 2 = lisäksi ovi ja akkuna ovat 1 m leveitä ----------
  // 6. kenttä: ovi 0 = kiinni, 1 = auki etupuolelle, 2 = auki takapuolelle (b.sisaan)
  // 8. kenttä: kirstun sisältö [[esine, määrä] | 0, ...] tai 0, 9. kenttä: lahoaminen 0-1
  toJSON() { return this.list.map((b) => { const a = [b.id, +b.x.toFixed(2), +b.y.toFixed(3), +b.z.toFixed(2), b.rot, b.open ? (b.sisaan ? 2 : 1) : 0, 2]; if (b.items || b.laho > 0) a.push(b.items ? b.items.map(writeCell) : 0); if (b.laho > 0) a.push(+b.laho.toFixed(4)); return a; }); }
  load(arr) {
    this.clear();
    for (const a of this.muunna(arr || [])) if (BP[a[0]]) {
      const b = this.add(a[0], a[1], a[2], a[3], a[6] ? a[4] : a[4] * 90, !!a[5], false); if (a[5] === 2) { b.sisaan = true; this.asetaOvi(b); }
      if (b.items && Array.isArray(a[7])) a[7].slice(0, CHEST_N).forEach((s, i) => { const c = readCell(s); if (c) b.items[i] = c; });
      if (a[8] > 0 && kesto(a[0])) { b.laho = Math.min(1, a[8]); if (vaihe(b)) naytaLaho(b); }
    }
  }
  // Ennen ovi ja akkuna olivat 2 m leveitä. Toinen puolikas täytetään samalla seinällä kuin viereinen pala.
  muunna(arr) {
    return arr.flatMap((a) => {
      if ((a[0] !== 'ovi' && a[0] !== 'ikkuna') || a[6] >= 2) return [a];
      const rot = a[6] ? a[4] : a[4] * 90, [ux, uz] = suunta(rot);
      const v = arr.find((b) => AINE[b[0]] && b[0] !== 'ikkuna' && Math.abs(b[2] - a[2]) < 0.3 && ((b[6] ? b[4] : b[4] * 90) - rot) % 180 === 0 && Math.abs(Math.abs((b[1] - a[1]) * ux + (b[3] - a[3]) * uz) - 2) < 0.6 && Math.abs((b[1] - a[1]) * uz - (b[3] - a[3]) * ux) < 0.1);
      const aine = v ? AINE[v[0]] : 'lauta', pala = (id, k, open) => [id, +(a[1] + ux * k).toFixed(2), a[2], +(a[3] + uz * k).toFixed(2), rot, open, 2, 0, a[8] || 0];
      return [pala(a[0] === 'ovi' ? 'ovi' : AKKUNA[aine], -0.5, a[5]), pala(KAPEA[aine], 0.5, 0)];
    });
  }
  clear() { for (const b of this.list) this.scene.remove(b.obj); this.list = []; this.dirty = true; this.suojat = null; }

  // ---------- palat ----------
  build(id) {
    const bp = BP[id], o = new THREE.Group();
    const M = this.matsFor(bp.wood);
    for (const m of bp.make(M)) o.add(m);
    if (bp.door) {   // ovilehti saranasta (vasen reuna)
      const hinge = new THREE.Group(), runko = new THREE.Group(); hinge.position.set(-0.415, 0, KARMI.ohut - 0.03);
      hinge.add(makeOvilehti()); runko.add(makeKarmi(), hinge);
      o.add(runko); o.userData.hinge = hinge; o.userData.runko = runko;
    }
    o.userData.kansi = o.getObjectByName('kansi') || null;
    o.traverse((m) => { if (m.isMesh) m.userData.base = m.material; });
    return o;
  }
  add(id, x, y, z, rot, open = false, pop = true) {
    const obj = this.build(id);
    obj.position.set(x, y, z); obj.rotation.y = rot * Math.PI / 180;
    this.asettele(id, obj, x, y, z);
    this.scene.add(obj);
    const b = { id, x, y, z, rot, obj, open };
    if (id === 'arkku') b.items = new Array(CHEST_N).fill(null);
    b.boxes = this.boxesOf(b); if (obj.userData.hinge) { b.kaanto = open ? 1 : 0; this.asetaOvi(b); }
    this.list.push(b); this.dirty = true; this.suojat = null; b.pv = this.pv; b.sade = this.sade;
    if (pop) { obj.scale.setScalar(0.86); this.anims.push({ b, t: 0 }); }
    return b;
  }
  // ---------- viereiset seinät ----------
  // seinät samalla linjalla: [vasemmalla, oikealla] paikallisen x-akselin suunnassa
  viereiset(S, oma = null) {
    const [ux, uz] = suunta(S.rot), h = puolikas(S.id), out = [null, null];
    for (const b of this.near(S.x, S.z, 2.2)) {
      if (b === oma || !(AINE[b.id] || b.id === 'ovi') || Math.abs(b.y - S.y) > 1.2 || Math.abs(Math.sin((b.rot - S.rot) * Math.PI / 180)) > 0.02) continue;
      const dx = b.x - S.x, dz = b.z - S.z, u = dx * ux + dz * uz; if (Math.abs(dx * uz - dz * ux) > 0.06 || Math.abs(Math.abs(u) - h - puolikas(b.id)) > 0.06) continue;
      out[u > 0 ? 1 : 0] = b;
    }
    return out;
  }
  // Akkuna: tähdätyn, muuten viereisen tai alla olevan seinän aine
  oikeaMuoto(id, S, A) {
    if (id !== 'ikkuna') return id;
    const hit = A.b && !A.b.fire ? A.b : null, [v, o] = this.viereiset(S), alla = () => this.near(S.x, S.z, 1).find((b) => AINE[b.id] && (b.rot - S.rot) % 180 === 0 && Math.abs(b.y + 2 - S.y) < 0.1 && Math.hypot(b.x - S.x, b.z - S.z) < 0.6);
    const n = [hit, v, o].find((b) => b && AINE[b.id] && (b.rot - S.rot) % 180 === 0) || alla() || [v, o].flatMap((b) => b ? this.viereiset(b, b) : []).find((b) => b && AINE[b.id]);   // oven toiselta puolelta
    return AKKUNA[n ? AINE[n.id] : 'lauta'];
  }
  // Kehikko seinän S ympärillä: pylväät päissä [vasen, oikea], orsi ala- tai yläreunassa, upoksissa = yläpää on orren sisällä
  kehys(S) {
    const [ux, uz] = suunta(S.rot), h = puolikas(S.id), out = { paat: [false, false], upoksissa: false, on: false };
    for (const b of this.near(S.x, S.z, 2)) {
      const post = BP[b.id].kind === 'post'; if (!post && !(ORRET.has(b.id) && (b.rot - S.rot) % 180 === 0)) continue;
      const dx = b.x - S.x, dz = b.z - S.z, u = dx * ux + dz * uz; if (Math.abs(dx * uz - dz * ux) > 0.06) continue;
      if (post) { if (Math.abs(Math.abs(u) - h) < 0.06 && b.y < S.y + 1.9 && b.y + this.heightOf(b.id) > S.y + 0.1) out.paat[u > 0 ? 1 : 0] = out.on = true; }
      else if (Math.abs(u) < h + puolikas(b.id) - 0.06) { const y = b.y - S.y; if (Math.abs(y + 0.26) < 0.1 || y > 1.65 && y < 2.1) out.on = true; if (y > 1.65 && y < 1.95) out.upoksissa = true; }
    }
    return out;
  }
  // Kivimuuri kehikossa on puolta ohuempi, jotta pylväät ja orret näkyvät sen päällä
  kavenna(obj, id, K) { const z = AINE[id] === 'kivi' && K.on ? 0.5 : 1; for (const m of obj.children) m.scale.z = z; }
  // Oven muoto naapureiden mukaan: karmin syvyys, ja joka toinen vierekkäisistä ovista peilikuvana (pariovi)
  sovitaOvi(obj, S, oma = null) {
    const samat = (k) => k && k.id === 'ovi' && Math.abs(k.rot - S.rot) < 1 && Math.abs(k.y - S.y) < 0.05, [v, o] = this.viereiset(S, oma);
    let peili = false; for (let k = v, n = 0; samat(k) && n < 20; n++) { peili = !peili; k = this.viereiset(k, k)[0]; }
    const pari = peili || !!samat(o), paksu = !(this.kehys(S).on && ![v, o].some((k) => k && AINE[k.id] === 'hirsi')) && [v, o].some((k) => k && ['hirsi', 'kivi'].includes(AINE[k.id])) || [v, o].some((k) => k?.id === 'ovi' && this.viereiset(k, k).some((q) => q && ['hirsi', 'kivi'].includes(AINE[q.id]))), syv = paksu ? 'syva' : 'ohut';
    const a = vaihdaMuoto(obj.getObjectByName('ovikarmi'), karmiGeo(syv, pari)), b = vaihdaMuoto(obj.getObjectByName('ovilehti'), lehtiGeo(pari)), { runko, hinge } = obj.userData, x = peili ? -1 : 1;
    const c = runko.scale.x !== x; runko.scale.x = x; hinge.position.z = KARMI[syv] - 0.03;
    if (oma) { oma.peili = peili; oma.syv = syv; oma.pari = pari; this.asetaOvi(oma); }
    return a || b || c;
  }
  // Kun paloja on tullut tai lähtenyt: ovet ja seinien päät naapureiden mukaan
  sovita() {
    for (const b of this.list) {
      let uusi = false;
      if (b.id === 'ovi') uusi = this.sovitaOvi(b.obj, b, b);
      else if (AINE[b.id] === 'hirsi' || AINE[b.id] === 'kivi') {
        const m = b.obj.getObjectByName('hirsiseina') || b.obj.getObjectByName('kivimuuri'), kivi = AINE[b.id] === 'kivi', K = kivi ? this.kehys(b) : null, eri = this.viereiset(b, b).map((k, i) => !!k && AINE[k.id] !== AINE[b.id] || !!K?.paat[i]); if (m.rotation.y > 1) eri.reverse();
        const pohja = m.userData.pohja ||= m.userData.terveGeo || m.geometry; uusi = vaihdaMuoto(m, katkaise(pohja, puolikas(b.id), eri[0], eri[1], !!K?.upoksissa)); if (kivi) this.kavenna(b.obj, b.id, K);
      }
      if (uusi && b.vaihe) naytaLaho(b);
    }
  }
  // paikan mukaan vaihtuva muoto (tukipylväs)
  asettele(id, obj, x, y, z) { BP[id].aseta?.(obj, x, y, z); }
  // rakenneosat ruudukossa käännetään aina 90°, muut valitulla askeleella
  stepFor(id) { return this.snapEnabled && STRUCTURAL.has(id) && BP[id]?.kind !== 'item' ? 90 : this.rotStep; }
  rotate(steps = 1) {
    if (!Number.isFinite(steps) || !steps) return;
    const step = this.stepFor(this.g.buildSel);
    this.rot = (((Math.round(this.rot / step) + Math.trunc(steps)) * step) % 360 + 360) % 360;
    this.g.sfx.uiSound?.('naps', 0.25);
  }
  // Shift + rulla: seuraava / edellinen pala samasta osastosta
  cycle(steps) {
    const cur = PIECES.find((p) => p.id === this.g.buildSel); if (!cur) return;
    const same = PIECES.filter((p) => p.cat === cur.cat && !p.lyhyt && !p.muoto), i = same.findIndex((p) => p.id === (cur.lyhyt || cur.id));
    const uusi = same[((i + Math.sign(steps)) % same.length + same.length) % same.length].id;
    this.g.buildSel = (cur.lyhyt && toinenPituus(uusi)) || uusi;   // valittu pituus säilyy, jos palalla on lyhyt versio
    this.g.sfx.uiSound?.('naps', 0.3);
  }
  // paikalliset laatikot maailmaan: kierretyn laatikon ympäröivä akselinsuuntainen laatikko
  boxesOf(b) {
    const bp = BP[b.id], out = [], a = b.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    for (const [x0, y0, z0, x1, y1, z1] of [...bp.cols, ...(bp.leaf || [])]) {
      let ax = Infinity, bx = -Infinity, az = Infinity, bz = -Infinity;
      for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) {
        const wx = x * c + z * s, wz = -x * s + z * c;
        ax = Math.min(ax, wx); bx = Math.max(bx, wx); az = Math.min(az, wz); bz = Math.max(bz, wz);
      }
      out.push({ x0: b.x + ax, x1: b.x + bx, z0: b.z + az, z1: b.z + bz, y0: b.y + y0, y1: b.y + y1 });
    }
    return out;
  }
  // ---------- ovi ----------
  // Ovi aukeaa avaajasta poispäin: etupuolelle (paikallinen +z) tai takapuolelle (b.sisaan). b.kaanto 0 = kiinni, 1 = auki.
  // Takapuolelle auetessa lehti jää karmin sisään, joten sarana siirtyy lehden paksuuden verran irti karmin kyljestä.
  asetaOvi(b) {
    const h = b.obj.userData.hinge, k = b.kaanto, a = 1.5 * k * k * (3 - 2 * k) * (b.sisaan ? 1 : -1);
    h.rotation.y = a; h.position.x = -0.415 + 0.058 * Math.max(0, Math.sin(a));
    if (!k) { const [ux, uz] = suunta(b.rot), d = KARMI[b.syv || 'ohut'] - 0.03; b.lehti = null; b.boxes = this.boxesOf(b); b.siirto = [-uz * d, ux * d]; return; }   // siirto: törmäys lehden kohdalla, ei seinän keskellä
    const p = b.peili ? -1 : 1, W = b.pari ? 0.912 : 0.832, [ux, uz] = suunta(b.rot), hx = h.position.x * p, hz = KARMI[b.syv || 'ohut'] - 0.03, dx = Math.cos(a) * W * p, dz = -Math.sin(a) * W;
    const P = (t) => { const x = hx + dx * t, z = hz + dz * t; return [b.x + x * ux - z * uz, b.z + x * uz + z * ux]; }, A = P(0), B = P(1), N = 5, m = 0.05;
    b.lehti = [A[0], A[1], B[0], B[1]];
    b.boxes = Array.from({ length: N }, (_, i) => { const q = P(i / N), v = P((i + 1) / N); return { lehti: true, x0: Math.min(q[0], v[0]) - m, x1: Math.max(q[0], v[0]) + m, z0: Math.min(q[1], v[1]) - m, z1: Math.max(q[1], v[1]) + m, y0: b.y, y1: b.y + 1.92 }; });
  }
  near(x, z, r) { return this.list.filter((b) => Math.abs(b.x - x) < r + 2 && Math.abs(b.z - z) < r + 2); }

  // ---------- törmäys pelaajalle: palauttaa korkeimman pinnan jalkojen alla, työntää seinistä ulos ----------
  collide(pos, feetY, rad = 0.4) {
    let top = -Infinity, seina = rad;
    // avoin tai kääntyvä ovi: hartiat kapenevat aukon kohdalla, ettei karmiin jää kiinni. Lehti työntää tieltään joka asennossa.
    for (const b of this.near(pos.x, pos.z, 1.5)) if ((b.lehti || b.tila > 0) && feetY < b.y + 1.9 && feetY + 1.7 > b.y) {
      const [ux, uz] = suunta(b.rot), dx = pos.x - b.x, dz = pos.z - b.z, w = Math.abs(dx * ux + dz * uz), n = Math.abs(dx * uz - dz * ux);
      const kapea = w < 0.5 && n < 1.6 ? Math.min(rad, 0.18 + 1.2 * Math.max(0, w - 0.32, n - 1.3)) : rad;
      if (!b.lehti) { seina = Math.min(seina, rad + (kapea - rad) * b.tila); continue; }   // juuri sulkeutunut: tilaa otetaan takaisin vähitellen, ettei päälle jäänyt hypähdä
      const [ax, az, bx, bz] = b.lehti, ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((pos.x - ax) * ex + (pos.z - az) * ez) / (ex * ex + ez * ez)));
      const R = kapea + 0.045, qx = pos.x - ax - ex * t, qz = pos.z - az - ez * t, d = Math.hypot(qx, qz);
      if (d < R && d > 1e-4) { pos.x += qx / d * (R - d); pos.z += qz / d * (R - d); }
      if (kapea < seina) seina = kapea;
    }
    rad = seina;
    for (const b of this.near(pos.x, pos.z, 1.5)) for (let B of b.boxes) {
      if (B.lehti) continue;
      if (b.siirto) B = { ...B, x0: B.x0 + b.siirto[0], x1: B.x1 + b.siirto[0], z0: B.z0 + b.siirto[1], z1: B.z1 + b.siirto[1] };
      const inX = pos.x > B.x0 - rad && pos.x < B.x1 + rad, inZ = pos.z > B.z0 - rad && pos.z < B.z1 + rad;
      if (!inX || !inZ) continue;
      const onTopZone = pos.x > B.x0 - 0.15 && pos.x < B.x1 + 0.15 && pos.z > B.z0 - 0.15 && pos.z < B.z1 + 0.15;
      if (feetY >= B.y1 - STEP_UP) { if (onTopZone) top = Math.max(top, B.y1); continue; }   // päälle / askel ylös; matala reuna ei työnnä pois
      if (feetY + 1.7 < B.y0 || feetY >= B.y1 - 0.02) continue;                             // alla tai yllä
      const px = Math.min(pos.x - (B.x0 - rad), (B.x1 + rad) - pos.x), pz = Math.min(pos.z - (B.z0 - rad), (B.z1 + rad) - pos.z);
      if (px < pz) pos.x = pos.x - (B.x0 - rad) < (B.x1 + rad) - pos.x ? B.x0 - rad : B.x1 + rad;
      else pos.z = pos.z - (B.z0 - rad) < (B.z1 + rad) - pos.z ? B.z0 - rad : B.z1 + rad;
    }
    return top;
  }

  // Onko pisteiden välissä seinä, ovi tai muu pala? Iskut, puremat ja heitot eivät mene niiden läpi.
  blocks(ax, ay, az, bx, by, bz, ovet = true) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    for (const b of this.near((ax + bx) / 2, (az + bz) / 2, Math.hypot(dx, dz) / 2)) for (const B of b.boxes) {
      if (B.lehti && !ovet) continue;
      let t0 = 0, t1 = 1;
      for (const [o, d, lo, hi] of [[ax, dx, B.x0, B.x1], [ay, dy, B.y0, B.y1], [az, dz, B.z0, B.z1]]) {
        if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) t1 = -1; continue; }
        const u = (lo - o) / d, v = (hi - o) / d;
        t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
      }
      if (t0 <= t1) return true;
    }
    return false;
  }
  // Isku olennosta toiseen rinnan korkeudella (matalan aidan yli ylettyy)
  wallBetween(a, b, ha = 1.15, hb = 1.15) { return this.list.length > 0 && this.blocks(a.x, a.y + ha, a.z, b.x, b.y + hb, b.z); }
  // Reitti avoimesta ovesta: jos olennon ja kohteen välissä on seinä, palauttaa pisteen, jota kohti kulkea (tai null)
  doorway(o, to) {
    if (!this.list.length) return null;
    const wall = this.blocks(o.x, o.y + 1.15, o.z, to.x, to.y + 1.15, to.z, false);   // avoin ovilehti ei ole seinä: sen kiertää
    let best = null, bd = Infinity;
    for (const b of this.near(to.x, to.z, 7)) {
      if (!b.open || !BP[b.id].door || Math.abs(b.y - to.y) > 1.2) continue;
      if (!wall) {   // aukko näkyy jo: silti keskeltä läpi, jos ovi on vielä välissä
        const a = b.rot * Math.PI / 180, nx = Math.sin(a), nz = Math.cos(a), u = (o.x - b.x) * nx + (o.z - b.z) * nz;
        if (Math.hypot(b.x - o.x, b.z - o.z) > 1.7 || (Math.abs(u) > 0.5 && u * ((to.x - b.x) * nx + (to.z - b.z) * nz) > 0)) continue;
      }
      const d = Math.hypot(b.x - o.x, b.z - o.z) + Math.hypot(b.x - to.x, b.z - to.z);
      if (d < bd) { bd = d; best = b; }
    }
    if (!best) return null;
    const a = best.rot * Math.PI / 180, nx = Math.sin(a), nz = Math.cos(a), dx = o.x - best.x, dz = o.z - best.z;
    const u = dx * nx + dz * nz, w = dx * nz - dz * nx, v = Math.abs(w), s = Math.sign((to.x - best.x) * nx + (to.z - best.z) * nz) * -1 || 1;
    const k = v > 0.35 && Math.abs(u) > 0.25 ? 1.2 * s : -1.2 * s;   // ensin oven eteen, sitten suoraan läpi
    // sx, sz: sivusiirtymä aukon keskilinjalle, jotta hartiat eivät jää karmiin
    const q = Math.abs(u) < 1.4 && v < 0.6 ? -w : 0;
    return { x: best.x + nx * k, z: best.z + nz * k, sx: nz * q, sz: -nx * q, near: Math.abs(u) < 1.8 && v < 1.2 };
  }
  inside(x, y, z) { return this.near(x, z, 0).some((b) => b.boxes.some((B) => x > B.x0 && x < B.x1 && y > B.y0 && y < B.y1 && z > B.z0 && z < B.z1)); }
  // Onko pään päällä katto tai ylemmän kerroksen lattia (sade ei pääse läpi)
  roofed(x, y, z) { return this.near(x, z, 0).some((b) => ['katto', 'harja', 'lattia', 'kivilattia', 'lattia1', 'kivilattia1'].includes(b.id) && b.y > y + 0.8 && Math.max(Math.abs(b.x - x), Math.abs(b.z - z)) < (BP[b.id].lyhyt ? 0.65 : 1.15)); }

  // ---------- tähtäys ----------
  // kauas: katse osuu liian kauas tai taivaalle, mutta seinä voi silti mennä kehikon aukkoon matkan varrella (vain: true)
  aim(kauas = false) {
    const cam = this.g.camera, o = cam.position.clone(), d = new THREE.Vector3(); cam.getWorldDirection(d);
    const p = this.g.player.pos;
    let best = Infinity, hitB = null, nrm = null;
    for (const b of this.near(p.x, p.z, REACH + 6)) for (const B of b.boxes.length ? b.boxes : [this.extentBox(b)]) {
      const t = rayBox(o, d, B);
      if (t && t.t < best) { best = t.t; hitB = b; nrm = t.n; }
    }
    let hitFire = false;
    for (const fire of this.g.campfires.list) {
      if (Math.hypot(fire.x - p.x, fire.z - p.z) > REACH + 2) continue;
      const t = rayBox(o, d, { x0: fire.x - 0.8, x1: fire.x + 0.8, y0: fire.y, y1: fire.y + 1.1, z0: fire.z - 0.8, z1: fire.z + 0.8 });
      if (t && t.t < best) { best = t.t; hitB = { id: 'nuotio', ...fire, fire }; nrm = t.n; hitFire = true; }
    }
    let tT = Infinity;
    for (let t = 0.5; t < 30; t += 0.25) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
      if (y < this.T.height(x, z)) {   // tarkennus puolitushaulla
        let lo = t - 0.25, hi = t;
        for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (o.y + d.y * m < this.T.height(o.x + d.x * m, o.z + d.z * m)) hi = m; else lo = m; }
        tT = hi; break;
      }
    }
    const t = Math.min(best, tT);
    const P = o.clone().addScaledVector(d, Math.min(t, 40));
    if (!isFinite(t) || Math.hypot(P.x - p.x, P.z - p.z) > REACH) return kauas ? { P, d, b: null, n: null, vain: true } : null;
    const onB = t === best;
    return { P, d, b: onB ? hitB : null, n: onB ? nrm : null, fire: onB && hitFire };
  }
  extentBox(b) { const E = this.extent(b.id, b.x, b.y, b.z, b.rot); return { x0: E.x0, x1: E.x1, z0: E.z0, z1: E.z1, y0: b.y, y1: E.top }; }

  // haamun paikka palalle id: tähdätty pinta, ruudukko, kierto ja pohjan korkeus
  snap(id, A) {
    const bp = BP[id], free = !this.snapEnabled || this.g.input?.down('Vapaa');
    const n = A.n, hit = A.b && !A.b.fire ? A.b : null, P = A.P;
    // kyselypiste hieman irti tähdätystä pinnasta (sivupinta -> viereinen ruutu; yläpinta -> katsesuuntaan)
    const Q = P.clone();
    if (n) Q.x += n[0] * 0.08, Q.y += n[1] * 0.08, Q.z += n[2] * 0.08;
    let rot = this.rot;
    const structural = STRUCTURAL.has(id) && bp.kind !== 'item';
    if (!free && structural) rot = Math.round(rot / 90) * 90 % 360;
    const R = bp.lyhyt ? G / 2 : G;   // ruudukko
    let x, z;
    if (free) { x = Q.x; z = Q.z; }
    else if (bp.kind === 'floor') {
      const leve = id === 'portaat1', rx = leve && rot % 180 === 0 ? G : R, rz = leve && rot % 180 !== 0 ? G : R;   // lyhyetkin portaat ovat 2 m leveät
      x = Math.floor(Q.x / rx) * rx + rx / 2; z = Math.floor(Q.z / rz) * rz + rz / 2;
    }
    else if (bp.kind === 'wall') {
      // lähin ruudun reuna kumpaan tahansa suuntaan; oma kierto valitsee vain puolen (esim. oven aukeamissuunta)
      const dz = Math.abs(Q.z / R - Math.round(Q.z / R)), dx = Math.abs(Q.x / R - Math.round(Q.x / R));
      const flip = rot >= 180 ? 180 : 0;
      if (dz <= dx) { x = Math.floor(Q.x / R) * R + R / 2; z = Math.round(Q.z / R) * R; rot = flip; }
      else { x = Math.round(Q.x / R) * R; z = Math.floor(Q.z / R) * R + R / 2; rot = 90 + flip; }
      // metrin seinä, ovi tai akkuna: tähtäys seinän kylkeen jatkaa samaa seinää lähimmästä päästä, jos siinä on tilaa
      if (bp.lyhyt && hit && (AINE[id] || bp.door) && (AINE[hit.id] || hit.id === 'ovi') && Math.abs(n[1]) < 0.5) {
        const [ux, uz] = suunta(hit.rot), u = (P.x - hit.x) * ux + (P.z - hit.z) * uz, h = puolikas(hit.id) + 0.5;
        for (const s of u > 0 ? [1, -1] : [-1, 1]) { const T = { x: +(hit.x + ux * h * s).toFixed(3), y: hit.y, z: +(hit.z + uz * h * s).toFixed(3), rot: hit.rot % 180 + flip }; if (!this.occupied(id, T)) return { id, ...T }; }
      }
    } else if (bp.kind === 'post') {
      x = Math.round(Q.x / R) * R; z = Math.round(Q.z / R) * R;
      // pitkä pylväs osuu myös 1 m:n ruudukkoon, kun kohdassa on jonkin lyhyen palan pää tai kulma
      const px = Math.round(Q.x), pz = Math.round(Q.z);
      if (!bp.lyhyt && (px !== x || pz !== z) && this.near(px, pz, 1).some((b) => BP[b.id].lyhyt && !b.lehti && b.boxes.some((B) => px > B.x0 - 0.2 && px < B.x1 + 0.2 && pz > B.z0 - 0.2 && pz < B.z1 + 0.2 && Math.abs(B.y0 - P.y) < 2.5))) { x = px; z = pz; }
    }
    else { x = Math.round(Q.x * 2) / 2; z = Math.round(Q.z * 2) / 2; }
    const jatko = !free && hit && this.portaanJatko(id, hit, P, Q);
    if (jatko) return jatko;
    const aukko = !free && taysi(id) && this.seinanAukko(id, A, hit, rot >= 180 ? 180 : 0);
    if (aukko) return aukko;
    if (A.vain) return null;
    const kehys = !free && LATTIAT.has(id) && this.kehikko(id, A, hit);
    if (kehys) return { id, ...kehys, rot };
    const lape = !free && LAPPEET.has(id) && hit && LAPPEET.has(hit.id) && this.lapeJatko(id, hit, P, Q, rot);
    if (lape) return lape;
    const S = { id, x, y: 0, z, rot };
    const E = this.extent(id, x, 0, z, rot), h = this.heightOf(id);
    let y;
    if (hit && n && n[1] > 0.5) y = P.y;                                   // päälle
    else if (hit && n && n[1] < -0.5) y = P.y - h;                         // alle (riippuva palkki)
    else if (hit) {                                                        // viereen
      const hk = BP[hit.id]?.kind, top = this.extent(hit.id, hit.x, hit.y, hit.z, hit.rot).top;
      if (PAADYT.has(id) && LAPPEET.has(hit.id)) y = hit.y;                // päätykolmio lappeen alle
      else if (hk === bp.kind) y = hit.y;                                       // lattia lattian viereen, seinä seinän viereen
      else if (hk === 'floor') y = top;                                    // seinä / pylväs lattian reunalle
      else y = Math.abs(P.y - hit.y) < Math.abs(P.y - top) ? hit.y : top;  // lähempi taso: alareuna tai yläreuna
    } else {
      // maasto: korkein kohta palan alla, tai alla olevan palan yläpinta
      y = -Infinity;
      for (const [qx, qz] of [[E.x0, E.z0], [E.x1, E.z0], [E.x0, E.z1], [E.x1, E.z1], [x, z]]) y = Math.max(y, this.T.height(qx, qz));
      for (const b of this.near(x, z, 2)) for (const B of b.boxes) {
        if (B.lehti || B.x1 <= E.x0 + 0.05 || B.x0 >= E.x1 - 0.05 || B.z1 <= E.z0 + 0.05 || B.z0 >= E.z1 - 0.05) continue;
        if (B.y1 <= P.y + 0.4) y = Math.max(y, B.y1);
      }
    }
    // katto: seinien / pylväiden yläreunaan
    if (LAPPEET.has(id)) for (const b of this.near(x, z, 2)) if (!PAADYT.has(b.id) && BP[b.id].kind === 'wall' || BP[b.id].kind === 'post') for (const B of b.boxes) {
      if (B.lehti || B.x1 < x - 1.05 || B.x0 > x + 1.05 || B.z1 < z - 1.05 || B.z0 > z + 1.05) continue;
      if (B.y1 <= y + 1.2 && B.y1 >= y - 0.3) y = Math.max(y, B.y1);
    }
    // orren tai pylväiden kohdalla seinä alkaa orren päältä, vaikka katse osuisi viereiseen lattiaan tai maahan
    if (!free && taysi(id) && !(hit && BP[hit.id]?.kind === 'wall')) { const k = this.aukko(this.kehikonOsat(), id, rot % 180 !== 0, rot % 180 ? x : z, rot % 180 ? z : x, y + 0.5); if (k.ala || k.n > 1) y = k.y; }
    S.y = y;
    // päätykolmio kääntyy itse viereisen lappeen suuntaan
    if (id === 'paaty' && !free) {
      const k = this.near(x, z, 2).find((b) => b.id === 'katto' && Math.abs(b.y - y) < 0.35 && Math.abs(Math.hypot(b.x - x, b.z - z) - 1) < 0.1 && (rot - b.rot + 360) % 180 === 90);
      if (k) { S.y = k.y; S.rot = (k.rot + 270) % 360; }
    }
    return S;
  }

  // Tähtäys lappeeseen: uusi lape tulee lähimmän reunan taakse ja oikealle korkeudelle (nousu 1,1 m ruudulla)
  lapeJatko(id, hit, P, Q, rot) {
    let dx = Math.round((Math.floor(Q.x / G) * G + 1 - hit.x) / G), dz = Math.round((Math.floor(Q.z / G) * G + 1 - hit.z) / G);
    if (!dx && !dz) { const ux = P.x - hit.x, uz = P.z - hit.z; if (Math.abs(ux) > Math.abs(uz)) dx = Math.sign(ux); else dz = Math.sign(uz) || 1; }
    if (Math.abs(dx) + Math.abs(dz) !== 1) return null;
    const nousu = (k, r) => { const a = r * Math.PI / 180; return Math.round(k[0] * Math.sin(a) + k[1] * Math.cos(a)); };   // 1: suunta k vie ylös, -1 alas, 0 sivulle
    // korkeus yhteisellä reunalla: kummankin lappeen reuna omasta pohjastaan
    const reuna = (i, k, r) => { const s = nousu(k, r); return i === 'harja' ? (s ? 0 : null) : s > 0 ? 1.1 : s < 0 ? 0 : null; };
    const a = reuna(hit.id, [dx, dz], hit.rot), b = reuna(id, [-dx, -dz], rot);
    return { id, x: hit.x + dx * G, y: hit.y + (a != null && b != null ? a - b : 0), z: hit.z + dz * G, rot };
  }
  // Lattia uppoaa orsien kehikkoon. Tähtäys orteen valitsee sen viereisistä ruuduista sen, jolla on enemmän orsia ympärillään;
  // tähtäys kehikon aukosta läpi valitsee aukon.
  kehikko(id, A, hit) {
    if (!A.d) return null;
    const h = BP[id].lyhyt ? 0.5 : 1, R = h * 2, o = this.g.camera.position, orret = this.near(A.P.x, A.P.z, REACH).filter((b) => ORRET.has(b.id));
    if (!orret.length) return null;
    const ruutu = (px, pz, y) => {   // reunoilla olevien orsien pituus ruudun sivuina (0-4)
      const x = Math.floor(px / R) * R + h, z = Math.floor(pz / R) * R + h; let n = 0;
      for (const b of orret) {
        if (Math.abs(b.y - y) > 0.05) continue;
        const L = BP[b.id].lyhyt ? 0.5 : 1, poikki = b.rot % 180 !== 0, pit = poikki ? b.z - z : b.x - x, siv = poikki ? b.x - x : b.z - z;
        if (Math.abs(Math.abs(siv) - h) < 0.05) n += Math.max(0, Math.min(pit + L, h) - Math.max(pit - L, -h)) / R;
      }
      return { x, z, y: y + UPOTUS, n };
    };
    if (hit && ORRET.has(hit.id)) {
      const k = 0.3 / Math.max(0.01, Math.hypot(A.d.x, A.d.z)), a = ruutu(A.P.x + A.d.x * k, A.P.z + A.d.z * k, hit.y), b = ruutu(A.P.x - A.d.x * k, A.P.z - A.d.z * k, hit.y);
      const v = b.n > a.n + 0.1 ? b : a; return v.n > 0 ? { x: v.x, y: v.y, z: v.z } : null;
    }
    const T = A.P.distanceTo ? A.P.distanceTo(o) : Infinity; let paras = null;
    for (const y of new Set(orret.map((b) => b.y))) {
      const t = (y + 0.24 - o.y) / A.d.y; if (!(t > 0.5) || t > T + 0.05 || paras && t > paras.t) continue;
      const r = ruutu(o.x + A.d.x * t, o.z + A.d.z * t, y);
      if (r.n >= (h < 1 ? 0.9 : 1.5) && !this.list.some((b) => LATTIAT.has(b.id) && Math.abs(b.y - r.y) < 0.3 && Math.abs(b.x - r.x) < 0.6 && Math.abs(b.z - r.z) < 0.6)) paras = { ...r, t };
    }
    return paras && { x: paras.x, y: paras.y, z: paras.z };
  }
  // ---------- seinä kehikon aukkoon ----------
  // Aukko on pylväiden ja orsien väli ruudun reunalla. Seinä alkaa alaorren päältä, ja sen yläpää saa upota yläorteen.
  kehikonOsat() { const p = this.g.player.pos; return this.near(p.x, p.z, REACH + 2).filter((b) => BP[b.id].kind === 'post' || ORRET.has(b.id) || LATTIAT.has(b.id)); }
  // poikki: seinä z-suuntaan; c: linjan paikka, m: seinän keskikohta linjalla, k: korkeus, jolla tähdätään. n = montako reunaa aukolla on (0-4)
  aukko(osat, id, poikki, c, m, k) {
    const h = puolikas(id), pohja = [null, null]; let ala = null, yla = null, lattia = null;
    const pylvaat = osat.filter((b) => BP[b.id].kind === 'post' && Math.abs((poikki ? b.x : b.z) - c) < 0.06);
    for (const b of osat) {
      const u = (poikki ? b.z : b.x) - m, v = (poikki ? b.x : b.z) - c;
      if (ORRET.has(b.id)) {
        if ((b.rot % 180 !== 0) !== poikki || Math.abs(v) > 0.06 || Math.abs(u) > puolikas(b.id) + 0.01) continue;
        if (b.y + 0.26 <= k + 0.12) { if (k - b.y < 2.6 && (!ala || b.y > ala.y)) ala = b; } else if (b.y >= k - 0.13 && b.y - k < 2.3 && (!yla || b.y < yla.y)) yla = b;
      } else if (LATTIAT.has(b.id)) {
        const L = puolikas(b.id); if (Math.abs(u) < L && Math.abs(v) < L + 0.06) lattia = Math.max(lattia ?? -Infinity, b.y + 0.2 <= k + 0.12 ? b.y + 0.2 : -Infinity);
      } else if (Math.abs(v) < 0.06 && k > b.y - 0.05 && k < b.y + this.heightOf(b.id) + 0.05) {
        const i = u < 0 ? 0 : 1, e = Math.abs(u) - h; if (e < -0.06 || e > 2.06 - h * 2) continue;   // metrin seinä mahtuu myös kahden metrin välin puolikkaaseen
        let y = b.y; for (let q = b; q;) { y = q.y; q = pylvaat.find((w) => Math.hypot(w.x - b.x, w.z - b.z) < 0.06 && Math.abs(w.y + this.heightOf(w.id) - y) < 0.06); }
        pohja[i] = y;
      }
    }
    const n = (ala ? 1 : 0) + (yla ? 1 : 0) + (pohja[0] != null) + (pohja[1] != null);
    let y = ala ? ala.y + 0.26 : yla ? yla.y - 2 : Math.max(pohja[0] ?? -Infinity, pohja[1] ?? -Infinity);
    while (n && k > y + 2.05) y += 2; while (n && k < y - 0.3) y -= 2;
    if (lattia > y && lattia < y + 0.35) y = lattia;
    return { n, y, ala, yla };
  }
  seinanAukko(id, A, hit, flip) {
    const o = this.g.camera.position, p = this.g.player.pos, d = A.d, R = puolikas(id) * 2, osat = this.kehikonOsat(); if (!osat.length) return null;
    const S = (poikki, c, m, y) => ({ id, x: poikki ? c : m, y, z: poikki ? m : c, rot: (poikki ? 90 : 0) + flip }), keski = (a) => Math.floor(a / R) * R + R / 2;
    // katse kulkee tyhjän aukon läpi: lähin aukko
    const T = A.vain ? Infinity : A.P.distanceTo(o); let paras = null, pt = T + 0.05;
    for (const poikki of [false, true]) {
      const od = poikki ? d.x : d.z, oo = poikki ? o.x : o.z; if (Math.abs(od) < 1e-3) continue;
      for (const c of new Set(osat.filter((b) => BP[b.id].kind === 'post' || ORRET.has(b.id) && (b.rot % 180 !== 0) === poikki).map((b) => +(poikki ? b.x : b.z).toFixed(2)))) {
        const t = (c - oo) / od; if (!(t > 0.3) || t >= pt) continue;
        const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (Math.hypot(x - p.x, z - p.z) > REACH) continue;
        const m = keski(poikki ? z : x), k = this.aukko(osat, id, poikki, c, m, y); if (k.n < 2 || y > k.y + 2.05) continue;
        const s = S(poikki, c, m, k.y); if (this.occupied(id, s)) continue;
        paras = s; pt = t;
      }
    }
    if (paras || !hit) return paras;
    if (ORRET.has(hit.id)) {   // orteen tähdätessä: alhaalta katsoen aukko sen alla, muuten seinä orren päälle
      const poikki = hit.rot % 180 !== 0, c = poikki ? hit.x : hit.z, a = poikki ? hit.z : hit.x, L = puolikas(hit.id) - 0.01, m = keski(Math.max(a - L, Math.min(a + L, poikki ? A.P.z : A.P.x)));
      const alla = [hit.y - 0.1, 2], paalla = [hit.y + 0.4, 1];
      for (const [k, vahin] of o.y < hit.y ? [alla, paalla] : [paalla, alla]) { const q = this.aukko(osat, id, poikki, c, m, k), s = S(poikki, c, m, q.y); if (q.n >= vahin && !this.occupied(id, s)) return s; }
    } else if (BP[hit.id]?.kind === 'post') {   // pylvääseen tähdätessä: se viereinen aukko, jonka puolella tähtäin on
      const H = Math.hypot(d.x, d.z) || 1, ex = d.x / H, ez = d.z / H, lx = A.P.x - hit.x, lz = A.P.z - hit.z, e = lx * ex + lz * ez, sx = (lx - ex * e) * 3 + ex * 0.1, sz = (lz - ez * e) * 3 + ez * 0.1; let ps = -Infinity;
      for (const poikki of [false, true]) for (const i of [-1, 1]) {
        const c = poikki ? hit.x : hit.z, m = (poikki ? hit.z : hit.x) + i * R / 2, q = this.aukko(osat, id, poikki, c, m, A.P.y), v = i * (poikki ? sz : sx), s = S(poikki, c, m, q.y);
        if (q.n >= 2 && v > ps && !this.occupied(id, s)) { ps = v; paras = s; }
      }
    }
    return paras;
  }
  // Tähtäys portaiden yläosaan: seuraavat portaat jatkavat samaan suuntaan, ja lattia tulee tasanteeksi ylimmän askelman tasalle.
  // Toiseen suuntaan käännetyt portaat asetetaan tavalliseen tapaan.
  portaanJatko(id, hit, P, Q) {
    const on = (k) => k === 'portaat' || k === 'portaat1', lattia = LATTIAT.has(id);
    if (!on(hit.id) || !(lattia || on(id) && (this.rot - hit.rot) % 360 === 0)) return null;
    const h = this.heightOf(hit.id); if (P.y < hit.y + h * 0.6) return null;
    const a = hit.rot * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), d = h / 2 + (BP[id].lyhyt ? 0.5 : 1);
    const l = lattia && BP[id].lyhyt ? ((Q.x - hit.x) * c - (Q.z - hit.z) * s > 0 ? 0.5 : -0.5) : 0;   // pieni lattia sille puolelle, jota tähdätään
    return { id, x: +(hit.x + s * d + c * l).toFixed(3), y: hit.y + h - (lattia ? 0.2 : 0), z: +(hit.z + c * d - s * l).toFixed(3), rot: lattia ? 0 : hit.rot };
  }
  canAfford(id) {
    const pc = PIECES.find((p) => p.id === id);
    return !pc || Object.entries(pc.cost).every(([k, n]) => this.g.inv.count(k) >= n);
  }
  // fyysinen päällekkäisyys: yli 30 % pienemmän palan tilavuudesta (nurkkaliitokset ja pylväät seinän päässä sallitaan)
  occupied(id, S) {
    if (id === 'nuotio') return this.g.campfires.list.some((f) => Math.hypot(f.x - S.x, f.z - S.z) < 1.1);
    const A = this.solid(id, S.x, S.y, S.z, S.rot), vA = vol(A);
    // samalla linjalla oleva seinä ja orsi: seinän ala- tai yläpää saa upota orteen
    const upoksissa = (w, o) => { const [ux, uz] = suunta(w.rot); return (w.rot - o.rot) % 180 === 0 && Math.abs((o.x - w.x) * uz - (o.z - w.z) * ux) < 0.06 && (o.y + 0.26 < w.y + 0.3 || o.y > w.y + this.heightOf(w.id) - 0.3); };
    const paassa = (w, p) => { const [ux, uz] = suunta(w.rot), dx = p.x - w.x, dz = p.z - w.z; return Math.abs(dx * uz - dz * ux) < 0.06 && Math.abs(Math.abs(dx * ux + dz * uz) - puolikas(w.id)) < 0.06; };   // pylväs seinän päässä
    for (const b of this.near(S.x, S.z, 3)) {
      if (LATTIAT.has(id) && ORRET.has(b.id) || ORRET.has(id) && LATTIAT.has(b.id)) continue;   // lattia uppoaa orsien väliin
      if (taysi(id) && BP[b.id].kind === 'post' && paassa({ ...S, id }, b) || BP[id].kind === 'post' && taysi(b.id) && paassa(b, S)) continue;
      if (taysi(id) && ORRET.has(b.id) && upoksissa({ ...S, id }, b) || ORRET.has(id) && taysi(b.id) && upoksissa(b, S)) continue;
      if (PAADYT.has(id) && LAPPEET.has(b.id) || LAPPEET.has(id) && PAADYT.has(b.id)) continue;   // päätykolmio on lappeen alla
      const B = this.solid(b.id, b.x, b.y, b.z, b.rot), vB = vol(B);
      let ov = 0;
      for (const a of A) for (const q of B) ov += Math.max(0, Math.min(a.x1, q.x1) - Math.max(a.x0, q.x0)) * Math.max(0, Math.min(a.y1, q.y1) - Math.max(a.y0, q.y0)) * Math.max(0, Math.min(a.z1, q.z1) - Math.max(a.z0, q.z0));
      if (ov > 0.3 * Math.min(vA, vB) + 1e-4) return b;
    }
    return null;
  }
  // laatikot päällekkäisyystestiin (katoille ympäröivä laatikko)
  solid(id, x, y, z, rot) {
    const bx = this.boxesOf({ id, x, y, z, rot });
    if (bx.length) return bx;
    const E = this.extent(id, x, y, z, rot); return [{ x0: E.x0, x1: E.x1, z0: E.z0, z1: E.z1, y0: y, y1: E.top }];
  }
  heightOf(id) {
    if (id === 'katto') return 1.1; if (id === 'harja') return 0.6;
    const boxes = BP[id]?.leaf || BP[id]?.cols || [];
    return Math.max(0.25, ...boxes.map((b) => b[4]));
  }
  extent(id, x, y, z, rot) {
    const boxes = this.boxesOf({ id, x, y, z, rot });
    if (!boxes.length) return { x0: x - 1, x1: x + 1, z0: z - 1, z1: z + 1, top: y + this.heightOf(id) };
    return boxes.reduce((e, q) => ({ x0: Math.min(e.x0, q.x0), x1: Math.max(e.x1, q.x1), z0: Math.min(e.z0, q.z0), z1: Math.max(e.z1, q.z1), top: Math.max(e.top, q.y1) }), { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, top: -Infinity });
  }

  // ---------- kantavuus ----------
  mat(id) { const w = WOOD[BP[id]?.wood] || WOOD.puu; return BP[id]?.lyhyt ? { v: w.v / 2, h: w.h / 2 } : w; }
  grounded(id, x, y, z, rot) {
    const E = this.extent(id, x, y, z, rot);
    for (const [qx, qz] of [[E.x0 + 0.1, E.z0 + 0.1], [E.x1 - 0.1, E.z0 + 0.1], [E.x0 + 0.1, E.z1 - 0.1], [E.x1 - 0.1, E.z1 - 0.1], [x, z]]) if (this.T.height(qx, qz) >= y - 0.35) return true;
    return false;
  }
  // liitos: null (ei kosketa), 'v' (tuki suoraan alla) tai 'h' (sivuliitos / riippuva)
  link(child, parent) {
    const C = child, P = parent, g = 0.07;
    const ox = Math.min(C.x1, P.x1) - Math.max(C.x0, P.x0), oz = Math.min(C.z1, P.z1) - Math.max(C.z0, P.z0), oy = Math.min(C.top, P.top) - Math.max(C.y, P.y);
    if (ox < -g || oz < -g || oy < -g) return null;
    if (Math.abs(P.top - C.y) < 0.3 && ox > 0.05 && oz > 0.05) return 'v';
    return 'h';
  }
  ext(b) { const E = this.extent(b.id, b.x, b.y, b.z, b.rot); E.y = b.y; return E; }
  // kaikkien palojen kantavuus: maasta alkava "paras polku" (Dijkstra, suurin arvo)
  computeStab() {
    this.dirty = false; this.stab.clear();
    const nodes = this.list.filter((b) => STRUCTURAL.has(b.id)), E = new Map(nodes.map((b) => [b, this.ext(b)]));
    const open = [];
    for (const b of nodes) if (this.grounded(b.id, b.x, b.y, b.z, b.rot)) { this.stab.set(b, JUURI[b.vaihe || 0]); open.push(b); }
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (this.stab.get(open[i]) > this.stab.get(open[bi])) bi = i;
      const p = open.splice(bi, 1)[0], sp = this.stab.get(p), Ep = E.get(p);
      for (const c of nodes) {
        if (c === p || Math.abs(c.x - p.x) > 4.5 || Math.abs(c.z - p.z) > 4.5) continue;
        const l = this.link(E.get(c), Ep); if (!l) continue;
        const s = sp - this.mat(c.id)[l] * HEIKKO[c.vaihe || 0];
        if (s > (this.stab.get(c) ?? 0) + 1e-6) { this.stab.set(c, s); open.push(c); }
      }
    }
  }
  stabOf(b) { if (this.dirty) this.computeStab(); return STRUCTURAL.has(b.id) ? (this.stab.get(b) ?? 0) : 1; }
  // haamun kantavuus nykyisessä rakennelmassa
  stabAt(id, S) {
    if (!STRUCTURAL.has(id)) return 1;
    if (this.grounded(id, S.x, S.y, S.z, S.rot)) return 1;
    if (this.dirty) this.computeStab();
    const C = this.extent(id, S.x, S.y, S.z, S.rot); C.y = S.y;
    let best = 0;
    for (const b of this.near(S.x, S.z, 3)) {
      if (!STRUCTURAL.has(b.id)) continue;
      const l = this.link(C, this.ext(b)); if (!l) continue;
      best = Math.max(best, (this.stab.get(b) ?? 0) - this.mat(id)[l]);
    }
    return best;
  }
  collapseUnstable() {
    this.computeStab();
    const fallen = this.list.filter((b) => STRUCTURAL.has(b.id) && (this.stab.get(b) ?? 0) <= 0.001);
    for (const b of fallen) {
      this.list = this.list.filter((q) => q !== b);
      this.falling.push({ b, t: 0, vy: 0, spin: (Math.random() - 0.5) * 3, tilt: (Math.random() - 0.5) * 2 });
    }
    if (fallen.length) { this.dirty = true; this.suojat = null; }
    return fallen;
  }

  // ---------- lahoaminen ----------
  // Onko palan päällä katto tai lattia. Muistetaan, kunnes jokin pala lisätään tai puretaan.
  suojassa(b) {
    this.suojat ||= new Map();
    if (!this.suojat.has(b)) {
      const top = this.extent(b.id, b.x, b.y, b.z, b.rot).top - 0.15;
      this.suojat.set(b, this.near(b.x, b.z, 0).some((k) => k !== b && ['katto', 'harja', 'lattia', 'kivilattia', 'lattia1', 'kivilattia1'].includes(k.id)
        && k.y >= top && k.y > b.y + 0.2 && Math.max(Math.abs(k.x - b.x), Math.abs(k.z - b.z)) < (BP[k.id].lyhyt ? 0.65 : 1.15)));
    }
    return this.suojat.get(b);
  }
  // Muutama pala ruudussa vuorollaan; jokainen saa sen ajan ja sateen, joka on kertynyt sen edellisestä vuorosta
  lahota(dt, sade) {
    const d = dt / this.g.sky.dayLength; this.pv += d; this.sade += d * Math.min(1, sade);
    let muuttui = false; const pettaa = [];
    for (let k = Math.min(this.list.length, 1 + (this.list.length >> 7)); k > 0; k--) {
      const b = this.list[this.lahoI = (this.lahoI + 1) % this.list.length], pv = this.pv - b.pv, s = this.sade - b.sade;
      b.pv = this.pv; b.sade = this.sade;
      if (!kesto(b.id)) continue;
      lahoaa(b, pv, s, this.suojassa(b), STRUCTURAL.has(b.id) && (b.maassa ??= this.grounded(b.id, b.x, b.y, b.z, b.rot)));
      if (vaihe(b) !== (b.vaihe || 0)) {
        naytaLaho(b); muuttui = true;
        if (b.vaihe === 3 && Math.hypot(b.x - this.g.player.pos.x, b.z - this.g.player.pos.z) < 40) this.g.ui.toast(`${this.name(b.id)} on laho.`, 'bad');
      }
      if (b.laho >= 1 && STRUCTURAL.has(b.id)) pettaa.push(b);   // kalusteet eivät hajoa, joten arkun tavarat ovat turvassa
    }
    if (!muuttui && !pettaa.length) return;
    this.dirty = true;
    for (const b of pettaa) { this.list = this.list.filter((q) => q !== b); this.suojat = null; this.falling.push({ b, t: 0, vy: 0, spin: (Math.random() - 0.5) * 2, tilt: (Math.random() - 0.5) * 2 }); }
    // terveet palat, jotka putoavat lahon mukana, jättävät aineensa maahan
    for (const b of this.collapseUnstable()) for (const [k, n] of Object.entries(PIECES.find((p) => p.id === b.id).cost)) { const m = palautus(b, k, n); if (m > 0) this.g.drops.add(k, m, null, b.x, b.y + 0.5, b.z); }
    if (pettaa.length) { this.g.ui.toast(`${this.name(pettaa[0].id)} petti.`, 'bad'); this.g.sfx.hajoaa(Math.max(0.15, 1 - Math.hypot(pettaa[0].x - this.g.player.pos.x, pettaa[0].z - this.g.player.pos.z) / 40)); this.g.save(); }
  }
  // Vasaralla korjaus: laho kohta vaihdetaan uuteen puuhun
  repairAimed() {
    const b = this.aim()?.b;
    if (!b || b.fire || !b.vaihe) { this.g.ui.toast(b && !b.fire ? 'Tämä on vielä terve.' : 'Tähtää korjattavaan palaan.', 'bad'); return; }
    const [k, n] = korjausHinta(b);
    if (this.g.inv.count(k) < n) { this.g.ui.toast('Aineet eivät riitä', 'bad'); return; }
    this.g.sfx.swish();
    this.g.player.startHammer(b.x, Math.min(this.g.player.pos.y + 1.2, this.extent(b.id, b.x, b.y, b.z, b.rot).top), b.z, () => {
      if (!this.list.includes(b) || this.g.inv.count(k) < n) return;
      this.g.inv.remove(k, n); b.laho = 0; naytaLaho(b); this.dirty = true;
      this.g.sfx.vasara(); this.g.particles.emit(b.x, b.y + 0.6, b.z, 14, 0xc9a26b, { speed: 2.2, up: 1.6 }); this.g.ui.inv(this.g.inv); this.g.save();
    });
  }

  // kantavuusvärit palojen materiaaleihin (vasara kädessä ja asetus päällä)
  tintMat(base, col) {
    const k = base.uuid + col;
    if (!this.tints.has(k)) { const m = base.clone(); m.emissive = new THREE.Color(col); m.emissiveIntensity = 0.2; m.onBeforeCompile = base.onBeforeCompile; m.customProgramCacheKey = base.customProgramCacheKey; m.color = base.color.clone().lerp(new THREE.Color(col), 0.12); this.tints.set(k, m); }
    return this.tints.get(k);
  }
  applyTint(on) {
    on = on && this.showStab;
    this.tinted = on;
    for (const b of this.list) {
      const col = on && STRUCTURAL.has(b.id) ? stabColor(this.stabOf(b)) : null;
      if (b.tint === col) continue;
      b.tint = col;
      b.obj.traverse((m) => { if (m.isMesh && m.userData.base) m.material = col == null ? m.userData.base : this.tintMat(m.userData.base, col); });
    }
  }

  // ---------- animaatiot: asetus (pieni ponnahdus) ja romahdus (putoaa, kiertyy ja katoaa pölypilveen) ----------
  tick(dt) {
    this.t += dt;
    for (const a of this.anims) { a.t += dt; const u = Math.min(1, a.t / 0.2), k = 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2); a.b.obj.scale.setScalar(0.86 + 0.14 * k); }
    this.anims = this.anims.filter((a) => a.t < 0.2 || (a.b.obj.scale.setScalar(1), false));
    if (this.sovittu !== this.list || this.sovittuja !== this.list.length) { this.sovittu = this.list; this.sovittuja = this.list.length; this.sovita(); }
    for (const b of this.ovet) {
      b.kaanto = Math.max(0, Math.min(1, b.kaanto + (b.open ? dt : -dt) / 0.55)); if (b.kaanto || b.lehti) this.asetaOvi(b);
      b.tila = b.kaanto ? 1 : Math.max(0, b.tila - dt / 0.35); if (b.open ? b.kaanto === 1 : !b.tila) this.ovet.delete(b);   // tila: collide
    }
    // kirstun kansi: nousee, kun kirstu avataan, ja putoaa kiinni kiihtyen
    const auki = this.g.invOpen ? this.g.ui.invui?.chest : null;
    if (auki) this.kannet.add(auki);
    for (const b of this.kannet) {
      const k = b.obj.userData.kansi; b.kansi = Math.max(0, Math.min(1, (b.kansi || 0) + (b === auki ? dt / 0.45 : -dt / 0.35)));
      if (k) k.rotation.x = -1.2 * (b === auki ? 1 - (1 - b.kansi) ** 3 : b.kansi * (2 - b.kansi));
      if (!b.kansi && b !== auki) this.kannet.delete(b);
    }
    for (const f of this.falling) {
      f.t += dt; f.vy -= 14 * dt;
      const o = f.b.obj; o.position.y += f.vy * dt; o.rotation.y += f.spin * dt; o.rotation.z += f.tilt * dt;
      if (f.t > 0.9) { this.scene.remove(o); this.g.particles.emit(o.position.x, o.position.y + 0.6, o.position.z, 16, 0x9c8a6c, { speed: 3, up: 1.5, life: 1.2 }); }
    }
    if (this.falling.some((f) => f.t > 0.9 && !f.purettu)) this.g.sfx.chop();
    this.falling = this.falling.filter((f) => f.t <= 0.9);
  }

  // ---------- joka ruutu: haamu, HUD ja toiminnot (vasara valittuna ja pala valittuna) ----------
  update(dt, inp, active) {
    this.tick(dt);
    const hammer = active || this.g.ui.selectedItem?.() === 'vasara';
    this.applyTint(hammer && !this.g.invOpen);
    let id = this.g.buildSel;
    if (!active || !id) { this.hideGhost(); this.showHud(null); return false; }
    this.g.ui.prompt('');
    if (inp.consume('Mitta') && toinenPituus(id)) { this.g.buildSel = toinenPituus(id); this.g.sfx.uiSound?.('naps', 0.3); return true; }
    const A = this.aim(taysi(id)), S = A && this.snap(id, A);
    if (!S) { this.hideGhost(); this.showHud({ id, msg: 'Liian kaukana', bad: true }); if (inp.consume('KeyX')) this.removeAimed(); if (inp.consume('Korjaa')) this.repairAimed(); return true; }
    id = S.id = this.oikeaMuoto(id, S, A);
    if (this.ghostId !== id) {
      this.hideGhost(); this.ghost = this.build(id); this.ghostId = id; this.scene.add(this.ghost);
      this.ghost.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; m.renderOrder = 5; } });
      this.ghost.position.set(S.x, S.y, S.z);
    }
    const affordable = this.canAfford(id), occ = this.occupied(id, S), st = this.stabAt(id, S);
    const water = id !== 'nuotio' ? false : this.T.height(S.x, S.z) < 0.3;
    const ok = affordable && !occ && st > 0.001 && !water;
    this.asettele(id, this.ghost, S.x, S.y, S.z); if (id === 'ovi') this.sovitaOvi(this.ghost, S); else if (AINE[id] === 'kivi') this.kavenna(this.ghost, id, this.kehys(S));
    // haamu: kantavuuden väri, hento syke; liukuu napsautuskohtaan
    this.ghostMat.color.setHex(stabColor(st)); this.ghostMat.opacity = 0.42 + 0.1 * Math.sin(this.t * 5);
    this.ghost.traverse((m) => { if (m.isMesh) m.material = ok ? this.ghostMat : this.badMat; });
    const gp = this.ghost.position, far = Math.hypot(gp.x - S.x, gp.y - S.y, gp.z - S.z) > 3, k = far ? 1 : Math.min(1, dt * 28);
    gp.x += (S.x - gp.x) * k; gp.y += (S.y - gp.y) * k; gp.z += (S.z - gp.z) * k;
    const ry = S.rot * Math.PI / 180; let dr = ry - this.ghost.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    this.ghost.rotation.y += dr * Math.min(1, dt * 22); this.ghost.visible = true;
    const pc = PIECES.find((p) => p.id === id);
    const reason = !affordable ? 'Aineet eivät riitä' : occ ? `Paikalla on jo ${this.name(occ.id).toLowerCase()}` : water ? 'Ei veteen' : st <= 0.001 ? 'Ei pysy pystyssä. Aloita maasta tai seinän vierestä' : null;
    this.showHud({ id, S, st, reason, aimed: A.b && !A.b.fire ? A.b : null });
    if (inp.consume('Attack')) {
      if (!ok) { this.g.ui.toast(reason, 'bad'); this.g.sfx.uiSound?.('naps', 0.4); }
      else {
        const box = new THREE.Box3().setFromObject(this.ghost), y = Math.min(Math.max(this.g.player.pos.y + 1.2, box.min.y), box.max.y);   // isku palan lähimpään korkeuteen
        this.g.sfx.swish();
        this.g.player.startHammer(S.x, y, S.z, () => this.commit(id, { ...S }));
      }
    }
    if (inp.consume('KeyX')) this.removeAimed(); if (inp.consume('Korjaa')) this.repairAimed();
    return true;
  }

  // Vasara osui: pala paikalleen, aineet repusta. Ehdot tarkistetaan uudelleen, koska tilanne on voinut muuttua iskun aikana.
  commit(id, S) {
    if (!this.canAfford(id) || this.occupied(id, S) || this.stabAt(id, S) <= 0.001) return;
    for (const [k, n] of Object.entries(PIECES.find((p) => p.id === id).cost)) this.g.inv.remove(k, n);
    if (id === 'nuotio') { this.g.campfires.add(S.x, S.z); this.g.respawn = { x: S.x, z: S.z }; this.g.sfx.fire(); }
    else { this.add(id, S.x, S.y, S.z, S.rot); if (kivea(id)) this.g.sfx.stone(); else this.g.sfx.vasara(); }
    this.g.particles.emit(S.x, S.y + 0.3, S.z, 14, 0xc9a26b, { speed: 2.2, up: 1.6 });
    this.g.ui.inv(this.g.inv); this.g.save();
  }

  // rakennus-HUD: valittu pala, kierto, napsautus, kantavuus, hinta ja ohjeet
  showHud(o) {
    const el = this.hud; if (!el) return;
    if (!o) { if (!el.classList.contains('hidden')) el.classList.add('hidden'); this.hudKey = ''; return; }
    const pc = PIECES.find((p) => p.id === o.id), inv = this.g.inv;
    const free = !this.snapEnabled || this.g.input?.down('Vapaa');
    const pct = o.st != null ? Math.round(o.st * 100) : null;
    const cost = Object.entries(pc.cost).map(([k, n]) => { const h = inv.count(k); return `<span class="${h >= n ? 'ok' : 'no'}">${ITEMS[k]?.name || k} ${Math.min(h, 999)} / ${n}</span>`; }).join('');
    const status = o.reason || o.msg;
    const key = [o.id, o.S?.rot ?? this.rot, free, pct, status, cost, o.aimed?.id, o.aimed?.vaihe, ...['lyo', 'vapaa', 'pura', 'suojaa', 'mitta', 'korjaa'].map(vihjeSana)].join('|');
    if (key === this.hudKey) return;
    this.hudKey = key; el.classList.remove('hidden');
    const kanto = pct != null && STRUCTURAL.has(o.id) ? `<div class="kh${pct <= 0 ? ' no' : ''}"><span>Kantavuus ${Math.max(0, pct)} %</span><div class="palkki" style="--p:${Math.max(0, pct)}%"><i style="background:#${stabColor(o.st).toString(16).padStart(6, '0')}"></i></div></div>` : '';
    el.innerHTML = `<b>${pc.name}</b><div class="kh"><span>${Math.round(o.S?.rot ?? this.rot)}°, ${free ? 'vapaa sijoitus' : 'ruudukossa'}</span></div>${kanto}<div class="kh">${cost}</div>${status ? `<div class="kh no">${status}</div>` : ''}${o.aimed?.vaihe ? `<div class="kh"><span>${this.name(o.aimed.id)}: ${VAIHEET[o.aimed.vaihe].toLowerCase()}</span></div>` : ''}`
      + keyRow([['Aseta', vihje('lyo')], ['Kierrä', 'WHEEL'], ['Vaihda pala', 'Shift+WHEEL'], ...(toinenPituus(o.id) ? [[`Pituus ${pc.lyhyt ? '2 m' : '1 m'}`, vihje('mitta')]] : []), ['Vapaa sijoitus', vihje('vapaa')], [`Pura${o.aimed ? ' ' + this.name(o.aimed.id).toLowerCase() : ''}`, vihje('pura')], ...(o.aimed?.vaihe ? [[`Korjaa (${this.hinta(o.aimed)})`, vihje('korjaa')]] : []), ['Valikko', vihje('suojaa')]]);
  }

  hinta(b) { const [k, n] = korjausHinta(b); return `${n} ${(ITEMS[k]?.name || k).toLowerCase()}`; }
  removeAimed() {
    const A = this.aim();
    if (!A || !A.b) { this.g.ui.toast('Tähtää purettavaan palaan.', 'bad'); return; }
    const b = A.b;
    if (b.items?.some(Boolean)) { this.g.ui.toast('Tyhjennä arkku ensin.', 'bad'); return; }
    this.g.sfx.swish();
    this.g.player.startHammer(A.P.x, A.P.y, A.P.z, () => this.dismantle(b));
  }
  // Vasara osui purettavaan palaan. Pala on voinut kadota tai kirstu täyttyä iskun aikana.
  dismantle(b) {
    if (b.fire ? !this.g.campfires.list.includes(b.fire) : !this.list.includes(b)) return;
    if (b.items?.some(Boolean)) return;
    if (b.fire) {
      this.scene.remove(b.group);
      this.g.campfires.list = this.g.campfires.list.filter((f) => f !== b.fire);
      if (this.g.respawn && Math.hypot(this.g.respawn.x - b.x, this.g.respawn.z - b.z) < 0.1) this.g.respawn = { x: this.g.spawnPoint.x, z: this.g.spawnPoint.z };
      const pcFire = PIECES.find((p) => p.id === 'nuotio');
      for (const [k, n] of Object.entries(pcFire?.cost || {})) { const m = k === 'puu' ? Math.floor(n * Math.min(1, b.fire.fuel / FIRE_START)) : n; if (m > 0) this.g.gain(k, m); }   // palanut puu ei palaudu
      this.g.ui.inv(this.g.inv); this.g.ui.toast('Nuotio purettu. Kivet ja loput puut tulivat takaisin.', 'good'); this.g.sfx.chop(); this.g.save();
      return;
    }
    this.list = this.list.filter((q) => q !== b); this.dirty = true; this.suojat = null;
    this.falling.push({ b, t: 0.5, vy: -1, spin: 0, tilt: 0.6, purettu: true });   // purettu pala kaatuu lyhyesti ja hajoaa
    const pc = PIECES.find((p) => p.id === b.id);
    for (const [k, n] of Object.entries(pc?.cost || {})) if (palautus(b, k, n)) this.g.gain(k, palautus(b, k, n));
    const collapsed = this.collapseUnstable();
    for (const fallen of collapsed) for (const [k, n] of Object.entries(PIECES.find((p) => p.id === fallen.id)?.cost || {})) if (palautus(fallen, k, n)) this.g.gain(k, palautus(fallen, k, n));
    this.g.ui.inv(this.g.inv);
    this.g.ui.toast(`${pc?.name || 'Rakennuspala'} purettu.${collapsed.length ? ` ${collapsed.length} ${collapsed.length > 1 ? 'palaa' : 'pala'} romahti samalla.` : ''} ${b.vaihe ? 'Lahosta puusta ei saa kaikkea takaisin.' : 'Aineet tulivat takaisin.'}`, collapsed.length ? 'bad' : 'good');
    if (kivea(b.id)) this.g.sfx.stone(); else this.g.sfx.hajoaa(); this.g.save();
  }
  hideGhost() { if (this.ghost) this.ghost.visible = false; }
  name(id) { return PIECES.find((p) => p.id === id)?.name || id; }

  // E: ovi auki/kiinni, makuulava herätyspaikaksi, työpöytä (valmistus) ja kirstu (säilytys)
  focus(x, z) {
    let best = null, bd = 2.2;
    for (const b of this.near(x, z, 2)) {
      if (!['ovi', 'vuode', 'arkku', 'tyopenkki'].includes(b.id)) continue;
      const d = Math.hypot(b.x - x, b.z - z);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }
  use(b) {
    if (b.id === 'ovi') {
      b.open = !b.open; this.ovet.add(b);
      if (!b.kaanto) { const [ux, uz] = suunta(b.rot), p = this.g.player.pos; b.sisaan = (p.z - b.z) * ux - (p.x - b.x) * uz > 0; }   // avaajasta poispäin
      this.g.sfx.ovi(b.open, (1 - b.kaanto) * 0.55); this.g.save();
    } else if (b.id === 'vuode') { this.g.respawn = { x: b.x, z: b.z }; if (!this.g.uni.nukahda()) this.g.save(); }
    else if (b.id === 'tyopenkki') this.g.openBench(b);
    else if (b.id === 'arkku') this.g.openChest(b);
  }
  label(b) { return b.id === 'ovi' ? (b.open ? 'Sulje ovi' : 'Avaa ovi') : b.id === 'vuode' ? (this.g.uni.vasynyt ? 'Nuku aamuun' : 'Aseta herätyspaikka') : b.id === 'arkku' ? 'Avaa arkku' : 'Käytä työpöytää'; }
}

// säde vs. akselinsuuntainen laatikko: { t, n } tai null
const vol = (L) => L.reduce((v, q) => v + (q.x1 - q.x0) * (q.y1 - q.y0) * (q.z1 - q.z0), 0);
function rayBox(o, d, B) {
  let t0 = 0, t1 = Infinity, n = null;
  for (const [a, lo, hi, nn] of [['x', B.x0, B.x1, [1, 0, 0]], ['y', B.y0, B.y1, [0, 1, 0]], ['z', B.z0, B.z1, [0, 0, 1]]]) {
    if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo || o[a] > hi) return null; continue; }
    let ta = (lo - o[a]) / d[a], tb = (hi - o[a]) / d[a], sgn = -1;
    if (ta > tb) { [ta, tb] = [tb, ta]; sgn = 1; }
    if (ta > t0) { t0 = ta; n = nn.map((v) => v * sgn); }
    t1 = Math.min(t1, tb);
    if (t0 > t1) return null;
  }
  return t0 > 0 ? { t: t0, n } : null;
}
