// Saavutusten pikselikuvat: 24 x 24 pikseliä punamullalla kuin kalliomaalauksessa. Avaamaton on pimeänä, ja sen päällä on
// rautainen munalukko (ohje 376). Kun saavutus avautuu pelissä, lukko aukeaa ja putoaa, ja maalaus tulee esiin.
import { hashp } from '../logo.js';

const KUVAT = {
  joutsen: [
    '........................',
    '........................',
    '..................##....',
    '.................#.##...',
    '................###.#...',
    '................#######.',
    '................##......',
    '................##......',
    '................##......',
    '................##......',
    '.................##.....',
    '............#....##.....',
    '......########....##....',
    '..##############..##....',
    '..##..#...#########.....',
    '...###..##....#######...',
    '...#####...#########....',
    '....#######..#######....',
    '....###############.....',
    '.....##############.....',
    '.......##########.......',
    '........#######.........',
    '........................',
    '........................',
  ],
  hirvi: [
    '..............#..#......',
    '............###..#.#..#.',
    '..............###..#.#..',
    '................#...#...',
    '................#...#...',
    '.................#.#....',
    '.................###....',
    '.............#...###....',
    '............##########..',
    '....###################.',
    '...####################.',
    '..######################',
    '.#################.#..#.',
    '..###############.......',
    '..###############.......',
    '...##############.......',
    '...##.##....##.##.......',
    '...##.##....##.##.......',
    '...##.##....##.##.......',
    '...##.##....##.##.......',
    '...##.##....##.##.......',
    '...##.##....##.##.......',
    '...##.##....##.##.......',
    '........................',
  ],
  kvartsi: [
    '........................',
    '............#...........',
    '...........###..........',
    '...........#.#..........',
    '..........##.##.........',
    '.........###.###........',
    '.........#.#.###........',
    '.........##..###....#...',
    '.........###.###...####.',
    '..####...###.###...#.##.',
    '..#.###..###.###..##.##.',
    '..#.###..###.###.##.###.',
    '..##.###.###.###.##.###.',
    '...#.###.###.###.##.##..',
    '...##.##.###.###.##.##..',
    '....#.##.###.###.#.##...',
    '.....#.#.###.###.#.##...',
    '.....#.#.###.###.###....',
    '......##.###.###.###....',
    '......##.###.###.##.....',
    '.......#.#######.##.....',
    '...###################..',
    '...###################..',
    '........................',
  ],
};
const PUNAMULTA = [[206, 92, 50], [186, 74, 38], [160, 60, 32]], PIMEA = [58, 51, 46];
// munalukko: sanka (S) ja runko (R) erikseen, jotta sanka voi nousta. o ääriviiva, a-d vaaleasta tummaan rautaan, k avaimenreikä
const SANKA = ['...ooooo...', '..oabbbco..', '.oabooobco.', '.obo...obo.', '.obo...oco.', '.obo...oco.', '.obo...oco.'];
const RUNKO = ['ooooooooooo', 'oabbbbbbbco', 'obcccccccdo', 'obcckkkccdo', 'obcckkkccdo', 'obccckcccdo', 'obccckcccdo', 'odddddddddo', 'ooooooooooo'];
const RAUTA = { o: [18, 14, 12], a: [206, 198, 185], b: [158, 150, 140], c: [112, 105, 98], d: [72, 66, 61], k: [12, 9, 8] };

// paljas = kuinka suuri osa maalauksesta näkyy (0-1), nosto = sangan nousu ja y = lukon putoama pikseleinä (null = ei lukkoa)
function piirra(c, nimi, paljas, nosto = 0, y = null) {
  const k = c.createImageData(24, 24), px = (x, v, s) => { if (x >= 0 && x < 24 && v >= 0 && v < 24) k.data.set([...s, 255], (v * 24 + x) * 4); };
  KUVAT[nimi].forEach((rivi, v) => [...rivi].forEach((m, x) => {
    if (m !== '#') return; const h = hashp(x * 1.3, v * 2.1);   // maali on tarttunut kiveen epätasaisesti
    px(x, v, hashp(x * 3.7, v * 1.9) < paljas ? PUNAMULTA[h < 0.2 ? 0 : h < 0.72 ? 1 : 2] : PIMEA);
  }));
  const osa = (kuva, x0, y0) => kuva.forEach((rivi, v) => [...rivi].forEach((m, x) => { if (m !== '.') px(x0 + x, y0 + v, RAUTA[m]); }));
  if (y !== null) { osa(SANKA, 7, 6 + y - nosto); osa(RUNKO, 7, 11 + y); }
  c.putImageData(k, 0, 0);
}
export function kuvake(nimi, avattu) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 24; cv.className = 'kuvake'; cv.setAttribute('aria-hidden', 'true');
  piirra(cv.getContext('2d'), nimi, avattu ? 1 : 0, 0, avattu ? null : 0); return cv;
}
// saavutuksen kuva: valikon luettelo ja pelissä avautuva ilmoitus käyttävät samaa
const SAAVUTUKSEN_KUVA = { tervetuloa: 'joutsen', muinaismuistoja: 'hirvi', kvartsi: 'kvartsi' };
export const saavutusKuva = (id, avattu) => kuvake(SAAVUTUKSEN_KUVA[id] || 'joutsen', avattu);
// Lukko aukeaa: [kesto ms, paljas, sangan nousu, lukon putoama]. Pikselitaide liikkuu kokonaisin pikselein.
const AUKI = [[620, 0, 0, 0], [70, 0, 1, 0], [70, 0, 2, 0], [240, 0, 3, 0], [55, .1, 3, 1], [55, .25, 3, 3], [55, .4, 3, 6], [55, .58, 3, 10], [55, .75, 3, 15], [55, .9, 3, 21], [0, 1, 0, null]];
export function lukkoAukeaa(id) {
  const nimi = SAAVUTUKSEN_KUVA[id] || 'joutsen', cv = kuvake(nimi, false), c = cv.getContext('2d');
  const ruutu = (i) => { const [ms, p, n, y] = AUKI[i]; piirra(c, nimi, p, n, y); if (ms) setTimeout(() => ruutu(i + 1), ms); };
  ruutu(0); return cv;
}
