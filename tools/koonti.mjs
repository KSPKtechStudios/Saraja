// Yhteiset kokoamisasetukset pelille (build.mjs) ja kuvausstudiolle (menukuvat/rakenna.mjs).
import { compile, optimize } from '@tailwindcss/node';
import { Scanner } from '@tailwindcss/oxide';
import fs from 'fs';
import path from 'path';

export const ESBUILD = {
  bundle: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.glb': 'binary', '.mp3': 'binary', '.webp': 'dataurl', '.woff2': 'dataurl', '.wav': 'binary', '.mp4': 'binary' },
};

// Päävalikon Tailwind-tyylit: mukaan tulevat vain luokat, joita src/valikko käyttää
export async function valikkoCss() {
  const base = path.resolve('src/valikko'), c = await compile(fs.readFileSync(path.join(base, 'valikko.css'), 'utf8'), { base, onDependency() {} });
  return optimize(c.build(new Scanner({ sources: [{ base, pattern: '**/*.jsx', negated: false }] }).scan()), { minify: true }).code;
}

// Sivu yhdeksi tiedostoksi: tyylit ja koodit omille paikoilleen
export async function sivu(js, splash = '') {
  const skripti = (s) => (s ? `<script>${s.replace(/<\/script/gi, '<\\/script')}</script>` : ''), css = await valikkoCss();
  return fs.readFileSync('src/index.html', 'utf8').replace('/*VALIKKO*/', () => css).replace('<!--SPLASH-->', () => skripti(splash)).replace('<!--BUNDLE-->', () => skripti(js));
}
