// Menukuvat uusiksi pelin sisältä: node tools/menukuvat/kuvaa.mjs [kohtaus ...]
// Rakentaa studion (rakenna.mjs), ajaa kohtaukset (kohtaukset/*.js), ottaa kuvat kerroksina (kerrokset.js) ja kokoaa ne
// valikon tiedostoiksi assets/menu/<nimi>*.webp ja <nimi>.json (kokoa.py: Python 3, Pillow ja numpy). Noin 2 min kohtausta kohden.
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const D = dirname(fileURLToPath(import.meta.url)), T = mkdtempSync(join(tmpdir(), 'studio-')), PORT = 4815;
const nimet = process.argv.length > 2 ? process.argv.slice(2) : readdirSync(join(D, 'kohtaukset')).map((f) => f.replace('.js', ''));
execFileSync('node', [join(D, 'rakenna.mjs'), join(T, 'studio.html')], { stdio: 'inherit' });
const odota = (ms) => new Promise((ok) => setTimeout(ok, ms));
const aja = async (portti, tiedosto, kerrokset) => {
  const koodi = tiedosto.endsWith('.js') ? readFileSync(join(D, tiedosto), 'utf8') : tiedosto;
  for (let i = 0; ; i++) try {
    const v = await (await fetch(`http://127.0.0.1:${portti}/`, { method: 'POST', body: koodi, headers: kerrokset ? { 'X-Kerrokset': kerrokset } : {} })).text();
    if (/^(FAIL|VIRHE|KONSOLI)/m.test(v)) throw Object.assign(new Error(v), { oma: true }); return v;
  } catch (e) { if (e.oma || i > 90) throw e; await odota(1000); }
};
// jokainen kohtaus puhtaalta sivulta: edellisen kohtauksen sää, vesi tai asento ei vaikuta, ja kuva toistuu samana
async function kuvaa(n, portti) {
  const p = spawn('node', [join(D, 'palvelin.cjs'), String(portti), join(T, 'studio.html')], { stdio: 'ignore' });
  try {
    await aja(portti, "return S.alku([...'kallio7'].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7))");
    await aja(portti, 'apurit.js'); await aja(portti, `kohtaukset/${n}.js`); await aja(portti, 'kerrokset.js', `${join(T, n)} 2560 1440`);
  } catch (e) { throw new Error(`${n}: ${e.message}`); } finally { p.kill(); }
  console.log(execFileSync('python3', [join(D, 'kokoa.py'), T, n, join(D, '../../assets/menu')], { encoding: 'utf8' }).trim());
}
const jono = [...nimet];
const viat = [];
await Promise.all([0, 1].map(async (k) => { for (let i = 0; jono.length; i++) await kuvaa(jono.shift(), PORT + k * 20 + i).catch((e) => viat.push(e.message)); }));
{ rmSync(T, { recursive: true, force: true }); }
if (viat.length) { console.error(viat.join('\n')); process.exit(1); }
