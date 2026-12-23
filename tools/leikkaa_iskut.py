"""Leikkaa käyttäjän antamat lyöntiäänet pelin käyttöön (ohje 346).
python3 tools/leikkaa_iskut.py punch.wav whoosh.wav assets/audio   (lähteet: 44,1 kHz mono wav)
Iskut tulevat yhteen tiedostoon 0,3 s:n välein: ensin 8 tummaa, sitten 8 kirkasta (src/audio.js ISKU)."""
import sys, wave
import numpy as np
R, JAKO = 44100, 0.3

def lue(f):
    w = wave.open(f); return np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768.0
def tallenna(f, x):
    w = wave.open(f, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
    w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()

x, h = lue(sys.argv[1]), 441
db = 20 * np.log10(np.sqrt([np.mean(x[i:i + h] ** 2) for i in range(0, len(x) - h, h)]) + 1e-9)
alut, viime = [], -99
for i in np.where(db > -42)[0]:
    if i - viime > 25: alut.append(i)
    viime = i
palat = []
for i in alut:
    a = i * h
    a += int(np.argmax(np.abs(x[a:a + 2205]) > 0.02)) - 88          # alku tarkasti iskuun, ei viivettä
    p = x[max(0, a):max(0, a) + int(0.27 * R)].copy()
    p[:44] *= np.linspace(0, 1, 44); n = int(0.09 * R); p[-n:] *= np.linspace(1, 0, n) ** 2
    S, F = np.abs(np.fft.rfft(p)) ** 2, np.fft.rfftfreq(len(p), 1 / R)
    taso = np.sqrt(np.mean(p[:int(0.1 * R)] ** 2))
    p *= min((0.13 / taso) ** 0.9, 0.92 / np.abs(p).max())           # tasataan, mutta jätetään vähän eroa
    palat.append((float((S * F).sum() / S.sum()), p))
palat.sort(key=lambda q: q[0])
ulos = np.zeros(int(len(palat) * JAKO * R))
for i, (c, p) in enumerate(palat):
    k = int(i * JAKO * R); ulos[k:k + len(p)] = p
print(len(palat), 'iskua, painopisteet Hz', [round(c) for c, _ in palat])
tallenna(sys.argv[3] + '/nyrkki_iskut.wav', ulos)
v = lue(sys.argv[2])[int(0.055 * R):int(0.40 * R)].copy()
v[:220] *= np.linspace(0, 1, 220); v[-2205:] *= np.linspace(1, 0, 2205)
tallenna(sys.argv[3] + '/huitaisu.wav', v)
