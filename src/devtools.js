// Kehittäjätyökalut (F2 tai §): aika, pelaaja (kuolemattomuus, lento, nopeus), sää, tuuli, sumu,
// teleporttaus, seidat, hiidet ja suorituskykytiedot.
import { KEHI } from './kehitys.js';
import { BIOME, BIOME_NAMES } from './terrain.js';
import { PRESETS } from './weather.js';
import { ITEMS, WEAPONS } from './inventory.js';
import { FOODS } from './food.js';

const BIOMES = [['Niitty', BIOME.NIITTY], ['Havumetsä', BIOME.HAVU], ['Aarnimetsä', BIOME.AARNI], ['Suo', BIOME.SUO], ['Vaara', BIOME.VAARA], ['Ranta', BIOME.RANTA], ['Koivulehto', BIOME.LEHTO]];

export class DevTools {
  constructor(game) {
    this.g = game;
    this.open = false;
    this.god = false; this.fly = false; this.speed = 1; this.timeScale = 1;
    this.windOverride = null; this.fogMul = 1;
    this.fps = 60; this.frames = 0; this.acc = 0;
    const el = document.createElement('div');
    el.id = 'devtools';
    el.className = 'panel hidden';
    el.innerHTML = `
      <h3>KEHITTÄJÄTYÖKALUT <span class="kbd">F2 / §</span></h3>
      <div class="dv-info" id="dv-info"></div>
      <section><h4>Aika</h4>
        <input type="range" id="dv-time" min="0" max="1" step="0.001">
        <div class="row">
          <button data-t="0.27">Aamu</button><button data-t="0.5">Päivä</button><button data-t="0.73">Ilta</button><button data-t="0.95">Yö</button>
        </div>
        <div class="row">Nopeus:
          <button data-ts="0">⏸</button><button data-ts="1">1×</button><button data-ts="10">10×</button><button data-ts="60">60×</button>
        </div>
      </section>
      <section><h4>Pelaaja</h4>
        <label><input type="checkbox" id="dv-god"> Kuolemattomuus (+ loputon kestävyys)</label>
        <label><input type="checkbox" id="dv-axe2"> Kirves kaataa kaikki puut (taso 2, testiin)</label>
        <label><input type="checkbox" id="dv-auki"> Kaikki reseptit ja rakennuspalat auki</label>
        <label><input type="checkbox" id="dv-ilmainen"> Rakenna ja valmista ilman aineita</label>
        <label><input type="checkbox" id="dv-fly"> Lentotila (välilyönti ylös, Ctrl alas)</label>
        <label><input type="checkbox" id="dv-speed"> Nopeus 3×</label>
        <label><input type="checkbox" id="dv-nofoes"> Ei vihollisia (hiidet pois)</label>
        <label><input type="checkbox" id="dv-aurora"> Revontulet päällä</label>
        <div class="row"><button id="dv-heal">Paranna</button><button id="dv-res">+20 materiaaleja</button></div>
        <div class="row"><select id="dv-item">${Object.keys(ITEMS).map((k) => `<option value="${k}">${ITEMS[k].name}</option>`).join('')}</select>
          <input id="dv-n" type="number" min="1" max="999" value="10" style="width:52px"> <button id="dv-give">Anna</button></div>
        <div class="row"><button id="dv-foods">Kaikki ruoat</button><button id="dv-tools">Kaikki työkalut</button><button id="dv-all">Kaikki esineet</button><button id="dv-empty">Tyhjennä reppu</button></div>
        <div class="row">Ruoka: <button id="dv-nobuff">Poista bonukset</button></div>
      </section>
      <section><h4>Sää</h4>
        <div class="row" id="dv-weather"><button data-w="auto">Auto</button>${Object.entries(PRESETS).map(([k, p]) => `<button data-w="${k}">${p.name}</button>`).join('')}</div>
        <div class="row">Tuuli: <input type="range" id="dv-wind" min="-0.05" max="1" step="0.01"> <span id="dv-windv">auto</span></div>
        <div class="row"><button id="dv-gust">Puuska nyt</button><button id="dv-windauto">Tuuli auto</button></div>
        <div class="row">Sumu ×<input type="range" id="dv-fog" min="0" max="3" step="0.05" value="1"> <span id="dv-fogv">1.00</span></div>
      </section>
      <section><h4>Maailma</h4>
        <div class="row">${BIOMES.map(([n, b]) => `<button data-b="${b}">${n}</button>`).join('')}</div>
        <div class="row"><button id="dv-spawn">Aloituspaikka</button><button id="dv-seita">Lähin seita</button><button data-luola="0">Pieni luola</button><button data-luola="1">Suuri luola</button><button id="dv-cliff">Lähin kallio</button><button id="dv-vein">Lähin kvartsisuoni</button><button id="dv-art">Lähin kalliomaalaus</button><button id="dv-awake">Herätä seidat</button></div>
        <div class="row"><button id="dv-hiisi">Kutsu hiisi</button><button id="dv-clear">Poista hiidet</button><button id="dv-susi">Susilauma</button><button id="dv-maahinen">Maahinen (mätäs)</button><button id="dv-valvottaja">Valvottaja (yöllä)</button></div>
        <div class="row"><button id="dv-hirvi">Kutsu hirvi</button><button id="dv-peura">Kutsu peuroja</button><button data-ilm="poro">Valkoinen poro</button><button data-ilm="ahti">Ahti (rannalla)</button><button data-ilm="ukko">Ukko</button><button id="dv-janis">Kutsu jänis</button><button id="dv-noanim">Poista eläimet</button></div>
        <div class="row"><button id="dv-lintu">Taivaan lintu</button><button id="dv-aura">Lintuaura</button></div>
        <div class="row">Linnut: ${['harakka', 'varis', 'korppi', 'kuukkeli', 'teeri', 'rastas'].map((k) => `<button data-lintu="${k}">${k}</button>`).join('')}</div>
      </section>`;
    document.body.appendChild(el);
    this.el = el;
    const $ = (id) => el.querySelector('#' + id);
    this.timeEl = $('dv-time');
    this.timeEl.oninput = () => { game.sky.t = parseFloat(this.timeEl.value); };
    el.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { game.sky.t = parseFloat(b.dataset.t); });
    el.querySelectorAll('[data-ts]').forEach((b) => b.onclick = () => { this.timeScale = parseFloat(b.dataset.ts); this.mark('[data-ts]', b); });
    $('dv-god').onchange = (e) => { this.god = e.target.checked; };
    $('dv-axe2').onchange = (e) => { this.axe2 = e.target.checked; };
    for (const [id, k] of [['dv-auki', 'auki'], ['dv-ilmainen', 'ilmainen']]) $(id).onchange = (e) => { KEHI[k] = e.target.checked; this.g.inv?.changed(); };
    $('dv-fly').onchange = (e) => { this.fly = e.target.checked; };
    $('dv-speed').onchange = (e) => { this.speed = e.target.checked ? 3 : 1; };
    $('dv-nofoes').onchange = (e) => { this.noFoes = e.target.checked; if (this.noFoes) game.hiisi.clearAll(); };
    $('dv-aurora').onchange = (e) => { if (e.target.checked) game.sky.startAurora(1, 1e9); else game.sky.aur = null; };
    $('dv-heal').onclick = () => { const p = game.player; p.hp = p.maxHp; p.stamina = p.maxSt; };
    const give = (k, n) => { game.inv.add(k, n ?? ITEMS[k].stack ?? 1); game.ui.inv(game.inv); };
    $('dv-res').onclick = () => { for (const k of Object.keys(ITEMS)) if (ITEMS[k].kind === 'Materiaali') give(k, 20); };
    $('dv-give').onclick = () => give($('dv-item').value, Math.max(1, parseInt($('dv-n').value, 10) || 1));
    $('dv-foods').onclick = () => Object.keys(FOODS).forEach((k) => ITEMS[k] && give(k, 10));
    $('dv-tools').onclick = () => Object.keys(ITEMS).forEach((k) => (WEAPONS[k] || ['jousi', 'vasara', 'soihtu'].includes(k)) && give(k, 1) || (k === 'puunuoli' && give(k, 50)));
    $('dv-all').onclick = () => Object.keys(ITEMS).forEach((k) => give(k, Math.min(10, ITEMS[k].stack || 1)));
    $('dv-empty').onclick = () => { game.inv.slots.fill(null); game.inv.changed?.(); game.ui.inv(game.inv); };
    $('dv-nobuff').onclick = () => { game.player.buffs = []; game.updateFood(0); };
    el.querySelectorAll('[data-w]').forEach((b) => b.onclick = () => { game.weather.set(b.dataset.w); this.mark('[data-w]', b); });
    const wind = $('dv-wind');
    wind.oninput = () => { this.windOverride = Math.max(0, parseFloat(wind.value)); $('dv-windv').textContent = this.windOverride.toFixed(2); };
    $('dv-windauto').onclick = () => { this.windOverride = null; $('dv-windv').textContent = 'auto'; };
    $('dv-gust').onclick = () => { this.windOverride = null; $('dv-windv').textContent = 'auto'; game.forceGust(); };
    const fog = $('dv-fog');
    fog.oninput = () => { this.fogMul = parseFloat(fog.value); $('dv-fogv').textContent = this.fogMul.toFixed(2); };
    el.querySelectorAll('[data-b]').forEach((b) => b.onclick = () => this.toBiome(parseInt(b.dataset.b, 10)));
    $('dv-spawn').onclick = () => this.teleport(game.spawnPoint.x, game.spawnPoint.z);
    for (const b of el.querySelectorAll('[data-luola]')) b.onclick = () => {
      const p = game.player.pos, c = game.world.caves.nearest(p.x, p.z, b.dataset.luola === '1');
      if (!c) { game.ui.toast('Luolaa ei löytynyt läheltä (vanhoissa maailmoissa ei ole luolia).'); return; }
      this.teleport(c.x - c.dx * 9, c.z - c.dz * 9); game.player.facing = Math.atan2(c.dx, c.dz); game.camYaw = Math.atan2(-c.dx, -c.dz);
      game.ui.toast(`Teleportattu ${c.big ? 'suuren' : 'pienen'} luolan suulle.`);
    };
    $('dv-cliff').onclick = () => {
      // lähin jyrkkä maastonreuna (ei tunturi), pelaaja sen alapuolelle
      const p = game.player.pos, T = game.world.terrain;
      for (let r = 20; r < 1200; r += 8) for (let a = 0; a < 64; a++) {
        const x = p.x + Math.cos(a / 64 * 6.283) * r, z = p.z + Math.sin(a / 64 * 6.283) * r, h = T.height(x, z);
        if (h < 0.5 || T.mountainMask(x, z) > 0.3) continue;
        const n = T.normal(x, z);
        if (n.y > 0.72) continue;
        const l = Math.hypot(n.x, n.z);
        this.teleport(x + n.x / l * 12, z + n.z / l * 12);
        game.player.facing = Math.atan2(-n.x, -n.z);
        game.ui.toast('Teleportattu jyrkänteen juurelle.');
        return;
      }
      game.ui.toast('Jyrkännettä ei löytynyt läheltä.');
    };
    // lähin ladatuista lohkoista löytyvä kvartsisuoni / kalliomaalaus: pelaaja eteen kasvot sitä kohti
    const nearestIn = (list) => { const p = game.player.pos; return list.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; };
    const faceTo = (x, z, nx, nz, d) => { this.teleport(x + nx * d, z + nz * d); game.player.facing = Math.atan2(-nx, -nz); game.camYaw = Math.atan2(nx, nz); };
    $('dv-vein').onclick = () => {
      const L = [];
      for (const ch of game.world.chunks.values()) for (const it of ch.items) if (it.alive && it.type === 'kvartsisuoni') L.push(it);
      const v = nearestIn(L);
      if (!v) { game.ui.toast('Ladatuilta alueilta ei löytynyt kvartsisuonta.'); return; }
      faceTo(v.x, v.z, v.nx, v.nz, 1.7);
      game.ui.toast('Teleportattu kvartsisuonen eteen.');
    };
    $('dv-art').onclick = () => {
      const L = [];
      for (const ch of game.world.chunks.values()) for (const a of ch.cliff?.userData.artPos || []) L.push({ x: a.p.x, z: a.p.z, n: a.n });
      const a = nearestIn(L);
      if (!a) { game.ui.toast('Ladatuilta alueilta ei löytynyt kalliomaalausta.'); return; }
      const l = Math.hypot(a.n.x, a.n.z) || 1;
      faceTo(a.x, a.z, a.n.x / l, a.n.z / l, 4);
      game.ui.toast('Teleportattu kalliomaalauksen eteen.');
    };
    $('dv-seita').onclick = () => {
      const p = game.player.pos;
      const s = game.world.seitas.filter((x) => !x.awake).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0] || game.world.seitas[0];
      this.teleport(s.x + 4, s.z);
    };
    $('dv-awake').onclick = () => { for (const s of game.world.seitas) if (!s.awake) game.awaken(s); };
    $('dv-hiisi').onclick = () => {
      const p = game.player.pos;
      game.hiisi.spawn(p.x, p.z, []);
      const h = game.hiisi.list[game.hiisi.list.length - 1];
      if (h) { h.pos.x = p.x + Math.sin(game.player.facing) * 10; h.pos.z = p.z + Math.cos(game.player.facing) * 10; }
    };
    $('dv-susi').onclick = () => { const p = game.player; game.wolves.clear(); game.wolves.spawnPack(p.pos.x + Math.sin(p.facing) * 24, p.pos.z + Math.cos(p.facing) * 24, 3, p.facing + Math.PI); };
    $('dv-valvottaja').onclick = () => { const V = game.valvottaja; V.clear(); V.valve = 3; V.ohi = 0; if (!game.sky.isNight) game.sky.t = 0.86; game.sky.isNight = true; V.spawn(game.player.pos); };
    $('dv-maahinen').onclick = () => { const p = game.player, M = game.maahiset; M.calm = 0; M.spawn(p.pos.x + Math.sin(p.facing) * 7, p.pos.z + Math.cos(p.facing) * 7); };
    $('dv-clear').onclick = () => game.hiisi.clearAll();
    // eläimet 18 m pelaajan eteen (myös niitylle, vaikka ne muuten elävät vain metsissä)
    const animal = (kind) => {
      const p = game.player, x = p.pos.x + Math.sin(p.facing) * 18, z = p.pos.z + Math.cos(p.facing) * 18;
      const A = game.animals, ok = A.okSpot;
      A.okSpot = (qx, qz) => game.world.terrain.height(qx, qz) > 0.6;
      A.spawnHerd(kind, x, z);
      A.okSpot = ok;
    };
    $('dv-hirvi').onclick = () => animal('hirvi');
    $('dv-janis').onclick = () => { const p = game.player; game.hares.spawn(p.pos.x + Math.sin(p.facing) * 10, p.pos.z + Math.cos(p.facing) * 10); };
    $('dv-peura').onclick = () => animal('peura'); for (const b of el.querySelectorAll('[data-ilm]')) b.onclick = () => { const I = game.ilmestykset; if (b.dataset.ilm === 'poro') { if (I.poro) game.animals.poista(I.poro.a); I.poroTulee(true); } else { I.lopeta(); I.alkaa(b.dataset.ilm, true); } };
    $('dv-lintu').onclick = () => game.birds.spawn('pieni', game.player.pos, true);
    for (const b of el.querySelectorAll('[data-lintu]')) b.onclick = () => { const p = game.player.pos, a = game.camYaw; for (let k = 0; k < 20 && !game.wild.spawnFlock(b.dataset.lintu, p.x + Math.sin(a + k * 0.3) * 30, p.z + Math.cos(a + k * 0.3) * 30); k++); };
    $('dv-aura').onclick = () => game.birds.spawn('aura', game.player.pos, true);
    $('dv-noanim').onclick = () => { game.animals.clear(); game.hares?.clear(); game.wild?.clear(); game.maahiset?.clear(); game.valvottaja?.clear(); game.wolves?.clear(); };
    el.addEventListener('mousedown', (e) => e.stopPropagation());
  }

  mark(sel, btn) { this.el.querySelectorAll(sel).forEach((b) => b.classList.toggle('on', b === btn)); }

  toggle() {
    this.open = !this.open;
    this.el.classList.toggle('hidden', !this.open);
    if (this.open && document.pointerLockElement) document.exitPointerLock();
    if (!this.open && this.g.state === 'play' && !this.g.input.noLock) this.g.resume();
  }

  teleport(x, z) {
    const g = this.g, p = g.player, T = g.world.terrain;
    p.pos.set(x, Math.max(T.height(x, z), 0) + 0.5, z);
    p.vel.set(0, 0, 0);
    g.world.caves.prime(p.pos);
    g.world.preload(x, z, 2);
  }

  toBiome(b) {
    const T = this.g.world.terrain, p = this.g.player.pos;
    for (let r = 20; r < 900; r += 10) for (let a = 0; a < 6.28; a += 0.2) {
      const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, h = T.height(x, z);
      if (h > 0.5 && T.biome(x, z, h) === b && T.normal(x, z).y > 0.9) { this.teleport(x, z); this.g.ui.toast('Teleportattu: ' + BIOMES.find((q) => q[1] === b)[0]); return; }
    }
    this.g.ui.toast('Biomia ei löytynyt läheltä', 'bad');
  }

  update(dt) {
    this.frames++; this.acc += dt;
    if (this.acc >= 0.5) { this.fps = this.frames / this.acc; this.frames = 0; this.acc = 0; }
    if (this.god) { const p = this.g.player; p.hp = p.maxHp; p.stamina = p.maxSt; }
    if (!this.open) return;
    const g = this.g, p = g.player.pos;
    if (document.activeElement !== this.timeEl) this.timeEl.value = g.sky.t.toFixed(3);
    const tris = g.renderStats ? (g.renderStats / 1e6).toFixed(2) + ' M' : '–';
    this.el.querySelector('#dv-info').textContent =
      `${this.fps.toFixed(0)} FPS · kolmiot ${tris} · lohkot ${g.world.chunks.size}\n` +
      `Resoluutio ${g.renderer.domElement.width}×${g.renderer.domElement.height} (näyttö ${Math.round(innerWidth * devicePixelRatio)}×${Math.round(innerHeight * devicePixelRatio)}, dpr ${devicePixelRatio.toFixed(2)})\n` +
      `x ${p.x.toFixed(0)} z ${p.z.toFixed(0)} y ${p.y.toFixed(1)} · ${BIOME_NAMES[g.biome]}\n` +
      `Sää: ${PRESETS[g.weather.target].name}${g.weather.mode === 'auto' ? ' (auto)' : ''} · tuuli ${(g.windCtl ? g.windCtl.strength : 0).toFixed(2)} · metsä ${g.sky.forest.toFixed(2)}`;
  }
}
