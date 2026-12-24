# Susien murinat käyttäjän antamista koosteista:  python3 tools/leikkaa_susimurina.py <dogs-growling-2.mp3> <dogs-growling-3.mp3>
# susi_murina.mp3: viisi pitkää murinaa, 2,2 s kukin. susi_arahdys.wav: kolme lyhyttä ärähdystä puraisun varoitukseksi, 0,6 s kukin.
import subprocess, sys
import numpy as np
SR = 24000
A = [np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', 'highpass=f=55', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32) for f in sys.argv[1:3]]
def tee(osat, jako, taso, alku, loppu, ulos, koodaus):
    y = []
    for n, a, b in osat:
        x = A[n][int(a * SR):int(b * SR)].copy(); w = int(0.15 * SR); x *= taso / max(np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, len(x) - w, w // 4)); x = 0.8 * np.tanh(x / 0.8)
        p, q = int(alku * SR), int(loppu * SR); x[:p] *= np.sin(np.linspace(0, np.pi / 2, p)) ** 2; x[-q:] *= np.cos(np.linspace(0, np.pi / 2, q)) ** 2
        z = np.zeros(int(jako * SR)); z[:len(x)] = x; y.append(z); v = int(0.1 * SR); print(a, [int(round(20 * np.log10(np.sqrt((z[i:i + v] ** 2).mean()) + 1e-5))) for i in range(0, len(z) - v + 1, v)])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', *koodaus, 'assets/audio/' + ulos], input=np.concatenate(y).astype('<f4').tobytes(), check=True)
tee([(0, 1.74, 3.47), (0, 4.65, 6.70), (0, 7.22, 8.92), (1, 1.375, 2.66), (0, 3.55, 4.60)], 2.2, 0.17, 0.07, 0.3, 'susi_murina.mp3', ['-c:a', 'libmp3lame', '-b:a', '72k'])
tee([(1, 2.905, 3.42), (1, 0.158, 0.70), (0, 9.18, 9.42)], 0.6, 0.2, 0.008, 0.1, 'susi_arahdys.wav', ['-c:a', 'pcm_s16le'])
