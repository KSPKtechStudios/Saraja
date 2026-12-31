"""Kameran liike, askeleet, valojen välkyntä ja hahmon ajoitus. Ei riipu Blenderistä,
joten ääni- ja VHS-vaihe käyttävät samoja aikoja."""
import numpy as np
from scipy.interpolate import PchipInterpolator

FPS = 25
CELLAR_LEN = 9.4                 # s
NC = int(CELLAR_LEN * FPS)       # ruudut 0..NC-1 kellari, siitä eteenpäin takahuoneet
BACK_LEN = 65.0
NB = int(BACK_LEN * FPS)
NTOT = NC + NB

CY = -100.0                      # kellarin siirto y-suunnassa

# t, x, y, z, yaw, pitch, roll, vaakakuvakulma, käden tärinä
CELLAR = [
    (0.0,  0.10, -7.3, 1.58,   3,  -3,  0, 64, 1),
    (1.2,  0.10, -7.2, 1.58,  -4,  -4,  1, 64, 1),
    (3.4,  0.05, -4.6, 1.58,  24,  -6, -1, 64, 1),
    (4.6,  0.00, -3.3, 1.58,  30,  -9, -2, 64, 1),
    (5.8,  0.00, -2.0, 1.58, -24,  -5,  2, 64, 1),
    (7.0,  0.00, -0.7, 1.58,   2,  -2,  0, 64, 1),
    (7.9,  0.00,  0.4, 1.58,   0,  -6,  0, 64, 1.2),
    (8.25, 0.02,  0.8, 1.50,  -3, -24,  6, 64, 2),
    (8.6,  0.05,  1.0, 0.95, -10, -50, 22, 66, 3),
    (8.85, 0.08,  1.1, 0.10, -16, -58, 38, 68, 3),
    (9.4,  0.10,  1.2, -3.2, -30, -40, 75, 70, 3),
]
BACK = [
    (0.0,  -0.5, -1.6, 2.30,  40, -50,  10, 66, 2),
    (0.36, -0.5, -1.5, 0.16,  -8, -12,  62, 66, 3),
    (0.55, -0.5, -1.45,0.30, -16,   4,  74, 66, 2),
    (0.75, -0.5, -1.4, 0.13, -20,   5,  80, 66, .6),
    (1.1,  -0.5, -1.4, 0.13, -21,   5,  81, 66, 0),
    (4.2,  -0.5, -1.4, 0.13, -21,   5,  81, 66, 0),
    (4.8,  -0.5, -1.4, 0.22, -18,  -4,  66, 66, 1.5),
    (5.8,  -0.4, -1.4, 0.95,   8, -22,  12, 66, 2),
    (6.8,  -0.3, -1.4, 1.56,  28,  -2,  -3, 66, 1.5),
    (8.3,  -0.3, -1.3, 1.58,  88,   1,   0, 66, 1.2),
    (9.0,  -0.3, -1.3, 1.58,  92,   3,   1, 66, 1.2),
    (10.6, -0.2, -1.2, 1.58, -36,  -2,  -1, 66, 1.2),
    (11.3, -0.1, -1.0, 1.58, -30,  -3,   0, 66, 1.1),
    (14.2,  1.75, 3.6, 1.58,  -4,  -3,   0, 66, 1),
    (16.4,  1.85, 7.4, 1.58,   8,   2,   1, 66, 1),
    (17.6,  1.80, 8.2, 1.58,  -8,  17,   0, 66, 1),
    (18.6,  1.65, 8.4, 1.58,  30,   2,   0, 66, 1),
    (22.4, -0.7, 11.6, 1.56,  58, -12,   0, 66, 1),
    (23.6, -0.9, 11.8, 1.55,  62, -17,   0, 62, 1),
    (25.0, -0.9, 11.8, 1.55,  66, -13,   0, 40, 1),
    (26.0, -0.9, 11.8, 1.55,  74,   3,   0, 38, 1),
    (27.2, -0.9, 11.8, 1.55,  75,   3,   0, 40, 1),
    (27.65,-0.9, 11.8, 1.55, -74,  -2,   5, 62, 2.4),
    (28.5, -0.8, 11.9, 1.57, -66,  -1,   0, 66, 1.6),
    (31.5,  4.3, 15.0, 1.58, -66,  -2,   0, 66, 1),
    (34.2,  9.9, 17.15,1.58, -86,  -1,   0, 66, 1),
    (35.2, 11.0, 17.2, 1.57, -90,   0,   0, 66, 1),
    (36.2, 11.2, 17.2, 1.57, -90,   0,   0, 60, 1),
    (38.4, 11.2, 17.2, 1.57, -88.6, 1.0, 0, 18, 1),
    (43.0, 11.2, 17.2, 1.57, -88.9, 1.0, 0, 18, 1.2),
    (43.9, 11.0, 17.2, 1.55, -90,   0,   0, 46, 2),
    (44.7, 10.7, 17.1, 1.52, -92,  -1,  -3, 66, 2.5),
    (45.4,  9.4, 16.6, 1.50, -235, -8, -10, 68, 3),
    (46.8,  4.6, 13.6, 1.52, -238, -6,   5, 68, 2.6),
    (48.6, -2.2, 10.7, 1.52, -262, -5,  -4, 68, 2.6),
    (50.1, -8.4, 9.95, 1.52, -270, -5,   4, 68, 2.6),
    (51.3, -13.3, 9.7, 1.52, -262, -8,   8, 68, 2.8),
    (51.8, -14.6, 8.2, 1.52, -190, -8,  12, 68, 2.8),
    (52.9, -14.75, 4.2, 1.52, -178, -4, -3, 68, 2.6),
    (53.45,-14.75, 2.0, 1.50, -20, -3, -12, 68, 2.8),
    (54.1, -14.70, 0.2, 1.50, -8,  -2,  -8, 68, 2.6),
    (54.6, -14.70,-1.6, 1.50, -168, -6,   4, 68, 2.8),
    (55.3, -14.70,-4.2, 1.42, -176, -18, 12, 68, 3),
    (55.65,-14.75,-5.0, 0.55, -120, -30,-30, 68, 3),
    (55.85,-14.80,-5.2, 0.12, -60, -4, -60, 68, 3),
    (56.05,-14.82,-5.3, 0.22, -20,  8, -84, 68, 2),
    (56.35,-14.84,-5.35,0.115,-3.5, 9.0, -78, 68, .5),
    (56.8, -14.84,-5.35,0.115,-3.0, 9.5, -77, 68, 0),
    (65.0, -14.84,-5.35,0.115,-3.0, 9.5, -77, 68, 0),
]


