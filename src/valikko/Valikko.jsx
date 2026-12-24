// Päävalikon näkymät. Peli ja selaimen tallennus luetaan suoraan pelistä (menu.g), ja index.jsx hoitaa taustan.
// Valittu rivi = kohdistettu painike: hiiri, nuolet, W ja S sekä Tab siirtävät samaa valintaa.
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { GODS } from '../lore.js';
import { ACHIEVEMENTS } from '../achievements.js';
import { BIOME_NAMES } from '../terrain.js';
import { A, nykyinenTaso } from '../asetukset.js';
import { tayta, tunnus } from '../nappaimet.js';
import { textMask, stoneText } from '../logo.js';
import { Kuvake } from './ikonit.jsx';

const Ymp = createContext(null);
const useMenu = () => useContext(Ymp).menu;
const TASOT = { kevyt: 'Kevyt', matala: 'Matala', keski: 'Keskitaso', korkea: 'Korkea', ultra: 'Ultra', oma: 'Omat valinnat' };
const SEIDAN_KUVA = { ukko: 'salama', tapio: 'kuusi', ahti: 'hauki', mielikki: 'marja', vainamoinen: 'kantele' };
const SAAVUTUKSEN_KUVA = { tervetuloa: 'joutsen', muinaismuistoja: 'hirvi', kvartsi: 'kvartsi' };

// ---------- valinta ja näppäimet ----------
// kohdat: [{ id, aja, estetty, kentta }]. Palauttaa valitun tunnuksen ja rivin ominaisuudet (nimi) => props.
function useNavi(kohdat, { alku, esc }) {
  const menu = useMenu(), [valittu, valitse] = useState(alku), rivit = useRef({}), nyt = useRef(), avattu = useRef(performance.now());
  nyt.current = { kohdat, valittu, esc };
  const siirry = (id, aani = true) => { if (id === nyt.current.valittu) return; valitse(id); if (aani) menu.hoverSound(); };
  // näkymän avannut painallus (esim. kaksoisnapsautus) ei saa osua heti seuraavaan painikkeeseen
  const aja = (k) => { if (!k || k.estetty || !k.aja || performance.now() - avattu.current < 250) return; menu.painallus(); k.aja(); };

  useEffect(() => { rivit.current[valittu]?.focus({ preventScroll: true }); }, [valittu]);
  useEffect(() => {
    const nappain = (e) => {
      if (!menu.active || menu.g.ui.asetukset.auki || e.ctrlKey || e.metaKey || e.altKey) return;
      const s = nyt.current, l = s.kohdat.filter((k) => !k.estetty), i = l.findIndex((k) => k.id === s.valittu), k = l[i], c = e.code, kirjoittaa = k?.kentta;
      const askel = c === 'ArrowDown' || (c === 'KeyS' && !kirjoittaa) || (c === 'Tab' && !e.shiftKey) ? 1
        : c === 'ArrowUp' || (c === 'KeyW' && !kirjoittaa) || (c === 'Tab' && e.shiftKey) ? -1 : 0;
      if (askel) siirry(l[(i + askel + l.length) % l.length].id);
      else if (e.repeat) return;
      else if (c === 'Enter' || c === 'NumpadEnter' || (c === 'Space' && !kirjoittaa)) aja(k);
      else if (c === 'Escape') s.esc?.();
      else return;
      e.preventDefault();
    };
    addEventListener('keydown', nappain);
    return () => removeEventListener('keydown', nappain);
  }, []);

  const rivi = (id) => {
    const k = kohdat.find((q) => q.id === id);
    return {
      valittu: valittu === id, estetty: k.estetty,
      nappi: {
        ref: (e) => { rivit.current[id] = e; }, tabIndex: valittu === id ? 0 : -1,
        onPointerMove: (e) => { if (e.pointerType === 'mouse') siirry(id); }, onFocus: () => siirry(id, false), onClick: () => aja(k),
      },
    };
  };
  return [valittu, rivi, valitse];
}

