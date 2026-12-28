// Nylkeminen (ohje 314): saaliin saa vain kivipuukolla. E ruhon vieressä: hahmo kävelee kyljen viereen, laskeutuu polvilleen,
// vasen käsi nostaa nahkaa ja oikea leikkaa sen alta lyhyin vedoin; välillä nahkaa kiskotaan irti koko ylävartalolla.
// Linnut kynitään: vasen käsi nyppii höyheniä nopeasti. Liike, isku, hyppy, torjunta tai osuma keskeyttää, ja työ jatkuu siitä,
// mihin se jäi (o.skinT). Lopuksi saalis menee reppuun ja nyljetty raato vajoaa maahan.
import * as THREE from 'three';
import { armIK, bodyFrame, bones, carryArm } from './fight.js';
import { makeTorch } from './torch.js';
import { charK } from './palo.js';
import { pressGrass } from './materials.js';

// dur = kesto (s), half = rungon puolikas vatsasta selkään, top = makaavan ruhon korkeus, hq = leikkauskohdan korkeus, T = vedon kesto,
// fur = nahan väri. Mitat metreinä kokokertoimella 1 (mitattu peliin kaatuneista eläimistä)
const LAJI = {
  hirvi: { dur: 6.4, half: 0.5, hq: 0.5, T: 1.0, fur: 0x4b3a2c }, peura: { dur: 5, half: 0.3, hq: 0.34, T: 0.92, fur: 0x8d7a66 },
  janis: { dur: 3.2, half: 0.15, hq: 0.22, T: 0.8, fur: 0x8f7a5e }, lintu: { dur: 2.7, half: 0.08, hq: 0.1, T: 0.56 },
};
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { const t = cl(x); return t * t * (3 - 2 * t); };
const V = () => new THREE.Vector3(), _a = V(), _b = V(), _q = new THREE.Quaternion();

// Polvillaan molempien polvien varassa: a = reisien kulma, jalkaterät jäävät paikoilleen (vartalo siirtyy eteen fwd)
const SHIN = 1.9, KULMA = Math.cos(0.785);
export function kneelBoth(L, hipH, lean) {
  const a = Math.acos(cl((hipH - 0.075) / L.L1, 0.1, 1));
  return { P: { leg: [0, 1].map(() => [-a - lean, a + SHIN, 0.75 - lean, 0.16]), spine: 0 }, fwd: L.L2 * Math.sin(SHIN) - L.L1 * Math.sin(a) };
}

export class Nylky {
  constructor(game) { this.g = game; this.job = null; this.last = null; this.sink = []; this.torch = null; }
  get progress() { const j = this.job; return j ? cl((j.o.skinT || 0) / j.S.dur) : 0; }

