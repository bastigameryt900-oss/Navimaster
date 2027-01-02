"""El patio de Cristal Group: el logo visto desde arriba, levantado en 3D.

  python clientes/cristal/3d/patio.py --formas formas.json --salida <carpeta> --hace modelo|luz|foto [--luz dia|tarde|luces] [--talla 2048] [--muestras 128]

«modelo»  arma el patio, reparte su piel en una sola lámina y lo guarda: patio.bin (lo que usa la página) y patio.json
«luz»     calcula con Cycles cuánta luz le llega a cada punto: de día, en la tarde y con las luces encendidas
«foto»    una prueba rápida desde cualquier lado: --mira=x,y,z --desde=x,y,z [--sin techo,cubierta,dentro,plantas]

Medidas en metros. El norte es la punta de la gota; las formas salen del logo (guiones/logo.py), a un metro cada 10 píxeles.
"""

import argparse
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector
from shapely import affinity, constrained_delaunay_triangles
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

TAU, G = math.tau, math.radians
COLOR = {
    "blanco": "#f4f6f8", "muro": "#fbfbfa", "piedra": "#efe9dd", "canto": "#f7f6f2", "techo": "#0c4d9c", "vidrio": "#14294a", "marco": "#0e1f3a",
    "naranja": "#f4601c", "gris": "#666c71", "pasto": "#3f9a2a", "madera": "#c98f55", "acero": "#c9d0d8", "cielo": "#22a7ea", "azul": "#0b5fc8", "marino": "#06224a",
    "sol": "#ffc83d", "verde": "#12a15a", "goma": "#22262d", "pvc": "#eef1f4", "arena": "#d9c39a", "agua": "#9fe3f0", "coral": "#ff5d4f", "tierra": "#5a4330", "greda": "#c8683c", "luz": "#ffe6b0",
}
# Qué dibuja la página sobre cada superficie.
TIPO = {"liso": 0, "piedra": 1, "greda": 2, "adoquin": 3, "fondo": 4, "pasto": 5, "techo": 6, "madera": 7, "vidrio": 8, "metal": 9, "brillo": 10, "luz": 11, "grava": 12}
# Las piezas del logo: cada una se puede mover sola.
GRUPO = {"base": 0, "agua": 1, "hoja": 2, "taller": 3, "entrada": 4, "casa": 5}


def lineal(h):
    c = np.array([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


# ---------- el banco de trabajo ----------
COSAS = []  # Todo lo que se exporta: puntas (posición y normal de cada esquina), color, tipo, grupo y cosa.
_ahora = {"grupo": "base", "cosa": "", "grano": 1.0}  # `grano`: cuánta lámina merece, según lo cerca que se mira.


class Pieza:
    def __init__(self, p, n, color, tipo):
        self.p, self.n = np.asarray(p, float).reshape(-1, 3), np.asarray(n, float).reshape(-1, 3)  # De a tres: cada trío es un triángulo.
        self.color, self.tipo, self.grupo, self.cosa, self.grano = color, tipo, _ahora["grupo"], _ahora["cosa"], _ahora["grano"]

    def mover(self, m):
        r = np.array(m.to_3x3())
        self.p = self.p @ r.T + np.array(m.translation)
        n = self.n @ np.linalg.inv(r)
        self.n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def poner(p, n, color, tipo="liso"):
    COSAS.append(Pieza(p, n, color, tipo))
    return COSAS[-1]


def unidad(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def malla(v, f, color, tipo="liso", grados=40.0):
    """Una malla suelta: se suaviza entre caras vecinas que se doblan menos que `grados`."""
    v = np.array([tuple(map(float, x)) for x in v])
    _, uno, igual = np.unique(np.round(v, 5), axis=0, return_index=True, return_inverse=True)
    igual = igual.reshape(-1)
    tri, de = [], []
    for k, c in enumerate(f):
        for i in range(1, len(c) - 1):
            t = (c[0], c[i], c[i + 1])
            if len({igual[x] for x in t}) == 3:
                tri.append(t), de.append(k)
    tri = np.array(tri)
    a, b, c = v[tri[:, 0]], v[tri[:, 1]], v[tri[:, 2]]
    bruta = np.cross(b - a, c - a)
    vale = np.linalg.norm(bruta, axis=1) > 1e-9
    tri, bruta = tri[vale], bruta[vale]
    fn = unidad(bruta)
    vecinas = {}
    for k, t in enumerate(tri):
        for x in t:
            vecinas.setdefault(igual[x], []).append(k)
    corte, n = math.cos(G(grados)), np.zeros((len(tri), 3, 3))
    for k, t in enumerate(tri):
        for j, x in enumerate(t):
            q = np.array(vecinas[igual[x]])
            n[k, j] = bruta[q[fn[q] @ fn[k] > corte]].sum(0)
    return poner(v[tri], unidad(n), color, tipo)


def partes(p):
    return [q for q in (p.geoms if hasattr(p, "geoms") else [p]) if isinstance(q, Polygon) and q.area > 1e-4]


def triangulos(p):
    """El polígono en triángulos que giran hacia la izquierda."""
    sal = []
    for q in partes(p):
        for t in partes(constrained_delaunay_triangles(q)):
            c = np.array(t.exterior.coords)[:3]
            u, w = c[1] - c[0], c[2] - c[0]
            sal.append(c if u[0] * w[1] - u[1] * w[0] > 0 else c[::-1])
    return np.array(sal).reshape(-1, 3, 2)


def orillas(q):
    """Hacia dónde mira el borde en cada punta: las dos normales vecinas y, si no es una esquina, su promedio."""
    sal = {}
    for lazo in (q.exterior, *q.interiors):
        c = np.array(lazo.coords)[:-1]
        d = unidad(np.roll(c, -1, 0) - c)
        ne = np.c_[d[:, 1], -d[:, 0]]
        for i in range(len(c)):
            antes, ahora = ne[i - 1], ne[i]
            sal[clave(c[i])] = (antes, ahora, unidad(antes + ahora) if antes @ ahora > math.cos(G(36)) else None)
    return sal


def clave(c):
    return round(float(c[0]), 6), round(float(c[1]), 6)


def losa(p, z0, z1, color, tipo="liso", bisel=0.05, abajo=False, fino=0.012, pasos=1, oculto=None, oculto_abajo=None):
    """Una forma plana con grosor y el canto redondeado. `abajo`: también se redondea y se cierra por debajo.
    `oculto`: la parte de la tapa que otra pieza cubre y no hace falta dibujar."""
    sal = []
    for q in partes(p):
        q = orient(q.simplify(fino), 1.0)
        b = max(0.0, min(bisel, (z1 - z0) * (0.5 if abajo else 1.0) - 1e-4))
        b = b if b > 0.002 else 0.0
        P, N, borde = [], [], orillas(q)
        bajo, alto = z0 + (b if abajo else 0), z1 - b
        for lazo in (q.exterior, *q.interiors):  # Los costados.
            c = [tuple(x) for x in lazo.coords]
            for u, w in zip(c, c[1:]):
                e = borde[clave(u)][1]
                nu, nw = (borde[clave(x)][2] for x in (u, w))
                nu, nw = (*(e if nu is None else nu), 0), (*(e if nw is None else nw), 0)
                A, B, C, D = (*u, bajo), (*w, bajo), (*w, alto), (*u, alto)
                P += [A, B, C, A, C, D]
                N += [nu, nw, nw, nu, nw, nu]
        for za, s in ((alto, 1),) + (((bajo, -1),) if abajo else ()):
            capas = [(q, 0.0)]
            for k in range(1, pasos + 1) if b else ():
                g = math.pi / 2 * k / pasos
                capas.append((MultiPolygon([orient(r, 1.0) for r in partes(q.buffer(-b * (1 - math.cos(g)), join_style="mitre", mitre_limit=2.5))]), g))
            for (fuera, g0), (dentro, g1) in zip(capas, capas[1:]):
                en_dentro = {k: v for r in partes(dentro) for k, v in orillas(r).items()}
                en_fuera = {k: v for r in partes(fuera) for k, v in orillas(r).items()}
                for t in triangulos(fuera.difference(dentro)):
                    lado = [(en_dentro, g1) if clave(c) in en_dentro else (en_fuera, g0) for c in t]
                    pts = np.array([(*c, za + s * b * math.sin(g)) for c, (_, g) in zip(t, lado)])
                    h, nn = np.cross(pts[1] - pts[0], pts[2] - pts[0])[:2], []
                    for c, (m, g) in zip(t, lado):
                        v = m.get(clave(c))
                        e = (0, 0) if v is None else v[2] if v[2] is not None else max(v[:2], key=lambda w: float(w @ h))
                        nn.append((e[0] * math.cos(g), e[1] * math.cos(g), s * math.sin(g) if v is not None else s))
                    P += list(pts if s > 0 else pts[::-1])
                    N += nn if s > 0 else nn[::-1]
            quita = oculto if s > 0 else oculto_abajo
            for t in triangulos(capas[-1][0] if quita is None else capas[-1][0].difference(quita)):
                pts = np.c_[t, [za + s * b] * 3]
                P += list(pts if s > 0 else pts[::-1])
                N += [(0, 0, s)] * 3
        sal.append(poner(P, N, color, tipo))
    return sal


def tapa(p, z, color, tipo="liso", baja=None):
    """Una superficie sin grosor. `baja` puede dar la altura de cada punto."""
    t = triangulos(p).reshape(-1, 2)
    P = np.c_[t, [baja(x, y) for x, y in t] if baja else np.full(len(t), z)]
    if baja:
        e = 0.05
        N = unidad(np.array([(-(baja(x + e, y) - baja(x - e, y)) / (2 * e), -(baja(x, y + e) - baja(x, y - e)) / (2 * e), 1.0) for x, y in t]))
    else:
        N = np.tile((0.0, 0.0, 1.0), (len(t), 1))
    return [poner(P, N, color, tipo)]


def rect(w, h, r=0.0, cx=0.0, cy=0.0, giro=0.0, n=3):
    p = box(-w / 2 + r, -h / 2 + r, w / 2 - r, h / 2 - r)
    p = p.buffer(r, quad_segs=n) if r else p
    return affinity.translate(affinity.rotate(p, giro, origin=(0, 0)), cx, cy)


def bloque(w, d, h, pos, color, tipo="liso", r=0.04, giro=0.0, bisel=None, abajo=False):
    """Una caja parada en `pos` (el centro de su base)."""
    cerca = _ahora["grupo"] == "suelto"  # Lo que se ve de cerca lleva el canto más fino.
    return losa(rect(w, d, min(r, w / 2.1, d / 2.1), pos[0], pos[1], giro, 6 if cerca else 3), pos[2], pos[2] + h, color, tipo, min(r, h / 2.2) if bisel is None else bisel, abajo, pasos=4 if cerca else 1)


def mover(obs, pos=(0, 0, 0), giro=(0, 0, 0), talla=1.0):
    m = Matrix.Translation(pos) @ Euler(giro).to_matrix().to_4x4() @ Matrix.Scale(talla, 4)
    for o in obs:
        o.mover(m)
    return obs


def tubo(pts, r, color, tipo="brillo", codo=0.0, lados=8, punta=True):
    """Un caño que sigue los puntos, con los codos redondos."""
    pts = [Vector(p) for p in pts]
    if codo:
        sal = [pts[0]]
        for a, b, c in zip(pts, pts[1:], pts[2:]):
            u, v = (a - b).normalized(), (c - b).normalized()
            k = min(codo, (a - b).length * 0.49, (c - b).length * 0.49)
            p0, p2 = b + u * k, b + v * k
            sal += [p0 * (1 - t) ** 2 + b * 2 * t * (1 - t) + p2 * t * t for t in (0, 0.25, 0.5, 0.75, 1)]
        pts = sal + [pts[-1]]
    v, f, n0 = [], [], None
    for i, p in enumerate(pts):
        d = ((pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)])).normalized()
        if n0 is None:
            n0 = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.95 else Vector((1, 0, 0))).normalized()
        n0 = (n0 - d * n0.dot(d)).normalized()
        b = d.cross(n0)
        for k in range(lados):
            a = TAU * k / lados
            v.append(p + (n0 * math.cos(a) + b * math.sin(a)) * r)
    for i in range(len(pts) - 1):
        for k in range(lados):
            a, b = i * lados + k, i * lados + (k + 1) % lados
            f.append((a, b, b + lados, a + lados))
    if punta:
        f += [tuple(range(lados))[::-1], tuple(range((len(pts) - 1) * lados, len(pts) * lados))]
    return [malla(v, f, color, tipo, 62)]


