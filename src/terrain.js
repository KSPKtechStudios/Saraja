// Sarajan saaren korkeus- ja biomifunktiot (puhdasta laskentaa, ei Three.js:ää).
import { makeRng, createNoise2D } from './noise.js';

export const WORLD_RADIUS = 6000;   // 12 km halkaisija (Valheimin tapaan tutkittava)
export const WATER_LEVEL = 0;
export const BIOME = { RANTA: 0, NIITTY: 1, HAVU: 2, SUO: 3, TUNTURI: 4, MERI: 5, AARNI: 6, JARVI: 7, LEHTO: 8, VAARA: 9 };   // TUNTURI vain vanhoissa maailmoissa (terrain1.js), uusissa VAARA (ohje 293)
export const BIOME_NAMES = ['Ranta', 'Niitty', 'Havumetsä', 'Suo', 'Tunturi', 'Meri', 'Aarnimetsä', 'Järvi', 'Koivulehto', 'Vaara'];

// Biomien järjestys (ohje 292): avoimesta villiin NIITTY + LEHTO -> HAVU + SUO + VAARA -> AARNI. Hidas kohina ("villeys")
// päättää vyöhykkeen, joten aarnimetsän ja niityn väliin jää aina havumetsää. Vettä voi olla missä vain: lehto viihtyy
// niittyjen vesien rannoilla ja suo havumetsän vesien rannoilla. Aloituspisteen ympärillä on aina niittyä.
const REGION = 340;   // biomisolujen väli (vanha 460): tyypillinen biomi ~200-350 m (kävellen 1-2 min)
const LAKE = 420;     // isojen järvien mitta
const SAFE = 210;     // aloitusniityn säde (m)
const NEAR_FOREST = 780;   // tätä lähempänä aloitusta ei ole aarnimetsää (soita ei alle 600 m, vaaroja ei alle 480 m)

// pehmeä minimi (polynominen), k = pyöristyksen leveys
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const lerp = (a, b, t) => a + (b - a) * t;

export class Terrain {
  constructor(seed) {
    const r = makeRng(seed);
    this.nBase = createNoise2D(r);
    this.nMoist = createNoise2D(r);
    this.nMnt = createNoise2D(r);
    this.nRidge = createNoise2D(r);
    this.nDetail = createNoise2D(r);
    this.nForest = createNoise2D(r); // lisätty viimeisenä, jotta vanhat maailmat pysyvät samoina
    this.nBog = createNoise2D(r);    // suon muoto (mättäät, lammet, saarekkeet)
    this.nWarp = createNoise2D(r);   // biomirajojen mutkittelu
    this.nPocket = createNoise2D(r); // pienet suolaikut muiden biomien sisällä
    this.nLake = createNoise2D(r);   // järvet ja lammet
    this.nRiver = createNoise2D(r);  // joet
    this.nWild = createNoise2D(r);   // villeys: avoin maa -> havumetsä -> aarnimetsä
    this.nEdge = createNoise2D(r);   // vaarojen reunat: jyrkkä seinämä vai loiva rinne
    this.raws = new Map(); this.bmemo = { x: NaN, z: NaN, h: 0 };
    this.seed = seed | 0;
    this.rmemo = { x: NaN, z: NaN, c: 0, on: 0, d: 1e9, hw: 0 };
    this.cells = new Map(); this.solut25 = new Map(); this.dd = new Float64Array(25); this.lci = this.lcj = NaN;
    this.memo = { x: NaN, z: NaN, r: null };
  }

  fbm(n, x, z, oct, f) {
    let a = 1, s = 0, t = 0;
    for (let i = 0; i < oct; i++) { s += a * n(x * f, z * f); t += a; a *= 0.5; f *= 2; }
    return s / t;
  }

