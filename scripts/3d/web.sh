#!/usr/bin/env bash
# Calcula las imágenes 3D sueltas de la web y las guarda en web/publico/img.
#   PYTHON=…/bin/python FUENTES=carpeta-con-anybody.ttf bash scripts/3d/web.sh /tmp/taller [cuáles…]
set -euo pipefail
cd "$(dirname "$0")"
taller=${1:?carpeta de trabajo}
shift
fuera=../../web/publico/img
mkdir -p "$taller" "$fuera"
py=${PYTHON:-python3}
# El mejor momento de cada servicio, el mismo que abre su bucle.
declare -A momento=([bots]=0.604 [web]=0.208 [apps]=0.177 [reels]=0.3125 [video]=0.76 [medida]=0.604)
todas=(conversar definir construir entregar precio boleta calendario carpeta pregunta gajo-rojo gajo-amarillo gajo-azul gajo-celeste gajo-naranja gajo-verde bots web apps reels video medida ciudad)
for cual in "${@:-${todas[@]}}"; do
  if [[ $cual == ciudad ]]; then
    # Valparaíso, de día y de noche, y lo que se mueve aparte.
    for capa in lejos cerca lejos-noche cerca-noche bote velero ascensor; do
      "$py" valparaiso.py --capa "${capa%-noche}" --noche "$([[ $capa == *-noche ]] && echo 1 || echo 0)" --muestras "${MUESTRAS:-64}" --salida "$taller/$capa.png" >"$taller/$capa.log" 2>&1
      "$py" - "$taller/$capa.png" "$fuera/ciudad-$capa.webp" <<'PY'
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert("RGBA")
if im.width == im.height:  # Las piezas sueltas, sin el aire de los bordes.
    im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox())
    im.thumbnail((300, 300), Image.LANCZOS)
im.save(sys.argv[2], quality=80, method=6, alpha_quality=88)
if im.width > 1200:
    im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(sys.argv[2].replace(".webp", "-1200.webp"), quality=80, method=6, alpha_quality=88)
print(sys.argv[2].split("/")[-1], im.size)
PY
    done
    continue
  fi
  if [[ -n ${momento[$cual]:-} ]]; then
    "$py" servicios.py --cual "$cual" --suelta "${momento[$cual]}" --lado "${LADO:-720}" --muestras "${MUESTRAS:-96}" --fuentes "$FUENTES" --salida "$taller/$cual.png"
    nombre=servicio-$cual
  else
    "$py" objetos.py --cual "$cual" --lado "${LADO:-720}" --muestras "${MUESTRAS:-96}" --fuentes "$FUENTES" --salida "$taller/$cual.png"
    nombre=$cual
  fi >"$taller/$cual.log" 2>&1
  # Sin el aire de los bordes, para que ocupe lo que mide.
  "$py" - "$taller/$cual.png" "$fuera/$nombre.webp" "$cual" <<'PY'
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert("RGBA")
x0, y0, x1, y1 = im.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox()
m = 6
im = im.crop((max(0, x0 - m), max(0, y0 - m), min(im.width, x1 + m), min(im.height, y1 + m)))
tope = 200 if sys.argv[3].startswith("gajo") else 560
im.thumbnail((tope, tope), Image.LANCZOS)
im.save(sys.argv[2], quality=86, method=6, alpha_quality=90)
print(sys.argv[2].split("/")[-1], im.size)
PY
done
