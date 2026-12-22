// Työkalujen speksit ja valtit (ohje 335): työkaluilla ei ole taistelumittareita kuten aseilla (valtti.js), vaan tehokkuus,
// työtahti ja kestävyys sekä oma valtti, joka auttaa työssä.
// Kestävyys = iskujen määrä, jonka terä pysyy terävänä. Työkalu ei hajoa: tylsänä se puree puolet huonommin, kunnes se teroitetaan
// (hoito = teroitukseen kuluva aine). Kuluma on esineruudun kentässä w (inventory.js).
export const TYLSA = 0.5;
const HIRSI = ['honka', 'kelo', 'konkelo'];
export const TYOKALUT = {
  kivikirves: { kesto: 120, hoito: 'kivi', valtti: ['Puree nuoreen puuhun', '+1', 'taimet ja nuoret puut kaatuvat nopeammin'], lisa: (it, def) => (it.small || def.soft || it.type === 'ohutkoivu' ? 1 : 0) },
  hiottukirves: { kesto: 300, hoito: 'kvartsi', valtti: ['Puree hirsipuuhun', '+1', 'hongat, kelot ja konkelot kaatuvat nopeammin'], lisa: (it) => (HIRSI.includes(it.type) ? 1 : 0) },
  sarvikuokka: { kesto: 160, hoito: 'kivi', valtti: ['Puree kvartsiin', '', 'ainoa, joka irrottaa haljenneen kvartsin'] },
  kivilapio: { valtti: ['Puree pehmeään maahan', '', 'kaivaminen tulee peliin myöhemmin'] },
  kivikuokka: { valtti: ['Puree peltomaahan', '', 'viljely tulee peliin myöhemmin'] },
  vasara: { valtti: ['Rakentajan käsi', '', 'rakentaa ja purkaa'] },
  soihtu: { valtti: ['Tarttuva tuli', '', 'osuma sytyttää kohteen palamaan'] },
  sammunutsoihtu: { valtti: ['Kytevä terva', '', 'syttyy uudelleen nuotiosta'] },
};
export const tylsa = (s) => !!(s && TYOKALUT[s.k]?.kesto && (s.w || 0) >= TYOKALUT[s.k].kesto);
// Yhden työiskun teho: aseen perusteho + valtti, tylsänä puolet. s = työkalun esineruutu
export const teho = (s, perus, it, def) => (perus + (TYOKALUT[s?.k]?.lisa?.(it, def) || 0)) * (tylsa(s) ? TYLSA : 1);