// ---------- osat ----------
function Logo() {
  const { menu, tila } = useContext(Ymp), el = useRef();
  useLayoutEffect(() => {
    const px = menu.pikseli / (devicePixelRatio || 1), koe = textMask('SARAJA', 40, 0.04);
    const cv = stoneText('Saraja', Math.max(22, Math.min(200, Math.round(40 * (Math.min(innerWidth, innerHeight * 1.78) * 0.36 / px) / koe.W)))), m = cv.meta;
    Object.assign(cv.style, { width: cv.width * px + 'px', height: cv.height * px + 'px', marginLeft: -m.x0 * px + 'px', marginBottom: -(cv.height - 1 - m.inkBot) * px + 'px' });   // varjon tila ei vie paikkaa
    el.current.replaceChildren(cv);
    el.current.style.width = (m.x1 - m.x0 + 1) * px + 'px';
  }, [tila.mitta]);
  return <h1 ref={el} aria-label="Saraja" className="[&_canvas]:max-w-none" />;
}

const Viiva = ({ className = '' }) => (
  <div aria-hidden="true" className={`flex items-center gap-2 text-viiva ${className}`}>
    <span className="h-px flex-1 bg-current" /><Kuvake nimi="salmiakki" className="text-sammal" /><span className="h-px flex-1 bg-current" />
  </div>
);

// Valikon rivi: valittuna luunvalkoinen teksti, punamultainen nuoli vieressä ja terävä viiva alla
function Kohta({ valittu, estetty, nappi, koko = 'text-kohta py-3.5', fontti = 'font-kivi font-semibold', merkki, children }) {
  return (
    <button type="button" disabled={estetty} {...nappi}
      className={`relative flex w-fit items-center gap-3 whitespace-nowrap leading-none ${koko} ${fontti} ${valittu ? 'text-luu' : estetty ? 'text-himmea' : 'text-sammal'}`}>
      {valittu && <span className="absolute right-full top-1/2 mr-4 -translate-y-1/2 text-punamulta"><Kuvake nimi="nuoli" hehku /></span>}
      {merkki}{children}
      {valittu && <span className="absolute inset-x-0 bottom-0 h-px origin-left animate-piirto bg-punamulta" />}
    </button>
  );
}
const Pikku = (p) => <Kohta koko="text-leipa py-2" fontti="font-mono" {...p} />;

const Rivit = ({ rivit }) => (
  <dl className="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-1.5 whitespace-nowrap font-mono text-leipa leading-snug">
    {rivit.map(([nimi, arvo]) => <div key={nimi} className="contents"><dt className="text-sammal">{nimi}</dt><dd className="text-luu">{arvo}</dd></div>)}
  </dl>
);
const Seidat = ({ avoinna }) => (
  <span className="flex items-center gap-1.5" role="img" aria-label={`${avoinna} / ${GODS.length}`}>
    {GODS.map((g, i) => <Kuvake key={g.id} nimi={i < avoinna ? 'salmiakki' : 'ontto'} className={i < avoinna ? 'text-virva' : 'text-himmea'} />)}
  </span>
);
const Sivu = ({ otsikko, children }) => (
  <section className="flex min-h-0 flex-1 flex-col"><h2 className="font-kivi text-otsikko font-semibold leading-none text-luu">{otsikko}</h2>{children}</section>
);

// ---------- valitun kohdan tiedot ----------
function Tiedot({ id }) {
  const { tila, menu } = useContext(Ymp), g = menu.g, t = tila.tallennus, avatut = ACHIEVEMENTS.filter((a) => g.ach.got[a.id]);
  const tieto = {
    jatka: () => ['nuotio', [['Päivä', `${t.paiva}, ${t.aika}`], ['Paikka', t.paikka], ['Elinvoima', t.elo], ['Seidat', <Seidat avoinna={t.seidat} />]]],
    uusi: () => ['vene', [['Saari', 'Satunnainen tai oma siemen'], ['Alku', 'Niitty, aamu, tyhjät kädet'], ['Tallennus', t ? `Korvaa päivän ${t.paiva}` : 'Ei aiempaa']]],
    loitsut: () => ['kantele', [['Seidat', <Seidat avoinna={t?.seidat || 0} />], ['Herätetty', (t && GODS.filter((q) => g.blessed.has(q.id)).map((q) => q.name).join(', ')) || 'Ei vielä yhtään']]],
    asetukset: () => ['hannunvaakuna', [['Grafiikka', TASOT[nykyinenTaso()]], ['Äänet', A.aanet ? `${A.paa} %` : 'Pois'], ['Hiiri', `${A.herkkyys} %`]]],
    poistu: () => ['kallo', [['Tallennus', t ? `Selaimessa, päivä ${t.paiva}` : 'Ei tallennusta']]],
    saavutukset: () => ['joutsen', [['Avattu', `${avatut.length} / ${ACHIEVEMENTS.length}`], ['Viimeisin', avatut.sort((a, b) => g.ach.got[b.id] - g.ach.got[a.id])[0]?.name || 'Ei vielä yhtään']]],
    tekijat: () => ['kirves', [['Peli', 'KSPKtech Studios'], ['Versio', menu.versio]]],
  }[id]();
  return (
    <div className="flex h-24 items-start gap-6" aria-live="polite">
      <Kuvake nimi={tieto[0]} className="text-luu" /><Rivit rivit={tieto[1]} />
    </div>
  );
}

