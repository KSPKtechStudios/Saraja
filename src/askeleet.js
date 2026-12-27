// Pelaajan askeläänet ja kasvien rapina (ohjeet 438-442, 455). Ääni lähtee hetkellä, jolla jalkaterä oikeasti laskeutuu maahan, joten se
// osuu kävelyyn, juoksuun ja hiipimiseen. Pohjana ruoho tai suo, ja vedessä matala roiske liukuu syvyyden mukaan kahlaukseksi.
import { BIOME, WATER_LEVEL, smooth } from './terrain.js';
const YLOS = 0.25, ALAS = 0.19;   // jalkaterän korkeus (m): nousi maasta / osui maahan
// kasvit, joiden läpi kulkiessa rapisee: [säde (m), voimakkuus]
const RAPISEE = { pajupuska: [1.1, 1], pensas: [0.9, 1], kataja: [0.8, 0.9], vadelma: [0.8, 0.9], ruoko: [0.8, 1], osmankaami: [0.7, 0.9], horsma: [0.6, 0.6], varpu: [0.6, 0.5], mustikka: [0.6, 0.55], tupas: [0.45, 0.45], taimi: [0.7, 0.8], konkelo: [0.9, 0.6], kuusi: [1.3, 0.55], aarnikuusi: [1.7, 0.55] };

const KOVA = new Set(['lattia', 'hirsi', 'portaat', 'kivi']);
// Rintauinnin kierroksen kohdat, joissa ääni alkaa: [kohta 0-1, voimakkuus]. Äänen huippu tulee 0,5 s myöhemmin eli käsien vedossa ja potkussa.
const VEDOT = [[0.03, 1], [0.56, 0.5]];

export class Askeleet {
  constructor(sfx) { this.sfx = sfx; this.yl = [false, false]; this.ilma = 0; this.matka = 0; this.ed = null; this.viime = 9; }

