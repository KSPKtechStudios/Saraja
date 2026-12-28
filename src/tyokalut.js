// Työkalujen speksit ja valtit (ohje 335): työkaluilla ei ole taistelumittareita kuten aseilla (valtti.js), vaan tehokkuus,
// työtahti ja kestävyys sekä oma valtti, joka auttaa työssä.
// Kestävyys = iskujen määrä, jonka terä pysyy terävänä. Työkalu ei hajoa: tylsänä se puree puolet huonommin, kunnes se teroitetaan
// (hoito = teroitukseen kuluva aine). Kuluma on esineruudun kentässä w (inventory.js).
export const TYLSA = 0.5;
const HIRSI = ['honka', 'kelo', 'konkelo'];
export const TYOKALUT = {
  kivikirves: { kesto: 120, hoito: 'kivi', valtti: ['Puree nuoreen puuhun', '+1', 'kaataa taimet ja nuoret puut nopeammin'], lisa: (it, def) => (it.small || def.soft || it.type === 'ohutkoivu' ? 1 : 0) },
  hiottukirves: { kesto: 300, hoito: 'kvartsi', valtti: ['Puree hirsipuuhun', '+1', 'kaataa hongat ja kelot nopeammin'], lisa: (it) => (HIRSI.includes(it.type) ? 1 : 0) },
  sarvikuokka: { kesto: 160, hoito: 'kivi', valtti: ['Puree kvartsiin', '', 'muilla se ei irtoa'] },
  kivilapio: { valtti: ['Puree pehmeään maahan', '', 'nostaa ja laskee maata ja tekee polkua'] },
  kivikuokka: { valtti: ['Puree peltomaahan', '', 'tekee viljelymaata ja kasvattaa ruohon takaisin'] },
  vasara: { valtti: ['Rakentaminen', '', 'rakentaa ja purkaa'] },
  soihtu: { valtti: ['Sytyttää', '', 'kohde syttyy osumasta'] },
  sammunutsoihtu: { valtti: ['Syttyy uudelleen', '', 'nuotiolla'] },
};
export const tylsa = (s) => !!(s && TYOKALUT[s.k]?.kesto && (s.w || 0) >= TYOKALUT[s.k].kesto);
// Yhden työiskun teho: aseen perusteho + valtti, tylsänä puolet. s = työkalun esineruutu
export const teho = (s, perus, it, def) => (perus + (TYOKALUT[s?.k]?.lisa?.(it, def) || 0)) * (tylsa(s) ? TYLSA : 1);
