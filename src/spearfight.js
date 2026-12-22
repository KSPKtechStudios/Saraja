// Keihään pistot (ohje 332). Asennot hahmon katseen suunnissa [eteen, oikealle, ylös] hartioiden keskeltä (axe.js guardArms, facing):
// kärki osoittaa koko ajan viholliseen. Oikea käsi työntää varren tyvestä, ja varsi liukuu vasemman käden läpi.
// Aika t on player.js:n swingT (0-1,5, osuma 0,92).
const GRIP_R = -0.3;   // oikean käden ote varressa (m)
const cl = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { const t = cl(x); return t * t * (3 - 2 * t); };
// [t, oikea käsi 3, varren suunta 3, käsien väli, oikean käden sormet 3, vartalon kierto, kumarrus]
const LEPO = [0.04, 0.23, -0.36, 0.94, -0.3, 0.1, 0.32, 0.4, -0.1, -0.92, -0.38, 0.05];
const PISTOT = [
  [[0, ...LEPO], [0.5, 0.0, 0.25, -0.35, 0.95, -0.28, 0.1, 0.34, 0.35, -0.1, -0.95, -0.52, -0.02], [0.92, 0.32, 0.05, -0.2, 0.99, -0.1, 0.03, 0.18, 0.45, -0.35, -0.82, 0.12, 0.28],
    [1.02, 0.34, 0.04, -0.2, 0.99, -0.09, 0.02, 0.17, 0.45, -0.35, -0.82, 0.16, 0.3], [1.5, ...LEPO]],                 // lantiolta suoraan eteen
  [[0, ...LEPO], [0.52, 0.0, 0.26, -0.46, 0.96, -0.26, -0.02, 0.33, 0.35, -0.05, -0.95, -0.54, 0.16], [0.92, 0.3, 0.06, -0.2, 0.95, -0.1, 0.27, 0.19, 0.5, -0.4, -0.75, 0.14, 0.14],
    [1.02, 0.32, 0.05, -0.18, 0.94, -0.09, 0.3, 0.18, 0.5, -0.4, -0.75, 0.18, 0.12], [1.5, ...LEPO]],                 // matalalta yläviistoon kohti päätä
];
export function spearMotion(t, n, curve) {
  const x = curve(PISTOT[n % 2], t < 0 ? 1.5 : t), [a, b, c, d, e, f, g] = x, l = Math.hypot(d, e, f), q = g / 2 / l;
  return { G: { c: [a + d * q, b + e * q, c + f * q], dir: [d, e, f], e: x.slice(7, 10), eL: [0.45, 0.85, 0.15], gripR: GRIP_R, gripL: GRIP_R + g, thumb: 1, facing: true }, tw: x[10], ln: x[11] };
}
// Jalat: paino takana vedossa, pitkä askelmainen siirto pistoon
export function spearLegs(t) {
  const back = ease(t / 0.5), go = ease((t - 0.52) / 0.4), off = ease((t - 1.08) / 0.42);
  return [ease(t / 0.3) * (1 - off), (-0.5 * back + 1.9 * go) * (1 - off), (0.03 * back + 0.07 * go) * (1 - off)];
}
