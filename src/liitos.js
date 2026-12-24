// Rakennuspalojen liitoskohdat (ohje 446). Jokainen ehdotus lasketaan naapuripalan omasta paikasta ja suunnasta,
// joten rakennus saa olla missä kulmassa tahansa, ja uusi pala perii sen tason. Tähtäin valitsee lähimmän vapaan kohdan.
//   ehdota(B, id, lista) -> [{ x, y, z, rot, b, w, p }]: b = naapuri, w = lisäpisteet (epätavallisempi kohta), p = pää (-1/1), jonka ympäri seinä kääntyy
//   pisteyta(c, A, o)    -> matka tähtäimestä ehdotuksen laatikkoon (pienin voittaa)
import { BP, ORRET, LATTIAT, LAPPEET, AINE, taysi, puolikas, UPOTUS } from './builds.js';

const RAD = Math.PI / 180;
export const kulma = (r) => ((Math.round(r * 100) / 100) % 360 + 360) % 360;
export const kohtisuora = (a, b) => Math.abs(Math.sin((a - b) * 2 * RAD)) < 1e-3;   // ero on 90 asteen monikerta
// palan paikallinen piste maailmaan ja takaisin
export function ulos(b, lx, lz) { const c = Math.cos(b.rot * RAD), s = Math.sin(b.rot * RAD); return [b.x + lx * c + lz * s, b.z - lx * s + lz * c]; }
export function sisaan(b, x, z) { const c = Math.cos(b.rot * RAD), s = Math.sin(b.rot * RAD), dx = x - b.x, dz = z - b.z; return [dx * c - dz * s, dx * s + dz * c]; }

const PORTAAT = { portaat: 2, portaat1: 1 }, ONPYLVAS = (id) => BP[id].kind === 'post';
const SEINAMAINEN = (id) => !!AINE[id] || id === 'ovi' || id === 'portti';
const SIVUT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const jaot = (h, hb) => h === hb ? [0] : [-0.5, 0.5];   // metrin pala kahden metrin palan rinnalla: kumpi puoli tahansa