def _smooth_noise(n, f, seed):
    """Kaistarajattu kohina, jonka hajonta on 1 (f = rajataajuus Hz)."""
    r = np.random.default_rng(seed)
    F = np.fft.rfft(r.standard_normal(n)); k = np.fft.rfftfreq(n, 1 / FPS)
    x = np.fft.irfft(F * np.exp(-(k / f) ** 2), n)
    return x / x.std()


def _track(keys, n, seed):
    k = np.array(keys, float); t = np.arange(n) / FPS
    v = PchipInterpolator(k[:, 0], k[:, 1:], axis=0)(np.clip(t, 0, k[-1, 0]))
    pos, ang, fov, sh = v[:, :3].copy(), v[:, 3:6].copy(), v[:, 6], v[:, 7]
    speed = np.hypot(np.gradient(pos[:, 0], t), np.gradient(pos[:, 1], t))
    run = np.clip((speed - 2.2) / 1.6, 0, 1)
    up = np.clip((pos[:, 2] - 1.25) / .2, 0, 1)
    walking = np.clip(speed / .7, 0, 1) * up
    stride = .70 + .45 * run
    ph = np.cumsum(speed / stride) / FPS            # 1 = yksi askel
    # askelten nyökyntä: pysty kerran per askel, sivulle kerran per kaksi
    amp = (0.020 + 0.040 * run) * walking
    pos[:, 2] += amp * (np.abs(np.sin(np.pi * ph)) * 2 - 1.2)
    side = (0.018 + .02 * run) * walking * np.sin(np.pi * ph)
    yaw = np.radians(ang[:, 0])
    pos[:, 0] += side * np.cos(yaw); pos[:, 1] += side * np.sin(yaw)
    ang[:, 1] += walking * (0.5 + 2.1 * run) * np.sin(2 * np.pi * ph + .6)
    ang[:, 2] += walking * (0.6 + 2.2 * run) * np.sin(np.pi * ph + .3)
    # käsivara; zoomatessa tärinä näkyy enemmän, joten vaimenna hieman
    z = np.clip(fov / 66, .42, 1)
    for i, (a, b) in enumerate([(1.0, .16), (.8, .16), (.7, .1)]):
        ang[:, i] += sh * z * (a * _smooth_noise(n, .55, seed + i) + b * _smooth_noise(n, 4.5, seed + 9 + i))
    for i in range(3):
        pos[:, i] += np.minimum(sh, 1.5) * .007 * _smooth_noise(n, .8, seed + 20 + i)
    steps = [(i / FPS, float(run[i])) for i in range(1, n)
             if np.floor(ph[i]) > np.floor(ph[i - 1]) and walking[i] > .35]
    return pos, ang, fov, steps


