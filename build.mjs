// Kokoaa pelin yhdeksi HTML-tiedostoksi (dist/saraja.html), joka toimii ilman nettiä.
import { build } from 'esbuild';
import fs from 'fs';
import { ESBUILD, sivu } from './tools/koonti.mjs';

const koodi = async (tiedosto) => (await build({ ...ESBUILD, entryPoints: [tiedosto], minify: true })).outputFiles[0].text;
// Käynnistysruutu omana pienenä nippunaan sivun alkuun, jotta se näkyy, kun varsinainen peli vielä latautuu
const [js, splash] = await Promise.all([koodi('src/main.js'), koodi('src/splash.js')]);
const html = await sivu(js, splash);
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/saraja.html', html);
console.log(`dist/saraja.html ${(html.length / 1024).toFixed(0)} KB`);
