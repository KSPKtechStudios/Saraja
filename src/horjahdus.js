// Horjahdus (ohje 422, vaihe 3): jokainen aseen osuma täyttää vihollisen mittaria aseen painon verran (WEAPONS.paino). Täysi mittari
// horjauttaa ja katkaisee aloitetunkin hyökkäyksen, yksi kevyt osuma ei. Mittari tyhjenee, kun iskuihin tulee tauko, ja horjahduksen
// jälkeen se täyttyy hetken hitaammin, joten vihollista ei voi hakata jatkuvaan horjahdukseen. Liekit ja piikit eivät täytä mittaria.
import { osuma } from './plates.js';
const TAUKO = 2.6, LASKU = 30, KESTO = 5, HIDAS = 0.5;   // s ennen laskua, laskunopeus (1/s), horjahduksen jälkeinen sietoaika (s) ja sen kerroin
// Palauttaa true, kun osuma horjauttaa. raja = kuinka paljon painoa vihollinen kestää
export function horju(o, raja) {
  if (!osuma.paino) return false;
  o.horjT = 0; o.horj = (o.horj || 0) + osuma.paino * (o.sieto > 0 ? HIDAS : 1);
  if (o.horj < raja) return false;
  o.horj = 0; o.sieto = KESTO; osuma.horjui = true; return true;
}
// Pieni nytkähdys jokaisesta osumasta iskun suuntaan (kx, kz = maailman suunta)
export function nytkayta(o, kx, kz, paino = osuma.paino) {
  if (!paino) return;
  const l = Math.hypot(kx, kz); if (l < 1e-4) return;
  o.nyt = { t: 0, x: kx / l, z: kz / l, a: 0.07 + 0.11 * Math.min(1, paino / 40) };
}
// Joka kuvassa: mittari ja nytkähdyksen kallistus [eteen, sivulle] (rad) olennon omassa suunnassa
export function horjuAika(o, dt) {
  if (o.sieto > 0) o.sieto -= dt;
  if (o.horj > 0 && (o.horjT += dt) > TAUKO) o.horj = Math.max(0, o.horj - LASKU * dt);
  const N = o.nyt; if (!N) return [0, 0];
  N.t += dt; const u = N.t / 0.3; if (u >= 1) { o.nyt = null; return [0, 0]; }
  const e = N.a * Math.sin(Math.PI * Math.sqrt(u)), s = Math.sin(o.facing), c = Math.cos(o.facing);
  return [e * (N.x * s + N.z * c), -e * (N.x * c - N.z * s)];
}
