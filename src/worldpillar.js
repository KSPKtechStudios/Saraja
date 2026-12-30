// Maailmanpylväs: taivaan näky, ei saavutettava paikka.
//
// Muinaissuomalaisten maailmankuvassa taivaankantta tuki keskeltä maailmanpylväs, joka seisoi äärimmäisessä
// pohjoisessa ja oli juurtunut maaemoon. Sen yläpään ja taivaankannen liitti yhteen Pohjantähti eli Pohjannaula,
// jonka ympäri taivas kiertyy. Kalevalassa Ilmarinen takoi taivaan ("taivoa takoi, ilman kantta kalkutteli"),
// ja naula on sepän työtä, joten pylväskin on taottu.
//
// Tulkinta (v0.92.0): taottu, viisteinen nelikanttitanko. Osa siitä on kierretty kuin sepän kiertämä rauta, osa
// suoraa vasaroitua rautaa (tahkot heijastavat taivasta kukin hieman eri tavoin), ja pinnassa on hienoja
// takosaumoja, joiden pienuus kertoo koon. Harvat pronssivanteet, joista valuu vihreää patinaa rautaan. Ylin osa
// suippenee yhtenä pitkänä kärkenä suoraan Pohjannaulaan, jonka kylmä valo valaisee latvaa. Tyvellä maaemo on
// kohonnut ja lohjennut kuin pylväs olisi lyöty maahan.
// Päivällä metalli heijastaa taivasta ja aurinko välkkyy särmissä; auringonlaskun jälkeen yläosa hehkuu vielä
// punaisena. Yöllä pylväs on siluetti tähtien keskellä, kuu kimaltelee tahkoissa ja revontulet kulkevat sen
// edestä. Pilvivyö kiertyy pylvään ympärille, ja utu sakenee alaspäin.
//
// Tekniikka: verkko seuraa kameraa kuten taivaskupu (ei parallaksia: aina "äärettömän kaukana"). Kolmiot on
// lajiteltu kerran kaukaisimmasta lähimpään (kamera on aina origossa), joten pylväs peittää itsensä oikein ilman
// syvyyspuskuria. Syvyyttä ei kirjoiteta, joten jälkikäsittely näkee pylvään taivaana ja maasto piirtyy sen
// päälle. Pilvet, pilvivyö, revontulet ja naula lasketaan samoilla funktioilla (SKY_COMMON) kuin taivaskuvussa.
import * as THREE from 'three';

export const POLE_EL = 1.08;   // Pohjannaulan korkeus (rad), pohjoisessa (-z)
const Z0 = -1100;              // pylvään etäisyys pohjoisessa (kameran suhteen)
const Y0 = -30;                // tyven maanpinta (hieman taivaanrannan alla)

