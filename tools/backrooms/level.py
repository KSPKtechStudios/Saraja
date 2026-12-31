"""Pohjapiirros 0,3 m ruudukkona -> seinä-, palkki- ja jalkalistageometria."""
import numpy as np

C = 0.3
X0, Y0, X1, Y1 = -33.0, -18.0, 36.0, 33.0
H = 2.76
LINT = 2.12
NX, NY = round((X1 - X0) / C), round((Y1 - Y0) / C)


class Level:
    def __init__(s, seed=3):
        s.occ = np.zeros((NX, NY), bool)      # umpiseinä
        s.lin = np.zeros((NX, NY), bool)      # oviaukon ylitys
        s.dead = []
        r = np.random.default_rng(seed)
        # satunnainen täyte: 3,6 m ruudukko, seinänpätkiä ja pilareita
        for i in range(int((X1 - X0) / 3.6) + 1):
            for j in range(int((Y1 - Y0) / 3.6) + 1):
                x, y = X0 + i * 3.6, Y0 + j * 3.6
                k = r.random()
                if k < .34: s.wall(x, y, x + 3.6, y)
                elif k < .40: s.wall(x, y, x + 2.1, y)
                k = r.random()
                if k < .34: s.wall(x, y, x, y + 3.6)
                elif k < .40: s.wall(x, y, x, y + 2.1)
                if r.random() < .22: s.block(x - .3, y - .3, x + .6, y + .6)
        s.design()
        s.occ[0] = s.occ[-1] = True; s.occ[:, 0] = s.occ[:, -1] = True
        s.lin &= ~s.occ

    def ix(s, x0, y0, x1, y1):
        a = [round((x0 - X0) / C), round((y0 - Y0) / C), round((x1 - X0) / C), round((y1 - Y0) / C)]
        return slice(max(a[0], 0), max(a[2], 0)), slice(max(a[1], 0), max(a[3], 0))

    def block(s, x0, y0, x1, y1, v=True):
        s.occ[s.ix(x0, y0, x1, y1)] = v

    def wall(s, x0, y0, x1, y1):               # 0,3 m paksu, alkaa pisteestä
        s.block(min(x0, x1), min(y0, y1), max(x0, x1) + C, max(y0, y1) + C)

    def clear(s, x0, y0, x1, y1):
        s.block(x0, y0, x1, y1, False); s.lin[s.ix(x0, y0, x1, y1)] = False

    def door(s, x0, y0, x1, y1):               # aukko + palkki yläpuolelle
        s.clear(x0, y0, x1, y1); s.lin[s.ix(x0, y0, x1, y1)] = True

    def design(s):
        W, B, D, K = s.wall, s.block, s.door, s.clear
        # A: heräämishuone
        K(-5.4, -4.5, 5.7, 5.4)
        W(-5.4, -4.5, -5.4, 5.1); W(-5.4, -4.5, 5.4, -4.5); W(5.4, -4.5, 5.4, 5.1); W(-5.4, 5.1, 5.4, 5.1)
        D(.6, 5.1, 3.0, 5.4); K(5.4, -1.8, 5.7, 1.2); D(-5.4, -3.0, -5.1, -.6)
        W(-2.4, 2.1, -2.4, 5.1); B(3.0, -2.7, 3.9, -1.8); W(-5.1, 1.2, -3.6, 1.2)
        # B: halli
        K(-8.1, 5.4, 11.1, 22.2)
        W(-8.4, 5.1, -8.4, 22.2); W(-8.4, 22.2, 11.1, 22.2); W(11.1, 5.1, 11.1, 22.2); W(5.4, 5.1, 11.1, 5.1); W(-8.4, 5.1, -5.4, 5.1)
        for x, y in [(-1.8, 7.2), (4.8, 8.1), (8.4, 9.3), (-5.1, 7.5), (1.8, 17.1), (6.0, 19.2), (-1.8, 18.0), (4.2, 11.1), (8.4, 13.2)]:
            B(x, y, x + .9, y + .9)
        W(-5.4, 11.4, -5.4, 15.9); W(-5.4, 15.9, -3.6, 15.9)
        W(-3.6, 19.8, 1.2, 19.8); W(7.2, 6.6, 7.2, 8.1)
        D(-3.0, 22.2, -.6, 22.5); K(4.2, 22.2, 7.2, 22.5); D(11.1, 7.5, 11.4, 9.6)
        # C: pitkä käytävä itään
        K(11.4, 16.2, 31.5, 18.3); D(11.1, 16.2, 11.4, 18.3)
        W(11.1, 15.9, 31.5, 15.9); W(11.1, 18.3, 31.5, 18.3)
        D(17.1, 18.3, 18.6, 18.6); K(17.1, 18.6, 18.6, 21.0)
        D(20.4, 15.9, 21.9, 16.2); K(20.4, 13.2, 21.9, 15.9)
        D(24.6, 18.3, 26.4, 18.6); K(23.4, 18.6, 27.6, 21.6)
        W(23.1, 18.3, 23.1, 21.6); W(27.6, 18.3, 27.6, 21.6); W(23.1, 21.6, 27.6, 21.6)
        W(31.5, 15.9, 31.5, 18.3); D(31.5, 16.8, 31.8, 17.7)
        # D: länsi- ja päätekäytävä
        K(-15.9, 8.7, -8.4, 11.1); W(-15.9, 11.1, -8.4, 11.1); W(-13.5, 8.4, -8.4, 8.4)
        D(-8.4, 8.7, -8.1, 11.1)
        K(-15.9, -8.4, -13.5, 11.1); W(-16.2, -8.4, -16.2, 11.1); W(-13.5, -8.4, -13.5, 8.4); W(-16.2, -8.7, -13.5, -8.7)
        D(-13.5, 4.2, -13.2, 5.7); K(-13.2, 3.6, -10.8, 6.0)
        D(-16.2, -1.2, -15.9, .3); K(-18.6, -1.8, -16.2, .9)

    # -- geometria: palauttaa listan nelikulmioita (4x3) ja uv:t metreinä
    @staticmethod
    def runs(line):
        d = np.diff(np.concatenate([[0], line.astype(int), [0]]))
        return zip(np.nonzero(d == 1)[0], np.nonzero(d == -1)[0])

    def faces(s, solid, z0, z1, skip=None):
        """(p0, p1, normaali) -juoksut kiinteän ja tyhjän rajalla."""
        out = []
        for ax in (0, 1):
            g = solid if ax == 0 else solid.T
            k = skip if (skip is None or ax == 0) else skip.T
            for i in range(1, g.shape[0]):
                for sgn, a, b in ((1, g[i - 1], g[i]), (-1, g[i], g[i - 1])):
                    m = a & ~b
                    if k is not None:
                        m &= ~(k[i] if sgn == 1 else k[i - 1])
                    for u0, u1 in s.runs(m):
                        if ax == 0:
                            x = X0 + i * C; p = [(x, Y0 + u0 * C), (x, Y0 + u1 * C)]; n = (sgn, 0)
                            if sgn == -1: p.reverse()
                        else:
                            y = Y0 + i * C; p = [(X0 + u0 * C, y), (X0 + u1 * C, y)]; n = (0, sgn)
                            if sgn == 1: p.reverse()
                        out.append((p[0], p[1], n))
        return out

    def free(s, x, y, r=0.0):
        a, b = s.ix(x - r, y - r, x + r + C * .5, y + r + C * .5)
        return not s.occ[a, b].any()


