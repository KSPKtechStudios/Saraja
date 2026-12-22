// Repun, rakennusvalikon ja kartan yhteinen pinta: pikselitaiteena piirretyt esineet.
//
// Aihe on rautakauden suomalainen puku. Paneeli on musta villavaate, joka on nyöritetty kierrettyyn pronssitankoon;
// helmassa on pronssikierukkaa ja hanhenjalkariipuksia. Kuvat (assets/ui) piirtää tools/ui_draw.py: karkeita särmikkäitä
// muotoja, joiden jokainen tahko on yksi tasainen väri. Edellinen, Blenderissä mallinnettu ulkoasu: arkisto/ui-093.
//
// Mitat: K = 2 taidepikseliä käyttöliittymän yksikköä kohden. Ruudulle kuvat skaalataan niin, että jokainen taidepikseli
// on samankokoinen ja teräväreunainen myös silloin, kun suurennus ei ole kokonaisluku (blit).
import valmistus from '../assets/ui/valmistus.webp';
import reppu from '../assets/ui/reppu.webp';
import iso from '../assets/ui/iso.webp';
import palat from '../assets/ui/palat.webp';
import tiedot from '../assets/ui/tiedot.webp';
import arkku from '../assets/ui/arkku.webp';
import arkkureppu from '../assets/ui/arkkureppu.webp';
import merkki from '../assets/ui/merkki.webp';
import tuohi from '../assets/ui/tuohi.webp';
import kehys from '../assets/ui/kehys.webp';
import seidat from '../assets/ui/seidat.webp';
import kartta from '../assets/ui/kartta.webp';
import rulla from '../assets/ui/rulla.webp';
import lokero from '../assets/ui/lokero.webp';
import nappi0 from '../assets/ui/nappi0.webp';
import nappi1 from '../assets/ui/nappi1.webp';
import nappi2 from '../assets/ui/nappi2.webp';
import pikku0 from '../assets/ui/pikku0.webp';
import pikku1 from '../assets/ui/pikku1.webp';
import solki from '../assets/ui/solki.webp';
import risti from '../assets/ui/risti.webp';
import niitti from '../assets/ui/niitti.webp';
import reika from '../assets/ui/reika.webp';
import palat2d from '../assets/ui/palat2d.webp';

const SRC = { valmistus, reppu, iso, palat, tiedot, arkku, arkkureppu, merkki, tuohi, kehys, seidat, kartta, rulla, lokero, nappi0, nappi1, nappi2, pikku0, pikku1, solki, risti, niitti, reika, palat2d };
// pienet kuvat annetaan CSS:lle muuttujina (--s-nimi) ruudun tarkkuudella
const CSS = ['lokero', 'nappi0', 'nappi1', 'nappi2', 'pikku0', 'pikku1', 'solki', 'risti', 'niitti', 'reika', 'kehys'];
export const K = 2;
export const IMG = {};
let ready = false; const waiting = [];

export function installSkin() {
  if (installSkin.done) return; installSkin.done = true;
  Promise.all(Object.entries(SRC).map(async ([k, u]) => { const i = new Image(); i.src = u; await i.decode().catch(() => 0); IMG[k] = i; }))
    .then(() => { ready = true; waiting.splice(0).forEach((f) => f()); });
}
// kutsutaan heti tai kun kuvat on purettu
export const onSkin = (f) => (ready ? f() : waiting.push(f));

const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const dprOf = () => Math.min(3, devicePixelRatio || 1);

// Yksikön koko CSS-pikseleinä. Jos taidepikseli mahtuu tasan kokonaisina näytön pikseleinä lähes täyteen kokoon, käytetään
// sitä (esim. 1920 × 1080: tasan 2 × 2), muuten näkymä täyttää 98 % ruudusta.
export function fitUnit() {
  const full = Math.min(innerWidth / 480, innerHeight / 270), d = devicePixelRatio || 1, a = full / K * d, r = Math.floor(a + 0.01);
  return r >= 1 && r / a > 0.9 ? r * K / d : full * 0.98;
}

