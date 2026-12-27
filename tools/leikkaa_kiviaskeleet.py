# Kivilattian askeleet käyttäjän nauhasta (ohje 548): python3 tools/leikkaa_kiviaskeleet.py <footsteps-on-hard-floor>
# askel_kivi.mp3: 9 askelta x 0,5 s. Kengän kopse pehmennetään, koska hahmo kulkee avojaloin tai nahkakengissä.
import sys
import numpy as np
from leikkaa_puu_uinti import lue, askel, mp3, SR
A = lue(sys.argv[1], 'highpass=f=70,treble=g=-9:f=2600,lowpass=f=7000')
L = [askel(A, t, -22, 0.34) for t in (0.26, 1.42, 3.24, 5.15, 6.39, 8.78, 10.04, 10.70, 11.32)]
for y in L:   # yksi osuma: huipun jälkeen mikään ei nouse uudestaan selvästi
    h = SR // 200; e = np.sqrt((y[:len(y) // h * h].reshape(-1, h) ** 2).mean(1)); k = e.argmax(); m = np.array([1.0] * len(e))
    for i in range(k + 6, len(e)):
        raja = max(e[k] * np.exp(-(i - k) / 9), 1e-5)
        if e[i] > raja: m[i] = raja / e[i]
    y *= np.interp(np.arange(len(y)), np.arange(len(e)) * h + h / 2, m); print('huippu %3d ms, jälkiosuma %.2f' % (k * 5, (e * m)[k + 10:].max() / e[k]))
mp3('askel_kivi.mp3', L)
