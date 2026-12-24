// Repun, rakennusvalikon ja kartan yhteiset osat: mittakaava, pikselikuvien terävä skaalaus, kuvakkeet ja näppäinvihjeet.
//
// Värit, fontit ja ruudukko ovat samat kuin valikoissa (src/index.html). Osioiden tummat paneelit ja puiset napit piirtää koodi
// (paneeli, ikkuna ja nappi). Kuvina
// (assets/ui, tools/ui_draw.py) ovat vain kartan paperi ja puukepit, tuohi, seitakivet ja rakennuspalojen piirrokset.
// Aiemmat ulkoasut: arkisto/ui-vanha, arkisto/ui-093 ja arkisto/ui-102.
//
// Mitat: yksikkö --u on 4 x --v eli 4 px, kun näyttö on 1920 x 1080. K = 2 taidepikseliä yksikköä kohden. Ruudulle kuvat
// skaalataan niin, että jokainen taidepikseli on samankokoinen ja teräväreunainen myös silloin, kun suurennus ei ole kokonaisluku (blit).
import tuohi from '../assets/ui/tuohi.webp';
import seidat from '../assets/ui/seidat.webp';
import kartta from '../assets/ui/kartta.webp';
import rulla from '../assets/ui/rulla.webp';
import palat2d from '../assets/ui/palat2d.webp';

const SRC = { tuohi, seidat, kartta, rulla, palat2d };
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

// Yksikön koko CSS-pikseleinä: 4 x --v (index.html), joten paikat osuvat samoille linjoille kuin valikoissa. LINJA = --L yksikköinä.
export const LINJA = 31;
export const fitUnit = () => 4 * Math.max(0.66, Math.min(innerHeight / 1080, innerWidth / 1920));

// Terävä skaalaus: ensin kokonaisluvulla lähimpään naapuriin, sitten pehmeästi lopulliseen kokoon.
export function blit(g, img, dx, dy, dw, dh, sx = 0, sy = 0, sw = img.width, sh = img.height) {
  const f = Math.max(1, Math.ceil(Math.max(dw / sw, dh / sh) - 0.01));
  if (Math.abs(dw - sw * f) < 0.01 && Math.abs(dh - sh * f) < 0.01) { g.imageSmoothingEnabled = false; g.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh); return; }
  const t = cvs(Math.ceil(sw * f), Math.ceil(sh * f)), q = t.getContext('2d');
  q.imageSmoothingEnabled = false; q.drawImage(img, sx, sy, sw, sh, 0, 0, sw * f, sh * f);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(t, 0, 0, sw * f, sh * f, dx, dy, dw, dh);
}

// CSS-muuttujat nykyiselle mittakaavalle: yksikkö --u ja taidepikseli --ap
export function skinVars(root, sc) { root.style.setProperty('--u', sc + 'px'); root.style.setProperty('--ap', sc / K + 'px'); }

// Paneelin kuva elementin taakse. (x, y) = elementin vasen yläkulma kuvassa yksikköinä (marginaali).
export function panelSkin(el, name, sc, x = 12, y = 14) {
  let c = el._sk; if (!c) { c = el._sk = cvs(1, 1); c.className = 'tausta'; el.prepend(c); }
  const im = IMG[name], d = dprOf(), key = name + sc + d; if (!im || c._k === key) return;
  c._k = key;
  const w = im.width / K * sc, h = im.height / K * sc;
  c.width = Math.round(w * d); c.height = Math.round(h * d);
  Object.assign(c.style, { left: -x * sc + 'px', top: -y * sc + 'px', width: w + 'px', height: h + 'px' });
  blit(c.getContext('2d'), im, 0, 0, c.width, c.height);
}

