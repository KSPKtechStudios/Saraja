// Rakentaminen (v0.70): valitun palan haamu kameran keskisäteen osumakohtaan.
// - Napsautus lukee tähdätyn pinnan: palan päälle (yläpinta), viereen samaan tasoon (sivupinta) tai maastoon.
//   2 m:n ruudukko: lattiat ruutujen keskelle, seinät lähimmälle ruudun reunalle (suunta valitaan itse), pylväät
//   kulmiin, kalusteet 0,5 m:n ruudukkoon. Ctrl pohjassa: vapaa sijoitus ilman ruudukkoa.
// - Kierto rullalla (90°, 45° tai 15° askel; rakenneosat ruudukossa aina 90°), Shift + rulla vaihtaa palaa.
// - Kantavuus: ks. WOOD (building.js), menetys puulaadun mukaan. Haamu ja (asetuksesta) kaikki palat värjätään kantavuuden mukaan; tuen purku romahduttaa
//   tuettomat palat (putoamisanimaatio, aineet palautuvat).
// Törmäykset: palat ovat akselinsuuntaisia laatikoita (vino kierto -> ympäröivä laatikko), joiden päällä voi kävellä
// ja joiden läpi ei pääse (askel enintään 0,55 m, joten portaat nousevat).
import { palaTuttu } from './avaus.js';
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
import { makeKatto, asetaKatto, KALTEVUUS } from './katto.js';
import { makeMaasoihtu } from './maasoihtu.js';
import { makeSeinasoihtu, makeKattokruunu, TULET, teeLiekit, asetaKetju, ketjunPituus, kruununMatka, KRUUNU_ALA } from './valaisimet.js';
import { KEHI } from './kehitys.js';
import { windState } from './materials.js';
import { makeMuuri, asetaMuuri } from './kivimuuri.js';
import { makeAkkuna, makeHirsiakkuna, makeKiviakkuna, makeKarmi, makeOvilehti, karmiGeo, lehtiGeo, KARMI, makePaaty } from './seinaosat.js';
import { makeLaveri } from './laveri.js';
import { makeAita } from './riukuaita.js';
import { makePortaat, asetaPortaat } from './portaat.js';
import { FIRE_START } from './campfires.js';
import { ehdota, pisteyta, kaannaPaasta, kulma, kohtisuora, ulos, sisaan } from './liitos.js';
import { column } from './kivet.js';
import { makeHonkapylvas, asetaHonkapylvas, makeHonkaorsi, asetaHonkaorsi } from './honkahirsi.js';
import { Koneet, KONEET, onKone } from './koneet.js';
import { makePortti, makeKivikori, makeVipu, makeAstinlauta, makeVakipyora, makeSalpa, makeTukki, makeKoysi, asetaTapa } from './konemallit.js';

const kiinnike = (id) => !!(KONEET[id]?.kiinnike || TULET[id]?.kiinni);   // seinään tai kattoon kiinnitettävä pala: ei tarvitse omaa tilaa
const STEP_UP = 0.55;
const REACH = 9;             // asetusmatka pelaajasta (m)
const STRUCTURAL = new Set(['lattia', 'kivilattia', 'portaat', 'pylvas', 'palkki', 'seina', 'ikkuna', 'honkaikkuna', 'kiviikkuna', 'ovi', 'kiviseina', 'katto', 'harja', 'paaty', 'harjapaaty', 'matala', 'aita', 'honkapylvas', 'honkaorsi', 'honkaseina', 'portti']);
// Kantavuus (Valheimin tapaan): maahan tukeutuva pala = 100 %. Tuki heikkenee jokaisessa liitoksessa: pystysuunnassa
// (pala toisen päällä) vähän, sivusuunnassa (uloke) paljon. Kivi kantaa pystyyn pitkälle mutta huonosti ulokkeena.
// Menetys riippuu palan puulaadusta (building.js WOOD): puu heikoin, ydinpuu (honka) vahvin puista, kivi kantaa
// pystyyn pitkälle mutta huonosti ulokkeena.
const ROT_STEPS = [15, 45, 90];
const TARTTUU = 1.05;        // kuinka kaukaa tähtäimestä liitoskohta vielä vetää palan puoleensa (m)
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
  maasoihtu: { kind: 'item', make: () => [makeMaasoihtu()], cols: [[-0.1, 0, -0.1, 0.1, 1.7, 0.1]] },
  // lapi: ei törmäystä, mutta tähtäys osuu (valaisimet.js). Kruunun laatikko on renkaan alla, ja boxesOf siirtää sen ketjun päähän.
  seinasoihtu: { kind: 'item', lapi: true, make: makeSeinasoihtu, cols: [[-0.09, -0.32, 0, 0.09, 0.33, 0.36]] },
  kattokruunu: { kind: 'item', lapi: true, make: makeKattokruunu, cols: [[-0.5, -KRUUNU_ALA, -0.5, 0.5, -0.02, 0.5]] },
  vuode: { kind: 'item', make: makeLaveri, cols: [[-1, 0, -0.5, 1, 0.45, 0.5]] },
  aita: { kind: 'wall', make: () => makeAita(), cols: [[-1, 0, -0.06, 1, 1, 0.06]] },
  // koneet (koneet.js). Portin lehti on viimeinen laatikko: se nousee portin mukana.
  koysi: { kind: 'item', make: makeKoysi, cols: [[-0.3, 0, -0.3, 0.3, 0.3, 0.3]] },
  vakipyora: { kind: 'item', make: () => makeVakipyora(), cols: [[-0.1, -0.13, 0, 0.1, 0.13, 0.4]] },
  salpa: { kind: 'item', make: () => makeSalpa(), cols: [[-0.2, -0.17, 0, 0.2, 0.17, 0.13]] },
  vipu: { kind: 'item', make: () => makeVipu(), cols: [[-0.2, 0, -0.4, 0.2, 0.62, 0.4]] },
  astinlauta: { kind: 'item', make: () => makeAstinlauta(), cols: [[-0.5, 0, -0.5, 0.5, 0.13, 0.5]] },
  kivikori: { kind: 'item', make: () => makeKivikori(), cols: [[-0.28, 0, -0.28, 0.28, 0.5, 0.28]] },
  tukki: { kind: 'item', make: () => makeTukki(), cols: [[-1.2, 0, -0.1, -1, 3, 0.1], [1, 0, -0.1, 1.2, 3, 0.1]] },
  portti: { kind: 'wall', make: () => makePortti(), cols: [[-1, 0, -0.12, -0.8, 3.8, 0.12], [0.8, 0, -0.12, 1, 3.8, 0.12]], leaf: [[-0.8, 0, -0.07, 0.8, 1.9, 0.07]] },
  // Nuotio käyttää samaa tulisijan mallia myös haamun kuvana.
  nuotio: { kind: 'item', make: () => [makeHearth(0.8)], cols: [[-0.7, 0, -0.7, 0.7, 0.5, 0.7]] },
};
// Puulaatuversiot (esim. Honkapylväs = Tukipylvään malli ydinpuusta) ja jokaisen palan puulaatu
for (const p of PIECES) { if (p.base && BP[p.base]) BP[p.id] = { ...BP[p.base] }; if (BP[p.id]) BP[p.id].wood = pieceWood(p); }
Object.assign(BP.honkapylvas, { make: () => [makeHonkapylvas()], aseta: asetaHonkapylvas });
Object.assign(BP.honkaorsi, { make: () => [makeHonkaorsi()], aseta: asetaHonkaorsi });
Object.assign(BP.honkaseina, { make: () => [makeSeina()], aseta: asetaSeina, cols: [[-1, 0, -0.15, 1, 2, 0.15]] });

// 1 m:n versiot: sama rakenne, puolet mitasta. Ne asettuvat 1 m:n ruudukkoon, ja liitos vie puolet kantavuudesta, joten metreissä kantavuus on sama.
const vaaka = (d, h) => [[-0.5, 0, -d, 0.5, h, d]], LYHYET = {
  lattia: { make: () => [makeLattia(1)], cols: vaaka(0.5, 0.2) }, kivilattia: { make: () => [makeKiveys(1)], cols: vaaka(0.5, 0.2) },
  portaat: { make: () => [makePortaat(4)], cols: [0, 1, 2, 3].map((k) => [-1, 0, -0.5 + 0.25 * k - (k === 3 ? 0.17 : 0), 1, 0.25 * (k + 1), -0.25 + 0.25 * k]) },
  pylvas: { make: () => [makeTolppa(1)], cols: [[-0.13, 0, -0.13, 0.13, 1, 0.13]] }, honkapylvas: { make: () => [makeHonkapylvas(1)], cols: [[-0.13, 0, -0.13, 0.13, 1, 0.13]] },
  palkki: { make: () => [makeOrsi(1)], cols: vaaka(0.13, 0.26) }, honkaorsi: { make: () => [makeHonkaorsi(1)], cols: vaaka(0.13, 0.26) },
  seina: { make: () => [makePuuseina(1)], cols: vaaka(0.11, 2) }, kiviseina: { make: () => [makeMuuri(1)], cols: vaaka(0.15, 2) },
  aita: { make: () => makeAita(1), cols: vaaka(0.06, 1) },
};
LYHYET.honkaseina = { make: () => [makeSeina(1)], cols: vaaka(0.15, 2) };
for (const p of PIECES) if (p.lyhyt) { BP[p.id] = { ...BP[p.lyhyt], ...LYHYET[p.lyhyt], lyhyt: true }; STRUCTURAL.add(p.id); }

export const ORRET = new Set(['palkki', 'palkki1', 'honkaorsi', 'honkaorsi1']), LATTIAT = new Set(['lattia', 'lattia1', 'kivilattia', 'kivilattia1']);
export const SUOJAT = new Set(['katto', 'harja', ...LATTIAT]);   // sade ei pääse läpi
export const LAPPEET = new Set(['katto', 'harja']), PAADYT = new Set(['paaty', 'harjapaaty']);
// seinien aine: akkuna tehdään viereisen seinän aineesta, ja oven karmi on seinän syvyinen
export const AINE = { seina: 'lauta', seina1: 'lauta', matala: 'lauta', ikkuna: 'lauta', honkaseina: 'hirsi', honkaseina1: 'hirsi', honkaikkuna: 'hirsi', kiviseina: 'kivi', kiviseina1: 'kivi', kiviikkuna: 'kivi' };
const SOIHTUSEINAT = new Set(['seina', 'seina1', 'matala', 'honkaseina', 'honkaseina1', 'kiviseina', 'kiviseina1']);
const KIINNI = { seina: 'Kiinnitä seinään tai pylvääseen', katto: 'Ripusta orren, välipohjan tai katon alle' };
// lappeen alapinta: katto nousee +z:aan, harjan keskellä on harjahirsi (katto.js)
const kattoAla = (b, x, z) => { const v = sisaan(b, x, z)[1]; return b.y + (b.id === 'katto' ? KALTEVUUS * (v + 1) : Math.abs(v) < 0.09 ? 0.385 : KALTEVUUS * (1 - Math.abs(v))); };
const AKKUNA = { lauta: 'ikkuna', hirsi: 'honkaikkuna', kivi: 'kiviikkuna' }, KAPEA = { lauta: 'seina1', hirsi: 'honkaseina1', kivi: 'kiviseina1' };
export const taysi = (id) => !!AINE[id] && id !== 'matala' || id === 'ovi';   // kerroksen korkuinen seinä, akkuna tai ovi
export const puolikas = (id) => BP[id].lyhyt ? 0.5 : 1, suunta = (rot) => { const a = rot * Math.PI / 180; return [Math.cos(a), -Math.sin(a)]; };
// Hirsien ja muurin päät jatkuvat yli ruudun nurkkia varten. Katkaistu muoto päättyy ruudun reunaan (oven tai toisenlaisen seinän vieressä).
const katkaistut = new Map();
// matala: yläpää on orren sisällä, joten muoto päättyy orren keskelle eikä pilkota sen päältä.
function lajiOf(id) { return LATTIAT.has(id) ? 'lattia' : ORRET.has(id) ? 'orsi' : LAPPEET.has(id) ? 'lape' : BP[id].kind === 'wall' && PAADYT.has(id) ? 'paaty' : BP[id].kind || id; }
const ESTEET = { pelaaja: 'Seisot tiellä', otus: 'Otus on tiellä', puu: 'Puu on tiellä', kanto: 'Kanto on tiellä', kivi: 'Kivi on tiellä' };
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
export const UPOTUS = 0.04;   // lattian pohja orren pohjasta: lankut jäävät kaksi senttiä orren yläpinnan alle, joten orret näkyvät kehyksenä

