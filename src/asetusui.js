// Asetusvalikko: Grafiikka, Ohjaus, Ääni ja Peli. Arvot ovat asetukset.js:ssä ja näppäimet nappaimet.js:ssä.
// Sivu on vasemmassa reunassa suoraan kuvan päällä, ja pelissä hahmo siirtyy sen viereen: muutoksen näkee heti.
// Näppäimistö: ylös ja alas = rivi, vasen ja oikea = arvo, Q ja E = välilehti, Esc = takaisin.
import { A, aseta, asetaMonta, onAsetus, palauta, oletuksissa, nykyinenTaso, TASOT, EFEKTIT, kosketus } from './asetukset.js';
import { RYHMAT, TOIMINNOT, VARATUT, napit, asetaNappi, tunnus, nimi, koodit } from './nappaimet.js';
import { keyCap } from './uiskin.js';
import { Liekki } from './valikko/liekki.js';
import { MENU_VOL } from './audio.js';

const valinta = (k, nm, v, sel, o) => ({ t: 'valinta', k, nm, v, sel, ...o });
const kytkin = (k, nm, sel, o) => ({ t: 'kytkin', k, nm, sel, ...o });
const liuku = (k, nm, r, yks, sel, o) => ({ t: 'liuku', k, nm, r, yks, sel, ...o });
const post = () => A.jalki;

