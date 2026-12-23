// Pitää studion auki ja ajaa sille annettua koodia: node palvelin.cjs <portti>. POST /  = JS (g ja S käytössä); X-Kuva: tiedosto leveys korkeus
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const { execSync } = require('child_process');
(async () => {
  const portti = +process.argv[2] || 4801, html = process.argv[3];
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], handleSIGTERM: false, handleSIGINT: false });
  for (const m of ['SIGTERM', 'SIGINT']) process.on(m, async () => { await b.close().catch(() => {}); process.exit(0); });
  const p = await b.newPage({ viewport: { width: 320, height: 180 }, deviceScaleFactor: 1 });
  p.setDefaultTimeout(600000); let loki = [];
  p.on('pageerror', (e) => loki.push('VIRHE ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  p.on('console', (m) => { if (m.type() === 'error') loki.push('KONSOLI ' + m.text().slice(0, 600)); });
  await p.goto('file://' + path.resolve(html)); await p.waitForFunction(() => window.__saraja && window.S, null, { timeout: 200000 });
  let jono = Promise.resolve();
  http.createServer((q, s) => {
    let t = ''; q.on('data', (d) => { t += d; }); q.on('end', () => {
      jono = jono.then(async () => {
        loki = []; const t0 = Date.now(); let v;
        try {
          v = await p.evaluate(async (koodi) => { const r = await new (Object.getPrototypeOf(async function () {}).constructor)('g', 'S', 'THREE', koodi)(window.__saraja, window.S, window.THREE); return typeof r === 'string' ? r : JSON.stringify(r); }, t);
          const k = q.headers['x-kuva'];
          if (k) { const [f, w, h, l] = k.split(' '); const u = await p.evaluate(([w, h, l, ty]) => window.S.kuva(w, h, l, ty), [+w, +h, +(l || 0.95), f.endsWith('.png') ? 'image/png' : 'image/webp']); fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); v = (v ? v + '\n' : '') + 'kuva ' + f; }
        } catch (e) { v = 'FAIL ' + e.message.slice(0, 900); }
        s.end((v || 'ok') + (loki.length ? '\n' + loki.slice(0, 6).join('\n') : '') + `\n(${((Date.now() - t0) / 1000).toFixed(1)} s)\n`);
      });
    });
  }).listen(portti, '127.0.0.1', () => console.log('valmis', portti));
})();