const kivea = (id) => !!PIECES.find((p) => p.id === id)?.cost.kivi;   // kivestä tehdyt palat kolahtavat, puisia vasaroidaan

export class BuildSystem {
  constructor(game) {
    this.g = game; this.scene = game.scene; this.T = game.world.terrain;
    this.M = makeMats(); this.tints = new Map();
    this.list = []; this.rot = 0; this.ghost = null; this.ghostId = null;
    const st = (() => { try { return JSON.parse(localStorage.getItem('saraja-rakennus') || '{}'); } catch { return {}; } })();
    this.snapEnabled = st.snap ?? true; this.rotStep = ROT_STEPS.includes(st.step) ? st.step : 15; this.kaanto = 0; this.vuoro = 0; this.ikkuna = false; this.showStab = st.stab ?? true;
    this.ghostMat = new THREE.MeshBasicMaterial({ color: 0x86d860, transparent: true, opacity: 0.5, depthWrite: false });
    this.badMat = new THREE.MeshBasicMaterial({ color: 0xe0503a, transparent: true, opacity: 0.45, depthWrite: false });
    this.anims = []; this.falling = []; this.kannet = new Set(); this.ovet = new Set(); this.stab = new Map(); this.dirty = true; this.tinted = false; this.t = 0;
    this.pv = 0; this.sade = 0; this.lahoI = 0; this.suojat = null;   // kuluneet vuorokaudet ja sade (vuorokausia x voimakkuus) tämän istunnon alusta
    this.hud = document.getElementById('bhud'); this.koneet = new Koneet(this);
  }
  // puulaadun materiaalit: puu ja hirsi sävytetään (ydinpuu punertava, jalopuu vaalea), muut ennallaan
  matsFor(w) {
    const t = WOOD[w]?.tint;
    if (!t) return this.M;
    if (!this.mw) this.mw = {};
    if (!this.mw[w]) { const W = makeMats(w); this.mw[w] = { ...this.M, plank: W.plank, log: W.log }; }
    return this.mw[w];
  }
  saveSettings() { try { localStorage.setItem('saraja-rakennus', JSON.stringify({ snap: this.snapEnabled, step: this.rotStep, stab: this.showStab })); } catch { /* ei tilaa */ } }
  setSnap(v) { this.snapEnabled = v; this.saveSettings(); }
  setStep(v) { this.rotStep = v; this.saveSettings(); }
  setShowStab(v) { this.showStab = v; this.saveSettings(); this.applyTint(this.tinted); }