// ---------- sisältö ----------
const TASO_SEL = {
  kevyt: 'Ei jälkikäsittelyä, harva ruoho ja lyhyt näkyvyys. Vanhoille ja kannettaville koneille.',
  matala: 'Vesi, sumu ja koko kasvillisuus ilman raskaita tehosteita.',
  keski: 'Veden heijastukset, hehku ja sileät reunat.',
  korkea: 'Valonsäteet, heijastukset, kulmien varjostus ja tarkat varjot.',
  ultra: 'Ruoho ja maisema ulottuvat kauemmas. Vaatii tehokkaan näytönohjaimen.',
  oma: 'Omat valinnat alla olevista asetuksista.',
};
const SIVUT = [
  { id: 'kuva', nm: 'Grafiikka', osat: [
    [null, [{ t: 'taso', k: 'taso', nm: 'Grafiikan taso' }]],
    ['Näyttö', [
      { t: 'koko', k: 'koko', nm: 'Koko näyttö', sel: 'Chrome ja Edge jättävät koko näytössä myös Ctrl-yhdistelmät pelille, joten Ctrl ja W yhtä aikaa eivät sulje välilehteä.' },
      liuku('nakokentta', 'Näkökenttä', [50, 85, 1], '°', 'Kuinka laajasti maisemaa mahtuu kuvaan. Leveä kuva saa kaukaiset kohteet näyttämään pienemmiltä.'),
      liuku('kirkkaus', 'Kirkkaus', [70, 150, 5], ' %', 'Koko kuvan valoisuus. Yöt ovat pimeitä myös kirkkaalla kuvalla.'),
      valinta('katto', 'Kuvataajuus enintään', [[30, '30'], [60, '60'], [120, '120'], [0, 'Ei rajaa']], 'Raja vähentää lämpöä ja tuulettimen ääntä. Selain ei ylitä näytön omaa taajuutta.'),
      kytkin('fps', 'Näytä kuvataajuus', 'Kuvien määrä sekunnissa vasempaan yläkulmaan.'),
    ]],
    ['Tarkkuus', [
      liuku('tarkkuus', 'Piirtotarkkuus', [50, 150, 5], ' %', '100 % on näytön oma tarkkuus. Pienempi arvo auttaa eniten, kun peli nykii.', { ku: 3 }),
      kytkin('autotarkkuus', 'Automaattinen tarkkuus', 'Piirtotarkkuus laskee, kun peli hidastuu, ja palaa ennalleen, kun kone taas ehtii.'),
      valinta('pikselit', 'Pikselikoko', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], 'Suurempi pikseli tekee kuvasta karkeampaa pikselitaidetta ja keventää piirtämistä.'),
    ]],
    ['Maisema', [
      valinta('nakyvyys', 'Näkyvyys', [['lyhyt', '140 m'], ['keski', '190 m'], ['pitka', '240 m'], ['kaukas', '340 m']], 'Kuinka kauas maa ja puut piirretään. Sumu peittää sen, mikä jää kauemmas.', { ku: 3 }),
      valinta('ruoho', 'Ruoho', [['pois', 'Pois'], ['vahan', 'Vähän'], ['normaali', 'Normaali'], ['paljon', 'Paljon']], 'Kuinka kauas ruoho ja saniaiset kasvavat hahmon ympärillä.', { ku: 2 }),
      valinta('varjot', 'Varjot', [['pois', 'Pois'], ['matala', 'Karkeat'], ['keski', 'Tavalliset'], ['korkea', 'Tarkat']], 'Auringon ja kuun heittämien varjojen tarkkuus.', { ku: 3 }),
    ]],
    ['Tehosteet', [
      kytkin('jalki', 'Jälkikäsittely', 'Aaltoileva vesi, sumu ja värien viimeistely. Muut tehosteet toimivat vain tämän kanssa.', { ku: 2 }),
      kytkin('volumetric', 'Valonsäteet', 'Auringon säteet erottuvat usvassa ja latvusten välissä. Vaatii varjot.', { ku: 3, kun: () => A.jalki && A.varjot !== 'pois' }),
      kytkin('ssr', 'Veden heijastukset', 'Rannat ja taivas peilautuvat veteen. Raskas vain, kun vettä on näkyvissä.', { ku: 3, kun: post }),
      kytkin('ssao', 'Kulmien varjostus', 'Pehmeä varjo koloissa, hirsien väleissä ja puiden tyvillä.', { ku: 2, kun: post }),
      kytkin('bloom', 'Hehku', 'Tuli, aurinko ja seitojen valo loistavat ympärilleen.', { ku: 1, kun: post }),
      kytkin('smaa', 'Reunanpehmennys', 'Poistaa sahalaidat oksista ja rakennusten reunoista.', { ku: 1, kun: post }),
      kytkin('dof', 'Syväterävyys', 'Kaukainen maisema sumenee niin kuin kameran kuvassa.', { ku: 2, kun: post }),
      kytkin('grain', 'Filmirae', 'Kevyt rakeisuus ja värien hajonta kuvan reunoilla.', { ku: 1, kun: post }),
    ]],
  ] },
  { id: 'ohjaus', nm: 'Ohjaus', osat: [
    [kosketus ? 'Kosketus' : 'Hiiri', [
      liuku('herkkyys', 'Herkkyys', [20, 300, 5], ' %', kosketus ? 'Kuinka paljon kamera kääntyy sormen liikkeestä.' : 'Kuinka paljon kamera kääntyy hiiren liikkeestä.'),
      kytkin('kaanteinen', 'Käänteinen pystysuunta', kosketus ? 'Veto ylöspäin kääntää katseen alas.' : 'Hiiren työntö eteenpäin kääntää katseen alas.'),
      ...(kosketus ? [
        liuku('napkoko', 'Painikkeiden koko', [70, 130, 5], ' %', 'Ruudun oikean reunan painikkeet. Pienellä näytöllä ne kasvavat vain minikartan alareunaan asti.'),
        liuku('napnak', 'Painikkeiden näkyvyys', [30, 100, 5], ' %', 'Himmeämmät painikkeet peittävät maisemaa vähemmän.'),
      ] : [valinta('rulla', 'Hiiren rulla', [['kamera', 'Kameran etäisyys'], ['pikavalikko', 'Pikavalikko']], 'Kameran etäisyyttä voi muuttaa myös näppäimillä. Rakentaessa rulla kääntää palaa.')]),
    ]],
    ...(kosketus ? [] : [
      ['Pito tai kytkin', [
        valinta('juoksu', 'Juokseminen', [['pito', 'Näppäin pohjassa'], ['kytkin', 'Kytkin']], 'Kytkimellä yksi painallus aloittaa juoksun, ja se loppuu pysähtyessä.'),
        valinta('hiivi', 'Hiipiminen', [['pito', 'Näppäin pohjassa'], ['kytkin', 'Kytkin']], 'Kytkimellä hahmo hiipii seuraavaan painallukseen asti.'),
      ]],
      ...RYHMAT.map(([nm, l]) => [nm, l.map(([id, n, , , sel]) => ({ t: 'nappi', k: id, nm: n, sel }))]),
    ]),
  ] },
  { id: 'aani', nm: 'Ääni', osat: [
    ['Voimakkuus', [
      kytkin('aanet', 'Äänet', 'Mykistää kaiken kerralla.'),
      liuku('paa', 'Kaikki äänet', [0, 100, 5], ' %', 'Vaikuttaa kaikkiin alla oleviin.', { kun: () => A.aanet }),
      liuku('musiikki', 'Musiikki', [0, 100, 5], ' %', 'Päävalikon musiikki.', { kun: () => A.aanet }),
      liuku('tehosteet', 'Tehosteet', [0, 100, 5], ' %', 'Iskut, eläimet, viholliset ja nuotion sytytys.', { kun: () => A.aanet }),
      liuku('ymparisto', 'Ympäristö', [0, 100, 5], ' %', 'Metsän humina, tuuli ja sade.', { kun: () => A.aanet }),
      liuku('valikot', 'Valikot ja reppu', [0, 100, 5], ' %', 'Painikkeet, reppu, valmistaminen ja saavutukset.', { kun: () => A.aanet }),
    ]],
    ['Muut', [kytkin('tausta', 'Hiljennä taustalla', 'Äänet vaimenevat, kun siirryt toiseen ikkunaan tai välilehteen.')]],
  ] },
  { id: 'peli', nm: 'Peli', osat: [
    ['Pelinäkymä', [
      liuku('hud', 'Mittarien koko', [70, 150, 10], ' %', 'Elinvoima, kestävyys, pikavalikko, minikartta ja vihjeet.'),
      ...(kosketus ? [] : [kytkin('vihjeet', 'Näppäinvihjeet', 'Tilanteeseen sopivat näppäimet oikeassa alakulmassa.')]),
      kytkin('minikartta', 'Minikartta', 'Kartta oikeassa yläkulmassa.'),
      kytkin('kyltit', 'Olentojen nimet', 'Nimi, elinvoima ja havainnon silmä katsotun olennon päällä.'),
      kytkin('luvut', 'Vahinkoluvut', 'Iskun voima lukuna osumakohdassa.'),
    ]],
    ['Liike', [kytkin('rauha', 'Vähennä liikettä', 'Päävalikon kuvat pysyvät paikallaan, eikä kamera hätkähdä maahisen pelästyttäessä.')]],
    ['Maailma', [{ t: 'siemen', k: 'siemen', nm: 'Maailman siemen', sel: 'Samalla siemenellä syntyy sama maailma. Sen voi kirjoittaa uuden pelin alussa.' }]],
  ] },
];

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

