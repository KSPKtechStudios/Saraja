# Puulattian askeleet ja uinti käyttäjän nauhoista (ohje 455):
#   python3 tools/leikkaa_puu_uinti.py <footsteps-on-wood> <walking-on-wooden-floor> <footsteps-boots-parquet> <swimming-sounds>
# askel_puu.mp3: 0,5 s paloja: 7 lankkulattia, 5 hirsi ja muut puupinnat, 8 portaat. uinti.mp3: 10 vetoa x 1,0 s, vedon huippu kohdassa 0,5 s.
import subprocess, sys
import numpy as np
SR = 32000
def lue(f, af): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', af, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
def kuuluvuus(y):   # A-painotettu taso kovimmassa 100 ms:n kohdassa (dB)
    F = np.fft.rfft(y); f = np.maximum(np.fft.rfftfreq(len(y), 1 / SR), 1); A = 12194**2 * f**4 / ((f**2 + 20.6**2) * np.sqrt((f**2 + 107.7**2) * (f**2 + 737.9**2)) * (f**2 + 12194**2)) * 1.2589
    z = np.fft.irfft(F * A, len(y)); w = int(0.1 * SR); return 20 * np.log10(max(np.sqrt((z[i:i + w] ** 2).mean()) for i in range(0, len(z) - w + 1, w // 4)) + 1e-6)
def tasaa(y, db):   # sama kuuluvuus joka palalle, piikit pyöristetään
    for _ in range(3): y = 0.75 * np.tanh(y * 10 ** ((db - kuuluvuus(y)) / 20) / 0.75)
    return y
def askel(x, t, db, kesto=0.42):
    h = int(0.005 * SR); i0 = int((t - 0.06) * SR); e = [np.sqrt((x[i0 + i * h:i0 + i * h + h] ** 2).mean()) for i in range(32)]; i0 += max(0, next(i for i, v in enumerate(e) if v > max(e) * 0.25) - 1) * h
    y = x[i0:i0 + int(kesto * SR)].copy(); n = len(y); s = np.arange(n) / SR
    y *= np.minimum(1, s / 0.006) * np.where(s < 0.16, 1, np.exp(-(s - 0.16) / 0.07)); y[-1600:] *= np.linspace(1, 0, 1600)   # kaiku ja päkiän jälkiosuma vaimenevat
    z = np.zeros(SR // 2); z[:n] = y; z = tasaa(z, db); print('%.2f huippu %.2f %.1f dB' % (i0 / SR, abs(z).max(), kuuluvuus(z))); return z
def veto(x, t, db):
    i0 = int((t - 0.5) * SR); y = np.zeros(SR); a = max(0, i0); p = x[a:i0 + SR]; y[a - i0:a - i0 + len(p)] = p
    s = np.arange(SR) / SR; y *= np.clip(s / 0.18, 0, 1) ** 1.5 * np.clip((0.99 - s) / 0.25, 0, 1) ** 1.5
    w = int(0.03 * SR); e = np.sqrt(np.convolve(y ** 2, np.ones(w) / w, 'same')) + 1e-5; y *= np.minimum(1, 2.2 * np.sort(e)[int(0.75 * SR)] / e)   # yksittäiset loiskahdukset alas
    y = tasaa(y, db); print('veto %.2f huippu %.2f' % (t, abs(y).max())); return y
def mp3(ulos, L): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', 'assets/audio/' + ulos], input=np.concatenate(L).astype('<f4').tobytes(), check=True)
if __name__ == '__main__':
    a, b, c, u = sys.argv[1:5]
    A, B, C = lue(a, 'highpass=f=60,treble=g=-4:f=4000'), lue(b, 'highpass=f=60,treble=g=-6:f=3500'), lue(c, 'highpass=f=60,treble=g=-9:f=2500,lowpass=f=8000')
    mp3('askel_puu.mp3', [askel(A, t, -22) for t in (0.6, 1.13, 1.71, 2.25, 2.76, 3.3, 3.87)] + [askel(B, t, -22) for t in (0.19, 0.73, 1.19, 1.81, 2.94)] + [askel(C, t, -22) for t in (4.79, 6.22, 7.65, 9.06, 12.0, 13.44, 17.73, 19.88)])
    mp3('uinti.mp3', [veto(lue(u, 'highpass=f=90,treble=g=-3:f=5000'), t, -22) for t in (1.57, 4.45, 6.95, 8.03, 9.48, 14.3, 15.6, 18.2, 20.5, 21.5)])
