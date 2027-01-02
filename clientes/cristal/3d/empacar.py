"""Deja el patio listo para la página: limpia la luz calculada, la guarda como imagen y junta las capas chicas que usa el motor.

  python clientes/cristal/3d/empacar.py --patio <carpeta de patio.py> --formas formas.json --logo logo.svg --salida clientes/cristal/medios/3d

Deja patio.bin y patio.json (modelo, máscara de la piscina, sombra de la base, recorrido de la cortadora) y luz-{dia,tarde,luces}-{2048,1024}.webp
"""

import argparse
import json
import math
import os
import re

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from shapely.geometry import LineString, Point, Polygon
from shapely.prepared import prep

PUNTA = np.dtype([("p", "<i2", 3), ("g", "u1"), ("t", "u1"), ("n", "i1", 3), ("x", "u1"), ("uv", "<u2", 2), ("c", "u1", 4)])
CAJA = (-10.9, 1.6, 17.8, 14.4)  # El rectángulo de las ondas, igual que en sombras.js.
ONDAS = (256, 208)


def limpiar(a):
    """Quita el ruido con el limpiador de Blender (Open Image Denoise)."""
    import bpy

    h, w, _ = a.shape
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    im = bpy.data.images.new("luz", w, h, alpha=False, float_buffer=True)
    im.colorspace_settings.name = "Non-Color"
    im.pixels.foreach_set(np.concatenate([a, np.ones((h, w, 1), np.float32)], 2).ravel())
    g = bpy.data.node_groups.new("limpia", "CompositorNodeTree")
    s.compositing_node_group = g
    i, d = g.nodes.new("CompositorNodeImage"), g.nodes.new("CompositorNodeDenoise")
    i.image = im
    g.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    o = g.nodes.new("NodeGroupOutput")
    g.links.new(i.outputs[0], d.inputs[0])
    g.links.new(d.outputs[0], o.inputs[0])
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    s.view_settings.view_transform = "Raw"
    s.render.image_settings.file_format, s.render.image_settings.color_depth = "OPEN_EXR", "32"
    s.render.filepath = ruta = os.path.join(A.patio, "_limpia.exr")
    c = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
    s.collection.objects.link(c)
    s.camera, s.render.engine, s.cycles.samples = c, "CYCLES", 1
    bpy.ops.render.render(write_still=True)
    r = bpy.data.images.load(ruta)
    r.colorspace_settings.name = "Non-Color"
    p = np.empty(w * h * 4, np.float32)
    r.pixels.foreach_get(p)
    return np.maximum(p.reshape(h, w, 4)[..., :3], 0)


def dentro(p, x0, y0, w, h, nx, ny, mas=3):
    """Qué parte de cada casilla queda dentro del polígono."""
    q, sal = prep(p), np.zeros((ny * mas, nx * mas), np.float32)
    xs, ys = x0 + (np.arange(nx * mas) + 0.5) * w / (nx * mas), y0 + (np.arange(ny * mas) + 0.5) * h / (ny * mas)
    for j, y in enumerate(ys):
        corte = p.intersection(LineString([(x0 - 1, y), (x0 + w + 1, y)]))
        for s in getattr(corte, "geoms", [corte]):
            if s.length > 0:
                a, b = sorted((s.coords[0][0], s.coords[-1][0]))
                sal[j, (xs >= a) & (xs <= b)] = 1
    assert q is not None
    return sal.reshape(ny, mas, nx, mas).mean((1, 3))


def siega(hoja):
    """Por dónde pasa la cortadora: vueltas cada vez más adentro. Para cada punto, en qué momento queda cortado."""
    ancho, d, camino, vuelta = 0.86, 0.36, [], []
    k = 0
    while True:
        r = hoja.buffer(-d, join_style="round")
        partes = [q for q in getattr(r, "geoms", [r]) if q.area > 0.05]
        if not partes:
            break
        for q in sorted(partes, key=lambda q: -q.area):
            l = q.exterior
            pts = [l.interpolate(s) for s in np.arange(0, l.length, 0.22)]
            pts = np.array([(p.x, p.y) for p in pts])
            if camino:  # Sigue desde lo más cerca de donde iba.
                i = np.hypot(*(pts - camino[-1]).T).argmin()
                pts = np.roll(pts, -i, 0)
            else:
                i = np.hypot(*(pts - (-10.4, 0.0)).T).argmin()
                pts = np.roll(pts, -i, 0)
            camino += [tuple(p) for p in pts]
            vuelta += [k] * len(pts)
        d += ancho
        k += 1
    c, vuelta = np.array(camino), np.array(vuelta)
    largo = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]
    hacia = np.gradient(nd.gaussian_filter1d(c, 2, axis=0), axis=0)
    x0, y0, x1, y1 = hoja.bounds
    nx, ny = math.ceil((x1 - x0) / 0.065), math.ceil((y1 - y0) / 0.065)
    X, Y = np.meshgrid(x0 + (np.arange(nx) + 0.5) * (x1 - x0) / nx, y0 + (np.arange(ny) + 0.5) * (y1 - y0) / ny)
    from scipy.spatial import cKDTree

    _, cerca = cKDTree(c).query(np.c_[X.ravel(), Y.ravel()])
    t, tono = (largo[cerca] / largo[-1]).reshape(ny, nx), ((hacia[cerca][:, 1] > 0) ^ (vuelta[cerca] % 2 == 1)).reshape(ny, nx)
    return c, np.round(t * 32767).astype("<u2") * 2 + tono.astype("<u2"), (x0, y0, x1 - x0, y1 - y0), largo[-1]


