"""Leikkauslista: valmiin videon aika <-> renderöidyt ruudut."""
from timeline import FPS, NC, NB, CELLAR_LEN
PRE = 3.2; GAP = 1.2; CUT = 64.72; POST = 3.4
P0 = round(PRE * FPS); N_CELL = NC - 1                      # viimeinen kellariruutu sumenee leikkaukseen -> pois
B0 = P0 + N_CELL + round(GAP * FPS); N_BACK = round(CUT * FPS)
E0 = B0 + N_BACK; TOTAL = E0 + round(POST * FPS)


def source(n):
    """videoruutu -> ('pre'|'cellar'|'gap'|'back'|'post', aika osassa, renderöity ruutu)"""
    if n < P0: return 'pre', n / FPS, None
    if n < P0 + N_CELL: return 'cellar', (n - P0) / FPS, n - P0
    if n < B0: return 'gap', (n - P0 - N_CELL) / FPS, None
    if n < E0: return 'back', (n - B0) / FPS, NC + n - B0
    return 'post', (n - E0) / FPS, None


T_CELL, T_GAP, T_BACK, T_END, T_TOTAL = P0 / FPS, (P0 + N_CELL) / FPS, B0 / FPS, E0 / FPS, TOTAL / FPS