def camera():
    a = _track(CELLAR, NC, 100); b = _track(BACK, NB, 200)
    a[0][:, 1] += CY
    return a, b


# --- valot -----------------------------------------------------------------
DEATH0, DEATH_DT = 41.9, .30            # käytävän C valot sammuvat päästä alkaen
BLACK = [(58.4, 59.3), (60.5, 61.3), (62.3, 63.2)]   # loppukohtauksen pimennykset


def flick(t, a, b, seed):
    """Loisteputken syttymisvälke välillä a..b."""
    if t < a or t >= b:
        return None
    return 1.0 if np.sin(seed * 7.1 + int(t * FPS) * 12.9898) * 43758.5453 % 1 > .5 else .12


def lamp_level(x, y, t, idx):
    """Yksittäisen kattovalaisimen kirkkaus takahuoneiden ajassa t."""
    # käytävä C: kuolee päästä kohti kuvaajaa
    if 11.5 < x < 31 and 15.9 < y < 18.6 and t > DEATH0:
        k = DEATH0 + (30.0 - x) / 2.4 * DEATH_DT
        f = flick(t, k - .08, k + .08, idx)
        if f is not None:
            return f
        if t >= k:
            return 0.0
    # pako: hallin valot välkkyvät
    if -8 < x < 11 and 5 < y < 22 and 45 < t < 51:
        return 1.0 if np.sin(idx * 3.3 + int(t * 12.5) * 78.233) * 43758.5 % 1 > .28 else .25
    # käytävä D: loppukohtaus
    if x < -13 and y < 11.5:
        if 52.6 < t < 55:
            return 1.0 if np.sin(idx * 5.3 + int(t * 12.5) * 37.7) * 43758.5 % 1 > .3 else .3
        for a, b in BLACK:
            if a <= t < b:
                return 0.0
            f = flick(t, a - .2, a, idx) or flick(t, b, b + .16, idx)
            if f is not None:
                return f
        if t >= 63.2:                          # lähivalot jäävät hämäriksi -> vastavalo
            return .07 if y < 1.0 else 1.0
    # yksi rikkinäinen putki aloitushuoneen ovella
    if abs(x - 1.8) < 1.3 and 1.0 < y < 4.6:
        return 1.0 if np.sin(int(t * FPS) * 12.9898 + 3) * 43758.5453 % 1 > .22 else .35
    return 1.0


