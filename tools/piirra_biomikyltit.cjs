// Piirtää biomien nimikyltit (ohjeet 554–559):  node tools/piirra_biomikyltit.cjs <kansio, jossa on node_modules/@fontsource>
// Vakavat, vanhat kirjaimet: kaikissa sama kirjain, jokaisella biomilla oma aineensa ja värinsä (tuohi, havu, ikipuu, suovesi, kallio). Kirjaimet
// rasteroidaan taidepikseleiksi ja särmät valaistaan ylhäältä vasemmalta. Tulos: assets/biomit/<nimi>.png (1 kuvapikseli = 1 taidepikseli).
// Kirjaimet: SIL Open Font License, npm @fontsource (nimet taulukossa).
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const juuri = process.argv[2], ulos = path.join(__dirname, '../assets/biomit');
// f kirjain, px koko, alku isomman alkukirjaimen koko, lih lihavointi, sy venytys pystyyn, vali kirjainväli, sarma särmän leveys
const KYLTIT = {
  lehto: { t: 'KOIVULEHTO', f: 'spectral-sc', px: 48, alku: 60, lih: 1, sy: 1.05, vali: 5, sarma: 3 },
  havu: { t: 'HAVUMETSÄ', f: 'spectral-sc', px: 48, alku: 60, lih: 1, sy: 1.05, vali: 5, sarma: 3 },
  aarni: { t: 'AARNIMETSÄ', f: 'spectral-sc', px: 48, alku: 60, lih: 1, sy: 1.05, vali: 5, sarma: 3 },
  suo: { t: 'SUO', f: 'spectral-sc', px: 48, alku: 60, lih: 1, sy: 1.05, vali: 5, sarma: 3 },
  vaara: { t: 'VAARA', f: 'spectral-sc', px: 48, alku: 60, lih: 1, sy: 1.05, vali: 5, sarma: 4 },
  tunturi: { t: 'TUNTURI', f: 'spectral-sc', px: 48, alku: 60, lih: 1, sy: 1.05, vali: 5, sarma: 4 },
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); let css = '';
  for (const f of new Set(Object.values(KYLTIT).map((k) => k.f))) { const d = path.join(juuri, 'node_modules/@fontsource', f, 'files'), q = fs.readdirSync(d).filter((x) => /-latin-\d+-normal\.woff2$/.test(x)).sort().pop(); css += `@font-face{font-family:"${f}";src:url(data:font/woff2;base64,${fs.readFileSync(path.join(d, q)).toString('base64')})}`; }
  await p.setContent(`<style>${css}</style>`); await p.evaluate(async (F) => { for (const f of F) await document.fonts.load(`40px "${f}"`, 'AÄ'); }, Object.values(KYLTIT).map((k) => k.f));
  fs.mkdirSync(ulos, { recursive: true });
  for (const [k, K] of Object.entries(KYLTIT)) {
    const url = await p.evaluate(([k, K]) => {
      const W = 520, H = 150, X0 = 40, Y0 = 92, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
      const h = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
      g.scale(1, K.sy); g.letterSpacing = K.vali + 'px'; g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = 'miter'; g.lineWidth = K.lih; let X = X0;
      for (const [s, px] of [[K.t[0], K.alku], [K.t.slice(1), K.px]]) { g.font = `${px}px "${K.f}"`; g.fillText(s, X, Y0 / K.sy); if (K.lih) g.strokeText(s, X, Y0 / K.sy); X += g.measureText(s).width; }
      g.setTransform(1, 0, 0, 1, 0, 0); const A = g.getImageData(0, 0, W, H).data, M = new Uint8Array(W * H); let x0 = W, x1 = 0, y0 = H, y1 = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (A[(y * W + x) * 4 + 3] > 122) { M[y * W + x] = 1; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const m = (x, y) => x >= 0 && y >= 0 && x < W && y < H ? M[y * W + x] : 0; g.clearRect(0, 0, W, H);
      const P = (x, y, v) => { x = Math.round(x); y = Math.round(y); if (!v) return; g.clearRect(x, y, 1, 1); g.fillStyle = v; g.fillRect(x, y, 1, 1); };
      // etäisyys reunaan ja siitä särmän suunta: kirjain on kuin veistetty, harja keskellä
      const R = K.sarma + 1, D = new Float32Array(W * H); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (m(x, y)) { let d = R; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (!m(x + i, y + j)) d = Math.min(d, Math.hypot(i, j)); D[y * W + x] = d; }
      const d = (x, y) => D[y * W + x] || 0, valo = (x, y) => { let gx = 0, gy = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = d(x + i, y + j); gx += i * q; gy += j * q; } const l = Math.hypot(gx, gy); return l < 1.2 ? 0 : (gx * 0.55 + gy * 0.83) / l; };   // 1 valossa, -1 varjossa, 0 harjalla
      const piirra = (V, reuna, aine) => { // V: valoisa, vaalea, keski, tumma, varjo
        for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (!m(x, y) && (m(x - 1, y) || m(x + 1, y) || m(x, y - 1) || m(x, y + 1) || m(x - 1, y - 1) || m(x, y - 2))) P(x, y, reuna);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (m(x, y)) { const s = valo(x, y), v = (y - y0) / (y1 - y0); let i = s > 0.55 ? 0 : s > 0.1 ? 1 : s > -0.35 ? 2 : s > -0.75 ? 3 : 4; const q = aine ? aine(x, y, i, v) : i; P(x, y, typeof q === 'string' ? q : V[Math.max(0, Math.min(V.length - 1, q))]); }
      };
      if (k === 'lehto') {   // tuohi: harmaanvalkoinen, mustat poikkijuovat, tyvi tummuu
        piirra(['#e9e6da', '#cbc8ba', '#a9a798', '#7c7b70', '#565750', '#3b3d38'], '#12140f', (x, y, i, v) => { const r = Math.floor(y / 4), a = h(x >> 3, r); if (y % 4 === 1 && a > 0.66 || y % 4 === 2 && a > 0.86) return '#23241f'; return i + (v > 0.86 ? 2 : v > 0.72 ? 1 : 0); });
      } else if (k === 'havu') {   // musta kuusikko: harmaanvihreä, alaosa hämärässä, havunkärjet harjana reunoissa
        piirra(['#c6cfb4', '#8fa185', '#647a65', '#425648', '#2c3b34', '#1d2823'], '#0b110e', (x, y, i, v) => { const s = (y + Math.abs((x % 8) - 4) * 1.6 - y0) / (y1 - y0); return i + (s > 0.9 ? 2 : s > 0.62 ? 1 : 0); });
        for (let y = y0; y <= y1; y += 3) for (let x = x0; x <= x1; x++) if (m(x, y) && !m(x + 1, y) && !m(x + 2, y) && !m(x + 3, y) && h(x, y) > 0.3) { P(x + 1, y + 1, '#425648'); P(x + 2, y + 2, '#2c3b34'); } else if (m(x, y) && !m(x - 1, y) && !m(x - 2, y) && !m(x - 3, y) && h(x, y) > 0.3) { P(x - 1, y + 1, '#647a65'); P(x - 2, y + 2, '#425648'); }
      } else if (k === 'aarni') {   // harmaantunut ikipuu, syyt pystyyn, tumma sammal yläpinnoilla, muutama pitkä naava
        const ylos = (x, y) => { let q = 0; while (q < 9 && m(x, y - q - 1)) q++; return q; };
        piirra(['#cfc6ae', '#a39a83', '#7d7461', '#585143', '#3a352c'], '#0f0d0a', (x, y, i, v) => { const q = ylos(x, y), s = 1 + Math.floor(h(x >> 1, 7) * 3.2); if (q < s && v < 0.8 && h(x >> 3, 3) > 0.25) return q === 0 ? '#93a05a' : q === 1 ? '#6a7a3c' : '#47552c'; return i + (h(x, (y + (x >> 1)) >> 4) < 0.22 ? 1 : 0); });
        for (let x = x0 + 2; x < x1 - 1; x++) if (h(x, 21) > 0.8) { let y = y1; while (y > y0 && !m(x, y)) y--; if (y < Y0 - 14) continue; const l = 4 + Math.floor(h(x, 5) ** 2 * 15); for (let j = 1; j <= l; j++) P(x, y + j, j < l * 0.35 ? '#87917a' : j < l * 0.7 ? '#626d5b' : '#424b40'); }
      } else if (k === 'suo') {   // ruosteinen pronssi, joka vajoaa mustaan veteen; alhaalla sumujuovia
        const vesi = Y0; piirra(['#e3cfa0', '#b7935a', '#8a6638', '#5d4427', '#3a2c1d', '#241d16'], '#100c08', (x, y, i, v) => i + (y > vesi - 5 ? 2 : y > vesi - 13 ? 1 : 0)); g.clearRect(0, vesi, W, H);
        for (let j = 0; j < 16; j++) { if (j % 4 === 3 || j < 2) continue; const s = Math.round(Math.sin(j * 1.3) * Math.min(2, j * 0.25)); for (let x = x0 - 6; x <= x1 + 6; x++) if (m(x + s, vesi - 1 - Math.round(j * 1.35))) P(x, vesi + 2 + j, j < 6 ? '#4a3722' : j < 11 ? '#33281c' : '#241d16'); }
        for (const [j, a, l] of [[0, 34, 0.04], [5, 26, 0.6], [11, 14, 0.7]]) for (let x = x0 - a; x <= x1 + a; x++) if (h((x + j * 9) >> 4, j) > l) P(x, vesi + j, j === 0 ? '#b9b69f' : j < 0 ? '#9a9a88' : '#6f7063');
      } else {   // kallio: isot lohkopinnat, syvä halkeama, jossa kvartsia; tunturissa huurre
        const tun = k === 'tunturi', hal = (x) => y0 + (y1 - y0) * 0.5 + Math.sin(x * 0.07) * 7 + (h(x >> 2, 6) - 0.5) * 5;
        piirra(tun ? ['#eef2f2', '#b4c0c6', '#87959e', '#5d6b76', '#3c4750'] : ['#dcd8cc', '#a5a39b', '#7a7a76', '#54565a', '#36383d'], '#0e0f11', (x, y, i, v) => { if (tun) { let q = 0; while (q < 5 && m(x, y - q - 1)) q++; if (q < 1 + h(x >> 1, 3) * 3) return q > 1 ? '#c9d6dc' : '#f4f8f8'; } else { const e = y - Math.round(hal(x)); if (e === 0) return '#f1ebe6'; if (e === 1) return h(x >> 1, 2) > 0.4 ? '#c9b9b4' : '#1a1b1e'; if (e === -1) return '#1a1b1e'; } const f = h(Math.floor((x + y * 0.7) / 9), Math.floor((y - x * 0.4) / 11)); return i + (f > 0.7 ? 1 : f < 0.12 && i > 0 ? -1 : 0); });
      }
      const Q = g.getImageData(0, 0, W, H).data; let a0 = W, a1 = 0, b0 = H, b1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Q[(y * W + x) * 4 + 3]) { a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); }
      const o = document.createElement('canvas'); o.width = a1 - a0 + 1; o.height = b1 - b0 + 1; o.getContext('2d').drawImage(c, -a0, -b0); return o.toDataURL('image/png');
    }, [k, K]);
    const B = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(path.join(ulos, k + '.png'), B); console.log(k, B.readUInt32BE(16), 'x', B.readUInt32BE(20), B.length, 'tavua');
  }
  await b.close();
})();