// ---------- taivaan yhteiset GLSL-funktiot (taivaskupu ja pylväs) ----------
// Vaatii uniformit: hor, night, time, cloud, aurora, pole.
export const SKY_COMMON = `
uniform float ilta; uniform float syvyys; uniform float synk; uniform vec4 salama;
float hash(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  float a=hash(vec3(i,0.0)), b=hash(vec3(i+vec2(1,0),0.0)), c=hash(vec3(i+vec2(0,1),0.0)), d=hash(vec3(i+vec2(1,1),0.0));
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
float vnoise3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
const float PX = 0.0042;
// pilvivyö maailmanpylvään ympärillä: kaksi ohutta, tuulessa venyvää kerrosta, tiheimmillään pylvään kohdalla
float collarAt(vec3 d){
  float el = asin(clamp(d.y, -1.0, 1.0)), a = atan(d.x, -d.z);
  if (abs(a) > 0.9 || el < 0.04 || el > 0.36) return 0.0;
  float k = 0.0;
  for (int i = 0; i < 2; i++) {
    float bc = i == 0 ? 0.115 : 0.255, bw = i == 0 ? 0.03 : 0.022;
    float b = exp(-pow((el - bc - 0.012 * sin(a * 5.0 + time * 0.02 + float(i))) / bw, 2.0));
    float n = vnoise(vec2(a * 6.0 - time * 0.005 + float(i) * 7.0, el * 34.0)) * 0.6 + vnoise(vec2(a * 17.0 - time * 0.009, el * 80.0 + float(i) * 3.0)) * 0.4;
    float hug = exp(-a * a / 0.006);                       // tiivis kaulus pylvään ympärillä
    k = max(k, b * smoothstep(0.42, 0.72, n + 0.3 * hug) * (0.35 + 0.65 * exp(-a * a / 0.12)) * (i == 0 ? 0.95 : 0.75));
  }
  return k;
}
// pilvipeitto suuntaan d (kuvio kulkee tuulen mukana)
float cloudAt(vec3 d){
  if (d.y <= 0.0) return 0.0;
  vec2 cuv = d.xz / (d.y + 0.12) * 0.9 + vec2(time * 0.004, time * 0.0015);
  float c = vnoise(cuv * 1.5) * 0.5 + vnoise(cuv * 3.1) * 0.3 + vnoise(cuv * 6.7) * 0.2;
  c = smoothstep(0.48 - cloud * 0.4, 0.78 - cloud * 0.3, c) * smoothstep(0.0, 0.18, d.y);
  return max(c, collarAt(d));
}
vec3 cloudCol(float s){
  vec3 cc = mix(hor * 1.15, vec3(1.0, 0.98, 0.95), 0.55 * (1.0 - night)) * (1.0 - night * 0.85) * (1.0 - cloud * 0.45);
  cc = mix(cc, mix(vec3(0.42, 0.3, 0.42), vec3(1.05, 0.5, 0.26), smoothstep(0.2, 0.95, s)), ilta * (1.0 - cloud * 0.6));   // iltarusko: pilvet palavat auringon puolella ja jäävät muualla violeteiksi
  return cc + vec3(1.0, 0.7, 0.4) * pow(s, 4.0) * 0.8 * (1.0 - night) * mix(vec3(1.0), vec3(0.75, 0.42, 0.22), ilta);
}
// Myrskytaivas (sää: synk 0..1) ja salaman välähdys pilvissä (salama = suunta ja voima)
vec3 myrsky(vec3 col, vec3 d){
  if (synk < 0.01 && salama.w < 0.01) return col;
  float n = 0.5;
  if (d.y > 0.0) {
    vec2 p = d.xz / (d.y + 0.17) * 0.85 + vec2(time * 0.011, time * 0.004); float w = vnoise(p * 0.8 + 9.0);
    p += vec2(w, vnoise(p * 0.9 + 31.0)) * 1.1;
    n = vnoise(p * 1.1) * 0.5 + vnoise(p * 2.6 + time * 0.01) * 0.28 + vnoise(p * 5.6 - time * 0.013) * 0.15 + vnoise(p * 12.0) * 0.07;
  }
  float k = smoothstep(0.3, 0.72, n), up = smoothstep(-0.02, 0.14, d.y);
  vec3 tumma = mix(vec3(0.028, 0.038, 0.052), vec3(0.005, 0.0075, 0.0125), night), vaalea = mix(vec3(0.15, 0.185, 0.22), vec3(0.022, 0.03, 0.046), night);
  vec3 m = mix(tumma, vaalea, k * k * (0.55 + 0.45 * smoothstep(0.75, 0.1, d.y)));
  m = mix(m, hor * mix(0.8, 1.0, night), 0.5 * exp(-max(d.y, 0.0) * 13.0));   // taivaanrannassa valoisampi rako
  col = mix(col, m, min(1.0, synk * 1.5) * mix(0.5, 0.97, up));
  float s = max(dot(d, salama.xyz), 0.0); k = mix(k, k * k * 1.15, night);   // yöllä pilvien aukot jäävät välähdyksessä mustiksi
  col += vec3(0.62, 0.7, 1.0) * salama.w * (0.05 + 0.22 * pow(s, 3.0) + 0.85 * pow(s, 26.0)) * (0.12 + 1.5 * k * k) * mix(0.35, 1.0, up);
  return col;
}
// paksu pilvi tummuu keskeltä, reunat jäävät valoisiksi (c = pilven paksuus)
vec3 cloudCol(float s, float c){ return cloudCol(s) * mix(vec3(1.0), vec3(0.62, 0.68, 0.8), syvyys * smoothstep(0.55, 1.0, c)); }
// revontulet: pystysuorat verhot korkeuskerroksina (kaksi verhoa pohjoisessa)
vec3 auroraAt(vec3 d, float cloudC){
  if (aurora <= 0.001 || d.y <= 0.02) return vec3(0.0);
  float vis = (1.0 - cloudC) * (1.0 - cloud * 0.8) * smoothstep(0.02, 0.12, d.y);
  vec3 acc = vec3(0.0);
  float T = time;
  // kerrosten korkeus hajautetaan pikselikohtaisesti (interleaved gradient noise): ei raitoja kerrosten välissä
  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (int i = 0; i < 34; i++) {
    float fi = float(i), hgt = 1.0 + (fi + jit) * 0.05;
    vec2 p = d.xz / d.y * hgt;
    float wv = sin(p.x * 0.35 + T * 0.05) * 1.1 + (vnoise(vec2(p.x * 0.45 + T * 0.03, T * 0.015)) - 0.5) * 3.2;
    float wv2 = sin(p.x * 0.27 - T * 0.04 + 2.0) * 1.3 + (vnoise(vec2(p.x * 0.3 - T * 0.02, 5.0 + T * 0.01)) - 0.5) * 3.0;
    float d1 = (-p.y) - 4.0 - wv, d2 = (-p.y) - 7.5 - wv2 * 0.7;
    float cur = exp(-d1 * d1 * 14.0) + 0.75 * exp(-d2 * d2 * 11.0);
    float rays = vnoise(vec2(p.x * 7.0 + wv * 3.0, T * 0.35)) * 0.6 + vnoise(vec2(p.x * 19.0 - wv * 5.0, T * 0.8)) * 0.4;
    rays = 0.25 + 1.1 * rays * rays;
    float lw = exp(-fi * 0.09) * smoothstep(0.0, 2.0, fi + 0.5);
    vec3 c = mix(vec3(0.12, 1.0, 0.42), vec3(0.2, 0.85, 0.75), smoothstep(4.0, 12.0, fi));
    c = mix(c, vec3(0.7, 0.18, 0.7), smoothstep(12.0, 28.0, fi));
    acc += c * cur * rays * lw;
  }
  float pulse = 0.8 + 0.2 * sin(T * 0.7) * sin(T * 0.23 + 1.0);
  return acc * 0.16 * aurora * pulse * vis;
}
// hehkun väri pylvään korkeuden mukaan: alhaalla sulaa kultaa (Ilmarisen ahjo), latvassa kylmää tähtivaloa
vec3 heatCol(float t){ return mix(mix(vec3(1.0, 0.45, 0.12), vec3(1.0, 0.78, 0.45), smoothstep(0.0, 0.4, t)), vec3(0.62, 0.86, 1.0), smoothstep(0.45, 0.95, t)); }
// valoutu pylvään ympärillä (pylväs on pohjoisessa, pystytasossa z = -1100)
vec3 pillarGlowAt(vec3 d){
  if (d.z > -0.05) return vec3(0.0);
  float a = atan(d.x, -d.z), y = d.y / -d.z * 1100.0;
  float t = clamp((y + 30.0) / 2090.0, 0.0, 1.0);
  float w = 165.0 * (1.0 - 0.45 * min(t, 0.77)) / 1100.0 * (t > 0.77 ? pow(max(0.0, 1.0 - (t - 0.77) / 0.23), 0.85) : 1.0);
  float x = max(abs(a) - w, 0.0);
  float g = exp(-x / 0.02) * 0.5 + exp(-x / 0.09) * 0.35 + exp(-x / 0.3) * 0.15;
  g *= smoothstep(-0.03, 0.12, d.y) * (y > 2059.0 ? exp(-(y - 2059.0) / 90.0) : 1.0);
  return heatCol(t) * g * (0.01 + 0.045 * night);
}
// Pohjannaula: kirkas, tasainen kahden pikselin tähti ja lyhyet säde-pikselit; näkyy himmeänä myös päivällä
float nailAt(vec3 d){
  vec3 e = normalize(cross(vec3(0.0, 1.0, 0.0), pole)), nn = cross(pole, e);
  vec2 o = abs(vec2(dot(d - pole, e), dot(d - pole, nn))) / PX;
  if (dot(d, pole) < 0.9) return 0.0;
  float on = (max(o.x, o.y) < 1.0 ? 1.0 : 0.0) + (min(o.x, o.y) < 0.5 && max(o.x, o.y) < 4.5 ? 0.3 : 0.0);
  float ang = length(o) * PX;
  float spikes = exp(-o.y / 0.55) * exp(-o.x / 9.0) + exp(-o.x / 0.55) * exp(-o.y / 12.0)
    + 0.25 * exp(-abs(o.x - o.y) / 0.7) * exp(-(o.x + o.y) / 9.0);   // naulan kanta: lyhyet ristisäteet ja vinosäteet
  return spikes * (0.08 + 0.5 * night) + (on * 1.3 + exp(-length(o) / 4.0) * 0.12 + exp(-length(o) / 16.0) * 0.03) * (0.2 + 0.8 * night)
    + (exp(-ang / 0.03) * 0.05 + exp(-ang / 0.01) * 0.14) * (0.4 + 0.6 * night);   // kylmä hehku: kärki katoaa naulan valoon
}
`;

