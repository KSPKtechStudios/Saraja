// Taistelun jalkatyö (ohje 437). Asento pysyy koko iskusarjan ajan: paino ja polvet jatkavat jousella siitä missä ovat, eivätkä ala
// joka iskulla alusta. Jalkaterät ovat kiinni maassa, ja kun vartalo siirtyy tai kääntyy, jalat astuvat vuorotellen perässä.
const PITO = 0.8;                         // s: kuinka kauan asento säilyy viimeisen iskun jälkeen
const ETEEN = [0.1, -0.09], SIVU = 0.1;   // lepopaikat: vasen jalka edessä (m), reisien sivukulma (rad)
const KYNNYS = 0.13, ASKEL_T = 0.2, VENY = 0.34;   // m: milloin astutaan; s: askeleen kesto; m: pisin ero lepopaikasta
const cl = (x) => Math.max(0, Math.min(1, x)), ss = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
// kriittisesti vaimennettu jousi (ei heilahda yli, toimii kaikilla ruudunpäivitysnopeuksilla)
function jousi(J, n, maali, om, dt) { const v = n + 'v', y = J[n] - maali, e = Math.exp(-om * dt), t = (J[v] + om * y) * dt; J[v] = (J[v] - om * t) * e; J[n] = maali + (y + t) * e; return J[n]; }

// isku = [paino, painonsiirto, notkahdus] tai null, vapaa = 0-1 (seisooko hahmo), leg = jalan mitat.
// Palauttaa { w, kanta, drive, dip, leg: [{ z, y, kp, ab }] }: z = jalkaterä eteen lantiosta (m), y = nosto (m), kp = kantapään nousu 0-1, ab = reisi sivulle (rad)
export function taisteluJalat(rp, isku, pos, facing, vel, vapaa, leg, dt) {
  const J = rp.tj || (rp.tj = { w: 0, wv: 0, d: 0, dv: 0, p: 0, pv: 0, pito: 0, k: 0, kv: 0, f: null, vuoro: 0 });
  J.pito = isku ? PITO : Math.max(0, J.pito - dt);
  jousi(J, 'w', J.pito > 0 ? 1 : 0, J.pito > 0 ? 15 : 6, dt); jousi(J, 'd', isku ? isku[1] : 0, isku ? 19 : 8, dt); jousi(J, 'p', isku ? isku[2] : 0, isku ? 17 : 8, dt);
  const s = Math.sin(facing), c = Math.cos(facing), pit = leg.L1 + leg.L2;
  const lepo = (i) => { const sv = (i ? -1 : 1) * SIVU * pit; return [pos.x + s * ETEEN[i] + c * sv, pos.z + c * ETEEN[i] - s * sv]; };
  if (!J.f || J.w < 0.02 || vapaa < 0.05) J.f = [0, 1].map((i) => { const [x, z] = lepo(i); return { x, z, t: -1 }; });
  const ero = J.f.map((f, i) => { const [x, z] = lepo(i); return Math.hypot(f.x - x, f.z - z); });
  if (J.f.every((f) => f.t < 0 || f.t > 0.7)) {   // toinen jalka saa lähteä, kun edellinen on laskeutumassa
    let i = ero[0] > ero[1] + 0.02 ? 0 : ero[1] > ero[0] + 0.02 ? 1 : J.vuoro; if (J.f[i].t >= 0) i = 1 - i;
    if (ero[i] > KYNNYS && J.f[i].t < 0) { const f = J.f[i]; f.t = 0; f.x0 = f.x; f.z0 = f.z; f.h = 0.03 + Math.min(0.05, ero[i] * 0.15); J.vuoro = 1 - i; }
  }
  const out = J.f.map((f, i) => {
    const [x, z] = lepo(i); let y = 0;
    if (f.t >= 0) {
      f.t += dt / ASKEL_T; const k = ss(f.t), e = 0.07; f.x = f.x0 + (x + vel.x * e - f.x0) * k; f.z = f.z0 + (z + vel.z * e - f.z0) * k; y = f.h * Math.sin(Math.PI * cl(f.t));
      if (f.t >= 1) { f.t = -1; f.osui = true; }   // askeleet.js soittaa äänen
    }
    let dx = f.x - x, dz = f.z - z; const m = Math.hypot(dx, dz); if (m > VENY) { dx *= VENY / m; dz *= VENY / m; f.x = x + dx; f.z = z + dz; }
    const ze = ETEEN[i] + dx * s + dz * c, kp = ss((-ze - 0.1) / 0.3) * (f.t >= 0 ? 1 - ss(f.t * 1.4) : 1);   // taakse jäävän jalan kantapää nousee: polvi ei ojennu lukkoon
    return { z: ze, y: y + 0.11 * kp, kp, ab: Math.max(-0.08, Math.min(0.42, SIVU + (i ? -1 : 1) * (dx * c - dz * s) / pit)) };
  });
  jousi(J, 'k', J.f[1].t >= 0 ? 0 : Math.max(0, J.d) * Math.max(0, 1 - ero[1] / 0.12), 15, dt);   // takajalan kantapää nousee vain, kun jalka on paikallaan
  return { w: J.w, kanta: Math.max(0, J.k), drive: J.d, dip: J.p, leg: out };
}
