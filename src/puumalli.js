// Puun leikkaaminen (ohje 481): kirveen lovet, katkaisupinnat ja rungon pätkät leikataan oikeasti puun omasta mallista.
// Kaikki mitat ovat metrejä puun omassa avaruudessa (y = runkoa pitkin tyvestä, mittakaava s/sy jo mukana).
import * as THREE from 'three';
import { hash2 } from './noise.js';

const V = 11;   // paikka 3, normaali 3, uv 2, väri 3
const _pohja = new WeakMap();

// Pohja: runko-osan yhtenäiset osat erikseen. Varsi (korkein yhtenäinen osa) leikataan, oksat kuuluvat kokonaan siihen kohtaan, josta ne lähtevät.
function pohja(geo) {
  if (_pohja.has(geo)) return _pohja.get(geo);
  const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, n = P.count;
  const D = new Float32Array(n * V);
  for (let i = 0; i < n; i++) D.set([P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), U ? U.getX(i) : 0, U ? U.getY(i) : 0, C ? C.getX(i) : 1, C ? C.getY(i) : 1, C ? C.getZ(i) : 1], i * V);
  const R = g.groups.length ? g.groups : [{ start: 0, count: n }], G0 = R[0], tri = G0.count / 3, par = Array.from({ length: tri }, (_, i) => i), hae = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  const pai = new Map();
  for (let t = 0; t < tri; t++) for (let k = 0; k < 3; k++) { const i = (G0.start + t * 3 + k) * V, a = `${Math.round(D[i] * 500)},${Math.round(D[i + 1] * 500)},${Math.round(D[i + 2] * 500)}`, o = pai.get(a); if (o == null) pai.set(a, t); else par[hae(t)] = hae(o); }
  const osat = new Map();
  for (let t = 0; t < tri; t++) {
    const j = hae(t); let o = osat.get(j); if (!o) osat.set(j, o = { t: [], lo: 1e9, hi: -1e9, r: 1e9, y: 0 }); o.t.push(G0.start + t * 3);
    for (let k = 0; k < 3; k++) { const i = (G0.start + t * 3 + k) * V, y = D[i + 1], r = Math.hypot(D[i], D[i + 2]); o.lo = Math.min(o.lo, y); o.hi = Math.max(o.hi, y); if (r < o.r) { o.r = r; o.y = y; } }
  }
  const L = [...osat.values()], ala = L.filter((o) => o.lo < 0.25), varsi = (ala.length ? ala : L).reduce((a, b) => (b.hi - b.lo > a.hi - a.lo ? b : a));
  // lehvä kuuluu siihen oksaan, joka on sitä lähinnä: riippuva havu irtoaa oksansa mukana
  const oksat = L.filter((o) => o !== varsi), OP = []; oksat.forEach((o) => { o.juuri = o.lo < 0.3 && o.hi < 1.1; if (!o.juuri) for (const i of o.t) OP.push([D[i * V], D[i * V + 1], D[i * V + 2], o.y], [D[(i + 1) * V], D[(i + 1) * V + 1], D[(i + 1) * V + 2], o.y]); });
  const oksaY = (x, y, z) => { let b = x * x + z * z, oy = y; for (const q of OP) { const d = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (d < b) { b = d; oy = q[3]; } } return oy; };
  const lehdet = R.slice(1).map((G) => { const o = []; for (let t = 0; t < G.count; t += 6) { const m = Math.min(6, G.count - t); const c = [0, 0, 0]; for (let k = 0; k < m; k++) for (let a = 0; a < 3; a++) c[a] += D[(G.start + t + k) * V + a] / m; o.push([G.start + t, m, oksaY(...c)]); } return o; });
  const B = { D, varsi: varsi.t, oksat, lehdet, ylin: varsi.hi, osia: R.length };
  _pohja.set(geo, B); return B;
}

