# Askelten ja rapinan äänet käyttäjän nauhoista:
#   python3 tools/leikkaa_askeleet.py <joentnt-walk-on-grass> <soumages-walking-on-grass> <footsteps-water-01> <deep-water-footsteps> <rustling-grass-1> <-2> <-4> <footsteps-mud> <footsteps-in-the-swamp>
# askel_ruoho.wav: 4 x 0,5 s. askel_vesi.mp3: 8 roiskaisua matalassa (0,6 s) ja 7 kahlausta syvässä (1,0 s). rapina.wav: 3 x 0,75 s. askel_suo.wav: 7 x 0,5 s.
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
# Yksi pehmeä osuma (ohje 444): nauhan oma voimakkuuskäyrä korvataan yhdellä nousulla ja laskulla, joten kantapään ja päkiän kaksoisosuma
# ja terävät napsahdukset katoavat, mutta äänen sävy säilyy. nousu ja lasku sekunteina.
def pehmea(x, a, kesto, jako, taso, nousu=0.045, lasku=0.075):
    y = x[int(a * SR):int((a + kesto) * SR)].copy(); n = len(y); t = np.arange(n) / SR
    for ikkuna in (0.012, 0.004):   # ensin yleismuoto, sitten lyhyet piikit
        w = int(ikkuna * SR) | 1; e = np.sqrt(np.convolve(y ** 2, np.hanning(w) / np.hanning(w).sum(), 'same')) + 1e-4
        muoto = np.where(t < nousu, np.sin(np.pi / 2 * np.minimum(1, t / nousu)) ** 2, np.exp(-(t - nousu) / lasku)); k = taso * muoto / e
        y *= np.minimum(k, 6 * np.median(k[: int(0.15 * SR)])) if ikkuna > 0.01 else np.minimum(1, 1.5 * k)
    y = 0.24 * np.tanh(y / 0.24)
    y[-int(0.05 * SR):] *= np.linspace(1, 0, int(0.05 * SR)); z = np.zeros(int(jako * SR)); z[:n] = y; w = int(0.02 * SR)
    print('%.2f huippu %.2f' % (a, np.abs(z).max()), *[int(round(20 * np.log10(np.sqrt((z[i:i + w] ** 2).mean()) + 1e-5))) for i in range(0, len(z) - w + 1, w)]); return z
def wav(ulos, L):
    with wave.open('assets/audio/' + ulos, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(np.concatenate(L), -1, 1) * 32767).astype('<i2').tobytes())
a, b, v, d, r1, r2, r4, m, w = sys.argv[1:10]
A, B = [lue(f, 'highpass=f=90,treble=g=-7:f=5000,lowpass=f=9000') for f in (a, b)]   # pehmeämpi yläpää
wav('askel_ruoho.wav', [pehmea(x, t, 0.36, 0.5, 0.12) for x, t in ((A, 0.03), (B, 0.13), (B, 0.24), (B, 0.735))])
V, D = lue(v, 'highpass=f=80,treble=g=-5:f=5000'), lue(d, 'highpass=f=70,afftdn=nr=8:nf=-62')
L = [pala(V, t - 0.06, 0.5, 0.6, 0.15, 0.02, etsi=0.12) for t in (0.5, 1.1, 1.8, 2.5, 4.7, 5.6, 6.1, 6.8)] + [pala(D, t - 0.1, 0.92, 1.0, 0.15, 0.03, 0.3, 0.2) for t in (9.7, 16.3, 27.4, 29.2, 32.2, 33.3, 37.36)]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', 'assets/audio/askel_vesi.mp3'], input=np.concatenate(L).astype('<f4').tobytes(), check=True)
R = [lue(f, 'highpass=f=150') for f in (r1, r2, r4)]
wav('rapina.wav', [pala(x, 0, min(0.74, len(x) / SR), 0.75, 0.11, 0.03, 0.15) for x in R])
M, S = [lue(f, 'highpass=f=70,treble=g=-8:f=3500,lowpass=f=7000') for f in (m, w)]
wav('askel_suo.wav', [pehmea(M, t, 0.42, 0.5, 0.12, 0.05, 0.1) for t in (1.39, 2.64, 3.88)] + [pehmea(S, t, 0.38, 0.5, 0.12, 0.05, 0.085) for t in (1.39, 3.17, 5.40, 10.79)])