export class AsetusUI {
  constructor(game) {
    this.g = game; this.auki = false; this.sivu = 0; this.vieri = [0, 0, 0, 0];
    const root = this.root = el('div', 'vp hidden');
    root.id = 'aset'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Asetukset');
    root.innerHTML = `<div class="ap"><h2>Asetukset</h2><div class="nav" role="tablist">${SIVUT.map((s, i) => `<button role="tab" data-i="${i}">${s.nm}</button>`).join('')}</div>
      <div class="lista" role="tabpanel" tabindex="-1"></div>
      <div class="sel" aria-live="polite"><div class="nm"><span></span><span class="kuorma" hidden>Kuormitus<i><u></u><u></u><u></u></i></span></div><p></p></div>
      <div class="ali"><button class="rivi paluu"><span class="t">Takaisin</span></button><span class="nyt"></span><button class="pikku-n nollaa">Palauta oletukset</button></div></div>`;
    document.body.appendChild(root);
    const $ = (q) => root.querySelector(q);
    this.ap = $('.ap'); this.lista = $('.lista'); this.tabs = [...root.querySelectorAll('[role=tab]')];
    this.sel = { nm: $('.sel .nm span'), p: $('.sel p'), ku: $('.kuorma'), nyt: $('.nyt') }; this.nollaa = $('.nollaa'); this.paluu = $('.paluu');
    this.paluu._l = new Liekki(); this.paluu.prepend(this.paluu._l.cv);
    this.tabs.forEach((b, i) => b.addEventListener('click', () => { if (i !== this.sivu) this.snd('klikkaus'); this.avaaSivu(i); }));
    this.paluu.addEventListener('click', () => { this.snd('klikkaus'); this.sulje(); });
    this.nollaa.addEventListener('click', () => {
      if (!this.varma) { this.varma = setTimeout(() => this.peruVarma(), 3500); this.nollaa.textContent = 'Palautetaanko varmasti?'; this.snd('klikkaus'); return; }
      this.peruVarma(); this.muisti = null; palauta(SIVUT[this.sivu].id); this.snd('asetus');
      this.kerro(SIVUT[this.sivu].nm, 'Oletukset ovat taas käytössä.');
    });
    root.addEventListener('pointerover', (e) => {
      const b = e.target.closest('button, input'); if (b && b !== this.viime && e.pointerType === 'mouse') game.menu?.hoverSound(); this.viime = b;
      const r = e.target.closest('.r, .taso, .paluu'); if (r && e.pointerType === 'mouse') this.osoita(r);
    });
    root.addEventListener('pointerdown', (e) => { const r = e.target.closest('.r, .taso'); if (r) this.osoita(r); });
    root.addEventListener('focusin', (e) => { const r = e.target.closest('.r, .taso, .paluu'); if (r) this.osoita(r); });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('keydown', (e) => this.nappain(e), true);
    for (const t of ['mousedown', 'mouseup', 'click', 'auxclick']) addEventListener(t, (e) => this.hiiri(e), true);
    addEventListener('resize', () => { if (this.auki) this.asettele(); });
    document.addEventListener('fullscreenchange', () => { if (this.auki) this.paivita(); });
    onAsetus(() => { if (this.auki) this.paivita(); });
  }

