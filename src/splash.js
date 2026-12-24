// Käynnistysruutu: musta näyttö, keskellä suuri kivilogo, sen takana pikselöity hehku ja vienoja kipinöitä.
// Tämä pieni koodi on sivun alussa ennen varsinaista pelikoodia (~14 Mt), joten ruutu näkyy heti latauksen
// ajan. Hehkun lepatus ja kipinät ovat CSS-animaatioita (vain transform ja opacity), jotta ne liikkuvat
// myös silloin, kun selain on kiireinen kääntämässä pelikoodia. Peli kutsuu window.sarajaSplash.done(), kun
// valikko on piirtynyt; ruutu on näkyvissä vähintään MIN_MS ja häivytetään sitten valikon päältä.
// Alkuanimaatio (saraja-intro.mp4 pelitiedoston vieressä) soi logon päällä joka käynnistyksellä, ja peli latautuu sen
// takana. Hiiren vasen, Esc, Enter tai välilyönti ohittaa. Jos peli ei ole vielä valmis, logo jää näkyviin lopun ajaksi.
// Jos videota ei ole (pelkkä html-tiedosto) tai se ei lähde soimaan, ruutu toimii kuten ennen.
import cinzel700 from '../assets/fonts/cinzel-latin-700-normal.woff2';
import { textMask, stoneText, pxDev, place } from './logo.js';

const MIN_MS = 2600;
const t0 = performance.now();
const root = document.getElementById('splash');

// Bayer 4x4 -kynnykset: pehmeä hehku porrastetaan kovareunaisiksi pikseleiksi
const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const EMBER = [[58, 14, 6], [112, 30, 8], [170, 60, 14], [222, 110, 30], [255, 170, 60], [255, 214, 120]];

// Hehku logon taakse: etäisyys kirjaimista (viistoetäisyys 3-4) -> kirkkaus, plus leveä soikea kajo.
// Arvo kvantisoidaan EMBER-sävyihin rasteroimalla, joten reunat ovat pikseliportaita eikä sumeaa liukua.
function glowCanvas(logo, pad, wide) {
  const W = logo.width + pad * 2, H = logo.height + pad * 2;
  const lc = logo.getContext('2d').getImageData(0, 0, logo.width, logo.height).data;
  const INF = 1e9, d = new Float32Array(W * H).fill(INF);
  for (let y = 0; y < logo.height; y++) for (let x = 0; x < logo.width; x++) if (lc[(y * logo.width + x) * 4 + 3] > 200) d[(y + pad) * W + x + pad] = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {     // kaksivaiheinen viistoetäisyysmuunnos
    let v = d[y * W + x];
    if (x > 0) v = Math.min(v, d[y * W + x - 1] + 3);
    if (y > 0) { v = Math.min(v, d[(y - 1) * W + x] + 3); if (x > 0) v = Math.min(v, d[(y - 1) * W + x - 1] + 4); if (x < W - 1) v = Math.min(v, d[(y - 1) * W + x + 1] + 4); }
    d[y * W + x] = v;
  }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
    let v = d[y * W + x];
    if (x < W - 1) v = Math.min(v, d[y * W + x + 1] + 3);
    if (y < H - 1) { v = Math.min(v, d[(y + 1) * W + x] + 3); if (x < W - 1) v = Math.min(v, d[(y + 1) * W + x + 1] + 4); if (x > 0) v = Math.min(v, d[(y + 1) * W + x - 1] + 4); }
    d[y * W + x] = v;
  }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), img = c.createImageData(W, H), p = img.data;
  const m = logo.meta, cx = pad + (m.x0 + m.x1) / 2, cy = pad + (3 + m.inkBot) / 2;
  const rx = (m.x1 - m.x0) / 2 + pad * 0.7, ry = (m.inkBot - 3) / 2 + pad * 0.55;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dist = d[y * W + x] / 3;
    let v;
    if (wide) {   // leveä, matala kajo koko nimen takana
      const e = Math.hypot((x - cx) / rx, (y - cy) / ry);
      v = Math.max(0, 1 - e) ** 1.4 * 0.5;
    } else v = dist <= 0 ? 0 : Math.max(0, 1 - dist / (pad * 0.4)) ** 2 * 0.9;   // kirjainten ääriä seuraava hehku
    if (v <= 0.03) continue;
    v += (BY[(x & 3) + ((y & 3) << 2)] - 0.5) / EMBER.length;      // rasterointi ennen kvantisointia
    const i = Math.floor(v * EMBER.length);
    if (i < 0 || v <= 0.05) continue;
    const col = EMBER[Math.min(EMBER.length - 1, i)], k = (y * W + x) * 4;
    p[k] = col[0]; p[k + 1] = col[1]; p[k + 2] = col[2]; p[k + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  return cv;
}

