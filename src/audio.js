// Äänitehosteet syntetisoidaan Web Audiolla. Taustahumina (assets/audio/humina.mp3) ja valikon äänet
// (käyttäjän nauhoittamat, kohinaiset hiljaiset osat leikattu pois, ks. LOKI v0.30.12) on upotettu pakettiin.
import huminaMp3 from '../assets/audio/humina.mp3';
import napsWav from '../assets/audio/valikko_naps.wav';
import uusiAlueMp3 from '../assets/audio/uusi_alue.mp3';   // uusi biomi löytyi (ohje 555), nauha sellaisenaan
import saavutusMp3 from '../assets/audio/saavutus.mp3';   // käyttäjän antama saavutusääni
import reppuAukiMp3 from '../assets/audio/reppu_auki.mp3';     // käyttäjän antama pussiääni: alun hiljainen rapina
import reppuKiinniMp3 from '../assets/audio/reppu_kiinni.mp3';
import valmRasahdusMp3 from '../assets/audio/valmistus_rasahdus.mp3';   // käyttäjän antamat valmistusäänet (2 s), soivat päällekkäin
import iskutWav from '../assets/audio/nyrkki_iskut.wav';   // storegraphic / Pixabay, "Punch Sound" (310523), leikattu: tools/leikkaa_iskut.py
import huitaisuWav from '../assets/audio/huitaisu.wav';     // Dragon Studio / Pixabay, "Simple Whoosh" (382724)
import vasaraWav from '../assets/audio/vasara.wav';           // käyttäjän antamat vasarointi ja puun hajoaminen, leikattu: tools/leikkaa_rakennus.py
import hajoaminenWav from '../assets/audio/hajoaminen.wav';
import arkkuMp3 from '../assets/audio/arkku.mp3';             // sama nauha kuin ovella, muokkaamattomana
import risuWav from '../assets/audio/risu.wav';               // käyttäjän antamat poimimisäänet: tools/leikkaa_poiminta.py
import murikkaWav from '../assets/audio/murikka.wav';
import oviWav from '../assets/audio/ovi.wav';                 // käyttäjän antama ovi, leikattu: tools/leikkaa_ovi.py
import syontiWav from '../assets/audio/syonti.wav';           // käyttäjän antamat syömisäänet, leikattu: tools/leikkaa_syonti.py
import hiisiMurinaMp3 from '../assets/audio/hiisi_murina.mp3'; // käyttäjän antamat murinat ja niiden muunnelmat: tools/leikkaa_hiisi.py
import susiMurinaMp3 from '../assets/audio/susi_murina.mp3'; // tools/leikkaa_susimurina.py
import arahdysWav from '../assets/audio/susi_arahdys.wav';
import askelRuohoWav from '../assets/audio/askel_ruoho.wav';   // askeleet ja rapina: tools/leikkaa_askeleet.py
import askelVesiMp3 from '../assets/audio/askel_vesi.mp3';
import askelSuoWav from '../assets/audio/askel_suo.wav';
import askelKiviMp3 from '../assets/audio/askel_kivi.mp3';   // tools/leikkaa_kiviaskeleet.py
import askelPuuMp3 from '../assets/audio/askel_puu.mp3';   // puuaskeleet ja uinti: tools/leikkaa_puu_uinti.py
import uintiMp3 from '../assets/audio/uinti.mp3';
import sadeTihkuMp3 from '../assets/audio/sade_tihku.mp3';   // sade: tools/leikkaa_sade.py
import sadeMp3 from '../assets/audio/sade.mp3';
import sadeRankkaMp3 from '../assets/audio/sade_rankka.mp3';
import loiskeMp3 from '../assets/audio/loiske.mp3';           // tools/leikkaa_loiske.py
import rapinaWav from '../assets/audio/rapina.wav';
import haukkuWav from '../assets/audio/susi_haukku.wav';     // tools/leikkaa_haukku.py
import linnutTaustaMp3 from '../assets/audio/linnut_tausta.mp3';   // käyttäjän antamat linnut: tools/leikkaa_linnut.py
import linnutLauluMp3 from '../assets/audio/linnut_laulu.mp3';
import varisMp3 from '../assets/audio/varis.mp3';
import korppiMp3 from '../assets/audio/korppi.mp3';
import harakkaMp3 from '../assets/audio/harakka.mp3';
import kuukkeliMp3 from '../assets/audio/kuukkeli.mp3';
import rasahdusMp3 from '../assets/audio/rasahdus.mp3';   // käyttäjän antamat napsahdukset ja lehtien kahina: tools/leikkaa_rasahdus.py
import kahinaMp3 from '../assets/audio/kahina.mp3';
import ulvontaMp3 from '../assets/audio/susi_ulvonta.mp3';   // käyttäjän antamat ulvonnat: tools/leikkaa_ulvonta.py
import karttaWav from '../assets/audio/kartta.wav';             // käyttäjän antamat paperiäänet, leikattu: tools/leikkaa_kartta.py
import valmSahaMp3 from '../assets/audio/valmistus_saha.mp3'; // ja lopun vetoketju (leikattu kahtia, v0.36.0)

import { A, aseta, onAsetus } from './asetukset.js';

// Valikon äänitasot (master 0.5 päälle). Musiikki noin -35 dBFS RMS (huiput -25), painalluksen huippu noin -16 dBFS.
// Hover on vieno (huippu noin -25 dBFS), koska se toistuu hiirtä liikutellessa. Ks. LOKI v0.30.15-16.
export const MENU_VOL = { music: 0.25, tausta: 0.26, hover: 0.07, press: 0.17, setting: 0.17, bagOpen: 0.67, bagClose: 0.42, craft: 0.6, saw: 0.9, map: 0.17, alue: 1 };   // valmistus (rasahdus ja sahaus): huiput noin -12 / -9 dBFS, samaa tasoa kuin vasara ja ovi   // reppu: huiput n. -26 / -22 dBFS
// Nyrkin iskut: 16 ääntä samassa tiedostossa 0,3 s:n välein, 0-7 tummia (elävään), 8-15 kirkkaita (myös puuhun ja kiveen)
const ISKU = { jako: 0.3, kesto: 0.27, n: 16, kirkas: 8 };
export class Sfx {
  constructor() {
    this.ctx = null; this.ACH_VOL = 0.45; this.taustalla = false;
    onAsetus((k) => { if (!k || ['aanet', 'paa', 'musiikki', 'tehosteet', 'ymparisto', 'valikot', 'tausta'].includes(k)) this.tasot(); });
    const t = () => { const v = document.hidden || !document.hasFocus(); if (v !== this.taustalla) { this.taustalla = v; this.tasot(0.25); } };
    addEventListener('blur', t); addEventListener('focus', t); document.addEventListener('visibilitychange', t);
  }

