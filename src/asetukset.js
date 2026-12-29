// Pelin asetukset: arvot, oletukset, grafiikan tasot ja tallennus selaimeen. Valikko on asetusui.js:ssä.
// A on aina ajan tasalla; aseta(k, v) tallentaa ja kertoo muutoksesta kuuntelijoille (main.js sovella, audio.js, input.js).

const AVAIN = 'saraja-asetukset';
// Kosketuslaite tunnistetaan automaattisesti (karkea osoitin = sormi); pakotus osoitteella ?mobiili=1 tai ?mobiili=0
export function isTouchDevice() {
  try {
    const q = new URLSearchParams(location.search).get('mobiili');
    if (q === '1') return true;
    if (q === '0') return false;
  } catch { /* ei osoitetta (esim. upotettu) */ }
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const fine = typeof matchMedia === 'function' && matchMedia('(any-pointer: fine)').matches;
  return coarse || ((navigator.maxTouchPoints || 0) > 0 && !fine);
}
export const kosketus = isTouchDevice();

// ---------- grafiikan tasot ----------
export const EFEKTIT = ['volumetric', 'ssao', 'ssr', 'dof', 'bloom', 'smaa', 'grain'];
const taso = (jalki, ef, muut) => ({ jalki, ...Object.fromEntries(EFEKTIT.map((k) => [k, ef.includes(k)])), tarkkuus: 100, ...muut });
// Kuvan ilme kuuluu tasoon (ohje 610): korkea ja ultra dramaattisia, kevyemmät hillittyjä
const HILLITTY = { ilme: 'kiillotettu', pilvivarjot: 'hennot', sadevoima: 'tavalliset', sadetaso: 'normaali' }, DRAAMA = { ilme: 'dramaattinen', pilvivarjot: 'vahvat', sadevoima: 'vahvat', sadetaso: 'runsas' };
export const TASOT = {
  kevyt: taso(false, [], { ...HILLITTY, sadetaso: 'vahan', tarkkuus: 80, varjot: 'matala', ruoho: 'vahan', nakyvyys: 'lyhyt', kauko: 'pois' }),
  matala: taso(true, [], { ...HILLITTY, varjot: 'keski', ruoho: 'normaali', nakyvyys: 'pitka', kauko: 'lyhyt' }),
  keski: taso(true, ['ssr', 'bloom', 'smaa'], { ...HILLITTY, varjot: 'keski', ruoho: 'normaali', nakyvyys: 'pitka', kauko: 'keski' }),
  korkea: taso(true, ['volumetric', 'ssao', 'ssr', 'bloom', 'smaa'], { ...DRAAMA, varjot: 'korkea', ruoho: 'normaali', nakyvyys: 'pitka', kauko: 'keski' }),
  ultra: taso(true, ['volumetric', 'ssao', 'ssr', 'bloom', 'smaa'], { ...DRAAMA, varjot: 'korkea', ruoho: 'paljon', nakyvyys: 'pitka', kauko: 'pitka' }),
};
export const VARJOT = { pois: 0, matala: 1024, keski: 2048, korkea: 4096 };
export const RUOHO = { pois: -100, vahan: 26, normaali: 46, paljon: 66 };        // säde (m)
export const NAKYVYYS = { lyhyt: 3, keski: 4, pitka: 5, kaukas: 7 };              // lohkoja (48 m)
export const KAUKO = { pois: 0, lyhyt: 1000, keski: 1600, pitka: 2400 };         // kaukomaiseman säde (m)

const RAUHA = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } })();
export const OLETUS = {
  kuva: { ...TASOT[kosketus ? 'matala' : 'korkea'], liikesumu: false, nakokentta: 60, kirkkaus: 100, katto: 0, fps: false, autotarkkuus: true, pikselit: 1 },
  ohjaus: { tahtaysapu: true, herkkyys: 100, kaanteinen: false, rulla: 'kamera', rakkamera: 'oikea', korkeusviivat: true, lapioTaso: true, lapioRuutu: 'pois', lapioMuoto: 'pyorea', lapioKoko: 'keski', lapioAskel: 25, kuokkaTartu: true, kuokkaKoko: 'keski', hiivi: 'kytkin', juoksu: 'pito', napkoko: 100, napnak: 100, napit: {} },
  aani: { aanet: true, paa: 100, musiikki: 70, tehosteet: 70, ymparisto: 70, valikot: 70, tausta: true },
  peli: { hud: 100, vihjeet: true, minikartta: true, kyltit: true, luvut: true, tarahdys: !RAUHA, rauha: RAUHA, valahdykset: !RAUHA, kehittaja: false },
};
const KAIKKI = Object.assign({}, ...Object.values(OLETUS));

export const A = { ...KAIKKI };
const kuulijat = [];
export const onAsetus = (f) => kuulijat.push(f);