const karki = (D, i, s, sy) => { const v = Array.from(D.subarray(i * V, i * V + V)); v[0] *= s; v[1] *= sy; v[2] *= s; return v; };
const vali = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
// Monikulmio kahtia: f(v) < 0 on sisällä. rako = leikkausjana
function halkaise(poly, f) {
  const sis = [], ulk = [], rako = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    (fa < 0 ? sis : ulk).push(a);
    if (fa < 0 !== fb < 0) { const m = vali(a, b, fa / (fa - fb)); sis.push(m); ulk.push(m); rako.push(m); }
  }
  return { sis, ulk, rako: rako.length === 2 ? rako : null };
}
// Uusi pinta leikkausjanoista: viuhka pisteestä c, normaali n
function pinta(ulos, janat, c, n, m, uv) {
  const v = (p) => [p[0], p[1], p[2], n[0], n[1], n[2], ...uv(p), 1, 1, 1];
  for (const [a, b] of janat) {
    const x1 = a[0] - c[0], y1 = a[1] - c[1], z1 = a[2] - c[2], x2 = b[0] - c[0], y2 = b[1] - c[1], z2 = b[2] - c[2];
    const d = (y1 * z2 - z1 * y2) * n[0] + (z1 * x2 - x1 * z2) * n[1] + (x1 * y2 - y1 * x2) * n[2]; if (Math.abs(d) < 1e-8) continue;
    ulos.push({ m, p: d > 0 ? [v(c), v(a), v(b)] : [v(c), v(b), v(a)] });
  }
}