// ---------- tummat paneelit ----------
// Paneeli piirretään taidepikseleinä osion (el) taakse, REUNUS yksikköä sen sisältöä leveämpänä: tumma, aavistuksen läpikuultava
// pinta, viistetyt kulmat ja yhden pikselin reunaviiva. jaot = väliviivojen korkeudet sisällön yläreunasta (yksikköä), ja
// jokaisen keskellä on pieni hannunvaakuna.
export const REUNUS = 9;
const PINTA = [27, 23, 21], REUNAV = [58, 49, 42], VIIVAV = [57, 48, 41], MERKKIV = [117, 97, 74];
const VAAKUNA = ['..##.....##..', '.#..#...#..#.', '#...#...#...#', '.#..#...#..#.', '..#########..', '....#...#....', '....#...#....', '....#...#....', '..#########..', '.#..#...#..#.', '#...#...#...#', '.#..#...#..#.', '..##.....##..'];
const TYYLI = +(new URLSearchParams(location.search).get('pinta') ?? 0);
export function paneeli(el, w, h, sc, jaot = [], reunus = REUNUS) {
  let c = el._pa; if (!c || c.parentNode !== el) { c = el._pa = cvs(1, 1); c.className = 'tausta'; el.prepend(c); }
  const d = dprOf(), key = [w, h, sc, d, reunus, jaot].join(); if (c._k === key) return; c._k = key;
  const M = 2, W = Math.round((w + reunus * 2) * K), H = Math.round((h + reunus * 2) * K), t = cvs(W + M * 2, H + M * 2), g = t.getContext('2d'), im = g.createImageData(t.width, t.height), D = im.data;
  const px = (x, y, [r, v, b], a = 255) => { const i = ((y + M) * t.width + x + M) * 4; D[i] = r; D[i + 1] = v; D[i + 2] = b; D[i + 3] = a; };
  for (let y = -1; y <= H; y++) for (let x = -1; x <= W; x++) {
    const rx = Math.min(x, W - 1 - x), ry = Math.min(y, H - 1 - y), k = rx + ry;
    if (k < 2) continue;
    if (k === 2 || rx < 0 || ry < 0) px(x, y, [11, 8, 7], 235);                    // tumma ääriviiva
    else if (k === 3 || !rx || !ry) px(x, y, REUNAV);
    else px(x, y, pinta(x, y, W, H), 243);
  }
  for (const j of jaot) {
    const y = Math.round((j + reunus) * K), x0 = (reunus || REUNUS) * K, x1 = W - x0, cx = W >> 1;
    for (let x = x0; x < x1; x++) if (Math.abs(x - cx) > 13) px(x, y, VIIVAV);
    VAAKUNA.forEach((r, v) => [...r].forEach((m, u) => { if (m === '#') px(cx - (r.length >> 1) + u, y - (VAAKUNA.length >> 1) + v, MERKKIV); }));
  }
  g.putImageData(im, 0, 0);
  const q = sc / K, o = (reunus * K + M) * q;
  c.width = Math.round(t.width * q * d); c.height = Math.round(t.height * q * d);
  Object.assign(c.style, { left: -o + 'px', top: -o + 'px', width: t.width * q + 'px', height: t.height * q + 'px' });
  blit(c.getContext('2d'), t, 0, 0, c.width, c.height);
}
// sama paneeli pienelle ikkunalle, jonka koko tulee sen sisällöstä (riimu, saavutus, karttamerkki)
export function ikkuna(el, jaot) { const sc = fitUnit(); paneeli(el, el.offsetWidth / sc, el.offsetHeight / sc, sc, jaot, 0); }
// pinnan sävy taidepikselissä
const lisaa = (n) => PINTA.map((v, i) => v + n * [1, .9, .78][i]);
const NAUHA = ['#.......#.......', '.#.....#.#.....#', '..#...#...#...#.', '...#.#..#..#.#..', '....#..###..#...', '...#.#..#..#.#..', '..#...#...#...#.', '.#.....#.#.....#', '#.......#.......'];
function pinta(x, y, W, H) {
  if (TYYLI === 1) {   // pirtanauha: himmeä kudottu raita paneelin yläreunassa ja alareunassa
    const v = y - 5, a = H - 1 - y - 5, n = v >= 0 && v < 13 ? v : a >= 0 && a < 13 ? a : -1;
    if (n < 0 || Math.min(x, W - 1 - x) < 4) return PINTA;
    if (n === 0 || n === 12) return lisaa(9);
    return NAUHA[n - 2]?.[((Math.abs(x - (W >> 1)) + 8) % 16)] === '#' ? lisaa(20) : lisaa(3);
  }
  if (TYYLI === 2) {   // tervattu lauta: leveät vaakalaudat, joissa himmeät syyt ja oksankohdat
    const L = 46, l = Math.floor(y / L), v = y % L, s = Math.sin(l * 91.7) * 400;
    if (v === 0) return lisaa(-11); if (v === 1) return lisaa(7);
    const ox = (Math.sin(l * 37.3) * .5 + .5) * W, oy = 14 + (l * 17) % 20, dx = (x - ox) / 26, dy = (v - oy) / 7, r2 = dx * dx + dy * dy, kupu = Math.exp(-r2) * 9 * Math.sign(v - oy || 1);
    const f = (v + kupu + Math.sin((x + s) / 71) * 2.4 + Math.sin((x + s) / 23) * .7) / 4.6, m = f - Math.floor(f);
    if (r2 < .05) return lisaa(-8);
    return m < .2 ? lisaa(-5) : m < .34 ? lisaa(6) : lisaa(Math.floor(f) % 3 === 0 ? 2 : 0);
  }
  return PINTA;
}

