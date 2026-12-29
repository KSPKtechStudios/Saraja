// Maailma: maastolohkot (chunkit), kasvillisuus, vesi ja seitakivet.
import { suoniGeo } from './kvartsi.js';
import { makeSolid, column, pushOut, inside } from './kivet.js';
import * as THREE from 'three';
import { Terrain, BIOME, smooth, WATER_LEVEL } from './terrain.js';
import { Caves } from './caves.js';
import { Terrain1 } from './terrain1.js';
import { Reuna, MAA, NB } from './reuna.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash2, makeRng } from './noise.js';
import * as M from './models.js';
import { waterNormalTexture, seitaMaalaus, hehkuKuva, rockArtTexture } from './textures.js';
import { makeVegetationMaterials, makeTerrainMaterial } from './materials.js';
import { GODS } from './lore.js';
import { Maasto, sovitaLohko } from './maasto.js';
import { Pellot } from './pelto.js';
import { makeMustikka, makeVadelma, makeLakka, makeLumme } from './marjapensaat.js';

export const CHUNK = 48;
const RES = 1.0;        // maastoverkon pisteväli kauempana (m)
const RES_NEAR = 0.5;   // pelaajan lohkossa ja viereisissä: pehmeät muodot ja värisiirtymät läheltä
const CELL = 3;
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
export const CRACKED = new THREE.Color(0.58, 0.55, 0.52);   // haljennut kvartsisuoni: likaisen harmaa, halkeamien tummentama
// Kannon ja maapuun mallien mitat (tools/blender/make_trees.py) törmäyksiä varten
const STUMP = { R: 0.33, top: 0.6, step: 0.2 };                       // katkaisupinnan säde ja korkeus mallin tyvestä; askel kannolle
const LOG = { half: 3.5, axisY: 0.3, rad: 0.36, taper: 0.25 };      // puolipituus, keskilinjan korkeus, tyven säde, kapeneminen latvaan

// drop = [esine, vähintään, enintään] (pelkkä määrä: +0–1 satunnaisesti), extra = [[esine, vähintään, enintään,
// todennäköisyys, kirveen vähimmäistaso, enimmäistaso], ...]. Määrät puun koon mukaan: iso kuusi tai mänty ~12,
// aarnikuusi ja honka 15–20, koivu 6–8, tervaleppä 4–5, nuoret ja kitukasvuiset suopuut 1–3. tier = kaatoon vaadittu kirveen taso.
// Kivikirves (taso 1) kaataa vain pienet puut: ohutkoivu, tervaleppä, taimi, suomänty, pökkelö sekä nuoret
// kuuset ja männyt ja pienet (tunturin, suon) koivut (item.small, item.tier = 1). Isot kuuset, männyt ja koivut
// sekä aarnikuusi, honka ja kelo vaativat tason 2 kirveen (kvartsi / hiottu kivi).
// hp = kestopisteet (kivikirves 2 / isku): pienet 2 iskua, tervaleppä 4, koivu 5, kuusi ja mänty 6, aarnikuusi 9.
// soft = pehmeä taimi tai kitukasvuinen suopuu: kaatuu nyrkilläkin. Muihin nyrkki ja muut kuin kirveet
// tekevät vain naarmun (WEAPONS.tree), eikä puu toivu.
// Puulaadut: männyn sydänpuu (honka, kelo, mänty paremmalla kirveellä) -> ydinpuu; muu -> tavallinen puu.
// Jalopuu veistetään työpöydällä (koivun puu ja tuohi).
export const TYPES = {
  kuusi: { geo: 'spruce', lod: 'spruceLod', mats: ['bark', 'spruceCards'], r: 0.42, hp: 17, drop: ['puu', 10, 13], tier: 2, tree: true, top: 12 },
  koivu: { geo: 'birch', lod: 'birchLod', mats: ['birchBark', 'birchLeaves'], r: 0.28, hp: 14, drop: ['puu', 6, 8], tier: 2, tree: true, top: 9, birch: true },
  // koivun muunnelmat: hieskoivu (oksat ylöspäin, tiheä latvus) ja kaksirunkoinen koivu
  hieskoivu: { geo: 'birchH', lod: 'birchHLod', mats: ['birchBark', 'birchLeaves'], r: 0.26, hp: 11, drop: ['puu', 5, 7], tier: 2, tree: true, top: 8, birch: true },
  haarakoivu: { geo: 'birchK', lod: 'birchKLod', mats: ['birchBark', 'birchLeaves'], r: 0.36, hp: 19, drop: ['puu', 9, 12], tier: 2, tree: true, top: 9, birch: true },
  // Koivulehto: ohut nuori koivu, tervaleppä ja pajupuska rannoilla, villivadelma aluskasvina
  ohutkoivu: { geo: 'ohutkoivu', lod: 'ohutkoivuLod', mats: ['birchBark', 'birchLeaves'], r: 0.14, hp: 7, drop: ['puu', 2, 3], tree: true, top: 8, birch: true },
  tervaleppa: { geo: 'tervaleppa', lod: 'tervaleppaLod', mats: ['alderBark', 'alderLeaves'], r: 0.3, hp: 11, drop: ['puu', 4, 5], tree: true, top: 8, dark: true },
  horsma: { geo: 'horsma', mats: ['horsmaStem', 'horsmaLeaf', 'horsmaFlower'], r: 0, sink: 0, near: 2 },   // maitohorsma: heilahtaa läpi kuljettaessa
  pajupuska: { geo: 'pajupuska', mats: ['bigShrubBirchBark', 'bigBushLeaves'], r: 0, near: 2 },
  vadelma: { geo: 'vadelma', mats: ['vadelmaPensas'], marja: ['vadelmaM', 'vadelmaMarja'], r: 0, pick: ['vadelma', 3], near: 2 },
  manty: { geo: 'pine', lod: 'pineLod', mats: ['pineBark', 'pineTufts'], r: 0.36, hp: 17, drop: ['puu', 8, 10], extra: [['puu', 4, 5, 1, 1, 1], ['ydinpuu', 4, 6, 1, 2]], tier: 2, tree: true, top: 11 },
  honka: { geo: 'honka', lod: 'honkaLod', mats: ['pineBark', 'pineTufts'], r: 0.55, hp: 28, drop: ['ydinpuu', 8, 10], extra: [['puu', 6, 8, 1]], tier: 2, tree: true, top: 28 },
  aarnikuusi: { geo: 'bigSpruce', lod: 'bigSpruceLod', mats: ['bark', 'spruceCards', 'naava'], r: 0.6, hp: 26, drop: ['puu', 16, 20], tier: 2, tree: true, top: 26 },
  lahopuu: { geo: 'log', mats: ['mossBark', 'stumpTop', 'moss'], r: 0, hp: 8, drop: ['puu', 2, 3], log: true },
  kivi: { geo: 'rock', mats: ['rock'], r: 0.85, hp: 4, drop: ['kivi', 2], rock: true },
  mustikka: { geo: 'bush', mats: ['mustikkaPensas'], marja: ['bushM', 'mustikkaMarja'], r: 0, pick: ['mustikka', 3], near: 2 },
  // Risut ja kivet ovat hieman koholla (sink < 0), jotta ne erottuvat ruohosta; ylhäältä katsottuna leijumista ei huomaa (ohje 469)
  // Maasta poimittavat: risut ja pikkukivet (pelin alku: niistä ensimmäinen kirves ja vasara)
  risu: { geo: 'risu', mats: ['twigBark'], r: 0, sink: -0.16, pick: ['puu', 1], near: 1 },
  kelorisu: { geo: 'risu', mats: ['keloBark'], r: 0, sink: -0.16, pick: ['puu', 1], near: 1 },   // kuivunut harmaa oksa
  pikkukivi: { geo: 'pebble', mats: ['shoreRock'], r: 0, sink: -0.1, pick: ['kivi', 1], near: 1 },
  lakka: { geo: 'lakka', mats: ['lakkaPensas'], marja: ['lakkaM', 'lakkaMarja'], r: 0, pick: ['lakka', 2], near: 2 },
  // Aarnimetsän elämää (Blender-mallit)
  taimi: { geo: 'taimi', lod: 'taimiLod', mats: ['bark', 'spruceCards'], r: 0.12, hp: 3, soft: true, drop: ['puu', 1, 1] },
  kelo: { geo: 'kelo', mats: ['keloBark'], r: 0.3, hp: 20, drop: ['ydinpuu', 5, 7], extra: [['puu', 2, 3, 1]], tier: 2, tree: true, top: 13 },
  konkelo: { geo: 'kelo', mats: ['keloBark'], r: 0.3, hp: 14, drop: ['ydinpuu', 4, 5], extra: [['puu', 1, 2, 1]], tier: 2, lean: true },
  kanto: { geo: 'stump', mats: ['mossBark', 'stumpTop', 'moss'], r: 0.4, hp: 8, drop: ['puu', 1, 2] },
  juurakko: { geo: 'rootplate', mats: ['mossBark', 'soil'], r: 1.1 },
  keko: { geo: 'anthill', mats: ['anthill', 'anthillTwig'], r: 0.6, sink: 0.04 },   // helma liukuu maahan
  sieni: { geo: 'mushrooms', mats: ['mushStem', 'mushCap'], r: 0, sink: 0.01, pick: ['sieni', 2], near: 1 },   // jalka näkyviin (ei upoteta maahan)
  matas: { geo: 'mound', mats: ['moss'], r: 0, near: 1 },
  // Metsän aluskasvillisuus: kataja ja lehtipensas (pihlajan/pajun vesoja)
  kataja: { geo: 'kataja', mats: ['shrubBark', 'needles'], r: 0, hp: 4, drop: ['puu', 1, 2], near: 2 },
  pensas: { geo: 'pensas', mats: ['shrubBirchBark', 'bushLeaves'], r: 0, near: 2 },
  // Suo
  suomanty: { geo: 'suomanty', lod: 'suomantyLod', mats: ['bogPineBark', 'bogPineTufts'], r: 0.2, hp: 3, soft: true, drop: ['puu', 1, 1], extra: [['ydinpuu', 1, 1, 0.3, 2]], tree: true, top: 6 },
  tupas: { geo: 'tupas', mats: ['moss', 'sedge'], r: 0, wet: true, sink: 0.05, near: 1 },   // saratuppaat myös matalassa vedessä
  varpu: { geo: 'varpu', mats: ['bogShrub'], r: 0, sink: 0.04, near: 1 },
  lumme: { geo: 'lilypads', mats: ['lily'], r: 0, float: true },
  osmankaami: { geo: 'osmankaami', mats: ['cattailHead', 'cattailLeaf', 'cattailStalk'], r: 0, wet: true, sink: 0, near: 2 },
  ruoko: { geo: 'ruoko', mats: ['reedStalk', 'reedLeaf', 'reedHead'], r: 0, wet: true, deep: true, sink: 0, near: 2 },   // järviruoko: rantavesi 0,8 m asti
  pokkelo: { geo: 'kelo', mats: ['keloBark'], r: 0.12, hp: 3, soft: true, drop: ['puu', 1, 1] },
  // Rantakivikko: pikkukivien ryhmä rantaviivassa (koriste, yli kävellään) ja isommat rantakivet (kiinteät, louhittavat)
  rantakivikko: { geo: 'shoreStones', mats: ['shoreRock'], r: 0, sink: 0.04, near: 1 },
  rantakivi: { geo: 'rock', mats: ['shoreRock'], r: 0.85, hp: 3, drop: ['kivi', 1], rock: true },
  // kalliojyrkänteen juurelle vierinyt sammaloitunut lohkare (louhikko)
  lohkare: { geo: 'lohko1', mats: ['cliffRock'], r: 0.75, hp: 8, drop: ['kivi', 3, 4], rock: true },
  lohkare2: { geo: 'lohko2', mats: ['cliffRock'], r: 0.75, hp: 8, drop: ['kivi', 3, 4], rock: true },
  lohkare3: { geo: 'lohko3', mats: ['cliffRock'], r: 0.75, hp: 8, drop: ['kivi', 3, 4], rock: true },
  // Kvartsisuoni kallion kyljessä: kivityökalu kimpoaa. Tulenteko (nuotio viereen, sitten vettä kuumaan kallioon)
  // halkaisee sen, ja haljennut kvartsi väännetään irti sarvikuokalla (main.js: vein*).
  kvartsisuoni: { geo: 'quartzVein', mats: ['quartz'], r: 0.6, hp: 4, drop: ['kvartsi', 2, 3], rock: true, vein: true },
  lohkare4: { geo: 'lohko4', mats: ['cliffRock'], r: 0.75, hp: 8, drop: ['kivi', 3, 4], rock: true },
  // kaadetun puun runko ja kanto (puunkaato.js piirtää ne itse; nämä eivät synny maastoon)
  runko: { hp: 1, drop: ['puu', 1, 1] }, kaatokanto: { r: 0.3, hp: 1, drop: ['puu', 1, 1] },
  irtokivi: { geo: 'lohko2', mats: ['cliffRock'], r: 0, sink: 0.03, pick: ['kivi', 1], near: 2 },   // louhikon irtokivi (poimittava)
};

// Ruoho hoidetaan grass.js:ssä, joten taulukossa on vain esineet
// Jättipuut (honka, aarnikuusi) omassa 8 m ruudukossaan: väljä metsä, rungot eivät kasva toistensa läpi
const AUKIO = 11, GIANT_CELL = 6.5, LAHI = 22;
const GIANT_P = { [BIOME.AARNI]: 0.82, [BIOME.HAVU]: 0.07, [BIOME.VAARA]: 0.05 };

// Risuja löytyy puiden alta (ohje 458): todennäköisyys puuta kohti
const PUUN_ALLA = { [BIOME.NIITTY]: 0.75, [BIOME.LEHTO]: 0.07, [BIOME.RANTA]: 0.6, [BIOME.SUO]: 0.12, [BIOME.VAARA]: 0.12, [BIOME.HAVU]: 0.1 };
const ALKU = 45;   // m aloituspaikasta: täällä on tavallista enemmän risuja ja kiviä, jotta ensimmäiset työkalut saa heti
// Uudet rivit lisätään listan loppuun: silloin vanhojen maailmojen puut ja kivet pysyvät paikoillaan.
const TABLE = {
  [BIOME.NIITTY]: [['koivu', 0.035], ['kuusi', 0.012], ['kivi', 0.01], ['mustikka', 0.012], ['risu', 0.012], ['pikkukivi', 0.02], ['risu', 0.014]],
  [BIOME.HAVU]: [['kuusi', 0.15], ['manty', 0.03], ['kanto', 0.012], ['sieni', 0.012], ['matas', 0.02], ['keko', 0.002], ['kelo', 0.006], ['koivu', 0.02], ['kivi', 0.018], ['mustikka', 0.06], ['kataja', 0.014], ['pensas', 0.016], ['risu', 0.03], ['pikkukivi', 0.02]],
  // Aarnimetsä: tiheä, korkea vanha metsä, kaatuneita lahopuita ja sammaleisia kiviä
  [BIOME.AARNI]: [['kuusi', 0.012], ['taimi', 0.01], ['kelo', 0.022], ['konkelo', 0.005], ['kanto', 0.02],
    ['keko', 0.003], ['sieni', 0.03], ['matas', 0.05], ['koivu', 0.01], ['kivi', 0.025], ['mustikka', 0.08], ['lahopuu', 0.04], ['kataja', 0.01], ['pensas', 0.025], ['risu', 0.035], ['pikkukivi', 0.02]],
  [BIOME.SUO]: [['suomanty', 0.09], ['koivu', 0.025], ['manty', 0.02], ['lakka', 0.05], ['tupas', 0.11], ['varpu', 0.14], ['pokkelo', 0.012], ['matas', 0.02], ['osmankaami', 0.05], ['lumme', 0.05], ['risu', 0.008], ['pikkukivi', 0.004]],
  [BIOME.RANTA]: [['manty', 0.02], ['kivi', 0.03], ['risu', 0.01], ['pikkukivi', 0.05], ['risu', 0.02]],
  [BIOME.TUNTURI]: [['kivi', 0.05], ['koivu', 0.015], ['risu', 0.004], ['pikkukivi', 0.03]],
  // Vaara: harvahko mäntykangas kalliolla
  [BIOME.VAARA]: [['manty', 0.17], ['kivi', 0.045], ['pikkukivi', 0.035], ['kataja', 0.022], ['kelo', 0.008], ['kuusi', 0.006], ['koivu', 0.008], ['kanto', 0.006], ['mustikka', 0.025], ['varpu', 0.05], ['risu', 0.025], ['sieni', 0.006], ['keko', 0.002]],
  [BIOME.MERI]: [],
  [BIOME.LEHTO]: [['ohutkoivu', 0.72], ['koivu', 0.05], ['vadelma', 0.03], ['pensas', 0.03], ['risu', 0.02], ['pikkukivi', 0.01], ['sieni', 0.01], ['kanto', 0.006]],
  [BIOME.JARVI]: [],
};

