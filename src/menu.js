// Valikoiden yhteiset osat: fontit sekä tauon painikkeet. Päävalikko on src/valikko (React ja Tailwind CSS).
import cinzel600 from '../assets/fonts/cinzel-latin-600-normal.woff2';
import cinzel700 from '../assets/fonts/cinzel-latin-700-normal.woff2';
import garamondIt from '../assets/fonts/eb-garamond-latin-400-italic.woff2';
import garamond400 from '../assets/fonts/eb-garamond-latin-400-normal.woff2';
import garamond600 from '../assets/fonts/eb-garamond-latin-600-normal.woff2';
import jetbrains500 from '../assets/fonts/jetbrains-mono-latin-500-normal.woff2';
import { pxDev, pixelDash } from './logo.js';

// Fontit (SIL OFL 1.1, lisenssit assets/fonts/) upotetaan peliin, joten ne toimivat myös offline.
const FONTS = [['Cinzel', cinzel600, { weight: '600' }], ['Cinzel', cinzel700, { weight: '700' }], ['EB Garamond', garamondIt, { style: 'italic' }],
  ['EB Garamond', garamond400, { weight: '400' }], ['EB Garamond', garamond600, { weight: '600' }], ['JetBrains Mono', jetbrains500, { weight: '100 800' }]];
export const fontsReady = Promise.all(FONTS.map(([n, u, d]) => {
  const f = new FontFace(n, `url(${u}) format("woff2")`, d); document.fonts.add(f); return f.load();
})).catch(() => {});

// Painikkeen teksti: viiva - teksti - viiva. Valitussa lyhyet kultaviivat, matala nuotionhehku alhaalta ja
// tekstistä nousevia pieniä kipinöitä (pelkkää CSS:ää).
export function setLabel(el, text) {
  el.dataset.label = text;
  el.setAttribute('aria-label', text);
  el.innerHTML = '<span class="arr"></span><span class="t"></span><span class="arr r"></span><span class="emb"><i></i><i></i><i></i><i></i><i></i><i></i></span>';
  el.querySelector('.t').textContent = text;
}

// Painikkeiden sivuviivat: kultaa, joka häipyy porrastetusti
function viivat() {
  const px = pxDev() / (window.devicePixelRatio || 1), fs = Math.min(36, Math.max(17, innerHeight * 0.037)), dn = Math.max(6, Math.round(fs * 0.85 / px));
  const ds = document.documentElement.style; ds.setProperty('--px', px + 'px'); ds.setProperty('--dn', dn);
  ds.setProperty('--dashl', `url(${pixelDash(dn, false)})`);
  ds.setProperty('--dashr', `url(${pixelDash(dn, true)})`);
}
viivat(); addEventListener('resize', viivat);