// ---------- näkymät ----------
function Alku({ avaa, muisti }) {
  const { tila, menu } = useContext(Ymp);
  const kohdat = [
    { id: 'jatka', nimi: 'Jatka matkaa', estetty: !tila.tallennus, aja: () => menu.g.start(true) },
    { id: 'uusi', nimi: 'Uusi tarina', aja: () => avaa('uusi') },
    { id: 'loitsut', nimi: 'Loitsut ja taidot', aja: () => avaa('loitsut') },
    { id: 'asetukset', nimi: 'Asetukset', aja: () => menu.g.ui.toggleSettings(true) },
    { id: 'poistu', nimi: 'Poistu', aja: () => menu.poistu(() => avaa('hyvasti')) },
    { id: 'saavutukset', nimi: 'Saavutukset', pikku: true, aja: () => avaa('saavutukset') },
    { id: 'tekijat', nimi: 'Tekijät', pikku: true, aja: () => avaa('tekijat') },
  ];
  const [valittu, rivi, valitse] = useNavi(kohdat, { alku: muisti || (tila.tallennus ? 'jatka' : 'uusi'), esc: () => valitse('poistu') });
  return (
    <>
      <nav aria-label="Päävalikko">
        {kohdat.filter((k) => !k.pikku).map((k) => <Kohta key={k.id} {...rivi(k.id)}>{k.nimi}</Kohta>)}
        <div className="mt-5 flex flex-col">{kohdat.filter((k) => k.pikku).map((k) => <Pikku key={k.id} {...rivi(k.id)}>{k.nimi}</Pikku>)}</div>
      </nav>
      <div className="mt-auto max-h-[500px]:hidden w-108"><Viiva className="mb-6" /><Tiedot id={valittu} /></div>
    </>
  );
}

function Uusi({ takaisin }) {
  const { tila, menu } = useContext(Ymp), t = tila.tallennus, [siemen, aseta] = useState('');
  const aloita = () => menu.g.start(false, siemen);
  const [, rivi, valitse] = useNavi([
    { id: 'siemen', kentta: true, aja: () => valitse('aloita') }, { id: 'aloita', aja: aloita }, { id: 'takaisin', aja: takaisin },
  ], { alku: t ? 'takaisin' : 'aloita', esc: takaisin });   // vanhaa tallennusta ei voi hukata pelkkää Enteriä painamalla
  const s = rivi('siemen');
  return (
    <Sivu otsikko="Uusi tarina">
      <p className="mt-6 max-w-120 font-mono text-leipa leading-relaxed text-sammal">
        {t ? <>Nykyinen tarina poistuu pysyvästi: <span className="text-luu">päivä {t.paiva}, {t.paikka.toLowerCase()}</span>.</> : 'Samalla siemenellä syntyy aina sama saari.'}
      </p>
      <label className="mt-8 block w-84 font-mono text-pieni text-sammal">
        Maailman siemen
        <input {...s.nappi} onClick={undefined} value={siemen} onChange={(e) => aseta(e.target.value)} maxLength={24} autoComplete="off" spellCheck={false} placeholder="Satunnainen"
          className={`lovi mt-2 block w-full bg-kuusi px-4 py-3 text-leipa text-luu placeholder:text-sammal ${s.valittu ? 'outline-none ring-1 ring-inset ring-punamulta' : ''}`} />
      </label>
      <div className="mt-8"><Kohta {...rivi('aloita')}>{t ? 'Poista vanha ja aloita' : 'Aloita'}</Kohta><Kohta {...rivi('takaisin')}>Takaisin</Kohta></div>
    </Sivu>
  );
}

