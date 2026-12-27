// Kilpi kädessä (valittuna oikeassa, F:llä vasemmassa) sekä lapion ja kuokan kahden käden isku. Asennot kuten axe.js GUARDS: vartalon suunnissa
// [eteen, oikealle, ylös] hartioiden keskeltä. Aika t on player.js:n swingT (0-1,5, osuma 0,92).
import { shieldArm } from './axe.js';

export const KILVET = ['puukilpi', 'sarvikilpi'], isKilpi = (k) => KILVET.includes(k);
export const LEFT_ITEMS = [...KILVET, 'soihtu', 'sammunutsoihtu'];   // vasempaan käteen (F)

export const isDig = (k) => k === 'kivilapio' || k === 'kivikuokka';
// näiden kanssa vasen käsi on varattu, joten kilpi on selässä
export const TWO_HANDED = new Set(['kivikirves', 'hiottukirves', 'sarvikuokka', 'keihas', 'jousi', 'kivilapio', 'kivikuokka']);

const cl = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { const t = cl(x); return t * t * (3 - 2 * t); };
// Käyrä avainkohtien [t, arvot...] läpi ilman ylitystä: vauhti on jatkuva, ääripäissä nolla
export function curve(K, t) {
  const n = K.length; if (t <= K[0][0]) return K[0].slice(1); if (t >= K[n - 1][0]) return K[n - 1].slice(1);
  let i = 0; while (K[i + 1][0] < t) i++;
  const slope = (a, j) => (K[a + 1][j] - K[a][j]) / (K[a + 1][0] - K[a][0]);
  const vel = (a, j) => { if (a === 0 || a === n - 1) return 0; const p = slope(a - 1, j), q = slope(a, j); return p * q <= 0 ? 0 : 2 * p * q / (p + q); };
  const T = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / T, u2 = u * u, u3 = u2 * u;
  return K[i].slice(1).map((_, m) => { const j = m + 1; return K[i][j] * (2 * u3 - 3 * u2 + 1) + vel(i, j) * T * (u3 - 2 * u2 + u) + K[i + 1][j] * (3 * u2 - 2 * u3) + vel(i + 1, j) * T * (u3 - u2); });
}

