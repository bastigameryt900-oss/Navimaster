"""Traza el logo de Cristal Group: de la imagen original a curvas exactas.

    python logo.py original/logo-cristal-group.webp salida/

Deja logo.svg (con los mismos degradados), formas.json (cada pieza en decímetros, para el patio en 3D) y logo-plano.png
(la imagen que se proyecta sobre el patio cuando se ve desde arriba).
"""

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage
from skimage.measure import find_contours

K = 10  # Cuánto se agranda antes de trazar.
origen, sale = Path(sys.argv[1]), Path(sys.argv[2])
im = Image.open(origen).convert("RGBA")
W, H = im.size
a = ndimage.gaussian_filter(np.asarray(im.getchannel("A").resize((W * K, H * K), Image.BICUBIC), np.float32) / 255, 0.42 * K)  # Sin los dientes de los píxeles.
rgb = np.asarray(im.convert("RGB"), np.float32)
alfa = np.asarray(im.getchannel("A"), np.float32) / 255
marca, n = ndimage.label(a > 0.5)
pesos = ndimage.sum(a > 0.5, marca, range(1, n + 1))
piezas = [i + 1 for i in np.argsort(-pesos) if pesos[i] > (1.2 * K) ** 2]


def nombre(cx, cy, c):
    """Qué pieza es, por su color y dónde cae."""
    r, g, b = c
    if g > r * 1.25 and g > b * 1.25:
        return "hoja"
    if r > 180 and b < 90:
        return "taller"
    if max(c) < 80 and 90 < cx < 150:
        return "ventana"
    if b > r * 1.4:
        return "agua" if cy < 105 else "techo"
    return "entrada"


def bezier(b, u):
    u = np.asarray(u)[:, None]
    return (1 - u) ** 3 * b[0] + 3 * (1 - u) ** 2 * u * b[1] + 3 * (1 - u) * u * u * b[2] + u**3 * b[3]


def ajustar(p, t0, t1, error):
    """Las curvas de Bézier que siguen los puntos `p` sin alejarse más que `error` (Schneider). Las tangentes de las puntas quedan fijas."""
    largo = np.linalg.norm(p[-1] - p[0])
    if len(p) < 4:
        return [np.array([p[0], p[0] + t0 * largo / 3, p[-1] + t1 * largo / 3, p[-1]])]
    u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    u /= u[-1]
    for _ in range(24):
        b1, b2 = 3 * (1 - u) ** 2 * u, 3 * (1 - u) * u * u
        A0, A1 = b1[:, None] * t0, b2[:, None] * t1
        resto = p - ((1 - u) ** 3 + b1)[:, None] * p[0] - (b2 + u**3)[:, None] * p[-1]
        M = np.array([[(A0 * A0).sum(), (A0 * A1).sum()], [(A0 * A1).sum(), (A1 * A1).sum()]])
        v = np.array([(A0 * resto).sum(), (A1 * resto).sum()])
        try:
            k0, k1 = np.linalg.solve(M, v)
        except np.linalg.LinAlgError:
            k0 = k1 = 0
        if k0 < largo * 1e-3 or k1 < largo * 1e-3:
            k0 = k1 = largo / 3
        b = np.array([p[0], p[0] + t0 * k0, p[-1] + t1 * k1, p[-1]])
        d = bezier(b, u) - p
        lejos = (d**2).sum(1)
        if lejos.max() < error**2:
            return [b]
        d1 = bezier_d(b, u)
        d2 = 6 * ((1 - u)[:, None] * (b[2] - 2 * b[1] + b[0]) + u[:, None] * (b[3] - 2 * b[2] + b[1]))
        den = (d1 * d1).sum(1) + (d * d2).sum(1)
        u = np.clip(u - np.where(np.abs(den) > 1e-9, (d * d1).sum(1) / np.where(np.abs(den) > 1e-9, den, 1), 0), 0, 1)
        u = np.maximum.accumulate(u)
    i = int(np.clip(lejos.argmax(), 2, len(p) - 3))
    q = max(1, min(6, i, len(p) - 1 - i))
    medio = p[i - q] - p[i + q]
    medio = medio / (np.linalg.norm(medio) + 1e-9)
    return ajustar(p[: i + 1], t0, medio, error) + ajustar(p[i:], -medio, t1, error)


