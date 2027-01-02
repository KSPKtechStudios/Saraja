// Saraja — pääsilmukka ja pelilogiikka.
import { VAATTEET, onVaate, luePuku, pukuOn } from './vaatteet.js';
import { Plates, osuma } from './plates.js';
import * as THREE from 'three';
import { World, TYPES, CRACKED } from './world.js';
import { jarjesta, Kello } from './nopeus.js';
import { paivitaTyyli } from './tyyli.js';
import { Valmistelu } from './valmistelu.js';
import { Kaukomaisema } from './kaukomaisema.js';
import { Silmat } from './silmat.js';
import { Rasahdukset } from './rasahdukset.js';
import { Vilahdus } from './vilahdus.js';
import { Varjomuisti } from './varjomuisti.js';
import { Lapiotyo } from './maasto.js';
import { WATER_LEVEL, BIOME_NAMES, BIOME } from './terrain.js';
import { Player } from './player.js';
import { Palo } from './palo.js';
import { Nylky } from './nylky.js';
import { HiisiManager, loadHiisiModel } from './hiisi.js';
import { SkyBirds } from './birds.js';
import { LintuAanet } from './lintuaanet.js';
import { Avaus } from './avaus.js';
import { Tutki } from './tutki.js';
import { WildBirds, loadBirdModel } from './wildbirds.js';
import { Drops, REACH } from './drops.js';
import { Maahiset, loadMaahinenModel } from './maahinen.js';
import { Valvottaja, loadValvottajaModel } from './valvottaja.js';
import { Pyovelit } from './pyoveli.js';
import { Ilmestykset } from './ilmestykset.js';
import { Biomit } from './biomit.js';
import { Uni } from './uni.js';
import { piirraVaakuna, vaakunaKuvat, VAAKUNA_TAHTI } from './vaakuna.js';
import { AnimalManager, loadAnimalModels } from './animals.js';
import { HareManager, loadHareModel } from './hares.js';
import { WolfManager, loadWolfModel } from './wolves.js';
import { BuildUI } from './buildui.js';
import { Arrows } from './arrows.js';
import { TULI_Y } from './bow.js';
import { GameMap } from './map.js';
import { BuildSystem } from './builds.js';
import { WetDrips } from './wet.js';
import { FOODS, BASE_HP, BASE_ST, foodTime, COOKS, FOOD_MAX } from './food.js';
import { Sky } from './sky.js';
import { Particles } from './particles.js';
import { Gore } from './gore.js';
import { WaterFX, BogMap } from './waterfx.js';
import { makeTorch } from './torch.js';
import { Puunkaato, kaatuu } from './puunkaato.js';
import { Campfires, FIRE_WOOD, FIRE_MAX } from './campfires.js';
import { flameTime } from './flame.js';
import { TWO_HANDED, LEFT_ITEMS } from './kilpi.js';
import { Sfx, MENU_VOL } from './audio.js';
import { UI, fxIcon } from './ui.js';
import { MiniMap } from './minimap.js';
import { Input } from './input.js';
import { TouchControls } from './touch.js';
import { GODS, ITEM_NAMES } from './lore.js';
import { Inventory, ITEMS, WEAPONS, itemInfo } from './inventory.js';
import { valtti } from './valtti.js';
import { TYOKALUT, tylsa, teho } from './tyokalut.js';

// inventaarion ollessa auki pelaajan ohjaus on vapaa (ukko seisoo paikallaan, maailma jatkaa)
const NULL_INPUT = { down: () => false, consume: () => false, moveX: 0, moveZ: 0, moveMag: 0 };
const LYONTI_KOKO = { hiisi: 0.86, animal: 0.92, wolf: 1, maahinen: 1.05, valvottaja: 0.9, pyoveli: 0.9, hare: 1.14, bird: 1.2 };   // nyrkin osumaäänen korkeus kohteen koon mukaan
const LOAD_TIPS = [
  'Ruokaa ei ole pakko syödä, mutta syöneenä olet vahvempi. Kolme eri ruokaa vaikuttaa kerralla.',
  'Marjoilla jaksaa juosta, lihalla kestää iskuja.',
  'Hirvestä ja peurasta saa paljon lihaa, jäniksestä ja linnusta vähän.',
  'Syö valitsemalla ruoka pikavalikosta ja painamalla {vasenkasi}. Repussa sama näppäin syö ruoan, jonka päällä hiiri on.',
  'Metsästä keihäällä tai jousella. Nylje kivipuukolla ja paista nuotiolla.',
  'Tee ajoissa kivipuukko (1 puu, 2 kiveä). Ilman sitä saalis jää nylkemättä.',
  'Kartta ({kartta}) näkyy vain sieltä, missä olet käynyt.',
  'Kerää maasta risuja ja pikkukiviä. Niistä saat ensimmäisen kirveen ja vasaran.',
  'Kivikirves kaataa vain pieniä ja nuoria puita.',
  'Rannoilta löytyy eniten pikkukiviä.',
  'Nuotio rakennetaan vasaralla. Siihen menee 5 puuta ja 3 kiveä.',
  'Nuotio palaa yhden yön. Tee päälle katto, niin sade ei sammuta sitä.',
  'Vanhoissa seitakivissä on punamultamaalauksia. Kiviä on viisi.',
  'Lakkoja kasvaa soilla. Ne antavat eniten kestävyyttä.',
  'Yksinkertaiset esineet syntyvät repussa ({reppu}), muut työpöydällä.',
  'Hiidet liikkuvat öisin eivätkä pidä tulesta.',
  'Karkuun kannattaa juosta ennen kuin kestävyys loppuu.',
  'Hutilyönti vie enemmän kestävyyttä kuin osuma, ja siitä horjahtaa.',
  'Nosta suoja juuri ennen iskua, niin vihollinen horjahtaa ja saat kestävyyttä takaisin.',
  'Väistä suoja ylhäällä ({vaisto}).',
  'Iskun ehtii perua suojaan, kunnes ase lähtee eteen.',
  'Yksi osuma ei pysäytä vihollisen iskua. Raskas ase tai monta osumaa peräkkäin horjauttaa sen.',
  'Valmiina oleva vihollinen kestää iskut. Odota, että se lyö ohi, ja iske silloin.',
  'Kun vihollinen osuu sinuun, oma iskusi katkeaa.',
  'Jos olo on heikko, sieni auttaa heti.',
  'Aarnimetsän jättiläisille kivikirves on pelkkä kutitus.',
];
import { Post } from './post.js';
import { Tuntuma } from './tuntuma.js';
import { A as AS, aseta, onAsetus, vaihdaKevyt, EFEKTIT, VARJOT, RUOHO, NAKYVYYS, KAUKO } from './asetukset.js';
import { vihje, vihjeSana, tayta } from './nappaimet.js';
import { keyCap } from './uiskin.js';
import { Grass } from './grass.js';
import { Askeleet } from './askeleet.js';
import { wind, windState, grassPhase, updateTrail, trail, updateTrample, trampleMap } from './materials.js';
import { loadTreeModels } from './models.js';
import { Weather } from './weather.js';
import { Ukkonen } from './ukkonen.js';
import { DevTools } from './devtools.js';
import { Menu } from './valikko/valikko.js';
import { makeLogo } from './logo.js';
import latausKuva from '../assets/menu/lataus_suo.webp';
import introMp4 from '../assets/video/intro.mp4';
import { Achievements } from './achievements.js';

const SAVE_KEY = 'saraja-save-v1';
const GEN = 2;   // uusien maailmojen generaattori (src/terrain.js); vanhat tallennukset käyttävät jäädytettyä src/terrain1.js:ää
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const VEIN_HEAT = 30;   // s tulen vieressä, kunnes kvartsisuonen kallio on tulikuuma
const _veinCol = new THREE.Color(), _artV = new THREE.Vector3();

