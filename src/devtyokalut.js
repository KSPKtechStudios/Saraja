// Kehittäjätyökalujen toiminnot osioittain. Näkymä (devtools.js) piirtää ne ja haku löytää ne nimellä, joten uusi työkalu tarvitsee
// vain rivin tähän.
//   t: 'kytkin' (get, set), 'liuku' (r = [alku, loppu, askel], get, set, arvo, auto), 'valinta' (v = [[arvo, nimi]], get, set)
//      tai 'laatta' (tee; get = onko valittuna)
//   nm = nimi, sel = selitys alarivillä, ku = kuvake (devkuvat.js), el = olento, josta otetaan kuva, haku = lisää hakusanoja
//   paalla = onko tehoste päällä, pois = miten se palautetaan (liuku ja valinta; kytkimellä oletuksena false)
import { KEHI } from './kehitys.js';
import { BIOME, BIOME_NAMES } from './terrain.js';
import { PRESETS } from './weather.js';

export const kello = (t) => { const m = Math.floor(t * 1440) % 1440; return `${Math.floor(m / 60)}.${String(m % 60).padStart(2, '0')}`; };
const des = (n, d = 2) => n.toFixed(d).replace('.', ',');
const BIOMIT = [['Niitty', BIOME.NIITTY, 'niitty'], ['Koivulehto', BIOME.LEHTO, 'lehto'], ['Havumetsä', BIOME.HAVU, 'havu'], ['Aarnimetsä', BIOME.AARNI, 'aarni'], ['Suo', BIOME.SUO, 'suo'], ['Vaara', BIOME.VAARA, 'vaara']];
const LINNUT = [['harakka', 'Harakka'], ['varis', 'Varis'], ['korppi', 'Korppi'], ['kuukkeli', 'Kuukkeli'], ['teeri', 'Teeri'], ['rastas', 'Rastas']];

