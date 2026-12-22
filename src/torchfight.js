// Soihdulla huitominen ja torjunta (ohje 309). Soihtu ei ole ase: hahmo paukuttaa sillä parhaansa mukaan yhdellä kädellä,
// vuoroin oikealta, takaisin vasemmalta ja suoraan ylhäältä. Isku jatkuu suoraan seuraavaan, kun nappi on pohjassa.
// Torjunnassa soihtu työnnetään suoralla kädellä eteen esteeksi, kaukana hiuksista, ja sillä hätistellään edessä olevaa.
//
// Asennot kuten fight.js torchPose: [eteen, oikealle, ylös] olkavarrelle, kyynärvarrelle ja varrelle. Aika t on player.js:n
// swingT (0-1,5, osuma SWING_HIT = 0,92), joten jalkojen painonsiirto ja osumahetki ovat samat kuin muilla välineillä.
import * as THREE from 'three';
import { armIK, bodyFrame, bones } from './fight.js';

export const isTorch = (k) => k === 'soihtu' || k === 'sammunutsoihtu';
export const TORCH_CHAIN = 1.2;   // tästä eteenpäin seuraava huitaisu voi alkaa
const UP = 0.46, TOP = 0.54, HIT = 0.92, END = 1.12;
const cl = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { const t = cl(x); return t * t * (3 - 2 * t); };

// nosto, osuma ja läpivienti; tw = vartalon kierto (+ = vasemmalle) noston ja osuman kohdalla, ln = kumarrus.
// Käden rajat: kyynärpää pysyy hartian etupuolella, kyynärvarsi kiertyy alle 100° kantoasennosta ja varsi on noin 50° kulmassa
// kyynärvarteen (luonnollinen ote, ranne lähes suorana). Sivuttaisliike tulee vartalon kierrosta, ei käden vääntämisestä.
const SWINGS = [
  { up: { olka: [0.42, 0.7, -0.2], kyyn: [0.05, 0.25, 0.96], varsi: [-0.72, 0.25, 0.62] },         // oikealta alas vasemmalle
    hit: { olka: [0.72, 0.2, -0.62], kyyn: [0.92, -0.12, -0.1], varsi: [0.6, -0.1, 0.78] },
    end: { olka: [0.58, 0.04, -0.8], kyyn: [0.8, -0.46, -0.32], varsi: [0.7, -0.5, 0.45] }, tw: [-0.3, 0.3, 0.46], ln: [-0.05, 0.16, 0.2] },
  { up: { olka: [0.72, 0, -0.65], kyyn: [0.56, -0.66, 0.45], varsi: [-0.05, -0.4, 0.92] },         // takaisin vasemmalta oikealle
    hit: { olka: [0.78, 0.2, -0.55], kyyn: [0.92, 0.1, 0.05], varsi: [0.6, 0.05, 0.8] },
    end: { olka: [0.52, 0.52, -0.65], kyyn: [0.7, 0.6, 0.1], varsi: [0.3, 0.4, 0.87] }, tw: [0.42, -0.14, -0.34], ln: [0.08, 0.12, 0.05] },
  { up: { olka: [0.66, 0.42, 0.25], kyyn: [-0.05, 0.02, 1], varsi: [-0.78, 0.12, 0.6] },           // suoraan ylhäältä
    hit: { olka: [0.8, 0.1, -0.55], kyyn: [0.94, -0.06, -0.15], varsi: [0.8, 0, 0.6] },
    end: { olka: [0.66, 0.12, -0.72], kyyn: [0.9, -0.05, -0.2], varsi: [0.75, 0, 0.5] }, tw: [-0.18, 0.2, 0.12], ln: [-0.1, 0.24, 0.12] },
];
const BLOCK = { olka: [0.84, -0.16, -0.44], kyyn: [0.9, -0.36, -0.06], varsi: [0.62, -0.3, 0.62] };