export function ehdota(B, id, lista, kaanto = 0, katse = 0) {
  const out = [], kind = BP[id].kind, h = puolikas(id), H = (b) => B.heightOf(b.id);
  const lisaa = (b, lx, y, lz, dr = 0, w = 0, p = 0) => { const [x, z] = ulos(b, lx, lz); out.push({ id, x, y, z, rot: kulma(b.rot + dr), b, w, p }); };
  const orsiKohdalla = (x, z, y) => lista.some((q) => ORRET.has(q.id) && Math.abs(q.y - y) < 0.1 && Math.hypot(q.x - x, q.z - z) < 1.1);
  const T = kaanto * 90;
  for (const b of lista) {
    if (BP[b.id].kind === 'item' || b.id === 'portti' && kind !== 'wall') continue;
    const hb = puolikas(b.id), lattia = LATTIAT.has(b.id), orsi = ORRET.has(b.id), pylvas = ONPYLVAS(b.id), seina = SEINAMAINEN(b.id), lape = LAPPEET.has(b.id), hs = PORTAAT[b.id];
    if (LATTIAT.has(id)) {
      if (lattia) for (const [i, k] of SIVUT) for (const j of jaot(h, hb)) lisaa(b, i ? i * (hb + h) : j, b.y, k ? k * (hb + h) : j, T);
      if (orsi) for (const k of [-1, 1]) for (const j of jaot(h, hb)) lisaa(b, j, b.y + UPOTUS, k * h, T);
      if (seina) { const uppo = B.kehys(b).upoksissa; for (const k of [-1, 1]) for (const j of jaot(h, hb)) { if (!uppo) lisaa(b, j, b.y + H(b), k * h, T); lisaa(b, j, b.y - 0.2, k * h, T, 0.1); } }
      if (pylvas) for (const i of [-1, 1]) for (const k of [-1, 1]) { if (!orsiKohdalla(b.x, b.z, b.y + H(b))) lisaa(b, i * h, b.y + H(b), k * h, T, 0.1); if (!orsiKohdalla(b.x, b.z, b.y)) lisaa(b, i * h, b.y, k * h, T, 0.1); }
      if (hs) for (const j of h === 1 ? [0] : [-0.5, 0.5]) { lisaa(b, j, b.y + hs - 0.2, hs / 2 + h, T); lisaa(b, j, b.y - 0.2, -hs / 2 - h, T, 0.1); }
    } else if (PORTAAT[id]) {
      const n = PORTAAT[id];
      if (lattia) {
        const eteen = Math.round((katse - b.rot) / 90) * 90;   // nousee katseen suuntaan, rulla kääntää
        for (const j of n === 2 || hb < 1 ? [0] : [-0.5, 0.5]) { const a = (eteen + T) * RAD; lisaa(b, Math.sin(a) * j, b.y + 0.2, Math.cos(a) * j, eteen + T); }
        for (const [i, k] of SIVUT) lisaa(b, i * (hb + n / 2), b.y + 0.2 - n, k * (hb + n / 2), Math.atan2(-i, -k) / RAD, 0.05);   // maasta lattialle
      }
      if (hs) { lisaa(b, 0, b.y + hs, (hs + n) / 2); lisaa(b, 0, b.y - n, -(hs + n) / 2); for (const i of [-2, 2]) lisaa(b, i, b.y, 0); }
    } else if (LAPPEET.has(id)) {
      if (lape) for (const [i, k] of SIVUT) {
        // lappeen paikallinen +z nousee. Oma suunta: jatkaa samaan suuntaan, harjan viereen nousu harjaa kohti
        const oma = (b.id === 'harja' && id === 'katto' && k ? (k > 0 ? 180 : 0) : 0) + T, a = oma * RAD, reuna = (q, s) => q === 'harja' ? (s ? 0 : null) : s > 0 ? 1.1 : s < 0 ? 0 : null;
        const e = reuna(b.id, k), f = reuna(id, -Math.round(i * Math.sin(a) + k * Math.cos(a)));
        lisaa(b, i * 2, b.y + (e != null && f != null ? e - f : 0), k * 2, oma, (e == null) !== (f == null) ? 0.4 : 0);
      }
      if (seina || orsi) for (const k of [-1, 1]) for (const j of jaot(1, hb)) lisaa(b, j, b.y + H(b), k, (k > 0 ? 0 : 180) + T, seina && b.id === 'matala' ? 0.1 : 0);
      if (pylvas && !orsiKohdalla(b.x, b.z, b.y + H(b))) for (const i of [-1, 1]) for (const k of [-1, 1]) lisaa(b, i, b.y + H(b), k, (k > 0 ? 0 : 180) + T, 0.1);
      if (lattia && hb === 1) lisaa(b, 0, b.y + 0.2, 0, T, 0.7);
    } else if (kind === 'post') {
      if (lattia) {
        for (const i of [-hb, hb]) for (const k of [-hb, hb]) lisaa(b, i, b.y + 0.2, k);
        if (hb === 1) for (const [i, k] of [...SIVUT, [0, 0]]) lisaa(b, i, b.y + 0.2, k, 0, 0.2);
      }
      if (orsi) for (const i of hb === 1 ? [-1, 0, 1] : [-0.5, 0.5]) { lisaa(b, i, b.y, 0, 0, i ? 0 : 0.15); lisaa(b, i, b.y - B.heightOf(id), 0, 0, 0.2); }
      if (pylvas) { lisaa(b, 0, b.y + H(b), 0); for (const [i, k] of SIVUT) lisaa(b, i * 2, b.y, k * 2, 0, 0.1); }
      if (seina) for (const i of [-hb, hb]) { lisaa(b, i, b.y, 0); lisaa(b, i, b.y + H(b), 0, 0, 0.1); }
    } else if (ORRET.has(id)) {
      if (pylvas) for (const [i, k] of SIVUT) for (const y of [b.y + H(b), b.y]) lisaa(b, i * h, y, k * h, k ? 90 : 0, 0, k ? k : -i);
      if (orsi) {
        for (const i of [-1, 1]) { lisaa(b, i * (hb + h), b.y, 0, 0, 0, -i); for (const k of [-1, 1]) lisaa(b, i * hb, b.y, k * h, 90, 0, k); }
        if (hb === 1) for (const k of [-1, 1]) lisaa(b, 0, b.y, k * h, 90, 0.2, k);
      }
      if (seina) { const uppo = B.kehys(b).upoksissa; for (const j of jaot(h, hb)) { if (!uppo) lisaa(b, j, b.y + H(b), 0); lisaa(b, j, b.y - 0.26, 0, 0, 0.1); } }
      if (lattia) for (const [i, k] of SIVUT) for (const j of jaot(h, hb)) lisaa(b, i ? i * hb : j, b.y - UPOTUS, k ? k * hb : j, i ? 90 : 0);
    } else if (kind === 'wall') {
      if (id === 'paaty' && b.id === 'katto') for (const i of [-1, 1]) lisaa(b, i, b.y, 0, 270);
      if (id === 'harjapaaty' && b.id === 'harja') for (const i of [-1, 1]) lisaa(b, i, b.y, 0, 90);
      const kolmio = id === 'paaty' || id === 'harjapaaty', w = kolmio ? 0.35 : 0;
      if (lattia && !kolmio) {
        for (const [i, k] of SIVUT) for (const j of jaot(h, hb)) lisaa(b, i ? i * hb : j, b.y + 0.2, k ? k * hb : j, i ? 90 : 0);
        if (hb === 1) for (const j of jaot(h, 1)) { lisaa(b, j, b.y + 0.2, 0, 0, 0.3); lisaa(b, 0, b.y + 0.2, j, 90, 0.3); }
      }
      if (seina || id === 'aita' && b.id === 'aita') {
        for (const i of [-1, 1]) { lisaa(b, i * (hb + h), b.y, 0, 0, w, -i); if (!kolmio) for (const k of [-1, 1]) lisaa(b, i * hb, b.y, k * h, 90, 0.05, k); }
        if (seina && b.id !== 'portti') { for (const j of jaot(h, hb)) lisaa(b, j, b.y + H(b), 0, 0, w); if (hb === 1 && !kolmio) for (const k of [-1, 1]) lisaa(b, 0, b.y, k * h, 90, 0.3, k); }
      }
      if (orsi) for (const j of jaot(h, hb)) { lisaa(b, j, b.y + 0.26, 0, 0, w); if (taysi(id)) lisaa(b, j, b.y - 2, 0); }
      if (pylvas && !kolmio) for (const [i, k] of SIVUT) lisaa(b, i * h, b.y, k * h, k ? 90 : 0, 0, k ? k : -i);
    }
  }
  // katto ja ylempi lattia mieluummin talon päälle kuin sen ulkopuolelle
  if (LAPPEET.has(id) || LATTIAT.has(id)) { const L = lista.filter((b) => LATTIAT.has(b.id)); for (const c of out) if (SEINAMAINEN(c.b.id) || ORRET.has(c.b.id) || ONPYLVAS(c.b.id)) if (!L.some((b) => b.y < c.y - 1 && b.y > c.y - 4 && B.kohdalla(b, c.x, c.z, -0.1))) c.w += 0.25; }
  return out;
}

