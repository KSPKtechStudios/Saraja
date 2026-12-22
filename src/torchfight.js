// Soihdulla huitominen ja torjunta (ohje 309). Soihtu ei ole ase: hahmo paukuttaa sillä parhaansa mukaan yhdellä kädellä,
// vuoroin oikealta, takaisin vasemmalta ja suoraan ylhäältä. Isku jatkuu suoraan seuraavaan, kun nappi on pohjassa.
// Torjunnassa soihtu työnnetään suoralla kädellä eteen esteeksi, kaukana hiuksista, ja sillä hätistellään edessä olevaa.
//
// Asennot kuten fight.js torchPose: [eteen, oikealle, ylös] olkavarrelle, kyynärvarrelle ja varrelle. Aika t on player.js:n
// swingT (0-1,5, osuma SWING_HIT = 0,92), joten jalkojen painonsiirto ja osumahetki ovat samat kuin muilla välineillä.
import * as THREE from 'three';
import { armIK, bodyFrame, bones } from './fight.js';

export const isTorch = (k) => k === 'soihtu' || k === 'sammunutsoihtu';
export const isKnife = (k) => k === 'kivipuukko';
export const oneHand = (k) => isTorch(k) || isKnife(k);   // yhden käden iskusarja (tämä tiedosto)
export const isClub = (k) => k === 'nuija';
export const isSword = (k) => k === 'puumiekka';
export const isAxe = (k) => k === 'kivikirves' || k === 'hiottukirves';
export const isPick = (k) => k === 'sarvikuokka';
export const flowing = (k) => oneHand(k) || isClub(k) || isSword(k);   // iskut sarjana tämän tiedoston liikkeellä
export const TORCH_CHAIN = 1.2, CLUB_CHAIN = 1.44;   // tästä eteenpäin seuraava huitaisu voi alkaa
const UP = 0.48, HIT = 0.92, END = 1.14, BACK = 0.72;   // nosto, osuma, läpiviennin loppu ja paluun kesto (swingT-yksikköä)
const cl = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { const t = cl(x); return t * t * (3 - 2 * t); };

