// Pienten low poly -mallien apurit: renkaista kudottu kappale ja pikselitekstuurin maalari (puumiekka, kilpi, lapio, kuokka).
import { canvasTex } from './textures.js';

// rings = [[ [x, y, z], ... ], ...], sama pistemäärä joka renkaassa; uv(p, k, ri) -> [u px, v px] 64 x 64 -tekstuurissa.
// Päät suljetaan viuhkana.
export function loft(rings, uv, caps = [true, true]) {
  const tris = [], n = rings[0].length;
  const Q = (ri, k, kk = k) => { const p = rings[ri][k % n], [u, v] = uv(p, kk, ri); return { p, uv: [u / 64, 1 - v / 64] }; };
  for (let r = 0; r < rings.length - 1; r++) for (let k = 0; k < n; k++) {
    const a = Q(r, k), b = Q(r, k + 1, k + 1), c = Q(r + 1, k + 1, k + 1), d = Q(r + 1, k);
    tris.push([a, b, c], [a, c, d]);
  }
  for (const [ri, on, flip] of [[0, caps[0], true], [rings.length - 1, caps[1], false]]) {
    if (!on) continue;
    for (let k = 1; k < n - 1; k++) { const a = Q(ri, 0), b = Q(ri, k), c = Q(ri, k + 1); tris.push(flip ? [a, c, b] : [a, b, c]); }
  }
  return tris;
}

// paint(put) maalaa pikselit; put(x, y, [r, g, b])
export function pixelTex(paint) {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    paint((x, y, c) => { if (x < 0 || y < 0 || x > 63 || y > 63) return; const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; });
    g.putImageData(img, 0, 0);
  }, { mip: false });
}
