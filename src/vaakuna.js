// Pyörivä hannunvaakuna: latausruutu (main.js) ja uni (uni.js) käyttävät samoja kuvia.
const N = 34, FR = 8;
export const VAAKUNA_TAHTI = 0.11;   // s / kuva
let valmiit = null;
export const vaakunaKuvat = () => valmiit ||= tee();
export function piirraVaakuna(kangas, kuvat, i) { const c = kangas.getContext('2d'); c.clearRect(0, 0, N, N); c.drawImage(kuvat[i % FR], 0, 0); }
function tee() {
  // pyörivä merkki: kansanomainen solmusymboli (neljä toisiinsa kiertyvää silmukkanauhaa, keskellä risti,
  // sivuilla ristit kaarineen). Nauha on kolmijuovainen: leveä pronssi, tumma väli, ohut pronssi keskellä.
  const arm = 'M-13 31L-13-25A12 12 0 0 0-37-25A12 12 0 0 0-25-13L-22-13';
  const knot = [0, 90, 180, 270].map((r) => `<g transform="rotate(${r})">
    <path d="${arm}" stroke="#120c07" stroke-width="13" fill="none"/><path d="${arm}" stroke="#d8ac62" stroke-width="10" fill="none"/>
    <path d="${arm}" stroke="#2a1a0c" stroke-width="5.4" fill="none"/><path d="${arm}" stroke="#e8c27a" stroke-width="2" fill="none"/>
    <path d="M-9-47Q0-43 9-47" stroke="#120c07" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-9-47Q0-43 9-47" stroke="#d8ac62" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <path d="M0-45V-33M-5-38H5" stroke="#120c07" stroke-width="6.5"/><path d="M0-45V-33M-5-38H5" stroke="#d8ac62" stroke-width="3.6"/></g>`).join('');
  // pikselitaidetta: solmu piirretään pieneksi (34 px) kahdeksassa kiertokulmassa (4-kertainen symmetria -> 90° riittää),
  // värit lukitaan viiteen sävyyn ja reunat terävöitetään; kuvat vaihtuvat porrastetusti (ei sumeaa pyöritystä)
  const PAL = [[18, 12, 7], [216, 172, 98], [42, 26, 12], [232, 194, 122], [224, 180, 106]];
  const mk = (i) => new Promise((res) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-52 -52 104 104" width="${N}" height="${N}"><g transform="rotate(${(i / FR) * 90})">${knot}<path d="M-6-6L6 6M6-6L-6 6" stroke="#120c07" stroke-width="7.5"/><path d="M-6-6L6 6M6-6L-6 6" stroke="#e0b46a" stroke-width="4.5"/></g></svg>`;
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = N;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0, N, N);
      const d = x.getImageData(0, 0, N, N), p = d.data;
      for (let k = 0; k < p.length; k += 4) {
        if (p[k + 3] < 110) { p[k + 3] = 0; continue; }
        let bi = 0, bd = 1e9;
        for (let q = 0; q < PAL.length; q++) { const dd = (p[k] - PAL[q][0]) ** 2 + (p[k + 1] - PAL[q][1]) ** 2 + (p[k + 2] - PAL[q][2]) ** 2; if (dd < bd) { bd = dd; bi = q; } }
        p[k] = PAL[bi][0]; p[k + 1] = PAL[bi][1]; p[k + 2] = PAL[bi][2]; p[k + 3] = 255;
      }
      x.putImageData(d, 0, 0); res(c);
    };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
  return Promise.all([...Array(FR).keys()].map(mk));
}