// nosto, osuma ja läpivienti; tw = vartalon kierto (+ = vasemmalle) noston ja osuman kohdalla, ln = kumarrus.
// Käden rajat: kyynärpää pysyy hartian etupuolella, kyynärvarsi kiertyy alle 100° kantoasennosta ja varsi on noin 50° kulmassa
// kyynärvarteen (luonnollinen ote, ranne lähes suorana). Sivuttaisliike tulee vartalon kierrosta, ei käden vääntämisestä.
const SWINGS = [
  { up: { olka: [0.42, 0.7, -0.2], kyyn: [0.05, 0.25, 0.96], varsi: [-0.72, 0.25, 0.62] },         // oikealta alas vasemmalle
    hit: { olka: [0.72, 0.2, -0.62], kyyn: [0.92, -0.12, -0.1], varsi: [0.6, -0.1, 0.78] },
    end: { olka: [0.58, 0.04, -0.8], kyyn: [0.8, -0.46, -0.32], varsi: [0.7, -0.5, 0.45] }, tw: [-0.3, 0.3, 0.46], ln: [-0.05, 0.16, 0.2] },
  { up: { olka: [0.72, 0, -0.65], kyyn: [0.56, -0.66, 0.45], varsi: [-0.05, -0.4, 0.92] },         // takaisin vasemmalta oikealle
    hit: { olka: [0.78, 0.2, -0.55], kyyn: [0.92, 0.1, 0.05], varsi: [0.6, 0.05, 0.8] },
    end: { olka: [0.52, 0.52, -0.65], kyyn: [0.7, 0.6, 0.1], varsi: [0.3, 0.4, 0.87] }, tw: [0.42, -0.14, -0.34], ln: [0.08, 0.12, 0.05] },
  { up: { olka: [0.66, 0.42, 0.25], kyyn: [-0.05, 0.02, 1], varsi: [-0.78, 0.12, 0.6] },           // suoraan ylhäältä
    hit: { olka: [0.8, 0.1, -0.55], kyyn: [0.94, -0.06, -0.15], varsi: [0.8, 0, 0.6] },
    end: { olka: [0.66, 0.12, -0.72], kyyn: [0.9, -0.05, -0.2], varsi: [0.75, 0, 0.5] }, tw: [-0.18, 0.2, 0.12], ln: [-0.1, 0.24, 0.12] },
];
// Kivipuukko: lyhyet, nopeat viillot vyötärön ja rinnan korkeudella (oikealta, takaisin vasemmalta) ja pisto suoraan eteen.
const STABS = [
  { up: { olka: [0.34, 0.46, -0.76], kyyn: [0.62, 0.4, 0.6], varsi: [0.1, 0.02, 1] },
    hit: { olka: [0.7, 0.16, -0.68], kyyn: [0.94, -0.18, 0.06], varsi: [0.6, -0.34, 0.72] },
    end: { olka: [0.56, -0.02, -0.82], kyyn: [0.72, -0.66, 0], varsi: [0.33, -0.6, 0.73] }, tw: [-0.2, 0.2, 0.3], ln: [0.02, 0.14, 0.15] },
  { up: { olka: [0.6, -0.04, -0.78], kyyn: [0.54, -0.74, 0.32], varsi: [0.08, -0.4, 0.92] },
    hit: { olka: [0.7, 0.2, -0.66], kyyn: [0.95, 0.1, 0.1], varsi: [0.56, 0.14, 0.82] },
    end: { olka: [0.46, 0.44, -0.74], kyyn: [0.78, 0.55, 0.15], varsi: [0.3, 0.44, 0.85] }, tw: [0.3, -0.08, -0.22], ln: [0.1, 0.12, 0.08] },
  { up: { olka: [0.06, 0.36, -0.92], kyyn: [0.95, -0.1, -0.14], varsi: [0.74, -0.1, 0.66] },
    hit: { olka: [0.84, 0.06, -0.5], kyyn: [0.98, -0.08, -0.1], varsi: [0.78, -0.06, 0.62] },
    end: { olka: [0.6, 0.12, -0.76], kyyn: [0.95, -0.08, -0.1], varsi: [0.72, -0.06, 0.68] }, tw: [-0.3, 0.32, 0.14], ln: [-0.02, 0.22, 0.12] },
];
// Nuija: raskas pää vie kättä. Viisto isku suoraan olalta, takakämmenellä vasemmalta takaisin ja lopuksi kaksin käsin ylhäältä.
const MAULS = [
  { up: { olka: [0.5, 0.6, -0.12], kyyn: [0.02, 0.12, 1], varsi: [-0.74, 0.16, 0.62] },
    hit: { olka: [0.78, 0.12, -0.5], kyyn: [0.9, -0.2, -0.22], varsi: [0.7, -0.3, 0.55] },
    end: { olka: [0.5, -0.08, -0.8], kyyn: [0.6, -0.7, -0.35], varsi: [-0.05, -0.85, 0.35] }, tw: [-0.5, 0.3, 0.52], ln: [-0.08, 0.2, 0.28] },
  { up: { olka: [0.7, -0.22, -0.45], kyyn: [0.25, -0.85, 0.42], varsi: [-0.55, -0.6, 0.6] },
    hit: { olka: [0.8, 0.25, -0.42], kyyn: [0.92, 0.12, 0.08], varsi: [0.62, 0.1, 0.78] },
    end: { olka: [0.42, 0.74, -0.35], kyyn: [0.45, 0.86, 0.15], varsi: [0.05, 0.55, 0.83] }, tw: [0.5, -0.14, -0.45], ln: [0.12, 0.14, 0.05] },
  { up: { olka: [0.8, 0.2, 0.46], kyyn: [0.08, -0.26, 0.95], varsi: [-0.72, 0.12, 0.62] },
    hit: { olka: [0.8, 0.02, -0.5], kyyn: [0.9, -0.2, -0.3], varsi: [0.8, 0.05, 0.5] },
    end: { olka: [0.6, 0.02, -0.8], kyyn: [0.82, -0.28, -0.46], varsi: [0.88, 0, 0.22] }, tw: [-0.16, 0.12, 0.1], ln: [-0.14, 0.28, 0.36] },
];
// Puumiekka: pitkä lapa piirtää kaaren. Viisto isku olalta alas, nouseva takaisku vasemmalta ylös ja pitkä pisto koko vartalolla.
const CUTS = [
  { up: { olka: [0.46, 0.62, -0.16], kyyn: [0.04, 0.2, 0.98], varsi: [-0.7, 0.3, 0.64] },
    hit: { olka: [0.76, 0.16, -0.56], kyyn: [0.94, -0.12, -0.12], varsi: [0.76, -0.26, 0.6] },
    end: { olka: [0.54, -0.04, -0.8], kyyn: [0.7, -0.62, -0.34], varsi: [0.4, -0.86, 0.22] }, tw: [-0.38, 0.28, 0.48], ln: [-0.05, 0.15, 0.2] },
  { up: { olka: [0.6, -0.14, -0.74], kyyn: [0.42, -0.84, -0.16], varsi: [-0.12, -0.86, 0.36] },
    hit: { olka: [0.8, 0.2, -0.48], kyyn: [0.95, 0.06, 0.2], varsi: [0.74, 0.02, 0.68] },
    end: { olka: [0.52, 0.66, -0.2], kyyn: [0.52, 0.6, 0.6], varsi: [0.16, 0.5, 0.86] }, tw: [0.46, -0.1, -0.38], ln: [0.16, 0.1, -0.02] },
  { up: { olka: [0.02, 0.4, -0.9], kyyn: [0.94, -0.12, 0], varsi: [0.84, -0.1, 0.5] },
    hit: { olka: [0.9, 0.02, -0.34], kyyn: [0.98, -0.1, -0.02], varsi: [0.88, -0.08, 0.44] },
    end: { olka: [0.62, 0.14, -0.74], kyyn: [0.95, -0.08, -0.04], varsi: [0.8, -0.06, 0.56] }, tw: [-0.42, 0.46, 0.18], ln: [-0.04, 0.28, 0.14] },
];
// Kivikuokka: nosto olan yli, isku maahan selkä kumarassa ja veto itseä kohti. Vasen käsi pitää varren tyvestä.
const HOE = [
  { up: { olka: [0.72, 0.42, 0.12], kyyn: [0.3, -0.12, 1], varsi: [-0.4, 0.06, 1.15] },
    hit: { olka: [0.62, 0.02, -0.78], kyyn: [0.5, -0.16, -0.88], varsi: [1, -0.06, -0.78] },
    end: { olka: [0.3, 0.08, -0.95], kyyn: [0.36, -0.1, -0.92], varsi: [0.92, -0.06, -0.72] }, tw: [-0.2, 0.06, 0], ln: [-0.08, 0.92, 0.84] },
];
// Kivikirves taistelussa: kevyt, yhdellä kädellä. Isku oikealta olalta, vasemman olan takaa ja lopuksi kaksin käsin suoraan ylhäältä.
const HACKS = [
  { up: { olka: [0.38, 0.74, -0.06], kyyn: [-0.1, 0.1, 1], varsi: [-0.8, 0.2, 0.55] },
    hit: { olka: [0.78, 0.14, -0.5], kyyn: [0.92, -0.2, -0.14], varsi: [0.74, -0.3, 0.6] },
    end: { olka: [0.56, 0, -0.8], kyyn: [0.7, -0.56, -0.42], varsi: [0.5, -0.8, 0.1] }, tw: [-0.42, 0.26, 0.46], ln: [-0.08, 0.18, 0.26] },
  { up: { olka: [0.74, -0.26, 0.08], kyyn: [0, -0.62, 0.8], varsi: [-0.7, -0.3, 0.6] },
    hit: { olka: [0.8, 0.12, -0.5], kyyn: [0.92, 0.16, -0.1], varsi: [0.76, 0.2, 0.6] },
    end: { olka: [0.52, 0.42, -0.74], kyyn: [0.7, 0.54, -0.42], varsi: [0.56, 0.7, 0.1] }, tw: [0.44, -0.08, -0.36], ln: [0, 0.18, 0.2] },
  { up: { olka: [0.76, 0.24, 0.5], kyyn: [0, -0.24, 1], varsi: [-0.8, 0.1, 0.5] },
    hit: { olka: [0.8, 0.04, -0.5], kyyn: [0.9, -0.18, -0.24], varsi: [0.82, 0.02, 0.5] },
    end: { olka: [0.6, 0.04, -0.8], kyyn: [0.8, -0.26, -0.5], varsi: [0.9, 0, 0.1] }, tw: [-0.2, 0.12, 0.08], ln: [-0.14, 0.26, 0.38] },
];
// Kvartsikirves taistelussa: raskas, aina kaksin käsin. Leveät viistot kaaret kummaltakin olalta ja syvä halkaisu ylhäältä.
const CLEAVES = [
  { up: { olka: [0.62, 0.6, 0.2], kyyn: [0.02, -0.02, 1], varsi: [-0.6, 0.6, 0.5] },
    hit: { olka: [0.76, 0, -0.56], kyyn: [0.86, -0.36, -0.2], varsi: [0.84, -0.3, 0.42] },
    end: { olka: [0.54, -0.2, -0.78], kyyn: [0.58, -0.66, -0.46], varsi: [0.4, -0.88, -0.1] }, tw: [-0.6, 0.34, 0.62], ln: [-0.08, 0.24, 0.34] },
  { up: { olka: [0.78, -0.34, 0.14], kyyn: [0.12, -0.66, 0.76], varsi: [-0.45, -0.6, 0.6] },
    hit: { olka: [0.78, 0.06, -0.52], kyyn: [0.92, 0.02, -0.2], varsi: [0.84, 0.16, 0.45] },
    end: { olka: [0.56, 0.3, -0.76], kyyn: [0.72, 0.4, -0.52], varsi: [0.66, 0.6, -0.12] }, tw: [0.6, -0.14, -0.5], ln: [0, 0.24, 0.32] },
  { up: { olka: [0.78, 0.16, 0.56], kyyn: [0.04, -0.3, 0.95], varsi: [-0.86, 0, 0.45] },
    hit: { olka: [0.78, 0, -0.52], kyyn: [0.88, -0.24, -0.34], varsi: [0.86, 0, 0.42] },
    end: { olka: [0.54, 0, -0.84], kyyn: [0.7, -0.26, -0.66], varsi: [0.96, 0, -0.1] }, tw: [-0.12, 0.08, 0.05], ln: [-0.18, 0.36, 0.56] },
];
// Sarvihakku taistelussa: piikki edellä alas, ja toinen isku koukkaa vaakaan oikealta. Kaksin käsin.
const SPIKES = [
  { up: { olka: [0.7, 0.4, 0.42], kyyn: [0.02, -0.16, 1], varsi: [-0.7, 0.25, 0.65] },
    hit: { olka: [0.8, 0.02, -0.46], kyyn: [0.9, -0.24, -0.2], varsi: [0.76, -0.06, 0.6] },
    end: { olka: [0.58, 0, -0.8], kyyn: [0.76, -0.3, -0.52], varsi: [0.92, -0.1, 0.16] }, tw: [-0.34, 0.14, 0.2], ln: [-0.14, 0.3, 0.42] },
  { up: { olka: [0.5, 0.62, -0.42], kyyn: [0.36, 0.3, 0.86], varsi: [-0.3, 0.85, 0.42] },
    hit: { olka: [0.78, 0.04, -0.56], kyyn: [0.88, -0.36, 0], varsi: [0.72, 0.1, 0.62] },
    end: { olka: [0.6, -0.16, -0.72], kyyn: [0.62, -0.72, -0.1], varsi: [0.3, -0.6, 0.6] }, tw: [-0.62, 0.3, 0.56], ln: [0, 0.2, 0.22] },
];
// Louhinta (ohje 332): hakku painuu hitaasti oikean olan yli selän taakse, vartalo kiertyy ja taipuu mukaan, ja isku tulee koko painolla alas.
const MINE = [
  { up: { olka: [0.5, 0.62, 0.34], kyyn: [-0.42, -0.36, 0.83], varsi: [-0.94, 0.12, 0.2] },
    hit: { olka: [0.8, 0.02, -0.5], kyyn: [0.9, -0.24, -0.24], varsi: [0.8, -0.06, 0.5] },
    end: { olka: [0.56, 0, -0.82], kyyn: [0.74, -0.3, -0.56], varsi: [0.95, -0.1, 0.05] }, tw: [-0.62, 0.12, 0.2], ln: [-0.32, 0.36, 0.54] },
];
const KBLOCK = { olka: [0.5, 0.2, -0.84], kyyn: [0.74, -0.5, 0.42], varsi: [0.1, -0.52, 0.85] };   // terä rinnan edessä poikittain, vasen kyynärvarsi kilpenä
const KREADY = { olka: [0.3, 0.26, -0.92], kyyn: [0.92, -0.1, 0.12], varsi: [0.7, -0.1, 0.72] };
const BLOCK = { olka: [0.84, -0.16, -0.44], kyyn: [0.9, -0.36, -0.06], varsi: [0.62, -0.3, 0.62] };