def coser(a, f):
    """Donde una punta cae en medio del borde de otro triángulo, parte ese borde: así no quedan rendijas de un punto entre piezas."""
    from scipy.spatial import cKDTree

    a, f = list(a), [tuple(t) for t in f.reshape(-1, 3)]
    clave = {}
    de = [clave.setdefault(tuple(v["p"]), len(clave)) for v in a]
    sitio = np.array(list(clave), float)
    lados = {(de[t[k]], de[t[(k + 1) % 3]]) for t in f for k in range(3)}
    suelto = {x for x in lados if x[0] != x[1] and (x[1], x[0]) not in lados}
    if not suelto:
        return np.array(a, PUNTA), np.array(f, np.uint32).ravel(), 0
    puntas = np.array(sorted({i for x in suelto for i in x}))
    arbol, parte = cKDTree(sitio[puntas]), {}
    for i, j in suelto:
        p0, d = sitio[i], sitio[j] - sitio[i]
        L = np.linalg.norm(d)
        q = puntas[arbol.query_ball_point(p0 + d / 2, L / 2 + 1)]
        s = (sitio[q] - p0) @ d / L
        lejos = np.linalg.norm(sitio[q] - p0 - np.outer(s / L, d), axis=1)
        buenos = [(s[n], q[n]) for n in range(len(q)) if lejos[n] < 3 and 4 < s[n] < L - 4]
        if buenos:
            parte[i, j] = [n for _, n in sorted(buenos)]
    sal, cola, nuevos = [], f, 0
    while cola:
        t = cola.pop()
        for k in range(3):
            A, B, C = t[k], t[(k + 1) % 3], t[(k + 2) % 3]
            medio = parte.get((de[A], de[B]))
            if medio:
                n = medio[len(medio) // 2]
                x = np.linalg.norm(sitio[n] - sitio[de[A]]) / np.linalg.norm(sitio[de[B]] - sitio[de[A]])
                v = a[A].copy()
                v["p"] = sitio[n].astype(int)
                for campo in ("n", "uv", "c"):
                    v[campo] = np.round(a[A][campo] * (1 - x) + a[B][campo].astype(float) * x)
                a.append(v)
                de.append(n)
                nuevos += 1
                corte = len(medio) // 2
                parte[de[A], n], parte[n, de[B]] = medio[:corte], medio[corte + 1 :]
                cola += [(A, len(a) - 1, C), (len(a) - 1, B, C)]
                break
        else:
            sal.append(t)
    return np.array(a, PUNTA), np.array(sal, np.uint32).ravel(), nuevos


p = argparse.ArgumentParser()
for k in ("patio", "formas", "logo", "salida"):
    p.add_argument("--" + k)
p.add_argument("--luces", default="dia,tarde,luces")
A = p.parse_args()
os.makedirs(A.salida, exist_ok=True)
info = json.load(open(os.path.join(A.patio, "patio.json")))
bruto = open(os.path.join(A.patio, "patio.bin"), "rb").read()
P = {k: Polygon(v[0][0], v[0][1:]).buffer(0) for k, v in json.load(open(A.formas))["piezas"].items()}

# El pasto toma la luz directamente de la lámina: de metros a lámina, la cuenta es lineal.
c = info["cosas"][0]
a = np.frombuffer(bruto, PUNTA, c["puntos"][1], c["puntos"][0])
s = a[(a["t"] == 5) & (a["n"][:, 2] > 120)]
xy = s["p"][:, :2].astype(float) / 32767 * info["caja"][3] + info["caja"][:2]
q = np.c_[xy, np.ones(len(xy))]
m, *_ = np.linalg.lstsq(q, s["uv"] / 65535.0, rcond=None)
error = np.abs(q @ m - s["uv"] / 65535.0).max() * 2048
print("pasto:", len(s), "puntas, error de %.2f puntos de la lámina" % error)
assert error < 1.5, "el pasto quedó partido en la lámina"
info["pasto"] = {"x": [float("%.7g" % v) for v in m[:, 0]], "y": [float("%.7g" % v) for v in m[:, 1]]}
info["hoja"] = [[round(x, 3), round(y, 3)] for x, y in P["hoja"].simplify(0.015).exterior.coords[:-1]]

# Los degradados del logo, pasados a metros.
svg = open(A.logo).read()
tonos = {}
for g in re.findall(r'<linearGradient id="(g\d)".*?x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)">(.*?)</linearGradient>', svg):
    tonos[g[0]] = [[round(float(g[1]) / 10 - 12, 2), round(15.7 - float(g[2]) / 10, 2), round(float(g[3]) / 10 - 12, 2), round(15.7 - float(g[4]) / 10, 2)], re.findall(r'stop-color="(#\w+)"', g[5])]
info["tonos"] = [tonos[f"g{i}"] for i in range(5)]  # agua, hoja, techo, taller, entrada
info["centros"] = [[round(v, 2) for v in P[k].centroid.coords[0]] for k in ("agua", "hoja", "taller", "entrada", "techo")]

capas, trozos = {}, []


def guarda(b):
    en = sum(map(len, trozos))
    trozos.append(b + b"\0" * (-len(b) % 4))
    return en


total = 0
for c in info["cosas"]:
    a = np.frombuffer(bruto, PUNTA, c["puntos"][1], c["puntos"][0])
    f = np.frombuffer(bruto, "<u2" if c["caras"][2] == 2 else "<u4", c["caras"][1], c["caras"][0])
    a, f, n = coser(a, f)
    total += n
    bytes_ = 2 if len(a) < 65536 else 4
    c["puntos"], c["caras"] = [guarda(a.tobytes()), len(a)], [guarda(f.astype("<u2" if bytes_ == 2 else "<u4").tobytes()), len(f), bytes_]
print("costuras:", total, "puntas más")


def capa(nombre, x):
    capas[nombre] = [guarda(x.tobytes()), x.shape[1], x.shape[0], x.shape[2] if x.ndim > 2 else 1]


agua = P["agua"]
mapa = dentro(agua, *CAJA, *ONDAS)
paso = CAJA[2] / ONDAS[0]
borde = np.clip(1 - nd.distance_transform_edt(mapa > 0.5) * paso / 1.1, 0, 1) * (mapa > 0.02)
capa("piscina", np.stack([mapa * 255, borde * 255], -1).round().astype("u1"))
gota = Polygon(info["gota"]).buffer(0.15)
sombra = nd.gaussian_filter(dentro(gota, 0.9 - 19, -1.3 - 24, 38, 48, 76, 96), 3.1)
capa("sombra", (sombra * 255).round().astype("u1"))
camino, mapa, caja, largo = siega(P["hoja"])
capa("siega", mapa)
info["siega"] = {"caja": [round(v, 4) for v in caja], "largo": round(float(largo), 1), "camino": [[round(float(x), 2), round(float(y), 2)] for x, y in camino[::2]]}
print("cortadora: %.0f m de recorrido," % largo, len(camino), "puntos; mapa", mapa.shape)
info["capas"] = capas

antes = os.path.join(A.salida, "patio.json")
info["tope"] = json.load(open(antes))["tope"] if os.path.exists(antes) else {}
for l in filter(None, A.luces.split(",")):
    ruta = os.path.join(A.patio, f"luz-{l}-0.npy")
    if not os.path.exists(ruta):
        print("falta", ruta)
        continue
    x = limpiar(np.load(ruta).astype(np.float32))  # La primera fila de la imagen es v=0: así se sube a la tarjeta sin darla vuelta.
    tope = float(np.clip(np.percentile(x, 99.97), 0.5, 4.5))
    x = np.sqrt(np.clip(x / tope, 0, 1))
    info["tope"][l] = round(tope, 3)
    for lado in (2048, 1024):
        im = Image.fromarray((x * 255 + 0.5).astype("u1"))
        r = os.path.join(A.salida, f"luz-{l}-{lado}.webp")
        (im if lado == 2048 else im.resize((lado, lado), Image.BOX)).save(r, quality=86 if lado == 2048 else 88, method=6)
        print(os.path.basename(r), os.path.getsize(r), "bytes; tope", round(tope, 2), flush=True)

open(os.path.join(A.salida, "patio.bin"), "wb").write(b"".join(trozos))
json.dump(info, open(os.path.join(A.salida, "patio.json"), "w"), separators=(",", ":"))
print("patio.bin", sum(map(len, trozos)), "· patio.json", os.path.getsize(os.path.join(A.salida, "patio.json")))