function Loitsut({ takaisin }) {
  const { menu, tila } = useContext(Ymp), hereilla = tila.tallennus ? menu.g.blessed : new Set();
  const [valittu, rivi] = useNavi([...GODS.map((g) => ({ id: g.id })), { id: 'takaisin', aja: takaisin }], { alku: GODS.find((g) => hereilla.has(g.id))?.id || GODS[0].id, esc: takaisin });
  const viime = useRef(GODS[0]); viime.current = GODS.find((g) => g.id === valittu) || viime.current;
  const g = viime.current, on = hereilla.has(g.id);
  return (
    <Sivu otsikko="Loitsut ja taidot">
      <div className="mt-9 grid grid-cols-[auto_1px_minmax(0,1fr)] items-start gap-x-12">
        <nav aria-label="Seitojen jumalat">
          {GODS.map((q) => (
            <Kohta key={q.id} {...rivi(q.id)} koko="text-ala py-3" merkki={<Kuvake nimi={hereilla.has(q.id) ? 'salmiakki' : 'ontto'} className={hereilla.has(q.id) ? 'text-virva' : 'text-himmea'} />}>{q.name}</Kohta>
          ))}
          <div className="mt-6"><Kohta {...rivi('takaisin')} koko="text-ala py-3">Takaisin</Kohta></div>
        </nav>
        <span className="self-stretch bg-viiva" />
        <article aria-live="polite" className="max-w-130">
          <div className="flex items-center gap-5">
            <Kuvake nimi={SEIDAN_KUVA[g.id]} className={on ? 'text-luu' : 'text-himmea'} />
            <div><h3 className="m-0 font-kivi text-ala font-semibold leading-none text-luu">{g.name}</h3><p className="mt-2 font-mono text-leipa text-sammal">{g.title}</p></div>
          </div>
          {on ? (
            <>
              <p className="mt-7 whitespace-pre-line font-loitsu text-sae leading-normal text-luu">{g.verse.join('\n')}</p>
              <Viiva className="my-6" />
              <p className="font-mono text-leipa leading-relaxed text-luu">{tayta(g.blessing)}</p>
            </>
          ) : <p className="mt-7 font-mono text-leipa leading-relaxed text-sammal">Seita nukkuu. Sen loitsu ja taito tulevat näkyviin, kun olet herättänyt sen.</p>}
        </article>
      </div>
    </Sivu>
  );
}