export const mixArm = (a, b, k) => { const o = {}; for (const n of ['olka', 'kyyn', 'varsi']) o[n] = a[n].map((v, i) => v + (b[n][i] - v) * k); return o; };
const m1 = (a, b, k) => a + (b - a) * k;
// asento yhtenä 11 luvun rivinä: olka, kyyn, varsi, vartalon kierto ja kumarrus
const flat = (P, tw, ln) => [...P.olka, ...P.kyyn, ...P.varsi, tw, ln], pose = (x) => ({ olka: x.slice(0, 3), kyyn: x.slice(3, 6), varsi: x.slice(6, 9) });
const KEYS = [...SWINGS, ...STABS, ...MAULS, ...CUTS, ...HOE, ...HACKS, ...CLEAVES, ...SPIKES, ...MINE].map((S) => ['up', 'hit', 'end'].map((n, i) => flat(S[n], S.tw[i], S.ln[i])));   // 0-2 soihtu, 3-5 puukko, 6-8 nuija, 9-11 puumiekka, 12 kivikuokka, 13-15 kivikirves, 16-18 kvartsikirves, 19-20 sarvihakku
export const KIND = { nuija: 6, puumiekka: 9, kivikuokka: 12, kivikirves: 13, hiottukirves: 16, sarvikuokka: 19 }, isTwo = (n) => n === 15 || n > 15;   // isTwo: kaksin käsin alusta loppuun
// [noston loppu, läpiviennin loppu, paluun kesto]: nuijan nosto on pitkä, isku kiihtyy nopeasti ja paino vie vielä osuman jälkeen
const TIME = KEYS.map((_, i) => i > 20 ? [0.66, 1.2, 0.8] : i > 12 ? [0.55, 1.24, 0.8] : i > 11 ? [0.54, 1.2, 0.34] : i > 8 ? [0.5, 1.18, 0.74] : i > 5 ? [0.54, 1.26, 0.8] : [UP, END, BACK]);
export const knifeReady = () => KREADY;
// käyrä paikasta a (vauhti va) paikkaan b (vauhti vb) ajassa T
const herm = (a, va, b, vb, T, u) => { const u2 = u * u, u3 = u2 * u; return a * (2 * u3 - 3 * u2 + 1) + va * T * (u3 - 2 * u2 + u) + b * (3 * u2 - 2 * u3) + vb * T * (u3 - u2); };
// vauhti osumassa: sama ennen ja jälkeen, joten soihtu kulkee osuman läpi eikä nykäise (ei myöskään ammu yli asennon)
const VEL = KEYS.map(([a, b, c], n) => a.map((_, i) => {
  const [UP, END] = TIME[n], d1 = (b[i] - a[i]) / (HIT - UP), d2 = (c[i] - b[i]) / (END - HIT);
  return d1 * d2 <= 0 ? 0 : Math.sign(d1) * Math.min(2.6 * Math.abs(d1), 2.6 * Math.abs(d2), 0.9 * (Math.abs(d1) + Math.abs(d2)));
}));

