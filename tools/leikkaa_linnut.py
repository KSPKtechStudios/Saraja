# Lintujen äänet käyttäjän nauhoista (ohje 471):
#   python3 tools/leikkaa_linnut.py <bird-sound> <bird> <crow-sound-effect-hd> <crow-calls-raspy> <bluejay> <Magpie_caw> <spinopel-magpie-calls>
# linnut_tausta.mp3: 55 s saumaton silmukka, 0,25 s jatkoa kummassakin päässä (audio.js toistaa väliä 0,25-55,25 s). linnut_laulu.mp3: yksi säe.
# varis.mp3, korppi.mp3, kuukkeli.mp3, harakka.mp3 (ohje 472): yksittäisiä ääniä peräkkäin, JAKO s kukin. audio.js kokoaa niistä sarjat.
import subprocess, sys
import numpy as np
SR = 32000
def lue(f, af, kan=1):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', af, '-ac', str(kan), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    return x.reshape(-1, kan) if kan > 1 else x
def talleta(y, ulos, kan=1, nopeus='72k'):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(kan), '-i', '-', '-c:a', 'libmp3lame', '-b:a', nopeus, 'assets/audio/' + ulos], input=y.astype('<f4').tobytes(), check=True)
def taso(y): return 20 * np.log10(np.sqrt((y ** 2).mean()) + 1e-9)
def reuna(x, a, b):
    n, m = int(a * SR), int(b * SR); x = x.copy(); x[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2; x[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2; return x
# tausta: jyrinä (alle 1,3 kHz) ja kohina pois, laulut jäävät. Kovimmat säkeet tasoitetaan, ettei silmukkaa tunnista niistä
def tausta(f, alku=2.0, L=55, X=2.5, M=0.25):
    x = lue(f, 'highpass=f=1300,highpass=f=1300,afftdn=nr=16:nf=-52:tn=1,acompressor=threshold=-44dB:ratio=3.5:attack=15:release=400', 2)[int(alku * SR):int((alku + L + X) * SR)]
    n, m = L * SR, int(X * SR); y = x[:n].copy(); k = np.linspace(0, np.pi / 2, m)[:, None]; y[:m] = x[:m] * np.sin(k) + x[n:n + m] * np.cos(k)
    y *= 10 ** ((-26 - taso(y)) / 20); y = 0.7 * np.tanh(y / 0.7); r = int(M * SR); y = np.concatenate([y[-r:], y, y[:r]])
    w = SR; print('tausta', [int(round(taso(y[i:i + w]))) for i in range(0, len(y) - w, w)], 'huippu %.2f' % abs(y).max()); talleta(y, 'linnut_tausta.mp3', 2, '64k')
def laulu(f):
    x = lue(f, 'highpass=f=1500,highpass=f=1500,afftdn=nr=14:nf=-50:tn=1'); x = reuna(x[int(0.03 * SR):int(2.2 * SR)], 0.01, 0.4); x *= 0.6 / abs(x).max(); print('laulu %.1f dB' % taso(x)); talleta(x, 'linnut_laulu.mp3')
# yksittäiset äänet: alku = taso nousee kynnyksen yli
def yksittaiset(f, af, ulos, jako, kynnys, vali, montako, hanta):
    x = lue(f, af); w = int(0.01 * SR); e = np.array([np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, len(x) - w, w)]); e = np.convolve(e, np.ones(3) / 3, 'same'); T = e.max() * kynnys
    A, viim = [], -1e9
    for i in range(1, len(e)):
        if e[i] >= T > e[i - 1] and i - viim > vali / 0.01: A.append(i); viim = i
    A = [(a, e[a:a + int(0.3 / 0.01)].max(), (A[k + 1] if k + 1 < len(A) else len(e))) for k, a in enumerate(A)]
    if len(A) > montako: A = sorted(sorted(A, key=lambda q: -q[1])[:montako])
    y = []
    for a, h, seur in A:
        s = max(0, a * w - int(0.02 * SR)); n = min(int((jako - 0.02) * SR), seur * w - s - int(0.03 * SR), len(x) - s); c = reuna(x[s:s + n], 0.008, min(hanta, n / SR * 0.5)); c *= 0.6 / abs(c).max(); z = np.zeros(int(jako * SR)); z[:n] = c; y.append(z)
        print(ulos, '%.2f s, pituus %.2f, %.1f dB' % (a * 0.01, n / SR, taso(c)))
    talleta(np.concatenate(y), ulos); print(ulos, len(y), 'kpl')
t, l, v, k, j, h1, h2 = sys.argv[1:8]
tausta(t); laulu(l)
yksittaiset(v, 'highpass=f=300,afftdn=nr=10:nf=-50', 'varis.mp3', 0.75, 0.25, 0.4, 10, 0.2)
yksittaiset(k, 'highpass=f=250', 'korppi.mp3', 0.7, 0.25, 0.4, 4, 0.15)
yksittaiset(j, 'highpass=f=900,highpass=f=900,afftdn=nr=10:nf=-50', 'kuukkeli.mp3', 0.6, 0.3, 0.3, 14, 0.12)
# Harakat: kohina pois taajuuskaista kerrallaan. Profiili mitataan nauhan hiljaisimmista kohdista.
def kohinatta(x, voima=1.6, pohja=0.03):
    N, H = 1024, 256; w = np.hanning(N + 1)[:N]; x = np.pad(x, (N, N)); F = np.array([np.fft.rfft(x[i:i + N] * w) for i in range(0, len(x) - N, H)]); P = np.abs(F) ** 2
    e = P[4:-4, 40:].sum(1); hilj = np.argsort(e)[:max(8, len(e) // 6)] + 4; K = P[hilj].mean(0)
    G = np.clip(1 - voima * 2 * K / (P + 1e-12), 0, 1); G = np.apply_along_axis(lambda r: np.convolve(r, np.ones(5) / 5, 'same'), 1, G); G = np.apply_along_axis(lambda r: np.convolve(r, np.ones(3) / 3, 'same'), 0, G); G = np.maximum(G, pohja)
    y = np.zeros(len(x))
    for n, i in enumerate(range(0, len(x) - N, H)): y[i:i + N] += np.fft.irfft(F[n] * G[n]) * w
    return y[N:-N] / 1.5
OSAT, JH = [(h1, [(0.03, 0.99), (0.98, 1.24), (1.23, 1.49), (1.48, 1.78), (1.77, 2.12), (2.11, 2.6)]), (h2, [(0.24, 0.95), (4.96, 6.5), (10.42, 11.55), (12.57, 13.5), (15.92, 16.72), (17.08, 18.05), (19.22, 19.85)])], 1.6
y = []
for f, O in OSAT:
    r = lue(f, 'highpass=f=700,highpass=f=700'); q = kohinatta(r); w = int(0.05 * SR); lt = lambda z: np.array([np.sqrt((z[i:i + w] ** 2).mean()) for i in range(0, len(z) - w, w)])
    print('harakka: signaali/kohina ennen %.0f dB, jälkeen %.0f dB' % tuple(20 * np.log10(np.percentile(lt(z), 95) / np.percentile(lt(z), 10)) for z in (r, q)))
    if f == h1: O = [O[0], O[1], (O[2][0], O[3][1]), (O[4][0], O[5][1])]
    for a, b in O:
        c = reuna(q[int(a * SR):min(int(b * SR), int(a * SR) + int(1.58 * SR))], 0.006, 0.08); c *= 0.1 / np.sqrt((c ** 2).mean()); c = 0.7 * np.tanh(c / 0.7); z = np.zeros(int(JH * SR)); z[:len(c)] = c; y.append(z); print('  %.2f-%.2f huippu %.2f' % (a, b, abs(c).max()))
talleta(np.concatenate(y), 'harakka.mp3'); print('harakka', len(y), 'kpl')
