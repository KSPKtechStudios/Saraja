// Kokoaa studion samoilla asetuksilla kuin build.mjs: node tools/menukuvat/rakenna.mjs <tuloste.html>
import { build } from 'esbuild'; import fs from 'fs';
const r = await build({ entryPoints: ['tools/menukuvat/studio.js'], bundle: true, minify: false, format: 'iife', write: false, target: 'es2020', legalComments: 'none',
  loader: { '.glb': 'binary', '.mp3': 'binary', '.webp': 'dataurl', '.woff2': 'dataurl', '.wav': 'binary', '.mp4': 'binary' } });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
fs.writeFileSync(process.argv[2], fs.readFileSync('src/index.html', 'utf8').replace('<!--SPLASH-->', '').replace('<!--BUNDLE-->', () => `<script>${js}</script>`));
