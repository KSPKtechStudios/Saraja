// Jäniksen silmät (ohje 483): mallin tekstuurissa silmä oli kolmen pikselin musta neliö. Tilalle tulee pieni kupera silmä, jossa on
// vaalea luomi, tumma reuna, ruskea iiris, pupilli ja valopilkku. Silmät liitetään samaan verkkoon ja päähän sidottuina, joten ne
// liikkuvat pään mukana, saavat samat osumavärit kuin turkki eivätkä tarvitse omaa piirtoa tai varjostinta.
import * as THREE from 'three';

const PAIKKA = [55.5, 37.5], KOKO = 64;   // vanhan neliön keskikohta tekstuurissa
const VARIT = { luomi: [226, 184, 134], ylaluomi: [150, 92, 52], reuna: [44, 26, 20], iiris: [104, 58, 28], iirisala: [146, 88, 38], pupilli: [16, 12, 13], kiilto: [246, 240, 226] };
const NIMET = Object.keys(VARIT), RUUTU = [59, 50];   // väriruudut tekstuurin käyttämättömässä kulmassa
const N = 10;
//             säde, korkeus (silmän säteinä)
const RENKAAT = [[1.42, -0.12], [1.04, 0.16], [0.9, 0.26], [0.68, 0.36]];

export function korjaaTekstuuri(map) {
  const c = document.createElement('canvas'); c.width = c.height = KOKO; const x = c.getContext('2d'); x.drawImage(map.image, 0, 0, KOKO, KOKO);
  // neliö ja sen harmaat reunapikselit turkin väreillä
  const T = [[178, 116, 74], [166, 104, 62], [190, 128, 84]]; for (let j = 36; j < 39; j++) for (let i = 53; i < 58; i++) { x.fillStyle = `rgb(${T[(i * 2 + j) % 3]})`; x.fillRect(i, j, 1, 1); }
  NIMET.forEach((n, i) => { x.fillStyle = `rgb(${VARIT[n]})`; x.fillRect(RUUTU[0], RUUTU[1] + i * 2, 2, 2); });
  map.image = c; map.needsUpdate = true;
}

export function lisaaSilmat(mesh) {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry, A = g.attributes, P = A.position, U = A.uv, n = P.count, pu = PAIKKA[0] / KOKO, pv = PAIKKA[1] / KOKO, silmat = [];
  const v = (i) => new THREE.Vector3().fromBufferAttribute(P, i);
  for (let i = 0; i < n; i += 3) {   // kolmiot, joissa vanha silmä on: yksi kummallakin puolella
    const [a, b, c] = [0, 1, 2].map((k) => [U.getX(i + k) - pu, U.getY(i + k) - pv]), D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(D) < 1e-9) continue;
    const wb = (-a[0] * (c[1] - a[1]) + a[1] * (c[0] - a[0])) / D, wc = (-a[1] * (b[0] - a[0]) + a[0] * (b[1] - a[1])) / D; if (wb < 0 || wc < 0 || wb + wc > 1) continue;
    const p = v(i), e = v(i + 1).sub(p), f = v(i + 2).sub(p), nrm = e.clone().cross(f).normalize(), du = e.clone().multiplyScalar((c[1] - a[1]) / D).addScaledVector(f, -(b[1] - a[1]) / D), dv = e.clone().multiplyScalar(-(c[0] - a[0]) / D).addScaledVector(f, (b[0] - a[0]) / D);   // du = kuonoa kohti, dv = päälakea kohti
    silmat.push({ p: p.clone().addScaledVector(e, wb).addScaledVector(f, wc), nrm, eteen: du.clone().normalize(), dv, r: du.length() * 1.55 / KOKO, i });
  }
  const uusi = Object.fromEntries(Object.entries(A).map(([k, a]) => [k, []])), uv = (nimi) => [(RUUTU[0] + 1) / KOKO, (RUUTU[1] + NIMET.indexOf(nimi) * 2 + 1) / KOKO];
  const keski = silmat.reduce((s, q) => s.add(q.p), new THREE.Vector3()).divideScalar(silmat.length || 1);
  for (const S of silmat) {
    const ulos = S.p.clone().sub(keski).normalize(); if (S.nrm.dot(ulos) < 0) S.nrm.negate();
    const ylos = S.nrm.clone().cross(S.eteen).normalize(); if (ylos.dot(S.dv) < 0) ylos.negate(); const piste = (kul, [r, h]) => S.p.clone().addScaledVector(S.eteen, Math.cos(kul) * r * S.r * 1.1).addScaledVector(ylos, Math.sin(kul) * r * S.r * 0.94).addScaledVector(S.nrm, h * S.r);
    const kolmio = (a, b, c, nimi) => {
      const m = b.clone().sub(a).cross(c.clone().sub(a)); if (m.dot(S.nrm) < 0) { [b, c] = [c, b]; m.negate(); } m.normalize();
      for (const q of [a, b, c]) for (const k in A) { const t = A[k]; if (k === 'position') uusi[k].push(q.x, q.y, q.z); else if (k === 'normal') uusi[k].push(m.x, m.y, m.z); else if (k.startsWith('uv')) uusi[k].push(...uv(nimi)); else for (let j = 0; j < t.itemSize; j++) uusi[k].push(t.array[S.i * t.itemSize + j]); }
    };
    for (let q = 0; q < N; q++) {
      const k0 = (q - 0.5) / N * 6.2832, k1 = (q + 0.5) / N * 6.2832, s = Math.sin((k0 + k1) / 2), nimet = [s > 0.7 ? 'ylaluomi' : 'luomi', 'reuna', s < -0.2 ? 'iirisala' : 'iiris'];
      for (let r = 0; r < 3; r++) { const a = piste(k0, RENKAAT[r]), b = piste(k1, RENKAAT[r]), c = piste(k1, RENKAAT[r + 1]), d = piste(k0, RENKAAT[r + 1]); kolmio(a, b, c, nimet[r]); kolmio(a, c, d, nimet[r]); }
      kolmio(piste(k0, RENKAAT[3]), piste(k1, RENKAAT[3]), piste(0, [0, 0.42]), 'pupilli');
    }
    const K = (x, y) => S.p.clone().addScaledVector(S.eteen, x * S.r).addScaledVector(ylos, y * S.r).addScaledVector(S.nrm, 0.46 * S.r), [a, b, c, d] = [K(0.12, 0.16), K(0.44, 0.16), K(0.44, 0.48), K(0.12, 0.48)]; kolmio(a, b, c, 'kiilto'); kolmio(a, c, d, 'kiilto');
  }
  const out = new THREE.BufferGeometry();
  for (const k in A) { const t = A[k], T = t.array.constructor, L = new T(t.array.length + uusi[k].length); L.set(t.array); L.set(uusi[k], t.array.length); out.setAttribute(k, new THREE.BufferAttribute(L, t.itemSize, t.normalized)); }
  mesh.geometry = out; return silmat.length;
}
