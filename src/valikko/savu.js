// Savu valikon ja kuvan rajalla: tervanmusta pinta ohenee kuvan päälle muutamana tasaisena kerroksena, joiden reunat ovat
// kovia pikseleitä. Liukuväriä ei ole. Savu ajelehtii hitaasti, ja sen läpi nousee muutama hiillos. Reuna siirtyy, kun näkymä tarvitsee tilaa,
// ja pelin alussa savu peittää koko kuvan ja vetäytyy. Taidepikseli on sama kuin logossa.
import { A } from '../asetukset.js';

const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const TERVA = 0xff0e110d, KUUSI = 0xff161a14;   // ABGR: #0d110e ja #141a16
const KERROS = [0, 0.3, 0.6, 0.84, 1].map((a) => ((Math.round(a * 255) << 24) | 0x0e110d) >>> 0);   // savun tasaiset kerrokset ohuimmasta tiheimpään
const YLIN = KERROS.length - 1;
const LEVEYS = 0.055;   // savun reunan puolikas osuutena ruudun leveydestä
const N = 256, M = N - 1;

// Saumaton kohina: pyöreitä savun poimuja
const KOHINA = (() => {
  const o = new Float32Array(N * N), h = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const u = (t) => t * t * (3 - 2 * t);
  for (const [sx, sy, paino, s] of [[64, 64, 0.5, 1], [32, 32, 0.3, 2], [16, 16, 0.2, 3]]) {
    const nx = N / sx, ny = N / sy;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const gx = Math.floor(x / sx), gy = Math.floor(y / sy), fx = u(x / sx - gx), fy = u(y / sy - gy), a = (i, j) => h((gx + i) % nx, (gy + j) % ny, s);
      o[y * N + x] += paino * ((a(0, 0) * (1 - fx) + a(1, 0) * fx) * (1 - fy) + (a(0, 1) * (1 - fx) + a(1, 1) * fx) * fy);
    }
  }
  return o;
})();

const HIPPUJA = 9;

export class Savu {
  constructor(kangas, pikseli) {
    this.kangas = kangas; this.c = kangas.getContext('2d');
    this.kohde = 0.4; this.reuna = 1.3; this.t = 0; this.ajastin = 0; this.kaynnissa = false;
    this.hiput = Array.from({ length: HIPPUJA }, (_, i) => ({ x: Math.random(), y: Math.random(), v: 0.5 + Math.random() * 0.6, s: i * 1.7, k: i % 4 ? 1 : 2 }));
    this.koko(pikseli);
  }
  koko(p) {   // p = taidepikseli laitepikseleinä
    const dpr = devicePixelRatio || 1;
    this.w = Math.ceil(innerWidth * dpr / p); this.h = Math.ceil(innerHeight * dpr / p);
    this.kangas.width = this.w; this.kangas.height = this.h;
    this.kangas.style.width = this.w * p / dpr + 'px'; this.kangas.style.height = this.h * p / dpr + 'px';
    this.kuva = this.c.createImageData(this.w, this.h); this.pis = new Uint32Array(this.kuva.data.buffer);
    this.piirra();
  }
  kayntiin() { if (this.kaynnissa) return; this.kaynnissa = true; this.askel(); }
  seis() { this.kaynnissa = false; clearTimeout(this.ajastin); }

  askel() {
    if (!this.kaynnissa) return;
    // käynnistysruudun ajan kuva pysyy peitossa; asetusten aikana savu väistyy kokonaan
    const alku = document.getElementById('splash'), odota = alku && !alku.classList.contains('out');
    const auki = document.body.classList.contains('aset-auki'), k = auki ? -0.3 : this.kohde, ero = k - this.reuna;
    let liike = false;
    if (!odota) {
      liike = Math.abs(ero) > 0.002;
      this.reuna = A.rauha || !liike ? k : this.reuna + ero * 0.2;
    }
    if (!document.hidden && (liike || !A.rauha || !this.piirretty)) { this.t++; this.piirra(); this.piirretty = true; }
    // liikkuessa 30 kertaa sekunnissa, muuten 10
    this.ajastin = setTimeout(() => this.askel(), liike ? 33 : 100);
  }

  piirra() {
    const { w, h, pis, t } = this, levea = LEVEYS * w, keski = this.reuna * w, b = Math.min(w, Math.ceil(keski + levea * 1.6));
    const o1 = Math.floor(t * 0.22), o2 = Math.floor(t * 0.13), y1 = Math.floor(t * 0.16);
    pis.fill(0);
    for (let y = 0; y < h; y++) {
      const r1 = ((y + y1) & M) * N, r2 = (((y >> 1) + 90 + (y1 >> 1)) & M) * N, by = (y & 3) << 2, rivi = y * w;
      for (let x = 0; x < b; x++) {
        const n = KOHINA[r2 + (((x >> 1) + o2) & M)] * 0.65 + KOHINA[r1 + ((x - o1) & M)] * 0.35, kyn = BY[(x & 3) + by];
                // 1 = täysi savu, 0 = pelkkä kuva; pilvet työntävät reunaa, ja kerrosten rajalla on kapea rasteri
        const v = 0.5 - (x - keski) / (2 * levea) + (n - 0.5) * 1.5, k = Math.floor(v * KERROS.length + (kyn - 0.5) * 0.5);
        if (k >= YLIN) pis[rivi + x] = (n - 0.57) * 3 > kyn ? KUUSI : TERVA;
        else if (k > 0) pis[rivi + x] = KERROS[k];
      }
    }
    this.c.putImageData(this.kuva, 0, 0);
    if (A.rauha || b <= 0) return;
    for (const q of this.hiput) {
      q.y -= q.v / h; if (q.y < -0.02) { q.y = 1.02; q.x = Math.random(); }
      const x = Math.round((this.reuna - 0.13 + q.x * 0.18) * w + Math.sin(t * 0.05 + q.s) * 5), y = Math.round(q.y * h);
      this.c.fillStyle = (t + Math.floor(q.s * 10)) % 17 < 12 ? '#d94e28' : '#7c3420';
      this.c.fillRect(x, y, q.k, q.k);
    }
  }
}
