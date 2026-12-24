# Leikkaa käyttäjän antamasta ovenäänestä oven avaus- ja sulkemisäänet:  python3 tools/leikkaa_ovi.py <main-door-opening-closing.mp3>
# ovi.wav: neljä avausta ja neljä sulkemista peräkkäin, JAKO s kukin. Versiot syntyvät osien nopeudesta, valinnasta ja ajoituksesta.
# Ovi kääntyy pelissä 0,55 s (builds.js): avatessa salpa kuuluu heti, sulkiessa ovi osuu karmiin kohdassa OSUMA.
import subprocess, sys, wave
import numpy as np
SR, JAKO, OSUMA = 32000, 1.1, 0.47
SALPA, AVAUS, HEILU = (0.388, 0.49), (0.475, 0.74), (0.72, 1.36)      # lähteen kohdat (s): salvan naksahdus, oven irtoaminen, heilahduksen narina
KOLAUS, PAUKKU, RAMINA = (3.585, 3.72), (3.762, 3.96), (3.90, 4.075)  # sulkeminen: salpa osuu, ovi osuu karmiin, jälkiramina
# osat: (lähteen kohta, aloitushetki s, nopeus, voimakkuus)
AUKI = [[(SALPA, 0, 1, 1), (AVAUS, 0.085, 1, 0.8), (HEILU, 0.32, 1, 1.5)],
        [(SALPA, 0, 0.9, 1.2), (AVAUS, 0.1, 0.88, 0.8), (HEILU, 0.3, 0.86, 1.6)],
        [(KOLAUS, 0, 1.08, 0.5), (AVAUS, 0.13, 1.08, 0.6), (HEILU, 0.34, 1.1, 1.6)],
        [(SALPA, 0, 1.1, 1), (SALPA, 0.09, 0.95, 1.1), (AVAUS, 0.17, 0.94, 0.8), (HEILU, 0.38, 0.95, 1.5)]]
KIINNI = [[(HEILU, 0, 1.3, 1.1), (KOLAUS, OSUMA - 0.12, 1, 0.45), (PAUKKU, OSUMA, 1, 0.8), (RAMINA, OSUMA + 0.13, 1, 0.8)],
          [(HEILU, 0, 1.15, 1.2), (PAUKKU, OSUMA, 0.88, 0.85), (RAMINA, OSUMA + 0.16, 0.92, 0.6)],
          [(HEILU, 0, 1.4, 1.1), (PAUKKU, OSUMA, 1.1, 0.7), (KOLAUS, OSUMA + 0.12, 0.95, 0.35)],
          [(HEILU, 0, 1.22, 1.2), (KOLAUS, OSUMA - 0.07, 0.9, 0.5), (PAUKKU, OSUMA, 0.95, 0.75), (SALPA, OSUMA + 0.2, 1, 1.1)]]
rms = lambda x: np.sqrt((x ** 2).mean() + 1e-12)
a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-af', 'afftdn=nr=16:nf=-46,highpass=f=55,lowpass=f=6500,treble=g=-6:f=2800', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
def koosta(osat, taso):
    y = np.zeros(int(JAKO * SR))
    for (s, e), t, r, g in osat:
        k = np.arange(int(s * SR), e * SR, r); x = np.interp(k, np.arange(len(a)), a) * g
        n = int(0.004 * SR); m = min(len(x) // 2, int(0.09 * SR)); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 1.5
        i = int(t * SR); x = x[:len(y) - i]; y[i:i + len(x)] += x
    for _ in range(3):   # sama voimakkuus joka versioon, kova huippu pehmeäksi
        w = int(0.06 * SR); y *= taso / max(rms(y[i:i + w]) for i in range(0, len(y) - w, w // 4)); y = 0.8 * np.tanh(y / 0.8)
    m = int(0.12 * SR); y[-m:] *= np.linspace(1, 0, m); return y
x = np.concatenate([koosta(o, 0.17) for o in AUKI] + [koosta(o, 0.27) for o in KIINNI]); print('kesto', len(x) / SR, 'huippu', np.abs(x).max())
with wave.open('assets/audio/ovi.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
