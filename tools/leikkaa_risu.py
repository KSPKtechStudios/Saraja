# Leikkaa käyttäjän antamat risun poimimisäänet:  python3 tools/leikkaa_risu.py <twig_stick_pickup_2.mp3> <twig_stick_pickup_3.mp3>
# risu.wav: kaksi ääntä peräkkäin, JAKO s kukin. Nauhat ovat hiljaisia (huiput -15 ja -31 dB) ja alussa on tyhjää: alku pois, kohina pois ja taso samaksi.
import subprocess, sys, wave
import numpy as np
SR, JAKO, KOHDAT = 32000, 0.52, [(0.485, 0.99), (0.325, 0.82)]
def lue(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', 'highpass=f=140,volume=22dB,afftdn=nr=20:nf=-34,lowpass=f=11000', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
out = []
for f, (s, e) in zip(sys.argv[1:3], KOHDAT):
    a = lue(f); x = a[int(s * SR):int(e * SR)].copy(); y = np.zeros(int(JAKO * SR)); w = int(0.05 * SR)
    for _ in range(4): x *= 0.13 / max(np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, len(x) - w, w // 4)); x = 0.55 * np.tanh(x / 0.55)
    n, m = int(0.004 * SR), int(0.09 * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); y[:len(x)] = x[:len(y)]; out.append(y)
    print([int(round(20 * np.log10(np.sqrt((y[i:i + w] ** 2).mean()) + 1e-5))) for i in range(0, len(y) - w + 1, w)], 'huippu', round(float(np.abs(y).max()), 2))
x = np.concatenate(out)
with wave.open('assets/audio/risu.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