  // ruhon keskikohta ja paikka, johon polvistutaan
  start(o) {
    const g = this.g, p = g.player, kind = o.S?.bird ? 'lintu' : o.kind && LAJI[o.kind] ? o.kind : 'janis', S = LAJI[kind];
    const big = kind === 'hirvi' || kind === 'peura', s = big ? o.s : kind === 'lintu' ? o.s : 1, f = o.group.rotation.y;
    const F = [Math.sin(f), Math.cos(f)], C = V();
    if (big) {
      o.group.updateMatrixWorld(true);
      _b.set(0, 0, 0);   // rungon keskikohta ja suunta jalkojen tyvistä
      for (const n of ['fuL', 'fuR', 'buL', 'buR']) { o.B[n].b.getWorldPosition(_a); C.addScaledVector(_a, 0.25); _b.addScaledVector(_a, n[0] === 'f' ? 1 : -1); }
      const l = Math.hypot(_b.x, _b.z) || 1; F[0] = _b.x / l; F[1] = _b.z / l;
    } else {
      const la = kind === 'janis' ? -0.18 * (o.fallSide || 1) : 0.09 * s, al = kind === 'janis' ? 0.08 : -0.03;
      C.set(o.pos.x + F[0] * al + F[1] * la, 0, o.pos.z + F[1] * al - F[0] * la);
    }
    C.y = o.pos.y;
    let nx = p.pos.x - C.x, nz = p.pos.z - C.z, along = 0, half = S.half * s, hq = S.hq * s;
    if (big) {   // ison ruhon viereen: vatsan puolelle jalkojen väliin tai selän puolelle, kumpi on lähempänä
      const bx = C.x - o.pos.x, bz = C.z - o.pos.z, k = bx * F[0] + bz * F[1], lx = bx - k * F[0], lz = bz - k * F[1], ll = Math.hypot(lx, lz) || 1;
      const back = (nx * lx + nz * lz) / ll > 0, lim = (back ? 0.4 : 0.08) * s, px = nx * F[0] + nz * F[1];
      nx = lx / ll * (back ? 1 : -1); nz = lz / ll * (back ? 1 : -1);
      along = cl(px, -lim, lim);
      const e = this.edge(o, C, F, along, nx, nz, 0.2 * s);   // kyljen reuna ja korkeus mallin pinnasta
      if (e) { half = e[0]; hq = e[1] * 0.66; }
    } else { const l = Math.hypot(nx, nz); if (l > 0.05) { nx /= l; nz /= l; } else { nx = -Math.sin(p.facing); nz = -Math.cos(p.facing); } }
    const cx = C.x + F[0] * along, cz = C.z + F[1] * along, off = half + 0.42 + 0.36 * ease((hq - 0.25) / 0.35), q = half - (big ? 0.05 : 0.12 * half);
    const Q = V().set(cx + nx * q, C.y + hq, cz + nz * q);
    this.job = this.last = { o, kind, S, s, big, bird: kind === 'lintu', Q, x: cx + nx * off, z: cz + nz * off, face: Math.atan2(-nx, -nz), phase: 'go', t: 0, c: 0, n: -1 };
    if (p.sneak) p.setSneak(false);
    if (!this.torch && (g.ui.selectedItem() === 'soihtu' || p.torchL === 'soihtu')) {   // palava soihtu pistetään maahan viereen siksi aikaa
      const t = this.torch = makeTorch(), sx = this.job.x + nz * 0.62 + nx * 0.1, sz = this.job.z - nx * 0.62 + nz * 0.1;
      t.position.set(sx, g.world.ground.height(sx, sz) + 0.16, sz); t.rotation.set(0.07, 0, 0.09); g.scene.add(t);
    }
    if (!o.skin && !o.mats && !o.charMats) { o.charMats = []; o.group.traverse((m) => { if (m.isMesh && m.material.color && !Array.isArray(m.material)) { m.material = m.material.clone(); o.charMats.push([m.material, m.material.color.clone()]); } }); }
  }

  // Makaavan ison ruhon kylki kohdassa along: [reunan etäisyys C:stä suuntaan n, yläpinnan korkeus]. Mallissa on vain ~2 400 kärkeä.
  edge(o, C, F, along, nx, nz, w) {
    let far = 0, top = 0; const pts = [];
    o.group.traverse((m) => {
      if (!m.isMesh || !m.visible) return;
      for (let i = 0, N = m.geometry.attributes.position.count; i < N; i++) {
        m.getVertexPosition(i, _a).applyMatrix4(m.matrixWorld);
        const x = _a.x - C.x, z = _a.z - C.z;
        if (Math.abs(x * F[0] + z * F[1] - along) < w) { const y = _a.y - C.y, l = x * nx + z * nz; pts.push([l, y]); if (Math.abs(l) < w) top = Math.max(top, y); }
      }
    });
    for (const [l, y] of pts) if (y > top * 0.45 && y < top * 0.9 && l < 5 * w) far = Math.max(far, l);
    return top > 0 && far > 0 ? [far, top] : null;
  }

  stop() { this.job = null; if (this.torch) { this.g.scene.remove(this.torch); this.torch = null; } }