export function tyokalut(dev) {
  const g = dev.g, P = () => g.player, kehi = (k) => ({ get: () => KEHI[k], set: (v) => { KEHI[k] = v; g.inv?.changed(); } });
  // paikka kameran edessä: i:s olento n:stä rinnakkain
  const edessa = (d, i = 0, n = 1) => { const v = dev.katse(), a = Math.atan2(v.x, v.z) + (i - (n - 1) / 2) * 0.32; return [P().pos.x + Math.sin(a) * d, P().pos.z + Math.cos(a) * d, a]; };
  const kutsu = (nm, d, f) => () => {
    const n = dev.maara; let ok = 0;
    for (let i = 0; i < n; i++) if (f(...edessa(d, i, n)) !== false) ok++;
    return ok ? `${nm}${ok > 1 ? `, ${ok} kpl` : ''}, noin ${d} metrin päässä edessä.` : `${nm}: paikkaa ei löytynyt. Kokeile toisessa kohdassa.`;
  };
  const vihollinen = (f) => () => { const oli = dev.noFoes; if (oli) dev.vihollisetPois(false); return f() + (oli ? ' Viholliset ovat taas päällä.' : ''); };
  const elain = (kind) => (x, z) => {   // samalla painalluksella kutsutut ovat yhtä laumaa
    const a = g.animals.luo(kind, x, z); if (!a) return false;
    if (elain.t === dev.painallus) { a.herd = elain.a.herd; a.lead = elain.a; } else { elain.t = dev.painallus; elain.a = a; }
  };
  const ilm = (k, nm, vihje) => () => { const I = g.ilmestykset; I.lopeta(); return I.alkaa(k, true) === false ? `${nm} ei löytänyt paikkaa. ${vihje}` : `${nm} näyttäytyy kaukana edessä.`; };

  return [
    { id: 'pelaaja', nm: 'Pelaaja', ku: 'pelaaja', osat: [
      ['Hahmo', [
        { t: 'kytkin', k: 'god', nm: 'Kuolemattomuus', sel: 'Elinvoima ja kestävyys pysyvät täynnä.', haku: 'god jumala hp', get: () => dev.god, set: (v) => { dev.god = v; } },
        { t: 'kytkin', k: 'fly', nm: 'Lentotila', sel: 'Välilyönti nostaa ja Ctrl laskee. Kun lento loppuu, hahmo putoaa.', haku: 'fly lentää noclip', get: () => dev.fly, set: (v) => { dev.fly = v; } },
        { t: 'valinta', k: 'speed', nm: 'Liikkumisnopeus', v: [[1, '1×'], [2, '2×'], [3, '3×'], [6, '6×']], sel: 'Kävely, juoksu, uinti ja lento.', haku: 'speed vauhti juoksu', get: () => dev.speed, set: (v) => { dev.speed = v; }, paalla: () => dev.speed !== 1, pois: () => { dev.speed = 1; }, lyhyt: () => `Nopeus ${dev.speed}×` },
      ]],
      ['Vointi', [
        { t: 'laatta', nm: 'Paranna', ku: 'paranna', sel: 'Täyttää elinvoiman ja kestävyyden.', haku: 'heal hp', tee: () => { P().hp = P().maxHp; P().stamina = P().maxSt; return 'Elinvoima ja kestävyys ovat täynnä.'; } },
        { t: 'laatta', nm: 'Poista ruokien vaikutus', sel: 'Tyhjentää vatsan, joten uusia ruokia voi heti kokeilla.', haku: 'bonus buff syö', tee: () => { P().buffs = []; g.updateFood(0); return 'Ruokien vaikutukset poistettiin.'; } },
      ]],
      ['Rakentaminen ja valmistus', [
        { t: 'kytkin', k: 'auki', nm: 'Kaikki reseptit auki', sel: 'Kaikki reseptit ja rakennuspalat näkyvät, myös tulevat. Omat löydöt eivät muutu.', haku: 'avaa rakennuspalat resepti', ...kehi('auki') },
        { t: 'kytkin', k: 'ilmainen', nm: 'Ilman aineita', sel: 'Rakentaminen ja valmistus eivät vaadi eivätkä kuluta aineita.', haku: 'ilmainen rakenna valmista creative', ...kehi('ilmainen') },
        { t: 'kytkin', k: 'axe2', nm: 'Kirves kaataa kaikki puut', sel: 'Kivikirves toimii kuin tason 2 kirves: järeät ja kovat puutkin kaatuvat.', haku: 'puu taso', get: () => !!dev.axe2, set: (v) => { dev.axe2 = v; } },
      ]],
    ] },
    { id: 'saa', nm: 'Aika ja sää', ku: 'saa', osat: [
      ['Kellonaika', [
        { t: 'liuku', nm: 'Kello', r: [0, 1, 0.001], sel: 'Vedä, niin aurinko siirtyy heti.', haku: 'aika time', get: () => g.sky.t, set: (v) => { g.sky.t = v; }, arvo: kello },
        ...[['Aamu', 0.27, 'aamu'], ['Päivä', 0.5, 'paiva'], ['Ilta', 0.73, 'ilta'], ['Yö', 0.95, 'yo']].map(([nm, t, ku]) => ({ t: 'laatta', nm, ku, sel: `Kello siirtyy aikaan ${kello(t)}.`, haku: 'aika', tee: () => { g.sky.t = t; return `Kello on ${kello(t)}.`; } })),
        { t: 'valinta', k: 'aika', nm: 'Ajan kulku', v: [[0, 'Seis'], [1, '1×'], [10, '10×'], [60, '60×']], sel: 'Kuinka nopeasti kello kulkee. Muu peli käy tavallista vauhtia.', haku: 'pysäytä nopeuta time', get: () => dev.timeScale, set: (v) => { dev.timeScale = v; }, paalla: () => dev.timeScale !== 1, pois: () => { dev.timeScale = 1; }, lyhyt: () => (dev.timeScale ? `Aika ${dev.timeScale}×` : 'Aika seisoo') },
      ]],
      ['Sää', [
        ...[['auto', 'Vaihtuva'], ...Object.entries(PRESETS).map(([k, p]) => [k, p.name])].map(([k, nm]) => ({ t: 'laatta', nm, ku: k, sel: k === 'auto' ? 'Sää vaihtuu itsestään kuten pelissä kuuluu.' : 'Sää muuttuu tällaiseksi ja pysyy siinä.', haku: 'sää weather', get: () => (k === 'auto' ? g.weather.mode === 'auto' : g.weather.mode === k), tee: () => { g.weather.set(k); return k === 'auto' ? 'Sää vaihtuu taas itsestään.' : `Sää muuttuu: ${nm.toLowerCase()}.`; },
          ...(k === 'auto' ? { paalla: () => g.weather.mode !== 'auto', pois: () => g.weather.set('auto'), lyhyt: () => `Sää: ${PRESETS[g.weather.mode].name.toLowerCase()}` } : null) })),
        { t: 'liuku', k: 'tuuli', nm: 'Tuuli', r: [0, 1, 0.01], sel: 'Pakottaa tuulen voimakkuuden. Napsauta lukua, niin pelin oma tuuli palaa.', haku: 'wind', get: () => dev.windOverride ?? g.windCtl?.strength ?? 0, set: (v) => { dev.windOverride = v; }, arvo: (v) => (dev.windOverride === null ? 'Auto' : des(v)), paalla: () => dev.windOverride !== null, pois: () => { dev.windOverride = null; }, lyhyt: () => `Tuuli ${des(dev.windOverride)}` },
        { t: 'liuku', k: 'sumu', nm: 'Sumun määrä', r: [0, 3, 0.05], sel: 'Kertoo sään oman sumun. 0 poistaa sen kokonaan.', haku: 'fog usva', get: () => dev.fogMul, set: (v) => { dev.fogMul = v; }, arvo: (v) => `${des(v)}×`, paalla: () => dev.fogMul !== 1, pois: () => { dev.fogMul = 1; }, lyhyt: () => `Sumu ${des(dev.fogMul)}×` },
        { t: 'laatta', nm: 'Tuulenpuuska', ku: 'tuuli', sel: 'Yksi voimakas puuska heti.', haku: 'gust', tee: () => { dev.windOverride = null; g.forceGust(); return 'Puuska nousee.'; } },
        { t: 'laatta', nm: 'Salama', ku: 'myrsky', sel: 'Salama iskee kauas edessäsi, ja jyrinä tulee äänen nopeudella perässä.', haku: 'ukkonen', tee: () => { g.ukkonen.salamoi('kauko'); return 'Salama löi.'; } },
        { t: 'laatta', nm: 'Lähisalama', ku: 'myrsky', sel: 'Salama iskee alle sadan metrin päähän, mieluiten puuhun. Puu voi kaatua.', haku: 'ukkonen puu', tee: () => { g.ukkonen.salamoi('lahi'); return 'Salama löi lähelle.'; } },
        { t: 'kytkin', k: 'aurora', nm: 'Revontulet', sel: 'Näkyvät vain öisin, ja syttyvät hitaasti puolessa minuutissa.', haku: 'aurora taivas', get: () => !!dev.aurora, set: (v) => { dev.aurora = v; g.sky.aur = null; } },
      ]],
    ] },
    { id: 'olennot', nm: 'Olennot', ku: 'olennot', osat: [
      [null, [
        { t: 'valinta', nm: 'Kerralla kutsuttavia', v: [[1, '1'], [2, '2'], [3, '3'], [5, '5']], sel: 'Koskee hiisiä, susia, maahisia, pyöveleitä, peuroja, hirviä, jäniksiä ja lintuja.', haku: 'määrä', get: () => dev.maara, set: (v) => { dev.maara = v; } },
      ]],
      ['Viholliset', [
        { t: 'laatta', nm: 'Hiisi', el: 'hiisi', sel: 'Ilmestyy kymmenen metrin päähän.', haku: 'kutsu vihollinen', tee: vihollinen(kutsu('Hiisi', 10, (x, z) => { const L = g.hiisi.list, n = L.length; g.hiisi.spawn(P().pos.x, P().pos.z, []); if (L.length === n) return false; L[n].pos.set(x, g.world.terrain.height(x, z), z); })) },
        { t: 'laatta', nm: 'Susi', el: 'susi', sel: 'Useampi kerralla on yksi lauma.', haku: 'susilauma kutsu vihollinen', tee: vihollinen(() => { const [x, z, a] = edessa(24); g.wolves.spawnPack(x, z, dev.maara, a + Math.PI); return dev.maara > 1 ? `Susilauma, ${dev.maara} sutta, 24 metrin päässä edessä.` : 'Yksinäinen susi 24 metrin päässä edessä.'; }) },
        { t: 'laatta', nm: 'Maahinen', el: 'maahinen', sel: 'Odottaa mättäänä, kunnes menet lähelle.', haku: 'mätäs kutsu vihollinen', tee: vihollinen(kutsu('Maahinen mättäänä', 7, (x, z) => { g.maahiset.calm = 0; return g.maahiset.spawn(x, z) ? undefined : false; })) },
        { t: 'laatta', nm: 'Valvottaja', el: 'valvottaja', sel: 'Tulee vain yöllä, joten päivä vaihtuu yöksi.', haku: 'haamu kutsu vihollinen', tee: vihollinen(() => { const V = g.valvottaja; V.clear(); V.valve = 3; V.ohi = 0; if (!g.sky.isNight) g.sky.t = 0.86; g.sky.isNight = true; V.spawn(P().pos); return 'Valvottaja on lähistöllä. Katso puiden latvoihin.'; }) },
        { t: 'laatta', nm: 'Pyöveli', el: 'pyoveli', sel: 'Seisoo 20 metrin päässä kirveeseensä nojaten ja vartioi paikkaansa.', haku: 'kirves mestaaja kutsu vihollinen', tee: vihollinen(kutsu('Pyöveli', 20, (x, z) => { const p = P().pos; g.pyoveli.spawn(x, z, Math.atan2(p.x - x, p.z - z) + 0.9); })) },
        { t: 'kytkin', k: 'noFoes', nm: 'Ei vihollisia', sel: 'Poistaa viholliset ja estää uusien tulon.', haku: 'rauha peaceful hiidet pois', get: () => !!dev.noFoes, set: (v) => dev.vihollisetPois(v) },
      ]],
      ['Eläimet', [
        { t: 'laatta', nm: 'Hirvi', el: 'hirvi', sel: 'Ilmestyy 18 metrin päähän.', haku: 'kutsu', tee: kutsu('Hirvi', 18, elain('hirvi')) },
        { t: 'laatta', nm: 'Peura', el: 'peura', sel: 'Ilmestyy 18 metrin päähän. Useampi kerralla on yksi lauma.', haku: 'kutsu', tee: kutsu('Peura', 18, elain('peura')) },
        { t: 'laatta', nm: 'Jänis', el: 'janis', sel: 'Ilmestyy kymmenen metrin päähän.', haku: 'kutsu pupu', tee: kutsu('Jänis', 10, (x, z) => { g.hares.spawn(x, z); }) },
        ...LINNUT.map(([k, nm]) => ({ t: 'laatta', nm, el: k, sel: 'Laskeutuu noin 30 metrin päähän.', haku: 'lintu kutsu', tee: () => { for (let j = 0; j < 20; j++) { const [x, z] = edessa(30, j % 2 ? j : -j, 1); if (g.wild.spawnFlock(k, x, z, dev.maara)) return `${nm}${dev.maara > 1 ? `, ${dev.maara} kpl` : ''}, noin 30 metrin päässä.`; } return 'Linnulle ei löytynyt paikkaa läheltä.'; } })),
        { t: 'laatta', nm: 'Taivaan lintu', ku: 'lintu', sel: 'Pieni lintu lentää yli.', haku: 'kutsu', tee: () => { g.birds.spawn('pieni', P().pos, true); return 'Lintu lentää yli.'; } },
        { t: 'laatta', nm: 'Lintuaura', ku: 'lintuaura', sel: 'Muuttolinnut lentävät yli aurana.', haku: 'joutsen kurki kutsu', tee: () => { g.birds.spawn('aura', P().pos, true); return 'Lintuaura lentää yli.'; } },
      ]],
      ['Ilmestykset', [
        { t: 'laatta', nm: 'Valkoinen poro', el: 'valkoporo', sel: 'Hohtaa kaukana ja pakenee, kun olet katsonut sitä hetken.', haku: 'kutsu haltija', tee: () => { const I = g.ilmestykset; if (I.poro) g.animals.poista(I.poro.a); return I.poroTulee(true) === false ? 'Porolle ei löytynyt paikkaa. Kokeile avoimemmassa kohdassa.' : 'Valkoinen poro seisoo kaukana edessä.'; } },
        { t: 'laatta', nm: 'Poro johdattaa', el: 'valkoporo', sel: 'Vie seuraavalle nukkuvalle seidalle. Vaihtaa päivän yöksi.', haku: 'kutsu haltija seita tapio', tee: () => { const I = g.ilmestykset; if (I.poro) g.animals.poista(I.poro.a); I.poro = null; const s = I.seuraava(); if (!s) return 'Kaikki seidat ovat hereillä.'; if (g.sky.t > 0.2 && g.sky.t < 0.84) g.sky.t = 0.84; return I.kutsu(s, true) ? `Poro johdattaa seidalle: ${s.god.name}.` : 'Porolle ei löytynyt paikkaa. Kokeile avoimemmassa kohdassa.'; } },
        { t: 'laatta', nm: 'Tapio', ku: 'aarni', sel: 'Seisoo kaukana puiden välissä. Yö sopii parhaiten.', haku: 'kutsu haltija', tee: ilm('tapio', 'Tapio', 'Kokeile metsässä toista suuntaa.') },
        { t: 'laatta', nm: 'Ahti', ku: 'ahti', sel: 'Kohoaa vedestä. Katso isolle vedelle päin.', haku: 'kutsu haltija', tee: ilm('ahti', 'Ahti', 'Mene rannalle ja katso vedelle päin.') },
        { t: 'laatta', nm: 'Ukko', ku: 'ukko', sel: 'Näkyy taivaalla salamoiden välähtäessä.', haku: 'kutsu haltija', tee: ilm('ukko', 'Ukko', '') },
      ]],
      ['Siivous', [
        { t: 'laatta', nm: 'Poista viholliset', haku: 'tyhjennä', sel: 'Hiidet, sudet, maahiset, valvottaja ja pyövelit.', tee: () => { dev.poistaViholliset(); return 'Viholliset poistettiin.'; } },
        { t: 'laatta', nm: 'Poista eläimet', haku: 'tyhjennä', sel: 'Hirvet, peurat, jänikset ja linnut.', tee: () => { g.animals.clear(); g.hares?.clear(); g.wild?.clear(); return 'Eläimet poistettiin.'; } },
      ]],
    ] },
    { id: 'paikat', nm: 'Paikat', ku: 'paikat', osat: [
      ['Lähin biomi', BIOMIT.map(([nm, b, ku]) => ({ t: 'laatta', nm, ku, sel: 'Siirtää hahmon lähimpään tällaiseen paikkaan.', haku: 'biomi teleport siirry', tee: () => (dev.toBiome(b) ? `Paikka: ${nm.toLowerCase()}.` : `${nm} on liian kaukana, sitä ei löytynyt 900 metrin säteeltä.`) }))],
      ['Kohteet', [
        { t: 'laatta', nm: 'Aloituspaikka', ku: 'alku', sel: 'Maailman aloituspaikka.', haku: 'spawn teleport siirry', tee: () => { dev.teleport(g.spawnPoint.x, g.spawnPoint.z); return 'Olet aloituspaikalla.'; } },
        { t: 'laatta', nm: 'Seita', ku: 'seita', sel: 'Lähin seita, joka ei ole vielä herännyt.', haku: 'teleport siirry', tee: () => { const s = dev.lahin([...g.world.seitas].filter((x) => !x.awake)) || g.world.seitas[0]; dev.teleport(s.x + 4, s.z); dev.kohti(s.x, s.z); return 'Olet seidan vieressä.'; } },
        ...[['Pieni luola', 'luola', false], ['Suuri luola', 'isoluola', true]].map(([nm, ku, iso]) => ({ t: 'laatta', nm, ku, sel: 'Lähimmän luolan suulle.', haku: 'teleport siirry', tee: () => { const c = g.world.caves.nearest(P().pos.x, P().pos.z, iso); if (!c) return 'Luolaa ei löytynyt läheltä. Vanhoissa maailmoissa ei ole luolia.'; dev.teleport(c.x - c.dx * 9, c.z - c.dz * 9); dev.kohti(c.x, c.z); return 'Olet luolan suulla.'; } })),
        { t: 'laatta', nm: 'Kallio', ku: 'kallio', sel: 'Lähimmän jyrkänteen juurelle.', haku: 'jyrkänne teleport siirry', tee: () => (dev.kalliolle() ? 'Olet jyrkänteen juurella.' : 'Jyrkännettä ei löytynyt läheltä.') },
        { t: 'laatta', nm: 'Kvartsisuoni', ku: 'suoni', sel: 'Etsii jo ladatulta alueelta.', haku: 'teleport siirry', tee: () => { const L = []; for (const ch of g.world.chunks.values()) for (const it of ch.items) if (it.alive && it.type === 'kvartsisuoni') L.push(it); const v = dev.lahin(L); if (!v) return 'Lähellä ei ole kvartsisuonta. Siirry ensin kalliolle.'; dev.teleport(v.x + v.nx * 1.7, v.z + v.nz * 1.7); dev.kohti(v.x, v.z); return 'Olet kvartsisuonen edessä.'; } },
        { t: 'laatta', nm: 'Kalliomaalaus', ku: 'maalaus', sel: 'Etsii jo ladatulta alueelta.', haku: 'teleport siirry', tee: () => { const L = []; for (const ch of g.world.chunks.values()) for (const a of ch.cliff?.userData.artPos || []) L.push({ x: a.p.x, z: a.p.z, n: a.n }); const a = dev.lahin(L); if (!a) return 'Lähellä ei ole kalliomaalausta. Siirry ensin kalliolle.'; const l = Math.hypot(a.n.x, a.n.z) || 1; dev.teleport(a.x + a.n.x / l * 4, a.z + a.n.z / l * 4); dev.kohti(a.x, a.z); return 'Olet kalliomaalauksen edessä.'; } },
        { t: 'laatta', nm: 'Edellinen paikka', ku: 'paluu', sel: 'Takaisin sinne, missä olit ennen viimeisintä siirtoa.', haku: 'palaa teleport siirry', tee: () => { const e = dev.edellinen; if (!e) return 'Et ole vielä siirtynyt minnekään.'; dev.teleport(e[0], e[1]); return 'Olet taas edellisessä paikassa.'; } },
      ]],
      ['Kartta ja löydöt', [{ t: 'kytkin', k: 'kokoKartta', nm: 'Paljasta koko kartta', sel: 'Kartalla näkyy koko maailma ja kaikki seidat. Omat löydöt eivät muutu, ja ne palaavat, kun kytket tämän pois.', haku: 'map reveal fog sumu näytä maailma', get: () => !!g.map.koko, set: (v) => g.map.naytaKoko(v) },
        { t: 'laatta', nm: 'Nollaa biomilöydöt', sel: 'Biomien nimet näytetään taas kuin ensimmäisellä käynnillä, myös aarnimetsän musiikki.', haku: 'biomi teksti merkki uusi alue löytö tyhjennä', tee: () => { g.biomit.nollaa(); return 'Biomilöydöt nollattiin.'; } }]],
      ['Koordinaatit', [{ t: 'kentta', nm: 'Siirry kohtaan', ohje: 'x z, esimerkiksi 120 -45', sel: 'Kirjoita x ja z ja paina Enter. Oma paikkasi näkyy ylhäällä ja Tiedot-osiossa.', haku: 'teleport', tee: (s) => { const m = s.replace(/−/g, '-').match(/-?\d+/g); if (!m || m.length < 2) return 'Anna kaksi lukua, esimerkiksi 120 -45.'; dev.teleport(+m[0], +m[1]); return `Olet kohdassa ${m[0]}, ${m[1]}.`; } }]],
      ['Seidat', [{ t: 'laatta', nm: 'Herätä kaikki seidat', sel: 'Tätä ei voi perua, ja se tallentuu tähän maailmaan.', haku: 'haltijat', tee: () => { for (const s of g.world.seitas) if (!s.awake) g.awaken(s); return 'Kaikki seidat heräsivät.'; } }]],
    ] },
  ];
}

