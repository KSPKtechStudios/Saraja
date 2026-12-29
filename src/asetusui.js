// Asetusvalikko: Grafiikka, Ohjaus, Ääni ja Peli. Arvot ovat asetukset.js:ssä ja näppäimet nappaimet.js:ssä.
// Sivu on vasemmassa reunassa suoraan kuvan päällä, ja pelissä hahmo siirtyy sen viereen: muutoksen näkee heti.
// Joka rivillä on kolme palstaa: nimi, arvo ja säädin. Oranssi on vain rivillä, jolla ollaan.
// Näppäimistö: ylös ja alas = rivi, vasen ja oikea = arvo, Q ja E = välilehti, Esc = takaisin.
import { A, aseta, asetaMonta, onAsetus, palauta, oletuksissa, nykyinenTaso, TASOT, EFEKTIT, kosketus } from './asetukset.js';
import { RYHMAT, TOIMINNOT, VARATUT, napit, asetaNappi, tunnus, nimi, koodit } from './nappaimet.js';
import { keyCap } from './uiskin.js';
import { linjaan } from './menu.js';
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
  korkea: 'Valonsäteet, heijastukset, kulmien varjostus ja tarkat varjot. Voimakas rusko ja pilvien varjot.',
  ultra: 'Ruoho ja maisema ulottuvat kauemmas. Vaatii tehokkaan näytönohjaimen.',
  oma: 'Omat valinnat alla olevista asetuksista.',
};
const KUORMA = ['', ' Vie vähän tehoa.', ' Vie jonkin verran tehoa.', ' Vie paljon tehoa.'];
const SIVUT = [
  { id: 'kuva', nm: 'Grafiikka', osat: [
    [null, [{ t: 'taso', k: 'taso', nm: 'Grafiikan taso', v: [['kevyt', 'Kevyt'], ['matala', 'Matala'], ['keski', 'Keskitaso'], ['korkea', 'Korkea'], ['ultra', 'Ultra']], sel: () => TASO_SEL[nykyinenTaso()] }]],
    ['Näyttö', [
      { t: 'koko', k: 'koko', nm: 'Koko näyttö', sel: 'Chrome ja Edge jättävät koko näytössä myös Ctrl-yhdistelmät pelille, joten Ctrl ja W yhtä aikaa eivät sulje välilehteä.' },
      liuku('nakokentta', 'Näkökenttä', [50, 85, 1], '°', 'Kuinka laajasti maisemaa mahtuu kuvaan. Leveä kuva saa kaukaiset kohteet näyttämään pienemmiltä.'),
      liuku('kirkkaus', 'Kirkkaus', [70, 150, 5], ' %', 'Koko kuvan valoisuus. Yöt ovat pimeitä myös kirkkaalla kuvalla.'),
      valinta('katto', 'Kuvataajuus enintään', [[30, '30'], [60, '60'], [120, '120'], [0, 'Ei rajaa']], 'Raja vähentää lämpöä ja tuulettimen ääntä. Selain ei ylitä näytön omaa taajuutta.'),
      kytkin('fps', 'Näytä kuvataajuus', 'Kuvien määrä sekunnissa vasempaan yläkulmaan sekä näytönohjaimen ja prosessorin aika kuvaa kohden.'),
    ]],
    ['Tarkkuus', [
      liuku('tarkkuus', 'Piirtotarkkuus', [50, 150, 5], ' %', (ui) => `Kuva piirtyy nyt ${ui.koko()} pikselin kokoisena. Pienempi arvo auttaa eniten, kun peli nykii.`),
      kytkin('autotarkkuus', 'Automaattinen tarkkuus', 'Piirtotarkkuus laskee, kun peli hidastuu, ja palaa ennalleen, kun kone taas ehtii.'),
      valinta('pikselit', 'Pikselikoko', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], 'Suurempi pikseli tekee kuvasta karkeampaa pikselitaidetta ja keventää piirtämistä.'),
    ]],
    ['Maisema', [
      valinta('nakyvyys', 'Näkyvyys', [['lyhyt', '140 m'], ['keski', '190 m'], ['pitka', '240 m'], ['kaukas', '340 m']], 'Kuinka kauas maa ja puut piirretään tarkasti.', { ku: 3 }),
      valinta('kauko', 'Kaukomaisema', [['pois', 'Pois'], ['lyhyt', '1 km'], ['keski', '1,6 km'], ['pitka', '2,4 km']], 'Karkeampi maasto ja metsä tarkan alueen takana. Kevyt piirtää. Tarvitsee jälkikäsittelyn.', { ku: 1, kun: () => A.jalki }),
      valinta('ruoho', 'Ruoho', [['pois', 'Pois'], ['vahan', 'Vähän'], ['normaali', 'Normaali'], ['paljon', 'Paljon']], 'Kuinka kauas ruoho ja saniaiset kasvavat hahmon ympärillä.', { ku: 2 }),
      valinta('sadetaso', 'Sade', [['vahan', 'Vähän'], ['normaali', 'Tavallinen'], ['runsas', 'Runsas']], 'Pisaroiden määrä. Vähäisellä sateella myös kaatosateen höyry jää pois.', { ku: 1 }),
      valinta('varjot', 'Varjot', [['pois', 'Pois'], ['matala', 'Karkeat'], ['keski', 'Tavalliset'], ['korkea', 'Tarkat']], 'Auringon ja kuun heittämien varjojen tarkkuus.', { ku: 3 }),
    ]],
    ['Tunnelma', [
      valinta('ilme', 'Kuvan ilme', [['ennallaan', 'Alkuperäinen'], ['kiillotettu', 'Kiillotettu'], ['dramaattinen', 'Dramaattinen']], 'Valon ja värien voima: vastavalo lehdissä, iltarusko, kuutamo ja varjojen syvyys. Tarvitsee jälkikäsittelyn.', { ku: 1, kun: post }),
      valinta('pilvivarjot', 'Pilvien varjot', [['pois', 'Pois'], ['hennot', 'Hennot'], ['vahvat', 'Vahvat']], 'Pilvien varjot kulkevat maiseman yli tuulen mukana.', { ku: 1, kun: post }),
      valinta('sadevoima', 'Valonsäteiden voimakkuus', [['hennot', 'Hennot'], ['tavalliset', 'Tavalliset'], ['vahvat', 'Vahvat']], 'Kuinka selvästi auringon säteet erottuvat ilmassa.', { ku: 1, kun: () => post() && A.volumetric }),
    ]],
    ['Tehosteet', [
      kytkin('jalki', 'Jälkikäsittely', 'Aaltoileva vesi, sumu ja värien viimeistely. Muut tehosteet toimivat vain tämän kanssa.', { ku: 2 }),
      kytkin('volumetric', 'Valonsäteet', 'Auringon säteet erottuvat usvassa ja latvusten välissä. Vaatii varjot.', { ku: 3, kun: () => A.jalki && A.varjot !== 'pois' }),
      kytkin('ssr', 'Veden heijastukset', 'Rannat ja taivas peilautuvat veteen. Raskas vain, kun vettä on näkyvissä.', { ku: 3, kun: post }),
      kytkin('ssao', 'Kulmien varjostus', 'Pehmeä varjo koloissa, hirsien väleissä ja puiden tyvillä.', { ku: 2, kun: post }),
      kytkin('bloom', 'Hehku', 'Tuli, aurinko ja seitojen valo loistavat ympärilleen.', { ku: 1, kun: post }),
      kytkin('smaa', 'Reunanpehmennys', 'Poistaa sahalaidat oksista ja rakennusten reunoista.', { ku: 1, kun: post }),
      kytkin('dof', 'Syväterävyys', 'Kaukainen maisema sumenee niin kuin kameran kuvassa.', { ku: 2, kun: post }),
      kytkin('liikesumu', 'Liikesumennus', 'Maisema sumenee, kun kamera kääntyy tai liikkuu nopeasti. Oma hahmo pysyy terävänä.', { ku: 1, kun: post }),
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
    ['Rakentaminen', [
      valinta('rakkamera', 'Kamera rakentaessa', [['vasen', 'Vasemmalla'], ['keski', 'Takana'], ['oikea', 'Oikealla']], 'Vasara kädessä kamera siirtyy hahmon sivulle, joten eteen asetettava pala näkyy.'),
    ]],
    ['Taistelu', [
      kytkin('tahtaysapu', 'Tähtäysapu', 'Lyönti kääntyy lähellä olevaan viholliseen, vaikka katsoisit hieman sen ohi.'),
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
    ['Liike', [kytkin('tarahdys', 'Kameran tärähdys', 'Kamera heilahtaa hieman, kun isku osuu.'), kytkin('rauha', 'Vähennä liikettä', 'Päävalikon kuvat pysyvät paikallaan, eikä kamera hätkähdä iskuista tai maahisen pelästyttäessä.'), kytkin('valahdykset', 'Kirkkaat salamat', 'Ukkosella taivas välähtää monta kertaa peräkkäin. Pois päältä jokainen salama on yksi himmeä leimahdus.')]],
    ['Maailma', [{ t: 'siemen', k: 'siemen', nm: 'Maailman siemen', sel: 'Samalla siemenellä syntyy sama maailma. Sen voi kirjoittaa uuden pelin alussa.' }]],
    ['Kehittäjätyökalut', [kytkin('kehittaja', 'Kehittäjätyökalut', 'Testaamiseen: esineet, sää, olennot ja lentotila. Aukeavat pelissä näppäimellä § tai F2. Pois kytkettynä näppäin ei tee mitään.')]],
  ] },
];

// asetuksen nimen paikalla: hiiri, jonka rulla on korostettu ja nuolet näyttävät pyörityksen (ohje 572)
const RULLA = `<svg viewBox="0 0 22 20" role="img" aria-label="Hiiren rulla"><rect x="1" y="1" width="13" height="18" rx="6.5" fill="none" stroke="currentColor" stroke-width="1.4"/><rect class="ru" x="5.9" y="4" width="3.2" height="6" rx="1.6"/><path class="ru" d="M19 2.5l2.6 3.8h-5.2zM19 12.5l2.6-3.8h-5.2z"/></svg>`;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

export class AsetusUI {
  constructor(game) {
    this.g = game; this.auki = false; this.sivu = 0; this.vieri = [0, 0, 0, 0];
    const root = this.root = el('div', 'vp hidden');
    root.id = 'aset'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Asetukset');
    root.innerHTML = `<div class="ap"><h2>Asetukset</h2><div class="nav" role="tablist">${SIVUT.map((s, i) => `<button role="tab" data-i="${i}">${s.nm}</button>`).join('')}</div>
      <div class="lista" role="tabpanel" tabindex="-1"></div><p class="sel" aria-live="polite"></p>
      <div class="ali"><button class="rivi paluu"><span class="t">Takaisin</span></button><button class="rivi nollaa"><span class="t">Palauta oletukset</span></button></div></div>`;
    document.body.appendChild(root);
    const $ = (q) => root.querySelector(q);
    this.ap = $('.ap'); this.lista = $('.lista'); this.tabs = [...root.querySelectorAll('[role=tab]')];
    this.sel = $('.sel'); this.nollaa = $('.nollaa'); this.paluu = $('.paluu'); linjaan($('h2'));
    for (const e of [this.paluu, this.nollaa]) linjaan(e.lastChild);
    this.tabs.forEach((b) => { b.firstChild.replaceWith(linjaan(el('span', '', b.textContent))); });
    this.tabs.forEach((b, i) => b.addEventListener('click', () => { if (i !== this.sivu) this.snd('klikkaus'); this.avaaSivu(i); }));
    this.paluu.addEventListener('click', () => { this.snd('klikkaus'); this.sulje(); });
    this.nollaa.addEventListener('click', () => {
      if (!this.varma) { this.varma = setTimeout(() => this.peruVarma(), 3500); this.nollaa.lastChild.textContent = 'Palautetaanko varmasti?'; this.snd('klikkaus'); return; }
      this.peruVarma(); this.snd('asetus'); this.paluu.focus({ focusVisible: false }); palauta(SIVUT[this.sivu].id);   // nappi häviää, joten valinta siirtyy viereiseen
      this.kerro('Oletukset ovat taas käytössä.');
    });
    root.addEventListener('pointerover', (e) => {
      const b = e.target.closest('button, input'); if (b && b !== this.viime && e.pointerType === 'mouse') game.menu?.hoverSound(); this.viime = b;
      const r = e.target.closest('.r, .ali .rivi'); if (r && e.pointerType === 'mouse') this.osoita(r);
    });
    root.addEventListener('pointerdown', (e) => { const r = e.target.closest('.r'); if (r) this.osoita(r); });
    root.addEventListener('focusin', (e) => { const r = e.target.closest('.r, .ali .rivi'); if (r) this.osoita(r); });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('keydown', (e) => this.nappain(e), true);
    for (const t of ['mousedown', 'mouseup', 'click', 'auxclick']) addEventListener(t, (e) => this.hiiri(e), true);
    addEventListener('resize', () => { if (this.auki) this.asettele(); });
    document.addEventListener('fullscreenchange', () => { if (this.auki) this.paivita(); });
    onAsetus(() => { if (this.auki) this.paivita(); });
  }

  snd(n) { this.g.sfx.uiSound(n, n === 'asetus' ? MENU_VOL.setting : MENU_VOL.press); }
  peruVarma() { clearTimeout(this.varma); this.varma = 0; this.nollaa.lastChild.textContent = 'Palauta oletukset'; }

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
  }
  sulje() {
    if (!this.auki) return;
    this.lopetaKuuntelu(); this.peruVarma();
    this.auki = false; this.root.classList.add('hidden'); document.body.classList.remove('aset-auki', 'aset-mittarit');
    this.g.camera.clearViewOffset(); this.g.resize();
    document.activeElement?.blur?.();
    if (this.g.state === 'menu') { this.g.menu.tausta(); this.g.menu.lista?.kohdista(); } else if (this.peliin) this.g.resume(); else this.g.ui.tauko?.kohdista();
  }
  asettele() {
    // pelin kuva siirtyy näkyviin jäävän alueen keskelle
    const w = innerWidth, h = innerHeight, p = this.ap.getBoundingClientRect().width;
    document.documentElement.style.setProperty('--aset', p + 'px');
    if (this.g.state === 'play' && p < w * 0.85) this.g.camera.setViewOffset(w, h, -p / 2, 0, w, h); else this.g.camera.clearViewOffset();
  }

  // ---------- sivu ----------
  avaaSivu(i) {
    this.lopetaKuuntelu(); this.peruVarma();
    this.vieri[this.sivu] = this.lista.scrollTop; this.sivu = i;
    document.body.classList.toggle('aset-mittarit', SIVUT[i].id === 'peli');   // mittarit näkyvät vain, kun niitä säädetään
    this.tabs.forEach((b, j) => { b.setAttribute('aria-selected', j === i); });
    this.lista.replaceChildren(); this.rivit = [];
    for (const [ots, l] of SIVUT[i].osat) {
      if (ots) this.lista.append(el('h3', '', ots));
      for (const d of l) { const r = this.rivi(d); if (r) { this.lista.append(r.e); this.rivit.push(r); } }
    }
    this.lista.scrollTop = this.vieri[i];
    this.paivita(); this.osoita(this.rivit[0].e);
  }

  rivi(d) {
    if (d.t === 'koko' && !document.fullscreenEnabled) return null;
    const e = el('div', 'r'), L = el('span', 'l', d.nm); e.append(L);
    if (d.k === 'rulla') { L.innerHTML = RULLA; L.classList.add('hiiri'); }
    let nayta;
    if (d.t === 'valinta' || d.t === 'taso') {   // arvo on sana, ja sen vieressä on pätkä jokaista vaihtoehtoa kohden
      const taso = d.t === 'taso', a = el('button', 'a'), v = this.ryhma(d, d.v, (x) => (taso ? asetaMonta(TASOT[x]) : aseta(d.k, x)));
      a.tabIndex = -1; a.setAttribute('aria-hidden', 'true'); a.addEventListener('click', () => v.seuraava()); e.append(a, v.e);
      nayta = () => { const x = taso ? nykyinenTaso() : A[d.k]; v.nayta(x); a.textContent = d.v.find(([y]) => y === x)?.[1] || 'Oma'; };
    }
    if (d.t === 'kytkin' || d.t === 'koko') {
      const b = el('button', 'kyt', '<span class="a"></span><i></i>'), t = b.firstChild, on = () => (d.t === 'koko' ? !!document.fullscreenElement : A[d.k]);
      b.setAttribute('role', 'switch'); b.setAttribute('aria-label', d.nm);
      b.addEventListener('click', () => { if (d.t === 'koko') this.kokoNaytto(); else { this.g.sfx.init(false); aseta(d.k, !A[d.k]); } this.snd('asetus'); });
      e.append(b); nayta = () => { b.setAttribute('aria-checked', on()); t.textContent = on() ? 'Päällä' : 'Pois'; };
    }
    if (d.t === 'liuku') {
      const i = el('input'), o = el('output', 'a'), [a, b, st] = d.r;
      Object.assign(i, { type: 'range', min: a, max: b, step: st }); i.setAttribute('aria-label', d.nm);
      i.addEventListener('input', () => aseta(d.k, +i.value));
      i.addEventListener('change', () => this.nayte(d.k));
      e.append(o, i);
      nayta = () => { i.value = A[d.k]; i.style.setProperty('--p', (A[d.k] - a) / (b - a) * 100 + '%'); o.textContent = A[d.k] + d.yks; i.setAttribute('aria-valuetext', o.textContent); };
    }
    if (d.t === 'nappi') {
      const ruudut = [0, 1].map((p) => {
        const w = el('div', 'nap'), b = el('button', 'k'), x = el('button', 'x', '×');
        x.tabIndex = -1; x.setAttribute('aria-label', 'Poista näppäin');
        b.addEventListener('click', () => { this.snd('klikkaus'); this.kuuntele(d, p, b); });
        x.addEventListener('click', () => { this.vaihda(d, p, null); });
        w.append(b, x); e.append(w); return b;
      });
      nayta = () => {
        const n = napit(d.k); e.classList.toggle('vailla', !n[0] && !n[1] && TOIMINNOT[d.k].oletus.length > 0);
        ruudut.forEach((b, p) => {
          if (this.kuulee?.b === b) return;
          b.classList.toggle('tyhja', !n[p]); const t = tunnus(n[p]);
          b.innerHTML = !t ? '–' : t === 'LMB' || t === 'RMB' || t === 'WHEEL' ? keyCap(t).replace(/<\/?kbd[^>]*>/g, '') : t;
          b.setAttribute('aria-label', `${d.nm}, ${p ? 'toinen' : 'ensimmäinen'} näppäin: ${n[p] ? nimi(n[p]) : 'ei mitään'}`);
        });
      };
    }
    if (d.t === 'siemen') {
      const o = el('span', 'tieto a'), b = el('button', 'kopioi', 'Kopioi'); e.append(o, b);
      const arvo = () => (this.g.state === 'play' || this.g.hasSave() ? String(this.g.world.seed) : '');
      b.addEventListener('click', () => { navigator.clipboard?.writeText(arvo()).then(() => { b.textContent = 'Kopioitu'; setTimeout(() => { b.textContent = 'Kopioi'; }, 1600); }).catch(() => getSelection().selectAllChildren(o)); this.snd('klikkaus'); });
      nayta = () => { o.textContent = arvo() || 'Ei tallennusta'; b.hidden = !arvo(); };
    }
    return this.liita(d, e, nayta);
  }
  liita(d, e, nayta) { e._d = d; return { d, e, nayta }; }
  // vierekkäiset vaihtoehdot, joista yksi on valittu
  ryhma(d, v, valitse) {
    const e = el('div', 'val'); e.setAttribute('role', 'radiogroup'); e.setAttribute('aria-label', d.nm);
    const b = v.map(([x]) => {
      const q = el('button'); q.setAttribute('role', 'radio'); q._x = x;
      q.addEventListener('click', () => { valitse(x); this.snd('asetus'); }); e.append(q); return q;
    });
    b.forEach((q, i) => { q.setAttribute('aria-label', v[i][1]); q.title = v[i][1]; });
    return { e, seuraava: () => { const i = b.findIndex((q) => q.getAttribute('aria-checked') === 'true'); b[(i + 1) % b.length].click(); },
      nayta: (x) => { const i = b.findIndex((q) => q._x === x); b.forEach((q, j) => { q.setAttribute('aria-checked', j === i); q.tabIndex = j === Math.max(0, i) ? 0 : -1; }); } };
  }

  paivita() {
    for (const { d, e, nayta } of this.rivit) {
      nayta();
      if (d.kun) { const on = d.kun(); e.classList.toggle('ei', !on); e.querySelectorAll('button, input').forEach((b) => { b.disabled = !on; }); }
    }
    this.nollaa.classList.toggle('hidden', oletuksissa(SIVUT[this.sivu].id));
    if (this.akt?._d) this.selita(this.akt._d);
  }
  // rivi, jolla ollaan: oranssi ja selite alhaalla
  osoita(e) {
    if (this.akt === e || this.kuulee) return;
    this.akt?.classList.remove('akt', 'on'); this.akt = e; e.classList.add(e._d ? 'akt' : 'on');
    if (e._d) this.selita(e._d);
  }
  selita(d) { this.kerro((typeof d.sel === 'function' ? d.sel(this) : d.sel || '') + KUORMA[d.ku || 0]); }
  kerro(p) { this.sel.textContent = p; }
  koko() { const k = this.g.pikselisuhde; return `${Math.floor(innerWidth * k)} × ${Math.floor(innerHeight * k)}`; }   // piirtotarkkuus juuri nyt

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
    } catch { this.kerro('Selain ei antanut lupaa. Kokeile näppäintä F11.'); }
  }

  // ---------- näppäimen vaihto ----------
  kuuntele(d, p, b) {
    this.lopetaKuuntelu();
    this.kuulee = { d, p, b }; b.classList.add('kuuntelee'); b.classList.remove('tyhja'); b.textContent = 'Paina näppäintä';
    this.kerro('Paina uutta näppäintä tai hiiren painiketta. Esc peruu, Delete tyhjentää.');
  }
  lopetaKuuntelu() { const k = this.kuulee; if (!k) return; this.kuulee = null; k.b.classList.remove('kuuntelee'); this.paivita(); }
  vaihda(d, p, f) {
    const v = asetaNappi(d.k, p, f); this.lopetaKuuntelu(); this.paivita(); this.snd('asetus');
    this.kerro(v || (f ? `Näppäin on nyt ${nimi(f)}.` : 'Näppäin poistettiin.') + (d.sel ? ' ' + d.sel : ''));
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
      else if (VARATUT.has(c)) this.kerro(`${tunnus(c)} on selaimen oma näppäin. Valitse toinen.`);
      else if (c) this.vaihda(d, p, c);
      return;
    }
    if (c === 'Escape' || (!e.repeat && koodit(c).includes('KeyO'))) { e.preventDefault(); this.sulje(); return; }
    if (c === 'KeyQ' || c === 'KeyE') { const n = SIVUT.length, i = (this.sivu + (c === 'KeyE' ? 1 : n - 1)) % n; this.avaaSivu(i); this.tabs[i].focus(); this.snd('klikkaus'); e.preventDefault(); return; }
    const f = document.activeElement, navissa = !!f?.closest?.('#aset .nav'), alhaalla = !!f?.closest?.('#aset .ali'), r = f?.closest?.('.r');
    if (c === 'Delete' && f?.classList.contains('k')) { const i = [...r.querySelectorAll('.k')].indexOf(f); this.vaihda(r._d, i, null); e.preventDefault(); return; }
    const dy = c === 'ArrowDown' ? 1 : c === 'ArrowUp' ? -1 : 0, dx = c === 'ArrowRight' ? 1 : c === 'ArrowLeft' ? -1 : 0;
    if (!dy && !dx) return;
    const rivit = this.rivit.map((x) => x.e).filter((x) => x.querySelector('button:not(:disabled):not([hidden]):not(.a), input:not(:disabled)')), mene = (b) => { b.focus({ focusVisible: true }); this.g.menu.hoverSound(); };
    if (navissa || alhaalla) {   // välilehtirivi, lista ja alarivi kiertävät pystysuunnassa
      if (navissa && dx) { const n = SIVUT.length, i = (this.sivu + dx + n) % n; this.avaaSivu(i); mene(this.tabs[i]); } else if (dx) mene(f === this.paluu && !this.nollaa.classList.contains('hidden') ? this.nollaa : this.paluu);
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
    const b = e.querySelectorAll('.k')[sar] || e.querySelector('[role=radio][tabindex="0"], input, .kyt, .kopioi');
    b?.focus({ preventScroll: true, focusVisible: true }); e.scrollIntoView({ block: 'nearest' });
  }
}
