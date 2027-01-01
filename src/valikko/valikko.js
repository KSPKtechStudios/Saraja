// Päävalikko. Elävä kuva (maisema.js) täyttää koko ruudun kaikissa näkymissä, ja teksti on suoraan sen päällä: ei paneeleita.
// Näkymät: alku, uusi tarina, saavutukset, tekijät, lisenssit ja hyvästi. Asetukset ovat asetusui.js:ssä samalla ilmeellä.
import { MENU_VOL } from '../audio.js';
import { ACHIEVEMENTS } from '../achievements.js';
import { BIOME_NAMES } from '../terrain.js';
import { A } from '../asetukset.js';
import { textMask, stoneText } from '../logo.js';
import { fontsReady, pikseli, linjaan } from '../menu.js';
import { KUVAT } from './kuvat.js';
import { Maisema } from './maisema.js';
import { Lista, osa } from './lista.js';
import { saavutusKuva } from './ikonit.js';
import { UUTISET, KIERTAA, juttu, nosto } from './tiedote.js';

// Tekijät-sivulla on vain pelin tekijä (ohje 376). Lisenssit vaativat maininnan muiden töistä, ja ne ovat omalla sivullaan.
const LISENSSIT = [
  ['Peuran malli', 'Nyilonelycompany, CC BY-NC 4.0, muokattu'],
  ['Jäniksen malli', 'FourthGreen, CC BY 4.0, muokattu'],
  ['Äänet', 'traian1984, lesiakower, Dragon Studio, storegraphic, liecio, freesound_community'],
  ['Fontit', 'Cinzel ja EB Garamond, SIL OFL 1.1'],
  ['Tekniikka', 'three.js, MIT'],
];
// taustan varjostus näkymittäin: kuva himmenee tekstin alta, mutta ei koskaan peity
const VARJOT = { alku: { voima: 0.95, leveys: 1.15, himmea: 0 }, sivu: { voima: 1, leveys: 1.25, himmea: 0.08 }, aset: { voima: 1.04, leveys: 1.6, himmea: 0.1 } };

export class Menu {
  constructor(game) {
    this.g = game; this.active = false; this.nakyma = null; this.muisti = null; this.tarkkuus = 1; this.saato = true;
    const $ = (id) => document.getElementById(id);
    this.juuri = $('menu'); this.palsta = this.juuri.querySelector('.palsta'); this.logo = this.juuri.querySelector('h1'); this.otsikko = this.juuri.querySelector('h2'); this.sisus = this.juuri.querySelector('.sisus'); this.ali = this.juuri.querySelector('.ali'); this.teksti = this.juuri.querySelector('.seloste');
    this.uutinen = -1; this.sivulla = 0; this.teksti.addEventListener('click', () => { if (this.uutisena && this.nakyma === 'alku' && !this.lahdossa) { this.painallus(); this.sivulla = this.uutinen; this.avaa('uutiset'); } });
    this.teksti.addEventListener('pointerenter', () => { if (this.uutisena) this.hoverSound(); });
    this.versio = osa('p', 'pieni', $('versio').textContent.replace('versio', 'Versio'));
    this.maisema = new Maisema(game.renderer, KUVAT, (k) => this.seloste(k));
    // Selaimet sallivat äänen vasta ensimmäisen painalluksen jälkeen, joten äänikonteksti avataan silloin (ilman maailman ääniä)
    const heraa = () => { if (this.active) { game.sfx.init(false); game.sfx.menuMusic(true); } };
    addEventListener('pointerdown', heraa, true); addEventListener('keydown', heraa, true);
    addEventListener('resize', () => this.piirraLogo()); fontsReady.then(() => this.piirraLogo());   // logo Cinzelillä heti, kun fontti on ladattu
    this.piirraLogo();
  }
  // Kivilogo samalla pikselillä kuin liekki ja kuvakkeet, ja kirjainten vasen reuna samalla linjalla kuin rivit
  piirraLogo() {
    const px = pikseli() / (devicePixelRatio || 1), koe = textMask('SARAJA', 40, 0.04), kapea = Math.min(innerWidth, innerHeight * 16 / 9), leveys = kapea * Math.min(0.4, 0.345 + Math.max(0, innerWidth / kapea - 1) * 0.16);   // leveällä näytöllä isompi
    const cv = stoneText('Saraja', Math.max(22, Math.min(200, Math.round(40 * (leveys / px) / koe.W)))), m = cv.meta;
    Object.assign(cv.style, { width: cv.width * px + 'px', height: cv.height * px + 'px', marginLeft: -m.x0 * px + 'px', marginTop: -3 * px + 'px', marginBottom: -(cv.height - 1 - m.inkBot) * px + 'px' });
    this.logo.replaceChildren(cv);
  }

