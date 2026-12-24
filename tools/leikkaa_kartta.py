# Leikkaa käyttäjän antamista paperiäänistä kartan avaus- ja sulkemisäänet:
#   python3 tools/leikkaa_kartta.py <crumping-paper.mp3> <creasing-paper.mp3>
# kartta.wav: AUKI-lista (viisi avausta, AVAUS s kukin) ja heti perään KIINNI-lista (kolme sulkemista, SULKU s kukin).
# Taitos (creasing) on päällä ja rapina (crumping) hiljaa alla. Voimakkuus seuraa kartan animaatiota (map.js unroll):
# avatessa paperi liikkuu nopeimmin heti alussa ja hidastuu, sulkiessa se kiihtyy keskelle.
import subprocess, sys, wave
import numpy as np
SR, AVAUS, SULKU, TASO = 32000, 0.95, 0.45, 0.075
# (taitoksen alku, rapinan alku, rapinan määrä) sekunteina lähteissä
AUKI = [(2.30, 1.25, 0.5), (2.47, 3.35, 0.45), (2.99, 4.95, 0.5), (4.49, 0.55, 0.6), (5.27, 2.65, 0.6)]
KIINNI = [(3.00, 5.60, 0.6), (4.30, 4.00, 0.6), (2.02, 2.10, 0.6)]
def lue(f, af): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', af, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
rms = lambda x: np.sqrt((x ** 2).mean() + 1e-12)
def pala(a, alku, kesto, verho):
    n = int(kesto * SR); k = int(alku * SR); x = np.zeros(n, np.float32); s = a[k:k + n]; x[:len(s)] = s; return x * verho
def tasaa(x):   # kovimmat naksahdukset pehmeiksi ja sama kuultava voimakkuus joka versioon (voimakkain 0,2 s)
    for _ in range(3):
        w = int(0.2 * SR); x = x * TASO / max(rms(x[i:i + w]) for i in range(0, max(1, len(x) - w), w // 8)); x = 0.34 * np.tanh(x / 0.34)
    return x
def avaus(t, r, m):
    u = np.arange(int(AVAUS * SR)) / SR; v = np.minimum(1, u / 0.035) * (0.1 + 0.9 * np.maximum(0, 1 - u / 0.8) ** 1.6) * np.clip((AVAUS - u) / 0.3, 0, 1)
    a = pala(taitos, t, AVAUS, v); b = pala(rapina, r, AVAUS, v); return tasaa(a / rms(a) + m * b / rms(b))
def sulku(t, r, m):
    u = np.arange(int(SULKU * SR)) / SR; v = np.clip(u / 0.27, 0, 1) ** 1.3 * np.clip((SULKU - u) / 0.17, 0, 1) ** 1.5
    a = pala(taitos, t, SULKU, v); b = pala(rapina, r, SULKU, v); return tasaa(a / rms(a) + m * b / rms(b)) * 0.8
rapina = lue(sys.argv[1], 'highpass=f=260,lowpass=f=5200,treble=g=-4:f=3500')
taitos = lue(sys.argv[2], 'afftdn=nr=14:nf=-48,highpass=f=170,lowpass=f=8500,treble=g=-4:f=5000')
x = np.concatenate([avaus(*q) for q in AUKI] + [sulku(*q) for q in KIINNI]); print('kesto', len(x) / SR, 'huippu', np.abs(x).max())
with wave.open('assets/audio/kartta.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
