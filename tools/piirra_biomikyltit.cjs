// Piirtää biomien nimikyltit (ohje 554):  node tools/piirra_biomikyltit.cjs <kansio, jossa on node_modules/@fontsource>
// Jokaisella biomilla on oma kirjoitusasunsa ja pieni pikselikoriste. Kirjaimet rasteroidaan taidepikseleiksi ja sävytetään: valo
// ylhäältä vasemmalta, tumma ääriviiva ja syvyys. Tulos: assets/biomit/<nimi>.png (1 kuvapikseli = 1 taidepikseli).
// Kirjaimet (SIL Open Font License, npm @fontsource): yesteryear, bahiana, uncial-antiqua, amarante, caesar-dressing.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const juuri = process.argv[2], ulos = path.join(__dirname, '../assets/biomit');
const KYLTIT = {
  lehto: { t: 'Koivulehto', f: 'yesteryear', px: 62, lih: 0.5, sy: 1, vali: 0 },
  havu: { t: 'HAVUMETSÄ', f: 'bahiana', px: 62, lih: 1.7, sy: 1, vali: 5 },
  aarni: { t: 'Aarnimetsä', f: 'uncial-antiqua', px: 46, lih: 0.7, sy: 1.08, vali: 0 },
  suo: { t: 'SUO', f: 'amarante', px: 54, lih: 1.1, sy: 1, vali: 13 },
  vaara: { t: 'VAARA', f: 'caesar-dressing', px: 56, lih: 1.6, sy: 1, vali: 4 },
  tunturi: { t: 'TUNTURI', f: 'caesar-dressing', px: 50, lih: 1.4, sy: 1, vali: 3 },
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); let css = '';
  for (const f of new Set(Object.values(KYLTIT).map((k) => k.f))) { const d = path.join(juuri, 'node_modules/@fontsource', f, 'files'), q = fs.readdirSync(d).filter((x) => /-latin-\d+-normal\.woff2$/.test(x)).sort().pop(); css += `@font-face{font-family:"${f}";src:url(data:font/woff2;base64,${fs.readFileSync(path.join(d, q)).toString('base64')})}`; }
  await p.setContent(`<style>${css}</style>`); await p.evaluate(async (F) => { for (const f of F) await document.fonts.load(`40px "${f}"`, 'Aä'); }, Object.values(KYLTIT).map((k) => k.f));
  fs.mkdirSync(ulos, { recursive: true });
  for (const [k, K] of Object.entries(KYLTIT)) {
    const url = await p.evaluate(([k, K]) => {
      const W = 420, H = 130, X0 = 50, Y0 = 82, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
      const h = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
      g.font = `${K.px}px "${K.f}"`; g.scale(1, K.sy); g.letterSpacing = K.vali + 'px'; g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.fillText(K.t, X0, Y0 / K.sy); if (K.lih) { g.lineWidth = K.lih; g.strokeText(K.t, X0, Y0 / K.sy); } g.setTransform(1, 0, 0, 1, 0, 0);
      const A = g.getImageData(0, 0, W, H).data, M = new Uint8Array(W * H); let x0 = W, x1 = 0, y0 = H, y1 = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (A[(y * W + x) * 4 + 3] > 118) { M[y * W + x] = 1; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const m = (x, y) => x >= 0 && y >= 0 && x < W && y < H && M[y * W + x]; g.clearRect(0, 0, W, H);
      const P = (x, y, v) => { x = Math.round(x); y = Math.round(y); if (!v) return; g.clearRect(x, y, 1, 1); g.fillStyle = v; g.fillRect(x, y, 1, 1); };
      const kirjain = (vari, reuna, syvyys = 2) => {   // ääriviiva ja syvyys alas oikealle, sitten täyttö
        for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (!m(x, y)) { let r = m(x - 1, y) || m(x + 1, y) || m(x, y - 1) || m(x, y + 1); for (let s = 1; s <= syvyys && !r; s++) r = m(x, y - s - 1) || m(x - 1, y - s); if (r) P(x, y, reuna); }
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m(x, y)) P(x, y, vari(x, y, { valo: !m(x, y - 1) || !m(x - 1, y) && m(x, y + 1), varjo: !m(x, y + 1) || !m(x + 1, y) && m(x, y - 1), v: (y - y0) / (y1 - y0) }));
      };
      const mid = (x0 + x1) / 2;
      if (k === 'lehto') {
        const V = ['#fffbe9', '#e9efc0', '#c3d982', '#9cc056'];
        kirjain((x, y, q) => q.valo ? V[0] : q.varjo ? V[3] : q.v < 0.45 ? V[0] : q.v < 0.68 ? V[1] : V[2], '#2c4a24', 2);
        // koivunoksa nimen alla
        const oy = 91, lehti = (x, y, s, t) => { const R = [[1, 0], [2, 1], [3, 1], [2, 1], [1, 0]]; R.forEach(([w, a], j) => { for (let i = 0; i < w + (t ? 1 : 0); i++) P(x + s * (j + 1), y + (s > 0 ? -1 : 1) * 0 + i - a - j * 0.6 * t, i === 0 ? '#cfe37a' : i === w - 1 && w > 1 ? '#6b9a3c' : '#9cc34f'); }); };
        for (let x = x0 + 26; x < x1 - 14; x++) { const u = (x - x0 - 26) / (x1 - x0 - 40), y = oy + Math.sin(u * 5.2) * 2.6 - u * 3; P(x, y, h(x) > 0.86 ? '#3b3831' : '#e4e0d0'); if (u < 0.55) P(x, y + 1, h(x, 3) > 0.8 ? '#3b3831' : '#a9a493'); if (x % 19 === 5) lehti(x, y - 2, 1, 1); if (x % 19 === 14) lehti(x, y + 3, 1, -1); }
      } else if (k === 'havu') {
        const V = ['#d3e2b0', '#86ad72', '#4f8259', '#2f5d47'];   // kirjaimet kuin kuusikko: latvat valossa, tyvi varjossa
        kirjain((x, y, q) => { const s = y + Math.abs((x + 400) % 10 - 5) * 0.9; return q.valo ? V[0] : q.varjo ? V[3] : s < y0 + 20 ? V[1] : s < y0 + 36 ? V[2] : V[3]; }, '#12251d', 2);
        const kuusi = (cx, ty, H2, w) => { for (let j = 0; j < H2; j++) { const t = j / H2, r = j % 5, l = Math.floor(w * t * (0.6 + r * 0.12)); for (let i = -l - 1; i <= l + 1; i++) P(cx + i, ty - H2 + j, Math.abs(i) > l ? (m(cx + i, ty - H2 + j) ? '#12251d' : null) : i < -l * 0.3 ? '#8fb878' : i > l * 0.35 ? '#2f5d47' : '#4f8259'); } P(cx, ty, '#6b4a30'); P(cx, ty + 1, '#6b4a30'); };
        kuusi(x0 - 17, y1, 40, 9); kuusi(x0 - 29, y1, 25, 6); kuusi(x1 + 18, y1, 40, 9); kuusi(x1 + 30, y1, 25, 6);
      } else if (k === 'aarni') {
        const V = ['#dccb9c', '#ab9468', '#806a48', '#564530'];   // vanha puu, päällä sammal, naava roikkuu
        const syv = (x, y) => { let d = 0; while (d < 9 && m(x, y - d - 1)) d++; return d; };
        kirjain((x, y, q) => { const d = syv(x, y), sam = 1 + Math.floor(h(x >> 1, 7) * 3.4); if (d < sam && y < Y0 - 5) return d === 0 ? '#c2d86a' : d === 1 ? '#8fb045' : '#5f8233'; return q.varjo ? V[3] : q.valo ? V[0] : h(x >> 1, y >> 3) > 0.74 ? V[2] : h(x, y >> 4) < 0.12 ? V[3] : V[1]; }, '#1c170f', 2);
        for (let x = x0 + 2; x < x1 - 1; x++) if (h(x, 21) > 0.62) { let y = y1 + 6; while (y > y0 && !m(x, y)) y--; if (y < Y0 - 16 || m(x, y + 1)) continue; const l = 2 + Math.floor(h(x, 5) * 9); for (let j = 1; j <= l; j++) P(x, y + j + 1, j < 3 ? '#a9ba8b' : j < 6 ? '#879970' : '#647658'); }
      } else if (k === 'suo') {
        const V = ['#fff0bd', '#e8bf5f', '#c08f3a', '#7d5a28'], vesi = y1 + 1;   // kirjaimet seisovat vedessä ja peilautuvat siitä
        kirjain((x, y, q) => q.valo ? V[0] : q.varjo ? V[3] : q.v < 0.42 ? V[1] : V[2], '#2e2415', 1);
        g.clearRect(0, vesi, W, H);
        for (let j = 0; j < 15; j++) for (let x = x0 - 14; x <= x1 + 14; x++) { const s = Math.round(Math.sin(j * 1.7) * (j > 3 ? 1.6 : 0.5)); if (j % 5 === 4 && h(x >> 3, j) > 0.3) continue; if (m(x + s, vesi - Math.round(j * 1.6))) P(x, vesi + 1 + j, j < 5 ? '#8c6d35' : j < 10 ? '#665331' : '#463d2a'); }
        for (let x = x0 - 26; x <= x1 + 26; x++) { if (h(x >> 2, 2) > 0.12) P(x, vesi, '#d9dcc4'); if (h(x >> 3, 9) > 0.62) P(x, vesi + 5, '#8b9484'); if (h(x >> 3, 4) > 0.75) P(x, vesi + 10, '#6d766a'); }
        for (const [x, l, k2] of [[x0 - 20, 27, 2], [x0 - 14, 19, -1], [x0 - 25, 16, -2], [x1 + 14, 22, 2], [x1 + 20, 30, -2], [x1 + 25, 17, 2]]) { for (let j = 0; j < l; j++) P(x + k2 * (j / l) ** 2 * 1.5, vesi - j, j < l * 0.4 ? '#6f6a34' : '#a39a4e'); const tx = x + k2 * 1.5, ty = vesi - l; for (const [i, j, v] of [[-1, -1, 0], [0, -1, 0], [1, -1, 1], [-1, 0, 0], [0, 0, 0], [1, 0, 1], [2, 0, 2], [-1, 1, 0], [0, 1, 1], [1, 1, 2], [0, 2, 2], [0, -2, 0]]) P(tx + i, ty + j, ['#fffdf2', '#e6e0c8', '#b9b196'][v]); }   // tupasvillat
      } else {
        const tun = k === 'tunturi', V = tun ? ['#f4f3ee', '#bfcad0', '#93a2ac', '#5f6e7a'] : ['#efe9da', '#b3afa3', '#8a8880', '#55565a'];   // hakattu kivi: särmät ja halkeama, jossa kvartsia
        kirjain((x, y, q) => { const f = h(Math.floor((x + y * 0.6) / 7), Math.floor((y - x * 0.35) / 8)); return q.valo ? V[0] : q.varjo ? V[3] : f > 0.68 ? V[2] : f < 0.16 ? '#cfcabc' : V[1]; }, '#1d1d20', 3);
        for (let u = 0; u < x1 - x0; u++) { const x = x0 + u, y = y0 + 17 + Math.sin(u * 0.11) * 4 + (h(u >> 2, 6) - 0.5) * 4 - u * 0.02; if (tun) continue; for (const j of [0, 1]) if (m(x, Math.round(y) + j)) P(x, y + j, j ? '#9a8f8a' : h(u, 1) > 0.5 ? '#ffffff' : '#ecdcd8'); }
        if (tun) for (let x = x0; x <= x1; x++) { let y = y0; while (y < y1 && !m(x, y)) y++; for (let j = 0; j < 2 + h(x >> 1, 3) * 4; j++) if (m(x, y + j)) P(x, y + j, j > 2 ? '#d5e2ea' : '#ffffff'); }
        const kivi = (cx, r) => { for (let j = -r; j <= 0; j++) for (let i = -r; i <= r; i++) if (Math.hypot(i, j * 1.5) <= r) P(cx + i, y1 + 1 + j, i + j * 1.5 < -r * 0.6 ? V[0] : i > r * 0.35 ? V[3] : V[1]); };
        const manty = (cx, l, s) => { for (let j = 0; j < l; j++) { P(cx + s * Math.sin(j * 0.16) * 1.5, y1 - j, j > l * 0.5 ? '#d08a4c' : '#7d5638'); P(cx + 1 + s * Math.sin(j * 0.16) * 1.5, y1 - j, '#4e3626'); } for (const [dx, dy, a, b2] of [[0, -l, 7, 3], [-s * 5, -l + 7, 5, 2], [s * 5, -l + 12, 4, 2]]) for (let j = -b2; j <= b2; j++) for (let i = -a; i <= a; i++) if (Math.hypot(i / a, j / b2) < 0.9 + h(i, j + cx) * 0.25) P(cx + dx + i, y1 + dy + j, i / a + j / b2 * 1.4 < -0.5 ? '#9dbb62' : i / a + j / b2 < 0.45 ? '#64893f' : '#3d5b33'); };
        if (!tun) { manty(x0 - 17, 37, 1); manty(x1 + 19, 31, -1); } kivi(x0 - 7, 5); kivi(x1 + 9, 6);
      }
      // rajaus sisällön mukaan
      const D = g.getImageData(0, 0, W, H).data; let a0 = W, a1 = 0, b0 = H, b1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (D[(y * W + x) * 4 + 3]) { a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); }
      const o = document.createElement('canvas'); o.width = a1 - a0 + 1; o.height = b1 - b0 + 1; o.getContext('2d').drawImage(c, -a0, -b0); return o.toDataURL('image/png');
    }, [k, K]);
    const B = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(path.join(ulos, k + '.png'), B); console.log(k, B.readUInt32BE(16), 'x', B.readUInt32BE(20), B.length, 'tavua');
  }
  await b.close();
})();