// Terävä skaalaus: ensin kokonaisluvulla lähimpään naapuriin, sitten pehmeästi lopulliseen kokoon.
export function blit(g, img, dx, dy, dw, dh, sx = 0, sy = 0, sw = img.width, sh = img.height) {
  const f = Math.max(1, Math.ceil(Math.max(dw / sw, dh / sh) - 0.01));
  if (Math.abs(dw - sw * f) < 0.01 && Math.abs(dh - sh * f) < 0.01) { g.imageSmoothingEnabled = false; g.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh); return; }
  const t = cvs(Math.ceil(sw * f), Math.ceil(sh * f)), q = t.getContext('2d');
  q.imageSmoothingEnabled = false; q.drawImage(img, sx, sy, sw, sh, 0, 0, sw * f, sh * f);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(t, 0, 0, sw * f, sh * f, dx, dy, dw, dh);
}

let varKey = '';
// CSS-muuttujat nykyiselle mittakaavalle: --u, --ap, kuvat ja leikkausten koko (näytön pikseliä / yksikkö)
export function skinVars(root, sc) {
  root.classList.toggle('pieni', sc < 1.9); root.style.setProperty('--u', sc + 'px'); root.style.setProperty('--ap', sc / K + 'px');
  const d = dprOf(), key = sc + '|' + d;
  if (!ready || varKey === key) return;
  varKey = key;
  const st = document.documentElement.style;
  for (const n of CSS) {
    const im = IMG[n], w = Math.round(im.width / K * sc * d), h = Math.round(im.height / K * sc * d), c = cvs(w, h);
    blit(c.getContext('2d'), im, 0, 0, w, h);
    st.setProperty('--s-' + n, `url(${c.toDataURL()})`);
  }
  st.setProperty('--px', (sc * d).toFixed(3));
}

// Paneelin kuva elementin taakse. (x, y) = elementin vasen yläkulma kuvassa yksikköinä (paneeleissa marginaali 12 ja 14).
export function panelSkin(el, name, sc, x = 12, y = 14) {
  let c = el._sk; if (!c) { c = el._sk = cvs(1, 1); c.className = 'tausta'; el.prepend(c); }
  const im = IMG[name], d = dprOf(), key = name + sc + d; if (!im || c._k === key) return;
  c._k = key;
  const w = im.width / K * sc, h = im.height / K * sc;
  c.width = Math.round(w * d); c.height = Math.round(h * d);
  Object.assign(c.style, { left: -x * sc + 'px', top: -y * sc + 'px', width: w + 'px', height: h + 'px' });
  blit(c.getContext('2d'), im, 0, 0, c.width, c.height);
}