  // Tallennuksesta näytettävä rivi. Maailma on ladattu jo valikon taakse, joten maasto on käytettävissä.
  tallennus() {
    const g = this.g, s = g.loadSave(), p = g.player; if (!s) return null;
    return `Päivä ${s.day ?? 1}, ${BIOME_NAMES[g.world.terrain.alue(p.pos.x, p.pos.z, p.pos.y)].toLowerCase()}`;
  }

  // Selausääni: vieno, ja nopeasti peräkkäin ylitetyistä riveistä soi enintään yksi 90 ms välein
  hoverSound() { const t = performance.now(); if (t - (this.lastHover || 0) < 90) return; this.lastHover = t; this.g.sfx.uiSound('naps', MENU_VOL.hover); }
  painallus() { this.g.sfx.uiSound('klikkaus', MENU_VOL.press); }
  get aani() { return { selaa: () => this.hoverSound(), paina: () => this.painallus() }; }

  esiin() {   // alkuanimaatio väistyi: musiikki alkaa, jos selain jo sallii äänen, ja kuvan teksti näkyy alusta asti
    if (!this.active) return; if (navigator.userActivation?.hasBeenActive) { this.g.sfx.init(false); this.g.sfx.menuMusic(true); }
    if (this.maisema.nyt) this.seloste(this.maisema.nyt.k);
  }

  // ---------- tausta ----------
  get valmis() { return !!this.maisema.nyt || this.vika; }
  seloste(k) {   // kuvan nimi ja tieto näkyvät hetken aina, kun kuva vaihtuu
    clearTimeout(this.selosteT); this.uutisena = false; this.teksti.classList.remove('uutinen'); this.teksti.replaceChildren(linjaan(osa('b', '', k.nimi)), osa('p', '', ...k.tieto.split(/(\S+-\S+)/).map((x, i) => (i % 2 ? osa('span', '', x) : x))));   // yhdysmerkki ei katkaise riviä
    this.kerrotaan = true; this.tausta();
    this.selosteT = setTimeout(() => { this.kerrotaan = false; this.tausta(); if (KIERTAA) this.selosteT = setTimeout(() => this.uutiseksi(), 1000); }, 12000);
  }
  // Kun kuvan teksti on häipynyt, samassa paikassa näkyy uutinen seuraavaan kuvaan asti. Napsautus avaa jutun.
  uutiseksi() {
    this.uutinen = (this.uutinen + 1) % KIERTAA; this.uutisena = true; this.teksti.classList.add('uutinen'); this.teksti.replaceChildren(...nosto(this.uutinen)); this.kerrotaan = true; this.tausta();
  }
  tausta() {
    const aset = this.g.ui?.asetukset?.auki, alku = this.nakyma === 'alku', M = this.maisema, esilla = this.kerrotaan && alku && !aset;
    this.teksti.classList.toggle('esilla', !!esilla); const V = VARJOT[aset ? 'aset' : alku ? 'alku' : 'sivu']; M.varjo = { ...V, leveys: V.leveys + Math.max(0, innerWidth / innerHeight - 16 / 9) * 0.2, seloste: esilla ? 1 : 0 }; M.lahemmas = aset ? 0.05 : alku ? 0 : 0.03;
  }
  // Pelin silmukka kutsuu tätä valikossa pelin oman piirron tilalla. Kuva piirtyy näytön tarkkuudella (enintään 1440 riviä),
  // ja jos kone ei ehdi, tarkkuus laskee.
  piirra(dt, raaka) {
    if (this.saato && raaka < 0.5 && !this.maisema.seur) {   // kuvan vaihtuessa piirretään hetki kahta kuvaa: ei lasketa mukaan
      this.keski = this.keski == null ? raaka : this.keski * 0.95 + raaka * 0.05; this.kuvia = (this.kuvia || 0) + 1;
      const raja = this.g.world?.busy ? 0.04 : 0.024;   // maailman rakentuminen taustalla hidastaa hetken, eikä se ole näytönohjaimen vika
      if (this.kuvia > 50 && this.keski > Math.max(raja, (A.katto ? 1 / A.katto : 0) * 1.3) && this.tarkkuus > 0.45) { this.tarkkuus *= 0.8; this.kuvia = 0; this.keski = null; this.g.resize(); }
    }
    this.maisema.piirra(dt, { rauha: A.rauha, kirkkaus: A.kirkkaus / 100, ...this.testi });
  }
  get pikselisuhde() { return Math.min(devicePixelRatio || 1, 1440 / innerHeight) * this.tarkkuus; }

