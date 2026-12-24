// Kohtaus kerroksina valikon elävää kuvaa varten (src/valikko/maisema.js): ajetaan sivulla kohtauksen jälkeen.
// Kuva otetaan ilman liekkejä, savua, sadetta ja aaltoja, koska valikko piirtää ne itse. Palauttaa kuvat data-osoitteina.
{ const u = g.sky.dome.material, vaihda = (a, b) => { if (!u.fragmentShader.includes(a)) throw new Error('taivaan varjostin on muuttunut: ' + a); u.fragmentShader = u.fragmentShader.replace(a, b); };
  if (!u.uniforms.uTahdet) {   // tähdet, kuu ja auringon kiekko (uTahdet), pilvet ja revontulet (uPilvet) sekä Linnunrata (uRata) erikseen pois päältä
    for (const n of ['uTahdet', 'uRata', 'uPilvet', 'uPylvas']) u.uniforms[n] = { value: 1 };
    u.fragmentShader = 'uniform float uTahdet, uRata, uPilvet, uPylvas;\n' + u.fragmentShader;
    vaihda('if (hs < thr) return vec3(0.0);', 'if (hs < thr || uTahdet < 0.5) return vec3(0.0);');
    vaihda('float md = band', 'float md = uRata * band'); vaihda('mw = dither(mw, c, 90.0);', 'mw = dither(mw, c, 90.0) * uRata * uTahdet;');
    vaihda('smoothstep(0.9975, 0.999, s) * 12.0', 'uTahdet * smoothstep(0.9975, 0.999, s) * 12.0'); vaihda('if (night > 0.01 && dot(d, mdir) > 0.95)', 'if (uTahdet > 0.5 && night > 0.01 && dot(d, mdir) > 0.95)');
    vaihda('float c = cloudAt(d);', 'float c = cloudAt(d) * uPilvet;'); vaihda('col += auroraAt(d, cloudC);', 'col += auroraAt(d, cloudC) * uPilvet;');
    vaihda('col += pillarGlowAt(d)', 'col += uPylvas * pillarGlowAt(d)'); vaihda('max(c, collarAt(d))', 'max(c, collarAt(d) * uPylvas)');
    u.needsUpdate = true;
  } }
g.sky.dome.material.uniforms.uPylvas.value = S.eiPylvasta ? 0 : 1; g.sky.dome.material.uniforms.uRata.value = S.linnunrata ?? 1;   // kohtauksen toiveet: ei Linnunrataa, ei maailmanpylvästä