// ---------- geometria ----------
function h1(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// poikkileikkaus: viisteinen neliö. Jokaisen leveän tahkon keskellä kulkee taottu harjanne (kierretyissä osissa se
// kiertyy kierteeksi), kulmissa kapeat viisteet: 4 × 5 + 4 = 24 kärkeä. kind kertoo kärjestä alkavan sivun lajin
// (0 tahko, 1 harjanne, 2 viiste), g vasaran jälkien ryhmän (harjanteen kärjet liikkuvat yhdessä).
// round = 1 tekee siitä pyöreän (vanteet). cs ja ca: kärjen paikka kehällä (0..1) neliönä ja ympyränä.
const SEC = (() => {
  const c = 0.6, RIB = 0.075, corners = [[1, -c], [1, c], [c, 1], [-c, 1], [-1, c], [-1, -c], [-c, -1], [c, -1]], pts = [];
  for (let i = 0; i < 8; i++) {
    const [ax, ay] = corners[i], [bx, by] = corners[(i + 1) % 8];
    if (i % 2 === 1) { pts.push({ x: ax, y: ay, kind: 2, g: i * 10 }); continue; }
    const nx = Math.sign(Math.round(ax + bx)), ny = Math.sign(Math.round(ay + by));   // tahkon ulkonormaali
    for (const [t, up, kind, g] of [[0, 0, 0, i * 10], [0.36, 0, 1, i * 10 + 1], [0.43, RIB, 1, i * 10 + 1], [0.57, RIB, 1, i * 10 + 1], [0.64, 0, 0, i * 10 + 1]])
      pts.push({ x: ax + (bx - ax) * t + nx * up, y: ay + (by - ay) * t + ny * up, kind, g });
  }
  let per = 0; const cum = [0];
  for (let k = 0; k < pts.length; k++) { const a = pts[k], b = pts[(k + 1) % pts.length]; per += Math.hypot(b.x - a.x, b.y - a.y); cum.push(per); }
  const a0 = Math.atan2(pts[0].y, pts[0].x);
  return pts.map((q, k) => ({ sq: [q.x / 1.1, q.y / 1.1], ang: Math.atan2(q.y, q.x), kind: q.kind, g: q.g,
    cs: cum[k] / per, ca: (((Math.atan2(q.y, q.x) - a0) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2) }));
})();

class Builder {
  constructor() { this.tris = []; }
  tri(a, b, c, mat) { this.tris.push([a, b, c, mat]); }
  geometry() {
    const t = this.tris.map((q) => [q, (q[0].p.length() + q[1].p.length() + q[2].p.length()) / 3]).sort((a, b) => b[1] - a[1]);
    const n = t.length * 3, pos = new Float32Array(n * 3), u = new Float32Array(n), mat = new Float32Array(n), st = new Float32Array(n), ps = new Float32Array(n), bb = new Float32Array(n * 2);
    t.forEach(([q], i) => { for (let j = 0; j < 3; j++) {
      const v = q[j], o = i * 3 + j;
      pos[o * 3] = v.p.x; pos[o * 3 + 1] = v.p.y; pos[o * 3 + 2] = v.p.z; u[o] = v.u; mat[o] = q[3]; st[o] = v.st ?? 999; ps[o] = v.s ?? 0;
      bb[o * 2] = v.b ? v.b[0] : 999; bb[o * 2 + 1] = v.b ? v.b[1] : 0;
    } });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aU', new THREE.BufferAttribute(u, 1));
    g.setAttribute('aMat', new THREE.BufferAttribute(mat, 1));
    g.setAttribute('aStreak', new THREE.BufferAttribute(st, 1));
    g.setAttribute('aS', new THREE.BufferAttribute(ps, 1));
    g.setAttribute('aB', new THREE.BufferAttribute(bb, 2));
    return g;
  }
}

function buildPillar() {
  const B = new Builder();
  const R = -Z0 / Math.cos(POLE_EL), yTop = R * Math.sin(POLE_EL), H = yTop - Y0;
  const yAt = (t) => Y0 + H * t;
  // pronssivanteet: [t, puolikorkeus]. Vähän isoja vanteita; mittakaavan tuovat hienot takosaumat (varjostin).
  const BANDS = [[0.026, 26], [0.048, 9], [0.3, 15], [0.548, 14], [0.562, 5], [0.762, 12], [0.874, 6]];
  const TAP = 0.77;   // tästä ylöspäin pylväs suippenee yhtenä taottuna kärkenä Pohjannaulaan
  // kierretyt osuudet: [t0, t1, kierrokset]
  const TWIST = [[0.07, 0.28, 1.0], [0.575, 0.745, -0.75], [0.79, 0.99, 0.6]];
  const twistAt = (t) => { let a = 0.35; for (const [t0, t1, k] of TWIST) a += k * Math.PI * 2 * sm(t0, t1, t); return a; };
  const shaftR = (t) => {
    const base = 165 * (1 - 0.45 * t) + 95 * Math.pow(Math.max(0, 1 - t / 0.03), 2);
    if (t <= TAP) return base;
    const f = (t - TAP) / (1 - TAP);
    return 165 * (1 - 0.45 * TAP) * Math.pow(1 - f, 0.85) * (1 - 0.08 * f) + 0.5;
  };
  // taotut kaulukset: suorassa osassa ja kärjessä kapeat ulkonevat renkaat (alta katsoen tumma askelma, päältä valoa)
  // [t, puolikorkeus]; kärjessä ne tihenevät kuin naulan varren takeet
  const COLLARS = [[0.345, 4], [0.39, 4], [0.435, 4], [0.48, 4], [0.515, 4], [0.80, 4], [0.83, 3.5], [0.855, 3.2], [0.895, 3], [0.915, 2.6], [0.932, 2.3], [0.947, 2]];
  // renkaiden y-paikat: tiheämmin alhaalla (lähempänä), vanteiden ja kaulusten reunoille omat renkaat (terävät askelmat)
  const ys = new Set();
  for (let y = Y0; y < yTop - 2; y += Math.min(8 + 0.011 * (y - Y0), y > yAt(TAP) ? 15 : 99)) ys.add(Math.round(y * 10) / 10);
  for (const [t, hh] of COLLARS) { const y = yAt(t); for (const o of [-hh - 0.4, -hh, hh, hh + 0.4]) ys.add(Math.round((y + o) * 10) / 10); }
  for (let i = 1; i <= 12; i++) ys.add(Math.round((yTop - 2 - (yTop - 2 - yAt(0.97)) * (1 - i / 12)) * 10) / 10);
  for (const [t, hh] of BANDS) { const y = yAt(t); for (const o of [-hh - 3, -hh, -hh + 2.5, 0, hh - 2.5, hh, hh + 3]) ys.add(Math.round((y + o) * 10) / 10); }
  const ringsY = [...ys].filter((y) => y < yTop - 1).sort((a, b) => a - b);
  // profiilin näytteet: { y, r, round, mat, jit, st (etäisyys yllä olevaan vanteeseen) }
  const prof = ringsY.map((y) => {
    const t = (y - Y0) / H;
    let s = 1, round = 0, mat = 0;
    for (const [bt, hh] of BANDS) {
      const d = Math.abs(y - yAt(bt));
      if (d <= hh + 0.01) { s = Math.max(s, d <= hh - 2.4 ? 1.17 : 1.1); round = 1; mat = 1; }
      else if (d <= hh + 3.01) { s = Math.max(s, 1.03); round = Math.max(round, 0.6); }
    }
    for (const [ct, hh] of COLLARS) if (Math.abs(y - yAt(ct)) <= hh + 0.01) s = Math.max(s, t > TAP ? 1.07 : 1.04);
    let st = 999, b = null;
    for (const [bt, hh] of BANDS) { const below = yAt(bt) - hh - y; if (below >= 0 && below < st) st = below; if (Math.abs(y - yAt(bt)) <= hh + 0.01) b = [y - yAt(bt), hh]; }
    return { y, r: shaftR(t) * s, round, mat, jit: mat ? 0.005 : t > TAP ? 0.012 : 0.018, st, tw: twistAt(t), b };
  });
  // putki profiilin läpi (pystysuora akseli x = 0, z = Z0)
  const N = SEC.length, rings = prof.map((q, i) => {
    const ca = Math.cos(q.tw), sa = Math.sin(q.tw), ring = [];
    for (let k = 0; k <= N; k++) {
      const s = SEC[k % N];
      let x = s.sq[0] * (1 - q.round) + Math.cos(s.ang) * q.round, z = s.sq[1] * (1 - q.round) + Math.sin(s.ang) * q.round;
      const j = 1 + (h1(i * 13.1 + s.g * 7.7) - 0.5) * 2 * q.jit;   // vasaran jäljet: tahkot hieman eri kulmissa
      const rx = (x * ca - z * sa) * q.r * j, rz = (x * sa + z * ca) * q.r * j;
      const f = k === N ? 1 : s.cs * (1 - q.round) + s.ca * q.round;
      ring.push({ p: new THREE.Vector3(rx, q.y, Z0 + rz), u: f * Math.PI * 2 * q.r, st: q.st, s: k / N, b: q.b });
    }
    return ring;
  });
  for (let i = 0; i < prof.length - 1; i++) {
    const mat = prof[i].mat && prof[i + 1].mat ? 1 : 0, sq = prof[i].round < 0.5 && prof[i + 1].round < 0.5;
    for (let k = 0; k < N; k++) {
      const a = rings[i][k], b = rings[i][k + 1], c = rings[i + 1][k + 1], d = rings[i + 1][k];
      const kind = SEC[k].kind, m = mat === 0 && sq ? (kind === 2 ? 3 : kind === 1 ? 4 : 0) : mat;   // 3 = viiste (ahjon hehku), 4 = harjanne
      B.tri(a, b, c, m); B.tri(a, c, d, m);
    }
  }
  const tip = { p: new THREE.Vector3(0, yTop, Z0), u: 0 }, last = rings[rings.length - 1];
  for (let k = 0; k < N; k++) B.tri(last[k], last[k + 1], tip, 0);
  // maaemo: tyven ympärille kohonnut kumpu ja pystyyn lohjenneita kalliolaattoja
  const mound = [], MN = 24;
  for (const [rr, yy] of [[150, Y0 + 6], [260, Y0 - 18], [420, Y0 - 48], [620, Y0 - 95]]) {
    const ring = [];
    for (let k = 0; k <= MN; k++) { const a = (k / MN) * Math.PI * 2, j = 1 + (h1(rr + (k % MN) * 3.3) - 0.5) * 0.3; ring.push({ p: new THREE.Vector3(Math.cos(a) * rr * j, yy + (h1(rr * 2 + (k % MN)) - 0.5) * 16, Z0 + Math.sin(a) * rr * j), u: 0 }); }
    mound.push(ring);
  }
  for (let i = 0; i < mound.length - 1; i++) for (let k = 0; k < MN; k++) { const a = mound[i][k], b = mound[i][k + 1], c = mound[i + 1][k + 1], d = mound[i + 1][k]; B.tri(a, b, c, 2); B.tri(a, c, d, 2); }
  for (let s = 0; s < 18; s++) {
    const a = (s / 18) * Math.PI * 2 + h1(s * 5) * 0.3, dist = 175 + h1(s * 7) * 190, w = 40 + h1(s * 3) * 60, hgt = 50 + h1(s * 11) * 110, th = 18 + h1(s * 13) * 22;
    const tilt = 0.35 + h1(s * 17) * 0.55;   // kallistuu ulospäin pylväästä
    const out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    const up = new THREE.Vector3(0, 1, 0).multiplyScalar(Math.cos(tilt)).addScaledVector(out, Math.sin(tilt));
    const base = new THREE.Vector3(Math.cos(a) * dist, Y0 - 30, Z0 + Math.sin(a) * dist);
    const P = (sx, sy, sz) => ({ p: base.clone().addScaledVector(side, sx * w).addScaledVector(up, sy * hgt).addScaledVector(out, sz * th), u: 0 });
    const top1 = 1 - h1(s * 19) * 0.35, top2 = 1 - h1(s * 23) * 0.35;
    const v = [P(-0.5, 0, -0.5), P(0.5, 0, -0.5), P(0.5, top2, -0.5), P(-0.5, top1, -0.5), P(-0.5, 0, 0.5), P(0.5, 0, 0.5), P(0.45, top2 * 0.95, 0.5), P(-0.45, top1 * 0.95, 0.5)];
    for (const [a1, b1, c1, d1] of [[0, 1, 2, 3], [5, 4, 7, 6], [1, 5, 6, 2], [4, 0, 3, 7], [3, 2, 6, 7]]) { B.tri(v[a1], v[b1], v[c1], 2); B.tri(v[a1], v[c1], v[d1], 2); }
  }
  return B.geometry();
}

// ---------- varjostin ----------
const VERT = `
attribute float aU; attribute float aMat; attribute float aStreak; attribute float aS; attribute vec2 aB;
varying vec3 vW; varying float vU; varying float vMat; varying float vSt; varying float vS; varying vec2 vB;
void main(){
  vW = position; vU = aU; vMat = aMat; vSt = aStreak; vS = aS; vB = aB;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position.z = gl_Position.w * 0.999995;
}`;

const FRAG = `
uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 pole;
uniform float night; uniform float time; uniform float cloud; uniform float aurora;
varying vec3 vW; varying float vU; varying float vMat; varying float vSt; varying float vS; varying vec2 vB;
${SKY_COMMON}
// vasaran jäljet: matalia kuoppia; kuopan alareuna kääntyy ylös (valoa), yläreuna alas (varjoa). Palauttaa -1..1.
float hammer(vec2 p){
  vec2 i = floor(p), f = fract(p); float best = 9.0; vec2 bo = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 o = g + vec2(hash(vec3(i + g, 3.0)), hash(vec3(i + g, 9.0))) * 0.7 + 0.15 - f;
    float dd = dot(o, o); if (dd < best) { best = dd; bo = o; }
  }
  float h = max(0.0, 1.0 - best / 0.2);
  return bo.y / 0.45 * sqrt(h);
}
// taivas suuntaan d ilman tähtiä (utu sekoittaa pylvään tähän)
vec3 skyAt(vec3 d, float s){
  float hy = max(d.y, 0.0);
  vec3 c = mix(hor, top, pow(hy, 0.55));
  if (d.y < 0.0) c = mix(hor, hor * 0.55, min(-d.y * 3.0, 1.0));
  c = mix(c, vec3(dot(c, vec3(0.3, 0.4, 0.3))) * 0.92, cloud * 0.55);
  c += vec3(1.0, 0.75, 0.45) * pow(s, 8.0) * 0.6 * (1.0 - night) * (1.0 - cloud * 0.85);
  return c;
}
// heijastuva ympäristö metallille: taivas, maa (tumma metsä), auringon hehku ja kuu
vec3 envAt(vec3 r){
  float day = 1.0 - night;
  vec3 c = mix(hor, top, pow(max(r.y, 0.0), 0.5));
  if (r.y < 0.0) c = mix(hor * 0.6, mix(vec3(0.07, 0.085, 0.06), vec3(0.004, 0.005, 0.008), night), min(-r.y * 5.0, 1.0));
  c = mix(c, vec3(dot(c, vec3(0.3, 0.4, 0.3))) * 0.92, cloud * 0.55);
  c += vec3(1.0, 0.8, 0.55) * pow(max(dot(r, sunDir), 0.0), 6.0) * 0.7 * day * (1.0 - cloud * 0.7);
  c += vec3(0.75, 0.82, 1.0) * pow(max(dot(r, -sunDir), 0.0), 60.0) * 0.6 * night * (1.0 - cloud * 0.8);
  return c;
}
void main(){
  vec3 d = normalize(vW);
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
  if (dot(n, d) > 0.0) n = -n;
  vec3 r = reflect(d, n);
  float day = 1.0 - night;
  float s = max(dot(d, sunDir), 0.0);
  float hN = clamp((vW.y + 30.0) / 2100.0, 0.0, 1.0);   // korkeus pylväässä 0..1
  // auringonvalo: yläosa näkee auringon vielä, kun se on jo laskenut maan tasalla (iltarusko pylvään latvassa)
  float sunUp = smoothstep(-0.015 - 0.16 * hN, 0.03, sunDir.y);
  float red = 1.0 - smoothstep(0.0, 0.45, sunDir.y + 0.16 * hN);
  vec3 sunC = mix(vec3(1.0, 0.93, 0.82), vec3(1.0, 0.42, 0.2), red) * sunUp * (1.0 - cloud * 0.65) * 1.25;
  vec3 moonC = vec3(0.09, 0.11, 0.17) * night * (1.0 - cloud * 0.7);
  float ndl = max(dot(n, sunDir), 0.0), ndm = max(dot(n, -sunDir), 0.0);
  vec3 amb = mix(hor, top, 0.5 + 0.5 * n.y) * 0.55 + vec3(0.008, 0.01, 0.02);
  float fres = pow(1.0 - max(dot(n, -d), 0.0), 4.0);
  vec3 col;
  if (vMat < 0.5 || vMat > 2.5) {
    // rauta: tumma, vasaroitu; heijastaa taivasta, ruostetta läikkinä ja valumina, patinaa vanteiden alla
    float ru = vnoise(vec2(vU * 0.02, vW.y * 0.006)) * 0.6 + vnoise(vec2(vU * 0.06, vW.y * 0.003 + 5.0)) * 0.4;
    float rust = smoothstep(0.5, 0.8, ru);
    // takosaumat: kerroksittain taotut lohkot (kukin hieman eri sävyinen), väliin ohut tumma sauma
    float sy = vW.y / 34.0, seg = floor(sy);
    float seam = smoothstep(0.07, 0.0, fract(sy)) * (hN < 0.77 ? 1.0 : 0.5);
    float segv = hash(vec3(seg, 7.0, 1.0));
    vec3 alb = mix(vec3(0.05, 0.048, 0.05) * (0.85 + 0.3 * segv), vec3(0.2, 0.09, 0.045), rust * 0.85);
    float refl = mix(0.1, 0.03, rust) * (0.8 + 0.4 * segv) * (1.0 - seam * 0.8);
    alb *= 1.0 - seam * 0.6;
    // vasaran jäljet (häipyvät, kun kuopat ovat alle parin pikselin kokoisia)
    vec2 hp = vec2(vU, vW.y) / 15.0;
    float hf = 1.0 - smoothstep(0.18, 0.45, max(fwidth(hp.x), fwidth(hp.y)));
    float hm = hammer(hp) * hf;
    alb *= 1.0 + 0.45 * hm;
    refl *= 1.0 + 0.6 * hm;
    // harjanteet: kulumisen kiillottamat, vähemmän ruostetta
    if (vMat > 3.5) { alb = mix(alb, vec3(0.07, 0.068, 0.07), 0.5) / max(1.0 - seam * 0.6, 0.4) * (1.0 - seam * 0.2); refl = mix(refl, 0.1, 0.5); rust *= 0.4; }
    float pat = exp(-vSt / 90.0) * smoothstep(0.45, 0.7, vnoise(vec2(vU * 0.09, 0.5))) * smoothstep(0.2, 0.6, vnoise(vec2(vU * 0.09, vW.y * 0.01)));
    alb = mix(alb, vec3(0.16, 0.36, 0.31), pat * 0.85);
    refl *= 1.0 - pat * 0.7;
    vec3 tint = vec3(0.6, 0.62, 0.66);
    vec3 rr = normalize(mix(r, n, 0.3));   // taottu pinta ei ole peili: sumea heijastus
    col = alb * (amb + sunC * ndl + moonC * ndm) + envAt(rr) * tint * mix(refl, 0.5, fres) * (1.0 - rust * 0.7);
    col += sunC * tint * pow(max(dot(r, sunDir), 0.0), 40.0) * (vMat > 3.5 ? 0.3 : 0.6) * (1.0 - pat) * (1.0 - rust);       // auringon välke särmissä
    col += vec3(0.8, 0.86, 1.0) * pow(max(dot(r, -sunDir), 0.0), 200.0) * 1.6 * night * (1.0 - cloud * 0.8);   // kuun välke
    // ahjon hehku: viisteiden keskellä ohut hehkuva sauma (kiertyy kierretyissä osissa), jossa valo sykkii ylös naulaa kohti
    if (vMat > 2.5 && vMat < 3.5) {
      float e = (fract(vS * 4.0) - 0.91667) * 1.5;
      float line = exp(-abs(e) / 0.006) + 0.25 * exp(-abs(e) / 0.03);
      float pulse = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(vW.y * 0.012 - time * 1.1 + floor(vS * 4.0) * 1.7), 6.0);
      col += heatCol(hN) * line * pulse * (0.04 + 0.7 * night) * (1.0 - rust * 0.5);
    }
  } else if (vMat < 1.5) {
    // pronssi: lämmin kiilto, vihreä patina läikkinä (sateen valumat alas)
    float pv = vnoise(vec2(vU * 0.05, vW.y * 0.05)) * 0.65 + vnoise(vec2(vU * 0.16, vW.y * 0.02)) * 0.35;
    float pat = smoothstep(0.4, 0.66, pv);
    vec3 alb = mix(vec3(0.26, 0.15, 0.065), vec3(0.15, 0.36, 0.3), pat);
    vec3 tint = mix(vec3(1.0, 0.68, 0.38), vec3(0.2, 0.3, 0.28), pat);
    vec3 rb = normalize(mix(r, n, 0.18));
    col = alb * (amb + sunC * ndl + moonC * ndm) + envAt(rb) * tint * mix(0.22, 0.7, fres) * (1.0 - pat * 0.75);
    col += sunC * tint * pow(max(dot(r, sunDir), 0.0), 50.0) * 1.5 * (1.0 - pat);
    col += vec3(0.8, 0.86, 1.0) * pow(max(dot(r, -sunDir), 0.0), 120.0) * 1.2 * night * (1.0 - pat);
    // koristevyö leveissä vanteissa: kaiverrettu sahalaita keskellä ja kupolinitit reunoilla
    if (vB.y > 9.0) {
      float by = vB.x / vB.y, per = vB.y * 3.2;
      float zig = (abs(fract(vU / per) - 0.5) * 2.0 - 0.5) * 0.9;
      float fz = fwidth(by - zig) + 0.001;
      float eng = 1.0 - smoothstep(0.1 - fz, 0.1 + fz, abs(by - zig));
      col *= 1.0 - eng * 0.6;
      col += heatCol(hN) * eng * 0.12 * night;            // kaiverruksessa hento ahjon hehku yöllä
      vec2 rq = vec2((fract(vU / (per * 0.5)) - 0.5) * per * 0.5, (by - sign(by) * 0.75) * vB.y);
      float rd = length(rq), rr = vB.y * 0.17, fr = fwidth(rd) + 0.001;
      float riv = 1.0 - smoothstep(rr - fr, rr + fr, rd);
      col *= mix(1.0, 0.55 + 1.1 * clamp(0.5 + rq.y / rr * 0.6, 0.0, 1.0), riv * (1.0 - pat * 0.5));
    }
  } else {
    // maaemo: lohjennut kallio ja kumpu
    float m = vnoise(vW.xz * 0.02);
    vec3 alb = mix(vec3(0.2, 0.18, 0.16), vec3(0.14, 0.17, 0.11), smoothstep(0.4, 0.7, m));
    col = alb * (amb * 1.3 + sunC * ndl + moonC * ndm);
  }
  // Pohjannaulan valo: kylmä valo latvassa (yöllä selvä), ja tähtitaivaan hento reunavalo siluetissa
  vec3 nailP = pole * (1100.0 / -pole.z);
  vec3 L = nailP - vW; float ld = length(L); L /= ld;
  float nk = exp(-ld / 260.0) * (0.2 + 0.35 * night);
  col += vec3(0.7, 0.8, 1.0) * nk * (max(dot(n, L), 0.0) * 0.5 + pow(max(dot(r, L), 0.0), 12.0) * 1.6);
  col += vec3(0.03, 0.045, 0.08) * fres * night;
  // ilmaperspektiivi: alhaalla utu on sakeaa, latva näkyy kirkkaammin tummempaa taivasta vasten
  float el = asin(clamp(d.y, -1.0, 1.0));
  float haze = mix(0.86, 0.1, smoothstep(-0.02, 0.6, el));
  haze = mix(haze, haze * 0.55, night);
  haze = min(1.0, haze + cloud * 0.3);
  float selva = min(1.0, syvyys * 6.0) * (1.0 - cloud * 0.7);   // päivällä pylväs erottuu siniharmaana siluettina, ei repaleisena pilvenä
  col = mix(col, skyAt(d, s) * mix(vec3(1.0), vec3(0.66, 0.76, 0.87), selva * smoothstep(0.0, 0.1, el)), haze);
  // pilvet ja pilvivyö kulkevat pylvään edestä, revontulet ja Pohjannaula myös
  float c = cloudAt(d) * (1.0 - 0.5 * selva);
  col = mix(col, cloudCol(s, c), c * 0.75);
  float cloudC = c * (0.6 + cloud * 0.4);
  col += auroraAt(d, cloudC);
  col += pillarGlowAt(d) * (1.0 - cloudC * 0.6);
  col += vec3(1.0, 0.95, 0.82) * nailAt(d) * (1.0 - cloudC * 0.9);
  gl_FragColor = vec4(myrsky(col, d), 1.0);
  #include <colorspace_fragment>
}`;

// ---------- ahjon kipinät: nousevat kierteenä pylvästä pitkin naulaan ----------
const SPARK_VERT = `
attribute vec4 aSeed;
uniform float time; uniform float night; uniform float pxr;
varying vec3 vC; varying float vA;
vec3 heatCol(float t){ return mix(mix(vec3(1.0, 0.45, 0.12), vec3(1.0, 0.78, 0.45), smoothstep(0.0, 0.4, t)), vec3(0.62, 0.86, 1.0), smoothstep(0.45, 0.95, t)); }
float rAt(float t){ return t < 0.77 ? 165.0 * (1.0 - 0.45 * t) : 165.0 * (1.0 - 0.45 * 0.77) * pow(max(0.0, 1.0 - (t - 0.77) / 0.23), 0.85); }
void main(){
  float t = fract(aSeed.x + time * (0.0035 + 0.005 * aSeed.w));
  float tt = pow(t, 0.85) * 0.93;
  float y = -30.0 + 2089.0 * tt;
  float r = rAt(tt) * (1.1 + aSeed.z * 0.7) + 30.0 + 160.0 * aSeed.z * aSeed.z * (1.0 - tt);
  float a = aSeed.y * 6.2831853 + tt * (7.0 + aSeed.w * 3.0) + time * 0.02;
  vec3 p = vec3(cos(a) * r, y, -1100.0 + sin(a) * r);
  float behind = (sin(a) < 0.0 && abs(cos(a) * r) < rAt(tt) * 1.05) ? 0.0 : 1.0;
  float tw = 0.55 + 0.45 * sin(time * (2.0 + aSeed.w * 6.0) + aSeed.x * 50.0);
  float el = asin(clamp(normalize(p).y, -1.0, 1.0));
  vA = behind * smoothstep(0.0, 0.06, t) * smoothstep(1.0, 0.88, t) * tw * smoothstep(-0.02, 0.15, el);
  vC = heatCol(tt * 0.8);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  gl_Position.z = gl_Position.w * 0.999995;
  gl_PointSize = pxr * (aSeed.w > 0.9 ? 2.0 : 1.0);
}`;
const SPARK_FRAG = `
uniform float night; uniform float cloud;
varying vec3 vC; varying float vA;
void main(){
  gl_FragColor = vec4(vC * vA * (0.01 + 0.55 * night) * (1.0 - cloud * 0.6), 1.0);
  #include <colorspace_fragment>
}`;
function sparks(U) {
  const N = 420, seed = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    const stream = i % 10 < 7;   // 70 % kolmessa kierrevirrassa, loput hajallaan
    seed[i * 4] = h1(i * 1.37 + 0.1);
    seed[i * 4 + 1] = stream ? (i % 3) / 3 + (h1(i * 2.71) - 0.5) * 0.06 : h1(i * 2.71);
    seed[i * 4 + 2] = stream ? h1(i * 3.3) * 0.25 : h1(i * 3.3);
    seed[i * 4 + 3] = h1(i * 4.9);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const m = new THREE.ShaderMaterial({
    vertexShader: SPARK_VERT, fragmentShader: SPARK_FRAG,
    uniforms: { time: U.time, night: U.night, cloud: U.cloud, pxr: { value: Math.min(2, (typeof devicePixelRatio !== 'undefined' && devicePixelRatio) || 1) } },
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: false, fog: false,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false; p.renderOrder = 100.6;
  return p;
}

// ---------- maaemon lohkareet: kiertävät tiiviisti pylvään ympärillä ----------
// Pylväs on juurtunut maaemoon; sen veto on irrottanut kalliosta lohkareita, jotka kiertävät sitä lähellä pintaa,
// sitä enemmän mitä ylemmäs mennään (naulan ympärillä tiheimmin). Kaikki kiertävät samaan suuntaan kuin taivas.
// Pylvään puoleiset pinnat saavat valoa sen hehkusta. Lohkareet lajitellaan joka ruudussa kaukaisimmasta
// lähimpään (ei syvyyspuskuria), ja pylvään taakse jäävät osat piilotetaan sen siluetin kohdalta.
const RAT = `float rAt(float t){ return t < 0.77 ? 165.0 * (1.0 - 0.45 * t) : 165.0 * (1.0 - 0.45 * 0.77) * pow(max(0.0, 1.0 - (t - 0.77) / 0.23), 0.85); }`;
const rAtJS = (t) => (t < 0.77 ? 165 * (1 - 0.45 * t) : 165 * (1 - 0.45 * 0.77) * Math.pow(Math.max(0, 1 - (t - 0.77) / 0.23), 0.85));
const ROCK_VERT = `
attribute vec3 aC; attribute vec3 aR;   // keskipiste (kulma, säde, korkeus) ja (pyörimisnopeus, kiertonopeus, siemen)
uniform float time;
varying vec3 vW; varying vec3 vL; varying float vT;
mat3 rotY(float a){ float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 rotX(float a){ float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
void main(){
  float ang = aC.x + time * aR.y, y = aC.z + sin(time * 0.05 + aR.z * 6.0) * 6.0;
  vec3 c = vec3(cos(ang) * aC.y, y, -1100.0 + sin(ang) * aC.y);
  vec3 lp = rotY(time * aR.x + aR.z * 9.0) * rotX(time * aR.x * 0.6 + aR.z * 4.0) * position;
  vW = c + lp; vL = c; vT = (y + 30.0) / 2089.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vW, 1.0);
  gl_Position.z = gl_Position.w * 0.999995;
}`;
const ROCK_FRAG = `
uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 pole;
uniform float night; uniform float time; uniform float cloud; uniform float aurora;
varying vec3 vW; varying vec3 vL; varying float vT;
${SKY_COMMON}
${RAT}
void main(){
  // pylvään takana (akselitason takana ja siluetin sisällä) olevat osat eivät näy
  if (vW.z < -1100.0) {
    float k = 1100.0 / -vW.z, ta = (vW.y * k + 30.0) / 2089.0;
    if (ta < 1.0 && abs(vW.x * k) < rAt(clamp(ta, 0.0, 1.0)) * 1.06) discard;
  }
  vec3 d = normalize(vW);
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
  if (dot(n, d) > 0.0) n = -n;
  float s = max(dot(d, sunDir), 0.0);
  vec3 toP = normalize(vec3(0.0, vL.y, -1100.0) - vL);          // kohti pylvään akselia
  float m = hash(floor(vW * 0.08));
  vec3 alb = mix(vec3(0.12, 0.11, 0.11), vec3(0.19, 0.17, 0.15), m);
  vec3 amb = mix(hor, top, 0.5 + 0.5 * n.y) * 0.6 + vec3(0.006, 0.008, 0.016);
  vec3 sunC = vec3(1.0, 0.9, 0.78) * smoothstep(-0.05, 0.05, sunDir.y) * (1.0 - cloud * 0.6) * 1.2;
  vec3 col = alb * (amb + sunC * max(dot(n, sunDir), 0.0) + vec3(0.08, 0.1, 0.15) * max(dot(n, -sunDir), 0.0) * night);
  col += heatCol(vT) * max(dot(n, toP), 0.0) * (0.03 + 0.22 * night) * (0.6 + 0.4 * sin(time * 1.1 + vL.y * 0.01));
  col += heatCol(vT) * pow(1.0 - max(dot(n, -d), 0.0), 3.0) * 0.06 * night;
  float el = asin(clamp(d.y, -1.0, 1.0));
  float haze = mix(0.8, 0.12, smoothstep(-0.02, 0.6, el));
  haze = mix(haze, haze * 0.5, night);
  vec3 sky = mix(hor, top, pow(max(d.y, 0.0), 0.55));
  col = mix(col, sky, min(1.0, haze + cloud * 0.3));
  float c = cloudAt(d);
  col = mix(col, cloudCol(s, c), c * 0.75);
  col += pillarGlowAt(d) * 0.5;
  gl_FragColor = vec4(myrsky(col, d), 1.0);
  #include <colorspace_fragment>
}`;
function rocks(U) {
  const pos = [], cen = [], rot = [], list = [];
  const NB = 22, NR = NB + 48;   // isot lohkareet ja pienet murikat
  for (let i = 0; i < NR; i++) {
    const small = i >= NB;
    const t = 0.1 + 0.86 * Math.pow(h1(i * 7.3), small ? 0.75 : 0.6);   // ylempänä tiheämmin
    const sz = (small ? 2.5 + Math.pow(h1(i * 3.1), 1.5) * 6 : 6 + Math.pow(h1(i * 3.1), 2.0) * 22) * (1 + 0.9 * t);  // kauempana isompia, jotta näkyvät
    const rad = rAtJS(t) * 1.12 + sz + (small ? 8 : 12) + h1(i * 9.1) * (30 + 45 * (1 - t)) * (small ? 1.3 : 1);
    const ang = h1(i * 5.7) * Math.PI * 2, y = -30 + 2089 * t;
    const spin = (h1(i * 19) - 0.5) * (small ? 0.3 : 0.08), orbit = (0.018 + h1(i * 23) * 0.025) * (small ? 1.35 : 1), seed = h1(i * 29);
    const g = new THREE.IcosahedronGeometry(1, 0).toNonIndexed(), P = g.attributes.position, v = new THREE.Vector3();
    const sx = 0.6 + h1(i * 11) * 0.9, sy = 0.5 + h1(i * 13) * 1.1, sz2 = 0.6 + h1(i * 17) * 0.8;
    list.push({ ang, rad, y, orbit, seed, start: pos.length / 3, count: P.count });
    for (let k = 0; k < P.count; k++) {
      v.fromBufferAttribute(P, k);
      const j = 1 + (h1(i * 31 + Math.round(v.x * 9) * 3 + Math.round(v.y * 9) * 5 + Math.round(v.z * 9) * 7) - 0.5) * 0.5;
      const px = v.x * sx * j, pz = v.z * sz2 * j; let py = v.y * sy * j;
      if (py > 0.35 * sy) py = 0.35 * sy + (py - 0.35 * sy) * 0.3;   // litteä yläpinta: lohjennut laatta
      pos.push(px * sz, py * sz, pz * sz);
      cen.push(ang, rad, y);
      rot.push(spin, orbit, seed);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(cen), 3));
  g.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(rot), 3));
  const idx = new THREE.BufferAttribute(new Uint16Array(pos.length / 3), 1);
  idx.setUsage(THREE.DynamicDrawUsage);
  g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    vertexShader: ROCK_VERT, fragmentShader: ROCK_FRAG,
    uniforms: { top: U.top, hor: U.hor, sunDir: U.sunDir, pole: U.pole, night: U.night, time: U.time, cloud: U.cloud, aurora: U.aurora, ilta: U.ilta, syvyys: U.syvyys, synk: U.synk, salama: U.salama },
    side: THREE.FrontSide, depthWrite: false, fog: false,
  });
  const r = new THREE.Mesh(g, m);
  r.frustumCulled = false; r.renderOrder = 100.55;
  // piirtojärjestys: kaukaisin lohkare ensin (kamera on aina origossa)
  const order = list.map((_, i) => i), dist = new Float32Array(NR);
  r.userData.sort = (time) => {
    for (let i = 0; i < NR; i++) {
      const q = list[i], a = q.ang + time * q.orbit, y = q.y + Math.sin(time * 0.05 + q.seed * 6) * 6;
      const x = Math.cos(a) * q.rad, z = -1100 + Math.sin(a) * q.rad;
      dist[i] = x * x + y * y + z * z;
    }
    order.sort((a, b) => dist[b] - dist[a]);
    let o = 0;
    for (const i of order) { const q = list[i]; for (let k = 0; k < q.count; k++) idx.array[o++] = q.start + k; }
    idx.needsUpdate = true;
  };
  r.userData.sort(0);
  return r;
}

export class WorldPillar {
  constructor(scene, U) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG,
      uniforms: { top: U.top, hor: U.hor, sunDir: U.sunDir, pole: U.pole, night: U.night, time: U.time, cloud: U.cloud, aurora: U.aurora, ilta: U.ilta, syvyys: U.syvyys, synk: U.synk, salama: U.salama },
      side: THREE.DoubleSide, depthWrite: false, fog: false,
    });
    this.mesh = new THREE.Mesh(buildPillar(), mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 100.5;   // taivaskuvun jälkeen
    this.mesh.name = 'maailmanpylväs';
    scene.add(this.mesh);
    this.sparks = sparks(U);
    this.U = U;
    this.rocks = rocks(U);
    scene.add(this.sparks, this.rocks);
  }
  update(camera) {
    if (camera) for (const o of [this.mesh, this.sparks, this.rocks]) o.position.copy(camera.position);
    this.rocks.userData.sort(this.U.time.value);
  }
}
