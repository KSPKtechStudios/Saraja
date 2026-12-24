# Leikkaa käyttäjän antamista syömisäänistä lyhyet versiot:
#   python3 tools/leikkaa_syonti.py <eating_berries.mp3> <eating_meat.mp3> <eating-chips.mp3>
# syonti.wav: neljä marja- ja neljä lihaääntä peräkkäin, JAKO s kukin. syonti_rapea.wav: sipsiäänen ensimmäinen puraisu
# talteen (ei vielä käytössä: odottaa rapeaa ruokaa).
import subprocess, sys, wave
import numpy as np
SR, JAKO = 32000, 1.0
# osat: (lähteen kohta s, aloitushetki s, nopeus, voimakkuus)
M = dict(a=(0.17, 0.60), b=(0.93, 1.22), c=(1.52, 1.84), d=(2.33, 2.58), e=(2.71, 2.96))   # marjan puraisut ja maiskaukset
MARJA = [[(M['a'], 0, 1, 1), (M['c'], 0.46, 1, 0.9)], [(M['c'], 0, 1, 1), (M['b'], 0.33, 1, 1.1), (M['e'], 0.64, 1, 0.8)],
         [(M['a'], 0, 0.93, 1), (M['d'], 0.50, 1, 0.9)], [(M['b'], 0, 0.95, 1.3), (M['a'], 0.30, 1.06, 0.9), (M['e'], 0.72, 1.05, 0.6)]]
LIHA = [[((0.38, 1.27), 0, 1, 1)], [((1.24, 2.14), 0, 1, 1)], [((2.09, 2.97), 0, 1, 1)], [((3.18, 4.10), 0, 1, 1)]]
rms = lambda x: np.sqrt((x ** 2).mean() + 1e-12)
def lue(f, suodin): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', suodin, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
def koosta(a, osat, kesto, taso, loppu=0.12):
    y = np.zeros(int(kesto * SR))
    for (s, e), t, r, g in osat:
        x = np.interp(np.arange(int(s * SR), min(e * SR, len(a) - 1), r), np.arange(len(a)), a) * g
        n, m = int(0.008 * SR), min(len(x) // 2, int(loppu * SR)); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 1.5
        i = int(t * SR); x = x[:len(y) - i]; y[i:i + len(x)] += x
    for _ in range(3):   # sama voimakkuus joka versioon, kova huippu pehmeäksi
        w = int(0.06 * SR); y *= taso / max(rms(y[i:i + w]) for i in range(0, len(y) - w, w // 4)); y = 0.8 * np.tanh(y / 0.8)
    m = int(0.05 * SR); y[-m:] *= np.linspace(1, 0, m); return y
def kirjoita(nimi, x):
    print(nimi, 'kesto', len(x) / SR, 'huippu', round(np.abs(x).max(), 2))
    with wave.open('assets/audio/' + nimi, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
marja, liha = lue(sys.argv[1], 'afftdn=nr=14:nf=-50,highpass=f=70'), lue(sys.argv[2], 'afftdn=nr=8:nf=-52,highpass=f=70')
kirjoita('syonti.wav', np.concatenate([koosta(marja, o, JAKO, 0.16) for o in MARJA] + [koosta(liha, o, JAKO, 0.13, 0.2) for o in LIHA]))
kirjoita('syonti_rapea.wav', koosta(lue(sys.argv[3], 'highpass=f=70'), [((0.03, 0.45), 0, 1, 1)], 0.45, 0.16))