  // Äänten painot kohdassa: { ruoho, suo, matala, syva } (0-1), tasavoimainen liuku
  painot(p, world) {
    if (world.caves.inside) return null;
    if (KOVA.has(p.alusta) && p.pos.y > WATER_LEVEL - 0.05) return { kova: p.alusta };
    const T = world.terrain, x = p.pos.x, z = p.pos.z, h = T.height(x, z), suo = T.biome(x, z, h) === BIOME.SUO;
    if (p.onRock || p.pos.y > Math.max(h, WATER_LEVEL - 2) + 0.12) return null;   // muun palan päällä
    let sy = WATER_LEVEL - h; if (suo) sy = Math.max(sy, (p.sink || 0) * 0.9 - 0.04);   // rimmessä jalka uppoaa turpeen läpi veteen
    const v = smooth(-0.02, 0.1, sy), k = smooth(0.14, 0.72, sy), s = Math.sin, c = Math.cos, H = Math.PI / 2;
    const hiekka = !suo && T.biome(x, z, h) === BIOME.RANTA ? 1 - smooth(0.9, 1.4, h) : 0;   // hiekalla ei ruohoa
    return { ruoho: suo ? 0 : c(v * H) * (1 - hiekka), suo: suo ? c(k * H) * (1 - 0.6 * v) : 0, matala: s(v * H) * c(k * H), syva: s(v * H) * s(k * H) };
  }
  askel(p, world, v) {
    if (this.pieni) this.sfx.rapina(this.pieni * v * 0.5);   // matalat varvut kahisevat askeleen mukana, eivät askelten välissä
    const W = this.painot(p, world); if (!W) return;
    if (W.kova) { this.sfx.askel(W.kova, v); return; }
    if (W.ruoho > 0.03) this.sfx.askel('ruoho', v * W.ruoho); if (W.suo > 0.03) this.sfx.askel('suo', v * W.suo);
    if (W.matala > 0.03) this.sfx.askel('matala', v * W.matala); if (W.syva > 0.03) this.sfx.askel('syva', v * W.syva);
  }
  update(dt, p, world) {
    const rp = p.model?.rp, vx = p.vel.x, vz = p.vel.z, hs = Math.hypot(vx, vz); this.viime += dt;
    this.pinta(dt, p, world, hs); this.uinti(dt, p, rp, hs);
    if (!rp || !p.alive || p.swimming || p.knockT > 0) { this.yl[0] = this.yl[1] = false; this.ilma = 0; return; }
    const v = p.sneak ? 0.3 : 0.55 + 0.45 * smooth(3.3, 6, hs), pohja = p.model.root.matrixWorld.elements[13];
    if (!p.onGround) this.ilma += dt;
    else {
      if (this.ilma > 0.22 && this.viime > 0.2) { this.askel(p, world, Math.min(1.25, 0.7 + this.ilma * 0.6)); this.viime = 0; this.yl[0] = this.yl[1] = false; }   // alastulo
      this.ilma = 0; const S = p.porras?.paino > 0.5 ? p.porras : null;   // portaissa ääni tulee, kun jalka osuu askelmalle
      if (S?.osui) { this.yl[0] = this.yl[1] = false; if (this.viime > 0.12) { this.viime = 0; this.askel(p, world, v); } }
      if (p.porras) p.porras.osui = 0;
      for (let i = 0; i < 2 && !S; i++) {
        const b = rp.runBones[i * 3 + 2]; if (!b) continue;
        const y = b.matrixWorld.elements[13] - pohja, J = rp.tj?.f?.[i];
        if (y > YLOS) this.yl[i] = true;
        else if (y < ALAS && this.yl[i]) { this.yl[i] = false; if (hs > 0.4 && this.viime > 0.12) { this.viime = 0; this.askel(p, world, v); } }
        if (J?.osui) { J.osui = false; if (this.viime > 0.12) { this.viime = 0; this.askel(p, world, 0.35); } }   // taisteluaskel (jalat.js)
      }
    }
    this.rapise(p, world, hs, dt);
  }
  // Uinti (ohje 455): veto ja potku kuuluvat animaation tahdissa, paikallaan polkiessa vain hiljainen liike silloin tällöin
  uinti(dt, p, rp, hs) {
    const c = rp?.swCycle ?? 0, ed = this.edC ?? c; this.edC = c;
    if (!rp || !p.swimming || !p.alive) { this.polku = 1; return; }
    if (hs > 0.45) { this.polku = 1.4; for (const [k, v] of VEDOT) if (ed <= c ? ed < k && c >= k : ed < k || c >= k) this.sfx.uinti(v * (0.6 + 0.4 * (rp.swPose || 0))); }
    else if ((this.polku = (this.polku ?? 1) - dt) <= 0) { this.polku = 1.7 + Math.random() * 0.9; this.sfx.uinti(0.3); }
  }
  // Veteen hyppy (ohje 445): ääni, kun jalat osuvat pintaan. Voima putoamisen ja juoksun vauhdista, matalassa vaimeampi.
  pinta(dt, p, world, hs) {
    const y = p.pos.y, ed = this.edY ?? y, vy = this.edV ?? 0, maassa = this.edM; this.edY = y; this.edV = p.vel.y; this.edM = p.onGround;
    if (world.caves.inside) return;
    const sy = WATER_LEVEL - world.terrain.height(p.pos.x, p.pos.z), P = WATER_LEVEL - 0.08; if (sy < 0.12) return;
    if (ed > P && y <= P && vy < -1.8) {
      const vauhti = Math.hypot(vy, hs * 0.75), kova = sy > 0.6 && vauhti > 6.2;
      this.sfx.loiskahdus((0.35 + 0.65 * smooth(0.15, 0.9, sy)) * (0.45 + 0.55 * smooth(2.5, 8, vauhti)), kova); this.viime = 0;
    } else if (maassa && !p.onGround && p.vel.y > 1.5 && sy > 0.2 && y < P) this.sfx.loiskahdus(0.28 + 0.2 * smooth(0.2, 0.9, sy), false);   // ponnistus vedestä
  }
  // Rapina: heti kun kasviin osutaan ja sitten kuljetun matkan mukaan, paikallaan hiljaa
  rapise(p, world, hs, dt) {
    if (hs < 0.4 || world.caves.inside) { this.pieni = 0; return; }
    this.matka += hs * dt; if (this.matka < (this.kasvi ? 0.6 : 0.2)) return;
    let paras = 0, uusi = null;
    for (const it of world.nearbyItems(p.pos.x, p.pos.z, 1.8)) {
      const R = RAPISEE[it.type]; if (!R || Math.abs((it.y ?? p.pos.y) - p.pos.y) > 1.5) continue;
      const d = Math.hypot(it.x - p.pos.x, it.z - p.pos.z); if (d < R[0] && R[1] > paras) { paras = R[1]; uusi = it; }
    }
    this.matka = uusi ? -Math.random() * 0.25 : 0; this.kasvi = uusi;
    this.pieni = uusi && paras < 0.7 ? paras : 0;
    if (uusi && !this.pieni) this.sfx.rapina(paras * (p.sneak ? 0.35 : 0.6 + 0.4 * smooth(3, 6, hs)));
  }
}
