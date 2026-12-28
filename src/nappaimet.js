// Näppäinten määritykset. Pelin koodi kysyy toimintoja oletusnäppäimen koodilla (esim. consume('KeyE') = poimi ja käytä);
// input.js kääntää fyysisen näppäimen tai hiiren painikkeen näiksi koodeiksi tämän taulukon mukaan.
// Hiiren painikkeet: Mouse0 vasen, Mouse1 rulla, Mouse2 oikea, Mouse3 ja Mouse4 sivupainikkeet.
import { A, aseta, onAsetus } from './asetukset.js';

// [tunnus, nimi, pelin koodi, oletusnäppäimet (enintään 2)]
export const RYHMAT = [
  ['Liikkuminen', [
    ['eteen', 'Eteenpäin', 'KeyW', ['KeyW']],
    ['taakse', 'Taaksepäin', 'KeyS', ['KeyS']],
    ['vasemmalle', 'Vasemmalle', 'KeyA', ['KeyA']],
    ['oikealle', 'Oikealle', 'KeyD', ['KeyD']],
    ['hyppy', 'Hyppää', 'Space', ['Space']],
    ['juoksu', 'Juokse', 'ShiftLeft', ['ShiftLeft']],
    ['hiivi', 'Hiivi', 'ControlLeft', ['ControlLeft', 'KeyC']],
  ]],
  ['Taistelu ja työ', [
    ['lyo', 'Lyö, kaada ja louhi', 'Attack', ['Mouse0']],
    ['suojaa', 'Suojaa', 'Attack2', ['Mouse2']],
    ['vaisto', 'Väistä', 'Vaisto', ['Space'], 'Kun väistöllä on sama näppäin kuin hypyllä, väistö tapahtuu vain suoja ylhäällä.'],
    ['kayta', 'Poimi ja käytä', 'KeyE', ['KeyE']],
    ['vasenkasi', 'Syö tai ota vasempaan käteen', 'KeyF', ['KeyF'], 'Syö valitun ruoan. Muuten kilpi tai soihtu siirtyy vasempaan käteen.'],
    ['nuoli', 'Vaihda nuoli', 'Nuoli', ['KeyR'], 'Jousi kädessä: puunuoli tai tulinuoli.'],
    ['polku', 'Tee polkua', 'Polku', ['Mouse1'], 'Lapio kädessä. Lyönnin näppäin nostaa maata ja suojan näppäin laskee sitä.'],
    ['korkeus', 'Korkeusviivat', 'Korkeus', ['KeyV'], 'Lapio kädessä: maan korkeus viivoina 25 cm:n välein.'],
    ['pudota', 'Pudota esine', 'KeyQ', ['KeyQ'], 'Repussa Shift ja tämä näppäin pudottavat koko pinon.'],
    ['laulu', 'Laula', 'KeyT', ['KeyT'], 'Laulu toimii, kun Väinämöisen seita on herätetty.'],
  ]],
  ['Rakentaminen', [
    ['palat', 'Rakennusvalikko', 'KeyB', ['KeyB'], 'Toimii, kun vasara on kädessä.'],
    ['kierra', 'Käännä palaa', 'KeyR', ['KeyR'], 'Myös hiiren rulla kääntää palaa.'],
    ['mitta', 'Vaihda palan pituus', 'Mitta', ['KeyV'], 'Vaihtaa 2 metrin ja 1 metrin version väliltä.'],
    ['pura', 'Pura pala', 'KeyX', ['KeyX'], 'Purkaa sen palan, johon katsot. Palaa ei tarvitse olla valittuna.'],
    ['irrota', 'Laske pala kädestä', 'Irrota', ['KeyL'], 'Poistaa valinnan, ja vasara jää käteen purkamista ja korjaamista varten.'],
    ['korjaa', 'Korjaa laho pala', 'Korjaa', ['KeyH']],
    ['kohta', 'Seuraava liitoskohta', 'Kohta', ['KeyZ'], 'Kun pala sopii useaan kohtaan, tämä vaihtaa seuraavaan.'],
    ['vapaa', 'Sijoita vapaasti', 'Vapaa', ['ControlLeft'], 'Pala, lapio tai kuokka seuraa tähtäystä tarttumatta mihinkään niin kauan kuin näppäin on pohjassa.'],
    ['rakas', 'Rakennusasetukset', 'Rakas', ['KeyJ'], 'Kiinnittyminen, kiertoaskel ja kantavuusvärit rakentaessa. Lapio tai kuokka kädessä tarttuminen ja jäljen koko.'],
  ]],
  ['Näkymät', [
    ['reppu', 'Reppu', 'Tab', ['Tab']],
    ['kartta', 'Kartta', 'KeyM', ['KeyM']],
    ['tutki', 'Tarkastele esinettä', 'Tutki', ['KeyT'], 'Osoita esinettä repussa, arkussa, valmistuksessa tai rakennusvalikossa.'],
    ['asetukset', 'Asetukset', 'KeyO', ['KeyO']],
    ['aanet', 'Äänet pois ja päälle', 'KeyN', ['KeyN']],
    ['kevyt', 'Kevyt grafiikka', 'KeyG', ['KeyG'], 'Vaihtaa kevyeen tasoon. Toinen painallus palauttaa omat asetukset.'],
    ['pikselit', 'Pikselikoko', 'KeyP', ['KeyP'], 'Vaihtaa pikselikokoa väliltä 1 ja 4.'],
  ]],
  ['Kamera', [
    ['lahemmas', 'Lähemmäs', 'KamLahi', ['PageUp']],
    ['kauemmas', 'Kauemmas', 'KamKaus', ['PageDown']],
    ['kamvasen', 'Käännä vasemmalle', 'ArrowLeft', ['ArrowLeft']],
    ['kamoikea', 'Käännä oikealle', 'ArrowRight', ['ArrowRight']],
    ['kamylos', 'Katso alemmas', 'ArrowUp', ['ArrowUp']],
    ['kamalas', 'Katso ylemmäs', 'ArrowDown', ['ArrowDown']],
  ]],
  ['Pikavalikko', [
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ['paikka' + n, 'Paikka ' + n, 'Digit' + n, ['Digit' + n]]),
    ['edellinen', 'Edellinen paikka', 'PvEd', []],
    ['seuraava', 'Seuraava paikka', 'PvSeur', []],
  ]],
];
export const TOIMINNOT = {};
for (const [, l] of RYHMAT) for (const [id, nimi, koodi, oletus, selite] of l) TOIMINNOT[id] = { id, nimi, koodi, oletus, selite };
const KOODIT = new Set(Object.values(TOIMINNOT).map((t) => t.koodi));
// parit, joilla saa olla sama näppäin: ne eivät ole käytössä samassa tilanteessa
const YHTEISET = [['hyppy', 'vaisto'], ['hiivi', 'vapaa'], ['laulu', 'tutki'], ['korkeus', 'mitta'], ['nuoli', 'kierra']];
const yhteinen = (a, b) => YHTEISET.some((p) => p.includes(a) && p.includes(b));
// selaimen ja pelin omat näppäimet, joita ei voi ottaa käyttöön
export const VARATUT = new Set(['Escape', 'F5', 'F11', 'F12', 'MetaLeft', 'MetaRight', 'ContextMenu', 'PrintScreen']);