  // Pelaajan ohjaus kesken työn: kävely ruhon viereen. Palauttaa [mx, mz, vauhtikerroin] tai null (paikallaan)
  steer(p) {
    const j = this.job, dx = j.x - p.pos.x, dz = j.z - p.pos.z, d = Math.hypot(dx, dz);
    const turned = Math.abs(Math.atan2(Math.sin(j.face - p.facing), Math.cos(j.face - p.facing))) < 0.3;
    if (j.phase === 'go' && d < 0.07 && !turned && j.t < 4) { j.near = true; return null; }   // käännytään ensin ruhoon päin
    if (j.phase === 'go' && (d < 0.07 || j.t > 3.5)) { j.phase = 'work'; j.t = 0; j.face = Math.atan2(j.Q.x - p.pos.x, j.Q.z - p.pos.z); }
    j.near = d < 0.3;
    return j.phase === 'go' ? [dx / d, dz / d, cl(d / 0.55, 0.22, 0.8)] : null;
  }

  update(dt) {
    const g = this.g, j = this.job;
    for (let i = this.sink.length - 1; i >= 0; i--) {   // nyljetty raato vajoaa maahan
      const s = this.sink[i], G = s.o.group;
      s.t += dt; G.position.y = s.y - s.d * ease((s.t - 0.7) / 1.8);
      if (s.t > 2.6) { G.visible = false; if (s.o.deadT !== undefined) s.o.deadT = 1e9; this.sink.splice(i, 1); }
    }
    if (!j) return;
    const o = j.o, p = g.player;
    if (!p.alive || p.swimming || p.knockT > 0 || p.rag || !o.group.parent || o.looted) { this.stop(); return; }
    j.t += dt;
    if (j.phase === 'work' || j.near) pressGrass(j.Q.x, j.Q.z, j.big ? 1.9 : 1.35, dt);   // heinä painuu työn tieltä
    if (j.phase !== 'work' || j.t < 0.7) return;   // kädet ensin ruhon luo
    j.c += dt; o.skinT = (o.skinT || 0) + dt;
    const n = Math.floor(j.c / j.S.T + 0.72), k = this.progress;
    if (n !== j.n) {   // vedon alku: ääni ja roiske
      j.n = n;
      if (j.bird) { g.sfx.nyhto(1.1); for (const c of o.sp?.feather || [0xe8e4da]) g.particles.emit(j.Q.x, j.Q.y + 0.1, j.Q.z, 3, c, { speed: 0.7, up: 1.1, grav: -0.9, life: 1.6, spread: 0.08 }); }
      else { n % 3 ? g.sfx.hankaus(0.7) : g.sfx.nyhto(1.3); g.particles.emit(j.Q.x, j.Q.y, j.Q.z, 2, 0x7a1414, { speed: 0.5, up: 0.7, grav: -9, life: 0.4, spread: 0.06 }); }
    }
    const r = ease(k), T = j.bird ? [0.96, 0.78, 0.72] : [0.84, 0.56, 0.5];   // nahan alta paljastuu liha
    if (o.charMats) for (const [m, c] of o.charMats) { m.color.copy(c).multiplyScalar(charK(o)); m.color.r *= 1 + (T[0] - 1) * r; m.color.g *= 1 + (T[1] - 1) * r; m.color.b *= 1 + (T[2] - 1) * r; }
    if (k >= 1) {
      o.looted = true;
      for (const [it, c] of Object.entries(o.S ? o.S.loot : { liha: 1, nahka: 1 })) g.gain(it, c);
      for (const [it, [c, p]] of Object.entries(o.S?.rare || {})) if (Math.random() < p && (it !== 'sarvi' || o.antlerOn)) { g.gain(it, c); g.ui.toast('Sait sarvet!', 'good'); }   // harvinainen saalis [määrä, todennäköisyys] (ohje 339). Sarvet saa aina hirveltä, jolla ne näkyvät (ohje 590)
      g.sfx.nyhto(1.6);
      this.sink.push({ o, t: 0, y: o.group.position.y, d: 0.35 + (j.big ? 1.1 * j.s : 0) });
      this.stop();
    }
  }

