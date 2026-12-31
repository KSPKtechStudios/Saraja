"""Leikkauslista: valmiin videon aika <-> renderöidyt ruudut."""
from timeline import FPS, NC, NB, NTOT, N1, N2
PRE = 3.2; GAP = 1.2; CUT = 64.72; POST = 3.4
SPLIT = 18.4                                                # takahuoneiden aika, jossa nauha katkeaa lisäotoksiin
X1, X2 = N1 - 2, N2 - 2                                     # viimeiset ruudut sumenevat leikkaukseen -> pois
P0 = round(PRE * FPS); N_CELL = NC - 1
B0 = P0 + N_CELL + round(GAP * FPS); N_SPLIT = round(SPLIT * FPS); N_BACK = round(CUT * FPS)
S0 = B0 + N_SPLIT; S1 = S0 + X1; S2 = S1 + X2               # lisäotosten rajat
E0 = B0 + N_BACK + X1 + X2; TOTAL = E0 + round(POST * FPS)


def source(n):
    """videoruutu -> (osa, aika osassa, renderöity ruutu)"""
    if n < P0: return 'pre', n / FPS, None
    if n < P0 + N_CELL: return 'cellar', (n - P0) / FPS, n - P0
    if n < B0: return 'gap', (n - P0 - N_CELL) / FPS, None
    if n < S0: return 'back', (n - B0) / FPS, NC + n - B0
    if n < S1: return 'ex1', (n - S0) / FPS, NTOT + n - S0
    if n < S2: return 'ex2', (n - S1) / FPS, NTOT + N1 + n - S1
    if n < E0: return 'back', (n - B0 - X1 - X2) / FPS, NC + n - B0 - X1 - X2
    return 'post', (n - E0) / FPS, None


# ääni syntetisoidaan ensin ilman lisäotoksia ja leikataan sitten auki kohdasta T_SPLIT
T_CELL, T_GAP, T_BACK = P0 / FPS, (P0 + N_CELL) / FPS, B0 / FPS
T_END = (B0 + N_BACK) / FPS; T_BASE = T_END + POST; T_SPLIT = S0 / FPS; T_X1, T_X2 = X1 / FPS, X2 / FPS; T_TOTAL = TOTAL / FPS