function build() {
  const px = pxDev() / (window.devicePixelRatio || 1);   // yhden pikselin koko CSS-pikseleinä
  // logo noin 60 % näytön leveydestä (vaakapuhelimella korkeus rajoittaa)
  const probe = textMask('SARAJA', 40, 0.04);
  const tSize = Math.max(22, Math.min(200, Math.round(40 * (Math.min(innerWidth, innerHeight * 2) * 0.6 / px) / probe.W)));
  const logo = stoneText('Saraja', tSize), m = logo.meta;
  const pad = Math.round(tSize * 0.42);
  const wide = place(glowCanvas(logo, pad, true)), near = place(glowCanvas(logo, pad, false));
  place(logo);
  root.querySelector('.sp-box')?.remove();
  const box = document.createElement('div'); box.className = 'sp-box';
  // kaikki kerrokset samaan pikseliruudukkoon: hehkujen vasen yläkulma = logo - pad
  box.style.width = (logo.width * px) + 'px'; box.style.height = (logo.height * px) + 'px';
  for (const [el, cls] of [[wide, 'sp-wide'], [near, 'sp-near']]) { el.className = cls; el.style.left = el.style.top = (-pad * px) + 'px'; box.append(el); }
  // kipinät: pikselin kokoisia, nousevat kirjainten takaa, kuumat ensin keltaisina, sitten oransseina ja himmenevät
  const sparks = document.createElement('div'); sparks.className = 'sp-sparks';
  const x0 = m.x0, x1 = m.x1, base = m.inkBot;
  for (let i = 0; i < 26; i++) {
    const s = document.createElement('i');
    const big = Math.random() < 0.25 ? 2 : 1;
    const rise = Math.round(tSize * (0.6 + Math.random() * 0.9));
    const drift = Math.round((Math.random() - 0.4) * tSize * 0.35);
    const dur = 2.6 + Math.random() * 3.2;
    s.style.cssText = `left:${Math.round(x0 + Math.random() * (x1 - x0)) * px}px;top:${Math.round(base - tSize * (0.1 + Math.random() * 0.5)) * px}px;`
      + `width:${big * px}px;height:${big * px}px;--dx:${drift * px}px;--dy:${-rise * px}px;`
      + `animation-duration:${dur.toFixed(2)}s;animation-delay:${(-Math.random() * dur).toFixed(2)}s;animation-timing-function:steps(${rise})`;
    sparks.append(s);
  }
  box.append(sparks, logo);
  logo.className = 'sp-logo';
  root.prepend(box);
}

let built = false, closing = false;
const font = new FontFace('Cinzel', `url(${cinzel700}) format("woff2")`, { weight: '700' });
document.fonts.add(font);
font.load().catch(() => {}).then(() => {
  if (closing) return;
  build(); built = true;
  requestAnimationFrame(() => root.classList.add('on'));
});
let rt = 0;
addEventListener('resize', () => { if (!built || closing) return; clearTimeout(rt); rt = setTimeout(build, 200); });

let valmis = false, vahti = 0;
const v = document.createElement('video');
function sulje() {   // ruutu pois valikon päältä
  if (closing) return;
  closing = true;
  setTimeout(() => {
    root.classList.add('out'); window.sarajaSplash.pois?.();
    setTimeout(() => root.remove(), 1300);
  }, video ? 0 : Math.max(0, MIN_MS - (performance.now() - t0)));
}