  // Asennon mitat: lantion korkeus, nojaus ja selän taivutus sen mukaan, kuinka korkealla leikkauskohta on
  dims(p) {
    const j = this.job || this.last, h = cl(j.Q.y - p.pos.y, 0.04, 0.85), u = ease((h - 0.08) / 0.6);
    const pull = this.pull(j);
    return { hipH: 0.31 + 0.2 * u, lean: 0.24 - 0.06 * u - 0.1 * pull, spine: 0.92 - 0.5 * u - 0.16 * pull, look: 0.02 + 0.3 * u };
  }
  pull(j) { if (j.bird) return 0; const x = (j.c % (j.S.T * 4)) / j.S.T - 2.9; return x > 0 && x < 1 ? Math.sin(Math.PI * x) ** 2 : 0; }

  // Kädet: w = paino. Kutsutaan, kun vartalo on jo asennossa
  arms(p, rp, w, tool) {
    const j = this.last; if (!j || w < 0.005 || !bones(rp) || !rp.carry) return;
    const F = bodyFrame(rp, p.facing), at = (o, f, s, u) => o.addScaledVector(F.FB, f).addScaledVector(F.side, s).addScaledVector(F.U, u);
    const u = j.c / j.S.T, ph = 2 * Math.PI * (u - 0.07 * Math.sin(2 * Math.PI * u)), pull = this.pull(j), amp = (j.bird ? 0.25 : j.big ? 1 : 0.7) * (1 - 0.75 * pull);
    const ero = j.big ? 0.13 : j.bird ? 0.05 : 0.11;   // kädet pysyvät erillään: oikea oikealla, vasen vasemmalla, kumpikin liukuu samaan tahtiin
    const drift = Math.sin(j.c * 0.8) * (j.big ? 0.07 : 0.025), k = cl((j.o.skinT || 0) / j.S.dur);
    // oikea käsi: terän kärki vetää nahan alla vasemmalta oikealle ja vähän itseen päin, palaa hieman koholla
    const back = Math.max(0, -Math.sin(ph)) ** 2, blade = at(V(), 0.92, j.big ? -0.14 : -0.12, (j.big ? -0.28 : j.bird ? -1.15 : -0.75) - 0.1 * Math.sin(ph) * amp).normalize();
    const hi = ease((j.Q.y - p.pos.y - 0.2) / 0.5);   // korkealla työskennellessä kyynärpäät alhaalla
    const tip = at(j.Q.clone(), -0.02 + 0.045 * Math.cos(ph) * amp, 0.03 + ero * 0.4 + drift - 0.085 * Math.cos(ph) * amp, (j.bird ? 0.05 : 0.015) + 0.045 * back * amp);
    const up = rp.runBones[8], lo = rp.runBones[9], S0 = up.getWorldPosition(V()), E = lo.getWorldPosition(V()), la = S0.distanceTo(E), lb = E.distanceTo(rp.fHand[1].getWorldPosition(_a));
    const ol = V(), ky = V(), H = V(), d = V(), pole = V();
    for (let i = 0; i < 4; i++) {   // terä käännetään vähintään 45° kulmaan kyynärvarresta: ranne pysyy lähes suorana, ja käsi siirtyy sen mukaan
      at(H.copy(tip), 0, 0, 0.06).addScaledVector(blade, -0.23);
      d.subVectors(H, S0); const D = cl(d.length(), Math.abs(la - lb) + 0.04, (la + lb) * 0.985); d.normalize();
      const cA = (la * la + D * D - lb * lb) / (2 * la * D); at(pole.set(0, 0, 0), -0.3, 0.85, 0.2 - 0.45 * hi); pole.addScaledVector(d, -pole.dot(d)).normalize();
      ol.copy(d).multiplyScalar(cA).addScaledVector(pole, Math.sqrt(Math.max(0, 1 - cA * cA))); ky.copy(d).multiplyScalar(D).addScaledVector(ol, -la).normalize();
      const c = blade.dot(ky); if (c > KULMA) { blade.addScaledVector(ky, -c).normalize().multiplyScalar(Math.sqrt(1 - KULMA * KULMA)).addScaledVector(ky, KULMA); }
    }
    const c3 = (v) => [v.dot(F.FB), v.dot(F.side), v.y];
    carryArm(rp, p.facing, w, tool, { olka: c3(ol), kyyn: c3(ky), varsi: c3(blade), tarkka: 1 });
    // vasen käsi: pitää nahan reunasta ja nostaa sitä sitä enemmän, mitä pidemmällä työ on; linnulla nyppii
    const L = [6, 7].map((i) => rp.runBones[i]).concat(rp.fHand[0]), save = L.map((b) => b.quaternion.clone());
    L[0].quaternion.copy(rp.runBase[6]); L[1].quaternion.copy(rp.runBase[7]); L[0].parent.updateMatrixWorld(true);
    const x = u % 1, ny = j.bird ? (x < 0.4 ? ease(x / 0.4) : 1 - ease((x - 0.4) / 0.6)) : 0;
    const T = at(j.Q.clone(), 0.02 - 0.05 * pull - 0.05 * ny, -0.15 - ero * (j.kind === 'peura' ? 0.95 : 0.6) + drift - 0.05 * pull - 0.05 * ny, (j.bird ? 0.1 : 0.12) + 0.05 * k * j.s + 0.1 * pull + 0.13 * ny + 0.01 * Math.sin(ph));
    armIK(L[0], L[1], L[2], T, at(_a.set(0, 0, 0), -0.35, -0.8, 0.1 - 0.45 * hi));
    L.forEach((b, i) => { _q.copy(b.quaternion); b.quaternion.copy(save[i]).slerp(_q, w); });
    L[0].updateMatrixWorld(true);
    this.flap(j, F, L[2], w, k);
  }