// seinä kääntyy päänsä ympäri: p = -1 tai 1 (palan paikallinen pää), aste = käännös
export function kaannaPaasta(c, p, aste, h) {
  const [px, pz] = ulos(c, p * h, 0), r = kulma(c.rot + aste), a = r * RAD;
  return { ...c, x: px - p * h * Math.cos(a), z: pz + p * h * Math.sin(a), rot: r };
}

const LAATIKOT = new Map();
function laatikko(id, H) {
  if (!LAATIKOT.has(id)) {
    const c = BP[id].leaf || BP[id].cols, q = c.length ? c.reduce((e, b) => [0, 1, 2, 3, 4, 5].map((i) => i < 3 ? Math.min(e[i], b[i]) : Math.max(e[i], b[i]))) : [-1, 0, -1, 1, H, 1];
    LAATIKOT.set(id, q);
  }
  return LAATIKOT.get(id);
}
export function pisteyta(c, A, o, H) {
  const L = laatikko(c.id, H), d = A.d, [ox, oz] = sisaan(c, o.x, o.z), a = c.rot * RAD, cs = Math.cos(a), sn = Math.sin(a), dx = d.x * cs - d.z * sn, dz = d.x * sn + d.z * cs, oy = o.y - c.y;
  const kx = (L[0] + L[3]) / 2, ky = (L[1] + L[4]) / 2, kz = (L[2] + L[5]) / 2, lattia = LATTIAT.has(c.id), pala = !!A.b && !LAPPEET.has(c.id);
  const T = A.vain ? 14 : A.P.distanceTo(o); let s = Infinity;
  // katse kulkee ehdotuksen läpi ennen osumaa
  let t0 = 0, t1 = T + 0.3;
  for (const [p, v, lo, hi] of [[ox, dx, L[0], L[3]], [oy, d.y, L[1], L[4]], [oz, dz, L[2], L[5]]]) {
    if (Math.abs(v) < 1e-9) { if (p < lo || p > hi) t1 = -1; continue; }
    const u = (lo - p) / v, w = (hi - p) / v; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w));
  }
  if (t0 <= t1 && t0 > 0.3) s = (lattia ? 0.02 : pala ? 0.45 : 0.12) + 0.015 * t0 + 0.12 * Math.hypot(ox + dx * t0 - kx, oy + d.y * t0 - ky, oz + dz * t0 - kz);
  if (!A.vain) {
    // osumakohta, vähän katseen suuntaan: palan yläpinnalta valitaan edessä oleva reuna
    const k = pala && A.n && A.n[1] > 0.5 ? 0.3 / Math.max(0.3, Math.hypot(d.x, d.z)) : 0, [px, pz] = sisaan(c, A.P.x + d.x * k, A.P.z + d.z * k), py = A.P.y - c.y;
    const e = Math.hypot(Math.max(L[0] - px, 0, px - L[3]), Math.max(L[1] - py, 0, py - L[4]), Math.max(L[2] - pz, 0, pz - L[5]));
    s = Math.min(s, e + 0.12 * Math.hypot(px - kx, py - ky, pz - kz));
  }
  return s + c.w;
}