class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.fpsEl = document.getElementById('fps');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.varjomuisti = new Varjomuisti(this, this.renderer.shadowMap.render); this.renderer.shadowMap.render = (...a) => this.varjomuisti.render(...a);
    this.renderer.setOpaqueSort(jarjesta); this.kello = new Kello(this.renderer);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.exposure = 1.05;   // valotus ennen kirkkausasetusta
    this.post = new Post(this.renderer);
    this.gfx = {};          // tehosteet asetuksista (sovella)
    this.camera = new THREE.PerspectiveCamera(AS.nakokentta, 1, 0.1, 800);
    this.camera.layers.enable(1);   // kerros 1 = pienet kasvit (vesiheijastus ei piirrä niitä)
    this.sfx = new Sfx();
    this.openUis = new Set();
    this.ui = new UI(this);
    this.ach = new Achievements(this);
    this.trampleMap = trampleMap;   // testejä ja kehitystyökaluja varten
    this.menu = new Menu(this);
    this.dev = new DevTools(this);
    this.input = new Input(this.canvas, this);
    this.touch = this.input.touch ? new TouchControls(this) : null;
    this.state = 'menu';
    this.paused = false;
    this.tuntuma = new Tuntuma(); this.camYaw = 0.6; this.camPitch = 0.35; this.camDist = 7; this.curDist = 7;
    this.effects = [];
    addEventListener('resize', () => this.resize());
    addEventListener('beforeunload', () => { if (this.state !== 'menu') this.save(); });
    this.sovella();
    onAsetus((k) => this.sovella(k));

    const save = this.loadSave();
    this.setupWorld(save ? save.seed : (Math.random() * 1e9) | 0, save);
    this.ui.showMenu();
    this.clock = new THREE.Clock();
    this.bootFrames = 0;
    this.renderer.setAnimationLoop(() => this.loop());
  }

  // Näytön todellinen pikselitiheys (enintään 2×): muuten selain venyttää pienemmän kuvan ja se näyttää sumealta
  // (mobiilissa enintään 1,5×: puhelimen 3× tiheys kolminkertaistaisi työn ilman näkyvää hyötyä pienellä näytöllä)
  // resScale: automaattinen piirtotarkkuus (adaptRes), 0,5-1; tarkkuus ja pikselikoko tulevat asetuksista
  get pikselisuhde() { return Math.min(devicePixelRatio || 1, this.input?.touch ? 1.5 : 2) * AS.tarkkuus / 100 / AS.pikselit * (this.resScale || 1); }
  // Päävalikko piirtää oman kuvansa pelin tilalle siitä, kun käynnistysruutu väistyy, siihen, kun latausnäyttö peittää sen
  get valikossa() { return !!this.menu?.active && this.bootFrames === -1; }

  resize() {
    const w = innerWidth, h = innerHeight, v = this.valikossa;
    this.renderer.setPixelRatio(v ? this.menu.pikselisuhde : this.pikselisuhde);
    this.canvas.style.imageRendering = !v && AS.tarkkuus / 100 / AS.pikselit * (this.resScale || 1) < 1 ? 'pixelated' : 'auto';
    this.renderer.setSize(w, h);
    if (this.post && !v) this.post.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // Automaattinen piirtotarkkuus: jos kuvat piirtyvät hitaasti (keskiarvo yli 26 ms ~ alle 38 kuvaa/s), tarkkuutta
  // lasketaan 1/8 kerrallaan (0,625 asti, alle 24 kuvaa/s puoleen asti); sujuvana noin 8 s pysyneestä pelistä nostetaan takaisin.
  // Jos lasku ei auta (näyttö tai selain rajoittaa 30 kuvaan/s tai prosessori on pullonkaula), tarkkuus palautetaan ja
  // yritetään uudelleen vasta minuutin päästä. Jos nosto palautti hitauden, seuraavaa nostoa odotetaan pidempään.
  adaptRes(raw) {
    if (!AS.autotarkkuus || this.state !== 'play' || this.paused || raw <= 0 || raw > 2) { this.resT = 0; return; }
    const cap = AS.katto ? 1 / AS.katto : 0, hidas = Math.max(0.026, cap * 1.3), nopea = Math.max(0.018, cap * 1.12);   // kuvataajuuden katto ei ole hitautta
    const R = this.resA || (this.resA = { hold: 0, up: 8, was: 0, raised: 0 });
    const r = Math.min(raw, 0.1);   // yksittäinen nykäys ei laske tarkkuutta
    this.ftAvg = this.ftAvg ? this.ftAvg * 0.96 + r * 0.04 : r;
    this.resT = (this.resT || 0) + raw; R.hold -= raw; R.raised -= raw;
    const s = this.resScale || 1, set = (v) => {
      this.resScale = v; this.resT = 0; this.resize();
      this.varjot();   // hitaalla koneella myös kevyempi varjokartta
    };
    if (R.was && this.resT > 2.5) {   // auttoiko edellinen lasku?
      const was = R.was; R.was = 0;
      if (this.ftAvg > was * 0.93 && was < 0.042) { R.hold = 60; set(Math.min(1, s + 0.125)); return; }
    }
    if (this.resT < 2.5) return;
    if (R.hold <= 0 && this.ftAvg > hidas && s > (this.ftAvg > 0.042 ? 0.5 : 0.625)) {
      if (R.raised > 0) R.up = Math.min(120, R.up * 2);
      R.was = this.ftAvg; set(Math.max(0.5, s - 0.125));
    } else if (this.ftAvg > nopea) this.resT = 2.5;
    else if (s < 1 && this.resT > R.up) { R.raised = 20; set(Math.min(1, s + 0.125)); }
  }

  varjot() {
    const sun = this.sky.sun, sh = sun.shadow, n = Math.min(VARJOT[AS.varjot], (this.resScale || 1) <= 0.75 ? 2048 : 4096);
    sun.castShadow = n > 0;
    if (sh.mapSize.x !== (n || 1024) || (!n && sh.map)) { sh.mapSize.set(n || 1024, n || 1024); sh.map?.dispose(); sh.map = null; }
  }

  // Asetus k muuttui (asetukset.js): otetaan heti käyttöön. Ilman k:ta kaikki (käynnistys ja uusi maailma).
  sovella(k) {
    const on = (...l) => !k || l.includes(k);
    if (on('tarkkuus', 'pikselit', 'autotarkkuus')) { if (!AS.autotarkkuus) this.resScale = 1; if (this.sky) this.varjot(); this.resize(); }
    if (on('nakokentta')) { this.camera.fov = AS.nakokentta; this.camera.updateProjectionMatrix(); }
    if (on('ilme', 'jalki')) { paivitaTyyli(); this.post.setGfx(this.gfx); }
    if (on(...EFEKTIT)) { for (const e of EFEKTIT) this.gfx[e] = AS[e]; this.post.setGfx(this.gfx); }
    if (on('jalki', 'nakyvyys')) this.quality = AS.jalki;
    if (on('fps')) this.fpsEl.classList.toggle('hidden', !AS.fps);
    if (on('vihjeet')) document.body.classList.toggle('ei-vihjeita', !AS.vihjeet);
    if (!this.world) return;
    const R = NAKYVYYS[AS.nakyvyys];
    if (on('jalki', 'nakyvyys')) {
      // Sumu tehdään jälkikäsittelyssä; tavallinen sumu vain ilman sitä. Korkealla laadulla myös vesi piirretään siellä (SSR).
      this.scene.fog = this.quality ? null : new THREE.Fog(this.sky.fogColor.getHex(), R * 12, R * 45);
      this.world.water.visible = !this.quality;
      if (this.world.viewRadius !== R) { this.world.viewRadius = R; this.world.lastCenter = null; }
    }
    if (on('ruoho')) { this.grass.radius = RUOHO[AS.ruoho]; this.grass.last = null; }
    if (on('varjot')) this.varjot();
  }

  hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; } }
  // Pelaajan paikka ei saa rikkoutua (ohje 646): rikkinäinen paikka tallentui tyhjänä, eikä peliin enää päässyt.
  // Palataan viimeiseen kelvolliseen paikkaan, ja tilanne jää talteen selaimeen (saraja-vika), jotta syy löytyy.
  vartioiPaikka() {
    const p = this.player, q = p.pos, v = p.vel, h = this.hyvaPaikka ||= new THREE.Vector3(), ok = Number.isFinite(q.x + q.y + q.z + v.x + v.y + v.z + p.facing);
    if (ok) { h.copy(q); this.hyvaSuunta = p.facing; return; }
    const tila = { x: q.x, y: q.y, z: q.z, v: [v.x, v.y, v.z].map(String), suunta: String(p.facing), hyva: h.toArray(), ase: p.heldItem, isku: p.swingKind, t: p.swingT, vaisto: !!p.dodge, uinti: !!p.swimming, nukke: !!p.rag, uni: this.uni?.vaihe, portaat: p.porras?.w, luola: !!this.world.caves.inside };
    if (Number.isFinite(h.x)) q.copy(h);
    v.set(0, 0, 0); if (!Number.isFinite(p.facing)) p.facing = this.hyvaSuunta || 0; if (!Number.isFinite(p.visY)) p.visY = q.y; p.porras = null; p.dodge = null;
    console.warn('Pelaajan paikka palautettiin', tila); try { localStorage.setItem('saraja-vika', JSON.stringify(tila, (k, x) => typeof x === 'number' && !Number.isFinite(x) ? String(x) : x)); } catch { /* ei tallennustilaa */ }
  }

  loadSave() {
    try { const d = JSON.parse(localStorage.getItem(SAVE_KEY)); return d && d.v === 1 ? d : null; } catch { return null; }
  }

  save() {
    if (!this.world) return;
    const p = this.player; this.vartioiPaikka();
    const data = {
      v: 1, gen: this.world.gen, seed: this.world.seed, pos: [p.pos.x, p.pos.y, p.pos.z], hp: p.hp, inv: this.inv.toJSON(), vasen: p.left || 0, puku: Object.values(p.puku || {}).filter(Boolean),
      removed: [...this.world.removed], vanhat: this.world.vanhat, aika: Math.round(this.world.aika), poimitut: [...this.world.poimitut].map(([id, q]) => [id, +q.x.toFixed(1), +q.z.toFixed(1), Math.round(q.t), ...(q.marja ? [1] : [])]), cracked: [...this.world.cracked], fires: this.campfires.list.map((f) => [f.x, f.z, f.y, Math.round(f.fuel)]),
      awake: this.world.seitas.filter((s) => s.awake).map((s) => s.god.id),
      t: this.sky.t, day: this.sky.day, respawn: this.respawn, won: this.won,
      buffs: (p.buffs || []).map((b) => [b.k, Math.round(b.t)]), markers: this.map?.markers || [], builds: this.builds?.toJSON() || [], koneet: this.builds?.koneet.toJSON(), kaato: this.kaato?.toJSON(),
      valve: [this.valvottaja?.valve || 0, this.valvottaja?.ohi || 0],
      maa: this.world.maasto.toJSON(), pellot: this.world.pellot.toJSON(), nuoli: this.nuoli, dev: this.dev?.tilat(), biomit: this.biomit?.toJSON(), aarnisoitto: this.biomit?.kuultu ? 1 : 0, ilmestykset: this.ilmestykset?.toJSON(), drops: this.drops?.toJSON() || [], stash: [...(this.maahiset?.stash || []), ...(this.maahiset?.list || []).flatMap((m) => m.loot || [])],
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch { /* tallennustila täynnä */ }
  }

  findSpawn(T) {
    for (let r = 0; r < 300; r += 4) {
      for (let a = 0; a < Math.PI * 2; a += 0.5) {
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        const h = T.height(x, z);
        if (h > 1.5 && h < 12 && T.normal(x, z).y > 0.9) return { x, z };
      }
    }
    return { x: 0, z: 0 };
  }

  setupWorld(seed, save) {
    if (this.world) this.world.dispose();
    if (this.grass) this.grass.dispose();
    this.scene = new THREE.Scene();
    this.sky = new Sky(this.scene);
    this.particles = new Particles(this.scene);
    this.gore = null;
    this.waterfx = new WaterFX(this.scene, this.particles, null);
    this.weather = new Weather(this.scene);
    this.sky.weather = this.weather.cur; this.ukkonen = new Ukkonen(this);
    this.debris = new Particles(this.scene, 500, 0.17); // tuulessa lentävät lehdet ja roskat
    this.world = new World(this.scene, seed, new Set(save?.removed || []), new Set(save?.cracked || []), save ? save.gen || 1 : GEN, save?.maa, save?.pellot);
    this.kaato = new Puunkaato(this);   // uusi jokaiselle maailmalle
    this.world.aika = save?.aika || 0; for (const [id, x, z, t, m] of save?.poimitut || []) this.world.poimitut.set(id, { x, z, t, it: null, marja: !!m });
    if (save && Array.isArray(save.vanhat)) this.world.vanhat = save.vanhat;
    else if (save) {   // ennen ohjetta 464 tehty tallennus: rakennusten ja nuotioiden ympäriltä puut eivät muutu
      const P = new Map(); for (const [x, z] of [...(save.builds || []).map((b) => [b[1], b[3]]), ...(save.fires || []), save.pos ? [save.pos[0], save.pos[2]] : [0, 0]]) P.set(Math.round(x / 6) + ',' + Math.round(z / 6), [Math.round(x), Math.round(z)]);
      this.world.vanhat = [...P.values()];
    }
    this.world.rakennettu = (x, z, r) => (this.builds?.near(x, z, r).length || 0) > 0 || this.campfires.list.some((f) => Math.hypot(f.x - x, f.z - z) < r);
    this.gore?.clear(); this.gore = new Gore(this.scene, this.world.ground);
    if (this.waterfx) this.waterfx.T = this.world.terrain;
    this.player = new Player(this.scene, this.world);
    this.grass = new Grass(this.scene, this.world);
    this.sovella();
    this.palo?.clear(); this.palo = new Palo(this);
    this.nylky?.stop(); this.nylky?.end(); this.nylky = new Nylky(this);
    this.hiisi = new HiisiManager(this.scene, this.world, this.particles, this.sfx);
    this.animals = new AnimalManager(this.scene, this.world);
    this.hares = new HareManager(this.scene, this.world);
    this.wolves = new WolfManager(this.scene, this.world, this.particles, this.sfx);
    this.birds = new SkyBirds(this.scene, this.world);
    this.wild = new WildBirds(this.scene, this.world, this.particles, this.sfx);
    this.lintuaanet = new LintuAanet(this.sfx);
    this.avaus = new Avaus(this); this.tutki = new Tutki(this);
    this.drops = new Drops(this.scene, this.world, this.particles); this.drops.load(save?.drops);
    this.maahiset = new Maahiset(this.scene, this.world, this.particles, this.sfx, this.drops, this.grass);
    this.maahiset.stash = (Array.isArray(save?.stash) ? save.stash : []).filter((s) => ITEMS[s[0]] && s[1] > 0);
    this.valvottaja = new Valvottaja(this.scene, this.world, this.particles, this.sfx);
    this.pyoveli = new Pyovelit(this.scene, this.world, this.particles, this.sfx);
    if (Array.isArray(save?.valve)) [this.valvottaja.valve, this.valvottaja.ohi] = save.valve;   // valvotut yöt
    this.uni ||= new Uni(this); this.uni.alku(save?.day ?? 1);
    this.plates = new Plates(this);
    this.arrows?.clear(); this.arrows = new Arrows(this.scene, this.world); this.nuoli = save?.nuoli === 'tulinuoli' ? 'tulinuoli' : 'puunuoli';
    this.map ||= new GameMap(this);
    this.map.load(save?.markers);
    this.minimap ||= new MiniMap(this, fxIcon);
    this.builds?.clear(); this.builds = new BuildSystem(this); this.builds.load(save?.builds); this.builds.koneet.load(save?.koneet); this.kaato.load(save?.kaato);
    this.ilmestykset = new Ilmestykset(this, save); this.biomit = new Biomit(this, save);
    this.campfires = new Campfires(this.scene, this.world, this.particles); this.silmat = new Silmat(this.scene); this.rasahdukset = new Rasahdukset(this); this.vilahdus = new Vilahdus(this);
    // Soihdun valo ja liekki ovat mukana alusta asti: valojen määrän muutos kesken pelin kääntäisi kaikki varjostimet uudelleen (ohje 479)
    if (!this.torchLight) this.torchLight = new THREE.PointLight(0xffa24a, 0, 20, 1.3);
    this.scene.add(this.torchLight);
    this.lammitys = { m: makeTorch(true), n: 4 }; this.lammitys.m.add((this.kaato ||= new Puunkaato(this)).lammitin()); this.lammitys.m.add(this.animals.lammitin()); this.lammitys.m.traverse((o) => { o.frustumCulled = false; }); this.lammitys.m.scale.setScalar(1e-4); this.scene.add(this.lammitys.m);
    this.kauko?.dispose(); this.kauko = new Kaukomaisema(this, this.world); this.valmistelu = new Valmistelu(this);
    this.campfires.grass = this.grass; this.grass.fires = this.campfires;
    this.inv = new Inventory();
    if (this.invOpen) this.toggleInventory(false);
    this.blessed = new Set();
    this.won = false;
    this.biome = 1;
    const T = this.world.terrain;
    const sp = this.findSpawn(T);
    this.spawnPoint = sp;
    this.respawn = { x: sp.x, z: sp.z };
    const p = this.player;
    p.pos.set(sp.x, T.height(sp.x, sp.z), sp.z);
    if (save) {
      const ehja = (...a) => a.every((x) => typeof x === 'number' && Number.isFinite(x));
      if (save.respawn && !ehja(save.respawn.x, save.respawn.z)) save.respawn = null;
      if (Array.isArray(save.pos) && ehja(...save.pos) && save.pos.length === 3) p.pos.set(...save.pos);
      else { const L = save.respawn || sp; p.pos.set(L.x, (L.y ?? T.height(L.x, L.z)) + 0.5, L.z); }   // paikka hävinnyt: laverin tai nuotion viereen, muuten alkuun
      this.inv.load(save.inv); p.left = this.inv.count(save.vasen) ? save.vasen : null; p.puku = luePuku(save.puku, this.inv);
      (save.fires || []).forEach(([x, z, y, fuel]) => this.campfires.add(x, z, y, fuel));
      for (const s of this.world.seitas) if ((save.awake || []).includes(s.god.id)) { this.world.awakenSeita(s); this.blessed.add(s.god.id); }
      this.sky.t = save.t ?? 0.3;
      this.sky.day = save.day ?? 1;
      if (save.respawn) this.respawn = save.respawn;
      this.won = !!save.won;
      if (this.won) this.sky.auroraBoost = 1;
    }
    this.applyBlessings();
    p.buffs = (Array.isArray(save?.buffs) ? save.buffs : []).filter((b) => FOODS[b[0]] && b[1] > 0).slice(0, FOOD_MAX).map(([k, t]) => ({ k, t }));
    this.updateFood(0);
    if (save) p.hp = clamp(save.hp ?? p.maxHp, 1, p.maxHp);
    p.facing = this.camYaw + Math.PI; (this.hyvaPaikka ||= new THREE.Vector3()).copy(p.pos);
    p.animate(0, 0, false);
    this.world.caves.prime(p.pos);
    this.world.preload(p.pos.x, p.pos.z, 2);
    this.saveTimer = 0; this.ukkoTimer = 8; this.songCd = 0;
    this.wasNight = this.sky.isNight;
    this.dev?.palautaTilat(save?.dev);
  }

  // cont = jatka tallennuksesta; siemen = uuden maailman siemen (numero tai teksti, tyhjä = satunnainen)
  start(cont, siemen = '') {
    this.sfx.init();
    if (!cont) {
      try { localStorage.removeItem(SAVE_KEY); } catch { /* ei tallennustilaa */ }
      const raw = siemen.trim();
      let seed = (Math.random() * 1e9) | 0;
      if (raw) { seed = /^-?\d+$/.test(raw) ? parseInt(raw, 10) | 0 : [...raw].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) | 0, 7); }
      this.setupWorld(seed, null);
    }
    if (this.touch) this.touch.enterFullscreen();
    // uusi maailma: alkuteksti -> latausnäyttö -> herääminen; vanha maailma: suoraan latausnäyttö
    this.state = 'intro';
    const wake = () => { this.state = 'play'; this.input.pressed.clear(); if (!this.touch && navigator.userActivation?.isActive !== false) this.input.requestLock(); };
    if (!cont) { this.ui.hideMenu(); this.playIntro(() => this.showLoading(false, wake)); }
    else this.showLoading(true, wake);
    this.ui.toast(cont ? `Tervetuloa takaisin. Päivä ${this.sky.day}.` : `Etsi viisi seitakiveä. (Siemen ${this.world.seed})`, 'myth');
    if (!cont) setTimeout(() => this.ui.toast('Kerää puuta ja kiveä. Tee vasara ja rakenna nuotio ennen yötä.'), 1500);
    this.welcomeT = 0;   // Tervetuloa-saavutus, kun on herätty ja peliä on pyörinyt 1,5 s (ei latauksen aikana, ohje 653)
    this.save();
  }

  // Alkuvideo uuden maailman alussa (maailma latautuu taustalla). Hiiren vasen, napautus tai Esc ohittaa.
  // Lopussa video häivytetään mustaan, hetki pimeyttä, ja maailma häivyttyy esiin kuin heräämisenä.
  playIntro(done) {
    const ov = document.getElementById('introvid'), v = ov.querySelector('video'), hint = ov.querySelector('.skip');
    this.introUrl ||= URL.createObjectURL(new Blob([introMp4], { type: 'video/mp4' }));
    hint.textContent = this.touch ? 'Ohita napauttamalla' : 'Ohita: hiiren vasen tai Esc';
    ov.classList.remove('hidden', 'out', 'hint'); v.style.opacity = '0';
    this.introCover = true;
    let over = false;
    const timers = [];
    const finish = () => {
      if (over) return; over = true;
      removeEventListener('pointerdown', onPtr, true); removeEventListener('keydown', onKey, true);
      v.style.opacity = '0'; ov.classList.remove('hint');
      timers.forEach(clearTimeout);
      setTimeout(() => {   // 1,4 s häivytys + hetki pimeyttä, sitten latausnäyttö pimeän päälle
        v.pause(); done();
        setTimeout(() => { ov.classList.add('hidden'); v.removeAttribute('src'); v.load(); }, 1200);
      }, 2000);
    };
    const onPtr = (e) => { if (e.button === 0) { e.preventDefault(); e.stopPropagation(); finish(); } };
    const onKey = (e) => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); } };
    addEventListener('pointerdown', onPtr, true); addEventListener('keydown', onKey, true);
    v.onended = finish;
    v.src = this.introUrl; v.currentTime = 0;
    const p = v.play();
    if (p && p.catch) p.catch(finish);
    timers.push(setTimeout(() => { v.style.opacity = '1'; }, 300), setTimeout(() => ov.classList.add('hint'), 2500), setTimeout(() => ov.classList.remove('hint'), 9000));
  }

  // Latausnäyttö: maailma rakentuu ja piirtyy sen alla (lohkot, varjostimet). Kun lähilohkot ovat valmiina ja vinkki
  // on ehditty lukea, näkymä himmenee pimeäksi, hetki pimeyttä, ja maailma häivyttyy esiin.
  showLoading(fromMenu, done) {
    const el = document.getElementById('loadscr'), tipEl = el.querySelector('.lstip');
    if (!this.lsInit) {
      this.lsInit = true;
      el.querySelector('.lsbg').style.backgroundImage = `url(${latausKuva})`;
      vaakunaKuvat().then((K) => { const c = el.querySelector('.lsspin'); let i = 0; piirraVaakuna(c, K, 0); setInterval(() => piirraVaakuna(c, K, ++i), VAAKUNA_TAHTI * 1000); });
    }
    const lg = el.querySelector('.lslogo'); lg.innerHTML = ''; lg.append(makeLogo(0.62, 3.2));
    const tips = LOAD_TIPS.slice().sort(() => Math.random() - 0.5);
    let ti = 0;
    const showTip = () => { tipEl.innerHTML = '<b>Vinkki</b>'; tipEl.append(tayta(tips[ti++ % tips.length])); };
    showTip();
    const tipTimer = setInterval(() => { tipEl.classList.add('fade'); setTimeout(() => { showTip(); tipEl.classList.remove('fade'); }, 700); }, 6500);
    el.classList.remove('out', 'dark'); void el.offsetWidth; el.classList.add('on');
    this.introCover = true;
    const t0 = performance.now();
    setTimeout(() => {   // latausnäyttö on peittävä: valikko pois ja maailma piirtyy taustalla
      if (fromMenu) this.ui.hideMenu();
      this.introCover = false;
      const poll = setInterval(() => {
        const el2 = performance.now() - t0, ready = !this.world.busy && this.valmistelu.valmis && this.kauko.valmis;
        if (!((ready && el2 > (fromMenu ? 3800 : 4500)) || el2 > 40000)) return;
        clearInterval(poll);
        el.classList.add('dark');                                   // logo ja kuva himmenevät pimeään
        setTimeout(() => {
          clearInterval(tipTimer);
          done();
          el.classList.add('out'); el.classList.remove('on');        // pimeys väistyy: herääminen
        }, 1200 + 1100);
      }, 200);
    }, 950);
  }

  resume() {
    this.paused = false;
    this.ui.showPause(false);
    if (!this.input.noLock) this.input.requestLock();
  }
  // Tauolta päävalikkoon: peli tallentuu, ja maailma jää muistiin odottamaan. Valikossa aika ei kulu.
  valikkoon() {
    this.save(); this.state = 'menu'; this.paused = false; this.bootFrames = -1;
    this.ui.showPause(false); this.ui.showMenu();
  }

  // Onko jokin pelin käyttöliittymä auki (reppu; tulevat arkku, työpöytä yms. lisäävät itsensä openUis-joukkoon).
  // Silloin maailman äänet sumenevat.
  isUiOpen() { return this.invOpen || this.openUis.size > 0; }

  // inventaario auki/kiinni (Tab). Työpöydällä osoitin vapautetaan; peli ei pysähdy.
  // Kartta (M)
  toggleMap(v) {
    const open = v ?? !this.mapOpen;
    if (open && (this.state !== 'play' || this.paused || this.invOpen || this.buildOpen)) return;
    if (open !== this.mapOpen) this.sfx.kartta(open);
    this.mapOpen = open;
    this.map.show(open);
    document.body.classList.toggle('inv-open', open);
    if (open) { if (document.pointerLockElement) document.exitPointerLock(); }
    else { this.save(); if (this.state === 'play' && !this.paused && !this.input.noLock) this.input.requestLock(); }
  }

  // Rakennusvalikko: vasara valittuna pikavalikossa ja hiiren vasen (tai B-näppäin vasara kädessä)
  toggleBuild(v) {
    const open = v ?? !this.buildOpen;
    if (open && (this.state !== 'play' || this.paused || this.invOpen)) return;
    this.buildUI ||= new BuildUI(this);
    if (open !== this.buildOpen) this.sfx.uiSound(open ? 'reppuAuki' : 'reppuKiinni', (open ? MENU_VOL.bagOpen : MENU_VOL.bagClose) * 0.6);
    this.buildOpen = open; if (!open) this.tutki.sulje();
    this.buildUI.show(open);
    document.body.classList.toggle('inv-open', open);
    document.body.classList.toggle('bld-open', open);
    if (open) { if (document.pointerLockElement) document.exitPointerLock(); }
    else if (this.state === 'play' && !this.paused && !this.input.noLock) this.input.requestLock();
  }

  // Kirstu aukeaa repun yhteyteen (valmistuspaneelin paikalle); repun sulkeminen sulkee kirstun
  openChest(b) {
    if (this.state !== 'play' || this.paused) return;
    this.ui.invui.setChest(b); this.ui.invui.page = 0;
    if (!this.invOpen) this.toggleInventory(true); else this.ui.invui.setPage(0);
  }
  // Työpöytä: repun valmistuspaneelissa näkyvät myös vaativammat reseptit
  openBench(b) {
    if (this.state !== 'play' || this.paused) return;
    this.ui.invui.setBench(b); this.ui.invui.page = 0;
    if (!this.invOpen) this.toggleInventory(true); else this.ui.invui.setPage(0);
  }
  toggleInventory(v) {
    const open = v ?? !this.invOpen;
    if (open && (this.state !== 'play' || this.paused)) return;
    const arkku = !!this.ui.invui.chest;   // arkun kannella on oma ääni repun äänen tilalla
    if (!open && arkku) { this.ui.invui.setChest(null); this.save(); }
    if (open !== this.invOpen && arkku) this.sfx.arkku(open);
    else if (open !== this.invOpen) this.sfx.uiSound(open ? 'reppuAuki' : 'reppuKiinni', open ? MENU_VOL.bagOpen : MENU_VOL.bagClose);
    if (!open) this.ui.invui.setBench(null);
    this.invOpen = open; if (!open) this.tutki.sulje();
    this.ui.invui.show(open);
    document.body.classList.toggle('inv-open', open);
    if (open) { if (document.pointerLockElement) document.exitPointerLock(); }
    else if (this.state === 'play' && !this.paused && !this.input.noLock) this.input.requestLock();
  }

  // Inventaarion näkymä: maailma himmennetään WebGL:ssä (taustahehku hahmon takana ja varjo jalkoihin), ja
  // pelaajan oma malli piirretään keskelle omalla kameralla ja valoilla (kerros 5) himmennyksen päälle.
  renderPreview(koe) {   // koe = pieni ruutu, jolla varjostimet valmistellaan latauksessa
    const iu = this.ui.invui, m = this.player?.model;
    const R = this.renderer, cr = R.domElement.getBoundingClientRect();
    const pv = this.pv ||= (() => {
      const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 30);
      cam.layers.set(5);
      const rig = new THREE.Group();
      const key = new THREE.DirectionalLight(0xffd8b0, 4.6), fill = new THREE.DirectionalLight(0x9fb2cc, 1.4), rim = new THREE.DirectionalLight(0xffb070, 4.0);
      const hemi = new THREE.HemisphereLight(0xd0d4d8, 0x4a3626, 1.6);
      key.position.set(-2.4, 3.2, 2.6); fill.position.set(3, 1.2, 2); rim.position.set(1.8, 2.2, -3.5);
      for (const l of [key, fill, rim, hemi]) { l.layers.set(5); rig.add(l); if (l.target) rig.add(l.target); }
      const dim = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
        uniforms: { rect: { value: new THREE.Vector4() }, res: { value: new THREE.Vector2() }, show: { value: 1 } },
        vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `uniform vec4 rect; uniform vec2 res; uniform float show;
          void main(){
            vec2 p = gl_FragCoord.xy / res;
            float a = mix(0.42, 0.34 * smoothstep(0.17, 0.36, abs(p.x - 0.5)) + 0.55 * smoothstep(0.80, 1.0, p.y), show) + 0.42 * smoothstep(0.075, 0.03, p.y);   // hahmon kohdalla peli näkyy sellaisenaan
            vec3 col = vec3(0.031, 0.031, 0.035);
            vec2 c = vec2((rect.x + rect.z) * 0.5, mix(rect.y, rect.w, 0.58));
            vec2 f = (p - vec2(c.x, rect.y + (rect.w - rect.y) * 0.03)) * vec2(res.x / res.y * 5.0, 22.0);
            a += 0.5 * exp(-dot(f, f)) * show;                            // varjo jalkoihin
            gl_FragColor = vec4(col, clamp(a, 0.0, 0.94));
          }`,
      }));
      const dimScene = new THREE.Scene(); dimScene.add(dim);
      return { cam, rig, dim, dimScene, ortho: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), col: new THREE.Color() };
    })();
    const r = koe ? { left: cr.left, right: cr.left + 16, width: 16, top: cr.bottom - 24, bottom: cr.bottom, height: 24 } : iu.holeRect();
    const ac = R.autoClear;
    R.setRenderTarget(null); R.autoClear = false;
    const U = pv.dim.material.uniforms;
    U.res.value.set(cr.width * R.getPixelRatio(), cr.height * R.getPixelRatio());
    if (r) U.rect.value.set((r.left - cr.left) / cr.width, (cr.bottom - r.bottom) / cr.height, (r.right - cr.left) / cr.width, (cr.bottom - r.top) / cr.height);
    U.show.value = r ? 1 : 0;
    R.render(pv.dimScene, pv.ortho);
    if (r && m && r.width > 4) {
      if (pv.rig.parent !== this.scene) this.scene.add(pv.rig);
      m.root.traverse((o) => o.layers.enable(5));
      const p = this.player, yaw = p.facing + iu.rot;
      const tx = p.pos.x, ty = m.root.position.y + 0.98, tz = p.pos.z, d = 5.6;
      pv.rig.position.set(tx, ty, tz); pv.rig.rotation.y = yaw; pv.rig.updateMatrixWorld(true);
      pv.cam.position.set(tx + Math.sin(yaw) * d, ty + 0.3, tz + Math.cos(yaw) * d);
      const yli = r.top - cr.top;   // kuva jatkuu ruudun yläreunaan, jotta soihdun liekki ja pitkä ase eivät katkea
      pv.cam.aspect = r.width / r.height; pv.cam.setViewOffset(r.width, r.height, 0, -yli, r.width, r.height + yli);
      pv.cam.lookAt(tx, ty - 0.02, tz);
      const x = r.left - cr.left, y = cr.bottom - r.bottom, fog = this.scene.fog;
      this.scene.fog = null;
      R.setScissorTest(true); R.setScissor(x, y, r.width, r.height + yli); R.setViewport(x, y, r.width, r.height + yli);
      R.clear(false, true, false);
      R.render(this.scene, pv.cam);
      R.setScissorTest(false); R.setViewport(0, 0, cr.width, cr.height);
      this.scene.fog = fog;
    }
    R.autoClear = ac;
  }

  onLockChange(locked) {
    if (!locked && (this.invOpen || this.mapOpen || this.buildOpen)) return;   // reppu, kartta tai rakennusvalikko avattiin: ei taukoa
    if (!locked && this.dev && this.dev.open) return; // työkalut auki: ei taukoa
    if (!locked && this.state === 'play' && !this.input.noLock) { this.paused = true; if (!this.ui.voitto) this.ui.showPause(true); this.save(); }
    if (locked) { this.paused = false; this.ui.showPause(false); }
  }

  // Susien ja hiisien silmät kiiluvat pimeässä (silmat.js, ohje 626)
  petojenSilmat(dt) {
    const S = this.silmat, c = this.camera, yo = this.sky.night ** 2; S.alku();
    for (const w of this.wolves.list) if (!w.dead) S.lisaa(w, dt, [1, 0.66, 0.1], 1.5 * yo, 0.022, c);
    for (const h of this.hiisi.list) if (!h.dead) S.lisaa(h, dt, [1, 0.36, 0.03], 1.7 * Math.max(yo, this.sky.deep * 0.5), 0.03, c);
    S.loppu();
  }

  // ---------- Tuuli ----------
  // Perustuuli + satunnaiset puuskat (illalla ja yöllä useammin ja voimakkaampina). Ohjaa puiden ja ruohon
  // taipumaa (windState), tuulessa lentäviä roskia ja metsän huminaa.
  updateWind(dt) {
    const W = this.windCtl ||= { angle: Math.random() * 6.28, env: 0, phase: 'idle', t: 8, peak: 0, strength: 0.1, debris: 0 };
    const nightish = Math.max(this.sky.night, 1 - Math.min(1, Math.abs(this.sky.sunDir.y) / 0.3));
    W.angle += Math.sin(this.sky.elapsed * 0.05) * dt * 0.03;
    W.t -= dt;
    if (W.phase === 'idle' && W.t <= 0) {
      W.phase = 'rise'; W.t = 3 + Math.random() * 2;
      W.peak = Math.min(1, (0.45 + Math.random() * 0.4) * (0.75 + nightish * 0.4) * (this.weather ? this.weather.cur.gust : 1));
      W.angle += (Math.random() - 0.5) * 0.8;
    } else if (W.phase === 'rise') {
      W.env = Math.min(1, W.env + dt / 3.5);
      if (W.t <= 0) { W.phase = 'hold'; W.t = 4 + Math.random() * 7; }
    } else if (W.phase === 'hold') {
      if (W.t <= 0) W.phase = 'fall';
    } else if (W.phase === 'fall') {
      W.env = Math.max(0, W.env - dt / 5);
      if (W.env <= 0) { W.phase = 'idle'; W.t = ((nightish > 0.5 ? 10 : 22) + Math.random() * (nightish > 0.5 ? 20 : 40)) / (this.weather ? this.weather.cur.gust : 1); }
    }
    const ease = W.env * W.env * (3 - 2 * W.env);
    const base = 0.03 + nightish * 0.05;
    W.strength = Math.min(1, base + (this.weather ? this.weather.cur.wind : 0) + ease * W.peak);
    if (this.dev && this.dev.windOverride !== null) W.strength = this.dev.windOverride;
    const dx = Math.cos(W.angle), dz = Math.sin(W.angle);
    windState.value.set(dx, dz, W.strength, 0);

    // Tuulessa lentävät hiukkaset vain metsässä (määrä metsän tiheyden mukaan):
    //  - pieni pöly/siitepöly: yleisempää, jo kevyessä tuulessa
    //  - kunnon roskat (lehdet, neulaset, kaarna): harvoin, vain kovissa puuskissa
    const forest = Math.max(this.sky.forest, (this.weather?.cur.synk || 0) * 0.8 * (1 - (this.sky.cave || 0)));   // ukonilmalla roskaa lentää avomaallakin
    if (this.state === 'play' && forest > 0.15) {
      const misty = this.biome === BIOME.AARNI || this.biome === BIOME.SUO;   // vaalea pöly vain aarnimetsässä ja suolla
      W.dust = misty ? (W.dust || 0) + dt * Math.max(0, W.strength - 0.12) * 10 * forest : 0;
      W.debris += dt * Math.max(0, W.strength - 0.45) * (14 + 26 * (this.weather?.cur.synk || 0)) * forest;
      const c = this.camera.position, T = this.world.terrain;
      const spawn = (sys, color, size) => {
        const side = (Math.random() - 0.5) * 30, back = 4 + Math.random() * 22;
        const x = c.x - dx * back - dz * side, z = c.z - dz * back + dx * side;
        const y = T.height(x, z) + 0.3 + Math.random() * 6;
        const sp = (3 + W.strength * 8) * size;
        sys.emit(x, y, z, 1, color, { speed: 0.5, up: 0.4, grav: size > 0.9 ? -0.35 : -0.05, life: 4 + Math.random() * 3, spread: 0.5, vel: [dx * sp, 0.3, dz * sp] });
      };
      // hiukkasmateriaali ei reagoi valoon -> väri ympäristön valon mukaan, ettei yöllä hehku valkoisena
      const light = (0.07 + 0.93 * (1 - this.sky.night)) * (1 - this.sky.deep * 0.45);
      const dustCols = [0xd8d0b0, 0xc8c098, 0xe0d8c0];
      while (W.dust >= 1) { W.dust -= 1; spawn(this.particles, new THREE.Color(dustCols[(Math.random() * 3) | 0]).multiplyScalar(light), 0.8); }
      const cols = [0xb08a3a, 0x8a6a30, 0x6f8a3a, 0xc4a24a, 0x5a4630];
      while (W.debris >= 1) { W.debris -= 1; spawn(this.debris, new THREE.Color(cols[(Math.random() * cols.length) | 0]).multiplyScalar(light), 1); }
    }
    // Humina: hiljainen pohja, metsässä voimakkaampi (aarnimetsässä eniten), puuskassa hieman lisää
    const hush = (1 - 0.2 * this.hiisi.dread) * (0.3 + 0.7 * (this.sfx.hilj ?? 1));   // tuuli jää taustalle myös hiiden lähellä (ohje 628)
    const my = this.sky.myrskyYo || 0;   // myrsky-yönä tuuli ujeltaa kovempaa (ohje 649)
    this.sfx.setWind((0.03 + this.sky.forest * 0.1 + this.sky.deep * 0.12 + W.strength * 0.1) * hush * (1 - 0.35 * this.sky.night * (1 - my)) + 0.05 * my * hush, W.strength * hush * (1 + 0.6 * my));
  }

  forceGust() {
    const W = this.windCtl;
    if (!W) return;
    W.phase = 'rise'; W.t = 3; W.peak = 0.9; W.angle += (Math.random() - 0.5) * 0.8;
  }

  applyBlessings() {
    const p = this.player;
    p.blessHp = this.blessed.has('mielikki') ? 30 : 0;
    p.blessSt = 0;
    this.updateFood(0);
    this.ui.blessings(GODS.filter((g) => this.blessed.has(g.id)));
  }

  // ---------- Toiminnot ----------
  // Oliko tyhjä isku huti? Ei, jos edessä on juuri kaadettu ruho tai jos työkalulla tai nyrkillä huidotaan eikä ketään ole lähellä
  // (puun kaatuessa viimeinen isku menee usein tyhjään).
  missed(fist, W, reach, fx, fz) {
    const p = this.player.pos; let near = false;
    for (const M of [this.hiisi, this.animals, this.hares, this.wolves, this.maahiset, this.valvottaja, this.pyoveli, this.wild]) for (const o of M.list) {
      const dx = o.pos.x - p.x, dz = o.pos.z - p.z, d = Math.hypot(dx, dz);
      if (o.dead) { if (d < reach + 0.8 && (dx * fx + dz * fz) / Math.max(d, 0.01) > 0) return false; } else if (d < 10) near = true;
    }
    return near || !(fist || W.axe || W.pry || W.dig);
  }

  // Palauttaa 'osuma' (elävä kohde), 'huti' (horjahdus, player.js) tai ei mitään (puu, kivi, ruho: sarja ei jatku eikä horjahda)
  // other: ase, joka ei ole pikavalikossa valittuna (kilven työntö)
  resolveSwing(fist = false, other = null) {   // nyrkin osumat soivat omilla äänillään (audio.js lyonti)
    if (!fist && !other && this.player.maakohde) { const k = this.player.maakohde; this.player.maakohde = null; this.lapio.tee(k); return; }
    this.sfx.nyrkki = fist;
    try { return this.swingHits(fist, other); } finally { this.sfx.nyrkki = false; }
  }
  swingHits(fist, other) {
    const p = this.player, wpn = other || this.ui.selectedItem(), push = WEAPONS[wpn]?.push || 1;
    const lit = !fist && wpn === 'soihtu', fire = (kind, o) => { if (lit) this.palo.ignite(kind, o, p.pos); };   // palava soihtu sytyttää (palo.js)
    const W = (fist ? null : WEAPONS[wpn]) || WEAPONS._nyrkki, reach = W.reach;
    // vahinko = aseen vahinko + valtti, jos sen ehto täyttyy (valtti.js); valtin osuma näkyy keltaisena lukuna
    const lyo = (kind, o, d, fn, extra = 0) => { const v = fist ? 0 : valtti(wpn, kind, o, p, d); osuma.valtti = v > 0; osuma.paino = this.sfx.paino = W.paino || 10; osuma.horjui = osuma.heikko = false; this.sfx.koko = LYONTI_KOKO[kind] || 1; let heikko = false; try { fn(W.dmg + v + extra); } finally { heikko = p.heikkoOsuma = osuma.heikko; osuma.valtti = osuma.heikko = false; osuma.paino = 0; this.sfx.paino = 0; }
      this.tuntuma.osui((W.paino || 10) * (heikko ? 0.6 : 1), kind, fist ? (p.punch?.side ? 1 : -1) : p.swingTorch ? [1, -1, 0][p.torchN] : 0, osuma.horjui || o.dead || o.hp <= 0); fire(kind, o); };
    const fx = Math.sin(p.facing), fz = Math.cos(p.facing);
    let hitAny = false;
    const wall = (o, h) => Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) < 5 && this.builds?.wallBetween(p.pos, o.pos, 1.25, h);   // seinän läpi ei lyödä
    // tähtäysavun kohde ensin, jos se on ulottuvilla; muuten lajit käydään läpi järjestyksessä
    const M = p.maali?.o, mx = M ? M.pos.x - p.pos.x : 0, mz = M ? M.pos.z - p.pos.z : 0, ml = Math.hypot(mx, mz) || 1;
    const eka = M && !M.dead && ml - (M.S?.r ? M.S.r * (M.s || 1) : 0) < reach - 0.05 && (mx * fx + mz * fz) / ml > 0.4 && !wall(M, 1);
    const et = (l) => !eka ? l : !l.includes(M) ? [] : l === this.hiisi.list ? l : [M];   // hiisiä voi osua useampaan yhdellä iskulla
    for (const h of et(this.hiisi.list)) {
      if (h.dead) continue;
      if (wall(h, 1.2)) continue;
      const dx = h.pos.x - p.pos.x, dz = h.pos.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d < reach + (wpn === 'kivipuukko' ? 0.4 : 0.3) && (dx * fx + dz * fz) / Math.max(d, 0.01) > 0.35) {
        lyo('hiisi', h, d, (n) => this.hiisi.damage(h, n, fx * push, fz * push), this.blessed.has('ukko') ? (fist ? 5 : 10) : 0);
        if (h.dead) this.ui.toast('Hiisi hajosi savuksi.', 'good');
        hitAny = true;
      }
    }
    if (hitAny) return 'osuma';
    // metsästys: lyönti tai keihäs eläimeen tai jänikseen edessä
    for (const a of et(this.animals.list)) {
      if (a.dead) continue;
      if (wall(a, 1)) continue;
      const dx = a.pos.x - p.pos.x, dz = a.pos.z - p.pos.z, d = Math.hypot(dx, dz) - a.S.r * a.s;
      if (d < reach && (dx * fx + dz * fz) / Math.max(Math.hypot(dx, dz), 0.01) > 0.3) { lyo('animal', a, d, (n) => this.animals.damage(a, n, p.pos.x, p.pos.z, this)); return 'osuma'; }
    }
    for (const h of et(this.hares.list)) {
      if (h.dead) continue;
      if (wall(h, 0.4)) continue;
      const dx = h.pos.x - p.pos.x, dz = h.pos.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d < reach && (dx * fx + dz * fz) / Math.max(d, 0.01) > 0.3) { lyo('hare', h, d, (n) => this.hares.damage(h, n, p.pos.x, p.pos.z, this)); return 'osuma'; }
    }
    for (const w of et(this.wolves.list)) {
      if (w.dead) continue;
      if (wall(w, 0.7)) continue;
      const dx = w.pos.x - p.pos.x, dz = w.pos.z - p.pos.z, d = Math.hypot(dx, dz) - 0.35;
      if (d < reach && (dx * fx + dz * fz) / Math.max(Math.hypot(dx, dz), 0.01) > 0.3) { lyo('wolf', w, d, (n) => this.wolves.damage(w, n, fx * push, fz * push, this)); return 'osuma'; }
    }
    for (const m of et(this.maahiset.list)) {
      if (m.dead || m.st === 'dive') continue;
      if (wall(m, 0.6)) continue;
      const dx = m.pos.x - p.pos.x, dz = m.pos.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d < reach && (dx * fx + dz * fz) / Math.max(d, 0.01) > 0.35) { lyo('maahinen', m, d, (n) => this.maahiset.damage(m, Math.min(30, n), fx * push, fz * push, this)); return 'osuma'; }
    }
    for (const o of et(this.valvottaja.list)) {
      if (o.dead || o.pos.y > p.pos.y + 2.2 || wall(o, 1.2)) continue;
      const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d < reach + 0.3 && (dx * fx + dz * fz) / Math.max(d, 0.01) > 0.35) { lyo('valvottaja', o, d, (n) => this.valvottaja.damage(o, n, fx * push, fz * push, this)); return 'osuma'; }
    }
    for (const o of et(this.pyoveli.list)) {
      if (o.dead || wall(o, 1.2)) continue;
      const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d < reach + 0.3 && (dx * fx + dz * fz) / Math.max(d, 0.01) > 0.35) { lyo('pyoveli', o, d, (n) => this.pyoveli.damage(o, n, fx * push, fz * push, this)); return 'osuma'; }
    }
    for (const b of this.wild.list) {
      if (b.dead || b.pos.y > p.pos.y + 2.6) continue;
      const dx = b.pos.x - p.pos.x, dz = b.pos.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d < reach && (dx * fx + dz * fz) / Math.max(d, 0.01) > 0.55) { lyo('bird', b, d, (n) => this.wild.damage(b, n, p.pos.x, p.pos.z, this)); return 'osuma'; }
    }
    const best = this.swingItem(fx, fz);
    if (!best && W.dig && p.onGround) {   // lapio ja kuokka iskeytyvät maahan
      const q = [p.pos.x + fx * 0.95, p.pos.z + fz * 0.95], y = this.world.terrain.height(q[0], q[1]);
      if (Math.abs(y - p.pos.y) < 0.7) { this.sfx.stone(); this.particles.emit(q[0], y + 0.08, q[1], 7, 0x5a4632, { speed: 1.6, up: 2.2 }); }
    }
    if (!best) return this.missed(fist, W, reach, fx, fz) ? 'huti' : undefined;
    const def = TYPES[best.type];
    const cell = fist ? null : this.inv.slots[this.ui.sel], tool = cell?.k === wpn ? cell : null;   // terä kuluu vain työssä, ei taistelussa
    if (def.vein) { this.hitVein(best, W, tool); return; }
    if (W.axe && (best.tier ?? def.tier ?? 1) > (this.dev?.axe2 ? 2 : W.tier || 1)) {   // järeä tai kova puu: kivikauden terä kimpoaa
      this.sfx.stone(); this.particles.emit(best.x, Math.max(best.y, p.pos.y) + 1, best.z, 5, 0xd8d0b8, { speed: 2, up: 2 });
      if (!(this.hardT > performance.now())) { this.hardT = performance.now() + 4000; this.ui.toast(`${def.tier >= 2 && ['honka', 'kelo', 'konkelo'].includes(best.type) ? 'Liian kova' : 'Liian iso'} puu kivikirveelle. Tarvitset paremman kirveen.`, 'bad'); }
      return;
    }
    // kirves kaataa puuta, vasara louhii kiveä; nyrkki ja muut välineet kaatavat vain pehmeät taimet ja suopuut,
    // isoon puuhun ne tekevät naarmun (WEAPONS.tree). Puu ei toivu iskuista.
    const now = performance.now();
    const maassa = best.type === 'runko' || best.type === 'kaatokanto', pehmea = def.soft || best.soft, tehoN = def.rock ? (W.pry ? teho(tool, W.mine, best, def) : W.mine) : (W.axe || pehmea) ? teho(tool, W.chop, best, def) : (W.tree ?? 0.02);
    if (!maassa) best.hp -= tehoN;
    if ((def.rock ? W.pry : W.axe) && !maassa) this.wear(tool);
    // lovi syntyy siihen, mihin terä osuu (puunkaato.js)
    let kohta = null; if ((W.axe || pehmea) && (maassa || (kaatuu(best.type) && best.hp > 0))) kohta = this.kaato.isku(best, tehoN, p.pos);
    if (!def.rock && !W.axe && !pehmea && !(this.fistT > now)) { this.fistT = now + 6000; this.ui.toast(`${WEAPONS[wpn] ? 'Tällä työkalulla' : 'Nyrkein'} ei isoa puuta kaadeta. Tarvitset kirveen; taimia ja suopuita saa ilmankin.`); }
    const hy = Math.max(best.y, p.pos.y) + 1;
    if (!def.rock) { this.sfx.chop(); this.particles.emit(kohta?.x ?? best.x, kohta?.y ?? hy, kohta?.z ?? best.z, 8, 0xc9a26b, { speed: 3, up: 3 }); }
    else { this.sfx.stone(); this.particles.emit(best.x, hy - 0.4, best.z, 8, 0x8a8a86, { speed: 3, up: 3 }); }
    if (best.hp <= 0 && !maassa) {
      const kaato = kaatuu(best.type); if (!kaato) this.world.removeItem(best);
      const roll = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
      const [k, n, nMax] = def.drop, tier = this.dev?.axe2 && W.axe ? 2 : W.tier || 1;
      const got = { [k]: nMax == null ? n + (Math.random() < 0.5 ? 1 : 0) : roll(n, nMax) };
      for (const [xk, lo, hi, ch, t0 = 0, t1 = 9] of def.extra || []) if (tier >= t0 && tier <= t1 && Math.random() < ch) got[xk] = (got[xk] || 0) + roll(lo, hi);
      if (best.small) for (const gk in got) got[gk] = Math.max(1, Math.round(got[gk] * 0.35));   // nuori puu: vähemmän puuta
      const saa = (k, n) => { if (kaato) got[k] = (got[k] || 0) + n; else this.gain(k, n); }; if (!kaato) for (const [gk, gn] of Object.entries(got)) this.gain(gk, gn);
      // koivusta tuohta, havupuusta joskus pihkaa
      if (def.birch) saa('tuohi', 1 + (Math.random() < 0.5 ? 1 : 0));
      else if (def.tree && ['kuusi', 'manty', 'honka', 'aarnikuusi', 'suomanty'].includes(best.type) && Math.random() < 0.55) saa('pihka', 1);
      if (kaato) { this.kaato.kaada(best, got, W); return; }
      if (best.type === 'taimi') { this.kaato.unohda(best); this.particles.emit(best.x, best.y + 0.9, best.z, 26, 0x24452a, { speed: 2.4, up: 1.6, spread: 0.9, life: 0.9, grav: -5 }); this.particles.emit(best.x, best.y + 0.3, best.z, 6, 0xc9a26b, { speed: 2, up: 2 }); return; }   // taimi katoaa kaatumatta (ohje 509)
      if (def.tree) {
        this.sfx.fell();
        this.particles.emit(best.x, best.y + 4, best.z, 40, TYPES[best.type]?.birch ? 0x74a03c : 0x24452a, { speed: 3, up: 2, spread: 3, life: 1.4, grav: -4 });
      } else {
        this.particles.emit(best.x, best.y + 0.5, best.z, 25, 0x77756f, { speed: 4, up: 4, spread: 1 });
      }
    }
  }

  // ---------- Kvartsi: suoni -> tulenteko -> sarvikuokka ----------
  // Suoni kuumenee, kun nuotio palaa sen vieressä (VEIN_HEAT s). Kuumaan kallioon kaadettu vesi halkaisee sen
  // (tallessa world.cracked), ja haljennut kvartsi väännetään irti sarvihakulla. Kivityökalu ja nyrkki kimpoavat.
  veinState(v) {
    if (this.world.cracked.has(v.id)) return 'cracked';
    const h = this.world.veinHeat.get(v.id) || 0;
    return h >= VEIN_HEAT ? 'hot' : h > 0.5 && this.veinFire(v) ? 'heating' : 'cold';
  }
  veinFire(v) { return this.campfires.lit.some((f) => Math.hypot(f.x - v.x, f.z - v.z) < 3.4); }
  veinPos(v, out = 0.12) { return [v.x + (v.nx || 0) * out, v.y, v.z + (v.nz || 0) * out]; }

  hitVein(v, W, tool = null) {
    const now = performance.now(), [x, y, z] = this.veinPos(v), st = this.veinState(v);
    this.sfx.stone();
    if (st !== 'cracked' || !W.pry) {
      this.particles.emit(x, y, z, 6, 0xfff6e0, { speed: 2.5, up: 2, life: 0.35, glow: 0.6 });   // kipinät: terä kimpoaa
      if (!(this.veinT > now)) {
        this.veinT = now + 5000;
        this.ui.toast(st === 'cracked' ? 'Tarvitset sarvihakun. Sellaisen saa tehtyä työpöydällä.'
          : st === 'hot' ? tayta('Kallio on kuuma. Kaada siihen vettä ({kayta}).')
          : 'Liian kovaa. Rakenna nuotio viereen ja kaada kuumaan kallioon vettä.', st === 'cracked' || st === 'hot' ? '' : 'bad');
      }
      return;
    }
    v.hp -= teho(tool, W.mine || 1, v, {}); this.wear(tool);
    this.particles.emit(x, y, z, 10, 0xeeeeea, { speed: 3, up: 3, life: 0.6 });
    if (v.hp > 0) return;
    this.world.removeItem(v);
    this.world.cracked.delete(v.id);
    this.particles.emit(x, y, z, 30, 0xf2f2ee, { speed: 4, up: 4, spread: 1 });
    this.sfx.fell();
    this.gain('kvartsi', 2 + (Math.random() < 0.5 ? 1 : 0));
    this.gain('kivi', 1);
    this.ach.unlock('kvartsi');
    this.save();
  }

  douseVein(v) {
    const [x, y, z] = this.veinPos(v, 0.25);
    this.inv.setFill('tuohiastia', 'vesi', null); this.ui.inv(this.inv);
    this.world.cracked.add(v.id); this.world.veinHeat.delete(v.id);
    v.mesh.setColorAt(v.index, CRACKED); v.mesh.instanceColor.needsUpdate = true;
    this.sfx.pour(); this.sfx.hiss(); this.sfx.crack();
    this.particles.emit(x, y, z, 50, 0xf4f4f2, { speed: 1.6, up: 3.5, grav: -1.5, life: 2.2, spread: 0.8 });   // höyry
    this.particles.emit(x, y, z, 14, 0xd8d4cc, { speed: 3.5, up: 2.5, life: 0.6 });                              // sirpaleet
    this.ui.toast('Kallio halkesi ritisten! Irrota kvartsi sarvihakulla.' +
      (this.inv.count('sarvikuokka') ? '' : ' Siihen tarvitset hirvensarven, 2 puuta ja nahan.'), 'good');
    this.save();
  }

  // kuumeneminen ja jäähtyminen 4 kertaa sekunnissa: väri hehkuu oranssina, savu ja kipinät
  updateVeins(dt) {
    this.veinAcc = (this.veinAcc || 0) + dt;
    if (this.veinAcc < 0.25) return;
    const st = this.veinAcc, p = this.player, Wd = this.world;
    this.veinAcc = 0;
    for (const v of Wd.nearbyItems(p.pos.x, p.pos.z, 45)) {
      if (v.type !== 'kvartsisuoni' || Wd.cracked.has(v.id)) continue;
      const fire = this.veinFire(v), was = Wd.veinHeat.get(v.id) || 0;
      if (!fire && was === 0) continue;
      const h = fire ? Math.min(VEIN_HEAT * 1.5, was + st) : Math.max(0, was - st * 0.4);
      Wd.veinHeat.set(v.id, h);
      const k = Math.min(1, h / VEIN_HEAT) ** 1.5;
      _veinCol.setRGB(1 + k * 1.3, 1 + k * 0.05, 1 - k * 0.5);
      v.mesh.setColorAt(v.index, _veinCol); v.mesh.instanceColor.needsUpdate = true;
      const [x, y, z] = this.veinPos(v, 0.2), near = Math.hypot(v.x - p.pos.x, v.z - p.pos.z) < 25;
      if (fire && Math.random() < 0.6) this.particles.emit(x, y + 0.3, z, 1, 0x9a948c, { speed: 0.3, up: 1.2, grav: -0.3, life: 2, spread: 0.5 });
      if (h >= VEIN_HEAT && Math.random() < 0.8) this.particles.emit(x, y, z, 2, 0xffa040, { speed: 0.8, up: 1.4, life: 0.6, spread: 0.6, glow: 1 });
      if (near && fire && was < 1 && h >= 1) this.ui.toast('Kallio lämpenee.');
      if (near && was < VEIN_HEAT && h >= VEIN_HEAT) this.ui.toast('Kallio on kuuma. Kaada siihen vettä.' +
        (this.inv.countFill('tuohiastia', 'vesi') ? '' : this.inv.countFill('tuohiastia', null) ? ' Ota tuohiastia käteen ja täytä se rannassa.' : ' Tarvitset tuohiastian (2 tuohta, 1 pihka).'), 'good');
    }
  }

  // Muinaismuistoja: kalliomaalauksen löytää, kun on alle 5 m päässä tai katsoo sitä läheltä (alle 16 m,
  // maalaus kuvan keskellä ja kääntynyt kameraan päin).
  updateRockArt(dt) {
    if (this.ach.has('muinaismuistoja')) return;
    this.artAcc = (this.artAcc || 0) + dt;
    if (this.artAcc < 0.3) return;
    this.artAcc = 0;
    const p = this.player, W = this.world, cam = this.camera, cx = Math.floor(p.pos.x / 48), cz = Math.floor(p.pos.z / 48);
    const fwd = cam.getWorldDirection(_artV);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const ap = W.chunks.get(W.key(cx + i, cz + j))?.cliff?.userData.artPos;
      if (!ap) continue;
      for (const a of ap) {
        const dP = Math.hypot(a.p.x - p.pos.x, a.p.y - p.pos.y - 1.2, a.p.z - p.pos.z);
        const tx = a.p.x - cam.position.x, ty = a.p.y - cam.position.y, tz = a.p.z - cam.position.z, dC = Math.hypot(tx, ty, tz);
        const look = dC < 16 && (tx * fwd.x + ty * fwd.y + tz * fwd.z) / dC > 0.96 && -(tx * a.n.x + ty * a.n.y + tz * a.n.z) / dC > 0.25;
        if (dP < 5 || look) { this.ach.unlock('muinaismuistoja'); return; }
      }
    }
  }

  nearWater() {
    const p = this.player, T = this.world.terrain, fx = Math.sin(p.facing), fz = Math.cos(p.facing);
    if (this.world.caves.inside) return false;
    return p.swimming || T.height(p.pos.x, p.pos.z) < WATER_LEVEL - 0.05 || T.height(p.pos.x + fx * 1.3, p.pos.z + fz * 1.3) < WATER_LEVEL - 0.15;
  }

  findFocus() {
    const p = this.player;
    let best = null, bd = Infinity;
    const inCave = !!this.world.caves.inside;   // maan päällä olevat kohteet eivät ole luolassa ulottuvilla
    for (const s of inCave ? [] : this.world.seitas) {
      const d = Math.hypot(s.x - p.pos.x, s.z - p.pos.z);
      if (s.awake && d < 4.5 && d < bd) { bd = d; best = { kind: 'seita', target: s }; }
    }
    if (best) return best;
    {
      const fx = Math.sin(p.facing), fz = Math.cos(p.facing);
      for (const it of this.world.nearbyItems(p.pos.x, p.pos.z, 2.2)) {
        if (it.type !== 'kvartsisuoni') continue;
        const dx = it.x - p.pos.x, dz = it.z - p.pos.z, d = Math.hypot(dx, dz);
        if (d < 2.8 && (dx * fx + dz * fz) / Math.max(d, 0.01) > 0.2 && Math.abs(it.y - p.pos.y - 1) < 1.8) return { kind: 'vein', target: it };
      }
    }
    // Ohje 470: kohde on se, jota kohti katsotaan tai jonka aivan vieressä seistään. Katse = kameran suunta, hahmon suunta
    // painaa vähemmän. Pienin pistemäärä voittaa; edellinen kohde saa pienen edun, ettei valinta välky kahden välillä.
    const kx = -Math.sin(this.camYaw || 0), kz = -Math.cos(this.camYaw || 0), hx = Math.sin(p.facing), hz = Math.cos(p.facing), ed = this.focusEd;
    const ulottuu = (y) => p.swimming ? Math.abs(y - p.pos.y) < 4 : y - p.pos.y < 1.8 && p.pos.y - y < 1.5;   // toiseen kerrokseen ei yletä (ohje 552)
    const ehdolla = (kind, target, x, z, raja, sade = 0) => {
      const dx = x - p.pos.x, dz = z - p.pos.z, d0 = Math.hypot(dx, dz), d = Math.max(0, d0 - sade);
      if (d > raja) return;
      const katse = d0 > 0.01 ? (dx * kx + dz * kz) / d0 : 1, keho = d0 > 0.01 ? (dx * hx + dz * hz) / d0 : 1;
      if (d > 1.1 && katse < 0.6 && keho < 0.75) return;
      const pist = d + Math.min(1, d0 / 0.8) * ((1 - katse) * 1.8 + (1 - keho) * 0.5) - (ed === target ? 0.15 : 0);
      if (pist < bd) { bd = pist; best = { kind, target }; }
    };
    for (const it of this.world.nearbyItems(p.pos.x, p.pos.z, 2.2)) if (TYPES[it.type]?.pick && !it.tyhja && ulottuu(it.y)) ehdolla('pick', it, it.x, it.z, Infinity);
    for (const o of this.drops.list) if (!o.vel && ulottuu(o.pos.y)) ehdolla('drop', o, o.pos.x, o.pos.z, REACH);
    if (!inCave && this.builds) for (const o of this.builds.kaytettavat(p.pos.x, p.pos.y, p.pos.z)) ehdolla('build', o, o.x, o.z, 2.2);
    for (const c of [this.animals.carcassNear(p.pos.x, p.pos.z), this.hares.carcassNear(p.pos.x, p.pos.z), this.wild.carcassNear(p.pos.x, p.pos.z)])
      if (c && ulottuu(c.pos.y)) ehdolla('carcass', c, c.pos.x, c.pos.z, 2.6, (c.S?.half || 0) * (c.s || 1) * 0.6);
    const kasi = this.ui.selectedItem(), soihtu = kasi === 'sammunutsoihtu' || p.left === 'sammunutsoihtu', raaka = !this.cook && this.cookable();
    for (const f of this.campfires.list) {
      if (!ulottuu(f.y)) continue;
      const mahtuu = !this.cook && f.fuel <= FIRE_MAX - FIRE_WOOD;
      // puu kädessä lisätään tuleen, vaikka repussa olisi raakaa lihaa
      const kind = f.fuel > 0 && soihtu ? 'relight' : mahtuu && kasi === 'puu' ? 'fuel' : f.fuel > 0 && raaka ? 'cook' : mahtuu ? 'fuel' : 'tuli';
      ehdolla(kind, f, f.x, f.z, kind === 'relight' || kind === 'cook' ? 3.2 : 2.6);
    }
    this.focusEd = best?.target || null;
    if (best) return best;
    const astia = this.inv.slots[this.ui.sel];   // täytetään vain kädessä oleva tyhjä astia (ohje 473)
    if (astia?.k === 'tuohiastia' && !astia.f && this.nearWater()) return { kind: 'fill', target: astia };
    const fx = Math.sin(p.facing), fz = Math.cos(p.facing);
    for (const it of this.world.nearbyItems(p.pos.x + fx * 1.1, p.pos.z + fz * 1.1, 0.9)) {
      const def = TYPES[it.type];
      if (def?.drop && this.tasalla(it)) return { kind: def.rock ? 'mine' : 'chop', target: it };
    }
    return null;
  }

  interact(focus) {
    if (!focus) return;
    if (focus.kind === 'seita') {
      const s = focus.target;
      if (s.awake) this.ui.rune(s.god);
    } else if (focus.kind === 'build') {
      this.builds.use(focus.target);
    } else if (focus.kind === 'carcass') {
      // nyljetään vain kivipuukolla; työ animaatioineen on nylky.js:ssä
      if (!this.inv.count('kivipuukko')) this.ui.toast('Tarvitset kivipuukon (1 puu, 2 kiveä).', 'bad');
      else if (this.player.onGround && !this.player.swimming) this.nylky.start(focus.target);
    } else if (focus.kind === 'drop') {
      const o = focus.target, left = this.inv.addCell(o);
      if (left < o.n) { this.sfx.pick(); this.ui.toast(`+${o.n - left} ${ITEM_NAMES[o.k]}`, 'good'); this.ui.inv(this.inv); }
      if (left > 0) { o.n = left; this.ui.toast('Reppu on täynnä.', 'bad'); } else this.drops.remove(o);
    } else if (focus.kind === 'relight') {
      // sammunut soihtu sytytetään nuotiosta
      this.sytytaSoihtu();
    } else if (focus.kind === 'cook') {
      const raw = this.cookable(), [out, dur] = COOKS[raw];
      this.inv.remove(raw, 1);
      this.cook = { t: 0, dur, out };
      this.campfires.tikku.aloita(focus.target, raw, this.player.pos, this.camera.position, (x, z) => this.world.ground.height(x, z));
      this.sfx.fire();
      this.ui.inv(this.inv);
    } else if (focus.kind === 'fuel') {
      const f = focus.target, out = f.fuel <= 0;
      if (!this.inv.count('puu')) { this.ui.toast('Sinulla ei ole puuta.', 'bad'); return; }
      this.inv.remove('puu', 1); this.campfires.addWood(f);
      this.sfx.fire(); this.ui.inv(this.inv);
      this.campfires.sparks.emit(f.x, f.y + 0.4, f.z, 14, 0xffa040, { speed: 0.9, up: 2.4, grav: 0.3, life: 0.9, spread: 0.3 });
      if (out) this.ui.toast('Nuotio syttyi.', 'good');
      this.save();
    } else if (focus.kind === 'vein') {
      const v = focus.target, st = this.veinState(v);
      if (st === 'hot' && this.inv.countFill('tuohiastia', 'vesi')) this.douseVein(v);
      else if (st === 'hot') this.ui.toast(this.inv.countFill('tuohiastia', null) ? 'Tuohiastia on tyhjä. Ota se käteen ja täytä rannassa.' : 'Tarvitset vettä. Tee tuohiastia (2 tuohta, 1 pihka).', 'bad');
      else if (st === 'cracked') this.ui.toast('Lyö sarvihakulla.');
      else this.ui.toast(st === 'heating' ? 'Odota, että kallio on kuuma. Kaada sitten vettä.' : 'Rakenna nuotio viereen. Kun kallio on kuuma, kaada siihen vettä.');
    } else if (focus.kind === 'fill') {
      focus.target.f = 'vesi'; this.inv.changed(); this.ui.inv(this.inv);
      this.sfx.pour();
      const p = this.player;
      this.particles.emit(p.pos.x + Math.sin(p.facing) * 0.8, WATER_LEVEL + 0.1, p.pos.z + Math.cos(p.facing) * 0.8, 10, 0xcfe4ec, { speed: 1, up: 1.5, life: 0.5 });
      this.ui.toast('Tuohiastia täynnä.', 'good');
    } else if (focus.kind === 'pick') {
      const it = focus.target;
      const [k, n] = TYPES[it.type].pick;
      if (it.marja) this.world.poimiMarjat(it); else this.world.removeItem(it);
      const aani = { risu: 'risu', kelorisu: 'risu', pikkukivi: 'murikka' }[it.type]; if (aani) this.sfx.poimi(aani); else this.sfx.pick();
      this.gain(k, n);
    }
  }

  // hiljaa: säkeet näytetään vasta, kun haltija on poistunut (ilmestykset.js)
  awaken(s, hiljaa = false) {
    this.world.awakenSeita(s);
    this.blessed.add(s.god.id);
    this.applyBlessings();
    this.player.hp = this.player.maxHp;
    this.sfx.kantele(8);
    if (!hiljaa) this.ui.rune(s.god);
    this.particles.emit(s.x, s.y + 1.4, s.z, 70, 0xff9a50, { speed: 2.2, up: 2.6, grav: -0.6, life: 2.6, spread: 1.7 });
    if (s.god.id === 'ukko') { this.sfx.thunder(); this.sky.flash = 1; }
    const count = this.world.seitas.filter((x) => x.awake).length;
    this.ui.toast(`${s.god.name} heräsi (${count}/5).`, 'myth');
    if (count === 5 && !this.won) {
      this.won = true;
      this.sky.auroraBoost = 1;
      setTimeout(() => { this.sfx.kantele(14); this.ui.showWin(); if (document.pointerLockElement) document.exitPointerLock(); }, 5000);
    }
    this.save();
  }

  // Esine maahan pelaajan eteen (reppu: raahaus paneelien ohi tai Q, peli: Q)
  // Työkalu kuluu yhden iskun verran (tyokalut.js). Tylsä terä ei hajoa, vaan puree puolet huonommin.
  wear(s) {
    const Y = s && TYOKALUT[s.k]; if (!Y?.kesto || tylsa(s)) return;
    s.w = (s.w || 0) + 1; this.inv.changed();
    if (tylsa(s)) this.ui.toast(`${ITEMS[s.k].name} tylsyi. Teroita se repussa: 1 ${ITEMS[Y.hoito].name.toLowerCase()}.`, 'bad');
  }
  sharpen(i) {
    const s = this.inv.slots[i], Y = s && TYOKALUT[s.k]; if (!Y?.kesto || !s.w) return false;
    if (!this.inv.remove(Y.hoito, 1)) { this.ui.toast(`Teroitukseen tarvitaan 1 ${ITEMS[Y.hoito].name.toLowerCase()}.`, 'bad'); return false; }
    delete s.w; this.inv.changed(); this.ui.inv(this.inv); this.sfx.stone();
    this.ui.toast(`${ITEMS[s.k].name} on taas terävä.`, 'good');
    return true;
  }

  dropItem(k, n, f = null, w = 0) {
    const p = this.player, a = p.facing, s = 1.7;
    if (this.state !== 'play' || !p.alive) return false;
    this.drops.add(k, n, f, p.pos.x + Math.sin(a) * 0.4, p.pos.y + 1.05, p.pos.z + Math.cos(a) * 0.4, { x: Math.sin(a) * s + p.vel.x * 0.4, y: 1.6, z: Math.cos(a) * s + p.vel.z * 0.4 }).w = w || 0;
    this.sfx.swish();
    return true;
  }
  dropSelected(kaikki) {   // Shift: koko pino (ohje 596)
    const i = this.ui.sel, s = this.inv.slots[i];
    const n = kaikki && s ? s.n : 1;
    if (!s || !this.dropItem(s.k, n, s.f || null, s.w)) return;
    if ((s.n -= n) <= 0) this.inv.slots[i] = null;
    this.inv.changed(); this.ui.inv(this.inv);
  }

  // kerätty tavara reppuun; jos ei mahdu, ylijäämä jää maahan (katoaa)
  gain(k, n) {
    const left = this.inv.add(k, n);
    if (n - left > 0) this.ui.toast(`+${n - left} ${ITEM_NAMES[k]}`, 'good');
    if (left > 0) this.ui.toast('Reppu on täynnä.', 'bad');
  }

  // Ruoka: bonukset pidentävät palkkeja määräajaksi.
  // Enimmäiselinvoima = perustaso + siunaus + elinvoimabonus; enimmäiskestävyys samoin.
  updateFood(dt) {
    const p = this.player;
    if (!p) return;
    if (!Array.isArray(p.buffs)) p.buffs = [];
    if (dt > 0) {
      for (const b of p.buffs) b.t -= dt;
      const gone = p.buffs.filter((b) => b.t <= 0);
      if (gone.length) { p.buffs = p.buffs.filter((b) => b.t > 0); this.ui.toast(`Ruoan vaikutus loppui (${gone.map((b) => ITEMS[b.k].name.toLowerCase()).join(', ')}).`); }
    }
    const mul = this.blessed.has('mielikki') ? 1.25 : 1;
    let hpB = 0, stB = 0;
    for (const b of p.buffs) { hpB += (FOODS[b.k].hp || 0) * mul; stB += FOODS[b.k].st || 0; }   // eri ruoat pinoutuvat
    p.bonusHp = Math.round(hpB); p.bonusSt = Math.round(stB);
    p.maxHp = Math.round(BASE_HP + (p.blessHp || 0) + hpB);
    p.maxSt = Math.round(BASE_ST + (p.blessSt || 0) + stB);
    p.hp = Math.min(p.hp, p.maxHp); p.stamina = Math.min(p.stamina, p.maxSt);
    this.ui.food(p);
  }

  // Syö yksi annos ruokaa k repun paikasta i (tai mistä tahansa). Enintään FOOD_MAX eri ruokaa kerrallaan.
  eatItem(k, i = null) {
    const p = this.player, F = FOODS[k];
    if (!F) { if (COOKS[k]) this.ui.toast('Paista liha ensin nuotiolla.', 'bad'); return false; }
    if (!Array.isArray(p.buffs)) p.buffs = [];
    const lasting = F.st || F.hp;
    if (lasting && p.buffs.some((b) => b.k === k)) { this.ui.toast(`Söit jo ${F.name}. Odota, että vaikutus loppuu.`, 'bad'); return false; }
    if (lasting && p.buffs.length >= FOOD_MAX) { this.ui.toast(`Olet täynnä. ${FOOD_MAX} ruokaa riittää kerralla.`, 'bad'); return false; }
    if (i != null && this.inv.slots[i]?.k === k) this.inv.takeAt(i); else if (!this.inv.remove(k, 1) && !this.inv.count(k)) return false;
    const parts = [];
    if (lasting) p.buffs.push({ k, t: foodTime(k) });
    if (F.st) { parts.push(`kestävyys +${F.st} (${foodTime(k) / 60} min)`); }
    if (F.hp) { parts.push(`elinvoima +${Math.round(F.hp * (this.blessed.has('mielikki') ? 1.25 : 1))} (${foodTime(k) / 60} min)`); }
    this.updateFood(0);
    p.hp = Math.min(p.maxHp, p.hp + (F.heal || 0) + F.fill * 0.25);   // syödessä vähän elinvoimaa heti (sieni enemmän)
    if (F.heal) parts.push(`parantaa ${F.heal}`);
    this.ui.toast(`Söit ${F.name}: ${parts.join(', ')}.`, 'good');
    this.sfx.eat(F.aani);
    this.ui.inv(this.inv);
    return true;
  }

  // Käytä esinettä (F): pikavalikossa valittu tai repussa hiiren alla oleva ruoka syödään, muuten vasen käsi. i = repun paikka
  kaytaEsine(i) {
    const k = this.inv.slots[i]?.k; if (FOODS[k] || COOKS[k]) return this.eatItem(k, i);
    if (onVaate(k)) { this.pue(k); return true; }
    this.toggleLeft(LEFT_ITEMS.includes(k) ? k : null); return false;
  }

  // Vaate päälle tai pois. Se pysyy repun paikassaan samoin kuin kilpi vasemmassa kädessä; samaan paikkaan mahtuu yksi vaate.
  pue(k) {
    const p = this.player, o = VAATTEET[k].osa; p.puku = { ...p.puku, [o]: p.puku?.[o] === k ? null : k };
    this.sfx.twig(0.5); this.ui.inv(this.inv);
  }
  pukuPaikat() { const S = this.inv.slots; return Object.values(this.player?.puku || {}).filter(Boolean).map((k) => S.findIndex((s) => s?.k === k)); }

  // Vasen käsi (F, repussa hiiren oikea): kilpi tai soihtu. Ilman k:ta: pikavalikossa valittu, muuten nykyinen pois tai edellinen takaisin
  toggleLeft(k = null) {
    const p = this.player, s = this.inv.slots[this.ui.sel]?.k;
    k ||= LEFT_ITEMS.includes(s) ? s : p.left || [p.leftLast, ...LEFT_ITEMS].find((x) => x && this.inv.count(x));
    if (!k) { this.ui.toast('Vasempaan käteen käy vain kilpi tai soihtu.', 'bad'); return; }
    if (p.left === k) p.left = null; else { p.left = p.leftLast = k; if (TWO_HANDED.has(this.ui.selectedItem())) this.ui.toast(`${ITEMS[k].name} tulee käteen, kun vasen käsi on vapaa.`); }
    this.sfx.twig(0.6); this.ui.inv(this.inv);
  }
  // repun paikka, jonka esine on vasemmassa kädessä (-1 = ei mitään); jos samoja on kaksi, valittu on oikeassa
  leftSlot() {
    const k = this.player?.left, S = this.inv.slots; if (!k) return -1;
    const i = S.findIndex((s, j) => s?.k === k && j !== this.ui.sel); return i >= 0 ? i : S[this.ui.sel]?.k === k ? this.ui.sel : -1;
  }
  sytytaSoihtu() {   // sammunut soihtu saa tulen nuotiosta tai maasoihdusta
    if (this.ui.selectedItem() === 'sammunutsoihtu') { this.inv.slots[this.ui.sel].k = 'soihtu'; this.inv.changed(); this.ui.inv(this.inv); this.sfx.fire(); }
    if (this.player.left === 'sammunutsoihtu') { this.setLeft('soihtu'); this.sfx.fire(); }
  }
  setLeft(k) { const i = this.leftSlot(); if (i >= 0) { this.inv.slots[i].k = this.player.left = k; this.inv.changed(); this.ui.inv(this.inv); } }   // soihtu syttyi tai sammui
  // Kuinka kauas pelaajan kantama tuli näkyy pedoille yöllä (m, 0 = ei tulta). Puut peittävät sitä metsässä. Hiipiminen ei auta, soihdun laittaminen pois auttaa (ohje 631).
  valoNakyy() { return this.valokas && this.sky.isNight && !this.world.caves?.inside ? 62 - 24 * Math.min(1, this.sky.forest) : 0; }
  torchLit() { return this.ui.selectedItem() === 'soihtu' || this.player.torchL === 'soihtu'; }

  // Paistettava liha: kädessä valittu, muuten COOKS-järjestyksessä ensimmäinen repussa oleva
  cookable() {
    const s = this.ui.selectedItem();
    return COOKS[s] && this.inv.count(s) ? s : Object.keys(COOKS).find((k) => this.inv.count(k)) || null;
  }

  // Jousi: nuoli pelaajan rinnalta kohti kameran keskisäteen pistettä
  // Lyödäänkö kirveellä tai hakulla puuta tai kiveä (hidas työisku) vai taistellaanko: elävä kohde edessä menee edelle
  workTarget(dir) {
    const p = this.player.pos, fx = Math.sin(dir), fz = Math.cos(dir);
    for (const M of [this.hiisi, this.animals, this.hares, this.wolves, this.maahiset, this.valvottaja, this.pyoveli]) for (const o of M.list) {
      const dx = o.pos.x - p.x, dz = o.pos.z - p.z, d = Math.hypot(dx, dz);
      if (!o.dead && d < 3.6 && (dx * fx + dz * fz) / Math.max(d, 0.01) > 0.3) return false;
    }
    return !!this.swingItem(fx, fz);
  }
  // Ylettyykö kiveen tai kantoon: jalat sen alareunan ja yläpinnan tienoilla. Pystypuuta voi hakata ylempääkin.
  tasalla(it) { const y = this.player.pos.y; return it.y - y < 1.8 && (!!TYPES[it.type].tree || y - Math.max(it.y, it.cyl?.top ?? it.y + (it.sy || 0)) < 1.5); }
  swingItem(fx, fz) {
    const p = this.player, cx = p.pos.x + fx * 1.1, cz = p.pos.z + fz * 1.1;
    let best = null, bd = Infinity;
    for (const it of this.world.nearbyItems(cx, cz, 0.9)) {
      const def = TYPES[it.type];
      if (!def || !def.hp || !def.drop || !this.tasalla(it)) continue;
      const d = this.world.itemDist(it, cx, cz);   // maapuuta voi lyödä mistä kohtaa tahansa
      if (d > 0.9 + it.r + (it.log ? it.log.rad : 0)) continue;
      if (d < bd) { bd = d; best = it; }
    }
    return best;
  }

  // Jousi (player.js updateBow): aloitetaanko jännitys, tähtäyksen kallistus ja laukaisu
  // Nuoli, joka jousesta lähtee: valittu laji, tai toinen, jos valittu on loppu
  nuoliNyt() { const v = this.nuoli === 'tulinuoli' ? ['tulinuoli', 'puunuoli'] : ['puunuoli', 'tulinuoli']; return v.find((k) => this.inv.count(k)) || null; }
  vaihdaNuoli() { const u = this.nuoliNyt() === 'tulinuoli' ? 'puunuoli' : 'tulinuoli'; if (!this.inv.count(u)) return; this.nuoli = u; this.player.bow = null; this.sfx.uiSound?.('klikkaus', 0.3); }
  canDraw() { if (this.nuoliNyt()) return true; this.ui.toast('Nuolet loppu. Tee lisää repussa.', 'bad'); return false; }
  aimPitch() { const d = this.aimDir(); return Math.asin(Math.max(-1, Math.min(1, d.y))); }
  aimDir() {
    const p = this.player, cam = this.camera, dir = new THREE.Vector3(); cam.getWorldDirection(dir);
    const from = new THREE.Vector3(p.pos.x, p.pos.y + 1.45, p.pos.z).addScaledVector(new THREE.Vector3(dir.x, 0, dir.z).normalize(), 0.4);
    return cam.position.clone().addScaledVector(dir, 70).sub(from).normalize();
  }
  shoot() {
    const p = this.player;
    const k = p.bow?.tuli ? 'tulinuoli' : 'puunuoli';
    if (!this.inv.count(k)) return;
    this.inv.remove(k, 1);
    const cam = this.camera, dir = new THREE.Vector3(); cam.getWorldDirection(dir);
    const target = cam.position.clone().addScaledVector(dir, 70);
    const from = new THREE.Vector3(p.pos.x, p.pos.y + 1.45, p.pos.z).addScaledVector(new THREE.Vector3(dir.x, 0, dir.z).normalize(), 0.4);
    const d = target.sub(from).normalize();
    this.arrows.shoot(from, d, k);
    this.sfx.swish(); if (k === 'tulinuoli') this.sfx.tulilento();
    this.ui.inv(this.inv);
  }

  song() {
    if (!this.blessed.has('vainamoinen')) return;
    if (this.songCd > 0) { this.ui.toast(`Voit laulaa taas ${Math.ceil(this.songCd)} s päästä.`); return; }
    this.songCd = 40;
    this.sfx.kantele(10);
    const p = this.player;
    let n = 0;
    for (const h of this.hiisi.list) {
      if (!h.dead && Math.hypot(h.pos.x - p.pos.x, h.pos.z - p.pos.z) < 20) { this.hiisi.kill(h); n++; }
    }
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2;
      this.particles.emit(p.pos.x + Math.cos(a) * 3, p.pos.y + 1, p.pos.z + Math.sin(a) * 3, 3, 0xffe08a, { speed: 6, up: 1, grav: 0, life: 1.2 });
    }
    this.ui.toast(n ? `Lauloit ${n} hiittä suohon!` : 'Kaunis laulu, mutta kukaan ei ollut kuulemassa.', 'myth');
  }

  lightning(x, z) {
    const y0 = this.world.terrain.height(x, z);
    this.ukkonen.salamoi('lahi', x, z, true);
    this.sfx.thunder();
    this.particles.emit(x, y0 + 0.5, z, 40, 0xbcd0ff, { speed: 6, up: 5, life: 0.8 });
  }

  rapayta() { this.uni.rapayta(); }   // valvottajan haukotus painaa silmät hetkeksi kiinni

  die() {
    this.state = 'dead'; this.ilmestykset.kuoli = true;
    this.player.alive = false;
    this.player.startRagdoll(null);   // kuollessa hahmo lyyhistyy veltoksi nukeksi
    // tappavan pudotuksen sotku ehditään nähdä ennen kuolinruutua
    const splat = this.player.splatted;
    if (splat) setTimeout(() => { if (this.state === 'dead') this.ui.showDeath(true); }, 1600); else this.ui.showDeath(true);
    setTimeout(() => {
      const p = this.player, T = this.world.terrain;
      p.endRagdoll(false);
      p.pos.set(this.respawn.x, (this.respawn.y ?? this.world.terrain.height(this.respawn.x, this.respawn.z)) + 0.5, this.respawn.z);
      this.world.caves.prime(p.pos);
      p.vel.set(0, 0, 0);
      p.hp = p.maxHp * 0.6; p.stamina = p.maxSt; p.alive = true;
      for (const k of ['mustikka', 'vadelma', 'lakka', 'paisti', 'paistettuliha', 'raakaliha', 'liha']) { const c = this.inv.count(k); this.inv.remove(k, c - Math.floor(c / 2)); }
      p.buffs = []; this.updateFood(0); p.hp = p.maxHp * 0.6;
      this.hiisi.clearAll();
      this.ui.showDeath(false);
      this.state = 'play';
      this.ui.toast('Tuonela päästi sinut takaisin, mutta piti puolet eväistäsi.', 'bad');
      this.save();
    }, splat ? 5200 : 3500);
  }

  // ---------- Silmukka ----------
  updateGame(dt) {
    dt = this.tuntuma.aika(dt);   // osumapysäys
    const p = this.player, inp = this.input, T = this.world.ground, cave = this.world.caves, deep = cave.inside && cave.k > 0.35;
    this.uni.esta(inp);
    if (this.tutki.auki) this.tutki.nappaimet(inp);   // tarkasteluikkuna on muiden päällä: sen näppäimet ensin
    else if ((this.invOpen || this.buildOpen) && inp.consume('Tutki')) this.tutki.avaaOsoitettu();
    if (this.mapOpen && (inp.consume('Escape') || inp.consume('KeyM'))) this.toggleMap(false);
    else if (!this.mapOpen && !this.invOpen && !this.buildOpen && inp.consume('KeyM')) this.toggleMap(true);
    else if (this.buildOpen && (inp.consume('Escape') || inp.consume('Tab'))) this.toggleBuild(false);
    else if (!this.mapOpen && (inp.consume('Tab') || (this.invOpen && inp.consume('Escape')))) this.toggleInventory();
    else if (inp.locked && inp.consume('Escape')) document.exitPointerLock();   // koko näytössä Esc tulee pelille: tauko
    this.map.update(dt, p.pos);
    if (this.mapOpen || this.map.closing) this.map.draw();
    // Vasara: oikea avaa aina rakennusvalikon; vasen avaa sen vain, kun palaa ei ole valittu.
    // Valittua palaa asetetaan vasemmalla ja puretaan X:llä.
    const hammer = !this.invOpen && !this.buildOpen && !this.mapOpen && this.ui.selectedItem() === 'vasara';
    if (hammer && inp.consume('KeyB')) this.toggleBuild(true); // vaihda rakennettavaa palaa avaamatta muuta käyttöliittymää
    if (hammer && (inp.consume('Attack2') || (!this.buildSel && inp.consume('Attack')))) this.toggleBuild(true);
    if (this.ui.selectedItem() === 'jousi' && !this.invOpen && !this.buildOpen && !this.mapOpen && inp.consume('Nuoli')) this.vaihdaNuoli();
    this.building = this.builds.update(dt, inp, hammer && !this.buildOpen && !p.swimming);
    document.body.classList.toggle('building', !!hammer);
    document.body.classList.toggle('bow', this.ui.selectedItem() === 'jousi' && !this.invOpen && !this.buildOpen && !this.mapOpen);
    (this.lapio ||= new Lapiotyo(this, TYPES)).update(dt, inp, !this.invOpen && !this.buildOpen && !this.mapOpen && this.uni.t < 0 ? this.ui.selectedItem() : null);
    const open = this.invOpen || this.buildOpen || this.mapOpen, ci = open || this.uni.t >= 0 ? NULL_INPUT : inp;
    p.update(dt, ci, this.camYaw, this); this.vartioiPaikka(); p.karvat(dt);
    (this.askeleet ||= new Askeleet(this.sfx)).update(dt, p, this.world);
    if (this.dev?.noFoes) { this.hiisi.clearAll(); this.hiisi.spawnT = 1e9; }   // kehittäjätyökalut: ei vihollisia
    else if (this.hiisi.spawnT > 1e8) this.hiisi.spawnT = 3;
    if (!deep) {   // syvällä luolassa maanpinnan eläimet ja viholliset odottavat paikallaan
      this.hiisi.update(dt, p, this.sky.isNight, this.campfires.lit, this);
      this.animals.update(dt, p, this.camera, this);
      this.ilmestykset.update(dt);
      this.hares.update(dt, p, this.camera);
      if (this.dev?.noFoes) this.wolves.clear(); else this.wolves.update(dt, p, this);
      this.sfx.kuuntele(p.pos, -Math.sin(this.camYaw), -Math.cos(this.camYaw));   // äänten suunta (ohje 602)
      this.wild.update(dt, p, this.sky, this.camYaw);
      if (this.dev?.noFoes) this.maahiset.clear(); else this.maahiset.update(dt, p, this);
      if (this.dev?.noFoes) this.valvottaja.clear(); else this.valvottaja.update(dt, p, this);
      if (this.dev?.noFoes) this.pyoveli.clear(); else this.pyoveli.update(dt, p, this);
      this.palo.update(dt);
      this.birds.update(dt, p, this.sky, this.weather.cur, this.biome);
    } else this.hiisi.dread = 0;
    this.uni.update(dt);
    this.nylky.update(dt);
    this.drops.update(dt, p);
    this.plates.update(dt, p, this.camera);

    const nylj = this.nylky.job, focus = open || nylj || this.uni.t >= 0 ? null : this.findFocus();
    if (open) {
      for (let i = 0; i < 8; i++) if (inp.consume('Digit' + (i + 1))) this.ui.invui.hotkey(i);
      if (inp.consume('KeyQ')) this.ui.invui.dropHover(inp.shift);
      if (inp.consume('KeyF')) this.ui.invui.kaytaHover();
      if (this.invOpen && !this.tutki.auki && (this.ui.invui.chest || this.ui.invui.bench) && inp.consume('KeyE')) this.toggleInventory(false);   // kirstu ja työpöytä sulkeutuvat samalla näppäimellä, jolla ne avattiin (ohje 550)
      for (const c of ['KeyE', 'KeyB', 'KeyF', 'KeyQ', 'KeyT', 'Attack', 'Space']) inp.consume(c);
    } else {
      if (inp.consume('KeyE')) this.interact(focus);
      if (inp.consume('KeyF')) this.kaytaEsine(this.ui.sel);
      for (let i = 0; i < 8; i++) if (inp.consume('Digit' + (i + 1))) this.ui.selectSlot(i);
      if (inp.consume('PvEd')) this.ui.askel(-1);
      if (inp.consume('PvSeur')) this.ui.askel(1);
      if (inp.consume('KeyT')) this.song();
      if (inp.consume('KeyQ')) this.dropSelected(inp.shift);
    }

    let prompt = '';
    const E_ = keyCap(vihje('kayta')), H_ = keyCap(vihje('lyo'));
    if (nylj) { const n = Math.round(this.nylky.progress * 100); prompt = `${nylj.bird ? 'Kynitään' : 'Nyljetään'}: ${nylj.o.S ? nylj.o.S.name.toLowerCase() : 'jänis'}<i class="pbar" style="--p:${n}%"></i>`; }
    else if (focus?.kind === 'seita') prompt = `${E_} Kuuntele: ${focus.target.god.name}`;
    else if (focus?.kind === 'pick') prompt = `${E_} Poimi ${{ lakka: 'lakat', mustikka: 'mustikat', vadelma: 'vadelmat', sieni: 'sienet', risu: 'risu', kelorisu: 'risu', pikkukivi: 'kivi', irtokivi: 'kivi' }[focus.target.type] || 'esine'}`;
    else if (focus?.kind === 'build') prompt = `${this.builds.vainTieto(focus.target) ? '' : `${E_} `}${this.builds.label(focus.target)}`;
    else if (focus?.kind === 'carcass' && !this.inv.count('kivipuukko')) prompt = `${focus.target.S?.bird ? 'Kynimiseen' : 'Nylkemiseen'} tarvitaan kivipuukko`;
    else if (focus?.kind === 'carcass') prompt = `${E_} ${focus.target.S?.bird ? 'Kyni' : 'Nylje'}: ${focus.target.S ? focus.target.S.name.toLowerCase() : 'jänis'}`;
    else if (focus?.kind === 'drop') { const o = focus.target; prompt = `${E_} Poimi: ${itemInfo(o).name.toLowerCase()}${o.n > 1 ? ` (${o.n})` : ''}`; }
    else if (focus?.kind === 'relight') prompt = `${E_} Sytytä soihtu nuotiosta`;
    else if (focus?.kind === 'cook') prompt = `${E_} Paista ${ITEMS[this.cookable()].name.toLowerCase()} (${this.inv.count(this.cookable())})`;
    else if (focus?.kind === 'fuel') {
      const f = focus.target, m = Math.max(1, Math.round(f.fuel / 60)), has = this.inv.count('puu');
      prompt = f.fuel <= 0 ? (has ? `${E_} Sytytä nuotio uudelleen (1 puu)` : 'Nuotio sammui. Tarvitset puuta')
        : `${has ? `${E_} Lisää puu nuotioon` : 'Nuotio'} (palaa noin ${m} min${f.wet ? ', sade sammuttaa tulta' : ''})`;
    }
    else if (this.cook) prompt = `Liha paistuu… ${Math.ceil(this.cook.dur - this.cook.t)} s`;
    else if (focus?.kind === 'vein') {
      const st = this.veinState(focus.target), pct = Math.round(100 * Math.min(1, (this.world.veinHeat.get(focus.target.id) || 0) / VEIN_HEAT));
      prompt = st === 'cracked' ? (this.ui.selectedItem() === 'sarvikuokka' ? `${H_} Väännä kvartsi irti` : 'Kvartsi irtoaa sarvihakulla')
        : st === 'hot' ? (this.inv.countFill('tuohiastia', 'vesi') ? `${E_} Kaada vettä kuumaan kallioon` : 'Kallio on kuuma. Tarvitset vettä')
        : st === 'heating' ? `Kallio lämpenee, ${pct} %`
        : 'Rakenna nuotio kvartsin viereen';
    }
    else if (focus?.kind === 'tuli') prompt = `Nuotio (palaa noin ${Math.max(1, Math.round(focus.target.fuel / 60))} min)`;
    else if (focus?.kind === 'fill') prompt = `${E_} Täytä tuohiastia vedellä`;
    else if (focus?.kind === 'chop') prompt = `${H_} ${focus.target.type === 'runko' ? 'Pilko runko' : focus.target.type === 'kaatokanto' ? 'Hakkaa kanto' : 'Kaada puu'}`;
    else if (focus?.kind === 'mine') prompt = `${H_} Louhi kiveä`;
    if (!this.building) this.ui.prompt(prompt || (this.lapio.paalla ? this.lapio.este : ''));

    // Sade kastelee pelaajan ja syö nuotioita; katto ja luola suojaavat
    const rain = this.weather.cur.rain, dry = (x, y, z) => !!this.builds?.roofed(x, y, z);
    if (rain > 0.05 && !pukuOn(p, 'suojus') && !cave.inside && !p.swimming && (p.wetT || 0) < 90 && !dry(p.pos.x, p.pos.y, p.pos.z)) p.wetT = Math.min(90, (p.wetT || 0) + dt * (1 + 4 * rain));
    this.builds.lahota(dt, rain);
    for (const f of this.campfires.burn(dt, rain, (f) => dry(f.x, f.y, f.z))) if (Math.hypot(f.x - p.pos.x, f.z - p.pos.z) < 30) { this.sfx.paikasta(f, 45).hiss(); this.ui.toast(f.wet ? 'Sade sammutti nuotion.' : 'Nuotio paloi loppuun. Lisää puuta.', 'bad'); }

    // Nuotion lämpö
    const nf = this.campfires.nearest(p.pos.x, p.pos.z, p.pos.y);
    const warm = nf && nf.dist < 6;
    if (warm) p.hp = Math.min(p.maxHp, p.hp + 3 * dt);
    if (warm && !p.swimming && (p.wetT > 0 || p.legWetT > 0)) {   // tuli kuivattaa sitä nopeammin, mitä lähempänä on (ohje 461); hiipuva tuli heikommin
      const lahi = Math.min(1, (6 - nf.dist) / 4.8), v = (1.5 + 17 * lahi * lahi) * (nf.fire.k ?? 1) * dt;
      p.wetT = Math.max(0, (p.wetT || 0) - v); if (p.legWetT > 0) p.legWetT = Math.max(0.001, p.legWetT - v);
    }
    this.updateFood(dt);
    this.updateVeins(dt);
    this.updateRockArt(dt);
    this.arrows.update(dt, this);
    // soihtu sammuu, kun se joutuu veteen (uidessa tai kun liekki painuu pinnan alle); uusi tuli nuotiosta
    for (const left of [false, true]) {
      if (!p.alive || (left ? p.left : this.ui.selectedItem()) !== 'soihtu') continue;
      const tm0 = left ? p.model?.rp?.torchLm?.soihtu : p.model?.rp?.tools?.soihtu;
      let under = p.swimming;
      if (!under && tm0?.visible) {
        tm0.updateWorldMatrix(true, false);
        const q = tm0.localToWorld(new THREE.Vector3(0, 0.4, 0));
        under = !cave.inside && q.y < WATER_LEVEL && this.world.terrain.height(q.x, q.z) < WATER_LEVEL;
      }
      if (under) {
        if (left) this.setLeft('sammunutsoihtu'); else { this.inv.slots[this.ui.sel].k = 'sammunutsoihtu'; this.inv.changed(); this.ui.inv(this.inv); }
        this.sfx.hiss();
        for (let i = 0; i < 10; i++) this.campfires.puff(p.pos.x + (Math.random() - 0.5) * 0.5, p.pos.y + 1.0 + Math.random() * 0.4, p.pos.z + (Math.random() - 0.5) * 0.5, 'steam');
        this.ui.toast('Soihtu sammui. Sytytä se nuotiolla.', 'bad');
      }
    }
    // soihtu kädessä: lämmin lepattava valo ja kipinöitä
    // tulinuoli jousella: sama valo kuin soihdulla (jousi ja soihtu eivät ole kädessä yhtä aikaa), mutta pienempi
    const nt = p.bow?.tuli && p.model?.rp?.bowM?.userData.tuli, nuoliT = nt?.visible ? nt : null;
    const torch = ((this.torchLit() || !!this.nylky.torch) || !!nuoliT) && !p.swimming && p.alive; this.valokas = torch;
    if (this.lammitys && --this.lammitys.n < 0) { this.scene.remove(this.lammitys.m); this.lammitys = null; }
    if (this.torchLight) {
      const fl = 0.85 + Math.sin(this.sky.elapsed * 13) * 0.08 + Math.sin(this.sky.elapsed * 31) * 0.05;
      this.torchLight.intensity += ((torch ? (nuoliT ? 7.5 : 11) * fl : 0) - this.torchLight.intensity) * Math.min(1, dt * 8);
      // valo ja kipinät soihdun liekistä (mallin pää 0,57 m varren otteesta), muuten olan vierestä
      const tm = this.nylky.torch || (this.ui.selectedItem() !== 'soihtu' && p.torchL && p.model?.rp?.torchLm?.soihtu) || p.model?.rp?.tools?.soihtu, tp = (this._tp ||= new THREE.Vector3());
      if (nuoliT) { nuoliT.updateWorldMatrix(true, false); nuoliT.localToWorld(tp.set(0, TULI_Y + 0.1, 0)); }
      else if (tm?.visible) { tm.updateWorldMatrix(true, false); tm.localToWorld(tp.set(0, 0.6, 0)); }
      else tp.set(p.pos.x + Math.sin(p.facing + 0.6) * 0.45, p.pos.y + 1.6, p.pos.z + Math.cos(p.facing + 0.6) * 0.45);
      this.torchLight.position.set(tp.x, tp.y + 0.1, tp.z);
      const wv = windState.value, ws = wv.z * 2.2;
      if (torch && Math.random() < dt * 2.5) this.campfires.sparks.emit(tp.x, tp.y + 0.05, tp.z, 1, Math.random() < 0.5 ? 0xffc060 : 0xff7a24, { speed: 0.25, up: 1.3, grav: 0.3, life: 0.5 + Math.random() * 0.5, spread: 0.03, glow: 1, vel: [wv.x * ws, 0, wv.y * ws] });
      if (torch && Math.random() < dt * 6) this.campfires.puff(tp.x, tp.y + 0.3, tp.z, 'torch');   // ohut savunauha (smoke.js)
    }
    if (this.cook) {
      this.cook.t += dt;
      const T = this.campfires.tikku, q = T.pos; T.kypsyys(Math.min(1, this.cook.t / this.cook.dur));
      if (Math.random() < dt * 5) this.particles.emit(q.x, q.y + 0.1, q.z, 1, 0xd8d0c0, { speed: 0.15, up: 0.9, grav: 0.4, life: 1, spread: 0.05, glow: 0.3 });
      if (this.cook.t > 0.8 && Math.random() < dt * 1.6) this.campfires.sparks.emit(q.x, q.y - 0.35, q.z, 3, 0xffb050, { speed: 0.35, up: 0.9, grav: -1, life: 0.35, spread: 0.03 });   // rasva tirahtaa tuleen
      if (this.cook.t >= this.cook.dur) { const out = this.cook.out; this.cook = null; T.lopeta(); this.gain(out, 1); this.sfx.pick(); }
    }
    // märästä hahmosta tippuu vettä tukasta, leuasta, sormista ja lahkeista (wet.js)
    (this.wetFx ||= new WetDrips(this.scene)).update(dt, p, this); this.wetFx.mat.uniforms.valo.value = (0.1 + 0.9 * (1 - this.sky.night)) * (1 - 0.55 * Math.max(this.sky.deep, this.weather.cur.synk)) + this.sky.valahdys * 0.5;   // pisarat eivät hehku hämärässä
    const fx = [];
    if (p.wetT > 0) fx.push({ icon: 'drop', name: 'Märkä', t: p.wetT, tip: 'Kestävyys palautuu hitaammin. Mitä lähempänä nuotiota, sitä nopeammin kuivut.' });
    if (warm) fx.push({ icon: 'fire', name: 'Tulen lämpö' });
    this.minimap?.update(dt, fx);   // minikartta ja tilavaikutukset sen kehällä
    const st = [];
    if (warm) st.push('🔥 Tulen lämpö');
    if (p.swimming) st.push(this.blessed.has('ahti') ? '🌊 Uit, Ahti auttaa' : '🌊 Uit');
    if (this.blessed.has('vainamoinen')) st.push(this.songCd > 0 ? `Laulu ${Math.ceil(this.songCd)} s` : `Laulu valmis [${vihjeSana('laulu')}]`);
    this.ui.status(st.join('<br>'));
    // Näppäinvihjeet oikeassa alakulmassa: vain tilanteeseen sopivat toiminnot
    const K = [];
    const buildTool = !this.invOpen && !this.buildOpen && !this.mapOpen && this.ui.selectedItem() === 'vasara';
    if (buildTool) {
      // valitun palan ohjeet näkyvät rakennus-HUDissa (builds.showHud)
    } else if (this.lapio.paalla) {
      K.push(...this.lapio.vihjeet(vihje), ['Reppu', vihje('reppu')]);
    } else {
      const nk = this.ui.selectedItem() === 'jousi' && this.nuoliNyt(), toinen = nk === 'tulinuoli' ? 'puunuoli' : 'tulinuoli';
      if (nk && this.inv.count(toinen)) K.push([`${toinen === 'tulinuoli' ? 'Vaihda tulinuoleen' : 'Vaihda puunuoleen'} (${this.inv.count(toinen)})`, vihje('nuoli')]);
      K.push([nk ? `Ammu ${nk} (${this.inv.count(nk)})` : this.ui.selectedItem() === 'jousi' ? 'Jännitä ja ammu' : focus?.kind === 'chop' ? (focus.target.type === 'runko' ? 'Pilko' : 'Kaada') : focus?.kind === 'mine' ? 'Louhi' : 'Lyö', vihje('lyo')]);
      if (!p.swimming) K.push(['Suojaa', vihje('suojaa')]);
      if (p.blocking || p.dodge) K.push(['Väistä', vihje('vaisto')]);
      if (!p.swimming) K.push([p.sneak ? 'Nouse' : 'Hiivi', vihje('hiivi')]);
      if (!p.swimming && !p.sneak) K.push(['Juokse', vihje('juoksu')]);
      if (FOODS[this.ui.selectedItem()]) K.push(['Syö', vihje('vasenkasi')]);
      else if (LEFT_ITEMS.some((k) => this.inv.count(k))) K.push([p.left ? 'Vasen käsi tyhjäksi' : 'Vasempaan käteen', vihje('vasenkasi')]);
      if (this.blessed.has('vainamoinen') && this.songCd <= 0) K.push(['Laulu', vihje('laulu')]);
      K.push(['Reppu', vihje('reppu')]);
    }
    this.ui.keyHints(K);
    this.songCd = Math.max(0, this.songCd - dt);

    // Ukon salama
    if (this.blessed.has('ukko') && this.sky.isNight) {
      this.ukkoTimer -= dt;
      if (this.ukkoTimer <= 0) {
        let target = null, td = 35;
        for (const h of this.hiisi.list) { if (h.dead) continue; const d = Math.hypot(h.pos.x - p.pos.x, h.pos.z - p.pos.z); if (d < td) { td = d; target = h; } }
        if (target) { this.lightning(target.pos.x, target.pos.z); this.hiisi.kill(target); this.ukkoTimer = 12; }
        else this.ukkoTimer = 2;
      }
    }

    // Vuorokausi-ilmoitukset
    if (this.sky.isNight !== this.wasNight) {
      this.wasNight = this.sky.isNight; this.ilmestykset.yoVaihtui(this.wasNight);
      if (this.sky.isNight) { this.ui.toast('Yö tuli, ja hiidet sen mukana.', 'bad'); this.lintuaanet.iltaan(); }
      else this.ui.toast(`Selvisit aamuun. Päivä ${this.sky.day}.`, 'myth');
    }

    if (p.hp <= 0 && p.alive) this.die();

    this.saveTimer += dt;
    if (this.saveTimer > 15) { this.saveTimer = 0; this.save(); }

    // Ilmassa leijuvaa hienoa pölyä päivällä, vain aarnimetsässä ja suolla ja hillitysti
    // (muualla valkoiset leijuvat hiukkaset näyttivät häiritseviltä, ohje 137)
    const misty = !cave.inside && (this.biome === BIOME.AARNI || this.biome === BIOME.SUO);
    if (misty && !this.sky.isNight && Math.random() < dt * 3) {
      const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 14;
      const x = p.pos.x + Math.cos(a) * r, z = p.pos.z + Math.sin(a) * r, y = T.height(x, z) + 0.4 + Math.random() * 2.5;
      if (y > 0.5) this.particles.emit(x, y, z, 1, 0xd8d0b4, { speed: 0.2, up: 0.1, grav: -0.02, life: 6, spread: 0, glow: 0.7 });
    }
    this.biome = cave.inside ? this.world.terrain.alue(p.pos.x, p.pos.z) : T.alue(p.pos.x, p.pos.z, p.pos.y);
    // Metsän tiheys kameran ympärillä -> sumu, hämärä ja valonsäteet (sky.forest)
    this.forestT = (this.forestT || 0) - dt;
    if (this.forestT <= 0) {
      this.forestT = 0.25;
      let f = 0, deep = 0, bog = 0, leh = 0;
      const c = this.camera.position;
      for (const [ox, oz] of [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14], [10, 10], [-10, -10]]) {
        const b = T.biome(c.x + ox, c.z + oz);
        f += b === BIOME.AARNI ? 1 : b === BIOME.HAVU ? 0.35 : b === BIOME.VAARA ? 0.2 : 0;
        deep += b === BIOME.AARNI ? 1 : 0;
        bog += b === BIOME.SUO ? 1 : 0;
        leh += b === BIOME.LEHTO ? 1 : 0;
      }
      this.lehtoTarget = leh / 7;
      this.forestTarget = f / 7;
      this.deepTarget = deep / 7;
      let far = 0; for (let k = 0; k < 8; k++) far += T.biome(p.pos.x + Math.cos(k * Math.PI / 4) * 55, p.pos.z + Math.sin(k * Math.PI / 4) * 55) === BIOME.AARNI ? 1 : 0;
      this.coreTarget = this.deepTarget * far / 8;   // aarnimetsän sydän: metsää joka suunnassa
      this.bogTarget = bog / 7;
    }
    this.sky.forest += ((this.forestTarget || 0) - this.sky.forest) * Math.min(1, dt * 0.6);
    // Aarnimetsään astuessa näkymä hämärtyy pehmeästi parin sekunnin aikana
    this.sky.deep += ((this.deepTarget || 0) - this.sky.deep) * Math.min(1, dt * 0.45);
    this.sky.bog += ((this.bogTarget || 0) - this.sky.bog) * Math.min(1, dt * 0.5);
    this.sky.lehto += ((this.lehtoTarget || 0) - this.sky.lehto) * Math.min(1, dt * 0.5);
    // Helle avosuolla: kirkas, aurinkoinen päivä ja ympärillä puuton neva -> lämmin, paahtava valo ja auer (väreily poistettiin, ohje 533)
    {
      const sy = this.sky.sunDir.y, wc = this.weather ? this.weather.cur : { cloud: 0, rain: 0 };
      const sun = Math.min(1, Math.max(0, (sy - 0.3) / 0.35)), clear = 1 - Math.min(1, Math.max(0, (wc.cloud - 0.25) / 0.35));
      const target = (this.bogTarget || 0) * (1 - (this.forestTarget || 0)) * sun * clear * (1 - Math.min(1, wc.rain * 3));
      this.sky.heat = (this.sky.heat || 0) + (target - (this.sky.heat || 0)) * Math.min(1, dt * 0.3);
    }
    this.core = (this.core || 0) + ((this.coreTarget || 0) - (this.core || 0)) * Math.min(1, dt * 0.3);   // syvemmällä hämärämpää
    this.exposure = 1.05 - (this.sky.deep * 0.34 + this.core * 0.12 + this.hiisi.dread * 0.08) * (1 - this.sky.night) * (1 - cave.k) + this.sky.lehto * 0.1 * (1 - this.sky.night) * (1 - cave.k);
    this.biomit.update(dt, this.biome, !!cave.inside, this.isUiOpen());
    this.ui.info(cave.inside ? 'Luola' : BIOME_NAMES[this.biome], `Päivä ${this.sky.day}`);
    this.ui.bars(p);
    this.ui.inv(this.inv);

  }

  updateCamera(dt) {
    const inp = this.input;
    if (this.state === 'menu') {
      this.camYaw += dt * 0.04;
      this.camPitch = 0.28; this.camDist = 13;
    } else {
      const herk = 0.0028 * AS.herkkyys / 100;
      this.camYaw -= inp.mouseDX * herk;
      this.camPitch = clamp(this.camPitch + inp.mouseDY * herk * (AS.kaanteinen ? -1 : 1), -1.75, 1.25);
      this.camDist = clamp(this.camDist + inp.wheel * 0.8 + ((inp.down('KamKaus') ? 1 : 0) - (inp.down('KamLahi') ? 1 : 0)) * dt * 9, 2.5, 14);
      if (inp.down('ArrowLeft')) this.camYaw += dt * 2;
      if (inp.down('ArrowRight')) this.camYaw -= dt * 2;
      if (inp.down('ArrowUp')) this.camPitch = clamp(this.camPitch + dt, -1.75, 1.25);
      if (inp.down('ArrowDown')) this.camPitch = clamp(this.camPitch - dt, -1.75, 1.25);
    }
    const p = this.player.pos, T = this.world.terrain;
    // Vasara kädessä kamera siirtyy hahmon sivulle ja hieman ylemmäs, jotta eteen asetettava pala näkyy hahmon ohi
    const rak = this.state === 'play' && this.ui.selectedItem() === 'vasara' && !this.player.swimming && !this.world.caves.inside && AS.rakkamera !== 'keski';
    const sivuun = rak ? (AS.rakkamera === 'vasen' ? -1 : 1) * (0.85 + this.camDist * 0.07) : 0;
    this.sivu = (this.sivu || 0) + (sivuun - (this.sivu || 0)) * Math.min(1, dt * 7); if (Math.abs(this.sivu) < 0.002) this.sivu = 0;
    let sv = this.sivu; const sx = Math.cos(this.camYaw), sz = -Math.sin(this.camYaw);
    for (let i = 0; i < 4 && sv && T.height(p.x + sx * sv, p.z + sz * sv) > p.y + 1.3; i++) sv *= 0.6;   // jyrkkä rinne sivulla
    const PK = this.player.porras, py = PK?.w ? p.y + (this.player.visY - p.y) * PK.w : p.y;   // portaissa kamera nousee tasaisesti eikä askelma kerrallaan
    const tx = p.x + sx * sv, ty = py + 1.6 + Math.abs(sv) * 0.25, tz = p.z + sz * sv;
    // Taivaan katselu: kun katse käännetään matalan rajan (-0,25) ohi, kamera pysyy radallaan maanpinnan yläpuolella
    // (liukuu hieman lähemmäs), mutta katse kääntyy ylöspäin aina suoraan yläpuolelle asti
    const skyLook = Math.max(0, -0.25 - this.camPitch);
    if (this.post) this.post.skyLook = Math.min(1, skyLook / 0.45);
    const pitchO = Math.max(this.camPitch, -0.25);
    const cp = Math.cos(pitchO), sp = Math.sin(pitchO);
    const ox = Math.sin(this.camYaw) * cp, oy = sp, oz = Math.cos(this.camYaw) * cp;
    let dist = this.camDist;
    const cave = this.world.caves, NS = cave.inside ? 28 : 10;
    for (let i = 1; i <= NS; i++) {
      const d = this.camDist * i / NS;
      if (cave.inside ? !cave.open(tx + ox * d, ty + oy * d, tz + oz * d) : T.height(tx + ox * d, tz + oz * d) + 0.4 > ty + oy * d) { dist = Math.max(cave.inside ? 0.35 : 1.2, d - this.camDist / NS); break; }
    }
    // Ettei kamera jää puun latvuksen sisään
    for (const it of this.world.nearbyItems(tx, tz, this.camDist + 2)) {
      const def = TYPES[it.type];
      if (!def?.tree) continue;
      // Väistetään vain runkoa; lähellä oleva lehvästö häivytetään shaderissa (materials.js cameraFade)
      const fr = it.r * 1.6, px = it.x - tx, pz = it.z - tz, L2 = ox * ox + oz * oz;
      if (L2 < 1e-4) continue;
      const t = (px * ox + pz * oz) / L2;
      if (t < 1 || t > dist) continue;
      const qx = ox * t - px, qz = oz * t - pz;
      if (qx * qx + qz * qz > fr * fr) continue;
      const y = ty + oy * t, s = it.r / def.r;
      if (y < it.y + 1.5 * s || y > it.y + def.top * s) continue;
      dist = Math.max(2, t - fr);
    }
    this.curDist = dist < this.curDist ? dist : this.curDist + (dist - this.curDist) * Math.min(1, dt * 4);
    const cam = this.camera.position;
    cam.set(tx + ox * this.curDist, ty + oy * this.curDist, tz + oz * this.curDist);
    if (!cave.inside) cam.y = Math.max(cam.y, Math.max(T.height(cam.x, cam.z), WATER_LEVEL) + 0.35);
    this.camera.lookAt(tx, ty, tz);
    if (skyLook > 0) {
      const v = (this._skyV ||= new THREE.Vector3()).set(tx - cam.x, ty - cam.y, tz - cam.z).normalize();
      const right = (this._skyR ||= new THREE.Vector3()).set(-v.z, 0, v.x).normalize();
      v.applyAxisAngle(right, Math.min(skyLook, Math.PI / 2 - Math.asin(Math.max(-1, Math.min(1, v.y))) - 0.02));
      this.camera.lookAt(cam.x + v.x, cam.y + v.y, cam.z + v.z);
    }
    if (this.maahiset?.scareT > 0 && AS.rauha) this.maahiset.scareT = Math.max(0, this.maahiset.scareT - dt);
    else if (this.maahiset?.scareT > 0) {   // maahinen säikäytti: lyhyt hätkähdys
      const k = this.maahiset.scareT = Math.max(0, this.maahiset.scareT - dt), a = k * k * 0.22;
      this.camera.rotateX(Math.sin(k * 70) * a); this.camera.rotateZ(Math.cos(k * 53) * a);
    }
    this.uni?.kamera(this.camera);
    this.tuntuma.kamera(this.camera, dt);
    if (this.camHook) this.camHook(this.camera);   // testit ja kehitystyökalut: vapaa kamera
  }

  loop() {
    // käynnistysruutu pois, kun maailma on piirtynyt muutaman kerran (varjostimet käännetty) ja valikon ensimmäinen kuva on valmis
    if (this.bootFrames !== -1 && ++this.bootFrames > 4 && this.menu.valmis) { this.bootFrames = -1; this.resize(); if (window.sarajaSplash) { window.sarajaSplash.pois = () => this.menu.esiin(); window.sarajaSplash.done(); } }
    if (this.touch) this.touch.update();
    // kuvataajuuden katto: liian aikaisin tullut kuva jätetään väliin (kello jatkaa, joten aika ei katoa)
    if (AS.katto) {
      const t = performance.now(), v = 1000 / AS.katto;
      if (t < (this.seurKuva || 0) - 2) return;
      this.seurKuva = Math.max((this.seurKuva || 0) + v, t);
    }
    const rawDt = this.clock.getDelta(), dt = Math.min(rawDt, 0.05);
    this.kuvia = (this.kuvia || 0) + 1; this.kuvaAika = (this.kuvaAika || 0) + rawDt;
    if (this.kuvaAika > 0.5) { this.fps = this.kuvia / this.kuvaAika; this.kuvia = this.kuvaAika = 0; if (AS.fps) this.fpsEl.textContent = `${Math.round(this.fps)} kuvaa/s\n${this.kello.teksti()}`; }
    this.kello.alku(AS.fps); try { this.ruutu(rawDt, dt); } finally { this.kello.loppu(); }
  }

  ruutu(rawDt, dt) {
    this.adaptRes(rawDt);
    const inp = this.input;
    if (inp.consume('KeyP')) { aseta('pikselit', AS.pikselit % 4 + 1); this.ui.toast(`Pikselikoko: ${AS.pikselit}`); }
    if (inp.consume('KeyN')) this.ui.toast(this.sfx.toggleMute() ? `Äänet pois (${vihjeSana('aanet')})` : 'Äänet päällä');
    if (inp.consume('KeyO')) this.ui.toggleSettings();
    { const f2 = inp.consume('F2'), pykala = inp.consume('Backquote'); if (f2 || pykala) this.dev.toggle(); }
    if (inp.consume('KeyG')) this.ui.toast(vaihdaKevyt() ? 'Kevyt grafiikka' : 'Grafiikka omilla asetuksilla');
    wind.value += dt;
    flameTime.value += dt;   // liekkien lepatus (flame.js)
    grassPhase.value = (grassPhase.value + dt * (1.9 + windState.value.z * 2.5)) % 6283.1853;   // 1000 x 2pi
    if (this.sky) this.updateWind(dt);
    this.trail = trail;   // kehitystyökaluille
    if (this.player) updateTrail(this.player.pos.x, this.player.pos.y, this.player.pos.z, this.paused ? 0 : dt, this.player.onGround || this.player.swimming);
    if (this.welcomeT >= 0 && this.state === 'play' && !this.paused && this.player) { this.welcomeT += Math.min(dt, 0.1); if (this.welcomeT > 1.5) { this.welcomeT = -1; this.ach.unlock('tervetuloa'); } }
    if (this.player) updateTrample(this.player.pos.x, this.player.pos.z, this.paused ? 0 : dt, this.player.onGround || this.player.swimming);
    const playing = this.state === 'play' && !this.paused, seis = this.paused || this.state === 'menu';
    if (this.invOpen && !playing) this.toggleInventory(false);   // kuolema tai tauko sulkee repun
    if (this.buildOpen && !playing) this.toggleBuild(false);
    if (this.mapOpen && !playing) this.toggleMap(false);
    if (playing) this.updateGame(dt);
    else if (this.state === 'dead') { this.player.ragdollTick(dt, this); this.vartioiPaikka(); this.hiisi.update(dt, this.player, this.sky.isNight, this.campfires.lit, this); this.wolves.update(dt, this.player, this); this.pyoveli.update(dt, this.player, this); this.animals.update(dt, this.player, this.camera, this); this.palo.update(dt); }
    const cave = this.world.caves;
    cave.update(seis ? 0 : dt, this.player.pos, this.particles);
    this.sky.cave = this.post.cave = cave.k;
    const far = cave.k === 1 ? 90 : 3000;   // syvällä luolassa maanpinnan maisemaa ei piirretä
    if (this.camera.far !== far) { this.camera.far = far; this.camera.updateProjectionMatrix(); }
    this.sky.sun.shadow.autoUpdate = cave.k < 1;
    const kR = this.quality ? KAUKO[AS.kauko] : 0, nk = kR ? 1 : NAKYVYYS[AS.nakyvyys] / 5; this.post.kauko = kR;
    this.sky.fogMul = this.dev.fogMul * (nk < 1 ? Math.pow(nk, -1.5) : Math.pow(nk, -0.5));   // lyhyemmällä näkyvyydellä sumu peittää maiseman reunan
    this.ukkonen.update(seis ? 0 : dt, this.weather.cur, cave.k);
    this.sky.update(seis ? 0 : dt * this.dev.timeScale, this.player.pos, this.camera);
    this.weather.rain.korkeus = this.renderer.domElement.height; this.weather.update(seis ? 0 : dt, this.sky, this.camera, windState.value, this.builds?.sadekatto(this.camera.position.x, this.camera.position.z));
    if (this.weather.puuska) { this.weather.puuska = false; this.forceGust(); }
    if (cave.k > 0.6 && this.weather.rain) this.weather.rain.lines.visible = false;
    { const c = this.camera.position; this.sfx.setRain(this.weather.cur.rain * (1 - cave.k), !!this.builds?.roofed(c.x, c.y - 0.6, c.z)); }
    if (!this.valikossa) this.avaus.update(dt);
    this.lintuaanet.update(seis ? 0 : dt, this.biome, 1 - this.sky.night, this.weather.cur.rain, (1 - cave.k) * (1 - this.hiisi.dread), this.player.pos, this.wolves.list.some((w) => !w.dead), cave.k);
    this.dev.update(dt);
    this.world.rauhassa = this.valikossa;   // valikon kuva liikkuu tasaisesti: maailma rakentuu pienin askelin
    this.world.update(this.player.pos.x, this.player.pos.z, seis ? 0 : dt);
    this.kauko.update(this.player.pos.x, this.player.pos.z, kR, dt, !this.valmistelu.valmis); if (cave.k === 1) this.kauko.ryhma.visible = false;
    this.grass.update(this.player.pos.x, this.player.pos.z);
    this.updateCamera(dt); this.petojenSilmat(seis ? 0 : dt); this.rasahdukset.update(seis || this.state !== 'play' ? 0 : dt); this.vilahdus.update(seis || this.state !== 'play' ? 0 : dt);
    this.particles.update(dt);
    this.gore?.update(this.paused && this.state !== 'dead' ? 0 : dt);
    if (!seis) this.kaato.update(dt);
    if (this.state === 'play' && !this.paused && !cave.inside) this.waterfx.update(dt, this.player, this.sky);
    this.post.waves = this.waterfx.uniforms;
    this.bogMap ||= new BogMap();
    this.bogMap.update(this.world?.terrain, this.player.pos.x, this.player.pos.z);
    this.post.bogMap = this.bogMap;
    this.post.terrain = this.world?.terrain; this.post.world = this.world;
    this.debris.update(dt);
    this.campfires.update(this.state === 'menu' ? 0 : dt, this.player.pos.x, this.player.pos.z, this.sky.night, this.player.pos);
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      e.t -= dt;
      if (e.t <= 0) { this.scene.remove(e.obj); e.obj.geometry.dispose(); this.effects.splice(i, 1); }
    }
    this.post.focus = this.curDist;
    if (this.ui.hahmo?.auki && this.ui.hahmo.t > 0.25) { if (this.state !== 'menu') this.sfx.setMuffle(true); inp.endFrame(); return; }   // Hahmo-näkymä peittää koko ruudun
    // päävalikko: maailma latautuu taustalla, ja ruudulle piirtyy valikon elävä kuva
    if (this.valikossa || (this.state === 'menu' && this.bootFrames > 4)) { if (this.valikossa && !(this.bootFrames === -1 && window.sarajaSplash?.soi)) this.menu.piirra(dt, rawDt); inp.endFrame(); return; }
    if (this.state === 'intro' && this.introCover) { inp.endFrame(); return; }   // video peittää: ei piirretä
    if (this.valmistelu && !this.valmistelu.valmis) this.valmistelu.askel();
    this.renderer.toneMappingExposure = this.exposure * AS.kirkkaus / 100;
    if (this.tutki.auki && this.tutki.t > 0.25) { this.sfx.setMuffle(true); inp.endFrame(); return; }   // tarkasteluikkuna peittää koko ruudun: maailmaa ei piirretä turhaan
    // repussa hahmo piirretään erikseen (renderPreview), joten maailmasta sen pinnat ovat sillä aikaa piilossa
    const oma = [];
    if (this.invOpen && this.ui.invui.page === 0) this.player?.model?.root.traverse((o) => { if (!o.isLight && o.layers.isEnabled(0)) { o.layers.disable(0); oma.push(o); } });
    if (!this.valmistelu.valmis && this.valmistelu.kierros && this.player?.model) this.renderPreview(true);   // repun valaistus tuo omat varjostimensa; maailma piirretään päälle
    if (this.quality) {
      this.post.hahmo = this.player.pos;
      try { this.post.render(this.scene, this.camera, this.sky); this.renderStats = this.post.sceneTris; }
      catch (e) {
        // Jos raskas renderöinti kaatuu tällä näytönohjaimella, vaihdetaan kevyeen tilaan eikä jäädä mustaan ruutuun
        reportError('Korkea grafiikka kaatui, vaihdettiin kevyeen tilaan: ' + (e && e.message));
        aseta('jalki', false);
      }
    } else { this.renderer.render(this.scene, this.camera); this.renderStats = this.renderer.info.render.triangles; }
    for (const o of oma) o.layers.enable(0);
    this.sfx.setMuffle(this.isUiOpen());
    if (this.invOpen) { this.ui.invui.frame(dt); this.renderPreview(); }
    else if (this.state === 'play' && !this.invWarm) { this.invWarm = true; setTimeout(() => this.ui.invui.warm(), 1200); }
    inp.endFrame();
  }
}