  // Säätimet (asetukset, 0-100) väylien voimakkuuksiksi. Säätimen arvo 70 = äänten suunniteltu taso (päävoimakkuudella 100),
  // käyrä on loiva alhaalta niin kuin kuulo.
  tasot(sek = 0.03) {
    this.taustaTaso();
    if (!this.ctx) return;
    const t = this.ctx.currentTime, k = (v, n) => Math.pow(v / n, 1.7), pois = !A.aanet || (A.tausta && this.taustalla);
    for (const [g, v] of [[this.master, pois ? 0 : 0.5 * k(A.paa, 100)], [this.musV, k(A.musiikki, 70)], [this.tehV, k(A.tehosteet, 70)], [this.ympV, k(A.ymparisto, 70)], [this.uiV, k(A.valikot, 70)]]) {
      g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, sek);
    }
  }

  // world = false: vain äänikonteksti valikon ääniä varten; maailman äänet (tuuli, humina, sade) käynnistyvät
  // vasta pelin alkaessa.
  init(world = true) {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch { return; }
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(this.ctx.destination);
      // Maailman äänien väylä: alipäästösuodin + vaimennus. Kun jokin käyttöliittymä on auki (reppu, tulevaisuudessa
      // arkku, työpöytä…), maailma kuuluu kuin seinän takaa. Käyttöliittymän omat äänet menevät suoraan masteriin.
      this.worldF = this.ctx.createBiquadFilter(); this.worldF.type = 'lowpass'; this.worldF.frequency.value = 20000; this.worldF.Q.value = 0.6;
      this.worldG = this.ctx.createGain(); this.worldG.gain.value = 1;
      this.worldF.connect(this.worldG); this.worldG.connect(this.master);
      // omat väylät säätimille: tehosteet ja ympäristö kulkevat maailman väylän läpi, musiikki ja käyttöliittymä eivät
      const vayla = (d) => { const g = this.ctx.createGain(); g.connect(d); return g; };
      this.tehV = vayla(this.worldF); this.ympV = vayla(this.worldF); this.musV = vayla(this.master); this.uiV = vayla(this.master);
      this.tasot(0.001);
      this.out = this.tehV; this.muffled = false;
      this.ui = {};
      for (const [k, bin] of [['naps', napsWav], ['vasara', vasaraWav], ['hajoaminen', hajoaminenWav], ['kartta', karttaWav], ['ovi', oviWav], ['arkku', arkkuMp3], ['risu', risuWav], ['murikka', murikkaWav], ['syonti', syontiWav], ['murina', hiisiMurinaMp3], ['rasahdus', rasahdusMp3], ['kahina', kahinaMp3], ['ulvonta', ulvontaMp3], ['haukku', haukkuWav], ['askelRuoho', askelRuohoWav], ['askelVesi', askelVesiMp3], ['askelSuo', askelSuoWav], ['askelPuu', askelPuuMp3], ['askelKivi', askelKiviMp3], ['uinti', uintiMp3], ['rapinat', rapinaWav], ['loiske', loiskeMp3], ['susimur', susiMurinaMp3], ['arahdys', arahdysWav], ['saavutus', saavutusMp3], ['uusiAlue', uusiAlueMp3], ['reppuAuki', reppuAukiMp3], ['reppuKiinni', reppuKiinniMp3], ['valmRasahdus', valmRasahdusMp3], ['valmSaha', valmSahaMp3], ['iskut', iskutWav], ['huitaisu', huitaisuWav]]) {
        this.ui[k] = this.ctx.decodeAudioData(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)).catch(() => null);
        if (['iskut', 'huitaisu', 'vasara', 'hajoaminen', 'kartta', 'ovi', 'arkku', 'risu', 'murikka', 'syonti', 'murina', 'rasahdus', 'kahina', 'ulvonta', 'haukku', 'susimur', 'arahdys', 'askelRuoho', 'askelVesi', 'askelSuo', 'askelPuu', 'askelKivi', 'uinti', 'rapinat', 'loiske'].includes(k)) this.ui[k].then((b) => { this[['vasara', 'hajoaminen', 'kartta', 'ovi', 'arkku', 'risu', 'murikka', 'syonti', 'murina', 'rasahdus', 'kahina', 'ulvonta', 'haukku', 'susimur', 'arahdys', 'askelRuoho', 'askelVesi', 'askelSuo', 'askelPuu', 'askelKivi', 'uinti', 'rapinat', 'loiske'].includes(k) ? k + 'B' : k] = b; });   // valmiina heti osumahetkellä
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (world && !this.worldOn) { this.worldOn = true; this.startWorld(); }
  }

  // Käyttöliittymän ääni: naps (hiiri painikkeen päälle, selaus), klikkaus (painallus), asetus (asetuksen muutos)
  // tai saavutus
  uiSound(name, vol) {
    const matala = name === 'klikkaus' || name === 'asetus'; if (matala) name = 'naps';   // painallus on osoitusääni matalampana
    if (!this.ctx || !this.ui[name]) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.ui[name].then((buf) => {
      if (!buf || this.ctx.state !== 'running') return;
      const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
      src.buffer = buf; g.gain.value = vol; if (matala) src.playbackRate.value = 0.68;
      src.connect(g); g.connect(this.uiV); src.start(); (this.uiG ||= {})[name] = g;
    });
  }
  uiVaiti(...nimet) { for (const n of nimet) this.uiG?.[n]?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04); }   // keskeytynyt ääni häipyy

  // Kartan paperi: viisi avausta (0,95 s) ja niiden perässä kolme sulkemista (0,45 s). Sama ei soi kahdesti peräkkäin.
  kartta(auki) {
    if (!this.ctx || !this.karttaB || this.ctx.state !== 'running') return;
    const n = auki ? 5 : 3, k = auki ? 'karttaA' : 'karttaS', i = this[k] = ((this[k] ?? (Math.random() * n) | 0) + 1 + ((Math.random() * (n - 1)) | 0)) % n;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), t = this.ctx.currentTime, r = 0.95 + Math.random() * 0.1;
    this.karttaG?.gain.setTargetAtTime(0, t, 0.02);   // edellinen paperi vaikenee, jos karttaa avataan ja suljetaan nopeasti
    this.karttaG = g; s.buffer = this.karttaB; s.playbackRate.value = r; g.gain.value = MENU_VOL.map * (0.9 + Math.random() * 0.2);
    s.connect(g); g.connect(this.uiV); s.start(t, auki ? i * 0.95 : 4.75 + i * 0.45, auki ? 0.95 : 0.45);
  }

  // Valikkomusiikki: oma tiedosto pelin vieressä (saraja-valikko.mp3). Jatkuu siitä, mihin se viimeksi jäi.
  menuMusic(on) {
    if (on) this.taustaMusiikki(false, false, 1.2);
    if (this.worldOn) { const t = this.ctx.currentTime, g = this.worldG.gain; g.cancelScheduledValues(t); g.setTargetAtTime(on ? 0 : 1, t, 0.4); }   // päävalikossa maailma ei kuulu
    if (on) {
      if (!this.ctx || this.musOn) return;
      if (!this.musEl) { this.musEl = new Audio('saraja-valikko.mp3'); this.musEl.loop = true; }
      this.musOn = true; this.taustaTaso(); this.musEl.play().catch(() => { this.musOn = false; });
    } else { if (!this.musOn) return; this.musOn = false; }
    const alku = this.musW || 0, loppu = on ? 1 : 0, t0 = performance.now(); clearInterval(this.musI);
    this.musI = setInterval(() => { const u = Math.min(1, (performance.now() - t0) / (on ? 2500 : 1500)); this.musW = alku + (loppu - alku) * u; this.taustaTaso(); if (u === 1) { clearInterval(this.musI); if (!on) this.musEl.pause(); } }, 50);
  }
  // Pelin taustamusiikki: oma tiedosto pelin vieressä (saraja-aarnimetsa.mp3), ladataan vasta, kun sitä tarvitaan. Ei kulje äänikontekstin
  // kautta, koska selain mykistäisi koneelta avatun tiedoston; voimakkuus lasketaan samoista säätimistä. Palauttaa, alkoiko kappale.
  taustaMusiikki(on, kierto = false, sek = on ? 6 : 5) {
    if (on) {
      if (!this.tauEl) { this.tauEl = new Audio('saraja-aarnimetsa.mp3'); this.tauEl.addEventListener('ended', () => { this.taustaSoi = false; }); this.tauEl.addEventListener('error', () => { this.taustaSoi = false; }); }
      const e = this.tauEl; e.loop = kierto; if (e.paused) { try { e.currentTime = 0; } catch { /* ei vielä ladattu */ } this.tauW = 0; }
      this.taustaSoi = true; this.taustaTaso(); e.play().catch(() => { this.taustaSoi = false; });
    } else if (!this.taustaSoi) return false;
    else this.taustaSoi = false;
    const alku = this.tauW || 0, loppu = on ? 1 : 0, t0 = performance.now(); clearInterval(this.tauI);
    this.tauI = setInterval(() => { const u = Math.min(1, (performance.now() - t0) / (sek * 1000)); this.tauW = alku + (loppu - alku) * u; this.taustaTaso(); if (u === 1) { clearInterval(this.tauI); if (!on) this.tauEl.pause(); } }, 50);
    return true;
  }
  taustaTaso() {
    const k = (v, n) => Math.pow(v / n, 1.7), m = !A.aanet || (A.tausta && this.taustalla) ? 0 : 0.5 * k(A.paa, 100) * k(A.musiikki, 70);
    if (this.musEl) this.musEl.volume = Math.min(1, m * MENU_VOL.music * (this.musW || 0));
    if (this.tauEl) this.tauEl.volume = Math.min(1, m * MENU_VOL.tausta * (this.tauW || 0) * (this.hilj ?? 1));
  }
  ramp(gain, v, sec) {
    const t = this.ctx.currentTime, g = gain.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + sec);
  }

  startWorld() {
    const len = this.ctx.sampleRate * 2;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.startWind();
    this.startAmbience();
    this.puraLinnut();
  }

  setRain(level, sisalla = false) {   // sisalla: katto vaimentaa ja pyöristää sateen (ohje 535)
    if (!this.ctx || !this.ympV) return;
    if (!this.sade) { if (level < 0.02) return; this.aloitaSade(); }
    const T = this.ctx.currentTime; if (T < this.sadeT) return; this.sadeT = T + 0.2;
    this.sadeS.frequency.setTargetAtTime(sisalla ? 1500 : 18000, T, 0.25);
    const liuku = (a, b) => { const t = Math.min(1, Math.max(0, (level - a) / (b - a))); return t * t * (3 - 2 * t) * Math.PI / 2; }, a = liuku(0.25, 0.55), b = liuku(0.7, 0.98);
    const v = Math.min(1, level / 0.08) * 10 ** ((17 * level - 21) / 20);   // noin -43 dB tihkulla, -35 dB sateella ja -28 dB myrskyssä
    [Math.cos(a), Math.sin(a) * Math.cos(b), Math.sin(b)].forEach((k, i) => this.sade[i].gain.setTargetAtTime(k * v, T, 0.8));
  }
  // Kolme nauhaa soi yhtä aikaa: tihku, sade ja rankkasade. Voimakkuus liu'uttaa niiden välillä (ohje 463).
  aloitaSade() {
    this.sadeT = 0; this.sadeS = this.ctx.createBiquadFilter(); this.sadeS.type = 'lowpass'; this.sadeS.frequency.value = 18000; this.sadeS.connect(this.ympV);
    this.sade = [sadeTihkuMp3, sadeMp3, sadeRankkaMp3].map((bin) => {
      const g = this.ctx.createGain(); g.gain.value = 0; g.connect(this.sadeS);
      this.ctx.decodeAudioData(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)).then((B) => {
        const s = this.ctx.createBufferSource(); s.buffer = B; s.loop = true; s.loopStart = 0.25; s.loopEnd = 20.25; s.connect(g); s.start(0, 0.25 + Math.random() * 19);
      }).catch(() => null);
      return g;
    });
  }

  // Metsän humina: saumaton silmukka, voimakkuutta ohjaa peli (metsän tiheys, puuskat)
  startAmbience() {
    this.ambGain = this.ctx.createGain();
    this.ambGain.gain.value = 0;
    this.ambGain.connect(this.ympV);
    const buf = huminaMp3.buffer.slice(huminaMp3.byteOffset, huminaMp3.byteOffset + huminaMp3.byteLength);
    this.ctx.decodeAudioData(buf).then((audio) => {
      const src = this.ctx.createBufferSource();
      src.buffer = audio; src.loop = true;
      src.connect(this.ambGain);
      src.start(0, Math.random() * audio.duration);
    }).catch(() => { /* ei ääntä, peli toimii silti */ });
  }

  // level 0..1 humina, gust 0..1 synteettinen tuulikohina
  setWind(level, gust) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (this.ambGain) this.ambGain.gain.setTargetAtTime(level, t, 1.2);
    if (this.windGain) this.windGain.gain.setTargetAtTime(0.03 + gust * 0.06, t, 0.8);
  }

  // ---------- linnut (ohje 471, milloin mikin kuuluu: lintuaanet.js) ----------
  puraLinnut() {
    this.linnut = {}; this.linG = this.ctx.createGain(); this.linG.gain.value = 0; this.linG.connect(this.ympV);
    const pura = (bin, fn) => this.ctx.decodeAudioData(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)).then(fn).catch(() => null);
    pura(linnutTaustaMp3, (B) => { const s = this.ctx.createBufferSource(); s.buffer = B; s.loop = true; s.loopStart = 0.25; s.loopEnd = 55.25; s.connect(this.linG); s.start(0, 0.25 + Math.random() * 54); });
    for (const [k, bin] of [['laulu', linnutLauluMp3], ['varis', varisMp3], ['korppi', korppiMp3], ['kuukkeli', kuukkeliMp3], ['harakka', harakkaMp3]]) pura(bin, (B) => { this.linnut[k] = B; });
  }
  setLinnut(v) { if (this.ctx && this.linG) this.linG.gain.setTargetAtTime(v, this.ctx.currentTime, 2.5); }
  // Yksi lintu ääntelee: v = kuuluvuus 0-1 (kaukaa kuuluu hiljempaa ja tummempana), pan = -1 vasen, 1 oikea, tausta = ympäristön väylään
  // kaiku = tummuva kaiku runkojen välistä (aarnimetsä)
  lintu(laji, v, pan = 0, tausta = false, kaiku = false) {
    const B = this.linnut?.[laji]; if (!B) return;
    const [jako, n, sarja, vali, rate, taso] = { laulu: [2.17, 1, [1, 1], 0, 1, 0.3], varis: [0.75, 7, [2, 4], 0.66, 1, 0.34], korppi: [0.7, 4, [1, 3], 0.78, 0.86, 0.34], kuukkeli: [0.6, 14, [2, 5], 0.52, 1.08, 0.22], harakka: [1.6, 11, [1, 2], 1.5, 1, 0.3] }[laji];
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(), r0 = rate * (0.95 + Math.random() * 0.1), m = sarja[0] + ((Math.random() * (sarja[1] - sarja[0] + 1)) | 0), M = this.linI || (this.linI = {});
    f.type = 'lowpass'; f.frequency.value = 3400 + 10000 * v * v; g.gain.value = taso * v; p.pan.value = Math.max(-0.85, Math.min(0.85, pan * 0.85));
    f.connect(g); g.connect(p); p.connect(tausta ? this.ympV : this.out);
    if (kaiku) for (const [aika, k] of [[0.31, 0.34], [0.67, 0.16]]) { const d = c.createDelay(1), h = c.createBiquadFilter(), q = c.createGain(); d.delayTime.value = aika; h.type = 'lowpass'; h.frequency.value = 1500; q.gain.value = k; p.connect(d); d.connect(h); h.connect(q); q.connect(tausta ? this.ympV : this.out); }
    let t = c.currentTime + 0.01;
    for (let k = 0; k < m; k++) {
      const i = M[laji] = n < 2 ? 0 : ((M[laji] ?? (Math.random() * n) | 0) + 1 + ((Math.random() * (n - 1)) | 0)) % n, s = c.createBufferSource(), e = c.createGain();   // sama ääni ei toistu peräkkäin
      s.buffer = B; s.playbackRate.value = r0 * (0.98 + Math.random() * 0.04); e.gain.value = 0.8 + Math.random() * 0.3; s.connect(e); e.connect(f); s.start(t, i * jako, jako - 0.01); t += (vali / r0) * (0.95 + Math.random() * 0.35);
    }
  }

  // Sumennus päälle/pois (pehmeä liuku). Kutsutaan joka ruutu; tekee jotain vain tilan vaihtuessa.
  setMuffle(on) {
    if (!this.ctx || on === this.muffled) return;
    this.muffled = on;
    const t = this.ctx.currentTime;
    this.worldF.frequency.cancelScheduledValues(t); this.worldG.gain.cancelScheduledValues(t);
    this.worldF.frequency.setTargetAtTime(on ? 520 : 20000, t, on ? 0.09 : 0.18);
    this.worldG.gain.setTargetAtTime(on ? 0.55 : 1, t, on ? 0.09 : 0.18);
  }
  // fn:n soittamat äänet ohittavat maailman väylän (käyttöliittymän naksut, valmistuksen ääni)
  asUi(fn) {
    if (!this.ctx) return;
    const o = this.out; this.out = this.uiV;
    try { fn(); } finally { this.out = o; }
  }

  // Ääni maailman paikasta (ohje 602): sfx.paikasta(pos).ulvonta(v) soi stereona oikeasta suunnasta. pos voi olla liikkuva vektori, jolloin
  // ääni seuraa sitä. kanto = etäisyys (m), jolla ääni häviää kokonaan; ilman sitä kutsuja on jo laskenut voimakkuuden etäisyydestä.
  paikasta(pos, kanto = 0) {
    return new Proxy(this, { get: (t, k) => typeof t[k] !== 'function' ? t[k] : (...a) => {
      if (!t.ctx || !t.out) return t[k](...a);
      const c = t.ctx, q = { pos, kanto, p: c.createStereoPanner(), f: c.createBiquadFilter(), g: c.createGain(), t: c.currentTime + 6 };
      q.f.type = 'lowpass'; q.f.Q.value = 0.3; q.f.connect(q.g); q.g.connect(q.p); q.p.connect(t.out); t.suuntaa(q, true); (t.paikat ||= []).push(q);
      const o = t.out; t.out = q.f; try { return t[k](...a); } finally { t.out = o; }
    } });
  }
  // Suunta kameran mukaan: sivulta kuuluva painottuu sille kaiuttimelle, takaa ja kaukaa tuleva on tummempi
  suuntaa(q, heti = false) {
    const K = this.korva; if (!K) { q.f.frequency.value = 20000; return; }
    const dx = q.pos.x - K.x, dz = q.pos.z - K.z, d = Math.hypot(dx, dz), l = Math.min(1, d / 3), e = d > 0.01 ? (dx * K.ex + dz * K.ez) / d : 1, o = d > 0.01 ? (-dx * K.ez + dz * K.ex) / d : 0;
    const pan = o * l * 0.85, g = 1.2 * (q.kanto ? Math.max(0, 1 - d / q.kanto) ** 1.5 : 1), hz = Math.max(700, 20000 * Math.exp(-d / 38) * (1 - 0.45 * l * Math.max(0, -e)));
    if (heti) { q.p.pan.value = pan; q.g.gain.value = g; q.f.frequency.value = hz; return; }
    const t = this.ctx.currentTime; q.p.pan.setTargetAtTime(pan, t, 0.05); q.g.gain.setTargetAtTime(g, t, 0.05); q.f.frequency.setTargetAtTime(hz, t, 0.05);
  }
  // joka ruudussa: kuulija on pelaajan kohdalla ja katsoo kameran suuntaan
  kuuntele(pos, ex, ez) {
    const l = Math.hypot(ex, ez) || 1, K = (this.korva ||= {}); K.x = pos.x; K.z = pos.z; K.ex = ex / l; K.ez = ez / l;
    if (this.paikat?.length) this.paikat = this.paikat.filter((q) => { if (this.ctx.currentTime > q.t) { q.p.disconnect(); return false; } this.suuntaa(q); return true; });
  }

  toggleMute() {
    aseta('aanet', !A.aanet);
    return !A.aanet;
  }

  noise(dur, freq, q, vol, type = 'bandpass', delay = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.out);
    src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }

  tone(freq, dur, type, vol, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.out);
    o.start(t); o.stop(t + dur + 0.05);
  }

  startWind() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf; src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 380;
    const g = this.ctx.createGain(); g.gain.value = 0.05;
    this.windGain = g;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.08;
    const lg = this.ctx.createGain(); lg.gain.value = 0.035;
    lfo.connect(lg); lg.connect(g.gain);
    src.connect(f); f.connect(g); g.connect(this.ympV);
    src.start(); lfo.start();
  }

  swish() { this.noise(0.15, 1800, 0.8, 0.05, 'bandpass'); }
  torju() { this.noise(0.07, 2400, 2.2, 0.36); this.tone(520, 0.16, 'triangle', 0.15, 300); this.tone(1180, 0.09, 'square', 0.03); }   // oikea-aikainen torjunta
  // Nyrkin huitaisu ja osuma. Joka kerta eri isku (sama ei toistu ennen kuin muut on soitettu), ja korkeus, voimakkuus ja
  // sävy vaihtelevat. aine: 'liha' | 'puu' | 'kivi'; koko < 1 = iso ja tumma kohde. Palauttaa false, jos ääntä ei ole.
  nayte(buf, rate, vol, off, dur, f, type, gain, q = 0.8) {
    const s = this.ctx.createBufferSource(), e = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = buf; s.playbackRate.value = rate; e.type = type; e.frequency.value = f; e.Q.value = q; e.gain.value = gain; g.gain.value = vol;
    s.connect(e); e.connect(g); g.connect(this.out); s.start(this.ctx.currentTime, off, dur);
  }
  huitaisuNyrkki() {
    if (!this.ctx || !this.huitaisu) { this.swish(); return; }
    this.nayte(this.huitaisu, 1.15 + Math.random() * 0.3, 0.045 + Math.random() * 0.018, 0, 1, 900, 'peaking', (Math.random() - 0.5) * 8);
  }
  lyonti(aine, koko = 1) {
    if (!this.ctx || !this.iskut) return false;
    const now = this.ctx.currentTime;
    if (now - (this.iskuT ?? -1) < 0.03) return true;   // sama isku moneen kohteeseen: yksi ääni
    this.iskuT = now;
    const kova = aine !== 'liha', pussi = (this.pussit ||= {}), k = kova ? 'kova' : 'liha';
    if (!pussi[k]?.length) {
      const P = Array.from({ length: kova ? ISKU.n - ISKU.kirkas : ISKU.n }, (_, i) => (kova ? ISKU.kirkas : 0) + i);
      for (let i = P.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [P[i], P[j]] = [P[j], P[i]]; }
      if (P[P.length - 1] === this.iskuI) P.reverse();
      pussi[k] = P;
    }
    const i = this.iskuI = pussi[k].pop(), r = koko * (0.91 + Math.random() * 0.2) * (aine === 'kivi' ? 1.18 : 1), v = 0.27 + Math.random() * 0.08;
    this.nayte(this.iskut, r, v, i * ISKU.jako, ISKU.kesto, kova ? (aine === 'puu' ? 420 : 2400) : 170, kova ? 'peaking' : 'lowshelf', kova ? 4 + Math.random() * 5 : Math.random() * 5 - 2, 1.2);
    return true;
  }
  chop() { if (this.nyrkki && this.lyonti('puu')) return; this.noise(0.12, 900, 1.2, 0.42); this.tone(140, 0.08, 'square', 0.07); }
  // Rakentaminen: kaksi nopeaa vasaraniskua (neljä paria, sama ei toistu peräkkäin). Purkaminen: puu hajoaa, kaksi ääntä vuorotellen.
  vasara() {
    if (!this.ctx || !this.vasaraB) { this.chop(); return; }
    this.vasaraI = ((this.vasaraI ?? 0) + 1 + ((Math.random() * 3) | 0)) % 4;
    this.nayte(this.vasaraB, 1.22 + Math.random() * 0.12, 0.3 + Math.random() * 0.05, this.vasaraI * 0.6, 0.6, 500, 'peaking', (Math.random() - 0.5) * 5);
  }
  hajoaa(v = 1) {
    if (!this.ctx || !this.hajoaminenB) { this.chop(); return; }
    this.hajoaaI = 1 - (this.hajoaaI ?? ((Math.random() * 2) | 0));
    this.nayte(this.hajoaminenB, 0.96 + Math.random() * 0.1, 0.36 * v, this.hajoaaI * 1.3, 1.3, 400, 'peaking', (Math.random() - 0.5) * 4);
  }
  // Ovi: neljä avausta ja neljä sulkemista (1,1 s kukin), sama ei soi kahdesti peräkkäin. ohi (s) = kuinka pitkällä kääntyminen jo on,
  // kun raollaan oleva ovi suljetaan: paukahdus osuu silti hetkeen, jolloin ovi on kiinni.
  ovi(auki, ohi = 0) {
    if (!this.ctx || !this.oviB) { this.chop(); return; }
    const k = auki ? 'oviA' : 'oviS', i = this[k] = ((this[k] ?? (Math.random() * 4) | 0) + 1 + ((Math.random() * 3) | 0)) % 4;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), t = this.ctx.currentTime, o = auki ? 0 : Math.min(0.42, ohi);
    this.oviG?.gain.setTargetAtTime(0, t, 0.02); this.oviG = g;
    s.buffer = this.oviB; s.playbackRate.value = 0.96 + Math.random() * 0.08; g.gain.value = 0.23 * (0.9 + Math.random() * 0.2);
    s.connect(g); g.connect(this.out); s.start(t, (auki ? 0 : 4.4) + i * 1.1 + o, 1.1 - o);
  }
  // Arkku: käyttäjän antama nauha soi sellaisenaan (ohje 551). Alussa avaus, 3,53 s kohdalla sulkeminen; ei sävelkorkeuden eikä sävyn
  // muutoksia, vain katkaisukohdat pehmenevät. Soi käyttöliittymän väylällä, koska maailma vaimenee arkun ollessa auki.
  arkku(auki) {
    if (!this.ctx || !this.arkkuB) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), t = this.ctx.currentTime, [alku, kesto] = auki ? [0.375, 1.1] : [3.53, 1.0], V = 0.42;
    if (this.arkkuG) { this.arkkuG.gain.cancelScheduledValues(t); this.arkkuG.gain.setTargetAtTime(0, t, 0.02); } this.arkkuG = g;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(V, t + 0.005); g.gain.setValueAtTime(V, t + kesto - 0.2); g.gain.linearRampToValueAtTime(0, t + kesto);
    s.buffer = this.arkkuB; s.connect(g); g.connect(this.uiV); s.start(t, alku, kesto);
  }
  stone() { if (this.nyrkki && this.lyonti('kivi')) return; this.noise(0.09, 2600, 2, 0.36); this.tone(900, 0.05, 'square', 0.035); }
  // lapio: terä suhahtaa multaan, ja multa putoaa (nosto) tai polku tamppautuu
  lapio(tapa) {
    const v = 0.9 + Math.random() * 0.2; this.noise(0.16, 1500 * v, 0.7, 0.2, 'bandpass'); this.noise(0.12, 260 * v, 0.8, 0.5, 'lowpass', 0.02);
    if (tapa === 'pelto') { this.noise(0.2, 520 * v, 0.7, 0.3, 'lowpass', 0.1); this.noise(0.16, 900 * v, 0.8, 0.1, 'bandpass', 0.2); } else if (tapa === 'polku') this.noise(0.1, 190 * v, 0.8, 0.5, 'lowpass', 0.14); else for (let i = 0; i < 3; i++) this.noise(0.09, (700 - i * 130) * v, 0.7, 0.16 - i * 0.03, 'lowpass', 0.2 + i * 0.06 + Math.random() * 0.03);
  }
  // tulenteko: vesi kuumalle kivelle sihisee höyrynä, ja kallio halkeaa ritisten ja paukahtaen
  hiss() { this.noise(1.6, 4200, 0.5, 0.55, 'highpass'); this.noise(0.5, 600, 0.6, 0.4, 'lowpass'); }
  crack() { for (let i = 0; i < 5; i++) this.noise(0.05 + i * 0.01, 1800 - i * 220, 2.5, 0.7 - i * 0.08, 'bandpass', 0.25 + i * 0.09 + Math.random() * 0.05); this.tone(70, 0.5, 'triangle', 0.35, 35, 0.3); }
  pour() { this.noise(0.7, 900, 0.8, 0.35, 'lowpass'); this.noise(0.5, 2400, 1, 0.12, 'bandpass', 0.1); }
  fell() { this.noise(0.9, 300, 0.7, 0.6, 'lowpass'); this.tone(90, 0.6, 'triangle', 0.25, 40); }
  hit() { if (this.nyrkki && this.lyonti('liha', this.koko)) return; const p = Math.min(1.2, (this.paino || 14) / 36); this.tone(108 - 22 * p, 0.1 + 0.08 * p, 'sine', 0.3 * p, 44); this.noise(0.08, 240, 0.8, 0.4 * p, 'lowpass');   // raskas ase jysähtää
    this.tone(220, 0.15, 'sawtooth', 0.13, 70); this.noise(0.1, 700, 1, 0.24); }
  splat() { this.noise(0.5, 320, 0.6, 1.1, 'lowpass'); this.noise(0.28, 1400, 1.2, 0.6, 'bandpass', 0.03); this.tone(62, 0.35, 'sine', 0.5, 28); this.noise(0.35, 700, 2.5, 0.35, 'bandpass', 0.12); }   // läts
  kilpeen(v) { this.tone(112, 0.2, 'sine', 0.4 * v, 46); this.tone(230, 0.07, 'triangle', 0.16 * v, 130); this.noise(0.11, 480, 0.9, 0.5 * v); this.noise(0.05, 1500, 1.4, 0.16 * v); }   // isku kumahtaa kilpeen
  hurt() { this.tone(320, 0.22, 'square', 0.11, 110); }
  // hiiden karjaisu: matala, rosoinen ja pitkä; v = voimakkuus etäisyydestä 0..1
  roar(v) {
    this.tone(88, 1.5, 'sawtooth', 0.2 * v, 44); this.tone(131, 1.3, 'sawtooth', 0.12 * v, 58, 0.05); this.tone(61, 1.7, 'square', 0.08 * v, 36, 0.05);
    this.noise(1.4, 520, 0.9, 0.4 * v, 'bandpass'); this.noise(1.1, 1300, 1.4, 0.16 * v, 'bandpass', 0.1); this.noise(0.9, 240, 0.7, 0.35 * v, 'lowpass', 0.6);
  }
  // varusteen vaihdon naksahdus ja vaanijan matala hengitys
  twig(v) { this.noise(0.05, 2300, 1.6, 0.5 * v); this.noise(0.09, 900, 1.2, 0.4 * v, 'bandpass', 0.03); if (Math.random() < 0.5) this.noise(0.05, 1700, 1.5, 0.3 * v, 'bandpass', 0.16); this.noise(0.4, 500, 0.6, 0.1 * v, 'lowpass', 0.05); }
  // Pimeän metsän rasahdus ja lehtien kahina. Mitattu aarnimetsän musiikkia vasten: napsahduksen kärki nousee sen yli, muuten jäädään alle (ohjeet 627 ja 632)
  rasahdus(v) { this.pala('rasahdusB', 0, 0.8, 7, 0.5 * v, 'rasahdus'); }
  kahina(v) { this.pala('kahinaB', 0, 2.2, 2, 0.36 * v, 'kahina'); }
  // Säikäytykset (rasahdukset.js): paksu oksa katkeaa, ja nopeat askeleet pensaikossa
  katkeaa(v) { this.pala('rasahdusB', 0, 0.8, 7, 1.0 * v, 'rasahdus', 0.72); this.pala('rasahdusB', 0, 0.8, 7, 0.7 * v, 'rasahdus', 0.9, 0.8, 0.06); this.pala('rasahdusB', 0, 0.8, 7, 0.45 * v, 'rasahdus', 1.05, 0.8, 0.15); this.noise(0.16, 190, 0.8, 0.5 * v, 'lowpass'); }
  ryntays(v) { this.pala('kahinaB', 0.5, 2.2, 2, 1.15 * v, 'kahina', 1.25, 0.26); this.noise(0.1, 150, 0.8, 0.55 * v, 'lowpass'); }
  // Musiikki ja tuuli painuvat hetkeksi lähes kuulumattomiin ja palaavat hitaasti
  hiljenna(sek) {
    this.hiljT = performance.now(); this.hiljS = sek * 1000; if (this.hiljI) return;
    this.hiljI = setInterval(() => { const t = performance.now() - this.hiljT, u = t < this.hiljS ? Math.max(0.12, (this.hilj ?? 1) - 0.05) : (this.hilj ?? 1) + 0.012; this.hilj = Math.min(1, u); this.taustaTaso(); if (this.hilj >= 1) { clearInterval(this.hiljI); this.hiljI = 0; } }, 50);
  }
  breath(v) { this.noise(0.9, 420, 1.6, 0.22 * v); this.noise(1.2, 300, 1.4, 0.2 * v, 'bandpass', 1.0); this.tone(54, 1.0, 'sawtooth', 0.035 * v, 46, 1.0); }
  // hiiden rauhallinen murina: kuusi versiota, sama ei soi kahdesti peräkkäin. v = läheisyys 0..1 (kaukaa tummempi), koko = hiiden koko.
  // Palauttaa funktion, joka vaimentaa murinan (hiisi huomasi pelaajan tai kuoli).
  hiisimurina(v, koko = 1) {
    if (!this.ctx || !this.murinaB) return null;
    const i = this.murinaI = ((this.murinaI ?? (Math.random() * 6) | 0) + 1 + ((Math.random() * 5) | 0)) % 6, c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.murinaB; s.playbackRate.value = (0.94 + Math.random() * 0.12) / Math.sqrt(koko); f.type = 'lowpass'; f.frequency.value = 500 + 5500 * v * v; g.gain.value = 0.75 * v * (0.85 + Math.random() * 0.3);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t, i * 3, 2.95);
    return () => g.gain.setTargetAtTime(0, c.currentTime, 0.12);
  }
  shriek(v) { this.tone(620, 0.8, 'sawtooth', 0.12 * v, 240); this.tone(930, 0.55, 'sawtooth', 0.07 * v, 400, 0.04); this.tone(410, 0.9, 'square', 0.05 * v, 150, 0.25); this.noise(0.9, 1600, 1.2, 0.3 * v, 'bandpass'); this.noise(1.4, 3800, 0.8, 0.12 * v, 'highpass', 0.1); }   // valoon joutunut hiisi
  slam(v) { this.tone(58, 0.35, 'sine', 0.6 * v, 28); this.noise(0.25, 260, 0.7, 0.8 * v, 'lowpass'); }
  // valvottaja: kylmä, ohut ulahdus ja pitkä haukotus (väliaikaiset äänet)
  haamuhuuto(v) { this.tone(510, 1.6, 'sine', 0.13 * v, 350); this.tone(522, 1.7, 'sine', 0.11 * v, 338, 0.04); this.tone(260, 1.4, 'triangle', 0.06 * v, 170, 0.2); this.noise(1.9, 1500, 2.4, 0.2 * v, 'bandpass'); }
  // pyöveli (väliaikaiset äänet): ei karju, vaan hengittää hupun läpi. Kirves raahautuu, soi ja kumahtaa maahan.
  pyoveli(laji, v) {
    const f = { raahaus: () => { const r = 0.9 + Math.random() * 0.2; this.noise(0.5, 2500 * r, 5, 0.085 * v); this.noise(0.55, 520 * r, 1.3, 0.15 * v); },
      askel: () => { this.tone(50, 0.13, 'sine', 0.15 * v, 34); this.noise(0.1, 210, 0.8, 0.2 * v, 'lowpass'); },
      nosto: () => { this.noise(0.18, 900, 1, 0.3 * v, 'lowpass'); this.tone(1480, 0.7, 'triangle', 0.045 * v, 1455); this.tone(2310, 0.5, 'sine', 0.028 * v, 2290); this.noise(0.9, 460, 2.2, 0.3 * v, 'bandpass', 0.35); },
      Mestaus: () => { this.noise(0.95, 430, 2, 0.42 * v); this.tone(56, 0.9, 'sawtooth', 0.09 * v, 88); },
      Pyyhkaisy: () => { this.noise(0.5, 640, 1.8, 0.4 * v); this.tone(92, 0.4, 'sawtooth', 0.08 * v, 66); },
      Tyonto: () => { this.noise(0.2, 820, 1.7, 0.42 * v); this.tone(118, 0.18, 'sawtooth', 0.08 * v, 84); },
      viuhu: () => { this.noise(0.26, 620, 1.3, 0.55 * v); this.noise(0.16, 1500, 1.6, 0.22 * v, 'bandpass', 0.05); }, tuuppaus: () => this.noise(0.14, 480, 1, 0.35 * v),
      maahan: () => { this.slam(0.8 * v); this.tone(690, 0.22, 'triangle', 0.05 * v, 610); this.noise(0.12, 1500, 1.4, 0.2 * v); },
      horjahdus: () => { this.noise(0.5, 560, 1.8, 0.4 * v); this.tone(1320, 0.5, 'triangle', 0.05 * v, 1290); this.tone(104, 0.3, 'sawtooth', 0.08 * v, 58); },
      kuolee: () => { this.noise(1.4, 400, 1.8, 0.45 * v); this.tone(84, 1.2, 'sawtooth', 0.08 * v, 42); this.tone(980, 0.5, 'triangle', 0.05 * v, 940, 0.9); this.noise(0.12, 1300, 1.2, 0.22 * v, 'bandpass', 0.9); },
      rojahdus: () => this.slam(0.6 * v) }[laji]; f?.();
  }
  haukotus(v) { this.noise(1.7, 620, 2.2, 0.42 * v, 'bandpass'); this.noise(1.1, 330, 1.4, 0.4 * v, 'bandpass', 0.9); this.tone(150, 0.8, 'triangle', 0.1 * v, 210); this.tone(210, 1.4, 'triangle', 0.1 * v, 88, 0.75); }
  growl() { this.tone(75, 0.8, 'sawtooth', 0.14, 48); this.tone(110, 0.6, 'sawtooth', 0.06, 60, 0.1); }
  // susi: ulvonta, murina, leukojen naksahdus ja vinkaisu
  // Yksi haukahdus kahdeksasta, sama ei toistu peräkkäin. Sarjat kokoaa wolves.js. n = suden oma korkeus kuten ulvonnassa
  haukku(v, n = 0) {
    if (!this.ctx || !this.haukkuB) return;
    const i = this.haukkuI = ((this.haukkuI ?? (Math.random() * 8) | 0) + 1 + ((Math.random() * 7) | 0)) % 8, c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.haukkuB; s.playbackRate.value = [0.94, 1.06, 0.88, 1.12][n % 4] * (0.96 + Math.random() * 0.08); f.type = 'lowpass'; f.frequency.value = 900 + 6000 * v * v; g.gain.value = 0.5 * v * (0.8 + Math.random() * 0.35);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(c.currentTime, i * 0.42, 0.41);
  }
  // Ulvonta: kaksi nauhaa vuorotellen, joka sudella (n) oma korkeus. Kaukaa kuuluu vain matalin osa. Palauttaa katkaisun.
  ulvonta(v, n = 0) {
    if (!this.ctx || !this.ulvontaB) return null;
    const i = this.ulvontaI = 1 - (this.ulvontaI ?? (Math.random() * 2 | 0)), c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.ulvontaB; s.playbackRate.value = [0.95, 1.06, 0.89, 1.12][n % 4] * (0.98 + Math.random() * 0.04); f.type = 'lowpass'; f.frequency.value = 900 + 4600 * v * v; g.gain.value = 0.6 * v * (0.85 + Math.random() * 0.3);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(c.currentTime, i * 5.5, 5.45);
    return () => g.gain.setTargetAtTime(0, c.currentTime, 0.18);
  }
  // Pitkä murina viidestä, sama ei toistu peräkkäin. Palauttaa katkaisun.
  susimurina(v, n = 0) {
    if (!this.ctx || !this.susimurB) return null;
    const i = this.susimurI = ((this.susimurI ?? (Math.random() * 5) | 0) + 1 + ((Math.random() * 4) | 0)) % 5, c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.susimurB; s.playbackRate.value = [0.93, 1.05, 0.87, 1.1][n % 4] * (0.97 + Math.random() * 0.06); f.type = 'lowpass'; f.frequency.value = 700 + 6000 * v * v; g.gain.value = 0.75 * v * (0.85 + Math.random() * 0.3);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(c.currentTime, i * 2.2, 2.17);
    return () => g.gain.setTargetAtTime(0, c.currentTime, 0.08);
  }
  // varoitukset juuri ennen hyökkäystä: suden ärähdys, hiiden ärinä, maahisen sihahdus ja Valvottajan henkäys (väliaikaiset äänet)
  uhka(laji, v) {
    if (laji === 'susi' && this.arahdysB) {   // ärähdys ennen puraisua: kolme vuorotellen
      const i = this.arahdysI = ((this.arahdysI ?? 0) + 1 + ((Math.random() * 2) | 0)) % 3, s = this.ctx.createBufferSource(), g = this.ctx.createGain();
      s.buffer = this.arahdysB; s.playbackRate.value = 0.94 + Math.random() * 0.14; g.gain.value = 0.85 * v; s.connect(g); g.connect(this.out); s.start(this.ctx.currentTime, i * 0.6, 0.58);
    } else if (laji === 'susi') { for (let i = 0; i < 4; i++) this.tone(104 + (i % 2) * 11, 0.13, 'sawtooth', 0.09 * v, 84, i * 0.09); this.noise(0.42, 620, 1.2, 0.34 * v); }
    else if (laji === 'hiisi') { this.tone(66, 0.55, 'sawtooth', 0.15 * v, 96); this.tone(99, 0.5, 'sawtooth', 0.07 * v, 138, 0.04); this.noise(0.55, 460, 1, 0.4 * v); }
    else if (laji === 'loikka') { this.tone(52, 0.62, 'sawtooth', 0.17 * v, 128); this.tone(78, 0.58, 'sawtooth', 0.09 * v, 190, 0.04); this.noise(0.7, 360, 1.1, 0.5 * v); }   // nouseva murahdus: matalampi ja pidempi kuin kynsäisyn
    else if (laji === 'maahinen') { this.noise(0.3, 3600, 2, 0.22 * v); this.tone(720, 0.16, 'triangle', 0.08 * v, 1080, 0.08); }
    else { this.noise(0.5, 1300, 1.8, 0.4 * v); this.tone(420, 0.45, 'sine', 0.12 * v, 640); }
  }
  puraisu(v) { this.noise(0.05, 2100, 1.4, 0.55 * v); this.noise(0.22, 480, 0.9, 0.35 * v); this.tone(140, 0.18, 'sawtooth', 0.12 * v, 70); }
  susivinku(v) { this.tone(780, 0.16, 'triangle', 0.16 * v, 1250); this.tone(1200, 0.28, 'triangle', 0.13 * v, 560, 0.13); }
  // Askel: laji = 'ruoho', 'suo', 'matala' tai 'syva' (askeleet.js sekoittaa), kovalla pinnalla 'lattia', 'hirsi', 'portaat' tai 'kivi'. Sama nauhan kohta ei toistu peräkkäin.
  askel(laji, v) {
    const [k, a, jako, n, taso] = { ruoho: ['askelRuohoB', 0, 0.5, 4, 0.13], suo: ['askelSuoB', 0, 0.5, 7, 0.15], matala: ['askelVesiB', 0, 0.6, 8, 0.15], syva: ['askelVesiB', 4.8, 1, 7, 0.2], lattia: ['askelPuuB', 0, 0.5, 7, 0.2], hirsi: ['askelPuuB', 3.5, 0.5, 5, 0.19], portaat: ['askelPuuB', 6, 0.5, 8, 0.19], kivi: ['askelKiviB', 0, 0.5, 9, 0.16] }[laji];
    this.pala(k, a, jako, n, taso * v, laji);
  }
  uinti(v) { this.pala('uintiB', 0, 1, 10, 0.27 * v, 'uinti'); }   // yksi veto, huippu 0,5 s alusta
  // Veteen hyppy: v = voima 0-1. Kova vauhti = oma voimakas ääni, muuten kaksi tavallista vuorotellen
  loiskahdus(v, kova) {
    if (!this.ctx || !this.loiskeB) return;
    const i = kova ? 0 : 1 + (this.loiskeI = 1 - (this.loiskeI ?? 0)), c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.loiskeB; s.playbackRate.value = 0.94 + Math.random() * 0.12; f.type = 'lowpass'; f.frequency.value = 2200 + 9000 * v; g.gain.value = (kova ? 0.75 : 0.5) * v;
    s.connect(f); f.connect(g); g.connect(this.out); s.start(c.currentTime, i * 1.8, 1.78);
  }
  rapina(v) { this.pala('rapinatB', 0, 0.75, 3, 0.2 * v, 'rapina'); }
  pala(k, a, jako, n, v, nimi, r = 1, kesto = jako, viive = 0) {
    if (!this.ctx || !this[k]) return;
    const M = this.palaI || (this.palaI = {}), i = M[nimi] = ((M[nimi] ?? (Math.random() * n) | 0) + 1 + ((Math.random() * (n - 1)) | 0)) % n, s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = this[k]; s.playbackRate.value = r * (0.91 + Math.random() * 0.18); g.gain.value = v * (0.8 + Math.random() * 0.35);
    if (kesto < jako) { const t = this.ctx.currentTime + viive, l = kesto / s.playbackRate.value, h = g.gain.value; g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(h, t + 0.02); g.gain.setValueAtTime(h, t + l * 0.5); g.gain.linearRampToValueAtTime(0.001, t + l); }
    s.connect(g); g.connect(this.out); s.start(this.ctx.currentTime + viive, a + i * jako, kesto - 0.01);
  }
  // Risu tai kivi maasta: kaksi ääntä vuorotellen, korkeus ja voimakkuus vaihtelevat, joten peräkkäiset eivät kuulosta samalta
  poimi(k) {   // k = 'risu' tai 'murikka'
    if (!this.ctx || !this[k + 'B']) { this.pick(); return; }
    const n = k + 'I', i = this[n] = 1 - (this[n] ?? (Math.random() * 2 | 0)), s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = this[k + 'B']; s.playbackRate.value = 0.88 + Math.random() * 0.26; g.gain.value = 0.62 * (0.85 + Math.random() * 0.3);
    s.connect(g); g.connect(this.out); s.start(this.ctx.currentTime, i * 0.52, 0.51);
  }
  pick() { this.tone(660, 0.08, 'triangle', 0.25); this.tone(990, 0.1, 'triangle', 0.2, null, 0.07); }
  // eläinten hätä-äänet osumasta: hirven ähkäisy, peuran parkaisu, jäniksen kiljaisu (v = voimakkuus etäisyydestä 0..1)
  hirviparka(v) { this.tone(165, 0.55, 'sawtooth', 0.16 * v, 88); this.tone(248, 0.4, 'triangle', 0.14 * v, 120, 0.03); this.noise(0.5, 420, 0.8, 0.3 * v, 'bandpass'); this.noise(0.3, 900, 0.8, 0.16 * v, 'bandpass', 0.55); }
  peuraparka(v) { this.tone(430, 0.32, 'sawtooth', 0.09 * v, 290); this.tone(640, 0.26, 'triangle', 0.1 * v, 400, 0.02); this.noise(0.3, 1100, 1, 0.22 * v, 'bandpass'); this.noise(0.18, 1700, 0.8, 0.18 * v, 'bandpass', 0.38); }
  janisparka(v) { for (let i = 0; i < 3; i++) this.tone(1500 + i * 120, 0.13, 'triangle', 0.13 * v, 2050, i * 0.15); }
  // hirven ja peuran arkiset äänet
  nyhto(v) { this.noise(0.09, 1500, 1.4, 0.16 * v); this.noise(0.14, 2900, 0.8, 0.09 * v, 'bandpass', 0.04); }
  oksa(v) { this.noise(0.28, 3000, 0.7, 0.2 * v); this.noise(0.04, 1700, 2.2, 0.22 * v, 'bandpass', 0.05); this.noise(0.4, 4200, 0.6, 0.08 * v, 'bandpass', 0.12); }
  tomahdys(v) { this.tone(72, 0.14, 'sine', 0.4 * v, 40); this.noise(0.1, 260, 0.7, 0.4 * v, 'lowpass'); }
  hankaus(v) { this.noise(0.24, 750, 1.6, 0.26 * v); this.noise(0.12, 1900, 1.8, 0.1 * v, 'bandpass', 0.08); }
  ravistus(v) { for (let i = 0; i < 6; i++) this.noise(0.07, 850 + (i % 2) * 260, 1.2, 0.15 * v, 'bandpass', i * 0.115); }
  juonti(v) { this.noise(0.12, 700, 2.4, 0.14 * v); this.noise(0.1, 1100, 3, 0.07 * v, 'bandpass', 0.1); }
  // Syöminen: neljä marjaääntä ja niiden perässä neljä lihaääntä, 1 s kukin. laji (food.js): marja, liha tai sieni.
  // Sienellä ei ole vielä omaa ääntä, joten se on marjaääni matalampana. Sama ei soi kahdesti peräkkäin.
  eat(laji = 'marja') {
    if (!this.ctx || !this.syontiB) { this.noise(0.08, 1200, 2, 0.3); this.noise(0.08, 1100, 2, 0.3, 'bandpass', 0.12); return; }
    const k = laji === 'liha' ? 4 : 0, i = this.syontiI = ((this.syontiI ?? (Math.random() * 4) | 0) + 1 + ((Math.random() * 3) | 0)) % 4;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), t = this.ctx.currentTime;
    this.syontiG?.gain.setTargetAtTime(0, t, 0.02); this.syontiG = g;   // edellinen suupala vaikenee, jos syödään nopeasti peräkkäin
    s.buffer = this.syontiB; s.playbackRate.value = (laji === 'sieni' ? 0.8 : 1) * (0.96 + Math.random() * 0.08); g.gain.value = 0.3 * (0.9 + Math.random() * 0.2);
    s.connect(g); g.connect(this.out); s.start(t, k + i, 1);
  }
  fire() { this.noise(0.6, 500, 0.5, 0.5, 'lowpass'); this.tone(200, 0.4, 'triangle', 0.1, 400); }
  syty() { this.noise(0.28, 900, 0.6, 0.22, 'lowpass'); this.noise(0.18, 2600, 0.7, 0.06, 'bandpass', 0.05); }   // tulinuolen kääre leimahtaa jousella
  tulilento() { this.noise(0.45, 420, 0.7, 0.3, 'lowpass'); this.noise(0.3, 1500, 0.8, 0.07, 'bandpass'); }
  // Ukkosen jyrinä etäisyydestä d (m): lähellä terävä räsähdys ja pamahdus, kaukana pitkä matala kumu, joka vyöryy aaltoina.
  // Väliaikainen kohinasta tehty ääni, kunnes omat nauhoitukset tulevat (ohje 635).
  jyrina(d, sulku = 0) {
    if (!this.ctx) return;
    const T = this.ctx.currentTime, k = Math.max(0, 1 - d / 2200), lahi = Math.max(0, 1 - d / 260), v = (0.16 + 0.75 * k * k) * (1 - 0.7 * sulku), kesto = 3.2 + Math.random() * 2;
    if (lahi > 0) { for (let i = 0; i < 4; i++) this.noise(0.09 + 0.1 * i, 2600 - 500 * i, 0.5, 0.65 * lahi * (1 - i * 0.15), 'highpass', i * 0.045 + Math.random() * 0.02); this.noise(0.9, 300, 0.4, 1.3 * lahi, 'lowpass', 0.05); }
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = this.noiseBuf; s.loop = true; s.playbackRate.value = 0.55; f.type = 'lowpass'; f.Q.value = 0.5;
    f.frequency.setValueAtTime(120 + 260 * k, T); f.frequency.exponentialRampToValueAtTime(70, T + kesto); g.gain.setValueAtTime(0.0001, T);
    let t = T + 0.05 + 0.5 * (1 - k); g.gain.exponentialRampToValueAtTime(v, t); while (t < T + kesto - 0.6) { t += 0.18 + Math.random() * 0.4; g.gain.exponentialRampToValueAtTime(Math.max(0.002, v * (0.35 + Math.random() * 0.65) * (1 - (t - T) / kesto)), t); }
    g.gain.exponentialRampToValueAtTime(0.0005, T + kesto); s.connect(f); f.connect(g); g.connect(this.out); s.start(T, Math.random()); s.stop(T + kesto + 0.05);
  }
  thunder() { this.noise(2.2, 160, 0.4, 1.2, 'lowpass'); this.noise(0.25, 2000, 0.5, 0.5, 'highpass'); }
  // Kanteleen näppäilyä: D-molli-pentatoniikka
  kantele(n = 6) {
    const notes = [293.7, 349.2, 392, 440, 523.3, 587.3, 698.5];
    for (let i = 0; i < n; i++) {
      const f = notes[(Math.random() * notes.length) | 0];
      this.tone(f, 1.4, 'triangle', 0.18, null, i * 0.17);
      this.tone(f * 2, 0.6, 'sine', 0.05, null, i * 0.17);
    }
  }
}