// ---------- Kilpi ----------
// p = nyrkin paikka (m), f = kämmenen suunta ranteesta rystysiin, h = kilven yläreunan suunta
const KANTO_P = { p: [0.17, -0.37, -0.54], f: [0.62, 0.2, -0.76], h: [0.78, -0.06, 0.62] };   // käsi rentona sivulla, kyynärvarsi kilven suuntaisesti
const VALMIUS = { p: [0.3, -0.24, -0.2], f: [0.45, 0.88, 0.06], h: [-0.12, 0, 1] };      // vartalon edessä vasemmalla, kun oikea käsi lyö
const SUOJA = { p: [0.37, -0.05, -0.05], f: [0.06, 1, 0.12], h: [-0.16, -0.1, 1] };       // rinnan ja leuan edessä, silmät näkevät yli
// Hirvensarvikilpi on lähes miehen mittainen: kyykistytään sen taakse, ja silmät näkevät juuri reunan yli
// Kannetaan pystyssä kyljellä kyynärpää koukussa: riippuvassa kädessä pitkä kilpi kääntyisi poikittain
const KANTO_S = { p: [0.27, -0.37, -0.37], f: [0.93, 0.19, -0.3], h: [0.3, -0.05, 0.95] };
const VALMIUS_S = { p: [0.31, -0.25, -0.27], f: [0.45, 0.88, 0.06], h: [-0.1, -0.04, 1] };
const SUOJA_S = { p: [0.37, -0.03, -0.2], f: [0.05, 1, 0.08], h: [-0.1, -0.05, 1] };
// työntö: [t, eteen, oikealle, ylös, f eteen, f oikealle, h eteen, vartalon kierto, kumarrus]
const TYONTO = [
  [0, 0.3, -0.24, -0.2, 0.45, 0.88, -0.12, 0, 0], [0.5, 0.2, -0.17, -0.13, 0.25, 0.95, -0.2, 0.34, -0.05], [0.92, 0.47, -0.02, -0.04, 0.3, 0.95, 0.06, -0.3, 0.2],
  [1.08, 0.5, 0, -0.05, 0.32, 0.95, 0.1, -0.34, 0.22], [1.5, 0.3, -0.24, -0.2, 0.45, 0.88, -0.12, 0, 0],
];
// Rynnäkkö: kilpi vedetään rintaa vasten, ja koko paino työntää ristissä olevat sarvet suoraan eteen; lopuksi piikit nostavat ylös
const PUSKU = [
  [0, 0.31, -0.25, -0.27, 0.45, 0.88, -0.1, 0, 0], [0.5, 0.21, -0.16, -0.24, 0.2, 0.96, -0.12, 0.28, -0.1], [0.76, 0.34, -0.07, -0.22, 0.2, 0.97, 0.1, 0.02, 0.18],
  [0.92, 0.5, -0.02, -0.17, 0.2, 0.97, 0.2, -0.24, 0.32], [1.12, 0.47, -0.02, -0.02, 0.24, 0.96, -0.2, -0.22, 0.08], [1.5, 0.31, -0.25, -0.27, 0.45, 0.88, -0.1, 0, 0],
];
export function bashMotion(t, k) {
  const [a, b, c, fe, fo, he, tw, ln] = curve(k === 'sarvikilpi' ? PUSKU : TYONTO, t);
  return { S: { p: [a, b, c], f: [fe, fo, 0.06], h: [he, 0, 1] }, tw, ln, w: ease(t / 0.25) * (1 - ease((t - 1.12) / 0.38)) };
}
export const kilpiLegs = (block) => [block, -0.15 * block, 0.05 * block];   // kyykky hirvensarvikilven takana
export function bashLegs(t) {
  const back = ease(t / 0.5), go = ease((t - 0.46) / 0.5), off = ease((t - 1.08) / 0.42);
  return [ease(t / 0.3) * (1 - off), (-0.4 * back + 1.5 * go) * (1 - off), (0.03 * back + 0.05 * go) * (1 - off)];
}
const mix = (A, B, k) => { const o = {}; for (const n of ['p', 'f', 'h']) o[n] = A[n].map((v, i) => v + (B[n][i] - v) * k); return o; };
// block = suojan paino, ready = lyövän käden aikainen valmius, bash = työntö tai null, hit = osuma suojaan (+) tai torjunnan sysäys (-)
export function shieldPose(rp, facing, block, ready, bash, hit, clock, k, own = 1, sd = 0) {   // own = kantoasennon paino, sd 1 = oikea käsi (peilikuva)
  const big = k === 'sarvikilpi'; if (big) hit *= 0.6;   // raskas kilpi antaa iskussa vähemmän periksi
  let S = big ? mix(mix(KANTO_S, VALMIUS_S, ready), SUOJA_S, block) : mix(mix(KANTO_P, VALMIUS, ready), SUOJA, block), w = Math.max(own, block, ready);
  {   // askelten keinunta, vaimenee suojassa
    const C = rp.carry || { f: 0, u: 0, vf: 0 }, q = (1 - block) * (1 - ready), c = (x, m) => Math.max(-m, Math.min(m, x || 0));
    S.p = [S.p[0] - 0.1 * c(C.f, 0.5) * q, S.p[1], S.p[2] + 0.06 * c(C.u, 0.5) * q + Math.sin(clock * 2) * 0.003 * q]; S.h = [S.h[0] + 0.05 * c(C.vf, 3) * q, S.h[1], S.h[2]];
  }
  if (bash) { S = mix(S, bash.S, bash.w); w = Math.max(w, bash.w); }
  const br = Math.sin(clock * 2) * 0.005 * block, l = block * (rp.loysaW || 0);
  if (l > 0) { const v = Math.sin(clock * 3.4) * 0.012; S.p = [S.p[0] - 0.07 * l, S.p[1] - 0.03 * l, S.p[2] + (v - 0.13) * l]; S.h = [S.h[0] + 0.3 * l, S.h[1] - 0.35 * l, S.h[2]]; }   // väsynyt käsi: kilpi painuu ja kallistuu
  S.p = [S.p[0] - 0.1 * hit * block, S.p[1], S.p[2] + br - 0.03 * hit * block]; S.h = [S.h[0] - 0.22 * hit * block, S.h[1], S.h[2]];
  if (sd) for (const n of ['p', 'f', 'h']) S[n] = [S[n][0], -S[n][1], S[n][2]];
  S.taka = -0.17;
  shieldArm(rp, facing, w, S, clock, sd);
}

