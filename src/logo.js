// Sarajan kivilogo. Käytössä käynnistysruudussa (src/splash.js, joka ladataan ennen varsinaista pelikoodia) ja
// päävalikossa. Kaikki on kokonaislukupikseleitä, joiden koko on pxDev() laitepikseliä, joten logo on terävä joka näytöllä.
export const FONT = '"Cinzel", "Trajan Pro", "Palatino Linotype", Palatino, Georgia, serif';
const PAL = {
  stone: ['#e2dfd4', '#cfccc0', '#bbb8ab', '#a8a597', '#959284', '#838071', '#706d60', '#5e5b50', '#4c4a41', '#3c3a33'],
  moss: ['#9fb45a', '#7f9a3e', '#62802e', '#4a6524'],
};
export const hashp = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };

// Logon kirjainmuoto: teksti piirretään pienellä resoluutiolla ja kynnystetään koviksi pikseleiksi
export function textMask(text, size, spacing) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  const font = `700 ${size}px ${FONT}`;
  c.font = font;
  const chars = [...text], ws = chars.map((ch) => c.measureText(ch).width), sp = size * spacing;
  const W = Math.ceil(ws.reduce((a, b) => a + b, 0) + sp * (chars.length - 1)) + 4, H = Math.ceil(size * 1.3) + 4;
  cv.width = W; cv.height = H;
  c.font = font; c.fillStyle = '#fff'; c.textBaseline = 'alphabetic';
  let x = 2;
  chars.forEach((ch, i) => { c.fillText(ch, x, Math.round(size * 1.02) + 2); x += ws[i] + sp; });
  const d = c.getImageData(0, 0, W, H).data, m = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) m[i] = d[i * 4 + 3] >= 120 ? 1 : 0;
  return { m, W, H };
}

// Pikselikoko: kokonaisluku laitepikseleitä, 1-2,2 CSS-pikseliä näytön korkeuden mukaan (puhelimella tarkempi)
export function pxDev() { const dpr = window.devicePixelRatio || 1; return Math.max(1, Math.round(dpr * Math.min(2.2, Math.max(1, innerHeight / 360)))); }
export function place(cv) {
  const dpr = window.devicePixelRatio || 1, s = pxDev();
  cv.style.width = (cv.width * s / dpr) + 'px';
  cv.style.height = (cv.height * s / dpr) + 'px';
  return cv;
}

