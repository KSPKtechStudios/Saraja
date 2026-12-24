# Leikkaa käyttäjän antamasta ovenäänestä arkun äänet:  python3 tools/leikkaa_arkku.py <main-door-opening-closing.mp3>
# arkku.wav: kolme avausta ja kolme sulkemista peräkkäin, JAKO s kukin. Sama nauha kuin ovella, mutta salpaa ei käytetä, kansi on
# matalampi ja lyhyempi ja saranan narina tulee nauhan hiljaisesta kohdasta. Kansi nousee 0,45 s ja putoaa kiinni kohdassa OSUMA (builds.js).
import subprocess, sys, wave
import numpy as np
SR, JAKO, OSUMA = 32000, 0.9, 0.33
NARINA, IRTI, HEILU = (3.24, 3.52), (0.475, 0.62), (0.72, 1.2)     # lähteen kohdat (s): sarana, kannen irtoaminen, puun hankaus
KOLAUS, PAUKKU, RAMINA = (3.585, 3.72), (3.80, 3.96), (3.96, 4.2)  # kansi osuu reunaan, jälkikopsaus
# osat: (lähteen kohta, aloitushetki s, nopeus, voimakkuus)
AUKI = [[(IRTI, 0, 0.72, 0.8), (NARINA, 0.1, 0.8, 11), (HEILU, 0.16, 0.8, 0.8)],
        [(IRTI, 0, 0.66, 0.85), (NARINA, 0.08, 0.7, 12), (HEILU, 0.2, 0.74, 0.7)],
        [(IRTI, 0, 0.78, 0.75), (NARINA, 0.13, 0.9, 10), (NARINA, 0.36, 0.76, 6), (HEILU, 0.14, 0.86, 0.7)]]
KIINNI = [[(NARINA, 0.02, 0.95, 7), (PAUKKU, OSUMA, 0.7, 0.55), (KOLAUS, OSUMA + 0.01, 0.68, 0.5), (RAMINA, OSUMA + 0.16, 0.75, 0.6)],
          [(NARINA, 0, 1.05, 6), (PAUKKU, OSUMA, 0.64, 0.6), (KOLAUS, OSUMA + 0.15, 0.7, 0.25)],
          [(HEILU, 0, 1.2, 0.7), (PAUKKU, OSUMA, 0.76, 0.5), (KOLAUS, OSUMA + 0.01, 0.6, 0.6), (RAMINA, OSUMA + 0.18, 0.7, 0.5)]]
rms = lambda x: np.sqrt((x ** 2).mean() + 1e-12)
a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-af', 'afftdn=nr=18:nf=-46,highpass=f=60,lowpass=f=5200,treble=g=-5:f=2800', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
def koosta(osat, taso):
    y = np.zeros(int(JAKO * SR))
    for (s, e), t, r, g in osat:
        k = np.arange(int(s * SR), e * SR, r); x = np.interp(k, np.arange(len(a)), a) * g
        n = int(0.004 * SR); m = min(len(x) // 2, int(0.08 * SR)); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 1.5
        i = int(t * SR); x = x[:len(y) - i]; y[i:i + len(x)] += x
    for _ in range(3):   # sama voimakkuus joka versioon, kova huippu pehmeäksi
        w = int(0.06 * SR); y *= taso / max(rms(y[i:i + w]) for i in range(0, len(y) - w, w // 4)); y = 0.8 * np.tanh(y / 0.8)
    m = int(0.12 * SR); y[-m:] *= np.linspace(1, 0, m); return y
for n, L in (('auki', AUKI), ('kiinni', KIINNI)):
    for o in L: print(n, 'osien voimakkuus', [round(float(rms(a[int(p[0][0] * SR):int(p[0][1] * SR)]) * p[3]), 4) for p in o])
x = np.concatenate([koosta(o, 0.15) for o in AUKI] + [koosta(o, 0.24) for o in KIINNI]); print('kesto', len(x) / SR, 'huippu', np.abs(x).max())
with wave.open('assets/audio/arkku.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