class Extra(Level):
    """Lisäotosten alue: lähtöhuone, pylväshalli, tuolihuone, pimeä huone ja sen takainen käytävä."""
    def __init__(s): super().__init__(seed=19)

    def design(s):
        W, B, D, K = s.wall, s.block, s.door, s.clear
        def room(x0, y0, x1, y1):
            K(x0, y0, x1, y1); W(x0 - C, y0 - C, x1, y0 - C); W(x0 - C, y1, x1, y1); W(x0 - C, y0 - C, x0 - C, y1); W(x1, y0 - C, x1, y1)
        room(22.8, -9.0, 26.4, 12.0); room(9.3, -4.2, 22.5, 7.2)
        room(-6.0, -14.1, 4.2, -4.5); room(-9.0, -4.2, 9.0, 8.1); room(-6.0, 8.4, 5.1, 17.4)
        K(-1.8, -4.5, .9, -4.2); D(-1.8, 8.1, .9, 8.4); K(9.0, .3, 9.3, 2.7); D(22.5, .3, 22.8, 2.7)
        K(4.2, -11.1, 4.5, -8.4); D(-6.3, -9.0, -6.0, -6.6); K(-9.3, 3.0, -9.0, 5.7); D(-6.3, 10.5, -6.0, 12.6)
        W(1.8, -9.0, 4.2, -9.0); B(-4.2, -9.9, -3.3, -9.0); W(-6.0, -12.3, -3.6, -12.3)
        for x in (-6.9, -4.5, -2.1, .9, 3.3, 5.7):
            for y in (-2.4, 0, 2.4, 4.8): B(x, y, x + .3, y + .3)
        B(12.0, 5.1, 12.9, 6.0); B(18.9, -2.4, 19.8, -1.5)


if __name__ == '__main__':
    import timeline as T
    X = Extra(); print('lisäotokset, liian lähellä:', [(k, round(i / 25, 1), *np.round(q, 1)) for k, c in enumerate(T.camera_extra()) for i, q in enumerate(c[0]) if not X.free(q[0], q[1], .25)][::8])
    L = Level(); p = T.camera()[1][0]
    bad = [(round(i / 25, 2), *np.round(q, 2)) for i, q in enumerate(p) if not L.free(q[0], q[1], .3)]
    print('liian lähellä seinää:', bad[::5])
    from PIL import Image
    im = np.stack([np.where(L.occ, 0, 255)] * 3, -1).astype(np.uint8); im[L.lin] = (150, 150, 255)
    for q in p:
        im[int((q[0] - X0) / C), int((q[1] - Y0) / C)] = (255, 0, 0)
    Image.fromarray(im.transpose(1, 0, 2)[::-1]).resize((NX * 5, NY * 5), 0).save('/tmp/claude-0/s/991865174122/scratchpad/map.png')
