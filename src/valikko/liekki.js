// Valikoiden ainoa merkki: pieni pikseliliekki valitun rivin vieressä (päävalikko, tauko ja asetukset).
// Liekki syttyy, kun rivi valitaan, ja sammuu savuna, kun valinta siirtyy. Painallus leimauttaa sen.
// Kuva lasketaan joka askeleella taidepikseleinä (viisi väriä, ei liukuja), ja se näytetään --px-kokoisina pikseleinä.
import { A } from '../asetukset.js';

const W = 18, H = 30, KUVIA = 14;   // koko taidepikseleinä ja kuvia sekunnissa
const VARIT = [[116, 26, 10], [206, 66, 14], [245, 134, 30], [255, 196, 74], [255, 240, 178]], SAVU = [148, 140, 130];

const kohina = (() => {   // pehmennetty 16 x 16 -satunnaisruudukko
  const n = Float32Array.from({ length: 256 }, () => Math.random()), a = (x, y) => n[(x & 15) + ((y & 15) << 4)], s = (t) => t * t * (3 - 2 * t);
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = s(x - i), v = s(y - j); return (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v; };
})();

const elossa = new Set(); let ajo = 0, viime = 0;
function tikki(t) {
  ajo = elossa.size ? requestAnimationFrame(tikki) : 0;
  if (t - viime < 1000 / KUVIA - 4) return;
  const dt = Math.min(0.15, (t - viime) / 1000); viime = t;
  for (const l of elossa) l.askel(dt);
}

export class Liekki {
  constructor(cv = document.createElement('canvas')) {
    this.cv = cv; cv.width = W; cv.height = H; cv.className = 'liekki'; cv.setAttribute('aria-hidden', 'true');
    this.c = cv.getContext('2d'); this.kuva = this.c.createImageData(W, H); this.kohde = 0; this.voima = 0; this.roihu = 0; this.t = Math.random() * 50; this.hiukkaset = [];
  }
  palaa(v) {
    v = v ? 1 : 0; if (v === this.kohde) return; this.kohde = v;
    if (!v && this.voima > 0.4 && !A.rauha) for (let i = 0; i < 3; i++) this.hiukkaset.push({ x: W / 2 - 1 + i * 0.8, y: 5 + i * 2.4, vx: (Math.random() - 0.4) * 3, vy: 9 + Math.random() * 5, e: 0.5 + i * 0.12, savu: 1 });
    if (v) this.voima = Math.max(this.voima, A.rauha ? 1 : 0.3);
    elossa.add(this); this.askel(0.001); if (!ajo) { viime = performance.now(); ajo = requestAnimationFrame(tikki); }
  }
  leimahda() {
    if (A.rauha) return; this.roihu = 1;
    for (let i = 0; i < 7; i++) this.hiukkaset.push({ x: W / 2 + (Math.random() - 0.5) * 5, y: 6 + Math.random() * 6, vx: (Math.random() - 0.5) * 26, vy: 20 + Math.random() * 24, e: 0.25 + Math.random() * 0.35 });
  }
  pois() { elossa.delete(this); }

  askel(dt) {
    const L = this; L.voima += (L.kohde - L.voima) * (1 - Math.exp(-dt * (L.kohde ? 15 : 17))); L.roihu *= Math.exp(-dt * 5); L.t += dt * (1 + L.roihu * 1.2);
    if (L.kohde && L.voima > 0.6 && !A.rauha && Math.random() < dt * 1.6) L.hiukkaset.push({ x: W / 2 + (Math.random() - 0.5) * 4, y: 9 + Math.random() * 5, vx: (Math.random() - 0.5) * 7, vy: 12 + Math.random() * 9, e: 0.4 + Math.random() * 0.5 });
    const d = L.kuva.data; d.fill(0);
    const pane = (x, y, c, a = 255) => { x = Math.round(x); y = H - 1 - Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a; };
    if (L.voima > 0.06) {
      const t = L.t, v = L.voima, kork = 23.5 * v * (0.92 + 0.06 * Math.sin(t * 5.3) + 0.05 * Math.sin(t * 8.9 + 1)) * (1 + L.roihu * 0.3), lev = 5.6 * Math.sqrt(v) * (1 + L.roihu * 0.14);
      const taso = [];   // -1 = tyhjä, muuten värin numero
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const k = (y + 0.5) / kork; if (k >= 1) { taso.push(-1); continue; }
        // pisaran muoto: pyöreä tyvi, leveimmillään alakolmanneksessa, kärki kaartuu tuulessa ja repeilee
        const kesk = W / 2 + (Math.sin(t * 3.7 - k * 2.9) * 1.9 + Math.sin(t * 6.7 - k * 5.5) * 0.7) * k * k * v, w = lev * Math.pow(Math.sin(Math.PI * Math.pow(k, 0.54)), 0.8);
        const n = kohina(x * 0.36 + 3, y * 0.24 - t * 4.6) - 0.5, e = 1 - Math.abs(x + 0.5 - kesk) / Math.max(w, 0.4) + n * (0.2 + (n < 0 ? 1.5 : 0.25) * k * k);   // kohina repii kärkeä mutta ei levitä sitä
        const q = e * (1.3 - 0.72 * k) + n * 0.34 + (k < 0.16 ? (k - 0.16) * 1.6 : 0);
        taso.push(e <= 0.02 ? -1 : q < 0.13 ? 0 : q < 0.4 ? 1 : q < 0.7 ? 2 : q < 0.98 ? 3 : 4);
      }
      const T = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : taso[y * W + x]);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const c = T(x, y); if (c < 0) continue;
        const nb = [T(x - 1, y), T(x + 1, y), T(x, y - 1), T(x, y + 1)]; if (nb.filter((q) => q >= 0).length < 2) continue;   // irtopikselit pois
        const max = Math.max(...nb), min = Math.min(...nb); pane(x, y, VARIT[c > max ? Math.max(0, max) : c < min ? min : c]);
      }
    }
    L.hiukkaset = L.hiukkaset.filter((h) => { h.e -= dt; h.x += h.vx * dt; h.y += h.vy * dt; if (h.e <= 0) return false; if (h.savu) pane(h.x, h.y, SAVU, 60 + 150 * Math.min(1, h.e * 2)); else pane(h.x, h.y, VARIT[h.e > 0.3 ? 3 : h.e > 0.14 ? 2 : 1]); return true; });
    L.c.putImageData(L.kuva, 0, 0);
    if (!L.kohde && L.voima < 0.06 && !L.hiukkaset.length) { L.voima = 0; elossa.delete(L); L.c.clearRect(0, 0, W, H); } else if (A.rauha && L.kohde && L.voima > 0.97) elossa.delete(L);   // vähennetty liike: liekki pysyy paikallaan
  }
}