export const mixArm = (a, b, k) => { const o = {}; for (const n of ['olka', 'kyyn', 'varsi']) o[n] = a[n].map((v, i) => v + (b[n][i] - v) * k); return o; };
const m1 = (a, b, k) => a + (b - a) * k;

// from = asento, josta isku lähtee; b0 = sen vartalon [kierto, kumarrus]
export function torchSwing(kind, t, from, b0) {
  const S = SWINGS[kind];
  if (t < UP) { const u = ease(t / UP); return { P: from ? mixArm(from, S.up, u) : S.up, tw: m1(b0[0], S.tw[0], u), ln: m1(b0[1], S.ln[0], u), w: ease(t / 0.22) }; }
  if (t < HIT) { const u = cl((t - TOP) / (HIT - TOP)), k = u * u * (1.6 - 0.6 * u); return { P: mixArm(S.up, S.hit, k), tw: m1(S.tw[0], S.tw[1], k), ln: m1(S.ln[0], S.ln[1], k), w: 1 }; }
  const u = cl((t - HIT) / (END - HIT)), k = 1 - (1 - u) * (1 - u), r = ease((t - END) / (1.5 - END));
  return { P: mixArm(S.hit, S.end, k), tw: m1(S.tw[1], S.tw[2], k) * (1 - r), ln: m1(S.ln[1], S.ln[2], k) * (1 - r), w: 1 - r };
}

// Torjunta: clock = juokseva aika, since = aika torjunnan alusta (s), hit = osuman painallus 0-1
export function torchBlock(clock, since, hit) {
  const jab = Math.exp(-since * 5) * Math.sin(Math.min(Math.PI, since * 9));                          // tyrkkäys eteen heti alussa
  const c = (clock * 0.95) % 1, push = ease(c / 0.16) * (1 - ease((c - 0.16) / 0.4)) * ease((since - 0.5) / 0.3);   // sitten hätistelyä noin kerran sekunnissa
  const s = Math.sin(clock * Math.PI * 0.95) * 0.34 + Math.sin(clock * 3.1) * 0.06, f = jab * 0.7 + push * 0.7 - hit * 0.8;
  const [o, k, v] = [BLOCK.olka, BLOCK.kyyn, BLOCK.varsi];
  return { P: { olka: [o[0] + f * 0.25, o[1] + s * 0.25, o[2] + f * 0.22], kyyn: [k[0], k[1] + s * 0.5, k[2] - f * 0.12 + hit * 0.35], varsi: [v[0] + f * 0.4, v[1] + s, v[2] - f * 0.2 + hit * 0.3] }, push: f };
}

// Vasen käsi: torjunnassa kämmen kasvojen edessä kuumuutta vastaan, huitoessa sivulla tasapainona
const _t = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion();
const SHIELD = [0.32, -0.08, 0.04], BALANCE = [0.2, -0.24, -0.26];   // olkapäästä [eteen, oikealle, ylös] (m)
export function torchLeft(rp, facing, w, block) {
  if (w < 0.01 || !bones(rp)) return;
  const up = rp.runBones[6], lo = rp.runBones[7], hand = rp.fHand[0];
  if (!up || !lo || !hand) return;
  const save = [up, lo, hand].map((b) => b.quaternion.clone());
  up.quaternion.copy(rp.runBase[6]); lo.quaternion.copy(rp.runBase[7]); up.parent.updateMatrixWorld(true);
  const F = bodyFrame(rp, facing), d = (o, i) => o.addScaledVector(F.FB, i[0]).addScaledVector(F.side, i[1]).addScaledVector(F.U, i[2]);
  const a = SHIELD.map((v, i) => m1(BALANCE[i], v, block));
  up.getWorldPosition(_t); d(_t, a);
  armIK(up, lo, hand, _t, d(_p.set(0, 0, 0), [-0.2, -0.75 + 0.45 * block, -0.7]));
  [up, lo, hand].forEach((b, i) => { _q.copy(b.quaternion); b.quaternion.copy(save[i]).slerp(_q, w); });
  up.updateMatrixWorld(true);
}