  setActive(v) {
    if (v === this.active) return;
    this.active = v; this.juuri.classList.remove('lahtee');
    this.g.sfx.menuMusic(v);           // takaisin valikkoon: musiikki jatkuu (jos ääni on jo sallittu)
    if (v) { this.muisti = null; this.maisema.kayntiin().catch((e) => { this.vika = true; console.warn('valikon kuva', e); }); this.avaa('alku'); } else { this.lista?.pois(); this.lista = null; clearTimeout(this.selosteT); this.maisema.seis(); }
    this.g.resize();
  }
  // Uusi tarina alkaa mustasta: kuva himmenee ensin. Jatkettaessa latausnäyttö häivyttyy valikon päälle itse.
  lahde(cont, siemen) { if (this.lahdossa) return; this.lahdossa = true; this.juuri.classList.add('lahtee'); setTimeout(() => { this.lahdossa = false; this.g.start(cont, siemen); }, cont ? 60 : 620); }

  // ---------- näkymät ----------
  // Jokainen näkymä palauttaa otsikon, sisällön (osat), valintalistan ja alarivin. Alkunäkymässä otsikon paikalla on kivilogo.
  avaa(n) {
    this.lista?.pois(); if (this.nakyma && this.nakyma !== 'alku') this.muisti = this.nakyma;
    this.nakyma = n; const { otsikko = '', osat = [], lista, alarivi = [], pieni, alku, nimi, vierita, sarakkeita, muuttui } = this[n]();
    this.palsta.className = 'palsta ' + n; linjaan(this.otsikko, otsikko).textContent = otsikko; this.sisus.replaceChildren(...osat); this.ali.replaceChildren(...(pieni ? [pieni] : []));
    this.lista = new Lista({ kohdat: [...(lista || []), ...alarivi.map((k) => ({ ...k, paikka: this.ali }))], alku, nimi: nimi || otsikko, esc: n === 'alku' ? null : () => this.avaa(n === 'lisenssit' ? 'tekijat' : 'alku'), paalla: () => this.active && !this.lahdossa && !this.g.ui.asetukset.auki, aani: this.aani });
    Object.assign(this.lista, { vierita, sarakkeita, muuttui }); if (lista && !sarakkeita) this.sisus.append(this.lista.el); muuttui?.(this.lista.valittu); this.lista.kohdista(); this.tausta();
  }
  get takaisin() { return { id: 'takaisin', nimi: 'Takaisin', aja: () => this.avaa('alku') }; }
  alku() {
    const t = this.tallennus(), M = (id) => () => this.avaa(id);
    return { nimi: 'Päävalikko', alku: this.muisti || (t ? 'jatka' : 'uusi'), pieni: this.versio, lista: [
      ...(t ? [{ id: 'jatka', nimi: 'Jatka matkaa', ala: t, aja: () => this.lahde(true) }] : []),
      { id: 'uusi', nimi: 'Uusi tarina', aja: M('uusi') },
      { id: 'hahmo', nimi: 'Hahmo', aja: () => this.g.ui.hahmo.avaa() },
      { id: 'saavutukset', nimi: 'Saavutukset', aja: M('saavutukset') },
      { id: 'uutiset', nimi: 'Uutiset', aja: () => { this.sivulla = 0; this.avaa('uutiset'); } },
      { id: 'asetukset', nimi: 'Asetukset', aja: () => this.g.ui.toggleSettings(true) },
      { id: 'tekijat', nimi: 'Tekijät', aja: M('tekijat') },
      { id: 'hyvasti', nimi: 'Poistu', aja: () => this.poistu() },
    ] };
  }
  // Selain sulkee vain omaan ikkunaansa avatun pelin. Muuten kerrotaan, että välilehden voi sulkea.
  poistu() { window.close(); setTimeout(() => { if (!window.closed) this.avaa('hyvasti'); }, 150); }
  hyvasti() { return { otsikko: 'Kiitos pelaamisesta', osat: [osa('p', '', 'Saraja jää odottamaan. Voit nyt sulkea välilehden.')], alarivi: [this.takaisin] }; }
  uusi() {
    const t = this.tallennus(), k = osa('input'); Object.assign(k, { type: 'text', maxLength: 24, autocomplete: 'off', spellcheck: false, placeholder: 'satunnainen' });
    return { otsikko: 'Uusi tarina', alku: t ? 'takaisin' : 'aloita',   // vanhaa tallennusta ei voi hukata pelkkää Enteriä painamalla
      osat: [osa('p', '', t ? `Nykyinen tarina poistuu pysyvästi: ${t[0].toLowerCase()}${t.slice(1)}.` : 'Samalla siemenellä syntyy aina sama saari.')],
      lista: [
        { id: 'siemen', nimi: 'Maailman siemen', kentta: k, aja: () => this.lista.valitse(this.lista.rivit.find((r) => r.id === 'aloita')) },
        { id: 'aloita', nimi: t ? 'Poista vanha ja aloita' : 'Aloita', aja: () => this.lahde(false, k.value) },
      ], alarivi: [this.takaisin] };
  }
  // Saavutukset (ohje 653): isot kuvalaatat, ja valitun nimi, teksti ja päivä niiden alla. Avatut ovat ensin.
  saavutukset() {
    const ach = this.g.ach, avattuja = ACHIEVEMENTS.filter((a) => ach.got[a.id]).length, kaikki = [...ACHIEVEMENTS].sort((a, b) => !ach.got[a.id] - !ach.got[b.id]); let varma = false;
    const nollaa = (r) => { if (varma) { ach.reset(); this.avaa('saavutukset'); return; } varma = true; r.t.textContent = 'Nollataanko varmasti?'; };   // toinen painallus nollaa
    const nimi = osa('b'), teksti = osa('p'), laatat = osa('div', 'laatat');
    return { otsikko: 'Saavutukset', alku: kaikki[0].id, osat: [osa('p', 'maara', `${avattuja} / ${ACHIEVEMENTS.length} avattu`), laatat, osa('div', 'valittu', nimi, teksti)], sarakkeita: 3,
      muuttui: (r) => { const a = ACHIEVEMENTS.find((q) => q.id === r.id), p = a && ach.got[a.id]; if (!a) return; nimi.textContent = a.name; teksti.replaceChildren(p ? a.desc : 'Ei vielä avattu.', p ? osa('span', '', new Date(p).toLocaleDateString('fi-FI')) : ''); },
      lista: kaikki.map((a) => ({ id: a.id, nimi: a.name, kuva: saavutusKuva(a.id, !!ach.got[a.id]), luokka: ach.got[a.id] ? 'laatta' : 'lukossa', laatikko: laatat })),
      alarivi: [this.takaisin, ...(avattuja ? [{ id: 'nollaa', nimi: 'Nollaa saavutukset', aja: nollaa }] : [])] };
  }
  uutiset() {   // kaikki jutut allekkain, alussa se, jota napsautettiin
    const jutut = UUTISET.map(juttu), el = osa('div', 'jutut', ...jutut); requestAnimationFrame(() => { el.scrollTop = jutut[this.sivulla].offsetTop - jutut[0].offsetTop; });
    return { otsikko: 'Uutiset', osat: [el], vierita: el, alarivi: [this.takaisin] };
  }
  tekijat() { return { otsikko: 'Tekijät', alku: 'takaisin', osat: [osa('b', 'tekija', 'KSPKtechGames')], alarivi: [this.takaisin, { id: 'lisenssit', nimi: 'Lisenssit', aja: () => this.avaa('lisenssit') }] }; }
  lisenssit() {
    return { otsikko: 'Lisenssit', osat: [osa('dl', '', ...LISENSSIT.flatMap(([a, b]) => [osa('dt', '', a), osa('dd', '', b)]))], alarivi: [{ id: 'takaisin', nimi: 'Takaisin', aja: () => this.avaa('tekijat') }] };
  }
}