// Kiveen hakattu logo: harmaa kivi, lohkeilleet reunat, halkeamat, pilkullinen hakkuujälki, syvä viiste ja
// sammalta kirjainten yläreunoilla. Kaikki satunnaisuus on hajautusfunktiosta, joten logo on aina sama.
export function stoneText(text, size) {
  const src = textMask(text.toUpperCase(), size, 0.04);
  const { W, H } = src, m = src.m.slice();
  const at0 = (x, y) => x >= 0 && y >= 0 && x < W && y < H && src.m[y * W + x];
  // lohkeamat: reunapikseleitä irti pieninä ryhminä
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!at0(x, y)) continue;
    const edge = !at0(x - 1, y) || !at0(x + 1, y) || !at0(x, y - 1) || !at0(x, y + 1);
    if (edge && hashp(Math.floor(x / 2) * 3.1, Math.floor(y / 2) * 7.7) < 0.16) m[y * W + x] = 0;
  }
  const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && m[y * W + x];
  let top = H, bot = 0, left = W, right = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) { top = Math.min(top, y); bot = Math.max(bot, y); left = Math.min(left, x); right = Math.max(right, x); }
  // halkeamat: lyhyitä satunnaiskävelyjä kirjainten sisällä
  const crack = new Uint8Array(W * H);
  for (let k = 0; k < Math.round(W / 9); k++) {
    let x = Math.floor(left + hashp(k, 1.3) * (right - left)), y = Math.floor(top + hashp(k, 2.9) * (bot - top));
    for (let i = 0; i < 4 + hashp(k, 5.1) * 7; i++) {
      if (at(x, y)) crack[y * W + x] = 1;
      x += hashp(k, i) < 0.5 ? 1 : 0; y += hashp(k * 3, i) < 0.6 ? 1 : -1;
    }
  }
  const shadowLen = Math.max(3, Math.round(size / 14)), pad = 3 + shadowLen;
  const cw = right - left + 1 + 2 * 3 + shadowLen, ch = bot - top + 1 + 2 * 3 + shadowLen;
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const c = cv.getContext('2d');
  const ox = left - 3, oy = top - 3;
  const A = (x, y) => at(x + ox, y + oy);
  const px = (x, y, col) => { c.fillStyle = col; c.fillRect(x, y, 1, 1); };
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {   // pudotusvarjo
    if (A(x, y)) continue;
    for (let sl = 1; sl <= shadowLen; sl++) if (A(x - sl, y - sl) || A(x, y - sl)) { px(x, y, `rgba(0,0,0,${(0.78 - sl * 0.08).toFixed(2)})`); break; }
  }
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {   // ääriviiva
    if (A(x, y)) continue;
    if (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1)) px(x, y, '#14120e');
  }
  const P = PAL.stone, N = P.length, span = Math.max(1, bot - top);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    if (!A(x, y)) continue;
    const sy = y + oy;
    let i = Math.floor((sy - top) / (span + 1) * 4) + 2;         // loiva pystyliuku keskisävyissä
    if (!A(x, y - 1)) i -= 3; else if (!A(x, y - 2)) i -= 2;      // viiste: yläpinta valossa
    if (!A(x - 1, y)) i -= 1; else if (!A(x - 2, y)) i -= 1;
    if (!A(x, y + 1)) i += 3; else if (!A(x, y + 2)) i += 1;      // alapinta varjossa
    if (!A(x + 1, y)) i += 2;
    const g = hashp(x * 1.7, y * 2.3);
    if (g < 0.16) i += 1; else if (g > 0.9) i -= 1;              // hakkuujälki
    if (hashp(Math.floor(x / 3), Math.floor(y / 3) + 50) < 0.2) i += 1;   // isompia tummia laikkuja
    let col = P[Math.max(0, Math.min(N - 1, i))];
    if (crack[(y + oy) * W + x + ox]) col = '#2a2823';
    // sammal: yläreunoilla ja niiden alla, laikuittain
    const mossy = hashp(Math.floor(x / 4) + 9, 3.3) < 0.45;
    if (mossy && (!A(x, y - 1) || (!A(x, y - 2) && hashp(x, y) < 0.6))) col = PAL.moss[Math.floor(hashp(x, y * 3) * 3)];
    px(x, y, col);
  }
  // sammalta myös reunan yli (pieniä tupsuja)
  for (let y = 1; y < ch; y++) for (let x = 0; x < cw; x++) if (A(x, y) && !A(x, y - 1) && hashp(Math.floor(x / 4) + 9, 3.3) < 0.45 && hashp(x * 5, y) < 0.35) px(x, y - 1, PAL.moss[3]);
  // kirjainten näkyvä alue (ilman varjon ja reunuksen tilaa), jotta alaotsikko ja viiva voidaan keskittää logoon
  cv.meta = { x0: 3, x1: cw - 4 - shadowLen, inkBot: ch - 4 - shadowLen };
  return cv;
}

// Latausnäytön kivilogo (sama kuin päävalikossa), noin frac näytön leveydestä
export function makeLogo(frac = 0.34, aspect = 1.8) {
  const px = pxDev() / (window.devicePixelRatio || 1);
  const probe = textMask('SARAJA', 40, 0.04);
  const tSize = Math.max(20, Math.min(260, Math.round(40 * (Math.min(innerWidth, innerHeight * aspect) * frac / px) / probe.W)));
  return place(stoneText('Saraja', tSize));
}