  snd(n) { this.g.sfx.uiSound(n, n === 'asetus' ? MENU_VOL.setting : MENU_VOL.press); }
  peruVarma() { clearTimeout(this.varma); this.varma = 0; this.nollaa.textContent = 'Palauta oletukset'; }

  // ---------- avaus ja sulkeminen ----------
  avaa() {
    const g = this.g;
    if (this.auki || (g.state !== 'menu' && g.state !== 'play')) return;
    this.auki = true;
    this.peliin = g.state === 'play' && !g.paused;   // avattu suoraan pelistä: sulkeminen jatkaa peliä
    if (this.peliin) { g.paused = true; g.ui.showPause(true); g.save(); }
    if (document.pointerLockElement) document.exitPointerLock();
    document.body.classList.add('aset-auki'); this.root.classList.toggle('pelissa', g.state === 'play');
    this.root.classList.remove('hidden'); g.menu.tausta();
    this.asettele(); this.avaaSivu(this.sivu);
    if (!kosketus) this.tabs[this.sivu].focus({ preventScroll: true, focusVisible: false });
    this.kello = setInterval(() => this.nyt(), 500);
  }
  sulje() {
    if (!this.auki) return;
    this.lopetaKuuntelu(); this.peruVarma(); clearInterval(this.kello);
    this.auki = false; this.root.classList.add('hidden'); document.body.classList.remove('aset-auki', 'aset-mittarit');
    this.g.camera.clearViewOffset(); this.g.resize();
    document.activeElement?.blur?.();
    if (this.g.state === 'menu') { this.g.menu.tausta(); this.g.menu.lista?.kohdista(); } else if (this.peliin) this.g.resume(); else this.g.ui.tauko?.kohdista();
  }
  asettele() {
    // pelin kuva siirtyy näkyviin jäävän alueen keskelle
    const w = innerWidth, h = innerHeight, p = this.ap.getBoundingClientRect().width * 0.94;
    document.documentElement.style.setProperty('--aset', p + 'px');
    if (this.g.state === 'play' && p < w * 0.85) this.g.camera.setViewOffset(w, h, -p / 2, 0, w, h); else this.g.camera.clearViewOffset();
  }

  // ---------- sivu ----------
  avaaSivu(i) {
    this.lopetaKuuntelu(); this.peruVarma();
    this.vieri[this.sivu] = this.lista.scrollTop; this.sivu = i;
    document.body.classList.toggle('aset-mittarit', SIVUT[i].id === 'peli');   // mittarit näkyvät vain, kun niitä säädetään
    this.tabs.forEach((b, j) => { b.setAttribute('aria-selected', j === i); });
    this.rivit?.forEach((r) => r.e._l.pois()); this.lista.replaceChildren(); this.rivit = [];
    for (const [ots, l] of SIVUT[i].osat) {
      if (ots) this.lista.append(el('h3', '', ots));
      for (const d of l) { const r = this.rivi(d); if (r) { this.lista.append(r.e); this.rivit.push(r); } }
    }
    this.lista.scrollTop = this.vieri[i];
    this.paivita(); this.osoita(this.rivit[0].e); this.nyt();
  }

