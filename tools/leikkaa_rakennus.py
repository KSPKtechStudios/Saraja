# Leikkaa käyttäjän antamista äänistä rakentamisen ja purkamisen tehosteet:
#   python3 tools/leikkaa_rakennus.py <vasarointi.mp3> <puu_hajoaa_1.mp3> <puu_hajoaa_2.mp3>
# vasara.wav: neljä kahden iskun paria peräkkäin, kukin JAKO sekuntia, isku heti alussa. hajoaminen.wav: kaksi ääntä, HAJO sekuntia kukin.
import subprocess, sys, wave
import numpy as np
SR, JAKO, HAJO, PARIT = 44100, 0.6, 1.3, [(1, 2), (3, 4), (6, 7), (8, 9)]
def lue(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
def iskut(a):   # iskujen alut (näyte): voimakkuus nousee jyrkästi, vähintään 0,15 s edellisestä
    w = SR // 500; e = np.abs(a[:len(a) // w * w]).reshape(-1, w).max(1); out = []
    for i in range(6, len(e)):
        if e[i] > 0.18 * e.max() and e[i] > 3 * e[i - 6:i - 1].mean() and (not out or i * w - out[-1] > 0.15 * SR): out.append(i * w)
    return out
def pala(a, alku, loppu, pituus, haivy):
    x = a[max(0, alku - SR // 400):loppu].copy(); n = int(haivy * SR); x[-n:] *= np.linspace(1, 0, n) ** 2; x[:40] *= np.linspace(0, 1, 40); x *= 0.9 / np.abs(x).max()
    y = np.zeros(int(pituus * SR), np.float32); y[:min(len(x), len(y))] = x[:len(y)]; return y
def talleta(f, x):
    with wave.open(f, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
v = lue(sys.argv[1]); I = iskut(v); print('iskut', [round(i / SR, 3) for i in I])
talleta('assets/audio/vasara.wav', np.concatenate([pala(v, I[a], I[b + 1] - SR // 50, JAKO, 0.06) for a, b in PARIT]))
H = []
for f in sys.argv[2:4]:
    a = lue(f); k = int(np.argmax(np.abs(a) > 0.12 * np.abs(a).max())); H.append(pala(a, k, min(len(a), k + int(HAJO * SR)), HAJO, 0.45)); print('hajoaminen alkaa', round(k / SR, 3))
talleta('assets/audio/hajoaminen.wav', np.concatenate(H))