// Soihdun liikkeen tila (rp.tM). Jokainen huitaisu alkaa siitä asennosta ja vauhdista, jossa käsi ja vartalo juuri ovat, ja paluu
// kantoon jatkuu vielä iskun jälkeen, joten sarjassa ei ole pysähdyksiä eikä hyppyjä. Palauttaa asennon ja painot.
// base = kanto- tai torjunta-asento, baseW = sen paino, sw = käynnissä oleva huitaisu { id, kind, t, rate } tai null
export function torchMotion(rp, sw, base, baseW, dt) {
  const M = rp.tM || (rp.tM = { x: null, v: new Array(11).fill(0), l: 0, id: -1, back: null });
  let x = flat(base, 0, 0), l = 0;
  if (sw) {
    const [up, hit, end] = KEYS[sw.kind], V = VEL[sw.kind], t = sw.t, [UP, END, BACK] = TIME[sw.kind]; M.BACK = BACK;
    if (M.id !== sw.id) {
      M.id = sw.id; M.f = M.x; M.l0 = M.l;
      M.fv = M.v.map((v) => Math.max(-3, Math.min(3, v / sw.rate)));
    }
    l = m1(M.l0, 1, ease(t / (sw.kind > 8 ? 0.46 : 0.3)));   // miekka ja kuokka nousevat alhaalta asti: ei nykäystä
    if (t < UP) x = M.f ? M.f.map((a, i) => herm(a, M.fv[i], up[i], 0, UP, t / UP)) : up;
    else if (t < HIT) x = up.map((a, i) => herm(a, 0, hit[i], V[i], HIT - UP, (t - UP) / (HIT - UP)));
    else x = hit.map((a, i) => herm(a, V[i], end[i], 0, END - HIT, cl((t - HIT) / (END - HIT))));
    M.slow = sw.miss ? 0.5 : 1;   // hudin jälkeen ase jää hetkeksi alas ja palaa hitaasti
    M.back = { x, k: Math.max(0, (t - END) / BACK) * M.slow, rate: sw.rate, l };
  } else { M.id = -1; if (M.back) M.back.k += dt * M.back.rate / M.BACK * M.slow; }
  if (M.back && M.back.k > 0) {
    const k = ease(M.back.k), r = flat(base, 0, 0);
    x = M.back.x.map((a, i) => m1(a, r[i], k)); l = M.back.l * (1 - k);
    if (M.back.k >= 1) M.back = null;
  } else if (!sw && M.back) { x = M.back.x; l = M.back.l; }
  const w = Math.max(baseW, l);
  if (dt > 0) M.v = M.x ? x.map((a, i) => (a - M.x[i]) / dt) : new Array(11).fill(0);
  M.x = w > 0.3 ? x : null; M.l = l;
  const two = !!sw && ((sw.kind === 8 && !sw.kilpi && sw.t < 1.22) || (sw.kind === 12 && sw.t < 1.26) || isTwo(sw.kind));   // vasen käsi mukaan varteen vain murskaavassa iskussa
  M.two = cl((M.two || 0) + dt / (two ? 0.2 : -0.24));
  return { P: pose(x), tw: x[9], ln: x[10], w, l, two: ease(M.two) };
}