export const napit = (id) => { const o = A.napit[id] || TOIMINNOT[id].oletus; return [o[0] || null, o[1] || null]; };

// fyysinen näppäin -> pelin koodit
let kartta = null;
export function koodit(fyys) {
  if (!kartta) {
    kartta = new Map();
    const hypyt = napit('hyppy');
    for (const t of Object.values(TOIMINNOT)) for (const n of napit(t.id)) {
      if (!n) continue;
      // oma väistönäppäin toimii aina; hypyn kanssa yhteinen vain suoja ylhäällä (player.js)
      const k = t.id === 'vaisto' && !hypyt.includes(n) ? 'Dodge' : t.koodi, l = kartta.get(n);
      if (l) l.push(k); else kartta.set(n, [k]);
    }
  }
  return kartta.get(fyys) || (KOODIT.has(fyys) ? [] : [fyys]);
}
export const kaytossa = (fyys) => { koodit(fyys); return kartta.has(fyys); };
onAsetus((k) => { if (!k || k === 'napit') kartta = null; });

// Näppäin toiminnolle. Jos se on jo toisella toiminnolla, näppäimet vaihtavat paikkaa, ettei mikään jää ilman.
// Palauttaa kertomuksen vaihdosta tai null.
export function asetaNappi(id, paikka, fyys) {
  const uudet = { ...A.napit }, oma = napit(id), vanha = oma[paikka];
  let viesti = null;
  if (fyys && oma[1 - paikka] === fyys) oma[1 - paikka] = vanha;   // sama näppäin toisessa ruudussa: ruudut vaihtuvat
  else if (fyys && vanha !== fyys) {
    for (const t of Object.values(TOIMINNOT)) {
      if (t.id === id || yhteinen(t.id, id)) continue;
      const o = napit(t.id), i = o.indexOf(fyys);
      if (i < 0) continue;
      o[i] = vanha && !o.includes(vanha) ? vanha : null;
      uudet[t.id] = o;
      const nyt = o.filter(Boolean).map(nimi).join(' tai ');
      viesti = nyt ? `${nimi(fyys)} oli toiminnolla ${t.nimi}. Sen näppäin on nyt ${nyt}.` : `${nimi(fyys)} oli toiminnolla ${t.nimi}. Se jäi ilman näppäintä.`;
    }
  }
  oma[paikka] = fyys;
  uudet[id] = oma;
  for (const k in uudet) { const o = TOIMINNOT[k]?.oletus; if (!o || ((uudet[k][0] || null) === (o[0] || null) && (uudet[k][1] || null) === (o[1] || null))) delete uudet[k]; }   // vain muutetut talteen
  aseta('napit', uudet);
  return viesti;
}

