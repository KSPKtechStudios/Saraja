// Kokoaa studion samoilla asetuksilla kuin build.mjs: node tools/menukuvat/rakenna.mjs <tuloste.html>
import { build } from 'esbuild'; import fs from 'fs';
import { ESBUILD, sivu } from '../koonti.mjs';
const r = await build({ ...ESBUILD, entryPoints: ['tools/menukuvat/studio.js'] });
fs.writeFileSync(process.argv[2], await sivu(r.outputFiles[0].text));
