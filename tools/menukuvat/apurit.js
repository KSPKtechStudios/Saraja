// Lavastuksen apurit (ajetaan sivulla studion päälle)
S.tyhja = () => {   // edellinen kohtaus pois, seitojen valokeilat piiloon
  for (const s of g.world.seitas) if (s.beam) s.beam.material.opacity = 0;
  S.valotPois(); g.animals.clear(); g.wolves.clear(); g.hiisi.clearAll(); g.birds.clear(); g.maahiset.clear(); g.hares.clear(); g.wild.clear(); g.builds.clear();
  for (const f of [...g.campfires.list]) { g.scene.remove(f.group); } g.campfires.list.length = 0;
  for (const o of S.osat || []) g.scene.remove(o); S.osat = []; S.hahmot = []; g.camHook = null; g.exposure = 1.05;
  g.animals.spawnT = g.hares.spawnT = g.wild.spawnT = 1e9; g.dev.noFoes = false; g.hiisi.spawnT = 1e9; g.wolves.gap = 1e9; g.sky.day = 1; g.sky.aur = null; g.sky.auroraBoost = 0;
  S.tf = null; S.dof?.(false); g.input.keys.clear(); g.input.lmb = g.input.rmb = false; g.player.model.root.visible = true;
};
S.saa = (o) => { S.PRESETS.oma = { name: 'Oma', fog: 1, mist: 0, cloud: 0.2, wind: 0.03, gust: 1, rain: 0, ...o }; g.weather.mode = g.weather.target = 'oma'; Object.assign(g.weather.cur, S.PRESETS.oma); };
S.kaikki = () => [...g.world.chunks.values()].flatMap((c) => c.items.filter((i) => i.alive));
S.raivaa = (f) => { let n = 0; for (const it of S.kaikki()) if (f(it)) { g.world.removeItem(it); n++; } return n; };
S.kaista = (P, K, w0, w1 = w0) => {   // esteet pois kameran edestä: kaista leveydestä w0 leveyteen w1
  const dx = K[0] - P[0], dz = K[2] - P[2], L = Math.hypot(dx, dz);
  return S.raivaa((i) => { const t = ((i.x - P[0]) * dx + (i.z - P[2]) * dz) / L; if (t < -1 || t > L) return false; return Math.abs((i.x - P[0]) * dz - (i.z - P[2]) * dx) / L < w0 + (w1 - w0) * t / L + i.r; });
};
S.elain = (laji, x, z, suunta, o = {}) => {
  const M = g.animals, ok = M.okSpot; M.okSpot = () => true; let a;
  for (let k = 0; k < 40; k++) { const n0 = M.list.length; M.spawnHerd(laji, x, z); a = M.list[n0]; while (M.list.length > n0 + 1) g.scene.remove(M.list.pop().group); if (!o.sarvet || a.antlers?.visible) break; g.scene.remove(a.group); M.list.length = n0; }
  M.okSpot = ok; a.pos.set(x, S.maa(x, z), z); a.facing = suunta; a.state = o.tila || 'graze'; if (o.koko) { a.s = o.koko; a.group.scale.setScalar(o.koko); }
  a.tx = o.katse?.[0]; a.tz = o.katse?.[1]; a.seen = false; a.speed = o.vauhti || 0; a.phase = o.vaihe ?? 0.3; for (let i = 0; i < (o.n || 60); i++) { M.settle(a, 0.05); M.animate(a, i > 50 && o.vauhti ? 0 : 0.05); }
  return a;
};
const asento = (m, nimi, t, sekoitus) => { for (const k in m.act) m.act[k].stop(); const a = m.act[nimi]; a.reset().play(); a.paused = false; a.time = t * a.getClip().duration; a.setEffectiveWeight(1); m.mixer.update(0); m.cur = nimi; };
S.susi = (x, z, suunta, nimi = 'Idle', t = 0.3, o = {}) => {
  g.wolves.spawnPack(x, z, 1); const w = g.wolves.list.at(-1); w.pos.set(x, S.maa(x, z) + (o.y || 0), z); w.facing = suunta;
  w.group.position.copy(w.pos); w.group.rotation.set(o.nyokky || 0, suunta, o.kalle || 0); w.group.scale.setScalar(o.koko || 1); asento(w, nimi, t); w.skin.emissiveIntensity = o.silmat ?? 1.2; return w;
};
S.hiisi = (x, z, suunta, nimi = 'Idle', t = 0.3, o = {}) => {
  const n = g.hiisi.list.length, h0 = g.world.terrain.height; for (let k = 0; k < 30 && g.hiisi.list.length === n; k++) g.hiisi.spawn(x, z, [], false, null);
  const h = g.hiisi.list.at(-1); h.pos.set(x, S.maa(x, z) + (o.y || 0), z); h.facing = suunta; h.group.position.copy(h.pos); h.group.rotation.set(o.nyokky || 0, suunta, o.kalle || 0); h.group.scale.setScalar(o.koko || 0.92); asento(h, nimi, t); if (o.silmat) h.skin.emissiveIntensity = o.silmat; return h;
};
S.tavara = (oikea, vasen = null) => {
  const I = g.inv; I.slots.fill(null); if (oikea) I.add(oikea, 1); if (vasen) I.add(vasen, 1); I.add('puunuoli', 20); I.add('raakaliha', 2);
  const i = oikea ? I.slots.findIndex((s) => s && s.k === oikea) : 7; g.ui.selectSlot(Math.max(0, i), true); g.player.left = vasen; g.updateFood(0); g.player.stamina = g.player.maxSt;
};
// pelaajan liike pysäytetään haluttuun kohtaan: suojaus (rmb) tai lyönti (lmb), n askelta
S.asento = (x, z, suunta, o = {}) => {
  const u = [g.hiisi, g.wolves].map((m) => [m, m.update]); for (const [m] of u) m.update = () => {};
  S.pelaaja(x, z, suunta); g.camYaw = suunta + Math.PI; S.askel(o.ennen ?? 30, 1 / 30, () => S.pelaaja(x, z, suunta));
  if (o.suojaa) g.input.rmb = true; if (o.lyo) g.input.press('Attack'); S.askel(o.n ?? 12, 1 / 30, () => { S.pelaaja(x, z, suunta); g.input.keys.delete('Attack'); g.input.lmb = false; }); g.input.rmb = false;
  for (const [m, f] of u) { delete m.update; if (m.update !== f) m.update = f; }
};
// haarautuva salama: murtoviiva keskipistettä siirtäen, paksuus pienenee haaroissa
S.salama = (A, B, o = {}) => {
  const V = (p) => new THREE.Vector3(...p), group = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(o.vari ?? 0xcfdcff).multiplyScalar(o.kirkkaus ?? 6), fog: false });
  const haara = (a, b, r, tasot, syvyys) => {
    let P = [a, b]; for (let k = 0; k < tasot; k++) { const Q = [P[0]]; for (let i = 1; i < P.length; i++) { const d = P[i - 1].distanceTo(P[i]) * 0.17, m = P[i - 1].clone().lerp(P[i], 0.35 + Math.random() * 0.3); m.x += (Math.random() - 0.5) * 2 * d; m.y += (Math.random() - 0.5) * d; m.z += (Math.random() - 0.5) * 2 * d; Q.push(m, P[i]); } P = Q; }
    for (let i = 1; i < P.length; i++) { const L = P[i - 1].distanceTo(P[i]), q = r * (syvyys ? 1 - 0.7 * i / P.length : 1), c = new THREE.Mesh(new THREE.CylinderGeometry(q, q, L * 1.04, 4), mat); c.position.copy(P[i - 1]).lerp(P[i], 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), P[i].clone().sub(P[i - 1]).normalize()); group.add(c);
      if (syvyys < 2 && Math.random() < (o.haarat ?? 0.12)) { const v = P[i].clone().sub(P[i - 1]).normalize().multiplyScalar((o.pituus ?? 1) * (syvyys ? 3 : 8) * (0.5 + Math.random())), k = V([(Math.random() - 0.5) * 20, -4, (Math.random() - 0.5) * 20]).multiplyScalar((o.pituus ?? 1) * (syvyys ? 0.12 : 0.3)); haara(P[i], P[i].clone().add(v).add(k), r * 0.45, tasot - 2, syvyys + 1); } }
  };
  haara(V(A), V(B), o.r ?? 0.12, o.tasot ?? 6, 0); return S.osa(group);
};
S.osa = (o) => { (S.osat ||= []).push(o); g.scene.add(o); return o; };
S.linnut = (laji, tyyppi, P, suunta, n) => { let f; for (let k = 0; k < 20 && !(f && f.kind === laji); k++) { if (f) g.birds.flocks.pop(); f = g.birds.spawn(tyyppi, g.player.pos, true); } if (n && f.birds.length > n) f.birds.length = n; Object.assign(f, { x: P[0], z: P[2], cx: P[0], cz: P[2], dir: suunta }); if ('y' in f) f.y = P[1]; if ('H' in f) f.H = P[1]; return f; };
// Maasto valmiiksi: koko ympyrä pelin omalla säteellä ja kameran suunnassa keila kaukaa (R lohkoa à 48 m), jottei horisontti lopu kesken
S.lataa = (x, z, o = {}) => {
  const W = g.world, C = 48; delete W.update; W.lodFor = (cx, cz) => W.chunkDist(cx, cz) > (o.tarkat ?? 2); W.viewRadius = o.lahi ?? 5; W.lastCenter = null;
  W.update(x, z, 0); for (let i = 0; i < 4000 && W.busy; i++) W.update(x, z, 0);
  if (o.suunta != null) {
    const R = o.R ?? 18, a = o.suunta, k = o.keila ?? 0.62, px = Math.floor(x / C), pz = Math.floor(z / C); let n = 0;
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const d = Math.hypot(dx, dz); if (d > R) continue; let e = Math.atan2(dx, dz) - a; e = Math.abs(Math.atan2(Math.sin(e), Math.cos(e))); if (d > 2 && e > k + 0.7 / d) continue;
      const key = W.key(px + dx, pz + dz); if (!W.chunks.has(key)) { W.chunks.set(key, W.buildChunk(px + dx, pz + dz)); n++; }
    }
    S.kaukana = n;
  }
  g.grass.last = null; g.grass.update(x, z); W.update = () => {};   // maasto lukkoon: peli ei pura kaukaisia lohkoja
};
S.tarkennus = 8; if (!S.tk) { S.tk = 1; Object.defineProperty(g.post, 'focus', { get: () => S.tarkennus, set: () => {} }); }
// taivaan ja sumun värit: f(sky) ajetaan pelin oman laskennan jälkeen
S.taivas = (f) => { S.tf = f; if (!S.tu) { S.tu = g.sky.update; g.sky.update = function (...a) { S.tu.apply(this, a); S.tf?.(this); }; } };
S.kamera = (P, K, fov = 40, kallistus = 0) => { g.camera.fov = fov; g.camHook = (c) => { c.far = 2500; c.fov = fov; c.updateProjectionMatrix(); c.position.set(...P); c.lookAt(...K); if (kallistus) c.rotateZ(kallistus); }; };
S.dof = (v) => { g.gfx.dof = v; g.post.setGfx(g.gfx); };
S.niita = (x, z, r) => { for (let a = -r; a <= r; a += 0.6) for (let b = -r; b <= r; b += 0.6) if (a * a + b * b < r * r) g.grass.clearAt(x + a, z + b); };
// maailman oma malli yksittäin: puu, kivi tai kasvi mihin tahansa
S.malli = (laji, x, y, z, koko = 1, kierto = 0, kallistus = 0) => {
  let m = null; for (const ch of g.world.chunks.values()) { for (const it of ch.items) if (it.type === laji && it.mesh) { m = it.mesh; break; } if (m) break; }
  const def = S.TYPES[laji]; if (!m) return null; const o = new THREE.Mesh(g.world.geos[def.geo], m.material); o.position.set(x, y, z); o.scale.setScalar(koko); o.rotation.set(kallistus, kierto, 0); o.castShadow = o.receiveShadow = true;
  if (o.geometry.attributes.instTint === undefined && m.instanceColor) { const c = new THREE.InstancedMesh(o.geometry, m.material, 1); o.updateMatrix(); c.setMatrixAt(0, o.matrix); c.setColorAt(0, new THREE.Color(1, 1, 1)); c.castShadow = c.receiveShadow = true; c.frustumCulled = false; for (const k in m.userData) c.userData[k] = undefined; return S.osa(c); }
  return S.osa(o);
};
// pelaaja valmiissa asennossaan korkeammalle (peli ei enää liikuta sitä)
S.nosta = (dx, dy, dz) => { const r = g.player.model.root; r.position.x += dx; r.position.y += dy; r.position.z += dz; if (g.torchLight) { g.torchLight.position.x += dx; g.torchLight.position.y += dy; g.torchLight.position.z += dz; } r.updateMatrixWorld(true); };
return 'apurit';