// ---------- kuvakkeet pikselitaiteeksi ----------
// src (n * 2 kuvapistettä) -> n × n: kova reuna, muutama oma väri (k-keskiarvo), tumma ääriviiva ja pieni varjo oikealle alas.
export function toPixels(src, n, colors = 14, outline = true) {
  const m = src.width / n, sg = src.getContext('2d', { willReadFrequently: true }), s = sg.getImageData(0, 0, src.width, src.height).data, W = src.width;
  const N = n * n, C = new Float32Array(N * 3), on = new Uint8Array(N), list = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let r = 0, g = 0, b = 0, a = 0, q = 0;
    for (let v = Math.floor(y * m); v < (y + 1) * m; v++) for (let u = Math.floor(x * m); u < (x + 1) * m; u++) {
      const o = (v * W + u) * 4, al = s[o + 3]; r += s[o] * al; g += s[o + 1] * al; b += s[o + 2] * al; a += al; q++;
    }
    const i = y * n + x;
    if (a / q < 118) continue;
    on[i] = 1; list.push(i);
    const L = (r * 0.3 + g * 0.59 + b * 0.11) / a;
    // hiukan lisää värikylläisyyttä ja kontrastia: pieni kuva tarvitsee selvemmät sävyt
    [r, g, b].forEach((c, j) => { const w = L + (c / a - L) * 1.16; C[i * 3 + j] = Math.max(0, Math.min(255, (w - 96) * 1.14 + 106)); });
  }
  const out = cvs(n, n), og = out.getContext('2d'), im = og.createImageData(n, n), d = im.data;
  if (list.length) {
    // aloitusvärit kirkkauden mukaan tasavälein, 7 kierrosta
    const lum = (i) => C[i * 3] * 0.3 + C[i * 3 + 1] * 0.59 + C[i * 3 + 2] * 0.11, by = [...list].sort((a, b) => lum(a) - lum(b)), k = Math.min(colors, by.length);
    const P = Array.from({ length: k }, (_, j) => { const i = by[Math.floor((j + 0.5) / k * by.length)]; return [C[i * 3], C[i * 3 + 1], C[i * 3 + 2]]; }), id = new Uint8Array(N);
    for (let it = 0; it < 8; it++) {
      const S = P.map(() => [0, 0, 0, 0]);
      for (const i of list) {
        let bj = 0, bd = 1e9;
        for (let j = 0; j < k; j++) { const a = C[i * 3] - P[j][0], b = C[i * 3 + 1] - P[j][1], c = C[i * 3 + 2] - P[j][2], q = a * a * 0.6 + b * b * 1.2 + c * c * 0.5; if (q < bd) { bd = q; bj = j; } }
        id[i] = bj; const q = S[bj]; q[0] += C[i * 3]; q[1] += C[i * 3 + 1]; q[2] += C[i * 3 + 2]; q[3]++;
      }
      if (it < 7) S.forEach((q, j) => { if (q[3]) P[j] = [q[0] / q[3], q[1] / q[3], q[2] / q[3]]; });
    }
    const at = (x, y) => x >= 0 && y >= 0 && x < n && y < n && on[y * n + x];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = y * n + x, o = i * 4;
      if (on[i]) { const c = P[id[i]]; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; } else if (outline && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) { d[o] = 14; d[o + 1] = 9; d[o + 2] = 8; d[o + 3] = 255; } else if (outline && (at(x - 1, y - 2) || at(x - 2, y - 2) || at(x - 1, y - 1))) d[o + 3] = 110;
    }
  }
  og.putImageData(im, 0, 0);
  return out;
}
// kuvake valmiina ruudulle: make(px) piirtää mallin px × px -kuvana; u = koko yksikköinä
export function pixIcon(make, u, px, colors) {
  const n = Math.round(u * K), src = make(n * 2); if (!src) return null;
  const c = cvs(px, px); blit(c.getContext('2d'), toPixels(src, n, colors), 0, 0, px, px);
  return c;
}

// näppäinvihjeet oikeaan alakulmaan: [[teksti, 'näppäin+näppäin']]; LMB, RMB ja WHEEL piirretään hiirenä
const MOUSE = { LMB: 'M5 .7v5.6H.7V5A4.3 4.3 0 0 1 5 .7z', RMB: 'M5 .7v5.6h4.3V5A4.3 4.3 0 0 0 5 .7z', WHEEL: 'M4 2.6h2v3.6H4z' };
export const keyCap = (k) => (MOUSE[k]
  ? `<kbd class="mouse"><svg viewBox="0 0 10 14" width="10" height="14"><rect x=".7" y=".7" width="8.6" height="12.6" rx="4.3" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="${MOUSE[k]}" fill="currentColor"/></svg></kbd>`
  : `<kbd>${k}</kbd>`);
export const keyRow = (list) => list.map(([t, k]) => `<div class="kh"><span>${t}</span>${k.split('+').map(keyCap).join('')}</div>`).join('');