  rivi(d) {
    if (d.t === 'koko' && !document.fullscreenEnabled) return null;
    if (d.t === 'taso') {
      const e = el('div', 'taso'), v = this.ryhma(d, [['kevyt', 'Kevyt'], ['matala', 'Matala'], ['keski', 'Keskitaso'], ['korkea', 'Korkea'], ['ultra', 'Ultra']], (x) => asetaMonta(TASOT[x]));
      const o = el('div', 'oma'); e.append(v.e, o);
      return this.liita(d, e, () => { const t = nykyinenTaso(); v.nayta(t); o.textContent = TASO_SEL[t]; });
    }
    const e = el('div', 'r'), l = el('span', 'l', d.nm), s = el('div', 's'); e.append(l, s);
    let nayta;
    if (d.t === 'valinta') { const v = this.ryhma(d, d.v, (x) => aseta(d.k, x)); s.append(v.e); nayta = () => v.nayta(A[d.k]); }
    if (d.t === 'kytkin' || d.t === 'koko') {
      const b = el('button', 'kyt', '<span></span><i></i>'), t = b.firstChild, on = () => (d.t === 'koko' ? !!document.fullscreenElement : A[d.k]);
      b.setAttribute('role', 'switch'); b.setAttribute('aria-label', d.nm);
      b.addEventListener('click', () => { if (d.t === 'koko') this.kokoNaytto(); else { this.g.sfx.init(false); aseta(d.k, !A[d.k]); } this.snd('asetus'); });
      s.append(b); nayta = () => { b.setAttribute('aria-checked', on()); t.textContent = on() ? 'Päällä' : 'Pois'; };
    }
    if (d.t === 'liuku') {
      const w = el('div', 'liu'), i = el('input'), o = el('output'), [a, b, st] = d.r;
      Object.assign(i, { type: 'range', min: a, max: b, step: st }); i.setAttribute('aria-label', d.nm);
      i.addEventListener('input', () => aseta(d.k, +i.value));
      i.addEventListener('change', () => this.nayte(d.k));
      w.append(i, o); s.append(w);
      nayta = () => { i.value = A[d.k]; i.style.setProperty('--p', (A[d.k] - a) / (b - a) * 100 + '%'); o.textContent = A[d.k] + d.yks; i.setAttribute('aria-valuetext', o.textContent); };
    }
    if (d.t === 'nappi') {
      const ruudut = [0, 1].map((p) => {
        const w = el('div', 'nap'), b = el('button', 'k'), x = el('button', 'x', '×');
        x.tabIndex = -1; x.setAttribute('aria-label', 'Poista näppäin');
        b.addEventListener('click', () => { this.snd('klikkaus'); this.kuuntele(d, p, b); });
        x.addEventListener('click', () => { this.vaihda(d, p, null); });
        w.append(b, x); s.append(w); return b;
      });
      nayta = () => {
        const n = napit(d.k); e.classList.toggle('vailla', !n[0] && !n[1] && TOIMINNOT[d.k].oletus.length > 0);
        ruudut.forEach((b, p) => {
          if (this.kuulee?.b === b) return;
          b.classList.toggle('tyhja', !n[p]); const t = tunnus(n[p]);
          b.innerHTML = !t ? '–' : t === 'LMB' || t === 'RMB' ? keyCap(t).replace(/<\/?kbd[^>]*>/g, '') : t;
          b.setAttribute('aria-label', `${d.nm}, ${p ? 'toinen' : 'ensimmäinen'} näppäin: ${n[p] ? nimi(n[p]) : 'ei mitään'}`);
        });
      };
    }
    if (d.t === 'siemen') {
      const o = el('span', 'tieto'), b = el('button', 'pikku-n', 'Kopioi'); s.append(o, b);
      const arvo = () => (this.g.state === 'play' || this.g.hasSave() ? String(this.g.world.seed) : '');
      b.addEventListener('click', () => { navigator.clipboard?.writeText(arvo()).then(() => { b.textContent = 'Kopioitu'; setTimeout(() => { b.textContent = 'Kopioi'; }, 1600); }).catch(() => getSelection().selectAllChildren(o)); this.snd('klikkaus'); });
      nayta = () => { o.textContent = arvo() || 'Ei tallennettua peliä'; b.hidden = !arvo(); };
    }
    return this.liita(d, e, nayta);
  }
  liita(d, e, nayta) { e._d = d; e._l = new Liekki(); e.prepend(e._l.cv); return { d, e, nayta }; }
  // vierekkäiset vaihtoehdot, joista yksi on valittu
  ryhma(d, v, valitse) {
    const e = el('div', 'val'); e.setAttribute('role', 'radiogroup'); e.setAttribute('aria-label', d.nm);
    const b = v.map(([x, t]) => {
      const q = el('button', '', t); q.setAttribute('role', 'radio'); q._x = x;
      q.addEventListener('click', () => { valitse(x); this.snd('asetus'); }); e.append(q); return q;
    });
    return { e, nayta: (x) => { const i = b.findIndex((q) => q._x === x); b.forEach((q, j) => { q.setAttribute('aria-checked', j === i); q.tabIndex = j === Math.max(0, i) ? 0 : -1; }); } };
  }