// Virheet näkyviin ruudulle (helpottaa vianetsintää eri näytönohjaimilla)
function reportError(msg) {
  const box = document.getElementById('errbox');
  if (!box) return;
  box.classList.remove('hidden');
  const line = document.createElement('div');
  line.textContent = String(msg).slice(0, 400);
  box.appendChild(line);
  while (box.children.length > 6) box.removeChild(box.children[1]);
}
addEventListener('error', (e) => reportError(e.message));
addEventListener('unhandledrejection', (e) => reportError(e.reason && e.reason.message ? e.reason.message : e.reason));
const origError = console.error.bind(console);
console.error = (...a) => { origError(...a); reportError(a.map((x) => (x && x.message) || String(x)).join(' ').slice(0, 400)); };

// Puumallit (Blender -> GLB) puretaan ennen maailman luontia
Promise.all([
  loadTreeModels().catch((e) => console.error('Puumallien lataus epäonnistui, käytetään varamalleja', e)),
  loadAnimalModels().catch((e) => console.error('Eläinmallien lataus epäonnistui', e)),
  loadHiisiModel().catch((e) => console.error('Hiiden lataus epäonnistui', e)),
  loadValvottajaModel().catch((e) => console.error('Valvottajan lataus epäonnistui', e)),
  loadMaahinenModel().catch((e) => console.error('Maahisen lataus epäonnistui', e)),
  loadBirdModel().catch((e) => console.error('Lintujen lataus epäonnistui', e)),
  loadWolfModel().catch((e) => console.error('Suden lataus epäonnistui', e)),
  loadHareModel().catch((e) => console.error('Jäniksen lataus epäonnistui', e)),
])
  .finally(() => { window.__saraja = new Game(); });
