// Keihään pistot (ohje 332). Asennot hahmon katseen suunnissa [eteen, oikealle, ylös] hartioiden keskeltä (axe.js guardArms, facing):
// kärki osoittaa koko ajan viholliseen. Oikea käsi työntää varren tyvestä, ja varsi liukuu vasemman käden läpi.
// Aika t on player.js:n swingT (0-1,5, osuma 0,92).
const GRIP_R = -0.3;   // oikean käden ote varressa (m)
const cl = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { const t = cl(x); return t * t * (3 - 2 * t); };
// [t, oikea käsi 3, varren suunta 3, käsien väli, oikean käden sormet 3, vartalon kierto, kumarrus]
const LEPO = [0.1, 0.22, -0.38, 0.95, -0.24, 0.12, 0.32, 0.1, -0.85, -0.5, -0.38, 0.05];
const PISTOT = [
  [[0, ...LEPO], [0.5, 0.06, 0.24, -0.37, 0.96, -0.24, 0.1, 0.34, 0.1, -0.8, -0.58, -0.52, -0.02], [0.92, 0.34, 0.12, -0.24, 0.99, -0.08, 0.04, 0.2, 0, -0.98, -0.2, 0.12, 0.28],
    [1.02, 0.36, 0.11, -0.24, 0.99, -0.07, 0.03, 0.19, 0, -0.98, -0.2, 0.16, 0.3], [1.5, ...LEPO]],                 // lantiolta suoraan eteen
  [[0, ...LEPO], [0.52, 0.06, 0.25, -0.46, 0.96, -0.24, -0.02, 0.33, 0.1, -0.8, -0.58, -0.54, 0.16], [0.92, 0.32, 0.13, -0.24, 0.95, -0.08, 0.27, 0.2, 0, -0.98, -0.2, 0.14, 0.14],
    [1.02, 0.34, 0.12, -0.22, 0.94, -0.07, 0.3, 0.19, 0, -0.98, -0.2, 0.18, 0.12], [1.5, ...LEPO]],                 // matalalta yläviistoon kohti päätä
];
export function spearMotion(t, n, curve) {
  const x = curve(PISTOT[n % 2], t < 0 ? 1.5 : t), [a, b, c, d, e, f, g] = x, l = Math.hypot(d, e, f), q = g / 2 / l;
  return { G: { c: [a + d * q, b + e * q, c + f * q], dir: [d, e, f], e: x.slice(7, 10), eL: [0.45, 0.85, 0.15], tiltL: 0.35, roll: 0.8, gripR: GRIP_R, gripL: GRIP_R + g, thumb: 1, facing: true }, tw: x[10], ln: x[11] };
}
// Jalat: paino takana vedossa, pitkä askelmainen siirto pistoon
export function spearLegs(t) {
  const back = ease(t / 0.5), go = ease((t - 0.52) / 0.4), off = ease((t - 1.08) / 0.42);
  return [ease(t / 0.3) * (1 - off), (-0.5 * back + 1.9 * go) * (1 - off), (0.03 * back + 0.07 * go) * (1 - off)];
}