  paivita() {
    for (const { d, e, nayta } of this.rivit) {
      nayta();
      if (d.kun) { const on = d.kun(); e.classList.toggle('ei', !on); e.querySelectorAll('button, input').forEach((b) => { b.disabled = !on; }); }
    }
    this.nollaa.disabled = oletuksissa(SIVUT[this.sivu].id);
    this.nyt();
  }
  // rivi, jonka selite näkyy alhaalla
  osoita(e) {
    if (this.akt === e || this.kuulee) return;
    this.akt?.classList.remove('akt', 'on'); this.akt?._l.palaa(false); this.akt = e; e._l.palaa(true); e.classList.add(e === this.paluu ? 'on' : 'akt');
    const d = e._d; if (!d) return; this.kerro(d.nm, d.t === 'taso' ? 'Taso muuttaa kerralla tarkkuuden, maiseman ja tehosteet. Yksittäisiä asetuksia voi säätää alempana.' : d.sel || '', d.ku);
  }
  kerro(nm, p, ku) {
    this.sel.nm.textContent = nm; this.sel.p.textContent = p; this.sel.ku.hidden = !ku;
    if (ku) this.sel.ku.querySelectorAll('u').forEach((u, i) => u.classList.toggle('on', i < ku));
  }
  // piirtotarkkuus ja kuvataajuus juuri nyt (vain Grafiikka)
  nyt() {
    const g = this.g, k = g.pikselisuhde;
    this.sel.nyt.textContent = SIVUT[this.sivu].id !== 'kuva' ? '' : `${Math.floor(innerWidth * k)} × ${Math.floor(innerHeight * k)}${g.state === 'play' && g.fps ? `, ${Math.round(g.fps)} kuvaa/s` : ''}`;
  }

  // säätimen päästäessä kuulee uuden voimakkuuden
  nayte(k) {
    const S = this.g.sfx; S.init(false);
    if (k === 'tehosteet' || k === 'paa') S.lyonti?.('puu'); else if (k !== 'ymparisto' && k !== 'musiikki') this.snd('asetus');
  }
  async kokoNaytto() {
    try {
      if (document.fullscreenElement) { await document.exitFullscreen(); return; }
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      await navigator.keyboard?.lock?.();   // Esc avaa tauon eikä sulje koko näyttöä (pitkä painallus sulkee), ja Ctrl + W jää pelille
    } catch { this.kerro('Koko näyttö', 'Selain ei antanut lupaa. Kokeile näppäintä F11.'); }
  }

  // ---------- näppäimen vaihto ----------
  kuuntele(d, p, b) {
    this.lopetaKuuntelu();
    this.kuulee = { d, p, b }; b.classList.add('kuuntelee'); b.classList.remove('tyhja'); b.textContent = 'Paina näppäintä';
    this.kerro(d.nm, 'Paina uutta näppäintä tai hiiren painiketta. Esc peruu, Delete tyhjentää.');
  }
  lopetaKuuntelu() { const k = this.kuulee; if (!k) return; this.kuulee = null; k.b.classList.remove('kuuntelee'); this.paivita(); }
  vaihda(d, p, f) {
    const v = asetaNappi(d.k, p, f); this.lopetaKuuntelu(); this.paivita(); this.snd('asetus');
    this.kerro(d.nm, v || (f ? `Näppäin on nyt ${nimi(f)}.` : 'Näppäin poistettiin.') + (d.sel ? ' ' + d.sel : ''));
  }
  hiiri(e) {
    if (!this.auki) return;
    if (this.niele && e.type !== 'mousedown') { e.preventDefault(); e.stopImmediatePropagation(); if (e.type !== 'mouseup') this.niele = false; return; }
    this.niele = false;
    if (e.button > 2) e.preventDefault();
    if (!this.kuulee || e.type !== 'mousedown') return;
    e.preventDefault(); e.stopImmediatePropagation(); this.niele = true;   // painallus on määritys, ei napsautus
    this.vaihda(this.kuulee.d, this.kuulee.p, 'Mouse' + e.button);
  }