  // ---------- Biomialueet (Voronoi-solut, mutkittelevat rajat) ----------
  hash(i, j, k) {
    let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483647) + Math.imul(this.seed, 144665)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  // Villeys: < -0,19 avoin maa (niitty, lehto), > 0,09 aarnimetsä, väliin jää havumetsä soineen. Kauempana villimpää.
  wild(x, z) {
    const d = Math.hypot(x, z);
    return this.nWild(x * 0.00072, z * 0.00072) * 0.8 + this.nWild(x * 0.0019 + 40, z * 0.0019 - 70) * 0.3
      + 0.12 * (d / WORLD_RADIUS) - 0.6 * (1 - smooth(250, 800, d));
  }
  // Solun oma arvonta ilman naapureita
  raw(i, j) {
    const key = i * 100003 + j;
    let c = this.raws.get(key);
    if (c) return c;
    const x = (i + 0.08 + 0.84 * this.hash(i, j, 1)) * REGION, z = (j + 0.08 + 0.84 * this.hash(i, j, 2)) * REGION;
    const d = Math.hypot(x, z), w = this.wild(x, z), r = this.hash(i, j, 3);
    let biome;
    if (d < REGION * 0.95) biome = BIOME.NIITTY;
    else if (w < -0.19) biome = r < 0.4 ? BIOME.LEHTO : BIOME.NIITTY;
    else if (d > 480 && this.hash(i, j, 7) < 0.24) biome = BIOME.VAARA;
    else if (w > 0.09) biome = BIOME.AARNI;
    else biome = r < 0.66 ? BIOME.SUO : BIOME.HAVU;
    const lake = d > REGION * 0.95 && biome !== BIOME.VAARA && this.hash(i, j, 5) < 0.075;   // vesistöjä missä vain
    if (lake && biome === BIOME.NIITTY) biome = BIOME.LEHTO;                                   // lehto viihtyy veden äärellä
    c = { x, z, d, biome, lake, open: biome === BIOME.NIITTY || biome === BIOME.LEHTO };
    this.raws.set(key, c);
    return c;
  }
  cell(i, j) {
    const key = i * 100003 + j;
    let c = this.cells.get(key);
    if (c) return c;
    const q = this.raw(i, j), { x, z, d } = q;
    let biome = q.biome;
    if (!q.open && biome !== BIOME.HAVU) {
      // naapurisääntö: aarnimetsä ei kosketa niittyä tai lehtoa, vaan väliin jää havumetsää; suo ja vaara koskettavat harvoin
      const wildest = biome === BIOME.AARNI, hill = biome === BIOME.VAARA;
      let gap = 1e9;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const o = this.raw(i + a, j + b); if (o.open) gap = Math.min(gap, Math.hypot(o.x - x, o.z - z)); }
      // kaksi vaaraa ei kasva yhteen isoksi vuoreksi
      if (hill) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if ((a || b) && this.raw(i + a, j + b).biome === BIOME.VAARA && this.hash(i + a, j + b, 7) < this.hash(i, j, 7)) gap = 0;
      if (hill ? gap < REGION * 0.95 : wildest ? gap < REGION * 1.55 || d < NEAR_FOREST : (gap < REGION * 1.15 && this.hash(i, j, 6) < 0.7) || d < 600) biome = BIOME.HAVU;
    }
    // Solun paino (painotettu Voronoi): iso paino -> laaja biomi, pieni -> pieni. Aloitusniityn vieressä ei jättinaapureita.
    let wgt = (Math.pow(this.hash(i, j, 4), 2) * 0.4 - 0.12) * REGION;
    if (d < REGION * 0.95) wgt = REGION * 0.15; else if (d < REGION * 2 || biome === BIOME.VAARA) wgt = Math.min(wgt, 0);   // vaarat ovat pieniä
    c = { x, z, biome, lake: q.lake, i, j, wgt };
    this.cells.set(key, c);
    return c;
  }
  // 25 lähintä solua valmiina listana: tämä on maailman luonnin kuumin kohta (tuhansia kutsuja joka lohkossa)
  lahisolut(ci, cj) {
    if (this.lci === ci && this.lcj === cj) return this.lsolut;
    const key = ci * 100003 + cj; let L = this.solut25.get(key);
    if (!L) { L = []; for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) L.push(this.cell(ci + di, cj + dj)); this.solut25.set(key, L); }
    this.lci = ci; this.lcj = cj; return (this.lsolut = L);
  }
  regions(x, z) {
    const m = this.memo;
    if (m.x === x && m.z === z) return m.r;
    const wx = x + this.nWarp(x * 0.002, z * 0.002) * 85 + this.nWarp(x * 0.007 + 50, z * 0.007) * 22;
    const wz = z + this.nWarp(x * 0.002 + 91, z * 0.002 - 37) * 85 + this.nWarp(x * 0.007 - 20, z * 0.007 + 60) * 22;
    const ci = Math.floor(wx / REGION), cj = Math.floor(wz / REGION);
    // Kaikki lähisolut painotetaan jatkuvasti (lähin = 1, muut putoavat nollaan 110 m matkalla): kahden lähimmän
    // sekoitus hyppäisi kolmen solun risteyksissä ja tekisi maastoon portaita.
    const near = this.lahisolut(ci, cj), D = this.dd;
    let a = null, da = 1e9, op = 1e9, dv = 1e9, dn = 1e9;
    for (let k = 0; k < 25; k++) {
      const c = near[k], ex = wx - c.x, ez = wz - c.z, dd = Math.sqrt(ex * ex + ez * ez) - c.wgt;
      D[k] = dd;
      if (dd < op && (c.biome === BIOME.NIITTY || c.biome === BIOME.LEHTO)) op = dd;
      if (c.biome === BIOME.VAARA) { if (dd < dv) dv = dd; } else if (dd < dn) dn = dd;
      if (dd < da) { a = c; da = dd; }
    }
    const list = []; let tot = 0;
    for (let k = 0; k < 25; k++) if (D[k] - da < 110) {
      const w = 1 - smooth(0, 110, D[k] - da);
      if (w > 0) { list.push({ c: near[k], w }); tot += w; }
    }
    for (const e of list) e.w /= tot;
    const r = { a, list, da, wx, wz, open: op - da, hill: (dn - dv) / 2 - 22 };   // hill = metrejä vaaran reunasta sisään (22 m metsää solun rajalla),
    // open = matka avoimen maan rajaan (noin 2 x metrit)
    m.x = x; m.z = z; m.r = r;
    return r;
  }
  weight(x, z, biome) {
    let w = 0;
    for (const e of this.regions(x, z).list) if (e.c.biome === biome) w += e.w;
    return w;
  }
  lakeWeight(x, z) { let w = 0; for (const e of this.regions(x, z).list) if (e.c.lake) w += e.w; return w; }
  openWeight(x, z) { let w = 0; for (const e of this.regions(x, z).list) if (e.c.biome === BIOME.NIITTY || e.c.biome === BIOME.LEHTO) w += e.w; return w; }
  startArea(x, z) { return 1 - smooth(60, 160, Math.hypot(x, z)); }                         // tasoitettu aloituspaikka
  safe(x, z) {                                                                              // aloitusniitty: 1 sisällä, reuna mutkittelee
    const d = Math.hypot(x, z);
    return d > SAFE + 90 ? 0 : 1 - smooth(SAFE - 25, SAFE + 25, d + this.nWarp(x * 0.009, z * 0.009 + 33) * 35);
  }

  moisture(x, z) { return this.fbm(this.nMoist, x, z, 3, 0.0021) * 0.5 + 0.5; }
  mountainMask() { return 0; }                                                             // tuntureita ei ole (vanhojen maailmojen rajapinta)
  vaaraMask(x, z) { return this.weight(x, z, BIOME.VAARA); }
  forestMask(x, z) { return this.weight(x, z, BIOME.AARNI); }
  // Isot järvet järvisolun (lake) keskellä, mikä tahansa biomi ympärillä: muoto vaihtelee
  lakeMask(x, z) {
    const r = this.regions(x, z);
    let big = 0;
    for (const { c, w } of r.list) {
      if (!c.lake) continue;
      const f = 0.75 + 0.45 * (this.nLake(x * 0.004 + 7, z * 0.004 - 3) * 0.5 + 0.5);
      big = Math.max(big, smooth(LAKE * 0.5 * f, LAKE * 0.24 * f, Math.hypot(r.wx - c.x, r.wz - c.z) - c.wgt * 0.7) * Math.min(1, w * 1.6));
    }
    return big;
  }
  // Alangot: laajoja matalia järviseutuja, joihin vesi kerääntyy (Suomen järviylängön tapaan)
  lowland(x, z) { return smooth(-0.15, 0.4, this.nLake(x * 0.0009 - 40, z * 0.0009 + 75)); }
  // Painanteet: jäätikön jättämiä loivia kuoppia (järvi- ja lampikokoisia). Ne lasketaan maastosta, ja vesi täyttää
  // ne vain, jos pohja ulottuu vedenpinnan alle -> järvet ja lammet syntyvät luonnostaan alaville paikoille, ja
  // ylempänä sama painanne on kuiva notko. Kaikki vesi on samalla tasolla, joten vierekkäiset vedet yhdistyvät
  // matalan kannaksen yli eivätkä ole "eri korkeudella". Ei kaivettuja kuoppia eikä äkkijyrkkiä rantoja.
  depression(x, z) {
    const fade = (1 - smooth(0, 0.3, this.vaaraMask(x, z))) * (1 - this.startArea(x, z));
    if (fade <= 0) return 0;
    let D = smooth(0.2, 0.85, this.nLake(x * 0.0045 + 30, z * 0.0045 - 11)) * 7.5;         // järvikokoiset
    D += smooth(0.3, 0.92, this.nLake(x * 0.013 + 111, z * 0.013 - 57)) * 3.8;             // lampikokoiset
    const big = this.lakeMask(x, z);
    if (big > 0) D = Math.max(D, big * 10);
    return D * fade;
  }
  // Hiekkaranta: merenrannat, osa isojen järvien rannoista ja satunnaiset hiekkapoukamat; muuten ruohoa ja metsää
  isBeach(x, z) {
    if (Math.hypot(x, z) > WORLD_RADIUS * 0.74) return true;
    const n = this.nDetail(x * 0.01 + 5, z * 0.01 - 9);
    return n > (this.lakeMask(x, z) > 0.2 ? -0.1 : 0.45);
  }
  // hiekkarannan osuus maan värissä (0-1): liukuu rannan päissä, 0,5 on isBeachin raja
  ranta(x, z) {
    if (Math.hypot(x, z) > WORLD_RADIUS * 0.74) return this.river(x, z).near < 0.3 ? 1 : 0;
    const n = this.nDetail(x * 0.01 + 5, z * 0.01 - 9), raja = this.lakeMask(x, z) > 0.2 ? -0.1 : 0.45;
    return n < raja - 0.07 ? 0 : smooth(raja - 0.07, raja + 0.07, n) * smooth(0.45, 0.15, this.river(x, z).near);
  }
  // Joet: kohinan nollakohta piirtää pitkiä mutkittelevia linjoja; etäisyys linjaan metreinä = |n| / |∇n|.
  // Joki kapenee puroksi ja loppuu ylängöllä, vaaroilla ja osalla linjoista (oma maski) -> lähteet ja latvapurot.
  river(x, z, base) {
    const m = this.rmemo;
    if (m.x === x && m.z === z) return m;
    m.x = x; m.z = z; m.c = 0; m.on = 0; m.d = 1e9; m.hw = 0; m.near = 0;
    const d0 = Math.hypot(x, z);
    let on = (1 - smooth(WORLD_RADIUS * 0.7, WORLD_RADIUS * 0.8, d0)) * (1 - this.startArea(x, z));
    if (on <= 0) return m;
    on *= smooth(-0.15, 0.2, this.nRiver(x * 0.0005 + 50, z * 0.0005 - 20));          // osa linjoista ilman jokea
    if (on <= 0) return m;
    const wx = x + this.nWarp(x * 0.006 + 300, z * 0.006) * 25, wz = z + this.nWarp(x * 0.006, z * 0.006 + 300) * 25;   // meanderit
    const f = 0.0008, e = 1.5;
    const n = this.fbm(this.nRiver, wx, wz, 2, f);
    const g = Math.max(0.0005, Math.hypot(this.fbm(this.nRiver, wx + e, wz, 2, f) - n, this.fbm(this.nRiver, wx, wz + e, 2, f) - n) / e);
    const d = Math.abs(n) / g;
    if (d > 160) return m;
    on *= (1 - smooth(0.03, 0.25, this.vaaraMask(x, z))) * smooth(19, 11, base ?? this.baseHeight(x, z));   // perusmaastosta: tasainen kerroin poikki laakson
    if (on <= 0) return m;
    const hw = 0.6 + (1.5 + 7 * (this.nRiver(x * 0.0015 - 80, z * 0.0015 + 20) * 0.5 + 0.5)) * on;   // puolileveys 1-9 m
    m.on = on; m.d = d; m.hw = hw; m.c = on * smooth(hw + 2, hw * 0.5, d); m.near = on * smooth(hw + 25, hw + 8, d);
    return m;
  }
  // Joen uoma ja laakso: pohja keskellä syvin, matala penger, laakson seinät korkeintaan 0,25 kaltevuudella
  riverCarve(r) {
    const { d, hw, on } = r;
    let c;
    if (d < hw) c = -0.4 - (0.6 + 0.14 * hw) * (1 - (d / hw) ** 2);
    else if (d < hw + 3) c = -0.4 + (d - hw) / 3;
    else c = 0.6 + (d - hw - 3) * 0.25;
    return c;
  }
  // Suo: märkyys vaihtelee laajasti -> märkä rimpineva (paljon lampia) ja kuivempi mätäsneva (turvetta ja mättäitä)
  bogWet(x, z) { return Math.min(1, Math.max(0, this.fbm(this.nBog, x + 400, z - 300, 2, 0.003) * 0.8 + 0.6)); }
  // Puusaarekkeet suon keskellä (umpeenkasvaneiden lampien entiset saaret)
  bogIsland(x, z) { return smooth(0.4, 0.56, this.nBog(x * 0.011 + 71, z * 0.011 - 13)); }
  // Aapasuon rakenne: kapeat mutkittelevat jänteet (2-3 m leveät, ~9 m välein) poikittain virtaussuuntaan, niiden
  // välissä märät rimmet. Märällä suolla rimmet ovat matalaa vettä saran seassa ja lisäksi on avoimia lampareita,
  // kuivalla suolla rimmet ovat märkää sammalpintaa ja mättäitä.
  bogStrings(x, z, wet = 0.5) {
    // Jänteet seuraavat hitaasti kaartuvan "virtauspotentiaalin" tasa-arvokäyriä (kuten aapasuolla rinteen
    // korkeuskäyriä): vaihe u on matalataajuista kohinaa, jonka kaltevuus on keskimäärin ~1, joten jänteitä on
    // ~11 m välein. (Ennen suunta käännettiin origon ympäri: kaukana origosta jänteet tihenivät 1-2 m raidoiksi.)
    const ph = (px, pz) => (this.nBog(px * 0.005 + 200, pz * 0.005) * 0.7 + this.nBog(px * 0.011 - 50, pz * 0.011 + 20) * 0.3) * 68;
    const u = ph(x, z), e = 1.5;
    const gu = Math.hypot(ph(x + e, z) - u, ph(x, z + e) - u) / e;
    const dens = smooth(2.0, 1.3, gu);                                         // liian tiheät kohdat häivytetään
    const brk = smooth(-0.4, 0.15, this.nBog(x * 0.035 + 90, z * 0.035 - 40));   // jänteet katkeilevat pätkiksi
    const lo = -0.6 + wet * 0.7;                                               // märällä suolla jänteet kapeampia, rimmet leveämpiä
    return smooth(lo, 1.0, Math.sin(u * Math.PI * 2 / 11)) * dens * brk;       // pyöreät, loivat jänteet
  }
  bogHeight(x, z) {
    const hum = Math.pow(Math.max(0, this.nBog(x * 0.12, z * 0.12)), 1.3) * 0.38;   // mättäät (isoja, verkko piirtää ne pehmeästi)
    const wet = this.bogWet(x, z);
    const str = this.bogStrings(x, z, wet);
    const lawn = 0.05 + hum * 0.6;                                                           // rimpi kuivalla suolla
    const fd = smooth(0.3, 0.6, wet) * (0.16 + 0.1 * (this.nBog(x * 0.05 - 7, z * 0.05 + 3) * 0.5 + 0.5));   // matala rimpi: saraa vedessä
    const flark = lawn * (1 - smooth(0.3, 0.6, wet)) - fd;                                   // märällä suolla vettä
    let hb = flark + (0.36 + hum * 0.5 - flark) * str;                                       // jänne
    const pn = this.nBog(x * 0.028 + 11, z * 0.028 - 5) * 0.6 + this.nBog(x * 0.075 - 3, z * 0.075 + 9) * 0.4;
    const thr = 0.42 - wet * 0.45;
    const pool = smooth(thr, thr + 0.2, pn) * (1 - str * 0.7);                               // avoimet lampareet
    hb = hb + (-0.5 - hb) * pool;
    const isl = this.bogIsland(x, z);
    // Suolammet: silloin tällöin iso, avovetinen ja syvempi lampi suon keskellä (sararanta, lumpeita)
    const pond = smooth(0.52, 0.62, this.nLake(x * 0.008 + 300, z * 0.008 - 140)) * (1 - isl);
    hb = hb + (-1.3 - hb) * pond;
    return hb + (0.75 - hb) * isl;                                                           // puusaarekkeet
  }
  // Suonsilmät: harvinaiset upottavat kohdat rimpien keskellä
  bogEye(x, z) { return smooth(0.62, 0.75, this.nBog(x * 0.12 + 300, z * 0.12 - 120)); }
  // Suo: suosolut ja havumetsän notkot, mieluiten vesien rannoilla. Avovesi jää järveksi, suo reunustaa sitä.
  bogMask(x, z, base) {
    if (Math.hypot(x, z) < 330) return 0;
    let m = this.weight(x, z, BIOME.SUO) * 1.15;
    const hv = this.weight(x, z, BIOME.HAVU);
    if (m < 1 && hv > 0.5) {
      const shore = smooth(-0.1, 0.3, this.nLake(x * 0.0045 + 30, z * 0.0045 - 11));
      let p = smooth(0.5, 0.72, this.nPocket(x * 0.0036, z * 0.0036) + shore * 0.25 - 0.08) * smooth(0.5, 0.85, hv);
      if (p > 0) p *= (1 - smooth(0, 0.2, this.vaaraMask(x, z))) * smooth(10, 4, this.wetBase(x, z, base));   // vain notkoihin: ei jyrkkiä reunamuureja
      m = Math.max(m, p);
    }
    if (m > 0) m *= 1 - Math.max(smooth(0.08, 0.3, this.lakeMask(x, z)), smooth(0.2, -1.2, this.wetBase(x, z, base)) * (1 - this.weight(x, z, BIOME.SUO)));
    return m;
  }
  // maasto ennen soita ja jokia (painanteet mukana)
  wetBase(x, z, base) {
    if (base !== undefined) return base;
    const m = this.bmemo;
    if (m.x !== x || m.z !== z) { m.h = this.baseHeight(x, z) - this.depression(x, z); m.x = x; m.z = z; }
    return m.h;
  }

  // Perusmaasto ennen soita ja järviä (kumpareet, mäet, vaarat, niityt)
  baseHeight(x, z) {
    let h = this.fbm(this.nBase, x, z, 5, 0.0011) * 15 + 9.5;                             // laajat kumpareet
    h += this.fbm(this.nForest, x, z, 3, 0.004) * 4;                                       // pienemmät mäet
    h += this.nDetail(x * 0.08, z * 0.08) * 0.35;
    const mnt = this.vaaraMask(x, z);
    const nit = this.openWeight(x, z);
    if (nit > 0) h = lerp(h, 3.5 + (h - 3.5) * 0.45, nit);                                // niityt ja lehdot loivia
    const jw = this.lakeWeight(x, z);
    if (jw > 0) h = lerp(h, 2.5 + (h - 2.5) * 0.35, jw);                                  // järviseudulla loivat rannat
    const lw = this.lowland(x, z) * (1 - smooth(0, 0.25, mnt));
    if (lw > 0) h = lerp(h, 2.4 + (h - 2.4) * 0.3, lw * 0.85);                            // alangot: matalaa ja loivaa
    // Vaara: 12-20 m ympäristöään korkeampi kalliomäki. Laki on loiva ja kumpuileva. Reuna on paikoin jyrkkä seinämä, johon
    // kalliot ja louhikko syntyvät itsestään (world.js buildCliffs), ja muualta loiva rinne, josta pääsee kävellen ylös.
    // Ylempänä on toinen, matalampi kallioporras.
    const m = mnt > 0 ? this.regions(x, z).hill : -99;
    if (m > -30) {
      const e1 = smooth(-0.2, 0.05, this.nEdge(x * 0.0065, z * 0.0065)), e2 = smooth(0, 0.25, this.nEdge(x * 0.008 - 90, z * 0.008 + 40));
      const s1 = 8.5 + 3 * this.nEdge(x * 0.003 + 60, z * 0.003 - 25), m2 = m - 34 - 12 * this.nEdge(x * 0.012 + 20, z * 0.012 + 70);
      h += s1 * lerp(smooth(-28, 30, m), smooth(-4.5, 4.5, m), e1);
      h += 4.5 * lerp(smooth(-26, 30, m2), smooth(-2.5, 2.5, m2), e2) + 3.5 * smooth(0, 110, m);
      h += Math.max(0, this.nDetail(x * 0.03 - 60, z * 0.03 + 15)) * 1.8 * smooth(8, 24, m);   // kalliokumpareet
    }
    return h;
  }

  height(x, z) {
    const d = Math.hypot(x, z) / WORLD_RADIUS;
    const island = 1 - smooth(0.82, 1.0, d);
    const base0 = this.baseHeight(x, z);
    let h = base0 - this.depression(x, z);                                                 // painanteet -> järvet, lammet, notkot
    const base = h;
    const bog = this.bogMask(x, z, base);
    if (bog > 0) h = lerp(h, this.bogHeight(x, z), Math.min(1, bog * 1.05));
    const riv = this.river(x, z, base0);
    if (riv.on > 0) h = lerp(h, smin(h, this.riverCarve(riv), 1.5), riv.on);               // joet ja jokilaaksot, häipyvät latvoilla
    const c = this.startArea(x, z);
    if (c > 0) h = lerp(h, 4 + this.nDetail(x * 0.02, z * 0.02) * 1.5, c * 0.85);          // aloitusniitty
    return h * island - 16 * (1 - island);
  }

  normal(x, z) {
    const e = 0.6;
    const nx = this.height(x - e, z) - this.height(x + e, z);
    const nz = this.height(x, z - e) - this.height(x, z + e);
    const ny = 2 * e;
    const l = Math.hypot(nx, ny, nz);
    return { x: nx / l, y: ny / l, z: nz / l };
  }

  // Koivulehto kulkee niityn kanssa: lehtosolut kokonaan (pieniä niittyaukeita lukuun ottamatta) ja niittyjen vesien rannat
  isLehto(x, z, main) {
    const n = this.nPocket(x * 0.0048 + 90, z * 0.0048 - 40);
    if (main === BIOME.LEHTO) return n > -0.6;
    if (main !== BIOME.NIITTY) return false;
    if (n > 0.1 && this.river(x, z).near > 0.3) return true;                                // jokivarren lehto
    const shore = Math.max(this.nLake(x * 0.0045 + 30, z * 0.0045 - 11), this.lakeMask(x, z));
    return shore + n * 0.35 > 0.34;
  }

  // Pelaajalle ranta ja järvi ovat osa ympäröivää biomia (ohjeet 553 ja 576); RANTA ja JARVI jäävät maailman pinnan (hiekka, kasvit) laskentaan
  alue(x, z, h) { return this.biome(x, z, h, false); }
  biome(x, z, h = this.height(x, z), ranta = true) {
    if (h < -1.5) { if (Math.hypot(x, z) >= WORLD_RADIUS * 0.8) return BIOME.MERI; if (ranta) return BIOME.JARVI; }
    if (h >= 1.4 && this.safe(x, z) > 0.5) return BIOME.NIITTY;                             // aloitusniitty
    if (this.bogMask(x, z) > 0.5) return BIOME.SUO;
    if (ranta && h < 1.4 && this.river(x, z).near < 0.3 && this.isBeach(x, z)) return BIOME.RANTA;    // muut rannat ruohoa/metsää
    if (this.safe(x, z) > 0.5) return BIOME.NIITTY;
    const reg = this.regions(x, z), main = reg.a.biome;
    if (main === BIOME.NIITTY || main === BIOME.LEHTO) return this.isLehto(x, z, main) ? BIOME.LEHTO : BIOME.NIITTY;
    if (main === BIOME.VAARA) return this.regions(x, z).hill > -3 ? BIOME.VAARA : BIOME.HAVU;
    if (main === BIOME.AARNI && h < 40 && reg.open > 110) return BIOME.AARNI;
    return BIOME.HAVU;                                                                     // havumetsä myös soiden reunoilla
  }
}