// ---------- pikselinapit ----------
// Nappi on lautaa: tumma ääriviiva, puun syyt, valo yläreunassa, laudan paksuus alareunassa ja isossa napissa tappi kummassakin
// päässä. Koko mitataan elementistä. Tilat menevät CSS:lle kuvina (index.html: .lauta): --n0 tavallinen, --n1 osoitettu, --n2 painettu
// ja --n3 pois käytöstä. Sävyt: ääriviiva, paksuus, syy, varjo, pinta, valo ja yläreuna.
const LAUTA = [
  ['120a07', '2b150c', '46261a', '55301f', '623825', '6e412b', '94603f'],
  ['120a07', '3b1d10', '633620', '754228', '834c2f', '925837', 'c4874f'],
  ['120a07', '1f0f08', '3c2016', '48281a', '523020', '5c3725', '43251a'],
  ['0d0a09', '171311', '221d1a', '27211e', '2c2622', '312a26', '3d352f'],
].map((p) => p.map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))));
const nappiKuvat = {};
function lautaKuva(W, H, tila) {
  const c = cvs(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), D = im.data, S = LAUTA[tila], paksu = H > 26 ? 3 : 2, alas = tila === 2 ? 1 : 0;
  const px = (x, y, k) => { const i = (y * W + x) * 4; [D[i], D[i + 1], D[i + 2]] = S[k]; D[i + 3] = 255; };
  const y0 = alas, y1 = H - 1, pinta = y1 - 1 - (alas ? 1 : paksu);   // painettuna lauta laskeutuu ja sen paksuus katoaa
  for (let y = y0; y <= y1; y++) for (let x = 0; x < W; x++) {
    const rx = Math.min(x, W - 1 - x), ry = Math.min(y - y0, y1 - y);
    if (rx + ry < 2) continue;
    if (!rx || !ry || rx + ry === 2) { px(x, y, 0); continue; }
    if (y > pinta) { px(x, y, 1); continue; }
    if (y === y0 + 1) { px(x, y, 6); continue; }
    if (y === pinta) { px(x, y, 3); continue; }
    if (rx === 1) { px(x, y, x === 1 ? 5 : 3); continue; }
    const v = y - y0, oksa = Math.exp(-(((x - W * .77) / 15) ** 2) - ((v - H * .36) / 4) ** 2) * 5;                     // syyt kiertävät oksan
    const f = (v + oksa * Math.sign(v - H * .36 || 1) + Math.sin(x / 31 + 1) * 1.7 + Math.sin(x / 11) * .5) / 5.2, m = f - Math.floor(f), katko = Math.sin(x / 17 + Math.floor(f) * 4.1);
    px(x, y, m < .2 && katko > -.55 ? 2 : m < .4 && katko > -.1 ? 3 : m > .8 && katko < .2 ? 5 : 4);
  }
  if (H > 26) for (const cx of [7, W - 11]) {   // puutapit
    const cy = Math.round((y0 + pinta) / 2) - 1;
    for (let v = 0; v < 4; v++) for (let u = 0; u < 4; u++) if ((u % 3) + (v % 3)) px(cx + u, cy + v, 1);
    px(cx + 1, cy + 1, 6); px(cx + 2, cy + 1, 5); px(cx + 1, cy + 2, 5); px(cx + 2, cy + 2, 3);
  }
  g.putImageData(im, 0, 0); return c;
}
export function nappi(el) {
  const sc = fitUnit(), d = dprOf(), W = Math.round(el.offsetWidth / sc * K), H = Math.round(el.offsetHeight / sc * K), key = [W, H, sc, d].join(); if (!W || el._na === key) return;
  el._na = key; el.classList.add('lauta');
  const kuvat = nappiKuvat[key] ||= LAUTA.map((_, i) => { const c = cvs(Math.round(W * sc / K * d), Math.round(H * sc / K * d)); blit(c.getContext('2d'), lautaKuva(W, H, i), 0, 0, c.width, c.height); return `url(${c.toDataURL()})`; });
  kuvat.forEach((u, i) => el.style.setProperty('--n' + i, u));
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

// näppäinvihjeet: [[teksti, 'näppäin+näppäin']]; LMB, RMB ja WHEEL piirretään hiirenä
const MOUSE = { LMB: 'M5 .7v5.6H.7V5A4.3 4.3 0 0 1 5 .7z', RMB: 'M5 .7v5.6h4.3V5A4.3 4.3 0 0 0 5 .7z', WHEEL: 'M4 2.6h2v3.6H4z' };
export const keyCap = (k) => (MOUSE[k]
  ? `<kbd class="mouse"><svg viewBox="0 0 10 14" width="10" height="14"><rect x=".7" y=".7" width="8.6" height="12.6" rx="4.3" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="${MOUSE[k]}" fill="currentColor"/></svg></kbd>`
  : `<kbd>${k}</kbd>`);
export const keyCaps = (k) => k.split(/(?<=.)\+(?=.)/).map(keyCap).join('');
export const keyRow = (list, uusi) => list.map((r) => `<div class="kh${uusi?.(r) ? ' new' : ''}"><span>${r[0]}</span>${keyCaps(r[1])}</div>`).join('');
