# Suden haukahdukset käyttäjän antamista äänistä:  python3 tools/leikkaa_haukku.py <wolf_barking_1.mp3> <wolf_barking_2.mp3>
# susi_haukku.wav: kahdeksan yksittäistä haukahdusta, JAKO s kukin. Peli kokoaa niistä sarjat (wolves.js hauku), joten sama sarja ei toistu.
import subprocess, sys, wave
import numpy as np
SR, JAKO, TASO = 24000, 0.42, 0.2
ALUT = [[0.09, 0.545, 1.09, 1.845, 2.285], [0.015, 0.385, 1.835]]
ulos = []
for f, L in zip(sys.argv[1:3], ALUT):
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', 'volume=-6dB,highpass=f=150', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
    for s in L:
        k = min(0.40, min([b - s for b in L if b > s] + [9]) - 0.02); x = a[int(s * SR):int((s + k) * SR)].copy(); w = int(0.06 * SR)
        x *= TASO / max(np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, len(x) - w, w // 4)); x = 0.7 * np.tanh(x / 0.7)
        n, m = int(0.006 * SR), int(0.12 * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 1.5
        y = np.zeros(int(JAKO * SR)); y[:len(x)] = x; ulos.append(y); w = int(0.05 * SR); print(s, [int(round(20 * np.log10(np.sqrt((y[i:i + w] ** 2).mean()) + 1e-5))) for i in range(0, len(y) - w, w)])
x = np.concatenate(ulos)
with wave.open('assets/audio/susi_haukku.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