// ---------- nimet ----------
const NIMET = { Space: 'Väli', ShiftLeft: 'Shift', ShiftRight: 'Oikea Shift', ControlLeft: 'Ctrl', ControlRight: 'Oikea Ctrl', AltLeft: 'Alt', AltRight: 'Alt Gr',
  Tab: 'Tab', Enter: 'Enter', NumpadEnter: 'Num Enter', Backspace: 'Askelpalautin', Delete: 'Del', Insert: 'Ins', Home: 'Home', End: 'End', PageUp: 'Pg Up', PageDown: 'Pg Dn', CapsLock: 'Caps',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num ,',
  Mouse0: 'LMB', Mouse1: 'Hiiren rulla', Mouse2: 'RMB', Mouse3: 'Hiiri 4', Mouse4: 'Hiiri 5',
  // suomalainen näppäimistö, jos selain ei kerro merkkejä
  Backquote: '§', Minus: '+', Equal: '´', BracketLeft: 'Å', BracketRight: '¨', Semicolon: 'Ö', Quote: 'Ä', Backslash: "'", IntlBackslash: '‹', Comma: ',', Period: '.', Slash: '-' };
let merkit = null;
try { navigator.keyboard?.getLayoutMap?.().then((m) => { merkit = m; }).catch(() => {}); } catch { /* upotuksessa ei sallittu */ }
// lyhyt nimi näppäinruutuun; LMB ja RMB piirretään hiirenä (uiskin.js keyCap)
export function tunnus(fyys) {
  if (!fyys) return '';
  const m = merkit?.get(fyys);
  if (m && !/^(Space|Digit|Numpad)/.test(fyys)) return { '<': '‹', '>': '›', '&': 'ja' }[m] || m.toUpperCase();   // nimet menevät HTML:ään
  if (NIMET[fyys]) return NIMET[fyys];
  if (/^Key.$/.test(fyys)) return fyys[3];
  if (/^Digit.$/.test(fyys)) return fyys[5];
  if (/^Numpad.$/.test(fyys)) return 'Num ' + fyys[6];
  return fyys;
}
// nimi lauseeseen
export const nimi = (fyys) => ({ Mouse0: 'hiiren vasen', Mouse2: 'hiiren oikea', Mouse1: 'hiiren rulla' }[fyys] || tunnus(fyys));
// toiminnon ensimmäinen näppäin vihjeisiin
const eka = (id) => { const [a, b] = napit(id); return a || b; };
export const vihje = (id) => tunnus(eka(id)) || '–';
export const vihjeSana = (id) => { const n = eka(id); return n ? nimi(n) : '–'; };
// '{kartta}' -> toiminnon näppäin
export const tayta = (s) => s.replace(/\{(\w+)\}/g, (m, id) => (TOIMINNOT[id] ? vihjeSana(id) : m));