// ---------- Soihtu vasemmassa kädessä ----------
// Kannetaan pystyssä edessä vasemmalla, kaukana hiuksista. Torjunnassa liekki työnnetään esteeksi eteen ja se keinuu hitaasti.
const KANTO = { p: [0.36, -0.27, -0.27], f: [0.86, 0.3, 0.12], h: [0.1, -0.1, 1] };
const ESTE = { p: [0.54, -0.1, -0.12], f: [0.72, 0.62, 0.05], h: [0.3, 0.3, 0.9] };
export function torchPoseL(rp, facing, w, block, hit, clock) {
  const S = mix(KANTO, ESTE, block), C = rp.carry || { f: 0, u: 0, vf: 0 }, k = 1 - block, c1 = (x, m) => Math.max(-m, Math.min(m, x || 0));
  const s = Math.sin(clock * 1.7) * block, z = Math.sin(clock * 1.25 + 2) * block;
  S.p = [S.p[0] - 0.12 * c1(C.f, 0.5) * k - 0.1 * hit * block, S.p[1] + 0.05 * s, S.p[2] + 0.06 * c1(C.u, 0.5) * k + 0.02 * z + Math.sin(clock * 2) * 0.004];
  S.h = [S.h[0] + 0.03 * c1(C.vf, 3) * k - 0.35 * hit * block, S.h[1] + 0.22 * s, S.h[2]];
  shieldArm(rp, facing, w, S, clock);
}

// ---------- Lapio (kuokan isku on torchfight.js:ssä) ----------
// [t, c eteen, c oikealle, c ylös, varsi eteen, oikealle, ylös, terä eteen, oikealle, ylös, vartalon kierto, kumarrus]
const LAPIO = [
  [0, 0.32, 0.14, -0.46, 0.85, -0.35, -0.38, 0.45, 0, 0.88, 0, 0],
  [0.5, 0.31, 0.16, -0.4, 0.7, -0.3, -0.65, 0.68, 0, 0.72, -0.22, 0.12],       // vedetään taakse, kärki maata kohti
  [0.92, 0.4, 0.08, -0.43, 0.52, -0.12, -0.84, 0.85, 0, 0.52, 0.04, 0.46],          // lapa painuu maahan
  [1.02, 0.41, 0.08, -0.45, 0.55, -0.12, -0.82, 0.83, 0, 0.55, 0.06, 0.5],
  [1.26, 0.35, 0.11, -0.44, 0.93, -0.25, -0.2, 0.22, 0, 0.98, 0.2, 0.26],                // väännetään ja nostetaan
  [1.5, 0.32, 0.14, -0.46, 0.9, -0.3, -0.24, 0.28, 0, 0.94, 0, 0],
];
export function digMotion(t, jatko = 0, w0 = 0) {   // jatko ja w0 kuten louhinnassa
  const n = LAPIO.length - 1, x = curve(jatko > 0 ? [...LAPIO.slice(0, n), LAPIO[n].map((v, i) => i ? v + (LAPIO[0][i] - v) * jatko : v)] : LAPIO, t);
  return { G: { c: x.slice(0, 3), dir: x.slice(3, 6), e: x.slice(6, 9), gripR: -0.505, gripL: -0.265, thumb: 1, roll: 1, kahva: true }, tw: x[9], ln: x[10], w: Math.max(w0, ease(t / 0.28)) * (1 - ease((t - 1.2) / 0.3) * (1 - jatko)) };
}
export function digLegs(t, held, jatko = 0, w0 = 0) {
  const go = ease((t - 0.5) / 0.45), back = held === 'kivikuokka' ? ease(t / 0.55) * 0.4 : 0.15 * ease(t / 0.5), off = ease((t - 1.1) / 0.4);
  return [Math.max(w0, ease(t / 0.3)) * (1 - off * (1 - jatko)), (-back + 1.1 * go) * (1 - off), (held === 'kivikuokka' ? 0.32 : 0.13) * go * (1 - off)];
}
