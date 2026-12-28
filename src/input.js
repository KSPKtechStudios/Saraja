import { A, kosketus } from './asetukset.js';
import { koodit, kaytossa } from './nappaimet.js';

// Näppäimistö ja hiiri (mobiilissa kosketusohjaus, ks. touch.js). Osoittimen lukitus; jos sitä ei saa (esim. iframe), kamera
// käännetään raahaamalla hiiren oikealla painikkeella.
export class Input {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseDX = 0; this.mouseDY = 0; this.wheel = 0; this.wheelRemainder = { camera: 0, build: 0 };
    this.locked = false; this.rmb = false; this.noLock = false;
    this.moveX = 0; this.moveZ = 0; this.moveMag = 0;   // virtuaalitatti (analoginen)
    this.touch = kosketus;
    if (this.touch) this.noLock = true;

    this.fyys = new Set();     // pohjassa olevat näppäimet ja hiiren painikkeet sellaisina kuin ne ovat
    this.juoksu = false;       // juoksu kytkimenä (asetus)
    this.veto = false;         // kamera kääntyy raahaamalla, kun osoitinta ei saa lukittua

    addEventListener('keydown', (e) => {
      const teksti = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName || '') && e.target.type !== 'range';
      if (!this.fyys.has(e.code) && !teksti) this.alas(e.code);
      if (teksti) return;
      // Pelatessa selain ei saa napata pelin näppäimiä (esim. Ctrl + D hiipiessä tekisi kirjanmerkin)
      if (['Space', 'Tab'].includes(e.code) || (game.state === 'play' && !game.paused && !e.metaKey && kaytossa(e.code))) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.ylos(e.code));
    addEventListener('blur', () => { for (const k of [...this.fyys]) this.ylos(k); this.keys.clear(); this.lmb = this.rmb = this.veto = false; });
    canvas.addEventListener('mousedown', (e) => {
      game.sfx.init();
      if (e.button > 2 || e.button === 1) e.preventDefault();   // sivupainikkeet: ei selaimen edellinen ja seuraava sivu; rulla: ei automaattista vieritystä
      if (e.button === 2) this.veto = true;
      if (game.state !== 'play') return;
      if (!this.locked && !this.noLock) { if (e.button === 0) this.requestLock(); return; }
      this.alas('Mouse' + e.button);
    });
    addEventListener('mouseup', (e) => { if (e.button === 2) this.veto = false; if (e.button > 2) e.preventDefault(); this.ylos('Mouse' + e.button); });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => {
      if (this.locked || this.veto) { this.mouseDX += e.movementX || 0; this.mouseDY += e.movementY || 0; }
    });
    // Osoittimen lukitus ja selaimen vierityskohde vaihtelevat selaimittain. Kuuntele
    // koko ikkunaa ja reititä rulla erikseen rakennuskiertoon tai kamerazoomiin.
    window.addEventListener('wheel', (e) => {
      if (game.state !== 'play' || game.paused || game.isUiOpen() || game.buildOpen || game.mapOpen || e.target.closest?.('#devtools')) return;   // valikossa rulla vierittää valikkoa
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      const buildMode = this.buildActive();
      const lane = buildMode ? 'build' : 'camera';
      this.wheelRemainder[lane] += dy;
      const steps = Math.trunc(this.wheelRemainder[lane] / 80);
      if (!steps) { e.preventDefault(); return; }
      this.wheelRemainder[lane] -= steps * 80;
      if (buildMode) { if (e.shiftKey) game.builds?.cycle(steps); else game.builds?.rotate(steps); }
      else if (A.rulla === 'pikavalikko') game.ui.askel(steps);
      else this.wheel = Math.max(-8, Math.min(8, this.wheel + steps));
      e.preventDefault();
    }, { passive: false });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
      if (this.locked) this.lukittu = true;
      game.onLockChange(this.locked);
    });
    document.addEventListener('pointerlockerror', () => this.eiLukkoa());
  }

  requestLock() {
    try {
      const p = this.canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => this.eiLukkoa());
    } catch { this.eiLukkoa(); }
  }
  // Jos lukitus on joskus onnistunut, selain vain kieltää sen hetkeksi Escin jälkeen: seuraava napsautus yrittää uudestaan.
  eiLukkoa() { if (!this.lukittu) this.noLock = true; }

  // Fyysinen näppäin tai hiiren painike alas ja ylös: pelin koodit haetaan näppäinmäärityksistä
  alas(f) {
    this.fyys.add(f);
    for (const c of koodit(f)) {
      if (c === 'Attack') this.lmb = true; else if (c === 'Attack2') this.rmb = true;   // pohjassa pidetty: lyönnit toistuvat, suoja pysyy
      else if (c === 'ShiftLeft' && A.juoksu === 'kytkin' && !this.keys.has(c)) this.juoksu = !this.juoksu;
      if (this.keys.has(c)) continue;
      if (c === 'KeyR' && this.buildActive()) this.game.builds?.rotate(1); else this.pressed.add(c);
      this.keys.add(c);
    }
  }
  ylos(f) {
    if (!this.fyys.delete(f)) return;
    for (const c of koodit(f)) {
      if ([...this.fyys].some((g) => koodit(g).includes(c))) continue;   // toinen saman toiminnon näppäin on vielä pohjassa
      this.keys.delete(c);
      if (c === 'Attack') this.lmb = false; else if (c === 'Attack2') this.rmb = false;
    }
  }
  get shift() { return this.fyys.has('ShiftLeft') || this.fyys.has('ShiftRight'); }   // koko pino, palan vaihto

  // pelin koodi suoraan (kosketuspainikkeet ja testit)
  press(code) {
    if (!this.keys.has(code)) {
      if (code === 'KeyR' && this.buildActive()) this.game.builds?.rotate(1);
      else this.pressed.add(code);
      if (code === 'Space') this.pressed.add('Vaisto');
    }
    this.keys.add(code);
  }
  buildActive() {
    const g = this.game;
    return g.state === 'play' && !g.buildOpen && !g.invOpen && !g.mapOpen && g.buildSel && g.ui?.selectedItem() === 'vasara';
  }
  release(code) { this.keys.delete(code); }
  down(code) { return code === 'ShiftLeft' && A.juoksu === 'kytkin' && !this.touch ? this.juoksu : this.keys.has(code); }
  consume(code) { if (this.pressed.has(code)) { this.pressed.delete(code); return true; } return false; }
  endFrame() { this.pressed.clear(); this.mouseDX = 0; this.mouseDY = 0; this.wheel = 0; }
}
