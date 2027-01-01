"""Ajusta el tinte de cada papel hasta que en la foto se vea el color de la marca. Escribe papeles.json.
  python scripts/fotos/calibrar.py <artes> <letras> <carpeta temporal> [foto,foto…]
"""

import json
import os
import sys

CARPETA = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, CARPETA)

import fotos  # noqa: E402
import taller  # noqa: E402
from revelar import revelar  # noqa: E402
from taller import *  # noqa: E402,F403

PAPEL = {"web": "amarillo", "apps": "celeste", "reels": "rojo", "video": "verde", "bots": "azul", "medida": "naranja"}

if __name__ == "__main__":
    artes, letras, tmp = sys.argv[1:4]
    taller.ARTES = artes
    fotos.piezas.FUENTES = letras
    for foto in sys.argv[4].split(",") if len(sys.argv) > 4 else PAPEL:
        color = PAPEL[foto]
        meta = np.array(lineal(C[color]))
        tinte = meta.copy()
        for paso in range(3):
            taller.PAPELES[color] = [float(x) for x in tinte]
            sala(200, 20)
            fotos.FOTOS[foto]()
            ruta = os.path.join(tmp, f"calibra-{foto}")
            render(ruta + ".exr", exr=True)
            im = np.asarray(revelar(leer_exr(ruta + ".exr")[..., :3], grano=0), float) / 255
            h, w, _ = im.shape
            visto = lineal_de(im[int(h * 0.17) : int(h * 0.29), int(w * 0.08) : int(w * 0.92)].reshape(-1, 3).mean(0))
            print(foto, paso, "meta", np.round(a_srgb(meta) * 255).astype(int), "visto", np.round(a_srgb(visto) * 255).astype(int), flush=True)
            tinte = np.clip(tinte * (np.maximum(meta, 0.004) / np.maximum(visto, 0.004)) ** 0.85, 0.002, 0.98)
        salida = os.path.join(CARPETA, "papeles.json")
        todo = json.load(open(salida)) if os.path.exists(salida) else {}
        todo[color] = [round(float(x), 4) for x in tinte]
        json.dump(todo, open(salida, "w"), indent=1)