# --- lisäotokset (oma pohjapiirros ja .blend), renderruudut NTOT:sta eteenpäin ---
EX1 = [
    (0.0, -1.0, -12.6, 1.20, -30, -30, 10, 66, 2),
    (1.0, -1.0, -12.5, 1.55, -14,  -4, -2, 66, 1.4),
    (2.2, -1.0, -11.6, 1.58,  12,  -3,  0, 66, 1),
    (5.2, -0.6,  -6.2, 1.58,   4,  -2,  0, 66, 1),
    (6.9, -0.5,  -3.0, 1.58, -26,   0,  0, 66, 1),
    (9.2, -0.2,   0.6, 1.58,  34,  -1,  1, 66, 1),
    (11.5, -0.5,  4.1, 1.58, -12,  -2,  0, 66, 1),
    (13.6, -0.6,  7.2, 1.58,   0,  -4,  0, 66, 1),
    (15.4, -0.5,  9.5, 1.57,   2,  -8,  0, 66, 1),
    (16.9, -0.5,  9.7, 1.57,  27, -10,  0, 66, 1.1),
    (18.6, -0.5,  9.7, 1.57, -25,  -9,  0, 64, 1.1),
    (20.2, -0.5,  9.7, 1.57,  -3,  -4,  0, 38, 1.1),
    (21.2, -0.5,  9.7, 1.57,   3,  16,  0, 36, 1.2),
    (22.6, -0.5,  9.7, 1.57,   4,  18,  0, 36, 1.2),
]
EX2 = [
    (0.0,  10.2, 1.5, 1.57, -84,  -9,  0, 66, 1.3),
    (1.0,  10.5, 1.5, 1.57, -90,  -2,  0, 66, 1.1),
    (4.2,  13.8, 1.5, 1.57, -86,  -2,  0, 66, 1.1),
    (5.7,  13.9, 1.5, 1.57, -50,  -3,  1, 66, 1.1),
    (7.7,  13.9, 1.5, 1.57, -128, -3, -1, 66, 1.1),
    (8.9,  13.9, 1.5, 1.57, -93,  -1,  0, 66, 1.1),
    (9.3,  13.8, 1.5, 1.55, -88,   0,  2, 64, 1.8),
    (10.5, 13.8, 1.5, 1.56, -90,  -1,  0, 36, 1.2),
    (11.3, 13.8, 1.5, 1.56, -90,  -1,  0, 34, 1.2),
    (11.8, 13.75,1.5, 1.54, -91,  -1,  2, 34, 2.2),
    (13.4, 13.7, 1.5, 1.55, -90,  -1,  0, 38, 1.8),
    (14.3, 13.2, 1.5, 1.54, -91,  -3,  0, 62, 2),
    (14.9, 12.6, 1.5, 1.52, -200, -8, -8, 66, 3),
    (15.5, 10.8, 1.5, 1.52, -266, -6,  5, 68, 2.7),
    (17.6,  3.6, 1.5, 1.52, -272, -8, -5, 68, 2.7),
]
N1, N2 = round(22.4 * FPS), round(17.4 * FPS)
NX = N1 + N2
CROSS = 11.05                                            # olento vilahtaa oviaukon ohi


def camera_extra():
    return _track(EX1, N1, 300), _track(EX2, N2, 400)


def lamp_extra(x, y, i, idx):
    """i = ruutu lisäotosten alusta."""
    if 9.3 < x < 22.6 and -4.3 < y < 7.4:                # pimeä huone, yksi kituva putki
        if not (abs(x - 17.7) < .5 and abs(y - 1.2) < .5): return 0.0
        t = (i - N1) / FPS
        if t < 0: return .5
        if t > 9.15: return 0.0
        q = np.sin(int(t * 12.5) * 78.233 + 1) * 43758.5453 % 1
        return .55 if q > (.35 if t < 7.8 else .7) else .05
    if i < N1 and 7.5 < y < 18 and np.sin(int(i / 3) * 12.9898 + idx) * 43758.5 % 1 > .96: return .5
    return 1.0


if __name__ == '__main__':
    a, b = camera()
    print(NTOT, 'ruutua;', len(a[3]), '+', len(b[3]), 'askelta')