def torno(perfil, color, tipo="liso", lados=24, pos=(0, 0, 0), suave=40):
    """Un perfil (radio, altura), de abajo hacia arriba por fuera, que da la vuelta completa."""
    v, f, n = [], [], len(perfil)
    for k in range(lados):
        a = TAU * k / lados
        v += [(r * math.cos(a) + pos[0], r * math.sin(a) + pos[1], z + pos[2]) for r, z in perfil]
    for k in range(lados):
        for i in range(n - 1):
            a, b = k * n + i, ((k + 1) % lados) * n + i
            f.append((a, b, b + 1, a + 1))
    return [malla(v, f, color, tipo, max(suave, 361 / lados))]


def pelota(r, pos, color, tipo="liso", lados=20):
    return torno([(0, -r)] + [(r * math.cos(a), r * math.sin(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, lados // 2 + 1)[1:-1]] + [(0, r)], color, tipo, lados, pos, 80)


class cosa:
    """Lo que se arma adentro crece junto y se puede mover como una sola cosa."""

    def __init__(self, nombre, grupo="base"):
        self.va = {"cosa": nombre, "grupo": grupo}

    def __enter__(self):
        self.antes, self.desde = dict(_ahora), len(COSAS)
        _ahora.update(self.va)
        _ahora["grano"] = 0.62 if self.va["grupo"] == "suelto" or self.va["cosa"] == "dentro" else 1.0
        return self

    def __exit__(self, *_):
        _ahora.update(self.antes)

    @property
    def obs(self):
        return COSAS[self.desde :]


# ---------- el patio ----------
def leer(ruta):
    d = json.load(open(ruta))["piezas"]
    p = {k: [Polygon(l[0], l[1:]).buffer(0) for l in v] for k, v in d.items()}
    return {**{k: v[0] for k, v in p.items() if k != "ventana"}, "ventana": p["ventana"]}


NIVEL = 0.06  # Donde queda el agua con la piscina llena.
HONDO = (-1.15, -2.35)  # El fondo, del lado de la ola y en la punta.
GRADAS = ((6.35, 6.25), ((4.3, -1.02), (3.25, -0.68), (2.2, -0.34)))  # La escala romana, como la de la piscina de las fotos.


def fondo(x, y):
    t = min(1.0, max(0.0, (y - 5.0) / 8.0))
    return HONDO[0] + (HONDO[1] - HONDO[0]) * t * t * (3 - 2 * t)


PLANTAS = [  # Las dibuja la página; aquí solo dan sombra.
    {"que": "palma", "x": -9.85, "y": -1.9, "alto": 6.6, "r": 2.7},
    {"que": "palto", "x": -10.1, "y": -8.4, "alto": 3.9, "r": 2.15},
    {"que": "limon", "x": -5.6, "y": -13.35, "alto": 2.7, "r": 1.25},
    {"que": "arbusto", "x": -6.9, "y": -3.35, "alto": 0.3, "r": 0.86},
    {"que": "arbusto", "x": -5.2, "y": -4.75, "alto": 0.3, "r": 0.72},
    {"que": "arbusto", "x": -3.05, "y": -8.75, "alto": 0.3, "r": 0.78},
    {"que": "cipres", "x": -11.15, "y": -5.0, "alto": 3.6, "r": 0.52},
]


def patio(P):
    todo = unary_union([P[k] for k in ("agua", "techo", "hoja", "taller", "entrada")])
    gota = Polygon(todo.buffer(4.6, quad_segs=24).buffer(-3.95, quad_segs=24).exterior)  # El borde completo, sin las ranuras.
    agua, ola = P["agua"], borde_ola(P["agua"])

    # La base blanca: un zócalo con forma de gota y, encima, el cuerpo. El lado de la piscina queda abierto: ahí va el vidrio.
    _ahora["grupo"] = "base"
    _ahora["grano"] = 0.5
    sur = Polygon([(-16, 1.99), *ola, (16, 8.4), (16, -20), (-16, -20)]).buffer(0)
    cuerpo = max(partes(gota.intersection(sur).difference(agua.buffer(0.02))), key=lambda q: q.area)
    losa(gota.buffer(0.1), -3.35, -2.62, COLOR["blanco"], bisel=0.16, abajo=True, oculto=gota.buffer(-0.4), oculto_abajo=gota.buffer(-0.3))
    losa(cuerpo, -2.9, 0.0, COLOR["blanco"], bisel=0.1, oculto=cuerpo.buffer(-0.3))
    _ahora["grano"] = 1.0
    # La vereda de piedra clara: lo que en el logo es blanco.
    vereda = cuerpo.buffer(-0.24)
    for k in ("hoja", "taller", "entrada"):
        vereda = vereda.difference(P[k].buffer(0.13))
    tapa(vereda, 0.006, COLOR["piedra"], "piedra")
    canto = agua.buffer(0.42, quad_segs=8).difference(agua).intersection(cuerpo.buffer(0.05))
    losa(canto, -0.1, 0.12, COLOR["canto"], "liso", 0.045)

    # La piscina: fondo en pendiente, muro de la ola y escala romana. Afuera, el cuerpo blanco sube hasta el fondo.
    _ahora["grupo"] = "agua"
    (centro, peldanos), por_fuera = GRADAS, agua.buffer(0.14, quad_segs=12)
    piso = agua.buffer(-0.01).difference(Point(*centro).buffer(peldanos[0][0] - 0.05, 48))
    tapa(rejilla(piso, 0.9), 0, COLOR["agua"], "fondo", fondo)
    pared(agua, fondo, 0.1, COLOR["agua"], "fondo")
    for (r, z), (menor, _), abajo in zip(peldanos, (*peldanos[1:], (0, 0)), (HONDO[1] - 0.02, *(z - 0.1 for _, z in peldanos))):
        losa(agua.buffer(-0.012).intersection(Point(*centro).buffer(r, 48)), abajo, z, COLOR["agua"], "fondo", 0.05, oculto=Point(*centro).buffer(menor - 0.06, 48) if menor else None)
    torno([(0.22, 0.0), (0.22, 0.045), (0.14, 0.06), (0, 0.06)], COLOR["pvc"], "brillo", 18, (-0.6, 11.6, fondo(-0.6, 11.6)))
    falda = por_fuera.difference(agua).difference(cuerpo.buffer(0.001))
    tapa(rejilla(falda, 0.9), 0, COLOR["canto"], "liso", lambda x, y: fondo(x, y) - 0.012)
    _ahora["grano"] = 0.5
    c = np.array(orient(por_fuera.simplify(0.01)).exterior.coords)[:-1]
    fuera = [not cuerpo.buffer(0.05).contains(Point(*x)) for x in c]
    v = [q for x, y in c for q in ((x, y, -2.9), (x, y, fondo(x, y) - 0.012))]
    malla(v, [(2 * i, 2 * j, 2 * j + 1, 2 * i + 1) for i in range(len(c)) for j in [(i + 1) % len(c)] if fuera[i] or fuera[j]], COLOR["blanco"], "liso", 36)
    _ahora["grano"] = 1.0
    # Las luces de la piscina, en el muro de la ola.
    largo = np.r_[0, np.cumsum(np.hypot(*np.diff(np.array(ola), axis=0).T))]
    for s in (0.24, 0.43, 0.62, 0.8):
        k = int(np.searchsorted(largo, s * largo[-1]))
        d = unidad(np.array(ola[k + 1]) - np.array(ola[k - 1]))
        q = torno([(0.19, 0.0), (0.19, 0.04), (0.14, 0.06), (0, 0.06)], COLOR["luz"], "luz", 18)
        mover(q, (*ola[k], -0.62), Vector((-d[1], d[0], 0)).to_track_quat("Z", "Y").to_euler())

    # Las piezas de color, cada una con su solera blanca.
    for k, color, tipo, alto in (("hoja", "pasto", "pasto", 0.10), ("taller", "naranja", "greda", 0.07), ("entrada", "gris", "adoquin", 0.05)):
        _ahora["grupo"] = k
        losa(P[k], -0.05, alto, COLOR[color], tipo, 0.0)
        losa(P[k].buffer(0.13, quad_segs=6).difference(P[k].buffer(0.003)), -0.05, alto + 0.045, COLOR["canto"], "liso", 0.025)
    _ahora["grupo"] = "hoja"
    interior = Polygon(hueco_hoja(P["hoja"])).buffer(0)
    tapa(interior.buffer(-0.02).difference(P["hoja"].buffer(0.12)), 0.014, COLOR["canto"], "grava")

    casa(P)
    cosas(P)
    return {"agua": [[round(float(x), 3) for x in q] for q in agua.simplify(0.012).exterior.coords[:-1]], "ola": [[round(float(x), 3) for x in q] for q in LineString(ola).simplify(0.012).coords], "gota": [[round(float(x), 2) for x in q] for q in gota.simplify(0.03).exterior.coords[:-1]]}


def borde_ola(agua):
    """El tramo del borde del agua que da a la ola, de izquierda a derecha."""
    c = np.array(agua.exterior.coords[:-1])
    i0 = np.hypot(c[:, 0] + 10.31, c[:, 1] - 1.99).argmin()
    i1 = np.hypot(c[:, 0] - 6.28, c[:, 1] - 8.4).argmin()
    a = [c[(i0 + k) % len(c)] for k in range((i1 - i0) % len(c) + 1)]
    b = [c[(i0 - k) % len(c)] for k in range((i0 - i1) % len(c) + 1)]
    lado = min((a, b), key=lambda q: np.mean([p[1] for p in q]))
    return [tuple(p) for p in lado]


def hueco_hoja(hoja):
    """El contorno de la hojita blanca de adentro, cerrado donde toca el resto."""
    c = np.array(hoja.exterior.coords[:-1])
    busca = lambda x, y: int(np.hypot(c[:, 0] - x, c[:, 1] - y).argmin())  # noqa: E731
    a, b = busca(-4.08, -11.3), busca(-2.35, -13.07)
    va = [c[k % len(c)] for k in range(a, a + (b - a) % len(c) + 1)]
    vb = [c[k % len(c)] for k in range(b, b + (a - b) % len(c) + 1)]
    cual = min((va, vb), key=lambda q: abs(Polygon(q).area))
    return cual


def rejilla(p, paso):
    """El mismo polígono cortado en cuadros, para que pueda curvarse."""
    x0, y0, x1, y1 = p.bounds
    trozos = [p.intersection(box(x, y, x + paso, y + paso)) for x in np.arange(x0, x1, paso) for y in np.arange(y0, y1, paso)]
    return MultiPolygon([q for t in trozos for q in partes(t)])


def pared(p, abajo, arriba, color, tipo):
    """El muro de la piscina del lado de la ola, mirando hacia el agua (al norte)."""
    c = borde_ola(p)
    v = [q for x, y in c for q in ((x, y, abajo(x, y) - 0.05), (x, y, (abajo(x, y) + arriba) / 2), (x, y, arriba))]
    f = [(i * 3 + 3 + k, i * 3 + k, i * 3 + 1 + k, i * 3 + 4 + k) for i in range(len(c) - 1) for k in (0, 1)]
    o = malla(v, f, color, tipo, 30)
    if o.n[:, 1].mean() < 0:
        o.p, o.n = o.p.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3), -o.n.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3)


def casa(P):
    _ahora["grupo"] = "casa"
    techo = P["techo"]
    apice, izq, der = (-0.06, 4.16), (-6.87, -1.83), (6.17, -1.34)
    en = lambda q, x: q[1] + (apice[1] - q[1]) * (x - q[0]) / (apice[0] - q[0])  # noqa: E731
    x0, x1, y0, alto = -2.9, 3.9, -5.7, 2.95
    planta = Polygon([(x0, y0), (x1, y0), (x1, en(der, x1) + 0.3), (apice[0], apice[1] + 0.34), (x0, en(izq, x0) + 0.3)])
    hueco = planta.buffer(-0.17, join_style="mitre")
    losa(planta.difference(hueco), 0.0, alto, COLOR["muro"], "liso", 0.02)
    for x, y in ((-9.05, 1.05), (-6.72, -1.12), (-4.1, 3.05), (1.1, 5.35), (6.7, 5.55), (7.28, 1.9), (5.95, -0.55)):
        tubo([(x, y, 0), (x, y, alto + 0.02)], 0.075, COLOR["muro"], "liso", lados=12, punta=False)
        torno([(0.16, 0.0), (0.16, 0.05), (0.1, 0.07)], COLOR["acero"], "metal", 14, (x, y, 0.006))
    with cosa("cubierta", "casa"):
        losa(planta.difference(techo.buffer(-0.04)), alto + 0.005, alto + 0.24, COLOR["muro"], "liso", 0.045)
        # La ventana del logo, acostada: un tragaluz de cuatro vidrios.
        marco = unary_union(P["ventana"]).envelope.buffer(0.14, join_style="mitre")
        losa(marco, alto + 0.23, alto + 0.33, COLOR["muro"], "liso", 0.03)
        for v in P["ventana"]:
            losa(v, alto + 0.3, alto + 0.37, COLOR["vidrio"], "vidrio", 0.02)
    with cosa("techo", "casa"):  # El techo del logo, con su borde de ola hacia la piscina. Por debajo, madera.
        losa(techo.buffer(-0.02), alto + 0.07, alto + 0.45, COLOR["techo"], "techo", 0.11, True, pasos=2, oculto_abajo=techo.buffer(-0.25))
        losa(techo.buffer(-0.2), alto + 0.01, alto + 0.08, COLOR["madera"], "madera", 0.0, True, oculto=techo)
    # Ventanales hacia la piscina, bajo el techo.
    ventanal((x0, en(izq, x0) + 0.3), (apice[0], apice[1] + 0.34), 0.05, 2.45, 3, 0.24)
    ventanal((apice[0], apice[1] + 0.34), (x1, en(der, x1) + 0.3), 0.05, 2.45, 4, 0.24)
    # La fachada de la calle: la ventana del logo, ahora de pie, y la puerta.
    losa_v((-1.11, y0 - 0.008, 1.37), 2.22, 2.22, 0, COLOR["canto"], 0.05)
    for i in (0, 1):
        for j in (0, 1):
            losa_v((-1.62 + i * 1.02, y0 - 0.03, 0.86 + j * 1.02), 0.9, 0.9, 0, COLOR["vidrio"], 0.05, "vidrio")
    losa_v((1.95, y0 - 0.02, 1.12), 1.12, 2.2, 0, COLOR["naranja"], 0.06)
    pelota(0.05, (2.34, y0 - 0.1, 1.1), COLOR["acero"], "metal", 10)
    bloque(1.7, 0.7, 0.1, (1.95, y0 - 0.38, 0), COLOR["canto"], "liso", 0.03)
    bloque(1.7, 0.72, 0.07, (1.95, y0 - 0.34, 2.42), COLOR["techo"], "techo", 0.03, abajo=True)
    ventanal((x0, y0 + 0.9), (x0, y0 + 3.6), 0.9, 2.3, 2, 0.1)
    ventanal((x1, -1.2), (x1, y0 + 1.4), 0.9, 2.3, 2, 0.1)
    with cosa("dentro", "casa"):
        adentro(planta, hueco, alto)


def adentro(planta, hueco, alto):
    """Lo que aparece cuando se levanta el techo."""
    losa(planta.buffer(-0.16, join_style="mitre").difference(planta.buffer(-0.182, join_style="mitre")), 0.02, alto - 0.03, COLOR["muro"], "liso", 0.0)
    tapa(hueco, 0.05, COLOR["madera"], "madera")
    for w, d, x, y in ((3.3, 0.12, -1.08, -2.3), (0.12, 2.1, 0.57, -4.48), (1.5, 0.12, 2.98, -2.3)):
        bloque(w, d, 2.6, (x, y, 0.05), COLOR["muro"], "liso", 0.02)
    # El dormitorio.
    bloque(1.75, 2.1, 0.26, (-1.25, -4.25, 0.05), COLOR["madera"], "madera", 0.05)
    bloque(1.68, 2.02, 0.24, (-1.25, -4.25, 0.3), COLOR["blanco"], "liso", 0.1)
    bloque(1.74, 1.3, 0.09, (-1.25, -3.88, 0.5), COLOR["azul"], "liso", 0.045)
    for x in (-1.66, -0.84):
        bloque(0.66, 0.4, 0.15, (x, -4.98, 0.53), COLOR["blanco"], "liso", 0.07)
    bloque(1.9, 0.1, 1.0, (-1.25, -5.38, 0.05), COLOR["cielo"], "liso", 0.04)
    for x in (-2.42, -0.08):
        bloque(0.42, 0.42, 0.45, (x, -5.15, 0.05), COLOR["madera"], "madera", 0.04)
        torno([(0.1, 0.0), (0.03, 0.02), (0.03, 0.2), (0.14, 0.22), (0.09, 0.42), (0, 0.42)], COLOR["luz"], "luz", 16, (x, -5.15, 0.5))
    # El living.
    bloque(2.9, 2.1, 0.03, (-0.15, 0.35, 0.05), COLOR["sol"], "liso", 0.015)
    bloque(2.5, 0.86, 0.36, (-0.3, -0.72, 0.1), COLOR["naranja"], "liso", 0.1)
    bloque(2.5, 0.26, 0.8, (-0.3, -1.16, 0.1), COLOR["naranja"], "liso", 0.1)
    for x in (-1.46, 0.86):
        bloque(0.26, 0.9, 0.58, (x, -0.74, 0.1), COLOR["naranja"], "liso", 0.1)
    for x in (-0.87, 0.27):
        bloque(1.06, 0.66, 0.16, (x, -0.66, 0.44), COLOR["naranja"], "liso", 0.07)
    for x, col in ((-1.1, "blanco"), (0.5, "marino")):
        mover(bloque(0.42, 0.14, 0.4, (0, 0, 0), COLOR[col], "liso", 0.06, abajo=True), (x, -0.92, 0.58), (G(-18), 0, G(8)))
    torno([(0.5, 0.36), (0.52, 0.38), (0.5, 0.41), (0, 0.41)], COLOR["madera"], "madera", 28, (-0.15, 0.62, 0.05))
    torno([(0.2, 0.0), (0.05, 0.03), (0.05, 0.37)], COLOR["marino"], "brillo", 16, (-0.15, 0.62, 0.05))
    # La cocina, con su lavaplatos.
    bloque(0.66, 2.6, 0.86, (3.38, -3.85, 0.05), COLOR["marino"], "liso", 0.03)
    bloque(0.7, 2.66, 0.06, (3.37, -3.85, 0.91), COLOR["canto"], "brillo", 0.025)
    bloque(0.42, 0.62, 0.02, (3.36, -3.6, 0.965), COLOR["acero"], "metal", 0.05)
    tubo([(3.6, -3.6, 0.95), (3.6, -3.6, 1.35), (3.38, -3.6, 1.38), (3.38, -3.6, 1.24)], 0.028, COLOR["acero"], "metal", 0.1, 8)
    bloque(0.5, 0.56, 0.02, (3.36, -4.6, 0.965), COLOR["goma"], "brillo", 0.03)
    for dx in (-0.12, 0.12):
        for dy in (-0.14, 0.14):
            torno([(0.09, 0), (0.09, 0.015), (0, 0.016)], COLOR["acero"], "metal", 12, (3.36 + dx, -4.6 + dy, 0.985))
    bloque(0.7, 0.7, 1.9, (3.36, -1.85, 0.05), COLOR["acero"], "metal", 0.05)
    # Una planta junto al ventanal.
    torno([(0.2, 0.0), (0.27, 0.42), (0.27, 0.48), (0.22, 0.48), (0.21, 0.4), (0, 0.4)], COLOR["blanco"], "liso", 20, (2.95, 0.55, 0.05))


def losa_v(pos, w, h, giro, color, grueso=0.05, tipo="liso"):
    """Un panel de pie: `pos` es su centro y `giro`, hacia dónde mira (0 es el sur)."""
    return mover(mover(losa(rect(w, h, 0.02, n=1), -grueso / 2, grueso / 2, color, tipo, min(0.015, grueso / 3), True), giro=(math.pi / 2, 0, 0)), pos, (0, 0, giro))


def ventanal(a, b, z0, z1, n, margen=0.2):
    """Vidrios entre dos puntos de un muro, hacia el lado izquierdo de la línea a→b."""
    a, b = Vector((*a, 0)), Vector((*b, 0))
    d = (b - a).normalized()
    fuera = Vector((-d.y, d.x, 0))
    largo = (b - a).length - 2 * margen
    giro = math.atan2(fuera.y, fuera.x) + math.pi / 2
    w, m = largo / n, a + d * (margen + largo / 2)
    losa_v((m.x + fuera.x * 0.012, m.y + fuera.y * 0.012, (z0 + z1) / 2), largo + 0.1, z1 - z0 + 0.1, giro, COLOR["marco"], 0.05)
    for i in range(n):
        p = a + d * (margen + w * (i + 0.5)) + fuera * 0.04
        losa_v((p.x, p.y, (z0 + z1) / 2), w - 0.07, z1 - z0 - 0.04, giro, COLOR["vidrio"], 0.04, "vidrio")


# ---------- lo que hay en el patio ----------
CAMIONETA = (0.75, -12.1, 0.05, 63.0)
LETRERO = (-1.35, -7.75, 1.95, 0.86)


def cosas(P):
    # La sala de filtrado: bomba, filtro de arena, válvulas y cañerías hasta la piscina.
    fx, fy, z = 9.55, -0.55, 0.07
    with cosa("filtro", "taller"):  # El casco se abre para mostrar la arena de adentro.
        torno([(0.44, 0.0), (0.46, 0.06), (0.46, 0.12), (0.36, 0.2)], COLOR["goma"], "liso", 32, (fx, fy, z))
        torno([(0.34, 0.16)] + [(0.66 * math.cos(a), 0.86 + 0.72 * math.sin(a)) for a in np.linspace(-1.05, 1.28, 13)] + [(0.18, 1.6), (0.18, 1.72), (0, 1.72)], COLOR["cielo"], "brillo", 40, (fx, fy, z), 50)
        torno([(0.655, 0.81), (0.69, 0.85), (0.69, 0.93), (0.655, 0.97)], COLOR["blanco"], "liso", 40, (fx, fy, z))
    with cosa("arena", "taller"):
        torno([(0, 0.22), (0.36, 0.22)] + [(0.61 * math.cos(a), 0.86 + 0.67 * math.sin(a)) for a in np.linspace(-0.9, 0.16, 7)] + [(0.3, 1.0), (0, 1.03)], COLOR["arena"], "grava", 32, (fx, fy, z))
        tubo([(fx, fy, z + 0.9), (fx, fy, z + 1.66)], 0.06, COLOR["pvc"], "brillo", lados=14)
        torno([(0.06, 1.24), (0.2, 1.3), (0.2, 1.33), (0.06, 1.36)], COLOR["pvc"], "brillo", 20, (fx, fy, z))
    with cosa("filtro-tapa", "taller"):
        torno([(0.24, 1.71), (0.25, 1.76), (0.25, 1.88), (0.2, 1.92), (0, 1.92)], COLOR["marino"], "brillo", 28, (fx, fy, z))
        tubo([(fx, fy, z + 1.9), (fx, fy, z + 2.02), (fx + 0.34, fy - 0.1, z + 2.1)], 0.045, COLOR["coral"], "brillo", 0.05)
    with cosa("bomba", "taller"):
        bx, by = 8.25, 0.62
        bloque(0.95, 0.42, 0.1, (bx, by, z), COLOR["goma"], "liso", 0.04, 35)
        u, c = Vector((math.cos(G(35)), math.sin(G(35)), 0)), Vector((bx, by, z + 0.36))
        tubo([c - u * 0.42, c + u * 0.1], 0.2, COLOR["marino"], "brillo", lados=18)
        tubo([c + u * 0.1, c + u * 0.34], 0.25, COLOR["goma"], "brillo", lados=18)
        for k in range(5):
            tubo([c - u * (0.36 - 0.1 * k), c - u * (0.325 - 0.1 * k)], 0.225, COLOR["marino"], "brillo", lados=18)
        torno([(0.17, 0), (0.17, 0.3), (0.2, 0.32), (0.2, 0.37), (0, 0.39)], COLOR["pvc"], "brillo", 20, (bx + u.x * 0.3, by + u.y * 0.3, z + 0.42))
    with cosa("canerias", "taller"):
        tubo([(6.3, 8.35, 0.2), (7.15, 8.0, 0.2), (8.0, 3.9, 0.2), (8.55, 1.3, 0.2), (8.5, 0.95, 0.42)], 0.075, COLOR["pvc"], "brillo", 0.3, 12)
        tubo([(6.18, 8.75, 0.2), (7.5, 8.2, 0.2), (8.34, 3.95, 0.2), (9.0, 1.15, 0.2), (9.0, 0.35, 0.2), (fx - 0.1, fy + 0.52, 0.5)], 0.075, COLOR["pvc"], "brillo", 0.3, 12)
        tubo([(8.5, 0.72, 1.0), (8.5, 0.72, 1.5), (fx - 0.25, fy + 0.15, 1.5)], 0.075, COLOR["pvc"], "brillo", 0.18, 12)
        for x, y in ((7.9, 4.38), (8.23, 4.44)):
            tubo([(x - 0.02, y + 0.1, 0.2), (x + 0.02, y - 0.1, 0.2)], 0.12, COLOR["marino"], "brillo", lados=14)
        for x0_, y0_, x1_, y1_ in ((7.62, 5.75, 7.7, 5.35), (8.05, 5.4, 8.13, 5.0)):
            tubo([(x0_, y0_, 0.2), (x1_, y1_, 0.2)], 0.11, COLOR["marino"], "brillo", lados=14)
    for i, (x, y) in enumerate(((7.66, 5.55), (8.09, 5.2))):
        with cosa(f"llave-de-paso-{i}", "taller"):
            tubo([(x, y, 0.28), (x, y, 0.42)], 0.035, COLOR["coral"], "brillo")
            bloque(0.42, 0.1, 0.05, (x, y, 0.42), COLOR["coral"], "brillo", 0.03, 12, abajo=True)
    with cosa("sacos", "taller"):  # Arena de cuarzo.
        for x, y, zz, g in ((10.75, -1.45, 0.07, -70), (10.72, -1.5, 0.26, -64), (10.62, -2.15, 0.07, -38)):
            bloque(0.66, 0.42, 0.19, (x, y, zz), COLOR["arena"], "liso", 0.085, g, abajo=True)
            bloque(0.34, 0.24, 0.012, (x, y, zz + 0.185), COLOR["azul"], "liso", 0.02, g)

    # Mantención: la llave del logo, escalera, tarros de pintura y caja de herramientas.
    with cosa("llave", "taller"):
        losa(llave_blanca(P).buffer(-0.19), 0.02, 0.2, "#eef2f6", "metal", 0.055, True)
    with cosa("escalera", "taller") as c:
        for s in (-1, 1):
            tubo([(0.28 * s, -0.5, 0), (0.17 * s, 0, 1.9)], 0.035, COLOR["sol"], "brillo", lados=8)
            tubo([(0.28 * s, 0.5, 0), (0.17 * s, 0, 1.9)], 0.035, COLOR["sol"], "brillo", lados=8)
        for k in range(5):
            q = (k + 0.7) / 5.6
            w = 0.28 - 0.11 * q
            tubo([(-w, -0.5 * (1 - q), 1.9 * q), (w, -0.5 * (1 - q), 1.9 * q)], 0.03, COLOR["acero"], "metal", lados=8)
        bloque(0.46, 0.2, 0.05, (0, 0, 1.88), COLOR["sol"], "brillo", 0.03, abajo=True)
        mover(c.obs, (10.85, -4.3, 0.07), (0, 0, G(-72)))
    with cosa("tarros", "taller"):
        for x, y, col, r in ((10.3, -6.75, "cielo", 0.2), (9.85, -7.15, "azul", 0.2), (10.28, -7.3, "blanco", 0.17)):
            torno([(r, 0), (r, 0.03), (r * 0.985, 0.05), (r * 0.985, r * 1.9), (r * 1.04, r * 1.95), (r * 1.04, r * 2.06), (r * 0.9, r * 2.06), (r * 0.88, r * 1.9)], COLOR["acero"], "metal", 24, (x, y, 0.07))
            torno([(r * 0.985, r * 0.35), (r * 1.01, r * 0.36), (r * 1.01, r * 1.6), (r * 0.985, r * 1.61)], COLOR[col], "brillo", 24, (x, y, 0.07))
            torno([(r * 0.89, r * 1.915), (0, r * 1.915)], COLOR[col], "brillo", 24, (x, y, 0.07))
    with cosa("caja", "taller"):
        p, u = Vector((9.55, -8.15, 0)), Vector((math.cos(G(-20)), math.sin(G(-20)), 0))
        bloque(0.62, 0.3, 0.26, (p.x, p.y, 0.07), COLOR["azul"], "brillo", 0.04, -20)
        bloque(0.66, 0.34, 0.09, (p.x, p.y, 0.33), COLOR["marino"], "brillo", 0.04, -20)
        tubo([p + u * s + Vector((0, 0, h)) for s, h in ((-0.18, 0.42), (-0.18, 0.54), (0.18, 0.54), (0.18, 0.42))], 0.025, COLOR["sol"], "brillo", 0.05)

    # Hogar: la terraza bajo el techo, maceteros, el letrero y el vehículo del equipo.
    for i, (x, y, g) in enumerate(((-7.5, 1.55, 24), (-5.85, 2.55, 33))):
        with cosa(f"reposera-{i}", "casa") as c:
            reposera()
            mover(c.obs, (x, y, 0.006), (0, 0, G(g)))
    with cosa("mesa", "casa"):
        mx, my = 4.55, 3.35
        torno([(0, 0.70), (0.72, 0.70), (0.74, 0.73), (0.72, 0.76), (0, 0.76)], COLOR["madera"], "madera", 36, (mx, my, 0))
        torno([(0.3, 0.006), (0.3, 0.03), (0.06, 0.06), (0.05, 0.7)], COLOR["marino"], "brillo", 20, (mx, my, 0))
        for k in range(3):
            q = TAU * k / 3 + 0.5
            x, y = mx + 1.12 * math.cos(q), my + 1.12 * math.sin(q)
            torno([(0, 0.42), (0.25, 0.42), (0.27, 0.45), (0.25, 0.49), (0, 0.5)], COLOR["blanco"], "liso", 24, (x, y, 0))
            torno([(0.2, 0.006), (0.14, 0.2), (0.16, 0.42)], COLOR["sol"], "brillo", 18, (x, y, 0))
    for i, (x, y, r, h) in enumerate(MACETEROS):
        with cosa(f"macetero-{i}", "casa"):
            torno([(r * 0.72, 0.01), (r * 0.78, 0.04), (r, h - 0.05), (r, h), (r * 0.86, h), (r * 0.84, h - 0.07)], COLOR["greda"] if i != 1 else COLOR["blanco"], "liso", 24, (x, y, 0))
            torno([(r * 0.84, h - 0.065), (0, h - 0.065)], COLOR["tierra"], "liso", 24, (x, y, 0))
    with cosa("letrero", "casa"):
        x, y, h, r = LETRERO
        tubo([(x, y + 0.04, 0), (x, y + 0.04, h)], 0.06, COLOR["marino"], "brillo", lados=12, punta=False)
        torno([(0.18, 0.0), (0.18, 0.05), (0.08, 0.08)], COLOR["marino"], "brillo", 18, (x, y + 0.04, 0.006))
        mover(torno([(0, -0.05), (r + 0.05, -0.05), (r + 0.08, 0.0), (r + 0.05, 0.05), (r, 0.05), (r, 0.03), (0, 0.03)], COLOR["blanco"], "brillo", 48), (x, y - 0.06, h), (math.pi / 2, 0, 0))
    with cosa("camioneta", "entrada") as c:
        camioneta()
        mover(c.obs, CAMIONETA[:3], (0, 0, G(CAMIONETA[3])))

    # La piscina: escalera de acero y lo que flota.
    with cosa("baranda", "agua"):
        x, y = -5.15, 4.0
        d = Vector((-0.52, 0.85, 0)).normalized()  # Hacia el agua.
        l = Vector((d.y, -d.x, 0))
        for s in (-1, 1):
            p = Vector((x, y, 0)) + l * 0.26 * s
            tubo([p + d * k + Vector((0, 0, h)) for k, h in ((-0.35, 0), (-0.35, 0.82), (0.34, 0.82), (0.34, -0.95))], 0.035, COLOR["acero"], "metal", 0.26, 10)
        for h in (-0.25, -0.55, -0.85):
            p = Vector((x, y, h)) + d * 0.34
            tubo([p - l * 0.26, p + l * 0.26], 0.03, COLOR["acero"], "metal", lados=8)
    with cosa("flotador", "suelto"):
        flotador()
    with cosa("pelota", "suelto"):
        gajos()
    with cosa("malla", "suelto"):  # El sacahojas.
        tubo([(0, 0, 0), (0, -5.4, 2.6)], 0.035, COLOR["acero"], "metal", lados=10)
        tubo([(0, 0, 0), (0.42, 0.05, 0), (0.46, 0.62, 0), (0, 0.8, 0), (-0.46, 0.62, 0), (-0.42, 0.05, 0), (0, 0, 0)], 0.035, COLOR["cielo"], "brillo", 0.14, 8)
        losa(Polygon([(0.4, 0.07), (0.44, 0.6), (0, 0.77), (-0.44, 0.6), (-0.4, 0.07)]), -0.02, -0.01, COLOR["cielo"], "liso", 0, True)
    with cosa("robot", "suelto"):  # El limpiafondos.
        bloque(0.74, 0.62, 0.26, (0, 0, 0.07), COLOR["sol"], "brillo", 0.1, abajo=True)
        bloque(0.5, 0.34, 0.09, (0, 0, 0.31), COLOR["marino"], "brillo", 0.05)
        for s in (-1, 1):
            tubo([(0.34 * s, -0.3, 0.12), (0.34 * s, 0.3, 0.12)], 0.12, COLOR["goma"], "liso", lados=16)
            tubo([(-0.3, 0.33 * s, 0.1), (0.3, 0.33 * s, 0.1)], 0.07, COLOR["coral"], "liso", lados=12)
    with cosa("rodillo", "suelto"):  # Para pintar: el mango queda hacia arriba.
        tubo([(-0.34, 0, 0), (0.34, 0, 0)], 0.1, COLOR["blanco"], "liso", lados=20)
        tubo([(0.34, 0, 0), (0.46, 0, 0), (0.46, 0, 0.24), (0, 0, 0.36), (0, 0, 0.5)], 0.022, COLOR["acero"], "metal", 0.07, 8)
        tubo([(0, 0, 0.46), (0, 0, 2.6)], 0.04, COLOR["coral"], "brillo", lados=12)
    with cosa("medidor", "suelto"):  # El comparador: cloro a la izquierda, pH a la derecha.
        medidor()

    # El jardín: cortadora, tijeras, aspersores y faroles.
    with cosa("cortadora", "suelto"):
        bloque(0.78, 0.6, 0.2, (0, 0, 0.13), COLOR["coral"], "brillo", 0.1, abajo=True)
        bloque(0.4, 0.38, 0.2, (0.06, 0, 0.33), COLOR["goma"], "brillo", 0.06)
        torno([(0.12, 0), (0.12, 0.05), (0, 0.06)], COLOR["blanco"], "brillo", 18, (0.06, 0, 0.53))
        for x in (-0.3, 0.3):
            for s in (-1, 1):
                tubo([(x, 0.3 * s, 0.13), (x, 0.38 * s, 0.13)], 0.13, COLOR["goma"], "liso", lados=18)
                tubo([(x, 0.375 * s, 0.13), (x, 0.395 * s, 0.13)], 0.07, COLOR["blanco"], "liso", lados=12)
        for s in (-1, 1):
            tubo([(-0.34, 0.2 * s, 0.26), (-1.1, 0.2 * s, 1.0)], 0.022, COLOR["acero"], "metal", lados=8)
        tubo([(-1.1, -0.24, 1.0), (-1.1, 0.24, 1.0)], 0.032, COLOR["goma"], "liso", lados=8)
        bloque(0.44, 0.44, 0.34, (-0.58, 0, 0.2), COLOR["marino"], "liso", 0.08, abajo=True)
    for s, n in ((1, "a"), (-1, "b")):
        with cosa("tijera-" + n, "suelto"):  # El pivote queda en el origen; las hojas apuntan a +y.
            hoja = Polygon([(0.0, -0.06), (0.085 * s, 0.05), (0.11 * s, 0.5), (0.02 * s, 1.15), (-0.03 * s, 1.15), (-0.045 * s, 0.1)])
            losa(hoja, 0.012 if s > 0 else -0.03, 0.03 if s > 0 else -0.012, COLOR["acero"], "metal", 0.0, True)
            tubo([(0, 0.02, 0), (-0.05 * s, -0.2, 0), (-0.34 * s, -0.95, 0)], 0.034, COLOR["naranja"], "brillo", 0.1, 10)
            tubo([(-0.235 * s, -0.68, 0), (-0.35 * s, -0.98, 0)], 0.05, COLOR["goma"], "liso", lados=12)
    for i, (x, y) in enumerate(ASPERSORES):
        with cosa(f"aspersor-{i}", "hoja"):
            torno([(0.07, 0.05), (0.07, 0.2), (0.05, 0.23), (0.05, 0.28), (0, 0.29)], COLOR["goma"], "brillo", 14, (x, y, 0.04))
    for i, (x, y) in enumerate(FAROLES):
        with cosa(f"farol-{i}", "hoja"):
            tubo([(x, y, 0.05), (x, y, 0.62)], 0.035, COLOR["marino"], "brillo", lados=8, punta=False)
            torno([(0.1, 0.62), (0.1, 0.8)], COLOR["luz"], "luz", 16, (x, y, 0))
            torno([(0, 0.795), (0.13, 0.8), (0.13, 0.84), (0, 0.87)], COLOR["marino"], "brillo", 16, (x, y, 0))

    signos()


MACETEROS = ((-3.4, -5.35, 0.3, 0.55), (4.35, 0.2, 0.34, 0.6), (3.2, -6.02, 0.24, 0.42))
ASPERSORES = ((-10.55, -3.35), (-7.9, -11.55), (-3.0, -7.4))
FAROLES = ((-8.4, 0.05), (-11.3, -9.9), (-3.9, -14.75), (-2.45, -11.2))


def llave_blanca(P):
    """La llave del logo es lo que queda en blanco entre el taller y la entrada."""
    def tramo(q, a, b, pasa):
        c = np.array(q.exterior.coords[:-1])
        i, j, k = (int(np.hypot(c[:, 0] - x, c[:, 1] - y).argmin()) for x, y in (a, b, pasa))
        va = [(i + n) % len(c) for n in range((j - i) % len(c) + 1)]
        return [tuple(c[n]) for n in (va if k in va else [(i - n) % len(c) for n in range((i - j) % len(c) + 1)])]

    return Polygon(tramo(P["taller"], (8.74, -3.06), (5.56, -8.03), (6.53, -5.14)) + tramo(P["entrada"], (5.02, -8.77), (6.5, -9.77), (3.0, -13.8))
                   + tramo(P["taller"], (6.96, -9.04), (8.6, -3.3), (10.5, -5.0))).buffer(0)


def medidor():
    def de_pie(f, *a, pos, **k):
        return mover(f(*a, **k), pos, (math.pi / 2, 0, 0))

    de_pie(losa, rect(1.9, 2.0, 0.22, n=6), -0.1, 0.1, COLOR["muro"], "brillo", 0.06, True, pasos=4, pos=(0, 0.16, 1.0))
    for s, liquido, tonos in ((-1, "#ffd21f", ("#fff3a8", "#ffe768", "#ffd21f", "#ffb400", "#f08c00")), (1, "#f0503c", ("#ffb347", "#ff8a3c", "#f0503c", "#d92f5d", "#a3247f"))):
        bloque(0.36, 0.3, 1.16, (0.24 * s, -0.08, 0.3), liquido, "brillo", 0.05, abajo=True)
        bloque(0.4, 0.34, 0.1, (0.24 * s, -0.08, 0.22), COLOR["canto"], "brillo", 0.03, abajo=True)
        bloque(0.44, 0.38, 0.24, (0.24 * s, -0.08, 1.46), COLOR["azul"], "brillo", 0.06, abajo=True)
        for k, c in enumerate(tonos):
            de_pie(losa, rect(0.26, 0.17, 0.05, n=3), -0.02, 0.02, c, "liso", 0.012, True, pasos=2, pos=(0.68 * s, 0.05, 0.42 + 0.235 * k))


def signos():
    """Cinco figuras grandes que aparecen sobre el patio, una por paso. Miran al sur y su centro es el origen."""
    def de_pie(obs, pos=(0, 0, 0)):
        return mover(obs, pos, (math.pi / 2, 0, 0))

    with cosa("signo-escribe", "suelto"):
        globo = unary_union([rect(3.0, 2.05, 0.72, 0, 0.15, n=12), Polygon([(-1.1, -0.5), (-0.1, -0.7), (-1.25, -1.42)]).buffer(0.08)]).buffer(-0.06).buffer(0.06)
        de_pie(losa(globo, -0.28, 0.28, "#25d366", "brillo", 0.17, True, pasos=4))
        for x in (-0.72, 0, 0.72):
            pelota(0.2, (x, -0.3, 0.17), COLOR["blanco"], "brillo", 22)
    with cosa("signo-evalua", "suelto"):
        m, q = 40, 12
        v = [((0.95 + 0.14 * math.cos(b)) * math.cos(a), 0.14 * math.sin(b), (0.95 + 0.14 * math.cos(b)) * math.sin(a)) for a in np.linspace(0, TAU, m, False) for b in np.linspace(0, TAU, q, False)]
        o = malla(v, [(i * q + j, i * q + (j + 1) % q, ((i + 1) % m) * q + (j + 1) % q, ((i + 1) % m) * q + j) for i in range(m) for j in range(q)], COLOR["marino"], "brillo", 62)
        tubo([(0.74, 0, -0.74), (1.02, 0, -1.02)], 0.12, COLOR["acero"], "metal", lados=16)
        tubo([(0.98, 0, -0.98), (1.72, 0, -1.72)], 0.2, COLOR["naranja"], "brillo", lados=20)
        mover([o], (0, 0, 0))
    with cosa("signo-cotiza", "suelto"):
        de_pie(losa(rect(2.1, 2.8, 0.16, n=6), -0.06, 0.06, COLOR["muro"], "liso", 0.035, True, pasos=4))
        de_pie(losa(rect(1.5, 0.3, 0.1, 0, 0.95, n=4), 0.05, 0.11, COLOR["azul"], "liso", 0.02))
        for k, w in enumerate((1.5, 1.5, 1.05)):
            de_pie(losa(rect(w, 0.13, 0.06, (w - 1.5) / 2, 0.42 - 0.34 * k, n=4), 0.05, 0.09, "#c3d3e6", "liso", 0.015))
        de_pie(losa(Point(0.62, -0.98).buffer(0.56, 24), 0.04, 0.24, COLOR["verde"], "brillo", 0.07, pasos=4))
        de_pie(losa(LineString([(0.36, -0.98), (0.55, -1.2), (0.9, -0.74)]).buffer(0.085, quad_segs=6), 0.23, 0.31, COLOR["blanco"], "liso", 0.03))
    with cosa("signo-mantiene", "suelto"):
        de_pie(losa(rect(2.5, 2.4, 0.26, n=6), -0.16, 0.16, COLOR["muro"], "liso", 0.07, True, pasos=4))
        de_pie(losa(rect(2.5, 2.4, 0.26, n=6).intersection(box(-2, 0.56, 2, 2)), -0.18, 0.18, COLOR["coral"], "brillo", 0.07, True, pasos=4))
        for x in (-0.62, 0.62):
            tubo([(x, -0.02, 0.95), (x, -0.02, 1.42)], 0.09, COLOR["marino"], "brillo", lados=16)
        for i in range(4):
            for j in range(3):
                hecho = (i, j) in ((1, 0), (1, 1), (1, 2))
                de_pie(losa(rect(0.38, 0.36, 0.09, -0.81 + i * 0.54, 0.22 - j * 0.5, n=4), 0.14, 0.2, COLOR["cielo"] if hecho else "#dfe8f2", "brillo" if hecho else "liso", 0.02))


def reposera():
    bloque(0.72, 1.35, 0.08, (0, 0.22, 0.26), COLOR["madera"], "madera", 0.03, abajo=True)
    for x in (-0.3, 0.3):
        for y in (-0.38, 0.8):
            tubo([(x, y, 0), (x, y, 0.28)], 0.03, COLOR["madera"], "madera", lados=8, punta=False)
    bloque(0.66, 1.3, 0.12, (0, 0.22, 0.34), COLOR["blanco"], "liso", 0.05)
    d = len(COSAS)
    bloque(0.72, 0.9, 0.07, (0, -0.45, 0), COLOR["madera"], "madera", 0.03, abajo=True)
    bloque(0.66, 0.86, 0.12, (0, -0.45, 0.07), COLOR["blanco"], "liso", 0.05)
    bloque(0.5, 0.24, 0.1, (0, -0.7, 0.18), COLOR["cielo"], "liso", 0.045)
    mover(COSAS[d:], (0, -0.42, 0.28), (G(-42), 0, 0))


def camioneta():
    """La del equipo: chica, blanca, con las tres franjas de la marca."""
    perfil = Polygon([(-2.15, 0.34), (-2.15, 1.5), (-1.98, 1.98), (-1.7, 2.06), (0.85, 2.06), (1.2, 1.9), (1.72, 1.2), (2.3, 1.02), (2.42, 0.84), (2.42, 0.34)]).buffer(0.06, quad_segs=4)
    for x in (-1.35, 1.45):
        perfil = perfil.difference(Point(x, 0.36).buffer(0.47, 10))
    vidrio = Polygon([(0.2, 1.22), (0.2, 1.86), (0.94, 1.86), (1.42, 1.22)]).buffer(-0.03).buffer(0.03, quad_segs=3)
    d = len(COSAS)
    losa(perfil, -0.86, 0.86, COLOR["muro"], "brillo", 0.15, True)
    for s in (-1, 1):
        losa(vidrio, s * 0.87 - 0.02, s * 0.87 + 0.02, COLOR["vidrio"], "vidrio", 0.01, True)
        for k, col in enumerate(("azul", "verde", "naranja")):
            f = affinity.skew(box(-0.5 + k * 0.17, 0.72, -0.37 + k * 0.17, 1.9), 18, 0, origin=(0, 0.72))
            losa(f, s * 0.863 - 0.006, s * 0.863 + 0.006, COLOR[col], "brillo", 0.0, True)
    mover(COSAS[d:], giro=(math.pi / 2, 0, 0))  # Del dibujo de costado a estar de pie, con el frente hacia +x.
    bloque(3.9, 1.3, 0.3, (0.0, 0, 0.26), COLOR["goma"], "liso", 0.03)
    mover(losa_v((0, 0, 0), 1.42, 0.78, math.pi / 2, COLOR["vidrio"], 0.03, "vidrio"), (1.505, 0, 1.585), (0, G(-38), 0))
    for x in (-1.35, 1.45):
        for s in (-1, 1):
            tubo([(x, 0.6 * s, 0.38), (x, 0.84 * s, 0.38)], 0.38, COLOR["goma"], "liso", lados=28)
            tubo([(x, 0.83 * s, 0.38), (x, 0.865 * s, 0.38)], 0.22, COLOR["acero"], "metal", lados=20)
    for s in (-1, 1):
        losa_v((2.475, 0.58 * s, 0.84), 0.34, 0.17, math.pi / 2, COLOR["luz"], 0.03, "luz")
        tubo([(-1.7, 0.6 * s, 2.16), (0.7, 0.6 * s, 2.16)], 0.035, COLOR["acero"], "metal", lados=8)
    bloque(0.14, 1.62, 0.2, (2.44, 0, 0.3), COLOR["goma"], "liso", 0.05)
    tubo([(-1.9, 0.35, 2.24), (1.1, 0.35, 2.24)], 0.05, COLOR["sol"], "brillo", lados=10)
    tubo([(-1.9, 0.12, 2.24), (1.1, 0.12, 2.24)], 0.035, COLOR["cielo"], "brillo", lados=8)


def flotador(R=0.72, r=0.27, n=40, m=14):
    """De salvavidas: naranja y blanco, en ocho gajos."""
    for parte in range(8):
        v, f = [], []
        k0, k1 = parte * n // 8, (parte + 1) * n // 8
        for k in range(k0, k1 + 1):
            a = TAU * k / n
            v += [((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)) for b in np.linspace(0, TAU, m, False)]
        for k in range(k1 - k0):
            for j in range(m):
                a, b = k * m + j, k * m + (j + 1) % m
                f.append((a, a + m, b + m, b))
        o = malla(v, f, COLOR["naranja"] if parte % 2 else COLOR["muro"], "brillo", 80)
        c = o.p.copy()
        c[:, 2] = 0
        o.n = unidad(o.p - unidad(c) * R)


def gajos(r=0.44, lados=24):
    """La pelota de playa, con los colores de la marca."""
    for g, col in enumerate(("azul", "muro", "verde", "muro", "naranja", "muro")):
        v, f = [], []
        alt = np.linspace(-math.pi / 2, math.pi / 2, 13)
        for k in range(lados // 6 + 1):
            a = TAU * (g * (lados // 6) + k) / lados
            v += [(r * math.cos(t) * math.cos(a), r * math.cos(t) * math.sin(a), r * math.sin(t)) for t in alt]
        n = len(alt)
        for k in range(lados // 6):
            for i in range(n - 1):
                a, b = k * n + i, (k + 1) * n + i
                f.append((a, b, b + 1, a + 1))
        o = malla(v, f, COLOR[col], "brillo", 80)
        o.n = unidad(o.p)


# ---------- de las piezas a una sola malla ----------
def juntar():
    """Todas las piezas en arreglos, sin puntas repetidas: posición, normal, color, tipo y grupo."""
    por = {}
    for q in COSAS:
        d = np.zeros(len(q.p), [("p", "f4", 3), ("n", "f4", 3), ("c", "u1", 3), ("t", "u1"), ("g", "u1"), ("k", "f4")])
        d["k"] = q.grano
        d["p"], d["n"] = np.round(q.p, 4) + 0.0, np.round(q.n, 2) + 0.0
        d["c"] = [int(q.color[i : i + 2], 16) for i in (1, 3, 5)]
        d["t"], d["g"] = TIPO[q.tipo], GRUPO.get(q.grupo, 6)
        por.setdefault(q.cosa, []).append(d)
    sal = {}
    for q, l in por.items():
        u, inv = np.unique(np.concatenate(l), return_inverse=True)
        t = inv.reshape(-1, 3).astype(np.uint32)
        sal[q] = (u, t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])])
    return sal


def lamina(mallas, talla):
    """Reparte la piel de todo en una sola lámina cuadrada: ahí se guarda la luz."""
    import xatlas

    at = xatlas.Atlas()
    for v, t in mallas.values():
        at.add_mesh(v["p"] * v["k"][:, None], t, v["n"])
    co, po = xatlas.ChartOptions(), xatlas.PackOptions()
    co.max_iterations = 2
    co.normal_deviation_weight, co.normal_seam_weight = 2.0, 4.0
    po.resolution, po.padding, po.bilinear, po.bruteForce, po.create_image = talla, 3, True, False, False
    lado, metro = talla, 0
    for _ in range(9):  # xatlas apunta al tamaño, pero no siempre le achunta: se busca cuántos puntos por metro caben.
        po.texels_per_unit = metro
        at.generate(co, po)
        lado, antes = max(at.width, at.height), at.texels_per_unit
        if at.atlas_count == 1 and lado <= talla and lado > talla * 0.965:
            break
        metro = antes * (talla / lado) * (0.992 if lado > talla else 0.998)
    print("lámina", at.width, "x", at.height, "ocupa %.0f%%" % (100 * at.utilization), "puntos por metro %.1f" % at.texels_per_unit, flush=True)
    assert lado <= talla and at.atlas_count == 1, "la lámina no cabe"
    sal = {}
    for i, (q, (v, _)) in enumerate(mallas.items()):
        de, t, uv = at[i]
        sal[q] = (v[de], t.astype(np.uint32), (uv * (at.width, at.height) / talla).astype(np.float32))
    return sal


def guardar(sal, ruta, extra):
    """patio.bin: los arreglos uno tras otro, compactos. patio.json dice dónde está cada uno."""
    info, trozos, lugar = {"cosas": [], "nivel": NIVEL, "hondo": HONDO, "gradas": GRADAS, "plantas": PLANTAS, "sueltos": [], "aspersores": ASPERSORES, "faroles": FAROLES, "maceteros": MACETEROS,
                           "camioneta": CAMIONETA, "letrero": LETRERO, **extra}, [], 0

    def suma(x):
        nonlocal lugar
        b = x.tobytes()
        b += b"\0" * (-len(b) % 4)
        trozos.append(b)
        lugar += len(b)
        return lugar - len(b)

    todos = np.concatenate([v["p"] for v, _, _ in sal.values()])
    centro, medio = (todos.max(0) + todos.min(0)) / 2, (todos.max(0) - todos.min(0)).max() / 2
    info["caja"] = [*map(float, centro), float(medio)]
    for q, (v, t, uv) in sal.items():
        a = np.zeros(len(v), PUNTA)
        a["p"] = np.round((v["p"] - centro) / medio * 32767)
        a["n"] = np.round(unidad(v["n"]) * 127)
        a["g"], a["t"], a["uv"], a["c"][:, :3], a["c"][:, 3] = v["g"], v["t"], np.round(np.clip(uv, 0, 1) * 65535), v["c"], 255
        largo, caja = len(v) < 65536, v["p"]
        info["cosas"].append({"id": q or "patio", "puntos": [suma(a), len(v)], "caras": [suma(t.reshape(-1).astype("<u2" if largo else "<u4")), t.size, 2 if largo else 4],
                              "pie": [round(float(x), 3) for x in ((caja[:, 0].max() + caja[:, 0].min()) / 2, (caja[:, 1].max() + caja[:, 1].min()) / 2, caja[:, 2].min())], "grupo": int(v["g"][0])})
        if v["g"][0] == 6:
            info["sueltos"].append(q)
    open(ruta + ".bin", "wb").write(b"".join(trozos))
    json.dump(info, open(ruta + ".json", "w"), separators=(",", ":"))
    print("patio.bin", lugar, "bytes,", sum(len(v) for v, _, _ in sal.values()), "puntos,", sum(len(t) for _, t, _ in sal.values()), "caras,", len(sal), "cosas", flush=True)


PUNTA = np.dtype([("p", "<i2", 3), ("g", "u1"), ("t", "u1"), ("n", "i1", 3), ("x", "u1"), ("uv", "<u2", 2), ("c", "u1", 4)])


# ---------- la luz ----------
def escena():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.world = bpy.data.worlds.new("cielo")
    s.world.use_nodes = True
    s.view_settings.view_transform = "Standard"
    return s


def iluminar(cual):
    """dia, tarde (solo el cielo y el sol que se va) o luces (solo lo que se enciende)."""
    n = bpy.context.scene.world.node_tree
    n.nodes.clear()
    sale, fondo_ = n.nodes.new("ShaderNodeOutputWorld"), n.nodes.new("ShaderNodeBackground")
    n.links.new(fondo_.outputs[0], sale.inputs[0])
    if cual == "luces":
        fondo_.inputs[1].default_value = 0.0
        for x, y in FAROLES:
            foco((x, y, 0.95), 26, "#ffcf80", 0.1)
        for x, y in ((-7.2, 1.0), (-4.6, 2.9), (1.0, 4.95), (4.6, 3.6), (6.4, 2.4)):  # Bajo el techo.
            foco((x, y, 2.7), 52, "#ffd394", 0.2)
        for x, y, z in ((-5.8, 5.2, -0.6), (-2.2, 6.5, -0.7), (1.6, 6.6, -0.7), (4.2, 8.2, -0.6), (-0.6, 12.6, -1.3), (-3.6, 9.4, -1.2), (2.6, 10.0, -1.2)):  # Dentro del agua.
            foco((x, y, z), 60, "#9ff2ff", 0.3)
        foco((1.95, -6.4, 2.3), 24, "#ffd394", 0.1)
        foco((9.2, 0.8, 2.6), 30, "#ffe0b0", 0.15)
        foco((LETRERO[0], LETRERO[1] - 0.9, 0.35), 10, "#ffe6c0", 0.1)
        for x, y in ((-2.42, -5.15), (-0.08, -5.15)):  # Adentro de la casa.
            foco((x, y, 1.1), 9, "#ffcf80", 0.1)
        foco((0.4, 0.9, 2.3), 60, "#ffdcae", 0.25)
        foco((2.4, -3.9, 2.3), 36, "#ffdcae", 0.2)
        return
    # Cielo en degradado: más claro hacia el horizonte.
    co, sep, rampa = n.nodes.new("ShaderNodeTexCoord"), n.nodes.new("ShaderNodeSeparateXYZ"), n.nodes.new("ShaderNodeValToRGB")
    n.links.new(co.outputs["Generated"], sep.inputs[0])
    n.links.new(sep.outputs["Z"], rampa.inputs[0])
    n.links.new(rampa.outputs[0], fondo_.inputs[0])
    e = rampa.color_ramp.elements
    if cual == "tarde":
        e[0].position, e[1].position = 0.0, 0.7
        e[0].color, e[1].color = (*lineal("#ff9a6a"), 1), (*lineal("#33407f"), 1)
        fondo_.inputs[1].default_value = 0.42
        hacia, fuerza, color, ancho = (-0.90, 0.16, 0.235), 2.3, "#ff9146", 2.5
    else:
        e[0].position, e[1].position = 0.0, 0.75
        e[0].color, e[1].color = (*lineal("#eef8ff"), 1), (*lineal("#8cc8f7"), 1)
        fondo_.inputs[1].default_value = 0.78
        hacia, fuerza, color, ancho = (-0.60, 0.36, 0.72), 3.0, "#fff1da", 2.2
    l = bpy.data.lights.new("sol", "SUN")
    l.energy, l.angle, l.color = fuerza, G(ancho), tuple(lineal(color))
    o = bpy.data.objects.new("sol", l)
    bpy.context.scene.collection.objects.link(o)
    o.rotation_euler = Vector(hacia).to_track_quat("Z", "Y").to_euler()


def foco(pos, watts, color, r=0.15):
    q = bpy.data.lights.new("foco", "POINT")
    q.energy, q.color, q.shadow_soft_size = watts, tuple(lineal(color)), r
    b = bpy.data.objects.new("foco", q)
    bpy.context.scene.collection.objects.link(b)
    b.location = pos


def dura(nombre, v, f):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata([tuple(map(float, p)) for p in v], [], f)
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def sombras():
    """Las plantas, solo para que den sombra: las de verdad las dibuja la página."""
    azar, obs = np.random.default_rng(4), []
    for p in PLANTAS:
        x, y, r, h = p["x"], p["y"], p["r"], p["alto"]
        hojas = []
        if p["que"] == "palma":
            for k in range(26):
                a, caida = TAU * k / 26 * 5.0 + azar.uniform(-0.1, 0.1), azar.uniform(-0.2, 1.1)
                for u in np.linspace(0.1, 1, 16):
                    q = Vector((x + math.cos(a) * r * u, y + math.sin(a) * r * u, h + 0.75 * math.sin(u * 2.4) * (1 - caida) - caida * u * u * 1.7))
                    hojas.append((q, 0.3 * (1 - u * 0.5)))
        elif p["que"] == "cipres":
            for _ in range(700):
                z = azar.uniform(0, 1)
                a, rr = azar.uniform(0, TAU), r * (1 - z) ** 0.7 * math.sqrt(azar.uniform(0.4, 1))
                hojas.append((Vector((x + math.cos(a) * rr, y + math.sin(a) * rr, 0.25 + z * h)), 0.1))
        else:
            n = int(420 * r * r) if r > 1 else int(900 * r * r)
            cz = h if r > 1 else h + r * 0.62
            for _ in range(n):
                d = azar.normal(size=3)
                d /= np.linalg.norm(d)
                rr = r * azar.uniform(0.55, 1.0) ** 0.5
                hojas.append((Vector((x + d[0] * rr, y + d[1] * rr, max(0.12, cz + d[2] * rr * 0.86))), 0.17 if r > 1 else 0.1))
        v, f = [], []
        for q, t in hojas:
            m = Euler(azar.uniform(0, TAU, 3)).to_matrix()
            i = len(v)
            v += [q + m @ Vector(c) * t for c in ((-1, 0, 0), (0, -0.6, 0), (1, 0, 0), (0, 0.6, 0))]
            f.append((i, i + 1, i + 2, i + 3))
        obs.append(dura("follaje", v, f))
        if r > 1:
            w = 0.2 if p["que"] == "palma" else 0.13
            v = [(x + w * math.cos(TAU * k / 8), y + w * math.sin(TAU * k / 8), z) for k in range(8) for z in (0, h)]
            obs.append(dura("tronco", v, [(2 * k, 2 * ((k + 1) % 8), 2 * ((k + 1) % 8) + 1, 2 * k + 1) for k in range(8)]))
    for o in obs:
        o.data.materials.append(simple("follaje", "#2f7a26") if "follaje" in o.name else simple("tronco", "#6b4e36"))


def simple(nombre, color):
    m = bpy.data.materials.get(nombre)
    if not m:
        m = bpy.data.materials.new(nombre)
        m.use_nodes = True
        p = m.node_tree.nodes["Principled BSDF"]
        p.inputs["Base Color"].default_value, p.inputs["Roughness"].default_value = (*lineal(color), 1), 0.9
        p.inputs["Specular IOR Level"].default_value = 0.0
    return m


def rearmar(carpeta, cuales, nombre="patio"):
    """El patio guardado, de vuelta en Blender como una sola malla con su lámina."""
    info = json.load(open(os.path.join(carpeta, "patio.json")))
    b = open(os.path.join(carpeta, "patio.bin"), "rb").read()
    V, T, U, N, C, n = [], [], [], [], [], 0
    *centro, medio = info["caja"]
    for c in info["cosas"]:
        if not cuales(c["id"]):
            continue
        a = np.frombuffer(b, PUNTA, c["puntos"][1], c["puntos"][0])
        t = np.frombuffer(b, "<u2" if c["caras"][2] == 2 else "<u4", c["caras"][1], c["caras"][0]).reshape(-1, 3).astype(np.int64)
        p = a["p"].astype(np.float32) / 32767 * medio + centro
        if c["id"] in info["sueltos"]:  # Lo que se mueve, en fila y lejos: no le da sombra al patio.
            p = p + np.array((60.0 + 8 * info["sueltos"].index(c["id"]), 0, 4), np.float32)
        V.append(p), T.append(t + n), U.append(a["uv"] / 65535), N.append(a["n"] / 127.0), C.append(a["c"][:, :3])
        n += len(a)
    V, T, U, N, C = (np.concatenate(x) for x in (V, T, U, N, C))
    me = bpy.data.meshes.new(nombre)
    me.vertices.add(len(V))
    me.vertices.foreach_set("co", V.astype(np.float32).ravel())
    me.loops.add(T.size)
    me.loops.foreach_set("vertex_index", T.astype(np.int32).ravel())
    me.polygons.add(len(T))
    me.polygons.foreach_set("loop_start", np.arange(0, T.size, 3, dtype=np.int32))
    me.update(calc_edges=True)
    me.uv_layers.new(name="luz").data.foreach_set("uv", U[T.ravel()].astype(np.float32).ravel())
    me.polygons.foreach_set("use_smooth", [True] * len(T))
    me.normals_split_custom_set_from_vertices([tuple(x) for x in N])
    s = C / 255.0
    li = np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)
    me.color_attributes.new("color", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.c_[li, np.ones(len(li))].astype(np.float32).ravel())
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(ob)
    m = simple("todo " + nombre, "#ffffff")
    at = m.node_tree.nodes.new("ShaderNodeVertexColor")
    at.layer_name = "color"
    m.node_tree.links.new(at.outputs[0], m.node_tree.nodes["Principled BSDF"].inputs["Base Color"])
    me.materials.append(m)
    return ob


TECHOS = ("techo", "cubierta")


def luz(a):
    """Tres pasadas sobre la misma lámina: el patio con su techo puesto; sin techo, lo de adentro de la casa; y lo que se
    mueve, solo con luz pareja, porque a eso el sol se lo pone la página según cómo esté girado."""
    s = escena()
    iluminar(a.luz)
    sombras()
    info = json.load(open(os.path.join(a.salida, "patio.json")))
    suelto = lambda q: q in info["sueltos"]  # noqa: E731
    obs = {"patio": rearmar(a.salida, lambda q: q not in TECHOS and q != "dentro" and not suelto(q)), "techos": rearmar(a.salida, lambda q: q in TECHOS, "techos"),
           "dentro": rearmar(a.salida, lambda q: q == "dentro", "dentro"), "sueltos": rearmar(a.salida, suelto, "sueltos")}
    im = bpy.data.images.new("luz", a.talla, a.talla, alpha=False, float_buffer=True)
    for o in obs.values():
        n = o.active_material.node_tree
        t = n.nodes.new("ShaderNodeTexImage")
        t.image = im
        n.nodes.active = t
    s.cycles.samples, s.cycles.use_denoising, s.cycles.seed = a.muestras, False, a.semilla
    s.cycles.max_bounces, s.cycles.diffuse_bounces, s.cycles.sample_clamp_indirect = 6, 5, 8

    def hornear(cual, esconde, limpia=False):
        for k, o in obs.items():
            o.hide_render = k in esconde
            o.select_set(k == cual)
        bpy.context.view_layer.objects.active = obs[cual]
        bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=5, use_clear=limpia)

    hornear("patio", ("dentro", "sueltos"), True)
    hornear("techos", ("dentro", "sueltos"))
    hornear("dentro", ("techos", "sueltos"))
    if a.luz == "dia":
        bpy.data.objects.remove(bpy.data.objects["sol"])
        n = s.world.node_tree
        f = next(x for x in n.nodes if x.type == "BACKGROUND")
        for l in list(f.inputs[0].links):
            n.links.remove(l)
        f.inputs[0].default_value, f.inputs[1].default_value = (1, 1, 1, 1), 1.0
        hornear("sueltos", ("patio", "techos", "dentro"))
    x = np.empty(a.talla * a.talla * 4, np.float32)
    im.pixels.foreach_get(x)
    np.save(os.path.join(a.salida, f"luz-{a.luz}-{a.semilla}.npy"), x.reshape(a.talla, a.talla, 4)[..., :3].astype(np.float16))
    print("luz", a.luz, a.talla, "listo", flush=True)


def foto(a):
    s = escena()
    iluminar(a.luz)
    fuera = a.sin.split(",")
    if "plantas" not in fuera:
        sombras()
    rearmar(a.salida, lambda q: q not in fuera)
    c = bpy.data.cameras.new("c")
    o = bpy.data.objects.new("c", c)
    s.collection.objects.link(o)
    s.camera = o
    desde, mira = (Vector([float(x) for x in t.split(",")]) for t in (a.desde, a.mira))
    o.location = desde
    o.rotation_euler = (mira - desde).to_track_quat("-Z", "Y").to_euler()
    c.angle = G(a.lente)
    s.render.resolution_x, s.render.resolution_y = a.talla, int(a.talla * a.alto)
    s.cycles.samples, s.cycles.use_denoising = a.muestras, True
    s.render.filepath = os.path.join(a.salida, a.nombre)
    bpy.ops.render.render(write_still=True)
    print("foto", a.nombre, flush=True)


def argumentos():
    p = argparse.ArgumentParser()
    for k, v in dict(formas="", salida=".", hace="modelo", luz="dia", talla=2048, muestras=128, semilla=0, mira="0,3,0", desde="-14,40,24", lente=30.0, alto=0.66, nombre="foto.png", sin="dentro").items():
        p.add_argument("--" + k, type=type(v), default=v)
    return p.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else None)


if __name__ == "__main__":
    a = argumentos()
    os.makedirs(a.salida, exist_ok=True)
    if a.hace == "modelo":
        extra = patio(leer(a.formas))
        guardar(lamina(juntar(), a.talla), os.path.join(a.salida, "patio"), extra)
    elif a.hace == "luz":
        luz(a)
    else:
        foto(a)
