"""Exporta las piezas del cinturón para la web: una por color, recortadas, con su lugar en centímetros.
  python para-web.py luces/ ../publico/cinturon/ [--colores ...]"""
import argparse, json, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
sys.path.insert(0, os.path.dirname(os.path.realpath(sys.argv[0])))
from tenir import COLORES, lee, tenir

PX = 45                      # píxeles por centímetro en la web; la franja se repite cada 8 cm = 360 px
G = 0.64


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("luces"); ap.add_argument("salida"); ap.add_argument("--colores", default=",".join(c for c in COLORES if c != "rojo"))
    a = ap.parse_args(); os.makedirs(a.salida, exist_ok=True); r = PX / 56
    P = {p: (*lee(f"{a.luces}/{p}-luz.npy"), lee(f"{a.luces}/{p}-brillo.npy")[0]) for p in ("franja", "nudo", "punta-i", "punta-d")}
    # Sombra del nudo sobre la franja: suave y apagada antes de llegar a los bordes del dibujo.
    s, f = lee(f"{a.luces}/sombra-luz.npy")[0].mean(2), P["franja"][0].mean(2)
    dentro = P["franja"][1] > 0.5
    sombra = np.where(dentro, 1 - np.clip(s / np.maximum(f, 1e-3), 0, 1), 0); sombra = np.minimum(sombra, 0.66)
    sombra = gaussian_filter(sombra, 2.2) * dentro
    x = (np.arange(sombra.shape[1]) / 56 - 8)[None, :]
    sombra *= np.clip((x + 6.4) / 1.6, 0, 1) * np.clip((6.6 - x) / 1.6, 0, 1)
    lugar, peso = {}, 0
    for col in a.colores.split(","):
        for p, (luz, alfa, br) in P.items():
            c = tenir(luz, br, alfa, col, G); al = np.clip(alfa, 0, 1)
            if p == "nudo":
                al = al * np.clip((x + 7.3) / 1.7, 0, 1)                    # nace de la franja sin que se note
                t = al + sombra * (1 - al); c = np.where(t[..., None] > 1e-4, c * (al / np.maximum(t, 1e-4))[..., None], 0); al = t
            # Sombra propia, ya dibujada: así la página no tiene que calcular filtros mientras se mueve.
            fuera = np.roll(gaussian_filter(np.clip(alfa, 0, 1), 0.34 * 56), (round(0.42 * 56), round(0.10 * 56)), (0, 1)) * 0.36
            if p == "franja": fuera *= (np.arange(fuera.shape[0]) / 56 - 4)[:, None] > 0
            if p != "franja": fuera *= np.clip(((np.arange(fuera.shape[0]) / 56 - 4)[:, None] - 1.2) / 1.2, 0, 1)
            t = al + fuera * (1 - al); c = np.where(t[..., None] > 1e-4, c * (al / np.maximum(t, 1e-4))[..., None], 0); al = t
            im = Image.fromarray((np.dstack([c, al]) * 255 + 0.5).astype(np.uint8), "RGBA")
            im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
            if p == "franja": caja = (0, 58, 8 * PX, 328)
            else:
                caja = im.getchannel("A").point(lambda v: 255 if v > 3 else 0).getbbox(); caja = (max(caja[0] - 2, 0), max(caja[1] - 2, 0), min(caja[2] + 2, im.width), min(caja[3] + 2, im.height))
            im = im.crop(caja); ruta = f"{a.salida}/{p}-{col}.webp"; im.save(ruta, quality=80, method=6, alpha_quality=88); peso += os.path.getsize(ruta)
            lugar[p] = dict(x=round(caja[0] / PX - 8, 3), y=round(caja[1] / PX - 4, 3), an=round((caja[2] - caja[0]) / PX, 3), al=round((caja[3] - caja[1]) / PX, 3))
        for p, g in (("rollo", 0.50), ("colgante", 0.80)):
            luz, alfa = lee(f"{a.luces}/{p}-luz.npy"); br, _ = lee(f"{a.luces}/{p}-brillo.npy")
            im = Image.fromarray((np.dstack([tenir(luz, br, alfa, col, g), np.clip(alfa, 0, 1)]) * 255 + 0.5).astype(np.uint8), "RGBA")
            im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox())
            if p == "colgante": im = im.resize((round(im.width * 0.62), round(im.height * 0.62)), Image.LANCZOS)
            ruta = f"{a.salida}/{p}-{col}.webp"; im.save(ruta, quality=78, method=6); peso += os.path.getsize(ruta); lugar[p] = im.size
    print(json.dumps(lugar, indent=1)); print(round(peso / 1024), "KB en total")


if __name__ == "__main__":
    main()
