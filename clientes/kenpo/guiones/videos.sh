#!/bin/bash
# Videos de la web a partir de los reels originales de la academia.
#   videos.sh carpeta-de-trabajo medios
K=$1; M=$2; O=$K/ig/orig; mkdir -p $M/clases $M/portada $K/v
T="-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart -threads 2"
tinta="format=gray,eq=contrast=1.25:brightness=0.02,format=gbrp,lutrgb=r='if(lt(val,143),22+(255-22)*val/143,255)':g='if(lt(val,143),9+(107-9)*val/143,107+(231-107)*(val-143)/112)':b='if(lt(val,143),4+(20-4)*val/143,20+(204-20)*(val-143)/112)',scale=out_color_matrix=bt709:out_range=tv,format=yuv444p"
# Pieza «Clases»: seis segundos de la clase en tinta naranja, con el final fundido en el principio.
ffmpeg -v error -y -ss 27.6 -t 6 -i $O/DeS9wk5xkuC.mp4 -filter_complex "[0:v]scale=440:-2,$tinta,setpts=PTS-STARTPTS,fps=24,split[a][b];[a]trim=0.5:6,setpts=PTS-STARTPTS[x];[b]trim=0:0.5,setpts=PTS-STARTPTS[y];[x][y]xfade=transition=fade:duration=0.5:offset=5,format=yuv420p" $T -an -c:v libx264 -preset slow -crf 30 $M/portada/clases.mp4 &
# Se quitan el afiche del comienzo y el cierre de cuenta ajena.
ffmpeg -v error -y -ss 4.6 -t 47.4 -i $O/DeDTeWQuL6C.mp4 -vf "crop=iw:ih-22,scale=480:-2,fade=t=out:st=46.6:d=0.8,format=yuv420p" -af "afade=t=in:d=0.4,afade=t=out:st=46.4:d=1" $T -c:v libx264 -preset medium -crf 28 -c:a aac -b:a 96k $M/clases/DeDTeWQuL6C.mp4 &
wait
# Este reel viene con marco negro: se recorta a la imagen.
ffmpeg -v error -y -ss 1.2 -i $O/Deep4JxRede.mp4 -vf "crop=422:768:59:80,scale=480:-2,format=yuv420p" $T -c:v libx264 -preset medium -crf 26 -c:a aac -b:a 96k $M/clases/Deep4JxRede.mp4 &
ffmpeg -v error -y -i $O/DeS9wk5xkuC.mp4 -vf "format=yuv420p" $T -c:v libx264 -preset medium -crf 29 -c:a aac -b:a 96k $M/clases/DeS9wk5xkuC.mp4 &
wait
cp $K/heroe/web/portada.mp4 $K/heroe/web/portada-m.mp4 $M/portada/
ls -la $M/clases $M/portada | awk '{print $5,$9}'
