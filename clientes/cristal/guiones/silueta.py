# La silueta del logo: una sola forma blanca que va detrás de las piezas para que se lea también sobre fondos oscuros.
#   blender-env/bin/python guiones/silueta.py formas.json salida.json
import json, sys
from shapely.geometry import Polygon
from shapely.ops import unary_union

f = json.load(open(sys.argv[1]))
piezas = [Polygon(a[0]) for p in f["piezas"].values() for a in p]
s = unary_union(piezas).buffer(1.3).buffer(-1.3).buffer(0.62)
s = max(s.geoms, key=lambda g: g.area) if s.geom_type != "Polygon" else s
s = Polygon(s.exterior).simplify(0.03)
# Del centro del patio a la caja del logo (240 × 314, con la y hacia abajo)
c = [(round(f["ancho"] * 5 + x * 10, 1), round(f["alto"] * 5 - y * 10, 1)) for x, y in s.exterior.coords]
json.dump("M" + "L".join(f"{x} {y}" for x, y in c[:-1]) + "Z", open(sys.argv[2], "w"))
print(len(c), [round(v) for v in s.bounds], min(x for x, _ in c), max(x for x, _ in c), min(y for _, y in c), max(y for _, y in c))