// Huitaisun jalat: kevyempi ja pehmeämpi painonsiirto kuin kirveellä. [asennon paino, painonsiirto, notkahdus]
export function torchLegs(t) {
  const back = ease(t / UP), go = ease((t - UP + 0.06) / 0.56), off = ease((t - 1.02) / 0.48);
  return [ease(t / 0.3) * (1 - off), (-0.3 * back + 1.1 * go) * (1 - off), (0.02 * back + 0.06 * go) * (1 - off)];
}
// Nuijan jalat: paino takajalalle nostossa ja koko vartalo iskuun; murskaavassa iskussa (n = 2) polvet joustavat syvemmälle
export function clubLegs(t, n) {
  const back = ease(t / 0.54), go = ease((t - 0.5) / 0.5), off = ease((t - 1.12) / 0.38);
  return [ease(t / 0.3) * (1 - off), (-0.45 * back + 1.4 * go) * (1 - off), (0.03 * back + (n === 2 ? 0.1 : 0.055) * go) * (1 - off)];
}
// Jalat ja painonsiirto sarjassa: [asennon paino, painonsiirto, notkahdus] jatkuu edellisen iskun arvoista ja vauhdista
export function chainLegs(rp, id, t, rate, now, dt) {
  const L = rp.tLegs || (rp.tLegs = { x: [0, 0, 0], v: [0, 0, 0], id: -1 });
  if (t < 0) { L.x = [0, 0, 0]; L.v = [0, 0, 0]; L.id = -1; return null; }
  if (L.id !== id) { L.id = id; L.f = L.x; L.fv = L.v.map((v) => v / rate); L.on = L.x[0] > 0.01; }
  const T = 0.6, u = cl(t / T);
  const x = L.on && u < 1 ? now.map((n, i) => herm(L.f[i], L.fv[i], 0, 0, T, u) + n * ease(u)) : now;
  if (dt > 0) L.v = x.map((a, i) => (a - L.x[i]) / dt);
  L.x = x; return x;
}

