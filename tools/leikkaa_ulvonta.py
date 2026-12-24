# Susien ulvonnat käyttäjän antamista äänistä:  python3 tools/leikkaa_ulvonta.py <wolf-howl-140235.mp3> <wolf-howl-268619.mp3>
# susi_ulvonta.mp3: kaksi ulvontaa, JAKO s kukin. Ulvontaliike kestää 4,2 s (susigait.js): ääni laskee sen lopussa ja häntä jää kaikumaan.
import subprocess, sys
import numpy as np
SR, JAKO, TASO = 32000, 5.5, 0.16
OSA = [(0.12, 5.45, 1.6), (0.03, 5.4, 2.0)]   # alku ja loppu lähteessä (s), häivytyksen pituus (s)
ulos = []
for f, (a, b, l) in zip(sys.argv[1:3], OSA):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', 'highpass=f=120,acompressor=threshold=-26dB:ratio=2.5:attack=60:release=500', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)[int(a * SR):int(b * SR)].copy()
    w = int(0.4 * SR); x *= TASO / max(np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, len(x) - w, w // 4)); x = 0.8 * np.tanh(x / 0.8)
    n, m = int(0.12 * SR), int(l * SR); x[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2; x[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2
    y = np.zeros(int(JAKO * SR)); y[:len(x)] = x; ulos.append(y); w = SR // 2; print([int(round(20 * np.log10(np.sqrt((y[i:i + w] ** 2).mean()) + 1e-5))) for i in range(0, len(y), w)], 'huippu', round(float(np.abs(y).max()), 2))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '72k', 'assets/audio/susi_ulvonta.mp3'], input=np.concatenate(ulos).astype('<f4').tobytes(), check=True)