// ---------- alkuanimaatio ----------
let video = true, ohi = false;
const ohje = document.createElement('div'), aani = document.createElement('button'), teksti = document.createElement('span');
ohje.className = 'sp-ohje'; aani.type = 'button'; aani.textContent = 'Ääni päälle'; aani.hidden = true; teksti.textContent = 'Ohita: hiiren vasen tai Esc'; ohje.append(aani, teksti);
let asetukset = {}; try { asetukset = JSON.parse(localStorage.getItem('saraja-asetukset')) || {}; } catch { /* ei tallennustilaa */ }
const voima = asetukset.aanet === false ? 0 : Math.min(1, (asetukset.paa ?? 100) / 100);

function lopeta() {   // video loppui, ohitettiin tai ei toimi
  if (ohi) return;
  ohi = true; clearInterval(vahti); ohje.remove(); root.classList.remove('hiiri');
  removeEventListener('pointerdown', osoitin, true); removeEventListener('keydown', nappain, true); document.removeEventListener('visibilitychange', nakyvyys);
  const alku = v.volume, t = performance.now(), hiljene = setInterval(() => {   // ääni häipyy kuvan mukana
    const k = Math.min(1, (performance.now() - t) / 700); v.volume = alku * (1 - k);
    if (k >= 1) { clearInterval(hiljene); v.pause(); v.removeAttribute('src'); v.load(); if (!closing) v.remove(); }
  }, 40);
  if (valmis) sulje(); else { v.classList.remove('soi'); video = false; }
}
function osoitin(e) {
  if (e.target === aani) { e.stopImmediatePropagation(); return; }   // muuten valikon musiikki alkaisi videon päälle
  if (e.button === 0) lopeta(); else e.stopImmediatePropagation();
}
function nappain(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(e.code)) return;
  e.stopImmediatePropagation(); if (e.target === aani && e.code !== 'Escape') return;
  if (['Escape', 'Enter', 'NumpadEnter', 'Space'].includes(e.code)) { e.preventDefault(); if (!e.repeat) lopeta(); }
}
const soita = () => v.play().catch((e) => {   // selain ei anna soittaa ääntä ennen ensimmäistä painallusta: mykkänä ja nappi äänelle
  if (ohi || document.hidden || e.name === 'AbortError') return;
  if (e.name !== 'NotAllowedError' || v.muted) { lopeta(); return; }
  v.muted = true; if (voima) { aani.hidden = false; root.classList.add('hiiri'); } soita();
});
function nakyvyys() { if (document.hidden) v.pause(); else soita(); }
aani.addEventListener('click', () => { v.muted = false; aani.hidden = true; root.classList.remove('hiiri'); });
v.className = 'sp-video'; v.playsInline = true; v.preload = 'auto'; v.volume = voima; v.muted = !voima; v.disablePictureInPicture = true;
v.addEventListener('playing', () => v.classList.add('soi'), { once: true });
v.addEventListener('ended', lopeta); v.addEventListener('error', lopeta);
v.src = 'saraja-intro.mp4'; root.append(v, ohje);
addEventListener('pointerdown', osoitin, true); addEventListener('keydown', nappain, true); document.addEventListener('visibilitychange', nakyvyys);
if (!document.hidden) soita();
let kohta = -1, seis = 0;   // jos peli on valmis ja video on jumissa (hidas verkko), valikko avautuu ilman sitä
vahti = setInterval(() => { if (document.hidden || v.currentTime !== kohta) { kohta = v.currentTime; seis = 0; } else if (valmis && ++seis >= 6) lopeta(); }, 1000);

window.sarajaSplash = {
  get soi() { return !ohi; },
  done() { valmis = true; if (ohi) sulje(); },
};
// pelikoodin kaatuessa ruutu ei saa jäädä virheilmoituksen päälle
addEventListener('error', () => { window.sarajaSplash.done(); lopeta(); });