const lamput = () => [...g.campfires.lights, g.torchLight, ...(S.valot || []).filter((l) => l.color.r > l.color.b * 1.25)].filter(Boolean);
const salamat = () => [...(S.osat || []).filter((o) => o.userData.salama), ...(S.valot || []).filter((l) => l.userData.salama)];
const pylvas = () => Object.values(g.sky.pillar).filter((o) => o?.isObject3D);
const piiloon = () => {
  const l = [...(S.eiPylvasta ? pylvas() : []), g.campfires.smoke.points, g.campfires.sparks.points, g.campfires.embers.mesh, g.particles.points, g.birds.mesh, g.weather.rain.lines];
  g.scene.traverseVisible((o) => { if (o.name === 'liekki') l.push(o); });
  return l;
};
// yksi piirto: muutokset tehdään pelin oman päivityksen jälkeen ja perutaan heti
const otos = (w, h, o = {}, tyyppi = 'image/png', laatu = 1) => {
  const P = g.post, piirto = Object.getPrototypeOf(P).render, U = P.compMat.uniforms, sky = g.sky.dome.material.uniforms;
  P.render = function (sc, cam, sk) {
    const vanhat = [], aseta = (k, a, v) => { vanhat.push([k, a, k[a]]); k[a] = v; };
    for (const m of piiloon()) aseta(m, 'visible', false);
    for (const m of salamat()) aseta(m, 'visible', !!o.salama);
    if (o.pimea) { for (const L of lamput()) aseta(L, 'intensity', 0); for (const f of g.campfires.list) aseta(f.hearth.material, 'emissiveIntensity', 0); }
    if (o.taivas) { for (const c of sc.children) if (c !== g.sky.dome && !c.isLight) aseta(c, 'visible', false); aseta(P, 'cave', 1); aseta(sky.uTahdet, 'value', 0); if (o.taivas === 'pohja') aseta(sky.uPilvet, 'value', 0); }
    if (o.tuuli != null) { aseta(S.wind, 'value', o.tuuli); const z = S.windState.value.z; vanhat.push([S.windState.value, 'z', z]); S.windState.value.z = 0.55; }
    Object.defineProperty(U.windAmt, 'value', { configurable: true, enumerable: true, get: () => -0.2608, set() {} });   // tyyni pinta: heijastus peilinä
    try { piirto.call(P, sc, cam, sk); } finally {
      delete U.windAmt.value; U.windAmt.value = 0; for (const [k, a, v] of vanhat.reverse()) k[a] = v;
    }
  };
  const u = S.kuva(w, h, laatu, tyyppi); delete P.render; return u;
};
// syvyys: r = juuri(1 / etäisyys / dmax), g = vesi, b = taivas
const syvyys = () => {
  const P = g.post, C = g.camera, dmax = 1.6, W = S.vesi ?? 0;
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { t: { value: P.rtScene.depthTexture }, pi: { value: C.projectionMatrixInverse }, cw: { value: C.matrixWorld }, cp: { value: C.position }, et: { value: C.getWorldDirection(new THREE.Vector3()) } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 v; uniform sampler2D t; uniform mat4 pi, cw; uniform vec3 cp, et;
      void main(){ float z = textureLod(t, v, 0.0).x; vec4 q = pi * vec4(v * 2.0 - 1.0, z * 2.0 - 1.0, 1.0); vec3 vp = q.xyz / q.w, wp = (cw * vec4(vp, 1.0)).xyz, rd = normalize(wp - cp);
        bool taivas = z >= 0.99999; float s = taivas ? 1e9 : length(wp - cp), tw = rd.y < -1e-4 && cp.y > ${W.toFixed(2)} ? (${W.toFixed(2)} - cp.y) / rd.y : 1e9, Z = -vp.z; bool vesi = tw < s;
        if (vesi) Z = tw * dot(rd, et);
        gl_FragColor = vec4(taivas && !vesi ? 0.0 : sqrt(clamp(1.0 / Z / ${dmax.toFixed(1)}, 0.0, 1.0)), vesi ? 1.0 : 0.0, taivas && !vesi ? 1.0 : 0.0, 1.0); }` });
  P.quad.material = m; g.renderer.setRenderTarget(null); P.quad.render(g.renderer); return g.renderer.domElement.toDataURL('image/png');
};
// kuvaan jää joka reunalle varaa (S.vara), jotta valikon kamera voi liikkua
S.kerrokset = (w, h, o = {}) => {
  const r = {}, c = g.camera, koukku = g.camHook, vara = S.vara ?? 1.09;
  g.camHook = (k) => { koukku(k); k.fov = Math.atan(Math.tan(k.fov * Math.PI / 360) * vara) * 360 / Math.PI; k.updateProjectionMatrix(); };
  S.kuva(320, 180); S.kuva(320, 180);   // taivas siirtyy kameran luo vasta seuraavassa kuvassa
  r.kuva = otos(w, h); r.syvyys = syvyys(); r.pimea = otos(w, h, { pimea: 1 }); r.taivas = otos(w / 2, h / 2, { taivas: 'pilvet' }); r.pohja = otos(w / 2, h / 2, { taivas: 'pohja' });
  if (salamat().length) r.salama = otos(w, h, { salama: 1 });
  for (let i = 0; i < (o.tuulia ?? 6); i++) r['tuuli' + i] = otos(w / 2, h / 2, { tuuli: 40 + i * 1.37 });
  otos(w, h);   // kameran suhteet takaisin
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), liekit = [], n = (a) => a.map((x) => +x.toFixed(4));
  g.scene.traverseVisible((m) => { if (m.name !== 'liekki') return; m.matrixWorld.decompose(p, q, s); const U = m.material.uniforms.uSize.value; liekit.push({ p: n([p.x, p.y, p.z]), w: +(U.x / 0.36 * s.x).toFixed(3), h: +(U.y * s.y).toFixed(3) }); });
  c.updateMatrixWorld();
  g.camHook = koukku;
  r.tiedot = { fov: +c.fov.toFixed(3), vara, m: n(c.matrixWorld.elements), dmax: 1.6, vesi: S.vesi ?? 0, liekit, valo: n(g.sky.sun.position.clone().sub(g.sky.sun.target.position).normalize().toArray()), yo: +g.sky.night.toFixed(3), aurinko: n(g.sky.sunDir.toArray()), ...(S.lisat || {}) };
  return r;
};
return 'kerrokset';
