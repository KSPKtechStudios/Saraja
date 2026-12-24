# Askelten ja rapinan äänet käyttäjän nauhoista:
#   python3 tools/leikkaa_askeleet.py <joentnt-walk-on-grass> <soumages-walking-on-grass> <footsteps-water-01> <deep-water-footsteps> <rustling-grass-1> <-2> <-4> <footsteps-mud> <footsteps-in-the-swamp>
# askel_ruoho.wav: 3 x 0,5 s. askel_vesi.mp3: 8 roiskaisua matalassa (0,6 s) ja 7 kahlausta syvässä (1,0 s). rapina.wav: 3 x 0,75 s. askel_suo.mp3: 9 x 0,6 s.
import subprocess, sys, wave
import numpy as np
SR = 32000
def lue(f, af): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', af, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
def pala(x, a, kesto, jako, taso, alku=0.004, loppu=0.12, etsi=0.0):
    if etsi:   # äänen tarkka alku: nopein nousu etsintävälillä
        h = int(0.01 * SR); e = [np.sqrt((x[int(a * SR) + i:int(a * SR) + i + h] ** 2).mean()) + 1e-5 for i in range(0, int(etsi * SR), h)]; a += max(0, (next(i for i, v in enumerate(e) if v > max(e) * 0.3) - 1) * 0.01)
    y = x[int(a * SR):int((a + kesto) * SR)].copy(); w = int(0.08 * SR); y *= taso / max(np.sqrt((y[i:i + w] ** 2).mean()) for i in range(0, max(1, len(y) - w), w // 4)); y = 0.7 * np.tanh(y / 0.7)
    n, m = int(alku * SR), int(loppu * SR); y[:n] *= np.linspace(0, 1, n); y[-m:] *= np.linspace(1, 0, m) ** 1.5
    z = np.zeros(int(jako * SR)); z[:len(y)] = y; w = int(0.05 * SR); print('%.2f' % a, *[int(round(20 * np.log10(np.sqrt((z[i:i + w] ** 2).mean()) + 1e-5))) for i in range(0, len(z) - w + 1, w)]); return z
def wav(ulos, L):
    with wave.open('assets/audio/' + ulos, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(np.concatenate(L), -1, 1) * 32767).astype('<i2').tobytes())
a, b, v, d, r1, r2, r4, m, w = sys.argv[1:10]
A, B = lue(a, 'highpass=f=90'), lue(b, 'highpass=f=90')
wav('askel_ruoho.wav', [pala(A, 0, 0.42, 0.5, 0.12), pala(B, 0.09, 0.46, 0.5, 0.12, 0.05), pala(B, 0.72, 0.36, 0.5, 0.12, 0.03)])
V, D = lue(v, 'highpass=f=80'), lue(d, 'highpass=f=70,afftdn=nr=8:nf=-62')
L = [pala(V, t - 0.06, 0.5, 0.6, 0.15, etsi=0.12) for t in (0.5, 1.1, 1.8, 2.5, 4.7, 5.6, 6.1, 6.8)] + [pala(D, t - 0.1, 0.92, 1.0, 0.15, 0.03, 0.3, 0.2) for t in (9.7, 16.3, 27.4, 29.2, 32.2, 33.3, 37.36)]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', 'assets/audio/askel_vesi.mp3'], input=np.concatenate(L).astype('<f4').tobytes(), check=True)
R = [lue(f, 'highpass=f=150') for f in (r1, r2, r4)]
wav('rapina.wav', [pala(x, 0, min(0.74, len(x) / SR), 0.75, 0.11, 0.03, 0.15) for x in R])
M, S = lue(m, 'highpass=f=70'), lue(w, 'highpass=f=80,afftdn=nr=8:nf=-50')
Q = [pala(M, t, 0.5, 0.6, 0.13, 0.015, 0.18) for t in (1.38, 2.63, 3.76, 5.68)] + [pala(S, t, 0.45, 0.6, 0.13, 0.015, 0.2) for t in (1.33, 3.08, 4.23, 5.38, 10.78)]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', 'assets/audio/askel_suo.mp3'], input=np.concatenate(Q).astype('<f4').tobytes(), check=True)
