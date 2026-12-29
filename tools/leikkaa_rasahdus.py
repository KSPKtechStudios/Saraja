# Yön rasahdukset ja lehtien kahina käyttäjän antamista äänistä:  python3 tools/leikkaa_rasahdus.py <leaves_rustling.mp3> <twig-92285.mp3> <twig-361993.mp3>
# rasahdus.mp3: oksan napsahdukset, JAKO s kukin. kahina.mp3: kaksi lehtien kahinaa, KJAKO s kukin. Voimakkuus tasataan, peli soittaa ne hiljaa.
import subprocess, sys, numpy as np
SR, JAKO, KJAKO = 32000, 0.8, 2.2
def lue(f, suod): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', suod, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
def tallenna(L, n, f):
    x = np.concatenate(L).astype(np.float32); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '64k', f], input=x.tobytes(), check=True); print(f, len(L), 'kpl', round(len(x) / SR, 2), 's')
def pala(a, alku, kesto, jako, nousu, lasku):
    x = a[int(alku * SR):int((alku + kesto) * SR)].copy(); n, m = int(nousu * SR), int(lasku * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 2; y = np.zeros(int(jako * SR)); y[:len(x)] = x; return y
N = []
for f in sys.argv[2:4]:
    a = lue(f, 'volume=-6dB,highpass=f=110,afftdn=nf=-52'); w = int(0.01 * SR); e = np.array([np.abs(a[i:i + w]).max() for i in range(0, len(a) - w, w)]); i = 0
    while i < len(e):
        if e[i] > 0.1:
            t = i * 0.01; y = pala(a, max(0, t - 0.012), min(0.7, len(a) / SR - t), JAKO, 0.004, 0.4); r = np.abs(y).max(); N.append((r, t, y)); i += 70
        else: i += 1
print([(round(t, 2), round(float(r), 2)) for r, t, _ in N])
# huippu tasataan, mutta terävin kärki pyöristetään, ettei napsahdus satu korvaan
tallenna([0.5 * np.tanh(y / r * 1.3) for r, _, y in N], len(N), 'assets/audio/rasahdus.mp3')
a = lue(sys.argv[1], 'highpass=f=120'); L = [pala(a, s, k, KJAKO, 0.15, 0.6) for s, k in ((0.5, 1.95), (3.45, 1.4))]
tallenna([y / np.abs(y).max() * 0.5 for y in L], 2, 'assets/audio/kahina.mp3')
