#!/bin/bash
# Todo lo que se dibuja en 3D para el video de las etiquetas (scripts/video/letras.mjs): los envases que llegan, se dan
# vuelta y se van, los imanes, la lupa y los papeles de fondo. En total, cerca de una hora y media sin tarjeta gráfica.
#
#   PYTHON=…/bin/python LETRAS=carpeta CUADROS=carpeta scripts/fotos/giros.sh taller
#
# PYTHON tiene bpy; LETRAS, los .ttf de Anybody y Rubik, y CUADROS, las imágenes que van en las cajas: los mismos de todo.sh.
# Lo que ya está hecho no se repite: para rehacer algo, hay que borrarlo antes.
set -euo pipefail
aqui=$(cd "$(dirname "$0")" && pwd)
taller=$(realpath -m "$1")
artes=$taller/artes sale=$taller/3d
mkdir -p "$artes" "$sale"
blender() { "${PYTHON:-python3}" "$aqui/$@"; }
falta() { [ ! -e "$sale/$1" ]; }

[ -e "$artes/iconos.json" ] || node --experimental-strip-types --no-warnings "$aqui/artes.mjs" "${LETRAS:?carpeta con las letras}" "${CUADROS:?carpeta con las imágenes}" "$artes"
falta lupa.webp && blender giros.py --que lupa --artes "$artes" --salida "$sale"
# Los imanes van primero porque también salen impresos en las etiquetas.
falta iman-estrella-amarillo.webp && blender giros.py --que imanes --artes "$artes" --salida "$sale"
[ -e "$artes/etiqueta-blanca.png" ] || OBREROS=1 TALLER=$taller node "$aqui/../video/etiquetas.mjs" "$artes"
for id in web apps bots reels video medida; do
  falta "$id-atras-00.webp" && blender giros.py --que "$id" --toma atras --ancho 2200 --artes "$artes" --salida "$sale"
  for toma in entra:09 vuelta:09 sale:04; do
    falta "$id-${toma%:*}-${toma#*:}.webp" && blender giros.py --que "$id" --toma "${toma%:*}" --artes "$artes" --salida "$sale"
  done
done
falta papel-celeste.jpg && blender telefonos.py --traje papeles --cuadros azul,rojo,amarillo,naranja,verde,celeste --ancho 1300 --salida "$sale"
echo "Listo: $(ls "$sale" | wc -l) imágenes en $sale"