  // ---------- tallennus: 7. kenttä 1 = kierto asteina (vanhemmissa 90°:n askelina), 2 = lisäksi ovi ja akkuna ovat 1 m leveitä ----------
  // 6. kenttä: ovi 0 = kiinni, 1 = auki etupuolelle, 2 = auki takapuolelle (b.sisaan)
  // 8. kenttä: kirstun sisältö [[esine, määrä] | 0, ...] tai 0, 9. kenttä: lahoaminen 0-1, 10. kenttä: kattokruunun ketjun lenkit
  toJSON() { return this.list.map((b) => { const a = [b.id, +b.x.toFixed(3), +b.y.toFixed(3), +b.z.toFixed(3), b.rot, b.open ? (b.sisaan ? 2 : 1) : 0, b.maatuki ? 2 : 3]; if (b.items || b.laho > 0) a.push(b.items ? b.items.map(writeCell) : 0); if (b.laho > 0) a.push(+b.laho.toFixed(4)); if (b.ketju) { while (a.length < 9) a.push(0); a.push(b.ketju); } return a; }); }
  load(arr) {
    this.clear();
    for (const a of this.muunna(arr || [])) if (BP[a[0]]) {
      const b = this.add(a[0], a[1], a[2], a[3], a[6] ? a[4] : a[4] * 90, !!a[5], false); if (a[5] === 2) { b.sisaan = true; this.asetaOvi(b); }
      if (!(a[6] >= 3)) b.maatuki = this.vanhaTuki(b); if (a[9] && b.ketju) this.ripusta(b, a[9]);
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
  clear() { this.koneet.clear(); for (const b of this.list) this.scene.remove(b.obj); this.list = []; this.dirty = true; this.suojat = null; }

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
    const jalka = this.jalka(id, x, y, z); this.asettele(id, obj, x, y, z, jalka);
    this.scene.add(obj);
    const b = { id, x, y, z, rot, obj, open, jalka };
    if (id === 'arkku') b.items = new Array(CHEST_N).fill(null);
    if (onKone(id)) this.koneet.lisatty(b);
    if (!onKone(id)) b.boxes = this.boxesOf(b); else { b.boxes = this.boxesOf(b); this.koneet.asento(b); } if (obj.userData.hinge) { b.kaanto = open ? 1 : 0; this.asetaOvi(b); }
    if (id === 'kattokruunu') this.ripusta(b, 1); if (TULET[id] && open) this.sytyta(b, false);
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
        const m = b.obj.getObjectByName('hirsiseina') || b.obj.getObjectByName('kivimuuri'), kivi = AINE[b.id] === 'kivi', K = this.kehys(b), eri = this.viereiset(b, b).map((k, i) => !!k && AINE[k.id] !== AINE[b.id] || !!K?.paat[i]); if (m.rotation.y > 1) eri.reverse();
        const pohja = m.userData.pohja ||= m.userData.terveGeo || m.geometry; uusi = vaihdaMuoto(m, katkaise(pohja, puolikas(b.id), eri[0], eri[1], !!K?.upoksissa)); if (kivi) this.kavenna(b.obj, b.id, K);
      }
      if (uusi && b.vaihe) naytaLaho(b);
    }
  }
  // paikan mukaan vaihtuva muoto (tukipylväs)
  asettele(id, obj, x, y, z, jalka = this.jalka(id, x, y, z)) {
    BP[id].aseta?.(obj, x, y, z);
    if (BP[id].kind === 'post') { const h = this.heightOf(id); for (const m of obj.children) { m.scale.y = 1 + jalka / h; m.position.y = -jalka; } }
  }
  // Pylväs jatkuu alas maahan asti, kun se jää vähän irti (ohje 534): enintään 60 % pituudestaan (2 m:n pylväs 1,2 m), koska suon pohja on näkyvän pinnan alla. Toisen palan päällä seisova ei jatku.
  // Palauttaa jatkeen pituuden (m).
  jalka(id, x, y, z) {
    if (BP[id].kind !== 'post') return 0;
    const vali = y - this.T.height(x, z); if (vali < 0.02 || vali > this.heightOf(id) * 0.6) return 0;
    for (const b of this.near(x, z, 1)) if (b.x !== x || b.z !== z || b.y !== y) { const E = this.extent(b.id, b.x, b.y, b.z, b.rot); if (Math.abs(E.top - y) < 0.3 && x > E.x0 && x < E.x1 && z > E.z0 && z < E.z1) return 0; }
    return vali + 0.06;
  }
  // Rulla: liitoskohdassa pala kääntyy naapurinsa mukaan neljänneskierroksen kerrallaan (aita kiertoaskelin), vapaana kiertoaskelin.
  rotate(steps = 1) {
    if (!Number.isFinite(steps) || !steps) return;
    steps = Math.trunc(steps) || Math.sign(steps);
    if (this.kiinni) this.kaanto += steps; else this.rot = kulma((Math.round(this.rot / this.rotStep) + steps) * this.rotStep);
    this.g.sfx.uiSound?.('naps', 0.25);
  }
  // Shift + rulla: seuraava / edellinen pala samasta osastosta
  cycle(steps) {   // vain tutut palat
    const cur = PIECES.find((p) => p.id === this.g.buildSel); if (!cur) return;
    const same = PIECES.filter((p) => p.cat === cur.cat && !p.lyhyt && !p.muoto && palaTuttu(this.g.inv, p)), i = same.findIndex((p) => p.id === (cur.lyhyt || cur.id));
    if (!same.length) return;
    const uusi = same[((i + Math.sign(steps)) % same.length + same.length) % same.length].id;
    this.g.buildSel = (cur.lyhyt && toinenPituus(uusi)) || uusi;   // valittu pituus säilyy, jos palalla on lyhyt versio
    this.g.sfx.uiSound?.('naps', 0.3);
  }
  // Paikalliset laatikot maailmaan. Vinon palan laatikolla on myös tarkka muoto omassa suunnassaan (l), ja x0..z1 on sen ympäröivä laatikko.
  boxesOf(b) {
    const bp = BP[b.id], out = [], dy = b.id === 'kattokruunu' ? -kruununMatka(b.ketju || 1) : 0, a = b.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), vino = !kohtisuora(b.rot, 0);
    for (const [x0, y0, z0, x1, y1, z1] of [...bp.cols, ...(bp.leaf || [])]) {
      let ax = Infinity, bx = -Infinity, az = Infinity, bz = -Infinity;
      for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) {
        const wx = x * c + z * s, wz = -x * s + z * c;
        ax = Math.min(ax, wx); bx = Math.max(bx, wx); az = Math.min(az, wz); bz = Math.max(bz, wz);
      }
      out.push({ x0: b.x + ax, x1: b.x + bx, z0: b.z + az, z1: b.z + bz, y0: b.y + y0 + dy, y1: b.y + y1 + dy, ...(vino ? { l: [x0, z0, x1, z1], b } : null) });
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
    let top = -Infinity, seina = rad; this.alla = null;   // alla = pala, jonka päällä seistään (askeläänet)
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
    for (const b of this.near(pos.x, pos.z, 1.5)) if (!BP[b.id].lapi) for (let B of b.boxes) {
      if (B.lehti) continue;
      if (b.siirto) B = { ...B, x0: B.x0 + b.siirto[0], x1: B.x1 + b.siirto[0], z0: B.z0 + b.siirto[1], z1: B.z1 + b.siirto[1] };
      if (B.l) {   // vino pala: sama lasku palan omassa suunnassa
        const o = b.siirto ? { x: b.x + b.siirto[0], z: b.z + b.siirto[1], rot: b.rot } : b, [x, z] = sisaan(o, pos.x, pos.z), [x0, z0, x1, z1] = B.l;
        if (x <= x0 - rad || x >= x1 + rad || z <= z0 - rad || z >= z1 + rad) continue;
        if (feetY >= B.y1 - STEP_UP) { if (x > x0 - 0.15 && x < x1 + 0.15 && z > z0 - 0.15 && z < z1 + 0.15 && B.y1 > top) { top = B.y1; this.alla = b; } continue; }
        if (feetY + 1.7 < B.y0 || feetY >= B.y1 - 0.02) continue;
        const ux = Math.min(x - x0, x1 - x) + rad, uz = Math.min(z - z0, z1 - z) + rad;
        const [nx, nz] = ux < uz ? ulos(o, x - x0 < x1 - x ? x0 - rad : x1 + rad, z) : ulos(o, x, z - z0 < z1 - z ? z0 - rad : z1 + rad); pos.x = nx; pos.z = nz; continue;
      }
      const inX = pos.x > B.x0 - rad && pos.x < B.x1 + rad, inZ = pos.z > B.z0 - rad && pos.z < B.z1 + rad;
      if (!inX || !inZ) continue;
      const onTopZone = pos.x > B.x0 - 0.15 && pos.x < B.x1 + 0.15 && pos.z > B.z0 - 0.15 && pos.z < B.z1 + 0.15;
      if (feetY >= B.y1 - STEP_UP) { if (onTopZone && B.y1 > top) { top = B.y1; this.alla = b; } continue; }   // päälle / askel ylös; matala reuna ei työnnä pois
      if (feetY + 1.7 < B.y0 || feetY >= B.y1 - 0.02) continue;                             // alla tai yllä
      const px = Math.min(pos.x - (B.x0 - rad), (B.x1 + rad) - pos.x), pz = Math.min(pos.z - (B.z0 - rad), (B.z1 + rad) - pos.z);
      if (px < pz) pos.x = pos.x - (B.x0 - rad) < (B.x1 + rad) - pos.x ? B.x0 - rad : B.x1 + rad;
      else pos.z = pos.z - (B.z0 - rad) < (B.z1 + rad) - pos.z ? B.z0 - rad : B.z1 + rad;
    }
    return top;
  }

  askelmia(b) { return BP[b.id].cols.length; }
  // Palan pinta askelääniä varten: 'lattia', 'portaat', 'hirsi' (muu puu) tai 'kivi'
  pintalaji(b) { return kivea(b.id) ? 'kivi' : b.id.startsWith('portaat') ? 'portaat' : LATTIAT.has(b.id) ? 'lattia' : 'hirsi'; }

  // Onko pisteiden välissä seinä, ovi tai muu pala? Iskut, puremat ja heitot eivät mene niiden läpi.
  blocks(ax, ay, az, bx, by, bz, ovet = true) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    for (const b of this.near((ax + bx) / 2, (az + bz) / 2, Math.hypot(dx, dz) / 2)) if (!BP[b.id].lapi) for (const B of b.boxes) {
      if (B.lehti && !ovet) continue;
      let t0 = 0, t1 = 1, akselit = [[ax, dx, B.x0, B.x1], [ay, dy, B.y0, B.y1], [az, dz, B.z0, B.z1]];
      if (B.l) { const p = sisaan(b, ax, az), q = sisaan(b, bx, bz); akselit = [[p[0], q[0] - p[0], B.l[0], B.l[2]], akselit[1], [p[1], q[1] - p[1], B.l[1], B.l[3]]]; }
      for (const [o, d, lo, hi] of akselit) {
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
      if (!b.open || !(BP[b.id].door || b.id === 'portti') || Math.abs(b.y - to.y) > 1.2) continue;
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
  inside(x, y, z) { return this.near(x, z, 0).some((b) => !BP[b.id].lapi && b.boxes.some((B) => { if (!(x > B.x0 && x < B.x1 && y > B.y0 && y < B.y1 && z > B.z0 && z < B.z1)) return false; if (!B.l) return true; const [u, v] = sisaan(b, x, z); return u > B.l[0] && u < B.l[2] && v > B.l[1] && v < B.l[3]; })); }
  // onko piste palan k alla tai päällä (katot ja lattiat)
  kohdalla(k, x, z, vara = 0.15) { const [u, v] = sisaan(k, x, z); return Math.max(Math.abs(u), Math.abs(v)) < puolikas(k.id) + vara; }
  // Onko pään päällä katto tai ylemmän kerroksen lattia (sade ei pääse läpi)
  roofed(x, y, z) { return this.near(x, z, 0).some((b) => SUOJAT.has(b.id) && b.y > y + 0.8 && this.kohdalla(b, x, z)); }

  // ---------- tähtäys ----------
  // kauas: katse osuu liian kauas tai taivaalle, mutta seinä voi silti mennä kehikon aukkoon matkan varrella (vain: true)
  aim(kauas = false) {
    const cam = this.g.camera, o = cam.position.clone(), d = new THREE.Vector3(); cam.getWorldDirection(d);
    const p = this.g.player.pos;
    // säde alkaa vasta pelaajan kohdalta: kameran ja pelaajan väliin jäävä seinä ei varasta tähtäystä
    o.addScaledVector(d, Math.max(0, (p.x - o.x) * d.x + (p.y + 1.3 - o.y) * d.y + (p.z - o.z) * d.z - 0.3));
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
    if (!isFinite(t) || Math.hypot(P.x - p.x, P.z - p.z) > REACH) return kauas ? { P, d, o, b: null, n: null, vain: true } : null;
    const onB = t === best;
    return { P, d, o, b: onB ? hitB : null, n: onB ? nrm : null, fire: onB && hitFire };
  }
  extentBox(b) { const E = this.extent(b.id, b.x, b.y, b.z, b.rot); return { x0: E.x0, x1: E.x1, z0: E.z0, z1: E.z1, y0: b.y, y1: E.top }; }

  // Haamun paikka: lähin vapaa liitoskohta (liitos.js). Jos sellaista ei ole, pala menee vapaasti tähtäimen kohdalle ja aloittaa uuden rakennuksen.
  snap(id, A) {
    const vapaa = !this.snapEnabled || this.g.input?.down('Vapaa'); this.kiinni = false;
    if (KONEET[id]?.kiinnike) return this.koneet.kiinnitys(id, A, this.rot);
    if (TULET[id]?.kiinni) return this.kiinnitaTuli(id, A, vapaa);
    if (BP[id].kind === 'item') return A.vain ? null : this.kaluste(id, A);
    if (vapaa) return A.vain ? null : this.vapaaPaikka(id, A);
    const p = this.g.player.pos, o = A.o, H = this.heightOf(id), h = puolikas(id), lista = this.near(p.x, p.z, REACH), seinaa = BP[id].kind === 'wall';
    const paasta = seinaa && !['ovi', 'paaty', 'harjapaaty'].includes(id);   // rulla kääntää seinän päänsä ympäri, oven paikallaan
    const osat = lista.filter((b) => BP[b.id].kind === 'post' || ORRET.has(b.id) || LATTIAT.has(b.id));
    if (this.kaantoId !== id) { this.kaantoId = id; this.kaanto = 0; this.vuoro = 0; }
    const katse = Math.atan2(A.d.x, A.d.z) * 180 / Math.PI;
    let C = ehdota(this, id, lista, seinaa ? 0 : this.kaanto, katse);
    for (const c of C) { if (c.b === A.b) c.w -= 0.08; c.s = pisteyta(c, A, o, H); }   // tähdätyn palan omat kohdat ensin
    C = C.filter((c) => c.s < TARTTUU + 0.4 && Math.hypot(c.x - p.x, c.z - p.z) < REACH + 1).sort((a, b) => a.s - b.s).slice(0, 60);
    const valmiit = [], avain = (c) => `${c.x.toFixed(1)},${c.y.toFixed(1)},${c.z.toFixed(1)},${seinaa ? c.rot % 180 : ''}`, nahty = new Set();
    for (const c of C) {
      this.tasaa(id, c, osat); c.s = pisteyta(c, A, o, H); c.k = avain(c);
      if (c.s > TARTTUU || nahty.has(c.k)) continue; nahty.add(c.k);
      if (id === 'aita' && c.b.id === 'aita') { const m = this.maa(id, c); if (Math.abs(m - c.y) < 0.8) c.y = m; }   // aita myötäilee maata
      if (c.k === this.kohta) c.s -= 0.06;   // valittu kohta pitää otteensa, ettei haamu väpätä kahden välillä
      if (this.occupied(id, c)) continue;
      if (this.limittain(id, c)) c.s += 0.5;   // limittäin saa rakentaa, mutta vapaata kohtaa tarjotaan ensin
      valmiit.push(c);
    }
    if (!valmiit.length) { this.kohta = null; return A.vain ? null : this.vapaaPaikka(id, A); }
    valmiit.sort((a, b) => a.s - b.s);
    const eka = valmiit[0]; if (eka.k !== this.kohta) { this.kohta = eka.k; this.vuoro = 0; if (paasta && id !== 'aita' && id !== 'aita1') this.kaanto = 0; }
    const vaihdot = valmiit.filter((c) => c.s < eka.s + 0.9).slice(0, 8); this.vaihtoja = vaihdot.length;
    let S = vaihdot[this.vuoro % vaihdot.length];
    if (paasta && this.kaanto) {
      const askel = id === 'aita' || id === 'aita1' ? this.rotStep : 90;
      if (!S.p) { if (this.paaK !== S.k) { this.paaK = S.k; this.paa = sisaan(S, A.P.x, A.P.z)[0] > 0 ? 1 : -1; } S.p = this.paa; }
      S = kaannaPaasta(S, S.p, this.kaanto * askel, h); this.tasaa(id, S, osat);
    } else if (seinaa && this.kaanto % 2) S = { ...S, rot: kulma(S.rot + 180) };
    this.kiinni = true; this.rot = S.rot;
    return { id, x: +S.x.toFixed(3), y: S.y, z: +S.z.toFixed(3), rot: S.rot };
  }
  // Seinä alkaa alaorren päältä ja pylväs orren pohjasta, vaikka ehdotus tulisi viereisestä lattiasta
  tasaa(id, c, osat) {
    if (taysi(id)) { const k = this.aukko(osat, id, c, c.y + 0.5); if (k.ala || k.n > 1) c.y = k.y; }
    else if (BP[id].kind === 'post') { const q = osat.find((b) => { if (!ORRET.has(b.id) || Math.abs(b.y - c.y) > 0.3) return false; const [u, v] = sisaan(b, c.x, c.z); return Math.abs(v) < 0.06 && Math.abs(u) < puolikas(b.id) + 0.06; }); if (q) c.y = q.y; }
  }
  // maaston korkein kohta palan alla
  maa(id, S) {
    const L = this.reunat(id); let y = -Infinity;
    for (const [u, v] of [[L[0], L[1]], [L[2], L[1]], [L[0], L[3]], [L[2], L[3]], [(L[0] + L[2]) / 2, (L[1] + L[3]) / 2]]) { const [x, z] = ulos(S, u, v); y = Math.max(y, this.T.height(x, z)); }
    return y;
  }
  reunat(id) { const c = BP[id].leaf || BP[id].cols; return c.length ? [Math.min(...c.map((b) => b[0])), Math.min(...c.map((b) => b[2])), Math.max(...c.map((b) => b[3])), Math.max(...c.map((b) => b[5]))] : [-1, -1, 1, 1]; }
  // korkein pinta (maa tai pala) palan alla, enintään ylaraja
  pinta(id, S, ylaraja) {
    let y = this.maa(id, S);
    for (const b of this.near(S.x, S.z, 1)) for (const B of b.boxes) if (!B.lehti && B.y1 <= ylaraja && B.y1 > y && this.leikkaa(id, S, b)) y = B.y1;
    return y;
  }
  leikkaa(id, S, b) { const A = this.solid(id, S.x, 0, S.z, S.rot), q = this.solid(b.id, b.x, 0, b.z, b.rot); return A.some((a) => q.some((c) => Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0) > 0.05 && Math.min(a.z1, c.z1) - Math.max(a.z0, c.z0) > 0.05)); }
  vapaaPaikka(id, A) {
    const n = A.n, hit = A.b && !A.b.fire, S = { id, x: A.P.x + (n ? n[0] * 0.08 : 0), y: 0, z: A.P.z + (n ? n[2] * 0.08 : 0), rot: this.rot };
    S.y = hit && n[1] > 0.5 ? A.P.y : hit && n[1] < -0.5 ? A.P.y - this.heightOf(id) : hit ? A.b.y : this.pinta(id, S, A.P.y + 0.4);
    S.x = +S.x.toFixed(3); S.z = +S.z.toFixed(3); return S;
  }
  // Kalusteet ja koneet: lattialla neljännesmetrin välein lattian suunnassa, maassa vapaasti. Seinään tähdätessä pala tulee sen viereen.
  kaluste(id, A) {
    const n = A.n, hit = A.b && !A.b.fire ? A.b : null, S = { id, x: A.P.x, y: A.P.y, z: A.P.z, rot: this.rot }, sivu = hit && Math.abs(n[1]) < 0.5, L = this.reunat(id);
    const pohja = hit && this.snapEnabled && !this.g.input?.down('Vapaa') && STRUCTURAL.has(hit.id) ? hit : null;
    if (pohja) {   // kierto naapurin suunnasta laskien
      S.rot = kulma(pohja.rot + Math.round((this.rot - pohja.rot) / this.rotStep) * this.rotStep);
      const [u, v] = sisaan(pohja, S.x, S.z), [x, z] = ulos(pohja, Math.round(u * 4) / 4, Math.round(v * 4) / 4); S.x = x; S.z = z;
    }
    if (sivu) { const [u, v] = sisaan({ x: 0, z: 0, rot: S.rot }, n[0], n[2]), e = Math.abs(u) * (L[2] - L[0]) / 2 + Math.abs(v) * (L[3] - L[1]) / 2 + 0.02, k = (A.P.x - S.x) * n[0] + (A.P.z - S.z) * n[2] + e; S.x += n[0] * k; S.z += n[2] * k; }
    S.y = this.pinta(id, S, A.P.y + 0.1);
    S.x = +S.x.toFixed(3); S.z = +S.z.toFixed(3); return S;
  }
  // Aukko on pylväiden ja orsien väli seinän linjalla. Seinä alkaa alaorren päältä, ja sen yläpää saa upota yläorteen.
  // S = seinän paikka ja suunta, k = korkeus, jolla katsotaan. n = montako reunaa aukolla on (0-4)
  aukko(osat, id, S, k) {
    const h = puolikas(id), pohja = [null, null], [ux, uz] = suunta(S.rot); let ala = null, yla = null, lattia = null;
    for (const b of osat) {
      const dx = b.x - S.x, dz = b.z - S.z; if (Math.abs(dx) > 3 || Math.abs(dz) > 3) continue;
      const u = dx * ux + dz * uz, v = dx * uz - dz * ux;
      if (ORRET.has(b.id)) {
        if (Math.abs(v) > 0.06 || Math.abs(Math.sin((b.rot - S.rot) * Math.PI / 180)) > 0.02 || Math.abs(u) > puolikas(b.id) + 0.01) continue;
        if (b.y + 0.26 <= k + 0.12) { if (k - b.y < 2.6 && (!ala || b.y > ala.y)) ala = b; } else if (b.y >= k - 0.13 && b.y - k < 2.3 && (!yla || b.y < yla.y)) yla = b;
      } else if (LATTIAT.has(b.id)) {
        const L = puolikas(b.id); if (Math.abs(u) < L && Math.abs(v) < L + 0.06) lattia = Math.max(lattia ?? -Infinity, b.y + 0.2 <= k + 0.12 ? b.y + 0.2 : -Infinity);
      } else if (Math.abs(v) < 0.06 && k > b.y - 0.05 && k < b.y + this.heightOf(b.id) + 0.05) {
        const i = u < 0 ? 0 : 1, e = Math.abs(u) - h; if (e < -0.06 || e > 2.06 - h * 2) continue;   // metrin seinä mahtuu myös kahden metrin välin puolikkaaseen
        let y = b.y; for (let q = b; q;) { y = q.y; q = osat.find((w) => BP[w.id].kind === 'post' && Math.hypot(w.x - b.x, w.z - b.z) < 0.06 && Math.abs(w.y + this.heightOf(w.id) - y) < 0.06); }
        pohja[i] = y;
      }
    }
    const n = (ala ? 1 : 0) + (yla ? 1 : 0) + (pohja[0] != null) + (pohja[1] != null);
    let y = ala ? ala.y + 0.26 : yla ? yla.y - 2 : Math.max(pohja[0] ?? -Infinity, pohja[1] ?? -Infinity);
    while (n && k > y + 2.05) y += 2; while (n && k < y - 0.3) y -= 2;
    if (lattia > y && lattia < y + 0.35) y = lattia;
    return { n, y, ala, yla };
  }
  canAfford(id) {
    const pc = PIECES.find((p) => p.id === id);
    return !pc || Object.entries(pc.cost).every(([k, n]) => this.g.inv.riittaa(k, n));
  }
  // fyysinen päällekkäisyys: yli 30 % pienemmän palan tilavuudesta (nurkkaliitokset ja pylväät seinän päässä sallitaan)
  // Paikka on varattu vain, jos siinä on jo samanlainen pala: lattia lattian, seinä seinän tai arkku arkun kohdalla. Muuten palat saavat
  // mennä toistensa sisään (ohje 453).
  occupied(id, S) {
    if (id === 'nuotio') return this.g.campfires.list.some((f) => Math.hypot(f.x - S.x, f.z - S.z) < 1.1 && Math.abs(f.y - S.y) < 1.5) ? { id: 'nuotio' } : null;
    if (TULET[id]?.kiinni) { const r = TULET[id].kiinni === 'katto' ? 0.9 : 0.25; return this.list.find((b) => b.id === id && Math.hypot(b.x - S.x, b.y - S.y, b.z - S.z) < r) || null; }
    if (KONEET[id]?.kiinnike) return this.list.find((b) => kiinnike(b.id) && Math.hypot(b.x - S.x, b.y - S.y, b.z - S.z) < 0.1) || null;
    const laji = lajiOf(id), raja = laji === 'item' ? 0.6 : 0.9;
    return this.near(S.x, S.z, 3).find((b) => lajiOf(b.id) === laji && !kiinnike(b.id) && this.yhteinen({ ...S, id }, b) > raja) || null;
  }
  // Mikä on palan tiellä: 'pelaaja', 'otus', 'puu', 'kivi' tai null. Matala pala (lattia) nousee jalkojen alle, joten sen päällä saa seistä.
  este(id, S) {
    const g = this.g, L = this.boxesOf({ id, x: S.x, y: S.y, z: S.z, rot: S.rot }).length ? [...BP[id].cols, ...(BP[id].leaf || [])] : [], R = 2.5;
    if (!L.length || kiinnike(id)) return null;
    const osuu = (p, r, kork) => { if (Math.abs(p.x - S.x) > R || Math.abs(p.z - S.z) > R) return false; const [u, v] = sisaan(S, p.x, p.z), y = p.y - S.y; return L.some(([x0, y0, z0, x1, y1, z1]) => y1 > y + STEP_UP && y0 < y + kork && Math.hypot(u - Math.max(x0, Math.min(x1, u)), v - Math.max(z0, Math.min(z1, v))) < r); };
    if (g.player.alive && osuu(g.player.pos, 0.25, 1.7)) return 'pelaaja';
    for (const [k, r, h] of [['hiisi', 0.4, 2], ['wolves', 0.35, 0.9], ['maahiset', 0.25, 1], ['animals', 0.4, 1.5], ['hares', 0.15, 0.3], ['pyoveli', 0.4, 2]]) for (const o of g[k]?.list || []) if (!o.dead && o.pos && osuu(o.pos, r * (o.s || 1), h * (o.s || 1))) return 'otus';
    const W = g.world, esineet = W.nearbyItems(S.x, S.z, R).filter((it) => it.r && !it.pass), kalliot = W.crags(S.x, S.z, R), kivet = esineet.filter((it) => it.s || it.cyl || it.log);
    for (const it of esineet) if (!it.s && !it.cyl && !it.log && osuu({ x: it.x, y: it.y ?? S.y, z: it.z }, it.r * 0.6, 6)) return 'puu';
    if (!kivet.length && !kalliot.length) return null;
    for (const [x0, y0, z0, x1, y1, z1] of L) {   // kivi, kanto tai maapuu nousee selvästi palan sisään
      const nx = Math.max(1, Math.round((x1 - x0) / 0.3)), nz = Math.max(1, Math.round((z1 - z0) / 0.3)), ala = S.y + Math.min(y1, y0 + 0.35), yla = S.y + y1;
      for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
        const [x, z] = ulos(S, x0 + (i + 0.5) / nx * (x1 - x0), z0 + (k + 0.5) / nz * (z1 - z0));
        for (const it of kivet) { const q = W.solidAt(it, x, z, 0); if (q && q.h > ala && (q.bot ?? -Infinity) < yla) return it.log ? 'puu' : it.cyl ? 'kanto' : 'kivi'; }
        for (const C of kalliot) { const c = column(C, x, z, 0); if (c && c.h > ala && c.b < yla) return 'kivi'; }
      }
    }
    return null;
  }
  // meneekö pala selvästi toisen sisään (liitoskohtien järjestystä varten)
  limittain(id, S) {
    const A = this.solid(id, S.x, S.y, S.z, S.rot), vA = vol(A);
    // samalla linjalla oleva seinä ja orsi: seinän ala- tai yläpää saa upota orteen
    const upoksissa = (w, o) => { const [ux, uz] = suunta(w.rot); return (w.rot - o.rot) % 180 === 0 && Math.abs((o.x - w.x) * uz - (o.z - w.z) * ux) < 0.06 && (o.y + 0.26 < w.y + 0.3 || o.y > w.y + this.heightOf(w.id) - 0.3); };
    const paassa = (w, p) => { const [ux, uz] = suunta(w.rot), dx = p.x - w.x, dz = p.z - w.z; return Math.abs(dx * uz - dz * ux) < 0.06 && Math.abs(Math.abs(dx * ux + dz * uz) - puolikas(w.id)) < 0.06; };   // pylväs seinän päässä
    for (const b of this.near(S.x, S.z, 3)) {
      if (kiinnike(b.id)) continue;
      if (LATTIAT.has(id) && ORRET.has(b.id) || ORRET.has(id) && LATTIAT.has(b.id)) continue;   // lattia uppoaa orsien väliin
      if (taysi(id) && BP[b.id].kind === 'post' && paassa({ ...S, id }, b) || BP[id].kind === 'post' && taysi(b.id) && paassa(b, S)) continue;
      if (taysi(id) && ORRET.has(b.id) && upoksissa({ ...S, id }, b) || ORRET.has(id) && taysi(b.id) && upoksissa(b, S)) continue;
      if (PAADYT.has(id) && LAPPEET.has(b.id) || LAPPEET.has(id) && PAADYT.has(b.id)) continue;   // päätykolmio on lappeen alla
      if (!kohtisuora(b.rot, 0) || !kohtisuora(S.rot, 0)) { if (this.yhteinen({ ...S, id }, b) > (kohtisuora(b.rot, S.rot) ? 0.3 : 0.45)) return b; continue; }
      const B = this.solid(b.id, b.x, b.y, b.z, b.rot), vB = vol(B);
      let ov = 0;
      for (const a of A) for (const q of B) ov += Math.max(0, Math.min(a.x1, q.x1) - Math.max(a.x0, q.x0)) * Math.max(0, Math.min(a.y1, q.y1) - Math.max(a.y0, q.y0)) * Math.max(0, Math.min(a.z1, q.z1) - Math.max(a.z0, q.z0));
      if (ov > 0.3 * Math.min(vA, vB) + 1e-4) return b;
    }
    return null;
  }
  // Vinojen palojen yhteinen osuus pienemmän tilavuudesta. Samassa kulmassa olevat lasketaan tarkasti, eri kulmissa olevat pisteinä.
  yhteinen(a, b) {
    const omat = (q) => { const c = [...BP[q.id].cols, ...(BP[q.id].leaf || [])]; return c.length ? c : [[-1, 0, -1, 1, this.heightOf(q.id), 1]]; }, til = (L) => L.reduce((v, c) => v + (c[3] - c[0]) * (c[4] - c[1]) * (c[5] - c[2]), 0);
    let A = omat(a), C = omat(b), va = til(A), vb = til(C); if (va > vb) { [a, b, A, C, va, vb] = [b, a, C, A, vb, va]; }
    if (Math.hypot(a.x - b.x, a.z - b.z) > 3.2) return 0;
    let yht = 0; const suora = kohtisuora(a.rot, b.rot), dy = a.y - b.y;
    for (const p of A) {
      if (suora) {
        const q = sisaan(b, ...ulos(a, p[0], p[2])), r = sisaan(b, ...ulos(a, p[3], p[5]));
        for (const c of C) yht += Math.max(0, Math.min(Math.max(q[0], r[0]), c[3]) - Math.max(Math.min(q[0], r[0]), c[0])) * Math.max(0, Math.min(p[4] + dy, c[4]) - Math.max(p[1] + dy, c[1])) * Math.max(0, Math.min(Math.max(q[1], r[1]), c[5]) - Math.max(Math.min(q[1], r[1]), c[2]));
      } else {
        const N = 6, M = 3, w = (p[3] - p[0]) * (p[4] - p[1]) * (p[5] - p[2]) / (N * N * M);
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const [x, z] = sisaan(b, ...ulos(a, p[0] + (p[3] - p[0]) * (i + 0.5) / N, p[2] + (p[5] - p[2]) * (j + 0.5) / N)); for (let m = 0; m < M; m++) { const y = p[1] + (p[4] - p[1]) * (m + 0.5) / M + dy; if (C.some((c) => x > c[0] && x < c[3] && y > c[1] && y < c[4] && z > c[2] && z < c[5])) yht += w; } }
      }
    }
    return yht / va;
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
  // Maassa: jokin kohta palasta koskettaa maata. Lattia ja pylväs eivät saa tukea ilman kosketusta (ohje 489).
  grounded(id, x, y, z, rot, jalka = this.jalka(id, x, y, z)) {
    if (jalka > 0) return true;
    const L = this.reunat(id), S = { x, z, rot }, e = 0.1, H = (u, v) => this.T.height(...ulos(S, u, v)), post = BP[id].kind === 'post', tarkka = post || LATTIAT.has(id);
    const U = [L[0] + e, (L[0] + L[2]) / 2, L[2] - e], V = [L[1] + e, (L[1] + L[3]) / 2, L[3] - e];
    const k = post ? [H(0, 0)] : U.flatMap((u) => V.map((v) => H(u, v)));
    return k.some((q) => q >= y - (tarkka ? 0.15 : 0.35));
  }
  // Ennen ohjetta 489 rakennettu lattia tai pylväs lepäsi enintään 1,2 m korkeilla nurkkakivillä: se pitää tukensa, ettei talo sorru
  vanhaTuki(b) {
    if (!(LATTIAT.has(b.id) || BP[b.id].kind === 'post') || this.grounded(b.id, b.x, b.y, b.z, b.rot, b.jalka)) return false;
    const L = this.reunat(b.id), e = 0.1, k = BP[b.id].kind === 'post' ? [[0, 0]] : [[L[0] + e, L[1] + e], [L[2] - e, L[1] + e], [L[0] + e, L[3] - e], [L[2] - e, L[3] - e]].concat([[0, 0]]);
    const h = k.map(([u, v]) => this.T.height(...ulos(b, u, v))); return h.every((q) => q >= b.y - 1.2) || h.some((q) => q >= b.y - 0.35);
  }
  // liitos: null (ei kosketa), 'v' (tuki suoraan alla) tai 'h' (sivuliitos / riippuva)
  link(child, parent) {
    if (child.b && parent.b && (!kohtisuora(child.b.rot, 0) || !kohtisuora(parent.b.rot, 0))) {   // vino rakennus: sama lasku vanhemman suunnassa
      if (Math.hypot(child.b.x - parent.b.x, child.b.z - parent.b.z) > 3.5) return null;
      const kaari = (q) => { const L = this.reunat(q.id), k = [[L[0], L[1]], [L[2], L[1]], [L[0], L[3]], [L[2], L[3]]].map(([u, v]) => sisaan(parent.b, ...ulos(q, u, v))), X = k.map((e) => e[0]), Z = k.map((e) => e[1]); return { x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) }; };
      child = { ...child, ...kaari(child.b) }; parent = { ...parent, ...kaari(parent.b) };
    }
    const C = child, P = parent, g = 0.07;
    const ox = Math.min(C.x1, P.x1) - Math.max(C.x0, P.x0), oz = Math.min(C.z1, P.z1) - Math.max(C.z0, P.z0), oy = Math.min(C.top, P.top) - Math.max(C.y, P.y);
    if (ox < -g || oz < -g || oy < -g) return null;
    if (Math.abs(P.top - C.y) < 0.3 && ox > 0.05 && oz > 0.05) return 'v';
    return 'h';
  }
  ext(b) { const E = this.extent(b.id, b.x, b.y, b.z, b.rot); E.y = b.y; E.b = b; return E; }
  // kaikkien palojen kantavuus: maasta alkava "paras polku" (Dijkstra, suurin arvo)
  computeStab() {
    this.dirty = false; this.stab.clear();
    const nodes = this.list.filter((b) => STRUCTURAL.has(b.id)), E = new Map(nodes.map((b) => [b, this.ext(b)]));
    const open = [];
    for (const b of nodes) if (b.maatuki || this.grounded(b.id, b.x, b.y, b.z, b.rot, b.jalka)) { this.stab.set(b, JUURI[b.vaihe || 0]); open.push(b); }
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
    const C = this.extent(id, S.x, S.y, S.z, S.rot); C.y = S.y; C.b = { ...S, id };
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
      const top = TULET[b.id]?.kiinni === 'katto' ? b.y - 1.3 : this.extent(b.id, b.x, b.y, b.z, b.rot).top - 0.15, oma = TULET[b.id]?.kiinni === 'katto' ? b.y - 1.5 : b.y;
      this.suojat.set(b, this.near(b.x, b.z, 0).some((k) => k !== b && ['katto', 'harja', 'lattia', 'kivilattia', 'lattia1', 'kivilattia1'].includes(k.id)
        && k.y >= top && k.y > oma + 0.2 && this.kohdalla(k, b.x, b.z)));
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
      lahoaa(b, pv, s, this.suojassa(b), STRUCTURAL.has(b.id) && (b.maassa ??= b.maatuki || this.grounded(b.id, b.x, b.y, b.z, b.rot, b.jalka)));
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
    if (pettaa.length) { this.g.ui.toast(`${this.name(pettaa[0].id)} petti.`, 'bad'); this.g.sfx.paikasta(pettaa[0]).hajoaa(Math.max(0.15, 1 - Math.hypot(pettaa[0].x - this.g.player.pos.x, pettaa[0].z - this.g.player.pos.z) / 40)); this.g.save(); }
  }
  // Vasaralla korjaus: laho kohta vaihdetaan uuteen puuhun
  repairAimed() {
    const b = this.aim()?.b;
    if (!b || b.fire || !b.vaihe) { this.g.ui.toast(b && !b.fire ? 'Tämä on vielä terve.' : 'Tähtää korjattavaan palaan.', 'bad'); return; }
    const [k, n] = korjausHinta(b);
    if (!this.g.inv.riittaa(k, n)) { this.g.ui.toast('Aineet eivät riitä', 'bad'); return; }
    this.g.sfx.swish();
    this.g.player.startHammer(b.x, Math.min(this.g.player.pos.y + 1.2, this.extent(b.id, b.x, b.y, b.z, b.rot).top), b.z, () => {
      if (!this.list.includes(b) || !this.g.inv.riittaa(k, n)) return;
      this.g.inv.kuluta(k, n); b.laho = 0; naytaLaho(b); this.dirty = true;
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
      const col = b === this.purku ? 0xd0402c : on && STRUCTURAL.has(b.id) ? stabColor(this.stabOf(b)) : null;
      if (b.tint === col) continue;
      b.tint = col;
      b.obj.traverse((m) => { if (m.isMesh && m.userData.base) m.material = col == null ? m.userData.base : this.tintMat(m.userData.base, col); });
    }
  }

  // ---------- valaisimet (ohjeet 535 ja 538): tuli kannetaan niihin käsisoihdulla. Se ei kulu, ja vain myrsky taivasalla sammuttaa sen ----------
  sytyta(b, uusi = true) {
    b.open = true; b.myrskyT = 0; b.liekki ||= teeLiekit(b.id); if (!b.liekki.parent) (b.obj.getObjectByName('kruunu') || b.obj).add(b.liekki);
    b.liekki.visible = true; b.voima = uusi ? 0.05 : 1; b.valo ||= { k: 1, seed: (b.x * 3.7 + b.z * 1.9 + b.y) % 40 }; this.liekkiPaikat(b);
  }
  sammuta(b) { b.open = false; if (b.liekki) b.liekki.visible = false; }
  // liekkien tyvet maailmassa; samalla valon paikka (campfires.js nostaa valon 1,3 m tyven yläpuolelle)
  liekkiPaikat(b) {
    if (b.tyvet && !b.siirtyi) return b.tyvet;
    const t = TULET[b.id], y0 = b.y - (b.ketju ? kruununMatka(b.ketju) : 0), W = ([x, y, z]) => { const [X, Z] = ulos(b, x, z); return [X, y0 + y, Z]; };
    b.siirtyi = false; if (b.valo) { [b.valo.x, b.valo.y, b.valo.z] = W(t.valo); b.valo.y -= 1.3; } else b.siirtyi = true;
    return (b.tyvet = t.liekit.map(W));
  }
  soihdut(dt) {
    if (this.kiinniL !== this.list || this.kiinniN !== this.list.length) {   // palat ovat muuttuneet: valaisin putoaa, jos sen seinä tai katto purettiin
      for (const b of this.list) if (TULET[b.id]?.kiinni && !this.tuliTuettu(b)) this.irtoaa(b);
      this.kiinniL = this.list; this.kiinniN = this.list.length;
    }
    const C = this.g.campfires, W = this.g.weather?.cur.rain || 0, P = this.g.player?.pos, w = windState.value, valot = [];
    for (const b of this.list) {
      const t = TULET[b.id]; if (!t || !b.open) continue;
      const suojassa = W > 0.05 && this.suojassa(b), L = this.liekkiPaikat(b);
      // kova sade painaa liekkiä pienemmäksi; myrskyssä kukin sammuu omalla hetkellään
      if (W > 0.88 && !suojassa) { b.myrskyT += dt; if (b.myrskyT > 12 + Math.abs(b.x * 7.3 + b.z * 3.1) % 14) { this.sammuta(b); for (let i = 0; i < 8; i++) { const [x, y, z] = L[i % L.length]; C?.puff(x, y + 0.06 + Math.random() * 0.3, z, 'steam'); } if (P && Math.hypot(P.x - b.x, P.z - b.z) < 25) this.g.sfx.hiss(); this.g.save?.(); continue; } } else b.myrskyT = 0;
      b.voima += ((suojassa ? 1 : 1 - 0.4 * W) - b.voima) * Math.min(1, dt * 2.5);
      for (const f of b.liekki.children) f.scale.setScalar(b.voima); b.valo.k = t.k * b.voima; valot.push(b.valo);
      if (!C || !P || Math.hypot(P.x - b.x, P.z - b.z) > 40) continue;
      const [x, y, z] = L[Math.random() * L.length | 0], h = t.koko[1];
      if (Math.random() < dt * 1.6) C.sparks.emit(x, y + h * 0.43, z, 1, Math.random() < 0.5 ? 0xffc060 : 0xff7a24, { speed: 0.3, up: 1.5, grav: 0.3, life: 0.6 + Math.random() * 0.5, spread: 0.05, glow: 1, vel: [w.x * w.z * 2.2, 0, w.y * w.z * 2.2] });
      if (Math.random() < dt * t.savu) C.puff(x, y + h * 0.9, z, 'torch');
    }
    if (C) C.soihdut = valot;
  }
  // Seinäsoihdun paikka seinän tai pylvään kyljessä, kattokruunun orren, välipohjan tai katon alla
  kiinnitaTuli(id, A, vapaa) {
    const b = A.b, n = A.n, tark = (v, a) => vapaa ? v : Math.round(v / a) * a; if (!b || b.fire || !n) return null; this.kiinni = !vapaa; this.vaihtoja = 1;
    if (TULET[id].kiinni === 'seina') {
      const post = BP[b.id].kind === 'post'; if (!(post || SOIHTUSEINAT.has(b.id)) || Math.abs(n[1]) > 0.5) return null;
      const l = Math.hypot(n[0], n[2]), tx = n[2] / l, tz = -n[0] / l, d = (A.P.x - b.x) * tx + (A.P.z - b.z) * tz, u = post && !vapaa ? 0 : tark(d, 0.25), H = this.heightOf(b.id), h = Math.max(0.33, Math.min(H - 0.33, tark(A.P.y - b.y, 0.1)));
      return { id, x: A.P.x + tx * (u - d), y: b.y + h, z: A.P.z + tz * (u - d), rot: (Math.atan2(n[0], n[2]) * 180 / Math.PI + 360) % 360 };
    }
    let S = null;
    if (LAPPEET.has(b.id)) {   // katse kulkee lappeeseen asti; harjalla paikka hakeutuu harjahirren alle
      const katot = this.near(A.P.x, A.P.z, 4).filter((q) => LAPPEET.has(q.id));
      for (let t = 0; t < 4 && !S; t += 0.04) {
        const x = A.P.x + A.d.x * t, y = A.P.y + A.d.y * t, z = A.P.z + A.d.z * t, k = katot.find((q) => this.kohdalla(q, x, z, 0) && y >= kattoAla(q, x, z) - 0.02 && y < kattoAla(q, x, z) + 0.6); if (!k) continue;
        let [u, v] = sisaan(k, x, z); if (k.id === 'harja' && Math.abs(v) < 0.4 && !vapaa) v = 0; [u, v] = [tark(u, 0.25), v && tark(v, 0.25)]; const [X, Z] = ulos(k, u, v); S = { x: X, y: kattoAla(k, X, Z), z: Z };
      }
    } else if ((ORRET.has(b.id) || LATTIAT.has(b.id)) && n[1] < -0.5) {
      const [u, v] = sisaan(b, A.P.x, A.P.z), [X, Z] = ulos(b, tark(u, 0.25), ORRET.has(b.id) ? 0 : tark(v, 0.25)); S = { x: X, y: A.P.y, z: Z };
    }
    if (!S) return null;
    let lattia = this.T.height(S.x, S.z); for (const q of this.near(S.x, S.z, 0)) if (LATTIAT.has(q.id) && this.kohdalla(q, S.x, S.z, 0)) { const y = q.y + this.heightOf(q.id); if (y < S.y - 1 && y > lattia) lattia = y; }
    return { id, ...S, rot: this.rot, ketju: ketjunPituus(S.y - lattia) };
  }
  tuliTuettu(b) {
    const seina = TULET[b.id].kiinni === 'seina', e = 0.12;
    return this.near(b.x, b.z, 2).some((q) => seina || ORRET.has(q.id) || LATTIAT.has(q.id) ? (seina ? SOIHTUSEINAT.has(q.id) || BP[q.id].kind === 'post' : true) && q.boxes.some((K) => b.x > K.x0 - e && b.x < K.x1 + e && b.y > K.y0 - e && b.y < K.y1 + e && b.z > K.z0 - e && b.z < K.z1 + e)
      : LAPPEET.has(q.id) && this.kohdalla(q, b.x, b.z) && Math.abs(kattoAla(q, b.x, b.z) - b.y) < 0.2);
  }
  // kattokruunun ketju: n lenkkiä, ja laatikko sekä valo seuraavat kruunua
  ripusta(b, n) { b.ketju = n; asetaKetju(b.obj, n); b.boxes = this.boxesOf(b); b.siirtyi = true; if (b.valo) this.liekkiPaikat(b); }
  // Mitä valaisimelle voi tehdä: 'sytyta' (kädessä palava soihtu), 'ota' (kädessä sammunut soihtu), 'tieto' (sammunut, tulta ei ole) tai null
  soihtuTeko(b) {
    const sammunut = this.g.ui.selectedItem?.() === 'sammunutsoihtu' || this.g.player.left === 'sammunutsoihtu';
    return b.open ? (sammunut ? 'ota' : null) : this.g.torchLit() ? 'sytyta' : 'tieto';
  }
  vainTieto(b) { return !!TULET[b.id] && this.soihtuTeko(b) === 'tieto'; }

  // Sadekatto: korkein katto tai välipohja ruuduittain, jotta pisarat eivät putoa sisään (weather.js Rain). Palauttaa null, jos kattoja ei ole.
  sadekatto(x, z, R = 26, D = 0.5) {
    const N = R * 2 / D, K = this.katot ||= { H: new Float32Array(N * N), N, D }, x0 = Math.floor(x / D) * D - R, z0 = Math.floor(z / D) * D - R;
    if (K.lista === this.list && K.n === this.list.length && K.x0 === x0 && K.z0 === z0) return K.on ? K : null;
    K.lista = this.list; K.n = this.list.length; K.x0 = x0; K.z0 = z0; if (K.on !== false) K.H.fill(-1e9); K.on = false;
    for (const b of this.list) {
      if (!SUOJAT.has(b.id) || Math.abs(b.x - x) > R + 2 || Math.abs(b.z - z) > R + 2) continue;
      const top = b.y + (b.id === 'katto' ? 1.25 : b.id === 'harja' ? 0.7 : 0.2), i0 = Math.floor((b.x - 1.6 - x0) / D), j0 = Math.floor((b.z - 1.6 - z0) / D); K.on = true;
      for (let j = Math.max(0, j0); j < Math.min(N, j0 + 8); j++) for (let i = Math.max(0, i0); i < Math.min(N, i0 + 8); i++) if (top > K.H[j * N + i] && this.kohdalla(b, x0 + (i + 0.5) * D, z0 + (j + 0.5) * D, 0.27)) K.H[j * N + i] = top;
    }
    return K.on ? K : null;
  }

  // ---------- animaatiot: asetus (pieni ponnahdus) ja romahdus (putoaa, kiertyy ja katoaa pölypilveen) ----------
  tick(dt) {
    this.t += dt; this.koneet.tick(dt); this.soihdut(dt);
    for (const a of this.anims) { a.t += dt; const u = Math.min(1, a.t / 0.2), k = 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2); a.b.obj.scale.setScalar(0.86 + 0.14 * k); }
    this.anims = this.anims.filter((a) => a.t < 0.2 || (a.b.obj.scale.setScalar(1), false));
    if (this.sovittu !== this.list || this.sovittuja !== this.list.length) { this.sovittu = this.list; this.sovittuja = this.list.length; this.sovita(); const La = this.list.filter((b) => LATTIAT.has(b.id) && (b.ala ||= BP[b.id].cols.reduce((a, c) => [Math.min(a[0], c[0]), Math.max(a[1], c[3]), Math.min(a[2], c[2]), Math.max(a[3], c[5])], [9, -9, 9, -9]))); this.g.grass?.asetaLattiat(La); this.g.world.pellot.lattiat(La); }
    for (const b of this.ovet) {
      b.kaanto = Math.max(0, Math.min(1, b.kaanto + (b.open ? dt : -dt) / 0.55)); if (b.kaanto || b.lehti) this.asetaOvi(b);
      b.tila = b.kaanto ? 1 : Math.max(0, b.tila - dt / 0.35); if (b.open ? b.kaanto === 1 : !b.tila) this.ovet.delete(b);   // tila: collide
    }
    // kirstun kansi: nousee, kun kirstu avataan, ja putoaa kiinni kiihtyen
    const auki = this.g.invOpen ? this.g.ui.invui?.chest : null;
    if (auki) this.kannet.add(auki);
    for (const b of this.kannet) {
      const k = b.obj.userData.kansi; b.kansi = Math.max(0, Math.min(1, (b.kansi || 0) + (b === auki ? dt / 0.45 : -dt / 0.28)));
      if (k) k.rotation.x = -1.2 * (b === auki ? 1 - (1 - b.kansi) ** 3 : b.kansi * (2 - b.kansi));
      if (!b.kansi && b !== auki) this.kannet.delete(b);
    }
    for (const f of this.falling) {
      f.t += dt; f.vy -= 14 * dt;
      const o = f.b.obj; o.position.y += f.vy * dt; o.rotation.y += f.spin * dt; o.rotation.z += f.tilt * dt;
      if (f.t > 0.9) { this.scene.remove(o); this.g.particles.emit(o.position.x, o.position.y + 0.6, o.position.z, 16, 0x9c8a6c, { speed: 3, up: 1.5, life: 1.2 }); }
    }
    { const f = this.falling.find((q) => q.t > 0.9 && !q.purettu); if (f) this.g.sfx.paikasta(f.b, 60).chop(); }
    this.falling = this.falling.filter((f) => f.t <= 0.9);
  }

  // ---------- joka ruutu: haamu, HUD ja toiminnot (vasara valittuna ja pala valittuna) ----------
  update(dt, inp, active) {
    this.tick(dt);
    const hammer = active || this.g.ui.selectedItem?.() === 'vasara';
    this.applyTint(hammer && !this.g.invOpen); this.koneet.korosta(active && hammer);
    let id = this.g.buildSel;
    if (id && active && inp.consume('Irrota')) { id = this.g.buildSel = null; this.g.sfx.uiSound?.('naps', 0.3); }
    this.purku = null;
    if (!active) { this.hideGhost(); this.showHud(null); return false; }
    if (!id) return this.vainVasara(inp);
    this.g.ui.prompt('');
    if (inp.consume('Mitta') && toinenPituus(id)) { this.g.buildSel = toinenPituus(id); this.g.sfx.uiSound?.('naps', 0.3); return true; }
    if (inp.consume('Kohta')) { this.vuoro++; this.g.sfx.uiSound?.('naps', 0.3); }
    this.asetusnapit(inp);
    if (id === 'koysi') { this.hideGhost(); this.koneet.vedaKoytta(inp); if (inp.consume('Korjaa')) this.repairAimed(); return true; }
    this.koneet.peru();
    const luola = this.g.world.caves.inside;   // luolaan voi tehdä vain nuotion, ja se menee lattialle pelaajan eteen
    if (luola && id !== 'nuotio') { this.hideGhost(); this.showHud({ id, msg: 'Luolaan voi rakentaa vain nuotion', bad: true }); return true; }
    const A = luola ? { b: null } : this.aim(BP[id].kind !== 'item'), S = luola ? this.luolaPaikka(luola) : A && this.snap(id, A);
    if (!S) { this.hideGhost(); this.showHud({ id, msg: A && KONEET[id]?.kiinnike ? 'Kiinnitä seinään, pylvääseen tai orteen' : A && TULET[id]?.kiinni ? KIINNI[TULET[id].kiinni] : 'Liian kaukana', bad: true }); if (inp.consume('KeyX')) this.removeAimed(); if (inp.consume('Korjaa')) this.repairAimed(); return true; }
    id = S.id = this.oikeaMuoto(id, S, A);
    if (this.ghostId !== id) {
      this.hideGhost(); this.ghost = this.build(id); this.ghostId = id; this.scene.add(this.ghost);
      this.ghost.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; m.renderOrder = 5; } });
      this.ghost.position.set(S.x, S.y, S.z);
    }
    const affordable = this.canAfford(id), occ = this.occupied(id, S), este = luola ? null : this.este(id, S), st = this.stabAt(id, S);
    const water = id !== 'nuotio' || luola ? false : S.y < 0.3;   // tulisijan oma korkeus: pylväiden päällä oleva lattia kelpaa veden yllä
    const maa = LATTIAT.has(id) && this.maa(id, S) > S.y + 0.42;
    const ok = affordable && !occ && !este && st > 0.001 && !water && !maa;
    this.asettele(id, this.ghost, S.x, S.y, S.z); if (S.tapa != null) asetaTapa(this.ghost, S.tapa); if (S.ketju) asetaKetju(this.ghost, S.ketju); if (id === 'ovi') this.sovitaOvi(this.ghost, S); else if (AINE[id] === 'kivi') this.kavenna(this.ghost, id, this.kehys(S));
    // haamu: kantavuuden väri, hento syke; liukuu napsautuskohtaan
    this.ghostMat.color.setHex(stabColor(st)); this.ghostMat.opacity = 0.42 + 0.1 * Math.sin(this.t * 5);
    this.ghost.traverse((m) => { if (m.isMesh) m.material = ok ? this.ghostMat : this.badMat; });
    const gp = this.ghost.position, far = Math.hypot(gp.x - S.x, gp.y - S.y, gp.z - S.z) > 3, k = far ? 1 : Math.min(1, dt * 28);
    gp.x += (S.x - gp.x) * k; gp.y += (S.y - gp.y) * k; gp.z += (S.z - gp.z) * k;
    const ry = S.rot * Math.PI / 180; let dr = ry - this.ghost.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    this.ghost.rotation.y += dr * Math.min(1, dt * 22); this.ghost.visible = true;
    const pc = PIECES.find((p) => p.id === id);
    const reason = !affordable ? 'Aineet eivät riitä' : occ ? `Paikalla on jo ${this.name(occ.id).toLowerCase()}` : este ? ESTEET[este] : water ? 'Ei veteen' : maa ? 'Maa on tiellä. Aloita rinteen yläreunasta' : st <= 0.001 ? 'Ei pysy pystyssä. Aloita maasta tai seinän vierestä' : null;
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

  // Vasara ilman valittua palaa: katseen kohdalla oleva pala punertaa, ja sen voi purkaa tai korjata
  vainVasara(inp) {
    this.hideGhost(); this.koneet.peru(); this.asetusnapit(inp);
    const b = this.g.world.caves.inside ? null : this.aim()?.b || null; this.purku = b;
    this.showHud({ purku: b });
    if (inp.consume('KeyX')) this.removeAimed(); if (inp.consume('Korjaa')) this.repairAimed();
    return false;
  }

  // Luolassa kauimmainen kohta (enintään 2,2 m) katseen suunnassa, jossa tulisija mahtuu seinien väliin
  luolaPaikka(c) {
    const p = this.g.player.pos, d = this.g.camera.getWorldDirection(new THREE.Vector3()), l = Math.hypot(d.x, d.z) || 1;
    // ensin katseen suuntaan; jos edessä on seinä, lähimpään suuntaan, jossa lattiaa on
    for (const a of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9]) for (let r = 2.2; r >= 1.2; r -= 0.2) { const u = Math.atan2(d.x / l, d.z / l) + a, x = p.x + Math.sin(u) * r, z = p.z + Math.cos(u) * r; if ((c.sample(x, z)?.t ?? -1) > 0.8) return { x, y: this.g.world.ground.height(x, z), z, rot: 0 }; }
    return null;
  }

  // Vasara osui: pala paikalleen, aineet repusta. Ehdot tarkistetaan uudelleen, koska tilanne on voinut muuttua iskun aikana.
  commit(id, S) {
    if (!this.canAfford(id) || this.occupied(id, S) || this.stabAt(id, S) <= 0.001) return;
    const luola = this.g.world.caves.inside, este = luola ? null : this.este(id, S); if (este) { this.g.ui.toast(ESTEET[este], 'bad'); return; }   // joku ehti tielle lyönnin aikana
    for (const [k, n] of Object.entries(PIECES.find((p) => p.id === id).cost)) this.g.inv.kuluta(k, n);
    if (id === 'nuotio') { const lattialla = !luola && S.y > this.T.height(S.x, S.z) + 0.05, f = lattialla ? this.g.campfires.add(S.x, S.z, S.y) : this.g.campfires.add(S.x, S.z); this.g.respawn = luola || lattialla ? { x: S.x, z: S.z, y: f.y } : { x: S.x, z: S.z }; this.g.sfx.fire(); this.g.ui.toast('Nuotio syttyi. Palaa yhden yön. Jos kuolet, heräät tästä.', 'good'); }
    else { const b = this.add(id, S.x, S.y, S.z, S.rot); if (S.tapa) this.koneet.lisatty(b, { tapa: S.tapa }); if (S.ketju) this.ripusta(b, S.ketju); if (kivea(id)) this.g.sfx.stone(); else this.g.sfx.vasara(); }
    this.g.particles.emit(S.x, S.y + 0.3, S.z, 14, 0xc9a26b, { speed: 2.2, up: 1.6 });
    this.g.ui.inv(this.g.inv); this.g.save();
  }

  // Rakennusasetukset omassa ikkunassaan: hiiri pysyy pelissä, ja rivit vaihdetaan numeroilla
  asetusnapit(inp) {
    if (inp.consume('Rakas')) this.naytaAsetukset(!this.ikkuna);
    if (!this.ikkuna) return;
    if (inp.consume('Escape')) return this.naytaAsetukset(false);
    const teot = [() => this.setSnap(!this.snapEnabled), () => this.setStep(ROT_STEPS[(ROT_STEPS.indexOf(this.rotStep) + 1) % 3]), () => this.setShowStab(!this.showStab)];
    teot.forEach((t, i) => { if (inp.consume('Digit' + (i + 1))) { t(); this.g.sfx.uiSound?.('klikkaus', 0.3); this.naytaAsetukset(true); } });
  }
  naytaAsetukset(v) {
    this.ikkuna = v; const el = this.asetusEl ||= document.getElementById('rakas'); if (!el) return; el.classList.toggle('hidden', !v); if (!v) return;
    const kyt = (on) => `<b class="${on ? 'on' : ''}">${on ? 'Päällä' : 'Pois'}</b>`;
    el.innerHTML = `<h3>Rakennusasetukset</h3>${[['Kiinnity muihin paloihin', kyt(this.snapEnabled)], ['Kiertoaskel', ROT_STEPS.map((a) => `<b class="${a === this.rotStep ? 'on' : ''}">${a}°</b>`).join('')], ['Kantavuusvärit', kyt(this.showStab)]].map(([n, a], i) => `<div class="r"><kbd>${i + 1}</kbd><span>${n}</span><span class="a">${a}</span></div>`).join('')}<div class="r sulje"><kbd>${vihjeSana('rakas')}</kbd><span>Sulje</span></div>`;
  }

  // rakennus-HUD: valittu pala, kierto, napsautus, kantavuus, hinta ja ohjeet
  showHud(o) {
    const el = this.hud; if (!el) return;
    if (!o) { if (!el.classList.contains('hidden')) el.classList.add('hidden'); this.hudKey = ''; if (this.ikkuna) this.naytaAsetukset(false); return; }
    if ('purku' in o) {
      const b = o.purku, key = ['purku', b?.id, b?.vaihe, ...['lyo', 'pura', 'korjaa', 'suojaa', 'rakas'].map(vihjeSana)].join('|'); if (key === this.hudKey) return;
      this.hudKey = key; el.classList.remove('hidden');
      el.innerHTML = `<b>${b ? this.name(b.id) : 'Vasara'}</b><div class="vali"></div>` + keyRow([...(b ? [['Pura', vihje('pura')]] : []), ...(b?.vaihe && !b.fire ? [[`Korjaa (${this.hinta(b)})`, vihje('korjaa')]] : []), ['Valitse rakennusosa', vihje('lyo')], ['Asetukset', vihje('rakas')]]);
      return;
    }
    const pc = PIECES.find((p) => p.id === o.id), inv = this.g.inv;
    const free = !this.snapEnabled || this.g.input?.down('Vapaa');
    const pct = o.st != null ? Math.round(o.st * 100) : null;
    const cost = Object.entries(pc.cost).map(([k, n]) => { const h = inv.count(k); return `<span class="${inv.riittaa(k, n) ? 'ok' : 'no'}">${ITEMS[k]?.name || k} ${Math.min(h, 999)} / ${n}</span>`; }).join('');
    const status = o.reason || o.msg, koysi = o.id === 'koysi', kone = o.aimed?.kone ? this.koneet.tila(o.aimed) : null;
    const key = [o.ohje, kone, o.id, o.S?.rot ?? this.rot, free, this.kiinni, this.vaihtoja, this.vuoro, pct, status, cost, o.aimed?.id, o.aimed?.vaihe, ...['lyo', 'vapaa', 'pura', 'suojaa', 'mitta', 'korjaa', 'kohta', 'irrota', 'rakas'].map(vihjeSana)].join('|');
    if (key === this.hudKey) return;
    this.hudKey = key; el.classList.remove('hidden');
    const kanto = pct != null && STRUCTURAL.has(o.id) ? `<div class="kh${pct <= 0 ? ' no' : ''}"><span>Kantavuus ${Math.max(0, pct)} %</span><div class="palkki" style="--p:${Math.max(0, pct)}%"><i style="background:#${stabColor(o.st).toString(16).padStart(6, '0')}"></i></div></div>` : '';
    el.innerHTML = `<b>${pc.name}</b>${koysi ? (o.ohje ? `<div class="kh"><span>${o.ohje}</span></div>` : '') : `<div class="kh"><span>${Math.round(o.S?.rot ?? this.rot)}°, ${free ? 'vapaa sijoitus' : this.kiinni ? `kiinni${this.vaihtoja > 1 ? `, kohta ${this.vuoro % this.vaihtoja + 1} / ${this.vaihtoja}` : ''}` : 'uusi rakennelma'}</span></div>`}${kanto}<div class="kh">${cost}</div>${status ? `<div class="kh no">${status}</div>` : ''}${o.aimed?.vaihe ? `<div class="kh"><span>${this.name(o.aimed.id)}: ${VAIHEET[o.aimed.vaihe].toLowerCase()}</span></div>` : ''}`
      + (kone ? `<div class="kh"><span>${this.name(o.aimed.id)}: ${kone}</span></div>` : '')
      + '<div class="vali"></div>' + keyRow(koysi ? [['Valitse koukku', vihje('lyo')], ['Vaihda pala', 'Shift+WHEEL'], [this.koneet.alku ? 'Peru' : 'Poista köysi', vihje('pura')], ['Valikko', vihje('suojaa')]] : [['Aseta', vihje('lyo')], ['Kierrä', 'WHEEL'], ['Vaihda pala', 'Shift+WHEEL'], ...(toinenPituus(o.id) ? [[`Pituus ${pc.lyhyt ? '2 m' : '1 m'}`, vihje('mitta')]] : []), ...(this.kiinni && this.vaihtoja > 1 ? [['Seuraava kohta', vihje('kohta')]] : []), ['Vapaa sijoitus', vihje('vapaa')], [`Pura${o.aimed ? ' ' + this.name(o.aimed.id).toLowerCase() : ''}`, vihje('pura')], ...(o.aimed?.vaihe ? [[`Korjaa (${this.hinta(o.aimed)})`, vihje('korjaa')]] : []), ['Laske pala', vihje('irrota')], ['Asetukset', vihje('rakas')], ['Valikko', vihje('suojaa')]]);
  }

  // kiinnike, jonka alta seinä purettiin: putoaa, ja aineet tulevat takaisin
  irtoaa(b) { if (TULET[b.id]) this.sammuta(b); this.list = this.list.filter((q) => q !== b); this.dirty = true; this.falling.push({ b, t: 0.3, vy: 0, spin: 1, tilt: 1, purettu: true }); if (!KEHI.ilmainen) for (const [k, n] of Object.entries(PIECES.find((p) => p.id === b.id).cost)) this.g.gain(k, n); }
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
    if (b.kivia) this.g.gain('kivi', b.kivia);
    this.list = this.list.filter((q) => q !== b); this.dirty = true; this.suojat = null;
    if (TULET[b.id]) this.sammuta(b);
    this.falling.push({ b, t: 0.5, vy: -1, spin: 0, tilt: 0.6, purettu: true });   // purettu pala kaatuu lyhyesti ja hajoaa
    const pc = PIECES.find((p) => p.id === b.id);
    if (!KEHI.ilmainen) for (const [k, n] of Object.entries(pc?.cost || {})) if (palautus(b, k, n)) this.g.gain(k, palautus(b, k, n));
    const collapsed = this.collapseUnstable();
    if (!KEHI.ilmainen) for (const fallen of collapsed) for (const [k, n] of Object.entries(PIECES.find((p) => p.id === fallen.id)?.cost || {})) if (palautus(fallen, k, n)) this.g.gain(k, palautus(fallen, k, n));
    this.g.ui.inv(this.g.inv);
    this.g.ui.toast(`${pc?.name || 'Rakennuspala'} purettu.${collapsed.length ? ` ${collapsed.length} ${collapsed.length > 1 ? 'palaa' : 'pala'} romahti samalla.` : ''} ${KEHI.ilmainen ? '' : b.vaihe ? 'Lahosta puusta ei saa kaikkea takaisin.' : 'Aineet tulivat takaisin.'}`, collapsed.length ? 'bad' : 'good');
    if (kivea(b.id)) this.g.sfx.stone(); else this.g.sfx.hajoaa(); this.g.save();
  }
  hideGhost() { if (this.ghost) this.ghost.visible = false; }
  name(id) { return PIECES.find((p) => p.id === id)?.name || id; }

  // E: ovi auki/kiinni, makuulava herätyspaikaksi, työpöytä (valmistus) ja kirstu (säilytys)
  // Käytettävät palat lähistöllä. Kohteen valitsee main.findFocus katseen ja etäisyyden mukaan.
  kaytettavat(x, y, z) {
    return this.near(x, z, 2).filter((b) => (b.id === 'kattokruunu' ? b.y > y + 1 && b.y - kruununMatka(b.ketju) - y < 4 : this.koneet.kaytettava(b) ? Math.abs(b.y - y) < 3 : b.y - y < (TULET[b.id] ? 2.4 : 1.7) && y - b.y < 1.4) && (['ovi', 'vuode', 'arkku', 'tyopenkki'].includes(b.id) || TULET[b.id] && this.soihtuTeko(b) || this.koneet.kaytettava(b)));
  }
  use(b) {
    if (b.kone) { this.koneet.use(b); return; }
    if (TULET[b.id]) {
      const t = this.soihtuTeko(b); if (t === 'ota') this.g.sytytaSoihtu(); if (t !== 'sytyta') return;
      this.sytyta(b); this.g.sfx.paikasta(b).fire(); for (const [x, y, z] of this.liekkiPaikat(b)) this.g.campfires.sparks.emit(x, y, z, Math.ceil(12 / b.tyvet.length), 0xffa040, { speed: 0.7, up: 1.8, grav: 0.3, life: 0.8, spread: 0.12 }); this.g.save();
    } else if (b.id === 'ovi') {
      b.open = !b.open; this.ovet.add(b);
      if (!b.kaanto) { const [ux, uz] = suunta(b.rot), p = this.g.player.pos; b.sisaan = (p.z - b.z) * ux - (p.x - b.x) * uz > 0; }   // avaajasta poispäin
      this.g.sfx.paikasta(b).ovi(b.open, (1 - b.kaanto) * 0.55); this.g.save();
    } else if (b.id === 'vuode') { this.g.respawn = { x: b.x, z: b.z }; if (!this.g.uni.nukahda(b)) this.g.save(); }
    else if (b.id === 'tyopenkki') this.g.openBench(b);
    else if (b.id === 'arkku') this.g.openChest(b);
  }
  label(b) { return TULET[b.id] ? { sytyta: `Sytytä ${TULET[b.id].nimi[0]}`, ota: `Sytytä soihtu ${TULET[b.id].nimi[1]}`, tieto: `${this.name(b.id)} ei pala. Tuli tuodaan palavalla soihdulla` }[this.soihtuTeko(b)] || '' : b.kone ? this.koneet.label(b) : b.id === 'ovi' ? (b.open ? 'Sulje ovi' : 'Avaa ovi') : b.id === 'vuode' ? (this.g.uni.vasynyt ? 'Nuku aamuun' : 'Aseta herätyspaikka') : b.id === 'arkku' ? 'Avaa arkku' : 'Käytä työpöytää'; }
}

// säde vs. akselinsuuntainen laatikko: { t, n } tai null
const vol = (L) => L.reduce((v, q) => v + (q.x1 - q.x0) * (q.y1 - q.y0) * (q.z1 - q.z0), 0);
function rayBox(o, d, B) {
  if (B.l) {   // vino pala: säde palan suuntaan, osuman suunta takaisin
    const [x, z] = sisaan(B.b, o.x, o.z), [dx, dz] = sisaan({ x: 0, z: 0, rot: B.b.rot }, d.x, d.z), r = rayBox({ x, y: o.y, z }, { x: dx, y: d.y, z: dz }, { x0: B.l[0], z0: B.l[1], x1: B.l[2], z1: B.l[3], y0: B.y0, y1: B.y1 });
    if (r) { const [nx, nz] = ulos({ x: 0, z: 0, rot: B.b.rot }, r.n[0], r.n[2]); r.n = [nx, r.n[1], nz]; }
    return r;
  }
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