function Saavutukset({ takaisin }) {
  const { menu } = useContext(Ymp), ach = menu.g.ach, [varma, kysy] = useState(false);
  const nollaa = () => { if (varma) ach.reset(); kysy(!varma); };   // toinen painallus nollaa, ja kysymys perutaan siirtymällä pois
  const [valittu, rivi] = useNavi([{ id: 'takaisin', aja: takaisin }, { id: 'nollaa', aja: nollaa }], { alku: 'takaisin', esc: takaisin });
  useEffect(() => { if (valittu !== 'nollaa') kysy(false); }, [valittu]);
  return (
    <Sivu otsikko="Saavutukset">
      <ul className="mt-9 flex flex-col gap-7">
        {ACHIEVEMENTS.map((a) => {
          const pvm = ach.got[a.id];
          return (
            <li key={a.id} className="flex items-center gap-6">
              <Kuvake nimi={SAAVUTUKSEN_KUVA[a.id] || 'joutsen'} className={pvm ? 'text-luu' : 'text-himmea'} />
              <div>
                <h3 className={`m-0 font-kivi text-ala font-semibold leading-none ${pvm ? 'text-luu' : 'text-sammal'}`}>{a.name}</h3>
                <p className="mt-2.5 font-mono text-leipa leading-snug text-sammal">{pvm ? <>{a.desc} <span className="whitespace-nowrap text-virva">{new Date(pvm).toLocaleDateString('fi-FI')}</span></> : 'Ei vielä avattu.'}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-10"><Kohta {...rivi('takaisin')} koko="text-ala py-3">Takaisin</Kohta><Pikku {...rivi('nollaa')}>{varma ? 'Nollataanko varmasti?' : 'Nollaa saavutukset'}</Pikku></div>
    </Sivu>
  );
}

const TEKIJAT = [
  ['Peli', 'KSPKtech Studios'],
  ['Peuran malli', 'Nyilonelycompany, CC BY-NC 4.0, muokattu'],
  ['Jäniksen malli', 'FourthGreen, CC BY 4.0, muokattu'],
  ['Äänet', 'traian1984, lesiakower, Dragon Studio, storegraphic'],
  ['Fontit', 'Cinzel, EB Garamond, JetBrains Mono (SIL OFL 1.1)'],
  ['Tekniikka', 'three.js, React, Tailwind CSS (MIT)'],
];
function Tekijat({ takaisin }) {
  const [, rivi] = useNavi([{ id: 'takaisin', aja: takaisin }], { alku: 'takaisin', esc: takaisin });
  return <Sivu otsikko="Tekijät"><div className="mt-9 [&_dl]:gap-y-4"><Rivit rivit={TEKIJAT} /></div><div className="mt-10"><Kohta {...rivi('takaisin')} koko="text-ala py-3">Takaisin</Kohta></div></Sivu>;
}

function Hyvasti({ takaisin }) {
  const [, rivi] = useNavi([{ id: 'takaisin', aja: takaisin }], { alku: 'takaisin', esc: takaisin });
  return (
    <Sivu otsikko="Kiitos pelaamisesta">
      <p className="mt-6 max-w-120 font-mono text-leipa leading-relaxed text-sammal">Selain ei anna pelin sulkea välilehteä. Voit sulkea sen nyt itse.</p>
      <div className="mt-8"><Kohta {...rivi('takaisin')}>Takaisin valikkoon</Kohta></div>
    </Sivu>
  );
}

// ---------- alapalkki ----------
// vain ne näppäimet, joilla on näkymässä tehtävää
const VIHJEET = {
  alku: [['W/S', 'Valitse'], ['ENTER', 'Avaa'], ['ESC', 'Poistu']],
  loitsut: [['W/S', 'Selaa'], ['ESC', 'Takaisin']],
  tekijat: [['ESC', 'Takaisin']], hyvasti: [['ESC', 'Takaisin']],
  muut: [['W/S', 'Valitse'], ['ENTER', 'Vahvista'], ['ESC', 'Takaisin']],
};
const Nappain = ({ children }) => <kbd className="lovi bg-viiva px-2 py-1 font-mono text-pieni leading-none text-luu">{children}</kbd>;
function Palkki({ nakyma }) {
  const { tila, menu } = useContext(Ymp), k = tila.kuva;
  return (
    <footer className="absolute inset-x-0 bottom-0 flex h-18 items-center gap-9 border-0 border-t border-solid border-viiva bg-terva pl-28 pr-10 font-mono text-pieni text-sammal">
      <ul aria-label="Näppäimet" className="flex flex-none items-center gap-7">
        {(VIHJEET[nakyma] || VIHJEET.muut).map((v) => (v[0] === 'W/S' ? [`${tunnus('KeyW')}/${tunnus('KeyS')}`, v[1]] : v)).map(([n, t]) => <li key={n} className="flex items-center gap-2.5"><Nappain>{n}</Nappain>{t}</li>)}
      </ul>
      {k && nakyma !== 'hyvasti' && <figure className="m-0 ml-auto flex min-w-0 items-center gap-6">
        <span className="flex-none font-kivi text-leipa font-semibold text-luu">{k.name}</span>
        <figcaption className="line-clamp-2 max-w-[88ch] leading-normal">{k.fact}</figcaption>
      </figure>}
      <span className="flex-none">{menu.versio}</span>
    </footer>
  );
}

const NAKYMAT = { uusi: Uusi, loitsut: Loitsut, saavutukset: Saavutukset, tekijat: Tekijat, hyvasti: Hyvasti };
const LEVEAT = { loitsut: 0.7, tekijat: 0.62, hyvasti: 1.3 };   // savun reuna osuutena ruudun leveydestä

export function Valikko({ menu }) {
  const tila = useSyncExternalStore(menu.tilaa, menu.tilanne), [nakyma, avaa] = useState('alku'), muisti = useRef(null);
  useEffect(() => { menu.savu.kohde = LEVEAT[nakyma] || 0.425; }, [nakyma]);
  if (!tila.esilla) return null;
  const mene = (n) => { muisti.current = n; avaa(n); }, takaisin = () => avaa('alku'), N = NAKYMAT[nakyma];
  return (
    <Ymp.Provider value={{ menu, tila }}>
      <div className="absolute inset-x-28 bottom-18 top-0 flex flex-col pb-9 pt-24">
        <Logo />
        <Viiva className="mb-6 mt-7 w-108" />
        {N ? <N key={nakyma} takaisin={takaisin} /> : <Alku avaa={mene} muisti={muisti.current === 'hyvasti' ? 'poistu' : muisti.current} />}
      </div>
      <Palkki nakyma={nakyma} />
    </Ymp.Provider>
  );
}