// Torjunta: soihtu suoralla kädellä edessä. Se keinuu hitaasti ja tasaisesti puolelta toiselle, ei työntöjä (ohje 313).
// clock = juokseva aika, hit = osuman painallus 0-1
export function torchBlock(clock, hit) {
  const s = Math.sin(clock * 1.7) * 0.26 + Math.sin(clock * 2.7 + 1) * 0.07, z = Math.sin(clock * 1.25 + 2) * 0.1, f = Math.sin(clock * 1.05) * 0.12 - hit * 0.8;
  const [o, k, v] = [BLOCK.olka, BLOCK.kyyn, BLOCK.varsi];
  return { olka: [o[0] + f * 0.25, o[1] + s * 0.25, o[2] + f * 0.22 + z * 0.3], kyyn: [k[0], k[1] + s * 0.5, k[2] + z - f * 0.12 + hit * 0.35], varsi: [v[0] + f * 0.4, v[1] + s, v[2] + z * 0.5 - f * 0.2 + hit * 0.3] };
}

// Puukon torjunta: vasen kyynärvarsi edessä (torchLeft), terä sen takana valmiina; osuma painaa molempia kohti rintaa
export function knifeBlock(clock, hit) {
  const s = Math.sin(clock * 1.9) * 0.05, f = -hit * 0.35, [o, k, v] = [KBLOCK.olka, KBLOCK.kyyn, KBLOCK.varsi];
  return { olka: [o[0] + f, o[1] + s, o[2]], kyyn: [k[0] + f * 0.4, k[1] + s, k[2] + hit * 0.2], varsi: [v[0], v[1] + s, v[2]] };
}

