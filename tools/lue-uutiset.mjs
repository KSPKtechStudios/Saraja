// Päävalikon uutisikkunan sisältö koonnin aikana: viimeisimmät versiot tiedostosta CHANGELOG.md ja kirjoitukset tiedostosta
// src/valikko/uutiset.md. Palauttaa listan [{ laji, pvm, nimi, osat: [[lihavoitu alku | '', teksti], ...] }] esitysjärjestyksessä.
import fs from 'fs';

const VERSIOITA = 8;
const pvm = (s) => s.split('-').reverse().map(Number).join('.');
export function lueUutiset() {
  const versiot = fs.readFileSync('CHANGELOG.md', 'utf8').split(/^## /m).slice(1).flatMap((s) => {
    const m = s.match(/^\[(\d[\d.]*)\] — (\d{4}-\d\d-\d\d)/); if (!m) return [];   // julkaisematon jää pois
    const osat = [...s.matchAll(/^- (.+)$/gm)].map(([, r]) => { const k = r.match(/^\*\*([^*]+?:)\*\*\s*(.+)$/); return k ? [k[1], k[2]] : ['', r]; }).map(([a, b]) => [a, b.replace(/\*\*/g, '')]);
    return osat.length ? [{ laji: 'Päivitys', pvm: pvm(m[2]), nimi: 'Versio ' + m[1], osat }] : [];
  }).slice(0, VERSIOITA);
  const jutut = fs.readFileSync('src/valikko/uutiset.md', 'utf8').replace(/<!--[\s\S]*?-->/g, '').split(/^## /m).slice(1).map((s) => {
    const [nimi, tieto, ...t] = s.trim().split('\n'), m = tieto.match(/^(\d{4}-\d\d-\d\d), (.+)$/); if (!m) throw new Error(`uutiset.md: "${nimi}" tarvitsee toiselle riville päivän ja lajin`);
    return { laji: m[2].trim(), pvm: pvm(m[1]), nimi: nimi.trim(), osat: t.join('\n').trim().split(/\n\s*\n/).map((k) => ['', k.replace(/\s*\n\s*/g, ' ')]) };
  });
  // vuorotellen: uusin versio, kaksi juttua, seuraava versio, kaksi juttua ... ja lopuksi loput
  const out = []; while (versiot.length || jutut.length) out.push(...versiot.splice(0, 1), ...jutut.splice(0, 2));
  return out;
}
