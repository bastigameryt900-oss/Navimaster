"""Ordena lo que dejó componer.py para publicarlo.
  python scripts/fotos/entrega.py <carpeta de componer.py> <carpeta de salida>
Deja una carpeta por formato, las cuadradas para el catálogo de WhatsApp, un texto por foto para copiar y pegar, y todo en un zip.
Los textos y los precios salen de data/catalogo.json.
"""

import json
import os
import shutil
import sys
import zipfile

from PIL import Image, ImageCms

AQUI = os.path.dirname(os.path.abspath(__file__))
PERFIL = ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB")).tobytes()
WHATSAPP, WEB = "+56 9 2099 9516", "aurorastudios.shop"
# Foto, nombre del archivo y a qué altura de la foto de 1080 × 1920 queda el centro del producto.
FOTOS = [
    ("grupo", "1-repisa", None),
    ("web", "2-paginas-web", 955),
    ("apps", "3-apps", 965),
    ("reels", "4-reels", 950),
    ("video", "5-videos-youtube", 925),
    ("bots", "6-bots-discord", 935),
    ("medida", "7-proyecto-a-medida", 905),
]


def textos():
    servicios = {s["id"]: s for s in json.load(open(os.path.join(AQUI, "../../data/catalogo.json"), encoding="utf-8"))["servicios"]}

    def precio(servicio, opcion):
        return f"${servicios[servicio]['opciones'][opcion]['precio']:,}".replace(",", ".")

    return {
        "grupo": "¿Qué te llevas? Páginas web, apps, Reels, videos para YouTube, bots de Discord y proyectos a medida.",
        "web": f"Tu página web, lista para abrir. Se ve bien en celulares, te escriben directo por WhatsApp e incluye SEO técnico básico.\nCon dominio: {precio('web', 0)}\nCon dominio .cl: {precio('web', 1)}",
        "apps": "Aplicaciones móviles a medida, con tu marca y las pantallas y funciones que necesitas. Para Android, iPhone o ambos.",
        "reels": f"Reels en vertical, listos para publicar.\nEdición de lo que ya grabaste: {precio('reels', 0)}\nCreación del video completo: {precio('reels', 1)}",
        "video": f"Videos largos para tu canal de YouTube, listos para publicar.\nEdición de lo que ya grabaste: {precio('video', 0)}\nCreación del video completo: {precio('video', 1)}",
        "bots": f"Un bot para tu servidor de Discord: comandos a medida, moderación, roles y bienvenidas.\nSin hosting: {precio('bots', 0)}\nCon hosting, para que funcione 24/7: {precio('bots', 1)}",
        "medida": "¿Tienes una idea distinta? Integraciones, automatizaciones o algo que no está en la lista. Cuéntanos y lo cotizamos a medida.",
    }


if __name__ == "__main__":
    origen, salida = sys.argv[1:3]
    archivos = []

    def ruta(*partes):
        archivos.append(os.path.join(salida, *partes))
        os.makedirs(os.path.dirname(archivos[-1]), exist_ok=True)
        return archivos[-1]

    for foto, nombre, centro in FOTOS:
        shutil.copyfile(f"{origen}/{foto}-post.jpg", ruta("publicacion", nombre + ".jpg"))
        shutil.copyfile(f"{origen}/{foto}-historia.jpg", ruta("historia", nombre + ".jpg"))
        shutil.copyfile(f"{origen}/{foto}-limpia.jpg", ruta("sin-texto", nombre + ".jpg"))
        if centro:
            limpia = Image.open(f"{origen}/{foto}-limpia.jpg")
            lado = limpia.width
            arriba = round((centro - 540) * lado / 1080)
            cuadrada = limpia.crop((0, arriba, lado, arriba + lado)).resize((1080, 1080), Image.LANCZOS)
            cuadrada.save(ruta("catalogo-whatsapp", nombre + ".jpg"), quality=94, subsampling=0, optimize=True, icc_profile=PERFIL)

    escritos = textos()
    with open(ruta("textos-para-publicar.txt"), "w", encoding="utf-8") as f:
        f.write("TEXTOS PARA PUBLICAR\nUno por foto, para copiar y pegar.\n")
        for foto, nombre, _ in FOTOS:
            f.write(f"\n\n{nombre}\n{'-' * len(nombre)}\n{escritos[foto]}\nEscríbenos por WhatsApp al {WHATSAPP} o entra a {WEB}\n")

    paquete = os.path.join(salida, "aurora-fotos-de-producto.zip")
    with zipfile.ZipFile(paquete, "w", zipfile.ZIP_STORED) as z:
        for a in archivos:
            z.write(a, os.path.join("aurora-fotos-de-producto", os.path.relpath(a, salida)))
    print(len(archivos), "archivos,", round(os.path.getsize(paquete) / 1e6, 1), "MB")