const C = (hex) => new THREE.Color(hex), _vr = new THREE.Color();
const COL = {
  sand: C(0xcdb98a), wetsand: C(0x8a7c5c), grass: C(0x6a9636), grass2: C(0x93ab46), dry: C(0xa8a050),
  forest: C(0x4c5a2c), lehto: C(0x6aa032), lehto2: C(0x88b040), needles: C(0x6e5a38), moss: C(0x6f8236), peat: C(0x5a4630),
  granite: C(0xa08c84), reindeer: C(0xc8c8a8), rock: C(0x8a8884), deepMoss: C(0x48662a), lichen: C(0x9a9670), snow: C(0xf0f4f8), under: C(0x5e5442), multa: C(0x8c7053), multa2: C(0xa38663),
  // suo: rahkasammalen vihreä, okra ja ruosteenpunainen, märkä tumma turve lampien reunoilla
  sphGreen: C(0x7a9234), sphOchre: C(0xa88e3e), sphRed: C(0x8e4428), wetPeat: C(0x3e3422), bogIsle: C(0x5a6a2e),
};

// Pinnan väri (palautetaan out-parametrissa) ja tekstuurien sekoituspainot [ruoho, kivi, maa]
export function pinta(T, b, x, z, h, n1, n2, out) {   // yhden biomin väri ja painot
  let g = 1, r = 0, s = 0, snow = false;
  if (h < 0.2 && b === BIOME.SUO) {
    out.copy(COL.wetPeat).lerp(COL.sphGreen, smooth(-0.1, 0.2, h) * 0.35); g = 0.8; s = 0.2;   // suolammen ranta: märkä turve, ei vaaleaa hiekkaa
  } else if (h < 0.2) {
    out.copy(COL.under).lerp(COL.wetsand, smooth(-3, 0.2, h)); g = 0; s = 1;
  } else if (b === BIOME.SUO) {
    const n3 = T.nDetail(x * 0.11 - 17, z * 0.11 + 5) * 0.5 + 0.5;
    out.copy(COL.sphGreen).lerp(COL.sphOchre, smooth(0.25, 0.8, n1)).lerp(COL.sphRed, smooth(0.5, 0.9, n3) * 0.8);   // leveät, pehmeät siirtymät
    out.lerp(COL.wetPeat, smooth(0.45, 0.24, h) * 0.8);                       // märkä turve lampien reunoilla
    out.lerp(COL.bogIsle, T.bogIsland(x, z) * 0.7);                             // puusaarekkeet
    g = 0.5; s = 0.5;
  } else if (b === BIOME.RANTA) {
    const t = smooth(0.9, 1.4, h); out.copy(COL.sand).lerp(COL.grass2, t); s = 1 - t; g = t;
  } else if (b === BIOME.TUNTURI) {
    if (h > 46) { out.copy(COL.snow); snow = true; g = 0.3; s = 0.7; }
    else { out.copy(COL.lichen).lerp(COL.rock, n1); r = 0.55; g = 0.45; }
  } else if (b === BIOME.VAARA) {
    // paljas graniitti ja jäkälä laikkuina, välissä neulasmattoa ja sammalta
    const n3 = T.nDetail(x * 0.03 - 60, z * 0.03 + 15) * 0.5 + 0.5, bare = smooth(0.5, 0.68, n3 + (n2 - 0.5) * 0.16);
    out.copy(COL.needles).lerp(COL.moss, smooth(0.45, 0.8, n1) * 0.6).lerp(COL.reindeer, smooth(0.6, 0.85, n2) * 0.3);
    out.lerp(_vr.copy(COL.rock).lerp(COL.granite, 0.45).lerp(COL.lichen, smooth(0.5, 0.8, n1) * 0.4), bare);
    r = 0.12 + 0.78 * bare; g = 0.35 * (1 - bare); s = 1 - r - g;
  } else if (b === BIOME.AARNI) {
    out.copy(COL.deepMoss).lerp(COL.needles, smooth(0.5, 0.8, n1) * 0.7).lerp(COL.moss, smooth(0.6, 0.9, n2) * 0.4); g = 0.55; s = 0.45;
  } else if (b === BIOME.LEHTO) {
    out.copy(COL.lehto).lerp(COL.lehto2, smooth(0.35, 0.8, n1) * 0.7).lerp(COL.grass2, smooth(0.65, 0.95, n2) * 0.25); g = 0.7; s = 0.3;
  } else if (b === BIOME.HAVU) {
    out.copy(COL.forest).lerp(COL.needles, smooth(0.35, 0.75, n1)); g = 0.35; s = 0.65;
  } else {
    out.copy(COL.grass).lerp(COL.grass2, n1 * 0.8).lerp(COL.dry, smooth(0.7, 0.95, n2) * 0.5);
  }
  return [g, r, s, snow];
}
const _pc = new THREE.Color();
export function surface(T, x, z, h, ny, out) {
  const b = T.biome(x, z, h);
  const n1 = T.nDetail(x * 0.045, z * 0.045) * 0.5 + 0.5;
  const n2 = T.nDetail(x * 0.19 + 31, z * 0.19) * 0.5 + 0.5;
  let g = 0, r = 0, s = 0, snow = false, suo = b === BIOME.SUO ? 1 : 0;
  if (T.reuna && (MAA.has(b) || b === BIOME.RANTA)) {   // biomien värit liukuvat toisiinsa (reuna.js)
    const o = T.reuna.osuudet(x, z); let tot = 0; suo = o[BIOME.SUO];
    out.setRGB(0, 0, 0);
    for (let k = 0; k < NB; k++) {
      const w = o[k]; if (w < 0.02) continue;
      const q = pinta(T, k, x, z, h, n1, n2, _pc);
      out.r += _pc.r * w; out.g += _pc.g * w; out.b += _pc.b * w; g += q[0] * w; r += q[1] * w; s += q[2] * w; tot += w;
    }
    out.multiplyScalar(1 / tot); g /= tot; r /= tot; s /= tot;
    if (h >= 0.2 && h < 1.4) {   // hiekkarannan päät liukuvat maahan samoin kuin yläreuna
      const v = (T.ranta ? T.ranta(x, z) : b === BIOME.RANTA ? 1 : 0) * (1 - suo) * (1 - smooth(0.9, 1.4, h));
      if (v > 0) { out.lerp(COL.sand, v); g *= 1 - v; r *= 1 - v; s = s * (1 - v) + v; }
    }
  } else [g, r, s, snow] = pinta(T, b, x, z, h, n1, n2, out);
  if (h > 0.3) {   // matalalla suolla jyrkät reunat (lammen rannat) eivät ole kalliota
    const rw = smooth(0.84, 0.66, ny) * (snow ? 0.6 : 1) * (h < 1.5 ? 1 - suo : 1);
    if (rw > 0) { out.lerp(COL.rock, rw); r = r + (1 - r) * rw; g *= 1 - rw; s *= 1 - rw; }
    if (rw > 0 && !snow) out.lerp(COL.granite, rw * 0.6);                                     // jyrkänteiden punertava graniitti
  }
  const pal = T.paljas ? T.paljasVari(x, z) : 0;   // lapiolla paljastettu maa: multaa, suolla turvetta
  if (pal > 0) { out.lerp(_vr.copy(COL.multa).lerp(COL.multa2, n1).lerp(COL.wetPeat, suo * 0.6), pal); g *= 1 - pal; r *= 1 - pal; s = s * (1 - pal) + pal; }
  out.multiplyScalar(0.92 + n2 * 0.14);
  return [g, r, s];
}

export const THIN = new Set(['horsma', 'mustikka', 'vadelma', 'ruoko', 'kataja']);   // harvennettu malli kauas, varjoon ja heijastukseen
const UUSIUTUU = new Set(['risu', 'kelorisu', 'pikkukivi', 'irtokivi']), UUSI_AIKA = 1200, MARJA_AIKA = 1800;   // poimitut risut ja kivet palaavat 1-1,5 vuorokauden päästä (ohje 459)
const UUSI_PELAAJA = 32, UUSI_RAKENNUS = 10;   // m: ei pelaajan silmien eteen eikä rakennusten tai nuotion lähelle
const BODY = [0.6, 1.2];   // korkeudet jaloista, joilla vartalo törmää kallioon

export class World {
  constructor(scene, seed, removed = new Set(), cracked = new Set(), gen = 2, maa = null, pellot = null) {
    this.scene = scene;
    this.cracked = cracked;   // tulella haljaistut kvartsisuonet (tallessa)
    this.veinHeat = new Map();   // suonen kuumuus (s tulen vieressä), ei tallenneta
    this.seed = seed;
    this.gen = gen;                         // maailmangeneraattorin versio: 1 = ennen v0.100.0 tehdyt tallennukset
    this.terrain = gen === 1 ? new Terrain1(seed) : new Terrain(seed);
    this.maasto = new Maasto(this.terrain); this.maasto.load(maa); this.pohja = this.maasto.pohja; this.pellot = new Pellot(scene, this.terrain, pellot);   // pohja: maasto ilman lapion jälkiä, siitä maailma luodaan
    this.terrain.reuna = this.pohja.reuna = new Reuna(this.pohja); this.vanhat = [];   // vanhat: paikat, joiden ympärillä puut pysyvät ennallaan (reunaPuut)
    this.removed = removed; this.poimitut = new Map(); this.aika = 0;   // poimitut: tunnus -> { x, z, t, it }, aika: pelattu aika (s)
    this.chunks = new Map();
    this.queue = []; this.resQueue = []; this.job = null;
    this.viewRadius = 5;
    this.lastCenter = null;
    this.terrainMat = makeTerrainMaterial(); this.terrainMat.userData.alla = true;
    this.mats = makeVegetationMaterials();
    this.geos = {
      spruce: M.treeModels.kuusi || M.makeSpruce(), birch: M.treeModels.koivu || M.makeBirch(), birchLod: M.treeModels.koivu_lod || M.makeBirch(),
      birchH: M.treeModels.hieskoivu || M.makeBirch(), birchHLod: M.treeModels.hieskoivu_lod || M.makeBirch(),
      ohutkoivu: M.treeModels.ohutkoivu || M.makeBirch(), ohutkoivuLod: M.treeModels.ohutkoivu_lod || M.makeBirch(),
      tervaleppa: M.treeModels.tervaleppa || M.makeBirch(), tervaleppaLod: M.treeModels.tervaleppa_lod || M.makeBirch(),
      horsma: M.treeModels.horsma || M.makeBush(0xc0508a), pajupuska: M.treeModels.pajupuska || M.makeBush(0x4a6a3a),
      birchK: M.treeModels.haarakoivu || M.makeBirch(), birchKLod: M.treeModels.haarakoivu_lod || M.makeBirch(), pine: M.treeModels.manty || M.makePine(), rock: M.makeRock(), lilypads: makeLumme(),
      shoreStones: M.makeShoreStones(3), kelo: M.treeModels.kelo || M.makeLog(), log: M.treeModels.lahopuu || M.makeLog(), stump: M.treeModels.kanto || M.makeLog(), rootplate: M.treeModels.juurakko || M.makeRock(),
      anthill: M.treeModels.keko || M.makeRock(), risu: M.treeModels.risu || M.makeLog(), pebble: M.makePebble(), mushrooms: M.treeModels.sienet || M.makeRock(), mound: M.treeModels.matas || M.makeRock(),
      kataja: M.treeModels.kataja || M.makeBush(0x2a3a2a), pensas: M.treeModels.pensas || M.makeBush(0x3a5a2a),
      suomanty: M.treeModels.suomanty || M.makePine(), suomantyLod: M.treeModels.suomanty_lod || M.treeModels.suomanty || M.makePine(),
      taimi: M.treeModels.taimi || M.makeSpruce(), taimiLod: M.treeModels.taimi_lod || M.treeModels.taimi || M.makeSpruce(),
      tupas: M.treeModels.tupas || M.makeBush(0x4a6a2a), osmankaami: M.treeModels.osmankaami || M.makeBush(0x5c3a1e), ruoko: M.treeModels.ruoko || M.makeBush(0x8a8a50), varpu: M.treeModels.varpu || M.makeBush(0x7a3a2a),
      honka: M.treeModels.honka || M.makeHonka(27), honkaLod: M.treeModels.honka_lod || M.treeModels.honka || M.makeHonka(27),
      quartzVein: suoniGeo(), lohko1: M.makeTalusRock(1), lohko2: M.makeTalusRock(2), lohko3: M.makeTalusRock(3), lohko4: M.makeTalusRock(4),
      spruceLod: M.treeModels.kuusi_lod || M.makeSpruce(), pineLod: M.treeModels.manty_lod || M.makePine(),
      bigSpruceLod: M.treeModels.aarnikuusi_lod || M.treeModels.aarnikuusi || M.makeSpruce({ h: 26, w: 3.2, tiers: 22, bare: 7, dead: 10 }), bigSpruce: M.treeModels.aarnikuusi || M.makeSpruce({ h: 26, w: 3.2, tiers: 22, bare: 7, dead: 10 }),
    };
    [this.geos.bush, this.geos.bushM] = makeMustikka(); [this.geos.vadelma, this.geos.vadelmaM] = makeVadelma();
    [this.geos.lakka, this.geos.lakkaM] = makeLakka();
    this.caves = new Caves(scene, this);
    // Maa pelaajan jalkojen alla: luolassa luolan lattia, muuten maasto (ohje 294)
    this.ground = Object.create(this.terrain);
    this.ground.height = (x, z) => this.caves.height(x, z);
    this.ground.bogMask = (x, z) => (this.caves.inside ? 0 : this.terrain.bogMask(x, z));
    this.makeWater();
    this.makeSeitas();
  }

