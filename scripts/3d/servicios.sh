#!/usr/bin/env bash
# Calcula los bucles de los servicios y los guarda en public/media.
#   PYTHON=…/bin/python FUENTES=… bash scripts/3d/servicios.sh /tmp/cuadros
# Cada bucle empieza en su mejor momento: es el mismo cuadro que la imagen fija.
set -euo pipefail
cd "$(dirname "$0")"
salida=${1:?carpeta para los cuadros}
fuera=../../public/media
declare -A inicio=([bots]=58 [web]=20 [apps]=17 [reels]=30 [video]=73 [medida]=58)
n=96
for s in ${SERVICIOS:-bots web apps reels video medida}; do
  mkdir -p "$salida/$s"
  "${PYTHON:-python3}" servicios.py --cual "$s" --salida "$salida/$s" --cuadros $n --lado "${LADO:-720}" --muestras "${MUESTRAS:-32}" --fuentes "${FUENTES:?carpeta con anybody.ttf}" >"$salida/$s.log" 2>&1
  orden=$(mktemp -d)
  for ((i = 0; i < n; i++)); do ln -s "$salida/$s/$(printf %04d $(((i + inicio[$s]) % n))).png" "$orden/$(printf %04d $i).png"; done
  ffmpeg -y -loglevel error -framerate 24 -i "$orden/%04d.png" -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
    -c:v libx264 -profile:v high -preset slower -crf 21 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart "$fuera/$s.mp4"
  ffmpeg -y -loglevel error -i "$orden/0000.png" -c:v libwebp -quality 88 "$fuera/$s.webp"
  rm -r "$orden"
  echo "$s $(date +%T) $(du -k "$fuera/$s.mp4" | cut -f1) KB"
done