def bezier_d(b, u):
    u = np.asarray(u)[:, None]
    return 3 * ((1 - u) ** 2 * (b[1] - b[0]) + 2 * (1 - u) * u * (b[2] - b[1]) + u * u * (b[3] - b[2]))


def curvas(mascara, error=0.16):
    """Las curvas de una pieza, en píxeles del logo original: lista de lazos, cada uno con su inicio y sus tramos."""
    lazos = []
    campo = np.pad(np.where(ndimage.binary_dilation(mascara, iterations=K), a, 0), K)
    for c in find_contours(campo, 0.5):
        p = (c[:-1, ::-1] - K + 0.5) / K
        x, y = p.T
        if abs((x * np.roll(y, -1) - np.roll(x, -1) * y).sum()) / 2 < 3:
            continue
        # A puntos parejos, cada cuarto de píxel.
        q = np.r_[p, p[:1]]
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
        m = int(s[-1] / 0.25)
        p = np.c_[np.interp(np.arange(m) * s[-1] / m, s, q[:, 0]), np.interp(np.arange(m) * s[-1] / m, s, q[:, 1])]
        # Esquinas: donde la dirección cambia de golpe, mirando casi dos píxeles a cada lado.
        r = 7
        va, vb = p - np.roll(p, r, 0), np.roll(p, -r, 0) - p
        giro = np.abs(np.angle((vb[:, 0] + 1j * vb[:, 1]) / (va[:, 0] + 1j * va[:, 1])))
        picos = [i for i in range(m) if giro[i] > np.radians(34) and giro[i] == giro[(i + np.arange(-9, 10)) % m].max()]
        # El borde de los píxeles las redondea: se prolongan sus dos lados hasta que se cruzan.
        deja, punta = np.ones(m, bool), {}
        for i in picos:
            lados = []
            for s_ in (-1, 1):
                g = p[(i + s_ * np.arange(6, 17)) % m]
                c0, v0 = g.mean(0), np.linalg.svd(g - g.mean(0))[2][0]
                lados.append((c0, v0))
            (c1, v1), (c2, v2) = lados
            x_ = c1 + v1 * np.linalg.solve(np.c_[v1, -v2], c2 - c1)[0]
            if np.linalg.norm(x_ - p[i]) < 3.2:
                deja[(i + np.arange(-6, 7)) % m] = False
                punta[i] = x_
        deja &= (p[:, 1] < H - 1.6) | np.isin(np.arange(m), list(punta))  # Abajo la imagen original viene cortada al ras.
        nuevos, otros = [], []
        for i in range(m):
            if i in punta:
                otros.append(len(nuevos))
                nuevos.append(punta[i])
            elif deja[i]:
                if i in picos:
                    otros.append(len(nuevos))
                nuevos.append(p[i])
        p, picos = np.array(nuevos), otros or [0]
        m, sin_esquinas = len(p), not otros
        tramos, ini = [], p[picos[0]]
        for i, j in zip(picos, picos[1:] + [picos[0] + m]):
            g = p[np.arange(i, j + 1) % m]
            k = min(3, len(g) - 1)
            t0, t1 = g[k] - g[0], g[-1 - k] - g[-1]
            if sin_esquinas:  # Una vuelta sin esquinas: que empalme suave.
                t0 = p[(i + 3) % m] - p[(i - 3) % m]
                t1 = -t0
            lado, hacia = g - g[0], (g[-1] - g[0]) / (np.linalg.norm(g[-1] - g[0]) + 1e-9)
            recta = np.abs(lado[:, 0] * hacia[1] - lado[:, 1] * hacia[0]).max()
            if recta < error * 0.9:
                tramos.append(("L", tuple(g[-1]), tuple(g[-1])))
            else:
                tramos += [("C", tuple(b[1]), tuple(b[2]), tuple(b[3])) for b in ajustar(g, t0 / np.linalg.norm(t0), t1 / np.linalg.norm(t1), error)]
        lazos.append((tuple(ini), tramos))
    return sorted(lazos, key=lambda l: -len(puntos(*l)))