// Vasen käsi: torjunnassa kämmen kasvojen edessä kuumuutta vastaan (puukolla kyynärvarsi poikittain kaulan korkeudella), huitoessa sivulla tasapainona
const _t = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion();
const SHIELD = [0.32, -0.08, 0.04], KSHIELD = [0.33, 0.17, -0.1], BALANCE = [0.2, -0.24, -0.26], FLAIL = [0.06, -0.44, -0.04];   // olkapäästä [eteen, oikealle, ylös] (m)
export function torchLeft(rp, facing, w, block, knife = false, flail = 0) {   // flail = hudin horjahdus: käsi levähtää sivulle
  if (w < 0.01 || !bones(rp)) return;
  const up = rp.runBones[6], lo = rp.runBones[7], hand = rp.fHand[0];
  if (!up || !lo || !hand) return;
  const save = [up, lo, hand].map((b) => b.quaternion.clone());
  up.quaternion.copy(rp.runBase[6]); lo.quaternion.copy(rp.runBase[7]); up.parent.updateMatrixWorld(true);
  const F = bodyFrame(rp, facing), d = (o, i) => o.addScaledVector(F.FB, i[0]).addScaledVector(F.side, i[1]).addScaledVector(F.U, i[2]);
  const a = (knife ? KSHIELD : SHIELD).map((v, i) => m1(m1(BALANCE[i], FLAIL[i], flail), v, block));
  up.getWorldPosition(_t); d(_t, a);
  armIK(up, lo, hand, _t, d(_p.set(0, 0, 0), [-0.2, -0.75 + 0.45 * block, -0.7]));
  [up, lo, hand].forEach((b, i) => { _q.copy(b.quaternion); b.quaternion.copy(save[i]).slerp(_q, w); });
  up.updateMatrixWorld(true);
}
