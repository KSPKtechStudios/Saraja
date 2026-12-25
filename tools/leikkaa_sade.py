# Sateen saumattomat silmukat käyttäjän nauhoista (ohje 463):
#   python3 tools/leikkaa_sade.py <gentle-rain> <rain-sound> <calming-rain>
# sade_tihku.mp3, sade.mp3, sade_rankka.mp3: 20 s silmukka, jonka ympärillä on 0,25 s jatkoa kummassakin päässä (audio.js toistaa väliä 0,25-20,25 s).
import subprocess, sys
import numpy as np
SR, L, X, M = 32000, 20, 2, 0.25   # silmukka, ristiliuku ja reunus (s)
def kuuluvuus(y):   # A-painotettu taso (dB)
    n = 1 << 17; f = np.maximum(np.fft.rfftfreq(n, 1 / SR), 1); A = 12194**2 * f**4 / ((f**2 + 20.6**2) * np.sqrt((f**2 + 107.7**2) * (f**2 + 737.9**2)) * (f**2 + 12194**2)) * 1.2589
    return 10 * np.log10(np.mean([(np.fft.irfft(np.fft.rfft(y[i:i + n, c]) * A, n) ** 2).mean() for c in (0, 1) for i in range(0, len(y) - n, n)]))
def silmukka(f, a, af, ulos):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a), '-t', str(L + X), '-i', f, '-af', af, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float)
    w = int(0.5 * SR); e = np.array([np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, len(x) - w + 1, w)]); t = (np.arange(len(e)) + 0.5) * w
    x *= (np.median(e) / np.interp(np.arange(len(x)), t, np.convolve(np.pad(e, 2, 'edge'), np.ones(5) / 5, 'valid')))[:, None]   # hidas voimistuminen pois
    n, m = L * SR, X * SR; y = x[:n].copy(); k = np.linspace(0, np.pi / 2, m)[:, None]; y[:m] = x[:m] * np.sin(k) + x[n:n + m] * np.cos(k)   # alku jatkaa lopusta
    y *= 10 ** ((-24 - kuuluvuus(y)) / 20); y = 0.8 * np.tanh(y / 0.8); r = int(M * SR); y = np.concatenate([y[-r:], y, y[:r]])
    print(ulos, '%.1f dB(A), huippu %.2f, sauma %.4f (tavallinen askel %.4f)' % (kuuluvuus(y), abs(y).max(), abs(y[r] - y[r - 1]).max(), abs(np.diff(y, axis=0)).mean()))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '72k', 'assets/audio/' + ulos], input=y.astype('<f4').tobytes(), check=True)
t, s, r = sys.argv[1:4]
silmukka(t, 19.75, 'highpass=f=150', 'sade_tihku.mp3')
silmukka(s, 15, 'highpass=f=100', 'sade.mp3')
silmukka(r, 51.5, 'highpass=f=70', 'sade_rankka.mp3')