export class Puumalli {
  constructor(geo, s, sy) { this.B = pohja(geo); this.s = s; this.sy = sy; this.ylin = this.B.ylin * sy; this.siivut = new Map(); }
  varsi() { return this._v ||= this.B.varsi.map((i) => ({ m: 0, p: [0, 1, 2].map((k) => karki(this.B.D, i + k, this.s, this.sy)) })); }
  // rungon keskikohta ja säde korkeudella y
  siivu(y) {
    const k = Math.round(y * 20); if (this.siivut.has(k)) return this.siivut.get(k);
    const P = []; for (const t of this.varsi()) { const r = halkaise(t.p, (v) => v[1] - y - 1e-4).rako; if (r) P.push(...r); }
    let S = { x: 0, z: 0, r: 0.05 };
    if (P.length) { const x = P.reduce((a, p) => a + p[0], 0) / P.length, z = P.reduce((a, p) => a + p[2], 0) / P.length; S = { x, z, r: Math.max(0.02, P.reduce((a, p) => a + Math.hypot(p[0] - x, p[2] - z), 0) / P.length) }; }
    this.siivut.set(k, S); return S;
  }
  // lovi = [suunta (rad), korkeus, syvyys, puolikorkeus pinnalla]
  lovea(tris, [a, y, d, h]) {
    const S = this.siivu(y), ax = Math.cos(a), az = Math.sin(a), u0 = S.r - d, k = h / d, u = (v) => (v[0] - S.x) * ax + (v[2] - S.z) * az;
    const f1 = (v) => v[1] - y - k * (u(v) - u0), f2 = (v) => y - v[1] - k * (u(v) - u0), out = [], J1 = [], J2 = [], n = this.B.osia;
    for (const t of tris) {
      const A = halkaise(t.p, f1); if (A.ulk.length > 2) out.push({ m: t.m, p: A.ulk }); if (A.sis.length < 3) continue;
      if (A.rako) { const [p, q] = A.rako, fp = f2(p), fq = f2(q); if (fp < 0 || fq < 0) J1.push(fp < 0 && fq < 0 ? [p, q] : fp < 0 ? [p, vali(p, q, fp / (fp - fq))] : [vali(p, q, fp / (fp - fq)), q]); }
      const C = halkaise(A.sis, f2); if (C.ulk.length > 2) out.push({ m: t.m, p: C.ulk }); if (C.rako) J2.push(C.rako);
    }
    const c = [S.x + ax * u0, y, S.z + az * u0], l = Math.hypot(1, k), uv = (p) => [((p[2] - S.z) * ax - (p[0] - S.x) * az) * 1.6, u(p) * 1.6];
    pinta(out, J1, c, [ax * k / l, -1 / l, az * k / l], n, uv); pinta(out, J2, c, [ax * k / l, 1 / l, az * k / l], n, uv);
    return out;
  }
  // Katkaisu korkeudelta y: puoli = 1 säilyttää yläosan, -1 alaosan
  katkaise(tris, y, puoli, saloja = false) {
    const out = [], J = [], n = this.B.osia, S = this.siivu(y);
    for (const t of tris) { const A = halkaise(t.p, (v) => (y - v[1]) * puoli); if (A.sis.length > 2) out.push({ m: t.m, p: A.sis }); if (A.rako && A.rako.every((p) => Math.hypot(p[0] - S.x, p[2] - S.z) < S.r * 2.2)) J.push(A.rako); }
    if (!J.length) return out;
    const c = [0, 0, 0]; for (const j of J) for (const p of j) for (let i = 0; i < 3; i++) c[i] += p[i] / J.length / 2; c[1] = y;
    pinta(out, J, c, [0, -puoli, 0], n + 1, (p) => [0.5 + (p[0] - S.x) / S.r * 0.38, 0.5 + (p[2] - S.z) / S.r * 0.38]);
    if (saloja) for (let i = 0; i < 6; i++) {   // murtuneen sauman pystyt sälöt
      const e = J[(hash2(i, 3, 71 + puoli) * J.length) | 0][0], t = 0.35 + hash2(i, 5, 71) * 0.5, x = c[0] + (e[0] - c[0]) * t, z = c[2] + (e[2] - c[2]) * t, w = S.r * 0.16, H = S.r * (0.35 + hash2(i, 7, 71) * 0.8), a = hash2(i, 9, 71) * 6;
      const Q = [0, 2.1, 4.2].map((b) => [x + Math.cos(a + b) * w, y, z + Math.sin(a + b) * w]), top = [x, y - puoli * H, z];
      for (let q = 0; q < 3; q++) { const A = Q[q], B = Q[(q + 1) % 3], mx = (A[0] + B[0]) / 2 - x, mz = (A[2] + B[2]) / 2 - z, l = Math.hypot(mx, mz) || 1, N = [mx / l, 0, mz / l]; pinta(out, [[A, B]], top, N, n, (p) => [p[0] * 1.6 + p[2] * 1.6, p[1] * 1.6]); }
    }
    return out;
  }
  // rakenna({ lovet, y0, y1, karsi, akseli }): y0/y1 = säilyvä väli (null = koko puu), karsi = välit [a, b], joilta oksat on lyöty pois, akseli = kohta, jonka ympärille rungon pätkä käännetään x-akselin suuntaan
  rakenna({ lovet = [], y0 = null, y1 = null, salot0 = false, salot1 = false, akseli = null, karsi = [] }) {
    const jaa = (y) => !karsi.some(([a, b]) => y >= a && y < b); let T = this.varsi(); const lo = y0 ?? -1e9, hi = y1 ?? 1e9, { s, sy } = this, { D, oksat, lehdet, osia } = this.B;
    for (const l of lovet) if (l[1] > lo - 0.4 && l[1] < hi + 0.4) T = this.lovea(T, l);
    if (y0 != null) T = this.katkaise(T, y0, 1, salot0); if (y1 != null) T = this.katkaise(T, y1, -1, salot1);
    const R = Array.from({ length: osia + 2 }, () => []);
    for (const t of T) for (let i = 1; i < t.p.length - 1; i++) R[t.m].push(t.p[0], t.p[i], t.p[i + 1]);
    for (const o of oksat) if (o.juuri ? y0 == null : o.y * sy >= lo && o.y * sy < hi && jaa(o.y * sy)) for (const i of o.t) R[0].push(karki(D, i, s, sy), karki(D, i + 1, s, sy), karki(D, i + 2, s, sy));
    let lehtia = 0; lehdet.forEach((L, m) => { for (const [i, n, y] of L) if (y * sy >= lo && y * sy < hi && jaa(y * sy)) { lehtia++; for (let k = 0; k < n; k++) R[m + 1].push(karki(D, i + k, s, sy)); } });
    const n = R.reduce((a, r) => a + r.length, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3), g = new THREE.BufferGeometry(); let i = 0;
    R.forEach((r, m) => {
      if (r.length) g.addGroup(i, r.length, m);
      for (const v of r) {
        if (akseli == null) { P.set([v[0] / s, v[1] / sy, v[2] / s], i * 3); N.set([v[3], v[4], v[5]], i * 3); } else { P.set([v[1] - akseli, -v[0], v[2]], i * 3); N.set([v[4], -v[3], v[5]], i * 3); }
        U.set([v[6], v[7]], i * 2); C.set([v[8], v[9], v[10]], i * 3); i++;
      }
    });
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.userData.lehtia = lehtia; return g;
  }
}
