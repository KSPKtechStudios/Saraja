# Hiiden rauhalliset murinat käyttäjän antamista äänistä:
#   python3 tools/leikkaa_hiisi.py <growl_1.mp3> <growl_2.mp3> <growl_4.mp3>
# hiisi_murina.mp3: kuusi murinaa, JAKO s kukin. 0-2 alkuperäiset siistittyinä, 3-5 niistä tehtyjä muunnelmia.
import subprocess, sys
import numpy as np
SR, JAKO, TASO = 32000, 3.0, 0.14
OSA = [(0.27, 2.86), (0.13, 2.58), (0.55, 2.74)]   # murinan alku ja loppu lähteessä (s)
def lue(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', 'highpass=f=45,afftdn=nr=10:nf=-55', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
def pala(x, r=1.0): return np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)   # r < 1: matalampi ja pidempi
def rajat(x, a, l):
    n, m = int(a * SR), int(l * SR); x = x.copy(); x[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2; x[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2; return x
def rms(x): w = int(0.25 * SR); return max(np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, max(1, len(x) - w), w // 4))
def tasa(x): return x * TASO / rms(x)
def paikka(osat):
    y = np.zeros(int(JAKO * SR))
    for t, x in osat: i = int(t * SR); x = x[:len(y) - i - int(0.06 * SR)]; y[i:i + len(x)] += rajat(x, 0.02, 0.08)
    return 0.8 * np.tanh(tasa(y) / 0.8)
def aalto(x, hz, k): t = np.arange(len(x)) / SR; return x * (1 - k + k * np.sin(np.pi * hz * t) ** 2)
g = [tasa(lue(f)[int(a * SR):int(b * SR)]) for f, (a, b) in zip(sys.argv[1:4], OSA)]
s = lambda x, a, b: x[int(a * SR):int(b * SR)]
ulos = [paikka([(0, rajat(x, 0.09, 0.45))]) for x in g] + [
    paikka([(0, rajat(pala(s(g[0], 0, 2.2), 0.82), 0.16, 0.7))]),                                                     # matala ja pitkä
    paikka([(0, rajat(pala(s(g[2], 0, 0.75), 1.06), 0.06, 0.3)), (0.95, rajat(pala(s(g[1], 0.5, 1.9), 0.93), 0.12, 0.6))]),   # lyhyt tuhahdus ja murina
    paikka([(0, rajat(aalto(pala(s(g[1], 0.3, 2.4), 0.88), 1.3, 0.75), 0.25, 0.6))]),                                 # laantuva ja nouseva, kuin hengitys
]
x = np.concatenate(ulos); print('kesto', len(x) / SR, 'huiput', [round(float(np.abs(u).max()), 2) for u in ulos], 'tasot', [round(float(rms(u)), 3) for u in ulos])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '72k', 'assets/audio/hiisi_murina.mp3'], input=x.astype('<f4').tobytes(), check=True)