// Tiedot-osion rivit: [nimi, arvo]
export function tiedot(dev) {
  const g = dev.g, p = g.player.pos, c = g.renderer.domElement, dpr = devicePixelRatio || 1;
  return [
    ['Suorituskyky', [
      ['Kuvia sekunnissa', dev.fps.toFixed(0)], ['Kolmioita kuvassa', g.renderStats ? `${des(g.renderStats / 1e6)} miljoonaa` : 'ei tiedossa'], ['Ladattuja lohkoja', g.world.chunks.size],
      ['Piirtokoko', `${c.width} × ${c.height}`], ['Näyttö', `${Math.round(innerWidth * dpr)} × ${Math.round(innerHeight * dpr)}`],
    ]],
    ['Paikka', [['Koordinaatit', `${p.x.toFixed(0)} ${p.z.toFixed(0)}`], ['Korkeus', `${des(p.y, 1)} m`], ['Biomi', BIOME_NAMES[g.biome]], ['Maailman siemen', g.world.seed]]],
    ['Tilanne', [
      ['Päivä ja kello', `${g.sky.day}. päivä, ${kello(g.sky.t)}`], ['Sää', PRESETS[g.weather.target].name + (g.weather.mode === 'auto' ? ', vaihtuva' : '')], ['Tuuli', des(g.windCtl?.strength || 0)],
      ['Vihollisia', g.hiisi.list.length + g.wolves.list.length + g.maahiset.list.length + g.valvottaja.list.length + g.pyoveli.list.length], ['Eläimiä', g.animals.list.length + g.hares.list.length + g.wild.list.length],
    ]],
  ];
}