def camino(lazos):
    f = lambda q: f"{q[0]:.2f} {q[1]:.2f}"  # noqa: E731
    return "".join(f"M{f(ini)}" + "".join(t[0] + (f(t[2]) if t[0] == "L" else " ".join(f(q) for q in t[1:])) for t in tramos) + "Z" for ini, tramos in lazos)


def puntos(ini, tramos, paso=0.8):
    """La curva en puntos parejos, para levantarla en 3D."""
    sal, antes = [ini], ini
    for t in tramos:
        if t[0] == "L":
            sal.append(t[2])
        else:
            b0, b1, b2, b3 = (np.array(q) for q in (antes, *t[1:]))
            m = max(2, int(np.ceil((np.linalg.norm(b1 - b0) + np.linalg.norm(b2 - b1) + np.linalg.norm(b3 - b2)) / paso)))
            for k in range(1, m + 1):
                u = k / m
                sal.append(tuple((1 - u) ** 3 * b0 + 3 * (1 - u) ** 2 * u * b1 + 3 * (1 - u) * u * u * b2 + u**3 * b3))
        antes = t[-1]
    return sal


def degradado(mascara_chica):
    """El plano de color que mejor calza con la pieza, dicho como un degradado de dos puntas."""
    y, x = np.nonzero(mascara_chica)
    c = rgb[y, x]
    M = np.c_[x, y, np.ones(len(x))]
    sol, *_ = np.linalg.lstsq(M, c, rcond=None)
    d = sol[:2] @ np.ones(3)
    # La dirección en que más cambia el color.
    u, s, vt = np.linalg.svd(sol[:2])
    d = u[:, 0] * (1 if u[:, 0] @ sol[:2].sum(1) < 0 else -1)
    t = np.c_[x, y] @ d
    t0, t1 = np.percentile(t, 1), np.percentile(t, 99)
    medio = np.array([x.mean(), y.mean()])
    p0, p1 = medio + d * (t0 - medio @ d), medio + d * (t1 - medio @ d)
    paradas = []
    for k in range(5):  # El color real a lo largo de esa dirección.
        q = t0 + (t1 - t0) * k / 4
        cerca = np.abs(t - q) < max(1.5, (t1 - t0) * 0.07)
        paradas.append((k / 4, c[cerca].mean(0) if cerca.any() else c.mean(0)))
    return p0, p1, paradas


hexa = lambda c: "#" + "".join(f"{int(round(min(255, max(0, v)))):02x}" for v in c)  # noqa: E731
defs, trazos, formas = [], [], {}
for i, k in enumerate(piezas):
    m = marca == k
    chica = (np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((W, H), Image.BOX)) > 250) & (alfa > 0.98)
    if chica.sum() < 4:
        continue
    y, x = np.nonzero(chica)
    que = nombre(x.mean(), y.mean(), rgb[chica].mean(0))
    lazos = curvas(m)
    p0, p1, paradas = degradado(chica)
    defs.append(f'<linearGradient id="g{i}" gradientUnits="userSpaceOnUse" x1="{p0[0]:.1f}" y1="{p0[1]:.1f}" x2="{p1[0]:.1f}" y2="{p1[1]:.1f}">' + "".join(f'<stop offset="{t:.2f}" stop-color="{hexa(c)}"/>' for t, c in paradas) + "</linearGradient>")
    trazos.append(f'<path class="{que}" fill="url(#g{i})" d="{camino(lazos)}"/>')
    formas.setdefault(que, []).append([[[round((px - W / 2) / 10, 3), round((H / 2 - py) / 10, 3)] for px, py in puntos(*l)] for l in lazos])
    print(que, chica.sum(), "px,", sum(len(l[1]) for l in lazos), "tramos,", [hexa(c) for _, c in paradas])
sale.mkdir(parents=True, exist_ok=True)
(sale / "logo.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}"><defs>{"".join(defs)}</defs>{"".join(trazos)}</svg>\n')
(sale / "formas.json").write_text(json.dumps({"ancho": W / 10, "alto": H / 10, "piezas": formas}))