  // Nahan liepe leikkauskohdasta vasempaan käteen: ulkopinta turkkia, sisäpinta punertava
  flap(j, F, hand, w, k) {
    if (j.bird) { if (this.hide) this.hide.visible = false; return; }
    if (!this.hide) {
      const geo = new THREE.PlaneGeometry(1, 1, 4, 3).toNonIndexed(), M = (side, c) => new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c, side, flatShading: true }));
      this.hide = new THREE.Group(); this.hide.add(M(THREE.FrontSide, 0x9c4a40), M(THREE.BackSide, 0x6b5138));
      this.hide.uv = geo.attributes.uv; this.hide.pos = geo.attributes.position;
      for (const m of this.hide.children) { m.frustumCulled = false; m.castShadow = true; }
    }
    const H = this.hide, s = j.big ? 1 : 0.62, z = w * ease((k - 0.02) / 0.12);
    if (!H.parent) this.g.scene.add(H);
    H.visible = z > 0.02; if (!H.visible) return;
    H.children[1].material.color.setHex(j.S.fur);
    const h = hand.getWorldPosition(_a); h.y -= 0.05;
    for (let i = 0; i < H.pos.count; i++) {
      const a = H.uv.getX(i), b = H.uv.getY(i), wide = (0.36 - 0.26 * b) * s * (0.6 + 0.4 * k), sag = Math.sin(Math.PI * b) * 0.035 * s * (1 + 0.6 * Math.cos(a * 9 + b * 3));
      _b.copy(j.Q).addScaledVector(F.side, -0.05 * s).lerp(h, b * z).addScaledVector(F.side, (a - 0.5) * wide * z).addScaledVector(F.FB, sag * z + (1 - b) * 0.03 * Math.sin(a * 6));
      _b.y -= sag * 0.4 * z + (1 - b) * 0.02 * Math.abs(a - 0.5) * 2;
      H.pos.setXYZ(i, _b.x, _b.y, _b.z);
    }
    H.pos.needsUpdate = true; H.children[0].geometry.computeVertexNormals();
  }
  end() { if (this.hide) this.hide.visible = false; }
}
