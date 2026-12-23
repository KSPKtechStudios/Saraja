// Menukuvat uusiksi pelin sisältä: node tools/menukuvat/kuvaa.mjs [kohtaus ...]
// Rakentaa studion (rakenna.mjs), ajaa kohtaukset (kohtaukset/*.js) ja tallentaa assets/menu/<nimi>.webp (1920×1080).
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const D = dirname(fileURLToPath(import.meta.url)), T = mkdtempSync(join(tmpdir(), 'studio-')), PORT = 4815;
const nimet = process.argv.length > 2 ? process.argv.slice(2) : readdirSync(join(D, 'kohtaukset')).map((f) => f.replace('.js', ''));
execFileSync('node', [join(D, 'rakenna.mjs'), join(T, 'studio.html')], { stdio: 'inherit' });
const odota = (ms) => new Promise((ok) => setTimeout(ok, ms));
const aja = async (portti, koodi, kuva) => {
  for (let i = 0; ; i++) try { return await (await fetch(`http://127.0.0.1:${portti}/`, { method: 'POST', body: koodi, headers: kuva ? { 'X-Kuva': kuva } : {} })).text(); }
    catch (e) { if (i > 90) throw e; await odota(1000); }
};
// jokainen kohtaus puhtaalta sivulta: edellisen kohtauksen sää, vesi tai asento ei vaikuta, ja kuva toistuu samana
async function kuvaa(n, portti) {
  const p = spawn('node', [join(D, 'palvelin.cjs'), String(portti), join(T, 'studio.html')], { stdio: 'ignore' });
  try {
    await aja(portti, "return S.alku([...'kallio7'].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7))");
    await aja(portti, readFileSync(join(D, 'apurit.js'), 'utf8'));
    const png = join(T, `${n}.png`), v = await aja(portti, readFileSync(join(D, 'kohtaukset', `${n}.js`), 'utf8'), `${png} 2560 1440`);
    if (!v.includes('kuva ')) throw new Error(`${n}: ${v}`);
    execFileSync('python3', ['-c', `from PIL import Image; Image.open(${JSON.stringify(png)}).convert('RGB').resize((1920, 1080), Image.LANCZOS).save(${JSON.stringify(join(D, '../../assets/menu', `${n}.webp`))}, quality=90, method=6)`]);
    console.log(n, v.trim().split('\n').pop());
  } finally { p.kill(); }
}
const jono = [...nimet];
const viat = [];
await Promise.all([0, 1].map(async (k) => { for (let i = 0; jono.length; i++) await kuvaa(jono.shift(), PORT + k * 20 + i).catch((e) => viat.push(e.message)); }));
{ rmSync(T, { recursive: true, force: true }); }
if (viat.length) { console.error(viat.join('\n')); process.exit(1); }