(() => {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(AVAIN)); } catch { /* rikki tai ei lupaa: oletukset */ }
  if (!d || typeof d !== 'object') {   // ennen versiota 0.102: vain tehosteet ja kevyt tila
    d = {};
    try {
      const g = JSON.parse(localStorage.getItem(kosketus ? 'saraja-gfx-m' : 'saraja-gfx3') || '{}');
      for (const k of EFEKTIT) if (typeof g[k] === 'boolean') d[k] = g[k];
      if (localStorage.getItem('saraja-quality2') === 'kevyt') { d.jalki = false; d.ruoho = 'vahan'; }
    } catch { /* oletukset */ }
  }
  for (const k in KAIKKI) if (typeof d[k] === typeof KAIKKI[k] && d[k] !== null) A[k] = d[k];
  if (!(A.varjot in VARJOT)) A.varjot = 'korkea';
  if (!(A.ruoho in RUOHO)) A.ruoho = 'normaali';
  if (!(A.nakyvyys in NAKYVYYS)) A.nakyvyys = 'pitka';
  if (!['ennallaan', 'kiillotettu', 'dramaattinen'].includes(A.ilme)) A.ilme = KAIKKI.ilme;
  if (!['pois', 'hennot', 'vahvat'].includes(A.pilvivarjot)) A.pilvivarjot = KAIKKI.pilvivarjot;
  if (!['hennot', 'tavalliset', 'vahvat'].includes(A.sadevoima)) A.sadevoima = KAIKKI.sadevoima;
  if (!['vahan', 'normaali', 'runsas'].includes(A.sadetaso)) A.sadetaso = KAIKKI.sadetaso;
  if (!(A.kauko in KAUKO)) A.kauko = 'keski';
  // vanhassa tallennuksessa ei ole kaukomaisemaa eikä ilmettä: ne otetaan siitä tasosta, joka pelaajalla oli käytössä
  if (!(d.versio >= 2) && A.nakyvyys === 'kaukas' && A.ruoho === 'paljon') A.nakyvyys = 'pitka';
  if (d.versio === 2 && A.nakyvyys === 'kaukas' && Object.keys(TASOT.ultra).every((k) => k === 'nakyvyys' || k === 'sadetaso' || A[k] === TASOT.ultra[k])) A.nakyvyys = 'pitka';   // ultra ennen versiota 0.125.1
  if (!(d.versio >= 2)) {
    const uudet = ['kauko', 'ilme', 'pilvivarjot', 'sadevoima', 'sadetaso'], t = Object.values(TASOT).find((q) => Object.keys(q).every((k) => uudet.includes(k) || q[k] === A[k]));
    if (t) for (const k of uudet) if (!(k in d)) A[k] = t[k];
  }
  if (!(d.versio >= 4)) { const t = Object.values(TASOT).find((q) => Object.keys(q).every((k) => k === 'sadetaso' || q[k] === A[k])); if (t) A.sadetaso = t.sadetaso; }   // sateen määrä tuli versiossa 0.128
})();

function talteen() {
  const d = { versio: 4 };
  for (const k in KAIKKI) if (JSON.stringify(A[k]) !== JSON.stringify(KAIKKI[k])) d[k] = A[k];   // vain oletuksesta poikkeavat
  try { localStorage.setItem(AVAIN, JSON.stringify(d)); } catch { /* ei tallennustilaa */ }
}
export function aseta(k, v) { if (A[k] === v) return; A[k] = v; talteen(); kuulijat.forEach((f) => f(k)); }
// monta kerralla (taso tai oletukset): kuuntelijat saavat jokaisen muuttuneen
export function asetaMonta(o) {
  const m = Object.keys(o).filter((k) => JSON.stringify(A[k]) !== JSON.stringify(o[k]));
  if (!m.length) return;
  for (const k of m) A[k] = o[k];
  talteen(); m.forEach((k) => kuulijat.forEach((f) => f(k)));
}
export const palauta = (osa) => asetaMonta(osa ? OLETUS[osa] : KAIKKI);
export const oletuksissa = (osa) => Object.keys(OLETUS[osa]).every((k) => JSON.stringify(A[k]) === JSON.stringify(OLETUS[osa][k]));

// käytössä oleva taso tai 'oma'
export const nykyinenTaso = () => Object.keys(TASOT).find((t) => Object.entries(TASOT[t]).every(([k, v]) => A[k] === v)) || 'oma';
// pikanäppäin: kevyt taso ja takaisin omiin asetuksiin
let ennen = null;
export function vaihdaKevyt() {
  if (nykyinenTaso() === 'kevyt') { asetaMonta(ennen || TASOT[kosketus ? 'matala' : 'korkea']); ennen = null; return false; }
  ennen = Object.fromEntries(Object.keys(TASOT.kevyt).map((k) => [k, A[k]]));
  asetaMonta(TASOT.kevyt); return true;
}
