// Valikoiden fontit ja pikselikoko. Päävalikko on src/valikko, asetukset asetusui.js ja tauko ui.js.
import cinzel600 from '../assets/fonts/cinzel-latin-600-normal.woff2';
import cinzel700 from '../assets/fonts/cinzel-latin-700-normal.woff2';
import garamondIt from '../assets/fonts/eb-garamond-latin-400-italic.woff2';
import garamond400 from '../assets/fonts/eb-garamond-latin-400-normal.woff2';
import garamond600 from '../assets/fonts/eb-garamond-latin-600-normal.woff2';
import { pxDev } from './logo.js';

// Fontit (SIL OFL 1.1, lisenssit assets/fonts/) upotetaan peliin, joten ne toimivat myös offline.
const FONTS = [['Cinzel', cinzel600, { weight: '600' }], ['Cinzel', cinzel700, { weight: '700' }], ['EB Garamond', garamondIt, { style: 'italic' }],
  ['EB Garamond', garamond400, { weight: '400' }], ['EB Garamond', garamond600, { weight: '600' }]];
export const fontsReady = Promise.all(FONTS.map(([n, u, d]) => {
  const f = new FontFace(n, `url(${u}) format("woff2")`, d); document.fonts.add(f); return f.load();
})).catch(() => {});

// Valikon taidepikseli laitepikseleinä: 2, kun näyttö on 1920 x 1080, ja isommalla näytöllä samassa suhteessa. Kivilogo, liekki
// ja kuvakkeet käyttävät samaa kokoa (--px).
export const pikseli = () => Math.max(pxDev(), Math.round((devicePixelRatio || 1) * Math.min(innerHeight / 540, innerWidth / 960)));
const mitta = () => document.documentElement.style.setProperty('--px', pikseli() / (devicePixelRatio || 1) + 'px');
mitta(); addEventListener('resize', mitta);
