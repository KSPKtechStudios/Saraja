# Veteen hyppäämisen äänet käyttäjän nauhoista: python3 tools/leikkaa_loiske.py <water-splash-229315> <splash-4-46870> <splash-6213>
# loiske.mp3: 3 x 1,8 s. 0 = voimakas (kova vauhti), 1 ja 2 = tavalliset.
import subprocess, sys
import numpy as np
SR = 32000; L = []
for f, a, b in zip(sys.argv[1:4], (0.09, 0.19, 0.04), (1.5, 1.95, 1.37)):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', 'volume=-6dB,highpass=f=50', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)[int(a * SR):int(b * SR)].copy()
    w = int(0.15 * SR); x *= 0.18 / max(np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, len(x) - w, w // 4)); x = 0.6 * np.tanh(x / 0.6)
    n, m = int(0.008 * SR), int(0.35 * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 1.5
    y = np.zeros(int(1.8 * SR)); y[:len(x)] = x; L.append(y); w = SR // 10; print([int(round(20 * np.log10(np.sqrt((y[i:i + w] ** 2).mean()) + 1e-5))) for i in range(0, len(y), w)])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', 'assets/audio/loiske.mp3'], input=np.concatenate(L).astype('<f4').tobytes(), check=True)