  // ---------- Vesi ----------
  makeWater() {
    const tex = waterNormalTexture();
    tex.repeat.set(150, 150);
    this.waterTex = tex;
    this.waterPeriod = 1400 / 150;
    const geo = new THREE.PlaneGeometry(1400, 1400);
    geo.rotateX(-Math.PI / 2);
    this.water = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({
      color: 0x234640, transparent: true, opacity: 0.88, shininess: 140, specular: 0xd8e8f0,
      normalMap: tex, normalScale: new THREE.Vector2(0.5, 0.5),
    }));
    this.water.position.y = WATER_LEVEL;
    this.water.renderOrder = 1;
    this.scene.add(this.water);
  }

  // ---------- Seitakivet ----------
  makeSeitas() {
    const T = this.pohja;
    const rng = makeRng(this.seed * 7 + 13);
    const stones = M.makeSeitaStones(), riimut = M.makeSeitaRunes(stones, 1.1, 1.15), g2 = this.gen !== 1;   // g2: biomit laajempina kokonaisuuksina, joten haku on laajempi
    this.seitas = [];
    GODS.forEach((god, k) => {
      let best = null;
      for (let tries = 0; tries < 3000 && !best; tries++) {
        const relax = tries / 3000;
        // Iso maailma: seidat 450-1900 m päässä, kukin jumala omaan biomiinsa (Ukko vaaralle, Tapio aarnimetsään,
        // Ahti järven tai meren rannalle, Mielikki niitylle tai havumetsään, Väinämöinen suolle)
        const a = (k / GODS.length) * Math.PI * 2 + (rng() - 0.5) * (0.9 + relax * (g2 ? 6 : 2));
        const rad = g2 ? 450 + rng() * (1450 + relax * 900) : 450 + rng() * 1450 * (1 - relax * 0.5);
        const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
        const h = T.height(x, z);
        if (h < (g2 && god.id === 'ahti' ? 0.6 : 1.6) || h > 55) continue;   // Ahti rannalla (ranta on alle 1,4 m)
        if (g2 && this.seitas.some((s) => Math.hypot(s.x - x, s.z - z) < 350)) continue;
        const want = { ukko: [g2 ? BIOME.VAARA : BIOME.TUNTURI], tapio: [BIOME.AARNI], ahti: [BIOME.RANTA], mielikki: [BIOME.NIITTY, BIOME.HAVU], vainamoinen: [BIOME.SUO] }[god.id];
        if (want && relax < (g2 ? 0.98 : 0.7) && !want.includes(T.biome(x, z, h))) continue;
        if (T.normal(x, z).y < 0.88 - relax * 0.2) continue;
        best = { x, z, h };
      }
      if (!best) best = { x: 20 + k * 6, z: 20, h: T.height(20 + k * 6, 20) };
      const kiviMat = this.mats.rock.clone(); kiviMat.onBeforeCompile = this.mats.rock.onBeforeCompile; kiviMat.customProgramCacheKey = this.mats.rock.customProgramCacheKey;
      const group = new THREE.Group();
      group.position.set(best.x, best.h - 0.2, best.z);
      const rock = new THREE.Mesh(stones, kiviMat);
      rock.castShadow = rock.receiveShadow = true;
      group.add(rock);
      // nukkuvan seidan haalistunut punamultamaalaus; herätessä se hehkuu (seidanHehku)
      const runeMat = new THREE.MeshLambertMaterial({ map: seitaMaalaus(god.id), transparent: true, emissive: 0x000000, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
      group.add(new THREE.Mesh(riimut, runeMat));
      const valo = new THREE.Sprite(new THREE.SpriteMaterial({ map: hehkuKuva(), color: 0xff8a40, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); valo.scale.set(9, 7, 1); valo.position.y = 1.6; valo.visible = false; group.add(valo);
      this.scene.add(group);
      this.seitas.push({ god, valo, x: best.x, y: best.h, z: best.z, r: 1.5, awake: false, group, kiviMat, runeMat, hehku: 0, type: 'seita' });
    });
  }

  awakenSeita(s) {
    s.awake = true; this.seidanHehku(s, Math.max(s.hehku, 1));
  }
  /** Maalauksen hehku 0..1 ja sen mukana kiven kajo. */
  seidanHehku(s, k) { if (s.awake) k = Math.max(k, s.hehku); s.hehku = k; s.runeMat.emissive.setRGB(1, 0.34, 0.1).multiplyScalar(1.25 * k); s.kiviMat.emissive.setRGB(0.016, 0.006, 0.0025).multiplyScalar(k); s.valo.visible = k > 0.01; s.valo.material.opacity = 0.2 * k; }

  // Kasvavatko biomien puut tässä sekaisin (ohje 464)? Ennen sitä rakennettujen paikkojen ympärillä puut pysyvät ennallaan.
  reunaPuut(x, z) { return this.gen !== 1 && !this.vanhat.some((v) => Math.hypot(v[0] - x, v[1] - z) < 16); }

  // Jättipuu 8 m ruudussa (deterministinen, laskettavissa mistä tahansa)
  giantAt(ggx, ggz) {
    const T = this.pohja, seed = this.seed + 777;
    const x = (ggx + 0.25 + hash2(ggx, ggz, seed + 1) * 0.5) * GIANT_CELL;
    const z = (ggz + 0.25 + hash2(ggx, ggz, seed + 2) * 0.5) * GIANT_CELL;
    const h = T.height(x, z);
    if (h < 0.5 || T.bogMask(x, z) > 0.3) return null;   // ei jättipuita soilla
    let b = T.biome(x, z, h);
    if (this.reunaPuut(x, z)) b = T.reuna.arvo(b, x, z, hash2(ggx, ggz, seed + 5), false);
    if (hash2(ggx, ggz, seed) > (GIANT_P[b] || 0)) return null;
    if (T.normal(x, z).y < 0.82) return null;
    return { x, z, h, b, type: b === BIOME.VAARA || hash2(ggx, ggz, seed + 3) < 0.45 ? 'honka' : 'aarnikuusi', id: 'G' + ggx + ':' + ggz, ggx, ggz };
  }

  nearGiant(x, z, d) {
    const gx = Math.floor(x / GIANT_CELL), gz = Math.floor(z / GIANT_CELL);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const g = this.giantAt(gx + i, gz + j);
      if (g && Math.hypot(g.x - x, g.z - z) < d) return true;
    }
    return false;
  }

  // ---------- Lohkot ----------
  key(cx, cz) { return cx + ',' + cz; }

  // Rakentajat ovat generaattoreita (yield riveittäin): peli tekee niitä muutaman millisekunnin kuvaa kohden, joten uusi
  // lohko ei pysäytä kuvaa (ohje 308). Kokonaan kerralla: drain().
  drain(gen) { for (;;) { const s = gen.next(); if (s.done) return s.value; } }
  buildTerrainMesh(cx, cz, RES) { return this.drain(this.genTerrain(cx, cz, RES)); }
  buildChunk(cx, cz) { return this.drain(this.genChunk(cx, cz)); }
  buildCliffs(...a) { return this.drain(this.genCliffs(...a)); }
  finishJob() { if (this.job) { this.drain(this.job); this.job = null; } }

  *genNew(cx, cz, k) {
    const ch = yield* this.genChunk(cx, cz);
    this.chunks.set(k, ch);
    this.syncChunk(ch);   // pelaaja on voinut vaihtaa lohkoa kesken rakentamisen
  }
  *genSwap(ch) {   // maaston tai kallion tarkkuus vaihtuu: vanha verkko näkyy, kunnes uusi on valmis
    const cliff = !!ch.cliffOnly; if (cliff) ch = ch.cliffOnly;
    if (this.chunks.get(this.key(ch.cx, ch.cz)) !== ch) return;
    if (cliff) {
      if (!ch.cliff || ch.cliff.userData.lo === this.lodFor(ch.cx, ch.cz)) return;
      const m = yield* this.genCliffs(ch.cx, ch.cz, null, null, true);
      if (this.chunks.get(this.key(ch.cx, ch.cz)) !== ch) { this.scene.remove(m); m.traverse((o) => o.geometry && o.geometry.dispose()); return; }
      m.userData.cols = ch.cliff.userData.cols;
      this.scene.remove(ch.cliff); ch.cliff.traverse((o) => o.geometry && o.geometry.dispose()); ch.cliff = m;
    } else {
      const res = this.terrainRes(ch.cx, ch.cz);
      if (ch.mesh.userData.res === res) return;
      const m = yield* this.genTerrain(ch.cx, ch.cz, res);
      if (this.chunks.get(this.key(ch.cx, ch.cz)) !== ch) { this.scene.remove(m); m.geometry.dispose(); return; }
      this.scene.remove(ch.mesh); ch.mesh.geometry.dispose(); ch.mesh = m;
    }
  }

  // Lapio muutti maata alueella (maasto.js): lohkojen verkoista päivitetään vain alueen pisteet
  maaMuuttui(x0, z0, x1, z1) {
    if (this.job) (this.maaJono ||= []).push([x0, z0, x1, z1]);   // kesken oleva verkko on voinut jo lukea vanhat korkeudet
    const T = this.terrain, c = new THREE.Color();
    for (let cz = Math.floor(z0 / CHUNK); cz <= Math.floor(z1 / CHUNK); cz++) for (let cx = Math.floor(x0 / CHUNK); cx <= Math.floor(x1 / CHUNK); cx++) {
      const ch = this.chunks.get(this.key(cx, cz)); if (!ch) continue;
      const g = ch.mesh.geometry, r = ch.mesh.userData.res, W = CHUNK / r + 1, ox = cx * CHUNK, oz = cz * CHUNK, { position: P, normal: N, color: C2, splat: S } = g.attributes;
      for (let j = Math.max(0, Math.ceil((z0 - oz) / r)); j <= Math.min(W - 1, (z1 - oz) / r); j++) for (let i = Math.max(0, Math.ceil((x0 - ox) / r)); i <= Math.min(W - 1, (x1 - ox) / r); i++) {
        const k = j * W + i, x = ox + i * r, z = oz + j * r, h = T.height(x, z);
        let nx = T.height(x - r, z) - T.height(x + r, z), ny = 2 * r, nz = T.height(x, z - r) - T.height(x, z + r); const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
        const w = surface(T, x, z, h, ny, c); P.setY(k, h); N.setXYZ(k, nx, ny, nz); C2.setXYZ(k, c.r, c.g, c.b); S.setXYZ(k, w[0], w[1], w[2]);
      }
      P.needsUpdate = N.needsUpdate = C2.needsUpdate = S.needsUpdate = true; g.boundingSphere.radius += 0.3;
    }
  }

  // Lohkon tarkkuudet pelaajan nykyisen etäisyyden mukaan
  syncChunk(ch) {
    if (ch.mesh.userData.res !== this.terrainRes(ch.cx, ch.cz)) this.resQueue.push(ch);   // maaston tarkkuus vaihtuu
    const lo = this.lodFor(ch.cx, ch.cz);
    if (ch.cliff && ch.cliff.userData.lo !== lo) this.resQueue[lo ? 'push' : 'unshift']({ cliffOnly: ch });   // kallioiden tarkkuus vaihtuu (lähimmät ensin)
    const cd = this.chunkDist(ch.cx, ch.cz);
    for (const im of ch.inst) {
      if (im.userData.near) { im.visible = cd <= im.userData.near; im.castShadow = cd <= 1 && im.userData.near > 1; }   // pienet kasvit vain lähilohkoissa
      if (!im.userData.lo) continue;
      const g = (im.userData.near ? cd > 1 : ch.puuLo) ? im.userData.lo : im.userData.hi;
      if (im.geometry !== g) { im.geometry = g; im.computeBoundingSphere(); }
    }
  }

  // Puiden malli vaihtuu oikean etäisyyden mukaan, ei lohkoittain (ohje 605): tarkka malli, kun lohkon lähin reuna on alle LAHI metrin
  // päässä. Kevyeksi vaihdetaan vasta vähän kauempana, ettei rajalla kävellessä malli vaihtuisi edestakaisin.
  puidenLod(px, pz) {
    const L = this.lodP; if (L && Math.hypot(px - L[0], pz - L[1]) < 3) return; this.lodP = [px, pz];
    for (const ch of this.chunks.values()) { const lo = this.puuLo(ch.cx, ch.cz, ch.puuLo); if (lo !== ch.puuLo) { ch.puuLo = lo; for (const im of ch.inst) if (im.userData.lo && !im.userData.near) { im.geometry = lo ? im.userData.lo : im.userData.hi; im.computeBoundingSphere(); } } }
  }
  puuLo(cx, cz, nyt = false) {
    if (!this.lodP) return false; const [x, z] = this.lodP, dx = Math.max(cx * CHUNK - x, 0, x - (cx + 1) * CHUNK), dz = Math.max(cz * CHUNK - z, 0, z - (cz + 1) * CHUNK);
    return Math.hypot(dx, dz) > (nyt ? LAHI : LAHI + 6);
  }

  // Varjokartta ja veden heijastus piirretään kevyillä malleilla: ajetaan draw() niin, että lähipuutkin ovat LOD-malleja.
  withLod(draw) {
    const sw = this._sw || (this._sw = []);
    for (const ch of this.chunks.values()) for (const im of ch.inst) if (im.visible && im.userData.lo && im.geometry !== im.userData.lo) { sw.push(im); im.geometry = im.userData.lo; }
    try { draw(); } finally { for (const im of sw) im.geometry = im.userData.hi; sw.length = 0; }
  }

  get busy() { return !!(this.queue.length || this.job); }

  preload(px, pz, R) {
    this.finishJob(); this.puidenLod(px, pz);
    const pcx = Math.floor(px / CHUNK), pcz = Math.floor(pz / CHUNK);
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const k = this.key(pcx + dx, pcz + dz);
      if (!this.chunks.has(k)) this.chunks.set(k, this.buildChunk(pcx + dx, pcz + dz));
    }
  }

  update(px, pz, dt) {
    this.pellot.update(px, pz); this.puidenLod(px, pz);
    if (dt) { this.aika += dt; if ((this.uusiT = (this.uusiT ?? 4) - dt) <= 0) { this.uusiT = 4; this.uusiudu(px, pz); } }
    const pcx = Math.floor(px / CHUNK), pcz = Math.floor(pz / CHUNK);
    const center = this.key(pcx, pcz);
    if (center !== this.lastCenter) {
      this.lastCenter = center;
      this.centerC = [pcx, pcz];
      this.resQueue = [];
      for (const ch of this.chunks.values()) {
        this.syncChunk(ch);
      }
      const R = this.viewRadius;
      const need = [];
      for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
        const d2 = dx * dx + dz * dz;
        if (d2 > R * R + 1) continue;
        const k = this.key(pcx + dx, pcz + dz);
        if (!this.chunks.has(k)) need.push([d2, pcx + dx, pcz + dz, k]);
      }
      need.sort((a, b) => a[0] - b[0]);
      this.queue = need;
      const lim = (R + 1.5) * (R + 1.5);
      for (const [k, ch] of this.chunks) {
        const dx = ch.cx - pcx, dz = ch.cz - pcz;
        if (dx * dx + dz * dz > lim) { this.disposeChunk(ch); this.chunks.delete(k); }
      }
    }
    // Rakennustyöt aikarajalla: ladattaessa ja kun lähilohko puuttuu, enemmän kerralla
    const near = this.queue.length && this.queue[0][0] <= 2;
    const until = performance.now() + (!this.rauhassa && (near || this.queue.length > 30) ? 24 : 3.5);
    do {
      if (!this.job) {
        if (this.queue.length && (near || !this.resQueue.length)) { const [, cx, cz, k] = this.queue.shift(); if (this.chunks.has(k)) continue; this.job = this.genNew(cx, cz, k); }
        else if (this.resQueue.length) this.job = this.genSwap(this.resQueue.shift());
        else break;
      }
      if (this.job.next().done) { this.job = null; if (this.maaJono?.length) for (const q of this.maaJono.splice(0)) this.maaMuuttui(...q); }
    } while (performance.now() < until);
    // Vesi seuraa pelaajaa tekstuurin jakson verran pyöristettynä, jolloin kuvio pysyy paikallaan
    const P = this.waterPeriod;
    this.water.position.x = Math.round(px / P) * P;
    this.water.position.z = Math.round(pz / P) * P;
    if (dt) { this.waterTex.offset.x += dt * 0.012; this.waterTex.offset.y += dt * 0.007; }
  }

  terrainRes(cx, cz) {
    const c = this.centerC;
    return c && Math.max(Math.abs(cx - c[0]), Math.abs(cz - c[1])) <= 1 ? RES_NEAR : RES;
  }

  // Luolan suuaukon reuna: aukon kohdalla maaston kolmiot jaetaan pieniksi ja ilmassa olevat palat jätetään pois,
  // jotta näkyvä aukko on yhtä iso kuin se, mistä mahtuu kulkemaan. tri() palauttaa true, kun kolmio on hoidettu täällä.
  cutMouths(mouths, src) {
    const verts = [[], [], [], []], idx = [], base = src[0].length / 3, pos = src[0];
    const get = (i) => src.map((a) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]]);
    const mid = (a, b) => a.map((v, q) => [(v[0] + b[q][0]) / 2, (v[1] + b[q][1]) / 2, (v[2] + b[q][2]) / 2]);
    const cut = (x, y, z) => Caves.cut(mouths, x, y, z);
    const at = (v) => (v.air ??= cut(...v[0]) === 1);
    const go = (a, b, c, lv) => {
      const p = a[0], q = b[0], r = c[0], air = cut((p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, (p[2] + q[2] + r[2]) / 3) === 1;
      const L = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]), l = Math.max(L(p, q), L(q, r), L(r, p));
      const same = l < 0.7 && at(a) === air && at(b) === air && at(c) === air;
      if (same || l < 0.2 || lv > 6) { if (!air) for (const v of [a, b, c]) { idx.push(base + verts[0].length / 3); v.forEach((w, k) => verts[k].push(w[0], w[1], w[2])); } return; }
      const d = mid(a, b), e = mid(b, c), f = mid(c, a);
      go(a, d, f, lv + 1); go(d, b, e, lv + 1); go(f, e, c, lv + 1); go(d, e, f, lv + 1);
    };
    return { verts, idx, tri: (a, b, c) => {
      const x = pos[a * 3], z = pos[a * 3 + 2]; if (!mouths.some((m) => { const u = (x - m.x) * m.dx + (z - m.z) * m.dz, v = (x - m.x) * m.dz - (z - m.z) * m.dx; return u > -2 && u < 14 && Math.abs(v) < 5; })) return false;
      go(get(a), get(b), get(c), 0); return true;
    } };
  }

  *genTerrain(cx, cz, RES) {
    const T = this.terrain;
    const n = CHUNK / RES, W = n + 1, B = W + 2;
    const x0 = cx * CHUNK, z0 = cz * CHUNK;
    // Korkeudet reunuksen kanssa, jotta normaalit jatkuvat saumattomasti lohkosta toiseen
    const H = new Float32Array(B * B);
    for (let j = 0; j < B; j++) { if (j % 6 === 5) yield; for (let i = 0; i < B; i++) H[j * B + i] = T.height(x0 + (i - 1) * RES, z0 + (j - 1) * RES); }
    const pos = new Float32Array(W * W * 3), nor = new Float32Array(W * W * 3), col = new Float32Array(W * W * 3), spl = new Float32Array(W * W * 3);
    const c = new THREE.Color();
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      if (i === 0 && j % 6 === 5) yield;
      const k = j * W + i, hb = (j + 1) * B + (i + 1);
      const x = x0 + i * RES, z = z0 + j * RES, h = H[hb];
      let nx = H[hb - 1] - H[hb + 1], ny = 2 * RES, nz = H[hb - B] - H[hb + B];
      const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
      nor[k * 3] = nx; nor[k * 3 + 1] = ny; nor[k * 3 + 2] = nz;
      const w = surface(T, x, z, h, ny, c);
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
      spl[k * 3] = w[0]; spl[k * 3 + 1] = w[1]; spl[k * 3 + 2] = w[2];
    }
    const mouths = this.caves.mouths(cx, cz, CHUNK);   // luolan suuaukko: tunnelin ilmatilaan osuvat kolmiot jätetään pois
    const extra = mouths.length ? this.cutMouths(mouths, [pos, nor, col, spl]) : null;
    let idx = new Uint16Array(n * n * 6);
    let ii = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = j * W + i, b2 = a + 1, c2 = a + W, d = c2 + 1;
      const t = (i + j) & 1 ? [a, c2, b2, b2, c2, d] : [a, c2, d, a, d, b2];
      for (let k = 0; k < 6; k += 3) {
        if (extra && extra.tri(t[k], t[k + 1], t[k + 2])) continue;
        idx[ii++] = t[k]; idx[ii++] = t[k + 1]; idx[ii++] = t[k + 2];
      }
    }
    let A = [pos, nor, col, spl];
    if (extra) {
      const V = extra.verts, nv = W * W + V[0].length / 3;
      A = A.map((a, q) => { const o = new Float32Array(a.length + V[q].length); o.set(a); o.set(V[q], a.length); return o; });
      const o = new (nv > 65535 ? Uint32Array : Uint16Array)(ii + extra.idx.length); o.set(idx.subarray(0, ii)); o.set(extra.idx, ii); idx = o;
    }
    const geo = new THREE.BufferGeometry();
    ['position', 'normal', 'color', 'splat'].forEach((name, q) => geo.setAttribute(name, new THREE.BufferAttribute(A[q], 3)));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, this.terrainMat);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    mesh.userData.res = RES; mesh.matrixAutoUpdate = false;   // paikallaan pysyvien matriiseja ei lasketa joka kuvassa
    this.scene.add(mesh);
    return mesh;
  }

  *genChunk(cx, cz) {
    const T = this.pohja;
    const mesh = yield* this.genTerrain(cx, cz, this.terrainRes(cx, cz));

    // Kasvillisuus
    const lists = {};
    const items = [];
    const nc = CHUNK / CELL;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const seed = this.seed;
    const pendingLogs = [], mouths = this.caves.mouths(cx, cz, CHUNK);
    for (let j = 0; j < nc; j++) for (let i = 0; i < nc; i++) {
      if (i === 0) yield;
      const gx = cx * nc + i, gz = cz * nc + j;
      const r = hash2(gx, gz, seed);
      const x = gx * CELL + hash2(gx, gz, seed + 1) * CELL;
      const z = gz * CELL + hash2(gx, gz, seed + 2) * CELL;
      const h = T.height(x, z);
      if (h < -1.35 || (mouths.length && Caves.clear(mouths, x, z, 0.8))) continue;
      let b = T.biome(x, z, h);
      if (h > 0.35 && this.reunaPuut(x, z)) b = T.reuna.arvo(b, x, z, hash2(gx, gz, seed + 91), false);
      let acc = 0, type = null;
      // Koivulehdon aluskasvillisuus omana kerroksenaan (ei vie paikkaa puilta): horsmaa ja villivadelmaa tiheästi
      if (b === BIOME.LEHTO && h > 0.5) {
        const ru = hash2(gx, gz, seed + 71);
        const ut = ru < 0.3 ? 'horsma' : ru < 0.38 ? 'vadelma' : null;
        const uid = gx + ':' + gz + ':u';
        if (ut && (ut === 'vadelma' || !this.removed.has(uid))) {
          const ux = gx * CELL + hash2(gx, gz, seed + 72) * CELL, uz = gz * CELL + hash2(gx, gz, seed + 73) * CELL, uh = T.height(ux, uz);
          if (uh > 0.5 && T.normal(ux, uz).y > 0.85) {
            const us = ut === 'horsma' ? 0.8 + hash2(gx, gz, seed + 74) * 0.5 : 0.9 + hash2(gx, gz, seed + 74) * 0.7;
            q.setFromAxisAngle(up, hash2(gx, gz, seed + 75) * Math.PI * 2);
            m4.compose(p3.set(ux, uh - 0.05, uz), q, s3.set(us, us * (0.85 + hash2(gx, gz, seed + 76) * 0.3), us));
            const tt = 0.88 + hash2(gx, gz, seed + 77) * 0.24;
            const uit = { type: ut, x: ux, y: uh, z: uz, r: 0, hp: 1, id: uid, alive: true };
            (lists[ut] ||= []).push({ m: m4.clone(), c: new THREE.Color(tt, tt, tt * 0.95), item: uit });
            items.push(uit);
          }
        }
      }
      // Rantakasvillisuus järvien, lampien ja jokien rantavedessä VYÖHYKKEINÄ: laaja kohina valitsee kohdat, joissa
      // kasvusto on (matalat, loivat poukamat), ja niissä kimppuja on tiheästi (jopa 4 / ruutu). Toinen kohina päättää,
      // onko vyöhyke ruovikkoa vai osmankäämikköä; välissä sekakasvustoa. Lumpeet omina lauttoinaan syvemmällä.
      // Muualla ranta on avointa. (Suolla omat sääntönsä.)
      if (b !== BIOME.SUO && b !== BIOME.TUNTURI && b !== BIOME.MERI && h < 0.45 && h > -1.45 && T.bogMask(x, z) < 0.3) {
        const zone = T.nBog(x * 0.028 + 33, z * 0.028 - 71) * 0.75 + T.nBog(x * 0.1 - 5, z * 0.1 + 8) * 0.25;
        const kind = T.nBog(x * 0.018 - 140, z * 0.018 + 60);
        const lily = T.nBog(x * 0.05 + 210, z * 0.05 - 33);
        const dens = Math.min(1, Math.max(0, (zone + 0.05) / 0.4));
        for (let k = 0; k < 4; k++) {
          const sx = gx * CELL + hash2(gx * 4 + k, gz, seed + 31) * CELL, sz = gz * CELL + hash2(gx, gz * 4 + k, seed + 32) * CELL;
          const sh = T.height(sx, sz);
          const rk = hash2(gx * 4 + k, gz * 4 - k, seed + 33);
          let t = null;
          // Rantakivikko: omina vyöhykkeinään avoimilla rannoilla, eniten loivilla (matalilla) rannoilla,
          // vesirajan molemmin puolin (-0,45 .. +0,4 m)
          const stoneZ = T.nBog(x * 0.045 + 77, z * 0.045 - 19) * 0.7 + T.nBog(x * 0.16 - 3, z * 0.16 + 41) * 0.3;
          if (sh > -0.45 && sh < 0.4 && dens < 0.45 && stoneZ > 0.38) {
            const ny = T.normal(sx, sz).y, flatK = Math.min(1, Math.max(0, (ny - 0.9) / 0.08));
            const pk = (stoneZ - 0.38) * 4.5 * (0.35 + 0.65 * flatK) * (1 - dens * 1.6);
            const id = gx + ':' + gz + ':s' + k;
            if (rk < pk && !this.removed.has(id) && ny > 0.8) {
              const big = hash2(gx * 4 + k, gz, seed + 35) < 0.16;
              const t2 = big ? 'rantakivi' : 'rantakivikko';
              const sc = big ? 0.32 + hash2(gx + k, gz, seed + 36) * 0.38 : 0.85 + hash2(gx + k, gz, seed + 36) * 0.6;
              const sy2 = big ? sc * (0.55 + hash2(gx, gz + k, seed + 37) * 0.35) : sc;
              q.setFromAxisAngle(up, hash2(gx + k, gz, seed + 4) * Math.PI * 2);
              m4.compose(p3.set(sx, sh - (big ? 0.15 : TYPES.rantakivikko.sink), sz), q, s3.set(sc, sy2, sc * (big ? 0.85 + hash2(gx, gz, seed + 38) * 0.3 : 1)));
              const tt = 0.85 + hash2(gx + k, gz - k, seed + 6) * 0.3;
              const item = { type: t2, x: sx, y: sh, z: sz, r: big ? TYPES.rantakivi.r * sc : 0, hp: big ? TYPES.rantakivi.hp : 1, id, alive: true };
              if (big) { item.s = sc; item.sy = sy2; }
              (lists[t2] ||= []).push({ m: m4.clone(), c: new THREE.Color(tt, tt * 0.98, tt * 0.95), item });
              items.push(item);
              // osa kivikon pikkukivistä on irrallaan ja poimittavissa (vain kuivalla)
              const pid = id + 'p', pa = hash2(gx * 4 + k, gz, seed + 39) * Math.PI * 2, px = sx + Math.cos(pa) * 1.05, pz = sz + Math.sin(pa) * 1.05, ph = T.height(px, pz);
              if (!big && ph > 0.05 && hash2(gx + k, gz * 4, seed + 40) < 0.45 && !this.removed.has(pid)) {
                const ps = 0.8 + hash2(gx + k, gz, seed + 41) * 0.6;
                q.setFromAxisAngle(up, pa * 3.1);
                m4.compose(p3.set(px, ph - 0.02 * ps, pz), q, s3.set(ps, ps * 0.9, ps));
                const pit = { type: 'pikkukivi', x: px, y: ph, z: pz, r: 0, hp: 1, id: pid, alive: true };
                (lists.pikkukivi ||= []).push({ m: m4.clone(), c: new THREE.Color(tt * 1.05, tt * 1.02, tt), item: pit });
                items.push(pit);
              }
              continue;
            }
          }
          if (sh > -0.8 && sh < 0.12 && rk < dens * (sh < -0.05 && sh > -0.55 ? 1 : 0.55)) {
            const mix = hash2(gx + k, gz - k, seed + 34) * 0.4 - 0.2;
            t = kind + mix > 0 ? 'ruoko' : (sh > -0.4 ? 'osmankaami' : 'ruoko');
          } else if (sh < -0.5 && sh > -1.35 && lily > 0.15 && rk < (lily - 0.15) * 1.6) t = 'lumme';
          if (!t) continue;
          const id = gx + ':' + gz + ':' + k;
          if (this.removed.has(id) || T.normal(sx, sz).y < 0.86) continue;
          const dd = TYPES[t];
          const sc = t === 'lumme' ? 0.7 + rk * 0.8 : 0.75 + hash2(gx, gz + k, seed + 3) * 0.5;
          const sy = t === 'lumme' ? sc : sc * (0.8 + hash2(gx + k, gz, seed + 5) * 0.35);
          q.setFromAxisAngle(up, hash2(gx + k, gz, seed + 4) * Math.PI * 2);
          p3.set(sx, dd.float ? WATER_LEVEL + 0.02 : sh - (dd.sink ?? 0.15), sz);
          s3.set(sc, sy, sc);
          m4.compose(p3, q, s3);
          const tt = 0.88 + hash2(gx, gz, seed + 6) * 0.24;
          const item = { type: t, x: sx, y: sh, z: sz, r: 0, hp: 1, id, alive: true };
          (lists[t] ||= []).push({ m: m4.clone(), c: new THREE.Color(tt, tt, tt * 0.95), item });
          items.push(item);
        }
        continue;
      }
      if (!type) {
        if (h < 0.35 && b !== BIOME.SUO) continue;
        for (const [t, p] of TABLE[b]) { acc += p; if (r < acc) { type = t; break; } }
        if (!type && b === BIOME.NIITTY && x * x + z * z < ALKU * ALKU) { const a = hash2(gx, gz, seed + 65); if (a < 0.075) type = a < 0.045 ? 'risu' : 'pikkukivi'; }
      }
      if (!type) continue;
      if (type === 'risu' && hash2(gx, gz, seed + 61) < 0.4) type = 'kelorisu';
      if (type === 'koivu') { const v = hash2(gx, gz, seed + 62); type = v < 0.45 ? 'koivu' : v < 0.78 ? 'hieskoivu' : 'haarakoivu'; }
      // koivulehdon rantavyöhyke: tervaleppää ja pajupuskia (matala maa lähellä vesirajaa)
      if (b === BIOME.LEHTO && h < 1.9 && (type === 'ohutkoivu' || type === 'vadelma' || type === 'pensas') && hash2(gx, gz, seed + 63) < 0.75) type = hash2(gx, gz, seed + 64) < 0.4 ? 'tervaleppa' : 'pajupuska';
      let def = TYPES[type];
      if (h < 0.3 && !def.wet && !def.float) continue;       // vedessä vain vesikasvit
      if (def.wet && h < (def.deep ? -0.85 : -0.45)) continue;   // tupaat ja käämit matalassa vedessä, ruoko syvemmälläkin
      if (def.float && (h > -0.35 || h < -1.32)) continue;    // lumpeet suolammissa ja lampareissa
      if (b === BIOME.SUO) {
        // Avosuolla ei kasva täysikokoisia mäntyjä: tavalliset männyt vaihtuvat kitumänniksi, täyskokoiset vain reunoilla
        if (type === 'manty' && T.bogMask(x, z) > 0.6 && T.bogIsland(x, z) < 0.5) type = 'suomanty';
        // Puusto suon reunoilla ja saarekkeilla; avosuolla vain harvoja kitumäntyjä
        // Avosuolla puita vain satunnaisissa kitumäntyryhmissä (oma kohina) ja harvakseltaan; reunoilla ja saarekkeilla enemmän
        const grove = T.nBog(x * 0.03 - 150, z * 0.03 + 80) > 0.45;
        if (def.tree && T.bogMask(x, z) > 0.8 && T.bogIsland(x, z) < 0.5 && !grove && hash2(gx, gz, seed + 21) > 0.1) continue;
        if (def.tree && grove && type !== 'suomanty' && hash2(gx, gz, seed + 22) > 0.3) continue;   // ryhmissä lähinnä kitumäntyjä
        // Puut ja pökkelöt vain kuivalle (jänteet, mättäät, saarekkeet): lammet ja rimmet ovat aina puuttomia
        if (def.tree || type === 'pokkelo' || type === 'varpu') {
          if (h < 0.3) continue;
          let wetNear = false;
          for (const [ox, oz] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) if (T.height(x + ox, z + oz) < 0.02) { wetNear = true; break; }
          if (wetNear && type !== 'varpu') continue;
        }
        if (type === 'osmankaami' && (h > 0.14 || h < -0.28 || T.nBog(x * 0.035 + 33, z * 0.035 - 71) < 0.15)) continue;   // osmankäämit kasvustoina vedenrajassa
      }
      def = TYPES[type];
      if (!def.rock && T.normal(x, z).y < 0.82) continue;
      // mättäät ja keot vain lähes tasaiselle: rinteessä litteä pohja jää ilmaan toiselta puolelta
      if ((type === 'matas' || type === 'keko') && T.normal(x, z).y < 0.96) continue;
      // Maapuu: 7 m pitkä runko -> sijoitetaan myöhemmin, kun puut ja kivet tiedetään (ei päällekkäin eikä jyrkänteille)
      if (def.log) { if (!this.removed.has(gx + ':' + gz)) pendingLogs.push({ gx, gz, x, z, h }); continue; }
      // Puut vain joka toiseen ruutuun (shakkilauta) ja irti jättipuista -> ei päällekkäisiä runkoja
      if (def.tree && ((type !== 'ohutkoivu' && ((gx + gz) & 1) !== 0) || this.nearGiant(x, z, 3.5))) continue;   // lehdon ohuet koivut tiheästi, muut shakkilaudalle
      const id = gx + ':' + gz;
      if (this.removed.has(id) && !def.marja) { if (UUSIUTUU.has(type)) this.muista(id, x, z); continue; }   // vanhan tallennuksen poiminnat pääsevät myös kiertoon
      let s = 0.8 + hash2(gx, gz, seed + 3) * 0.5;
      if (b === BIOME.TUNTURI && TYPES[type].birch) s *= 0.55;
      let sy = s;
      if (type === 'kivi') { s = 0.5 + hash2(gx, gz, seed + 3) * 1.1; sy = s * (0.7 + hash2(gx, gz, seed + 5) * 0.4); }
      const tint = new THREE.Color(1, 1, 1);
      const t = 0.85 + hash2(gx, gz, seed + 6) * 0.3;
      tint.setRGB(t * (0.95 + hash2(gx, gz, seed + 8) * 0.1), t * (0.95 + hash2(gx, gz, seed + 7) * 0.1), t);
      if (type === 'kivi' && (b === BIOME.AARNI || b === BIOME.HAVU)) tint.multiply(new THREE.Color(0.86, 0.94, 0.8)); // sammaloitunut
      if (type === 'sieni' || type === 'keko') tint.setRGB(1, 1, 1);
      if (type === 'honka' || type === 'aarnikuusi') s = 0.85 + hash2(gx, gz, seed + 3) * 0.3;
      if (type === 'taimi') { s = 0.75 + hash2(gx, gz, seed + 3) * 0.7; sy = s; }   // oma taimimalli (2,8 m)
      if (type === 'kelo' || type === 'konkelo') { s = 0.75 + hash2(gx, gz, seed + 3) * 0.4; sy = s; }
      if (type === 'sieni') { s = 0.85 + hash2(gx, gz, seed + 3) * 0.4; sy = s; }
      if (type === 'mustikka') { s = 1.3 + hash2(gx, gz, seed + 3) * 0.4; sy = s; }   // erottuu ruohosta
      if (type === 'lakka') { s = 1.9 + hash2(gx, gz, seed + 3) * 0.5; sy = s; }
      if (type === 'matas') { s = 0.8 + hash2(gx, gz, seed + 3) * 1.0; sy = s * 0.8; }
      if (type === 'ohutkoivu') { s = 0.8 + hash2(gx, gz, seed + 3) * 0.55; sy = s * (0.92 + hash2(gx, gz, seed + 5) * 0.2); }
      if (type === 'tervaleppa') { s = 0.8 + hash2(gx, gz, seed + 3) * 0.5; sy = s; }
      if (type === 'pajupuska') { s = 0.8 + hash2(gx, gz, seed + 3) * 0.7; sy = s * (0.85 + hash2(gx, gz, seed + 5) * 0.3); tint.multiply(new THREE.Color(0.95, 1.08, 0.9)); }
      if (type === 'vadelma') { s = 0.9 + hash2(gx, gz, seed + 3) * 0.7; sy = s * (0.85 + hash2(gx, gz, seed + 5) * 0.3); }
      if (b === BIOME.LEHTO && type === 'koivu' || b === BIOME.LEHTO && (type === 'hieskoivu' || type === 'haarakoivu')) { s *= 1.12; sy = s; }   // lehdon harvat vanhat koivut isompia
      if (type === 'risu' || type === 'kelorisu') { s = 1.6 + hash2(gx, gz, seed + 3) * 0.5; sy = s; }   // kuiva harmaa oksa erottuu ruohosta
      if (type === 'pikkukivi') { s = 1.4 + hash2(gx, gz, seed + 3) * 0.7; sy = s * (0.8 + hash2(gx, gz, seed + 5) * 0.4); if (b === BIOME.AARNI || b === BIOME.HAVU) tint.multiply(new THREE.Color(0.72, 0.74, 0.68)); }
      if (type === 'keko') { s = 0.8 + hash2(gx, gz, seed + 3) * 0.4; sy = s * (0.85 + hash2(gx, gz, seed + 5) * 0.3); }   // 1–1,6 m leveä
      // Kitumänty: 1,5-5 m, avosuon keskellä pienimmät; saarekkeilla ja reunoilla vähän isompia
      if (type === 'suomanty') {
        const open = b === BIOME.SUO ? T.bogMask(x, z) * (1 - T.bogIsland(x, z)) : 0;
        s = (0.35 + hash2(gx, gz, seed + 3) * 0.4) * (1.25 - open * 0.4); sy = s * (0.75 + hash2(gx, gz, seed + 5) * 0.45);
      }
      if (TYPES[type].birch && b === BIOME.SUO && T.bogMask(x, z) > 0.6 && T.bogIsland(x, z) < 0.5) { s *= 0.5; sy = s * 0.9; }   // vaivaiskoivumaiset
      if (type === 'pokkelo') { s = 0.18 + hash2(gx, gz, seed + 3) * 0.14; sy = s; }   // kuollut pystypuu (pökkelö)
      if (type === 'ruoko' || type === 'osmankaami') { s = 0.8 + hash2(gx, gz, seed + 3) * 0.45; sy = s * (0.85 + hash2(gx, gz, seed + 5) * 0.3); }
      if (type === 'tupas' || type === 'varpu') { s = 0.75 + hash2(gx, gz, seed + 3) * 0.6; sy = s * (0.8 + hash2(gx, gz, seed + 5) * 0.4); }
      if (type === 'kataja' || type === 'pensas') { s = 0.7 + hash2(gx, gz, seed + 3) * 0.6; sy = s * (0.85 + hash2(gx, gz, seed + 5) * 0.35); }
      // nuoret kuuset ja männyt (noin kolmannes): selvästi pienempiä, kaatuvat kivikirveellä
      let small = false;
      if ((type === 'kuusi' || type === 'manty') && hash2(gx, gz, seed + 71) < 0.38) { s = 0.42 + hash2(gx, gz, seed + 72) * 0.2; sy = s * (0.9 + hash2(gx, gz, seed + 73) * 0.2); small = true; }
      if (def.birch && type !== 'ohutkoivu' && s < 0.66) small = true;   // tunturin ja suon pienet koivut
      q.setFromAxisAngle(up, hash2(gx, gz, seed + 4) * Math.PI * 2);
      // Konkelo: kuollut puu nojaa vinossa (tuettuna naapuriin)
      if (def.lean) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.55 + hash2(gx, gz, seed + 9) * 0.35));
      p3.set(x, def.float ? WATER_LEVEL + 0.02 : h - (def.tree ? 0.3 : def.sink ?? 0.15), z);
      s3.set(s, sy, s);
      m4.compose(p3, q, s3);
      const item = { type, x, y: h, z, r: (def.r || 0) * s, hp: def.hp || 1, id, alive: true };
      if (def.rock) { item.s = s; item.sy = sy; }                    // kiven kupolipinta (rockSurface)
      if (small) { item.small = true; item.tier = 1; item.hp = Math.max(3, Math.round(def.hp * 0.4)); }
      if (type === 'kanto') item.cyl = { R: STUMP.R * s, top: p3.y + STUMP.top * sy };   // kanto: kiinteä lieriö, päälle voi hypätä
      // suon aivan pienten kitumäntyjen (alle ~2,5 m) läpi kävellään ja ne taittuvat alta; kaataa ne silti voi.
      // Isot kuusentaimet (2-4 m) ovat kiinteitä.
      if (type === 'suomanty' && sy < 0.45) item.pass = true;
      (lists[type] ||= []).push({ m: m4.clone(), c: tint, item });
      if (item) items.push(item);
      if (def.tree && !item.pass && hash2(gx, gz, seed + 66) < (PUUN_ALLA[b] || 0) && !this.removed.has(id + ':r')) {   // pudonnut oksa puun alla
        const a = hash2(gx, gz, seed + 67) * Math.PI * 2, d = item.r + 0.5 + hash2(gx, gz, seed + 68) * 1.2, rx = x + Math.cos(a) * d, rz = z + Math.sin(a) * d, rh = T.height(rx, rz);
        if (rh > 0.35 && T.normal(rx, rz).y > 0.82) {
          const rt = hash2(gx, gz, seed + 69) < 0.4 ? 'kelorisu' : 'risu', rs = 1.25 + hash2(gx, gz, seed + 70) * 0.45, R = { type: rt, x: rx, y: rh, z: rz, r: 0, hp: 1, id: id + ':r', alive: true };
          m4.compose(p3.set(rx, rh - TYPES[rt].sink, rz), q.setFromAxisAngle(up, a * 3), s3.set(rs, rs, rs));
          (lists[rt] ||= []).push({ m: m4.clone(), c: new THREE.Color(1, 1, 1), item: R }); items.push(R);
        }
      }
    }
    const cliff = yield* this.genCliffs(cx, cz, lists, items);
    yield;
    // Jättipuut
    // jättipuuruudut, joiden keskipiste osuu tähän lohkoon (6,5 m ei jaa 48 m tasan)
    const g0x = Math.floor(cx * CHUNK / GIANT_CELL) - 1, g0z = Math.floor(cz * CHUNK / GIANT_CELL) - 1, gn = Math.ceil(CHUNK / GIANT_CELL) + 2;
    for (let j = 0; j < gn; j++) for (let i = 0; i < gn; i++) {
      const g = this.giantAt(g0x + i, g0z + j);
      if (g && (Math.floor(g.x / CHUNK) !== cx || Math.floor(g.z / CHUNK) !== cz)) continue;
      if (!g || this.removed.has(g.id) || (mouths.length && Caves.clear(mouths, g.x, g.z, 1.6))) continue;
      const def = TYPES[g.type];
      const s = 0.85 + hash2(g.ggx, g.ggz, seed + 13) * 0.3;
      const t = 0.88 + hash2(g.ggx, g.ggz, seed + 14) * 0.24;
      q.setFromAxisAngle(up, hash2(g.ggx, g.ggz, seed + 15) * Math.PI * 2);
      m4.compose(p3.set(g.x, g.h - 0.3, g.z), q, s3.set(s, s, s));
      const item = { type: g.type, x: g.x, y: g.h, z: g.z, r: def.r * s, hp: def.hp, id: g.id, alive: true };
      (lists[g.type] ||= []).push({ m: m4.clone(), c: new THREE.Color(t, t, t), item });
      items.push(item);
    }
    // Maapuut: kallistetaan maaston mukaan; ei jyrkänteille (päiden korkeusero), ei toisten maapuiden, puiden
    // eikä kivien päälle
    const logsOk = [];
    const segDist = (ax, az, bx, bz, px, pz) => {
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
      return Math.hypot(ax + dx * t - px, az + dz * t - pz);
    };
    for (const L of pendingLogs) {
      const { gx, gz, x, z, h } = L;
      const s = 0.8 + hash2(gx, gz, seed + 3) * 0.4;
      const yaw = hash2(gx, gz, seed + 4) * Math.PI * 2;
      const half = 3.5 * s, dx = Math.cos(yaw), dz = -Math.sin(yaw);
      const ax = x - dx * half, az = z - dz * half, bx = x + dx * half, bz = z + dz * half;
      const ha = T.height(ax, az), hb = T.height(bx, bz);
      const hq1 = T.height(x - dx * half * 0.5, z - dz * half * 0.5), hq2 = T.height(x + dx * half * 0.5, z + dz * half * 0.5);
      const hs = [ha, hq1, h, hq2, hb];
      if (Math.max(...hs) - Math.min(...hs) > 1.1 || Math.min(ha, hb) < 0.4) continue;            // jyrkänne tai vesi
      const mid = (ha + hb) / 2, bend = Math.max(Math.abs(hq1 - (ha + mid) / 2), Math.abs(h - mid), Math.abs(hq2 - (hb + mid) / 2));
      if (bend > 0.45) continue;                                                                   // kumpare tai kuoppa alla
      let clash = false;
      for (const it of items) if ((it.r > 0 || TYPES[it.type]?.tree) && segDist(ax, az, bx, bz, it.x, it.z) < Math.max(0.7, it.r + 0.45)) { clash = true; break; }
      for (const o of logsOk) if (!clash && Math.min(segDist(ax, az, bx, bz, o.ax, o.az), segDist(ax, az, bx, bz, o.bx, o.bz),
        segDist(o.ax, o.az, o.bx, o.bz, ax, az), segDist(o.ax, o.az, o.bx, o.bz, bx, bz)) < 1.2) clash = true;
      if (clash) continue;
      logsOk.push({ ax, az, bx, bz });
      const pitch = Math.atan2(hb - ha, half * 2);
      q.setFromAxisAngle(up, yaw).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), pitch));
      m4.compose(p3.set(x, mid - 0.18, z), q, s3.set(s, s * (0.9 + hash2(gx, gz, seed + 5) * 0.2), s));
      const t = 0.85 + hash2(gx, gz, seed + 6) * 0.3;
      const item = { type: 'lahopuu', x, y: mid, z, r: 0, hp: TYPES.lahopuu.hp, id: gx + ':' + gz, alive: true };
      // törmäyskapseli: rungon keskilinja tyvestä (A, paksu) latvaan (B) mallin mitoista
      const A = new THREE.Vector3(LOG.half, LOG.axisY, 0).applyMatrix4(m4), B = new THREE.Vector3(-LOG.half, LOG.axisY, 0).applyMatrix4(m4);
      item.log = { ax: A.x, ay: A.y, az: A.z, bx: B.x, by: B.y, bz: B.z, rad: LOG.rad * s, taper: LOG.taper };
      item.qr = LOG.half * s + LOG.rad * s;
      (lists.lahopuu ||= []).push({ m: m4.clone(), c: new THREE.Color(t, t, t), item });
      items.push(item);
    }
    // Kivet eivät saa olla puiden (myös jättipuiden ja maapuiden) sisällä: päällekkäiset kivet poistetaan
    if (lists.kivi) {
      const trees = items.filter((it) => TYPES[it.type]?.tree || it.type === 'taimi' || it.type === 'kataja');
      lists.kivi = lists.kivi.filter((e) => {
        const k = e.item;
        const hit = trees.some((t) => Math.hypot(t.x - k.x, t.z - k.z) < t.r + k.r * 0.85 + 0.35) ||
          logsOk.some((o) => segDist(o.ax, o.az, o.bx, o.bz, k.x, k.z) < k.r * 0.85 + 0.5);
        if (hit) k.alive = false;
        return !hit;
      });
      for (let i = items.length - 1; i >= 0; i--) if (items[i].type === 'kivi' && !items[i].alive) items.splice(i, 1);
    }
    // Mikään kasvi tai esine ei kasva kalliolohkareen läpi: jos lohkare on sen kohdalla maan yläpuolella, kasvi jää pois.
    // Lohkareen päällä kasvavat kitupuut (onRock) on sijoitettu pinnalle, joten ne säilyvät.
    if (this.block.length) {
      for (const type in lists) {
        const def = TYPES[type];
        if (def.rock || def.float) continue;
        lists[type] = lists[type].filter(({ item: it }) => {
          if (it.onRock) return true;
          const foot = Math.min(1, it.r) + (def.tree || type === 'taimi' ? 0.2 : 0.05), P = it.log ? [0, 0.25, 0.5, 0.75, 1].map((k) => [it.log.ax + (it.log.bx - it.log.ax) * k, it.log.az + (it.log.bz - it.log.az) * k]) : [[it.x, it.z]];
          if (P.some(([x, z]) => { const h = T.height(x, z); return this.block.some((S) => { const c = column(S, x, z, foot); return c && c.h > h + 0.1 && c.b < h + 3; }); })) { it.alive = false; return false; }
          return true;
        });
        if (!lists[type].length) delete lists[type];
      }
      for (let i = items.length - 1; i >= 0; i--) if (!items[i].alive) items.splice(i, 1);
    }
    // Seitakiven ympärillä on pieni aukio: 11 metrin säteellä ei kasva puita, eikä kiveen nojaa mitään
    for (const s of this.seitas) {
      if (Math.abs(s.x - (cx + 0.5) * CHUNK) > CHUNK / 2 + 16 || Math.abs(s.z - (cz + 0.5) * CHUNK) > CHUNK / 2 + 16) continue;
      for (const type in lists) {
        const def = TYPES[type], puu = def.tree || type === 'taimi' || type === 'kataja'; lists[type] = lists[type].filter(({ item: it }) => { const d = Math.hypot(it.x - s.x, it.z - s.z) - (it.log ? 3.5 : 0); if (d < (puu || it.log ? AUKIO : it.r > 0.1 ? 4.5 : 2)) it.alive = false; return it.alive; }); if (!lists[type].length) delete lists[type];
      }
      for (let i = items.length - 1; i >= 0; i--) if (!items[i].alive) items.splice(i, 1);
    }
    sovitaLohko(this.maasto, TYPES, lists, items);
    const inst = [], puuLo = this.puuLo(cx, cz);
    for (const type in lists) {
      yield;
      const arr = lists[type], def = TYPES[type]; if (!arr.length) continue;
      const mats = def.mats.map((m) => this.mats[m]);
      const im = new THREE.InstancedMesh(this.geos[def.geo], mats.length > 1 ? mats : mats[0], arr.length);
      if (def.lod) { im.userData.hi = this.geos[def.geo]; im.userData.lo = this.geos[def.lod]; if (puuLo) im.geometry = im.userData.lo; }
      if (def.near) {
        // pienet kasvit: vain lähilohkoissa, varjo vain lähimmissä (varjokartta oli puolet kuvan hinnasta), ja ne ovat
        // kerroksessa 1, jota vesiheijastuksen kamera ei piirrä (pääkamera piirtää kerrokset 0 ja 1)
        const cd = this.chunkDist(cx, cz);
        im.userData.near = def.near; im.visible = cd <= def.near; im.userData.noShadow = true;
        if (THIN.has(type)) { im.userData.hi = this.geos[def.geo]; im.userData.lo = this.thin(def.geo); if (cd > 1) im.geometry = im.userData.lo; }   // tuhansien kolmioiden kukat ja lehdet: kaukaa ja varjossa harvennettuna
        im.layers.set(1);
      }
      arr.forEach((e, k) => {
        im.setMatrixAt(k, e.m);
        im.setColorAt(k, e.c);
        if (e.item) { e.item.mesh = im; e.item.index = k; if (e.item.s) { e.item.m = e.m; this.solidOf(e.item); } if (this.haavat?.has(e.item.id) && e.item.type !== 'risu' && e.item.type !== 'kelorisu') this.kaato.kiinni(e.item); }
      });
      im.castShadow = !im.userData.noShadow || this.chunkDist(cx, cz) <= 1;
      im.receiveShadow = true;
      im.computeBoundingSphere();
      im.matrixAutoUpdate = false; this.scene.add(im);
      inst.push(im);
      if (def.marja) this.marjat(def, arr, im, inst);
    }
    return { cx, cz, mesh, inst, items, cliff, puuLo };
  }

  // Marjat ovat oma mallinsa pensaan päällä (ohje 467). Poimittu pensas jää paikalleen, ja marjat palaavat ajan kuluttua (uusiudu).
  marjat(def, arr, pensas, inst) {
    const im = new THREE.InstancedMesh(this.geos[def.marja[0]], this.mats[def.marja[1]], arr.length);
    arr.forEach(({ m, item: it }, k) => {
      it.marja = { mesh: im, i: k, m }; it.tyhja = this.removed.has(it.id);
      im.setMatrixAt(k, it.tyhja ? ZERO : m); im.setColorAt(k, _vr.setRGB(1, 1, 1));
      if (it.tyhja) { this.muista(it.id, it.x, it.z, it, true); this.poimitut.get(it.id).it = it; }
    });
    im.userData.near = 1; im.userData.noShadow = true; im.visible = pensas.visible && pensas.castShadow; im.castShadow = false; im.receiveShadow = true; im.layers.set(1);
    im.matrixAutoUpdate = false; im.computeBoundingSphere(); this.scene.add(im); inst.push(im);
  }
  poimiMarjat(it) {
    it.tyhja = true; it.marja.mesh.setMatrixAt(it.marja.i, ZERO); it.marja.mesh.instanceMatrix.needsUpdate = true;
    this.removed.add(it.id); this.muista(it.id, it.x, it.z, it, true);
  }

  thin(name) { this.thins ||= {}; return this.thins[name] ||= M.thinGeometry(this.geos[name]); }

  // Lohkoetäisyys pelaajan lohkosta (Chebyshev). Pienet kasvit ja maassa olevat esineet (TYPES.near) piirretään vain
  // lähilohkoissa: horsma, ruoko ja vadelma ovat ~1 800-2 000 kolmion malleja, ja koko 240 m:n näkösäteellä niitä oli
  // satoja -> 4-5 miljoonaa kolmiota kuvassa (kolmesti: kuva, varjokartta, vesiheijastus), mikä jumitti näytönohjaimen.
  chunkDist(cx, cz) {
    if (!this.centerC) return 0;
    return Math.max(Math.abs(cx - this.centerC[0]), Math.abs(cz - this.centerC[1]));
  }

  // Kaukaiset lohkot (> 1 lohko pelaajasta) käyttävät kevyitä LOD-puita
  lodFor(cx, cz) {
    if (!this.centerC) return false;
    return Math.max(Math.abs(cx - this.centerC[0]), Math.abs(cz - this.centerC[1])) > 1;
  }

  // Kalliojyrkänteet: maaston omat jyrkät reunat (törmät, mäkien reunat, rantojen jyrkänteet, tunturien rinteet)
  // peitetään rinteeseen upotetuilla, pyöristyneillä graniittilohkareilla. Lohkareen etupinta katsoo alarinteeseen ja
  // takaosa on rinteen sisällä, joten rinne näyttää porrastuneelta kalliojyrkänteeltä; maaston muotoa ei muuteta.
  // Lohkareiden päällä sammalta. Alarinteeseen vierinyt louhikko (louhittavia lohkareita), irtokiviä,
  // sammalmättäitä, välillä iso siirtolohkare ja reunoilla kitukasvuisia puita. Lohkareet ovat törmäyslaatikoita.
  *genCliffs(cx, cz, lists, items, meshOnly = false) {
    const T = this.pohja, seed = this.seed, x0 = cx * CHUNK, z0 = cz * CHUNK;
    const inChunk = (x, z) => Math.floor(x / CHUNK) === cx && Math.floor(z / CHUNK) === cz;
    const GRANITE = [0xf2e6e0, 0xe8e0dc, 0xe2e0de, 0xf4e4d8, 0xdcdad8, 0xece0d6, 0xe6d8d0];
    // muotoperheet: pyöreät (siirtolohkaremaiset), kantikkaat särmiöt, laakeat laatat ja välimuodot.
    // Lähilohkoissa (hi) pinnat karheiksi kuprutettuja, kauempana (lo) kevyemmät.
    const mk = (d, levels) => ({
      round: Array.from({ length: 6 }, (_, i) => M.makeCragRock(i + 1, { p: 2 + (i % 3) * 0.3, cuts: i % 2, n: 30, soft: 0.7, detail: d * 1.2, levels })),
      box: Array.from({ length: 7 }, (_, i) => M.makeCragRock(20 + i, { box: 0.12 + (i % 4) * 0.07, soft: 0.3, detail: d, levels })),
      slab: Array.from({ length: 5 }, (_, i) => M.makeCragRock(40 + i, { p: 4.5, cuts: 2, n: 34, front: 0.3, soft: 0.45, detail: d, levels })),
      mid: Array.from({ length: 6 }, (_, i) => M.makeCragRock(60 + i, { p: 3 + (i % 3) * 0.5, cuts: 2 + (i % 2), n: 36, front: 0.3 + (i % 2) * 0.06, soft: 0.5, detail: d * 1.1, levels })),
    });
    // lo: kauempana, kärjet kuprutetaan ilman lisäkolmioita; hi: yksi jako; big: lähellä olevat isot seinät kahdella jaolla
    const pools = this.cragPools ||= { big: mk(0.11, 2), hi: mk(0.1, 1), lo: mk(0.08, 0) };
    const lo = this.lodFor(cx, cz), pool = lo ? pools.lo : pools.hi;
    const fam = (r) => r < 0.28 ? 'round' : r < 0.6 ? 'box' : r < 0.78 ? 'slab' : 'mid';
    const pick = (r, r2, P = pool) => { const F = P[fam(r)]; return F[Math.floor(r2 * F.length)]; };
    // pelkkä sijoitus (kalliomaalauksen paikan testaus aina kevyellä muodolla -> sama tulos lähellä ja kaukana)
    const xform = (geo, x, y, z, sx, sy, sz, yaw, rx, rz) => {
      e.set(rx, yaw, rz, 'YXZ');
      return geo.clone().applyMatrix4(m4.compose(p3.set(x, y, z), q.setFromEuler(e), s3.set(sx, sy, sz)));
    };
    const geos = [], cols = [], block = [], onRock = [], mouths = this.caves.mouths(cx, cz, CHUNK);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3();
    const tc = new THREE.Color(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
    const white = new THREE.Color(1, 1, 1);
    const addItem = (type, id, x, z, y, sc, syc, rx, ry, rz, tint, extra, here = true) => {
      if (meshOnly || (mouths.length && Caves.clear(mouths, x, z, 0.5))) return;
      e.set(rx, ry, rz, 'XYZ');
      m4.compose(p3.set(x, y, z), q.setFromEuler(e), s3.set(sc[0], syc, sc[1]));
      const def = TYPES[type];
      if (extra?.s) block.push(makeSolid(this.geos[def.geo], m4));
      if (!here) return;   // naapurilohkon kivi: vain esteeksi puille
      const item = { type, x, y: T.height(x, z), z, r: (def.r || 0) * Math.max(sc[0], sc[1]), hp: def.hp || 1, id, alive: true, ...extra };
      (lists[type] ||= []).push({ m: m4.clone(), c: tint, item });
      items.push(item);
    };
    // lohkare: alapinta varjoisampi (AO), märkä vesirajassa, tekstuuri maailmakoordinaateista tahkoittain
    const addBlock = (geo, x, y, z, sx, sy, sz, yaw, rx, rz, color, key) => {
      const g = geo.clone(), p = g.attributes.position, n = p.count;
      const col = new Float32Array(n * 3);
      tc.set(color);
      for (let f = 0; f < n / 3; f++) {
        const fv = 0.95 + hash2(f, key, 91) * 0.1;
        for (let k = 0; k < 3; k++) {
          const i = f * 3 + k, ao = (0.74 + 0.26 * (p.getY(i) + 0.5)) * fv;
          col[i * 3] = tc.r * ao; col[i * 3 + 1] = tc.g * ao; col[i * 3 + 2] = tc.b * ao;
        }
      }
      e.set(rx, yaw, rz, 'YXZ');
      g.applyMatrix4(m4.compose(p3.set(x, y, z), q.setFromEuler(e), s3.set(sx, sy, sz)));
      const uv = new Float32Array(n * 2), ox = hash2(key, 3, 92), oy = hash2(key, 4, 92), S = 0.16;
      for (let f = 0; f < n / 3; f++) {
        va.fromBufferAttribute(p, f * 3); vb.fromBufferAttribute(p, f * 3 + 1).sub(va); vc.fromBufferAttribute(p, f * 3 + 2).sub(va);
        vb.cross(vc);
        const ax = Math.abs(vb.x), ay = Math.abs(vb.y), az = Math.abs(vb.z);
        for (let k = 0; k < 3; k++) {
          const i = f * 3 + k, px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
          if (ay >= ax && ay >= az) { uv[i * 2] = px * S + ox; uv[i * 2 + 1] = pz * S + oy; }
          else if (ax >= az) { uv[i * 2] = pz * S + ox; uv[i * 2 + 1] = py * S + oy; }
          else { uv[i * 2] = px * S + ox; uv[i * 2 + 1] = py * S + oy; }
          if (py < 0.8) { const wf = 0.5 + 0.5 * smooth(-0.4, 0.8, py); col[i * 3] *= wf; col[i * 3 + 1] *= wf; col[i * 3 + 2] *= wf; }
        }
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geos.push(g);
      return g;
    };
    // säde lohkareen sisältä ulos: palauttaa pinnan pisteen ja tahkon normaalin (konveksi kappale -> yksi osuma)
    const ra = new THREE.Vector3(), rb = new THREE.Vector3(), rc = new THREE.Vector3(), re1 = new THREE.Vector3(), re2 = new THREE.Vector3(), rp = new THREE.Vector3(), rq = new THREE.Vector3(), rt = new THREE.Vector3();
    const castOut = (g, o, d) => {
      const P = g.attributes.position; let tmax = -1, tmin = Infinity, hits = 0, bf = -1;
      for (let f = 0; f < P.count / 3; f++) {
        ra.fromBufferAttribute(P, f * 3); rb.fromBufferAttribute(P, f * 3 + 1); rc.fromBufferAttribute(P, f * 3 + 2);
        re1.subVectors(rb, ra); re2.subVectors(rc, ra); rp.crossVectors(d, re2);
        const det = re1.dot(rp); if (Math.abs(det) < 1e-9) continue;
        rt.subVectors(o, ra); const u = rt.dot(rp) / det; if (u < 0 || u > 1) continue;
        rq.crossVectors(rt, re1); const v = d.dot(rq) / det; if (v < 0 || u + v > 1) continue;
        const t = re2.dot(rq) / det;
        if (t <= 0) continue;
        hits++; if (t < tmin) tmin = t;
        if (t > tmax) { tmax = t; bf = f; }
      }
      if (bf < 0) return null;
      ra.fromBufferAttribute(P, bf * 3); rb.fromBufferAttribute(P, bf * 3 + 1).sub(ra); rc.fromBufferAttribute(P, bf * 3 + 2).sub(ra);
      const n = new THREE.Vector3().crossVectors(rb, rc).normalize();
      if (n.dot(d) < 0) n.negate();
      return { t: tmax, tmin, hits, n };
    };
    const art = [], artC = [], veinC = [];   // kalliomaalaukset: [kulmapisteet, normaali, kuva] ja ehdokkaat
    const grad = (x, z) => {
      const gx = (T.height(x + 1, z) - T.height(x - 1, z)) / 2, gz = (T.height(x, z + 1) - T.height(x, z - 1)) / 2;
      return { gx, gz, ny: 1 / Math.sqrt(1 + gx * gx + gz * gz) };
    };
    const tryStunt = (id, x, z, kind, R, k0) => {
      if (this.removed.has(id) || !inChunk(x, z)) return;
      const h = T.height(x, z);
      if (h < 0.4 || grad(x, z).ny < 0.84) return;
      if (kind < 0.4) {
        const sc = 0.55 + R(k0) * 0.4;
        addItem('suomanty', id, x, z, h - 0.3, [sc, sc], sc * (0.7 + R(k0 + 1) * 0.35), 0, R(k0 + 2) * 6.28, 0, white);
      } else if (kind < 0.7) {
        const sc = 0.3 + R(k0) * 0.16;
        addItem('kuusi', id, x, z, h - 0.3, [sc, sc], sc * (0.85 + R(k0 + 1) * 0.2), 0, R(k0 + 2) * 6.28, 0, white,
          { small: true, tier: 1, hp: Math.max(3, Math.round(TYPES.kuusi.hp * 0.4)) });
      } else addItem('kataja', id, x, z, h - 0.1, [0.8 + R(k0) * 0.5, 0.8 + R(k0) * 0.5], 0.8 + R(k0) * 0.5, 0, R(k0 + 2) * 6.28, 0, white);
    };
    // näytteet ruudukossa (reunus mukana, jotta naapurilohkon jyrkänteen louhikko osuu myös tähän lohkoon)
    const SP = 2.6, M0 = 10;
    for (let gz = Math.floor((z0 - M0) / SP); gz <= Math.floor((z0 + CHUNK + M0) / SP); gz++)
      for (let gx = Math.floor((x0 - M0) / SP); gx <= Math.floor((x0 + CHUNK + M0) / SP); gx++) {
        yield;
        const R = (k) => hash2(gx, gz, seed + 2100 + k);
        const mtn = T.mountainMask(gx * SP, gz * SP) > 0.35;
        if (mtn && ((gx & 1) || (gz & 1))) continue;   // tunturilla harvempi ja isompi lohkareisto
        const sp = mtn ? SP * 2 : SP;
        const x = (gx + 0.15 + R(1) * 0.7) * SP, z = (gz + 0.15 + R(2) * 0.7) * SP;
        const h = T.height(x, z);
        if (h < 0.2 || (h < 1.5 && T.bogMask(x, z) > 0.4)) continue;
        const G = grad(x, z);
        // jyrkkä (yli ~37°): kallioseinä; loivempi jyrkähkö (31–37°): siellä täällä esiin pistävä lohkare
        const steep = G.ny < 0.8, edge = !steep && G.ny < 0.86 && R(3) < 0.3;
        if (!steep && !edge) continue;
        const sl = Math.hypot(G.gx, G.gz), dx = -G.gx / sl, dz = -G.gz / sl;   // alarinteen suunta
        const own = inChunk(x, z);
        if ((own || !meshOnly) && !(mouths.length && Caves.clear(mouths, x, z, 1.1))) {
          const key = gx * 7919 + gz * 131 + seed;
          // kokoluokka: pieni (35 %), tavallinen, iso monoliitti (15 %); mittasuhteet vaihtelevat lohkareittain
          // Koko sidotaan maaston todelliseen korkeuseroon (rinteen yläpuoli - alapuoli 4 m päässä): matala rantapenger
          // saa vain pieniä lohkareita, eikä yksinäinen jättiseinä nouse keskelle tasaista maata (v0.89).
          const relief = Math.max(0, T.height(x - dx * 4, z - dz * 4) - T.height(x + dx * 4, z + dz * 4));
          const cr = R(40);
          let size = cr < 0.35 ? 0.45 + R(41) * 0.35 : cr < 0.85 ? 0.85 + R(41) * 0.4 : 1.5 + R(41) * 1.1;
          if (relief < 3) size = Math.min(size, 0.5 + relief * 0.28);
          const hr = Math.min(mtn ? 9 : 7, relief * 1.1 + 0.6, Math.max(edge ? 0.6 : 0.9, (sp * sl * (1.2 + R(5) * 0.7) + 0.7) * size * (0.7 + R(43) * 0.6)));
          const bw = Math.min(hr * 2.2 + 0.8, sp * (edge ? 0.8 + R(4) * 0.5 : 1.3 + R(4) * 0.9) * size * (0.7 + R(42) * 0.7));
          const dep = ((edge ? 1.6 : 2.2) + R(6) * 1.4) * Math.max(0.7, size);
          const ccx = x - dx * dep * 0.3, ccz = z - dz * dep * 0.3, yc = h + hr * (edge ? -0.05 : 0.1);
          tc.set(GRANITE[Math.floor(R(7) * GRANITE.length)]);
          const yaw = Math.atan2(dx, dz) + (R(8) - 0.5) * (cr < 0.35 ? 1.6 : 0.4);   // pienet lohkareet missä asennossa vain
          const fr = size > 1.4 ? 0.28 + R(44) * 0.72 : R(44), brx = -0.05 + (R(10) - 0.5) * 0.3, brz = (R(11) - 0.5) * 0.3;   // isot monoliitit kantikkaita tai laattoja
          // törmäysmuoto aina kevyestä mallista, jotta se on sama lähellä ja kaukana
          e.set(brx, yaw, brz, 'YXZ');
          const sol = makeSolid(pick(fr, R(9), pools.lo), m4.compose(p3.set(ccx, yc, ccz), q.setFromEuler(e), s3.set(bw, hr, dep)));
          block.push(sol);
          if (own) {
          cols.push(sol);
          const bg = addBlock(pick(fr, R(9), lo ? pools.lo : (hr > 3 || bw > 4.2) ? pools.big : pools.hi), ccx, yc, ccz, bw, hr, dep, yaw, brx, brz, tc.multiplyScalar(0.92 + R(12) * 0.1).getHex(), key);
          // harvinainen punamultainen kalliomaalaus pystyhkölle seinälle (pääsiäismuna), useimmiten veden äärellä
          // kuten oikeat kalliomaalaukset; paikka ratkaistaan vasta kun kaikki lohkareet ovat valmiina (ks. alla)
          let tgc = null;
          const tgOf = () => tgc ||= lo ? bg : xform(pick(fr, R(9), pools.lo), ccx, yc, ccz, bw, hr, dep, yaw, brx, brz);
          if (steep && hr > 1.2 && bw > 1.3 && R(60) < (h < 3.5 ? 0.1 : 0.03)) {
            artC.push({ bg, tg: tgOf(), o: new THREE.Vector3(ccx, yc + hr * 0.05, ccz), d: new THREE.Vector3(dx, 0, dz), sz: Math.min(2, 0.8 + hr * 0.35), k: Math.floor(R(61) * 8) });
          }
          // kvartsisuoni seinän juureen ulottuvalle korkeudelle (paikka ratkaistaan alla, kuten kalliomaalauksissa)
          const qid = 'KQ' + gx + ':' + gz;
          if (!meshOnly && steep && hr > 1.0 && bw > 1.2 && R(70) < 0.2 && !this.removed.has(qid)) {
            const lahi = pick(fr, R(9), (hr > 3 || bw > 4.2) ? pools.big : pools.hi);
            veinC.push({ id: qid, bg, tg: tgOf(), lahi: () => xform(lahi, ccx, yc, ccz, bw, hr, dep, yaw, brx, brz), x: ccx, z: ccz, yc, hr, dep, d: new THREE.Vector3(dx, 0, dz), a: R(71), s1: R(72), s2: R(73) });
          }
          // kallion raosta kasvava kitumänty tai koivu lohkareen päällä
          if (steep && size > 0.6 && R(50) < 0.16) {
            const id = 'KP' + gx + ':' + gz;
            if (!meshOnly && !this.removed.has(id)) onRock.push(() => {
              const tx = ccx - dx * (dep * 0.15), tz = ccz - dz * (dep * 0.15), c = column(sol, tx, tz), ty = c ? c.h : 0;
              if (!c || c.slope > 0.8 || T.height(tx, tz) > ty - 0.1 || block.some((S) => S !== sol && (column(S, tx, tz, 0.15)?.h ?? -Infinity) > ty - 0.05)) return;   // vain avoimelle, loivalle päälle
              const t = R(51) < 0.55 ? 'suomanty' : R(51) < 0.8 ? 'koivu' : 'ohutkoivu';
              const sc = t === 'suomanty' ? 0.55 + R(52) * 0.45 : t === 'koivu' ? 0.3 + R(52) * 0.14 : 0.35 + R(52) * 0.22;
              const sy = sc * (t === 'suomanty' ? 0.65 + R(53) * 0.35 : 0.8 + R(53) * 0.25);
              addItem(t, id, tx, tz, ty - 0.25, [sc, sc], sy, (R(54) - 0.5) * 0.25, R(55) * 6.28, (R(56) - 0.5) * 0.25, white,
                t === 'koivu' ? { y: ty, small: true, tier: 1, hp: Math.max(3, Math.round(TYPES.koivu.hp * 0.4)), onRock: true } : { y: ty, onRock: true });
            });
          }
          // reunalle kitukasvuinen puu, rinteen yläpuolelle
          if (steep && R(13) < 0.05) tryStunt('KT' + gx + ':' + gz, x - dx * (dep + 1.5), z - dz * (dep + 1.5), R(14), R, 15);
          }
        }
        if (!steep) continue;
        // louhikko alarinteeseen: lohkareita, irtokiviä, sammalmättäitä ja harvoin siirtolohkare
        const nT = R(20) < 0.45 ? 1 + Math.floor(R(21) * 2) : 0;
        for (let k = 0; k < nT + 2; k++) {
          const r = (t) => hash2(gx * 13 + k, gz, seed + 2200 + t);
          const isRock = k < nT, dd = (isRock ? 1.5 : 1) + r(1) * (isRock ? 6 : 8), lat = (r(2) - 0.5) * sp * 1.5;
          const tx = x + dx * dd - dz * lat, tz = z + dz * dd + dx * lat;
          const here = inChunk(tx, tz);
          if (!here && (!isRock || meshOnly || tx < x0 - 4 || tz < z0 - 4 || tx > x0 + CHUNK + 4 || tz > z0 + CHUNK + 4)) continue;
          const th = T.height(tx, tz);
          if (th < -0.6 || th > h - 0.3) continue;
          if (isRock) {
            const id = 'K' + gx + ':' + gz + ':' + k;
            if (this.removed.has(id)) continue;
            const huge = r(3) < 0.04;
            const s = huge ? 1.8 + r(4) * 1.4 : 0.3 + r(4) ** 1.8 * 1.6;
            const v = 1 + Math.floor(r(9) * 4), t = 0.88 + r(10) * 0.2;
            addItem('lohkare' + (v > 1 ? v : ''), id, tx, tz, th - s * 0.22, [s * (0.7 + r(5) * 0.7), s * (0.7 + r(6) * 0.7)], s * (0.55 + r(7) * 0.7),
              (r(11) - 0.5) * 0.5, r(8) * 6.28, (r(12) - 0.5) * 0.5, new THREE.Color(t * 1.02, t * 0.98, t * 0.95), { s, sy: s * 0.75 }, here);
          } else if (r(3) < 0.55) {
            const id = 'KI' + gx + ':' + gz + ':' + k;
            if (this.removed.has(id) || th < -0.3) continue;
            const s = 0.12 + r(4) ** 2 * 0.22;
            addItem('irtokivi', id, tx, tz, th - s * 0.15, [s * (0.9 + r(5) * 0.5), s], s * (0.7 + r(6) * 0.5), (r(7) - 0.5) * 0.8, r(8) * 6.28, (r(9) - 0.5) * 0.8, white);
          } else if (r(3) < 0.7 && th > 0.4) {
            const id = 'KM' + gx + ':' + gz + ':' + k;
            if (this.removed.has(id)) continue;
            const sc = 0.8 + r(4) * 0.7;
            addItem('matas', id, tx, tz, th - 0.05, [sc, sc], sc * 0.8, 0, r(5) * 6.28, 0, white);
          }
        }
        if (R(30) < 0.012) {
          const id = 'KS' + gx + ':' + gz, dd = 4 + R(31) * 6, tx = x + dx * dd, tz = z + dz * dd;
          if (inChunk(tx, tz) && !this.removed.has(id)) {
            const th = T.height(tx, tz);
            if (th > 0.2 && th < h - 0.5) {
              const s = 1.4 + R(32) * 1.5, sy = s * (0.75 + R(33) * 0.3), t = 0.85 + R(34) * 0.2;
              addItem('kivi', id, tx, tz, th - s * 0.25, [s, s * (0.85 + R(35) * 0.3)], sy, 0, R(36) * 6.28, 0, new THREE.Color(t, t, t * 0.98), { s, sy });
            }
          }
        }
      }
    for (const f of onRock) f();
    if (!meshOnly) this.block = block;
    if (!geos.length) return null;
    yield;
    const mesh = new THREE.Mesh(mergeGeometries(geos), this.mats.cliffRock);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.cols = cols; mesh.userData.lo = lo;
    // Kalliomaalausten paikat. Testit tehdään kevyellä muodolla (tg), jotta tulos on sama lähellä ja kaukana:
    // pinnan on oltava pystyhkö ja tasainen kuvan kokoisella alalla, edessä ei maata, eikä kuva saa jäädä
    // limittäisen naapurilohkareen sisään tai aivan sen taakse. Jos keskikohta ei käy, kokeillaan sivummalta ja pienempänä.
    const VAR = [[0, 0, 1], [0.3, 0, 0.8], [-0.3, 0, 0.8], [0, 0.25, 0.75], [0, -0.2, 0.75], [0.3, 0.2, 0.6], [-0.3, 0.2, 0.6], [0.35, -0.15, 0.6], [-0.35, -0.15, 0.6]];
    const inOther = (own, p, n) => geos.some((g) => {
      if (g === own) return false;
      g.boundingSphere || g.computeBoundingSphere();
      if (g.boundingSphere.center.distanceTo(p) > g.boundingSphere.radius) return false;
      const h = castOut(g, p, n);
      return h && (h.hits % 2 === 1 || h.tmin < 0.8);   // sisällä tai aivan edessä
    });
    for (const C of artC) {
      const hit = castOut(C.tg, C.o, C.d);
      if (!hit || Math.abs(hit.n.y) > 0.35) continue;
      const n = hit.n, pt = C.o.clone().addScaledVector(C.d, hit.t);
      const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), n).normalize(), up2 = new THREE.Vector3().crossVectors(n, side);
      for (const [ox, oy, sc] of VAR) {
        const sz = C.sz * sc, pc = pt.clone().addScaledVector(side, ox * C.sz).addScaledVector(up2, oy * C.sz);
        if (T.height(pc.x + n.x * 0.6, pc.z + n.z * 0.6) > pc.y - sz * 0.6) continue;
        const at = (a, b) => pc.clone().addScaledVector(side, a * sz * 0.5).addScaledVector(up2, b * sz * 0.5).addScaledVector(n, -0.6);
        const ok = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].every(([a, b]) => {
          const h2 = castOut(C.tg, at(a, b), n);   // takaa ulos -> pinta tämän kohdan kohdalla
          if (!h2 || Math.abs(h2.t - 0.6) > 0.15 + sz * 0.12) return false;
          return !inOther(C.bg, at(a, b).addScaledVector(n, h2.t + 0.03), n);
        });
        if (!ok) continue;
        // 9×9 ruudukko, jonka jokainen piste painetaan varsinaiseen (karheaan) pintaan 5 cm irti
        const N = 8, cs = [];
        for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
          const c = at(i / N * 2 - 1, j / N * 2 - 1), h3 = castOut(C.bg, c, n);
          cs.push(c.addScaledVector(n, (h3 ? h3.t : 0.6) + 0.05));
        }
        art.push([cs, n, C.k]);
        break;
      }
    }
    // Kvartsisuonet: pinnalle 0,35–1,9 m maasta (lyöntikorkeus), juonen kumpikin pää kiinni pinnassa eikä
    // naapurilohkareen sisällä. Juoni kulkee vinosti (±46°), kuten raoissa kulkevat kvartsijuonet.
    const ve = new THREE.Euler(), vm = new THREE.Matrix4(), V3 = THREE.Vector3;
    for (const C of veinC) {
      const gy = T.height(C.x + C.d.x * (C.dep * 0.5 + 0.8), C.z + C.d.z * (C.dep * 0.5 + 0.8));
      for (const oy of [1.0, 0.7, 1.35]) {
        const y = gy + oy;
        if (Math.abs(y - C.yc) > C.hr * 0.45) continue;
        const o = new V3(C.x, y, C.z), hit = castOut(C.tg, o, C.d);
        if (!hit || Math.abs(hit.n.y) > 0.5) continue;
        const n = hit.n, pt = o.addScaledVector(C.d, hit.t), above = pt.y - T.height(pt.x + n.x * 0.8, pt.z + n.z * 0.8);
        if (above < 0.35 || above > 1.9) continue;
        const side = new V3().crossVectors(new V3(0, 1, 0), n).normalize(), up2 = new V3().crossVectors(n, side);
        const ang = (C.a - 0.5) * 1.6, vd = side.clone().multiplyScalar(Math.cos(ang)).addScaledVector(up2, Math.sin(ang));
        const ok = [-0.75, 0, 0.75].every((k) => {
          const q = pt.clone().addScaledVector(vd, k).addScaledVector(n, -0.6), h2 = castOut(C.tg, q, n);
          return h2 && Math.abs(h2.t - 0.6) < 0.25 && !inOther(C.bg, q.addScaledVector(n, h2.t + 0.03), n);
        });
        if (!ok) continue;
        // Lähellä kallio on kuhmuraisempi kuin sijoitukseen käytetty kevyt muoto: juoni nostetaan ja käännetään sen pintaan, ettei se huku
        const G = C.lahi(), pinta = (k) => { const h = castOut(G, pt.clone().addScaledVector(vd, k).addScaledVector(n, -0.8), n); return h ? h.t - 0.8 : 0; };
        const A = [-0.75, -0.4, 0, 0.4, 0.75].map(pinta), kalt = Math.max(-0.3, Math.min(0.3, (A[3] + A[4] - A[0] - A[1]) / 2.3)); G.dispose();
        pt.addScaledVector(n, Math.max(...A.map((a, i) => a - kalt * [-0.75, -0.4, 0, 0.4, 0.75][i])) - 0.02);
        vd.addScaledVector(n, kalt).normalize(); n.crossVectors(vd, new V3().crossVectors(n, vd).normalize()).normalize();
        vm.makeBasis(vd, new V3().crossVectors(n, vd), n);
        ve.setFromRotationMatrix(vm, 'XYZ');
        const c = pt.addScaledVector(n, -0.03), L = 0.85 + C.s1 * 0.4, W = 0.9 + C.s2 * 0.6;
        addItem('kvartsisuoni', C.id, c.x, c.z, c.y, [L, 1], W, ve.x, ve.y, ve.z, this.cracked.has(C.id) ? CRACKED : white, { y: c.y, pass: true, nx: n.x, nz: n.z });
        break;
      }
    }
    if (art.length) {
      const pos = [], uvs = [], nor = [];
      for (const [cs, n, k] of art) {
        const u0 = (k % 4) / 4, v0 = 1 - (Math.floor(k / 4) + 1) / 2, N = 8;
        const V = (i, j) => { const c = cs[j * (N + 1) + i]; pos.push(c.x, c.y, c.z); uvs.push(u0 + i / N * 0.25, v0 + j / N * 0.5); nor.push(n.x, n.y, n.z); };
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { V(i, j); V(i + 1, j); V(i + 1, j + 1); V(i, j); V(i + 1, j + 1); V(i, j + 1); }
      }
      const ag = new THREE.BufferGeometry();
      ag.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      ag.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      ag.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      this.rockArtMat ||= new THREE.MeshLambertMaterial({ map: rockArtTexture(), transparent: true, opacity: 0.95, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const am = new THREE.Mesh(ag, this.rockArtMat);
      am.receiveShadow = true; am.renderOrder = 1;
      mesh.add(am); mesh.userData.art = art.length;
      mesh.userData.artPos = art.map(([cs, n]) => ({ p: cs[(cs.length - 1) / 2], n }));   // keskipisteet (saavutus)
    }
    this.scene.add(mesh);
    return mesh;
  }

  disposeChunk(ch) {
    this.scene.remove(ch.mesh);
    ch.mesh.geometry.dispose();
    for (const im of ch.inst) { this.scene.remove(im); im.dispose(); }
    if (ch.cliff) { this.scene.remove(ch.cliff); ch.cliff.traverse((o) => o.geometry && o.geometry.dispose()); }
  }

  dispose() {
    this.finishJob();
    this.caves.dispose();
    for (const ch of this.chunks.values()) this.disposeChunk(ch);
    this.chunks.clear();
  }

  // ---------- Kyselyt ----------
  nearbyItems(x, z, r) {
    const out = [];
    if (this.caves.inside) return out;   // maan päällä olevat puut ja kivet eivät ole luolassa
    const c0x = Math.floor((x - r - 2) / CHUNK), c1x = Math.floor((x + r + 2) / CHUNK);
    const c0z = Math.floor((z - r - 2) / CHUNK), c1z = Math.floor((z + r + 2) / CHUNK);
    for (let cz = c0z; cz <= c1z; cz++) for (let cx = c0x; cx <= c1x; cx++) {
      const ch = this.chunks.get(this.key(cx, cz));
      if (!ch) continue;
      for (const it of ch.items) {
        if (!it.alive) continue;
        const dx = it.x - x, dz = it.z - z, rr = r + (it.qr ?? it.r);   // qr: maapuun koko pituus haussa
        if (dx * dx + dz * dz < rr * rr) out.push(it);
      }
    }
    if (this.lisat) for (const it of this.lisat) if (it.alive) { const dx = it.x - x, dz = it.z - z, rr = r + (it.qr ?? it.r); if (dx * dx + dz * dz < rr * rr) out.push(it); }   // kaadetut rungot ja kannot
    for (const s of this.seitas) {
      const dx = s.x - x, dz = s.z - z, rr = r + s.r;
      if (dx * dx + dz * dz < rr * rr) out.push(s);
    }
    return out;
  }

  // Kiven pinnan korkeus pisteessä (x, z): makeRock on litistetty ikosaedri (säde 1, korkeus 0,3 + 0,7),
  // upotettu 0,15 m maahan ja skaalattu (s, sy). Pinta on kupoli: reunalla matala, keskellä korkein.
  // Jalan säteen verran armoa, jotta reunalle voi astua. Palauttaa -Infinity kiven ulkopuolella.
  rockSurface(it, x, z, foot = 0.25) {
    const R = it.s, d = Math.max(0, Math.hypot(x - it.x, z - it.z) - foot);
    if (d >= R) return -Infinity;
    const u = d / R;
    return it.y - 0.15 + it.sy * (0.3 + 0.7 * Math.sqrt(1 - u * u));
  }

  // Kiinteän esineen pinta pisteessä (x, z): kivi on kupoli, kanto pystylieriö ja maapuu makaava kapseli.
  // Palauttaa { h: pinnan korkeus, nx/nz: vaakasuora ulospäin osoittava suunta, slope: kaltevuus, low: korkeus
  // maasta, out: etäisyys keskilinjasta, jolla ollaan varmasti ulkona } tai null, jos piste ei osu esineeseen.
  // Jalan säteen (foot) verran armoa, jotta reunalle voi astua.
  solidOf(it) { if (!it.sol) { it.sol = makeSolid(this.geos[TYPES[it.type].geo], it.m); it.r = Math.min(it.r, it.sol.r); } return it.sol; }
  solidHit(S, c, x, y, z, foot, low) {
    const h = c.h, bot = c.b, slope = c.slope, e = pushOut(S, x, Math.max(bot + 0.05, Math.min(h - 0.05, y)), z, foot);
    return { h, bot, slope, low, nx: e ? e.nx : 0, nz: e ? e.nz : 0, l: 0, out: e ? e.k : 0 };
  }

  // Pelaajan lähellä olevat seinälohkareet (jyrkänteet)
  crags(x, z, r) {
    const out = [];
    if (this.caves.inside) return out;
    const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cs = this.chunks.get(this.key(cx + i, cz + j))?.cliff?.userData.cols;
      if (cs) for (const S of cs) { const dx = x - S.x, dz = z - S.z, R = S.rad + r; if (dx * dx + dz * dz < R * R) out.push(S); }
    }
    return out;
  }
  inCrag(x, y, z) { return this.crags(x, z, 0).some((S) => inside(S, x, y, z)); }

  solidAt(it, x, z, foot = 0.25, y) {
    if (it.m) {   // kivi: oikea muoto mallista (kivet.js)
      const S = this.solidOf(it), c = column(S, x, z, foot);
      return c && this.solidHit(S, c, x, y ?? c.h - 0.2, z, foot, S.top - it.y);
    }
    if (it.s) {
      const h = this.rockSurface(it, x, z, foot);
      if (h === -Infinity) return null;
      const dx = x - it.x, dz = z - it.z, l = Math.hypot(dx, dz) || 1e-6;
      const u = Math.min(0.999, Math.max(0, l - foot) / it.s);
      return { h, nx: dx / l, nz: dz / l, l, slope: 0.7 * it.sy * u / (it.s * Math.sqrt(1 - u * u)), low: it.sy - 0.15, out: it.s + foot + 0.05 };
    }
    if (it.cyl) {
      const dx = x - it.x, dz = z - it.z, l = Math.hypot(dx, dz) || 1e-6;
      if (l - foot >= it.cyl.R) return null;
      return { h: it.cyl.top, nx: dx / l, nz: dz / l, l, slope: 0, low: it.cyl.top - it.y, out: it.cyl.R + foot + 0.05, flat: true };
    }
    if (it.log) {
      const L = it.log, ex = L.bx - L.ax, ez = L.bz - L.az, l2 = ex * ex + ez * ez || 1;
      const t = Math.max(0, Math.min(1, ((x - L.ax) * ex + (z - L.az) * ez) / l2));
      const cx = L.ax + ex * t, cz = L.az + ez * t, dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1e-6;
      const R = L.rad * (1 - t * L.taper), d = Math.max(0, l - foot);
      if (d >= R) return null;
      const u = Math.min(0.999, d / R), cy = L.ay + (L.by - L.ay) * t;
      return { h: cy + R * Math.sqrt(1 - u * u), nx: dx / l, nz: dz / l, l, slope: u / Math.sqrt(1 - u * u), low: 9, out: R + foot + 0.05, log: true };
    }
    return null;
  }

  // Kiinteät esineet pelaajan kohdalla: korkein pinta, jonka päälle jalat ylettyvät (top), ja tieto, onko jokin
  // esine seinänä (jalat pinnan alapuolella liian jyrkässä tai korkeassa kohdassa).
  // Askel ruutujen välillä on aina pieni, joten pelkkä korkeusraja päästäisi kävelemään minkä tahansa kiven yli.
  // Siksi päälle astutaan vain loivassa kohdassa (kaltevuus < step.slope) tai matalalle kivelle (koko korkeus < step.small).
  // Kanto on pystyseinä: päälle pääsee hyppäämällä, tai astumalla, jos se on alle 0,2 m jalkojen yläpuolella.
  // Maapuun kylki on seinä; yli hypätään tai sen päälle noustaan.
  rocksAt(x, z, feetY, step) {
    let top = -Infinity, wall = null, alla = null;
    for (const it of this.nearbyItems(x, z, 0.4)) {
      if (!it.s && !it.cyl && !it.log) continue;
      const S = this.solidAt(it, x, z, 0.25, feetY + 0.2);
      if (S) test(S, it);
    }
    for (const C of this.crags(x, z, 0.4)) {
      const c = column(C, x, z, 0.25);
      if (c) test(this.solidHit(C, c, x, feetY + 0.2, z, 0.25, 9), C);
    }
    return { top, wall, alla };
    function test(S, it) {
      if (S.bot > feetY + 0.3) return;   // ulkoneva kylki pään yläpuolella: vartalon törmäys hoitaa (resolveCollisions)
      const h = S.h;
      let ok = feetY >= h - 0.03;                                      // jalat pinnan tasalla tai yläpuolella (hyppy, alas)
      if (!ok && feetY >= h - step.up) ok = S.flat ? feetY >= h - STUMP.step : S.slope < step.slope || S.low < step.small;
      if (ok) { if (h > top) { top = h; alla = it; } }
      else if (!wall || h > wall.h) wall = { it, h, nx: S.nx, nz: S.nz, l: S.l, out: S.out };
    }
  }

  // Etäisyys esineeseen vaakatasossa (maapuulle etäisyys rungon keskilinjaan)
  itemDist(it, x, z) {
    if (!it.log) return Math.hypot(it.x - x, it.z - z);
    const L = it.log, ex = L.bx - L.ax, ez = L.bz - L.az, l2 = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((x - L.ax) * ex + (z - L.az) * ez) / l2));
    return Math.hypot(L.ax + ex * t - x, L.az + ez * t - z);
  }

  resolveCollisions(pos, radius) {
    if (this.caves.inside) return;
    // jyrkänteiden lohkareet: vartalo (lantio ja rinta) ei mahdu kiven sisään. Päällä seisominen hoituu rocksAt-pinnoista.
    const near = this.crags(pos.x, pos.z, radius);
    for (let n = 0, hit = near.length > 0; hit && n < 3; n++) {
      hit = false;
      for (const S of near) for (const y of BODY) {
        const e = pushOut(S, pos.x, pos.y + y, pos.z, Math.min(radius, 0.35));
        if (e) { pos.x += e.nx * (e.k + 0.001); pos.z += e.nz * (e.k + 0.001); hit = true; }
      }
    }
    for (const it of this.nearbyItems(pos.x, pos.z, radius)) {
      if (!it.r || it.pass || it.s || it.cyl || it.log) continue;   // kivet, kannot ja maapuut käsitellään pelaajan liikkeessä (pinnat)
      const dx = pos.x - it.x, dz = pos.z - it.z;
      const d = Math.hypot(dx, dz), min = radius + it.r;
      if (d < min && d > 1e-4) {
        pos.x = it.x + dx / d * min;
        pos.z = it.z + dz / d * min;
      }
    }
  }

  removeItem(it) {
    it.alive = false;
    if (UUSIUTUU.has(it.type)) it.mesh.getMatrixAt(it.index, it.paikka = new THREE.Matrix4());
    it.mesh.setMatrixAt(it.index, ZERO);
    it.mesh.instanceMatrix.needsUpdate = true;
    this.removed.add(it.id);
    if (UUSIUTUU.has(it.type)) this.muista(it.id, it.x, it.z, it);
  }
  muista(id, x, z, it = null, marja = false) { if (!this.poimitut.has(id)) this.poimitut.set(id, { x, z, t: this.aika, it, marja }); }
  // Poimitut risut ja kivet palaavat paikoilleen, kun aikaa on kulunut ja pelaaja on muualla. Pelaajan rakentamalle alueelle ei synny mitään:
  // paikka odottaa, ja jos rakennus joskus puretaan, se täyttyy taas.
  uusiudu(px, pz) {
    for (const [id, q] of this.poimitut) {
      if (this.aika - q.t < (q.marja ? MARJA_AIKA : UUSI_AIKA) * (1 + 0.5 * hash2(Math.round(q.x * 7), Math.round(q.z * 7), this.seed + 71))) continue;
      if (q.marja) {   // marjat kypsyvät myös talon vieressä, kunhan pelaaja ei seiso puskan luona
        if (Math.hypot(q.x - px, q.z - pz) < 8) continue;
        this.poimitut.delete(id); this.removed.delete(id);
        const it = q.it; if (it?.marja) { it.tyhja = false; it.marja.mesh.setMatrixAt(it.marja.i, it.marja.m); it.marja.mesh.instanceMatrix.needsUpdate = true; }
        continue;
      }
      if (Math.hypot(q.x - px, q.z - pz) < UUSI_PELAAJA || this.rakennettu?.(q.x, q.z, UUSI_RAKENNUS) || this.maasto.lue(q.x, q.z, 1) > 0.3) continue;
      this.poimitut.delete(id); this.removed.delete(id);
      const it = q.it, ch = it && this.chunks.get(this.key(Math.floor(it.x / CHUNK), Math.floor(it.z / CHUNK)));
      if (ch?.items.includes(it) && it.paikka) { it.alive = true; it.mesh.setMatrixAt(it.index, it.paikka); it.mesh.instanceMatrix.needsUpdate = true; }   // lohko on yhä ladattuna
    }
  }
}