  // Avoinna ollessa näppäimet eivät mene peliin
  nappain(e) {
    if (!this.auki) return;
    e.stopImmediatePropagation();
    const c = e.code;
    if (this.kuulee) {
      e.preventDefault(); if (e.repeat) return;
      const { d, p } = this.kuulee;
      if (c === 'Escape') { this.lopetaKuuntelu(); this.akt = null; this.osoita(this.rivit.find((r) => r.d === d).e); } else if (c === 'Delete') this.vaihda(d, p, null);
      else if (VARATUT.has(c)) this.kerro(d.nm, `${tunnus(c)} on selaimen oma näppäin. Valitse toinen.`);
      else if (c) this.vaihda(d, p, c);
      return;
    }
    if (c === 'Escape' || (!e.repeat && koodit(c).includes('KeyO'))) { e.preventDefault(); this.sulje(); return; }
    if (c === 'KeyQ' || c === 'KeyE') { const n = SIVUT.length, i = (this.sivu + (c === 'KeyE' ? 1 : n - 1)) % n; this.avaaSivu(i); this.tabs[i].focus(); this.snd('klikkaus'); e.preventDefault(); return; }
    const f = document.activeElement, navissa = !!f?.closest?.('#aset .nav'), alhaalla = !!f?.closest?.('#aset .ali'), r = f?.closest?.('.r, .taso');
    if (c === 'Delete' && f?.classList.contains('k')) { const i = [...r.querySelectorAll('.k')].indexOf(f); this.vaihda(r._d, i, null); e.preventDefault(); return; }
    const dy = c === 'ArrowDown' ? 1 : c === 'ArrowUp' ? -1 : 0, dx = c === 'ArrowRight' ? 1 : c === 'ArrowLeft' ? -1 : 0;
    if (!dy && !dx) return;
    const rivit = this.rivit.map((x) => x.e).filter((x) => x.querySelector('button:not(:disabled):not([hidden]), input:not(:disabled)')), mene = (b) => { b.focus({ focusVisible: true }); this.g.menu.hoverSound(); };
    if (navissa || alhaalla) {   // välilehtirivi, lista ja alarivi kiertävät pystysuunnassa
      if (navissa && dx) { const n = SIVUT.length, i = (this.sivu + dx + n) % n; this.avaaSivu(i); mene(this.tabs[i]); } else if (dx) mene(f === this.paluu && !this.nollaa.disabled ? this.nollaa : this.paluu);
      else if (navissa === dy > 0) { this.siirry(navissa ? rivit[0] : rivit.at(-1), 0); this.g.menu.hoverSound(); } else mene(navissa ? this.paluu : this.tabs[this.sivu]);
      e.preventDefault(); return;
    }
    if (!r) { this.siirry(this.rivit[0].e, 0); e.preventDefault(); return; }
    if (dy) {
      const i = rivit.indexOf(r) + dy, sar = Math.max(0, [...r.querySelectorAll('.k')].indexOf(f));
      if (rivit[i]) { this.siirry(rivit[i], sar); this.g.menu.hoverSound(); } else mene(dy < 0 ? this.tabs[this.sivu] : this.paluu);
      e.preventDefault(); return;
    }
    if (f.type === 'range') return;   // selain siirtää säädintä
    e.preventDefault();
    if (f.classList.contains('kyt')) { if ((f.getAttribute('aria-checked') === 'true') !== dx > 0) f.click(); return; }
    const l = [...(r.querySelectorAll(f.classList.contains('k') ? '.k' : '[role=radio]'))], q = l[l.indexOf(f) + dx];
    if (q) { q.focus(); if (q._x !== undefined) q.click(); }
  }
  siirry(e, sar) {
    const b = e.querySelectorAll('.k')[sar] || e.querySelector('[role=radio][tabindex="0"], input, .kyt, button');
    b?.focus({ preventScroll: true, focusVisible: true }); e.scrollIntoView({ block: 'nearest' });
  }
}
