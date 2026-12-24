# Tekee käyttöliittymän painallusäänen hiiren osoitusäänestä:  python3 tools/tee_klikkaus.py
# Sama naps kahdesti: matalampana (painike painuu) ja heti perään hiljaa lähes alkuperäisenä (nousee), alla hento tömäys.
import subprocess, wave
import numpy as np
SR = 44100
a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'assets/audio/valikko_naps.wav', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
def naps(r):   # nopeus r: pienempi = matalampi ja pidempi
    return np.interp(np.arange(0, len(a) - 1, r), np.arange(len(a)), a)
def alipaasto(x, f):
    F = np.fft.rfft(x, len(x) * 2); q = np.fft.rfftfreq(len(x) * 2, 1 / SR); return np.fft.irfft(F / (1 + (q / f) ** 4) ** 0.5)[:len(x)]
def tee(nimi, osat, tomaus):   # osat: (nopeus, alipäästön raja Hz, aloitus s, voimakkuus)
    y = np.zeros(int(0.2 * SR))
    def lisaa(x, t, v): i = int(t * SR); x = x[:len(y) - i]; y[i:i + len(x)] += x * v
    for r, f, t, v in osat: lisaa(alipaasto(naps(r), f), t, v)
    t = np.arange(int(0.05 * SR)) / SR; lisaa(np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.009) * np.minimum(1, t / 0.001), np.argmax(np.abs(naps(osat[0][0]))) / SR, tomaus)
    y = y[max(0, np.argmax(np.abs(y) > 0.05 * np.abs(y).max()) - 40):]; n = int(0.03 * SR); y[:30] *= np.linspace(0, 1, 30); y[-n:] *= np.linspace(1, 0, n); y *= 0.75 / np.abs(y).max()   # isku heti alussa
    with wave.open(f'assets/audio/{nimi}.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype('<i2').tobytes())
tee('valikko_painallus', [(0.7, 6500, 0, 1), (0.92, 8000, 0.05, 0.25)], 0.1)
tee('valikko_asetus', [(0.8, 7500, 0, 0.8), (1.05, 9000, 0.065, 0.6)], 0.05)   # asetuksen muutos: kaksi napsua, jälkimmäinen korkeampi
