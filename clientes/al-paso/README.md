# Al Paso Food Truck

La página de https://alpasofoodtruck.shop, hecha desde cero. Es HTML, CSS y JavaScript sin dependencias: se sube la carpeta `sitio/` y listo.

```
npm run alpaso       # arma clientes/al-paso/sitio
npm run alpaso:ver   # la muestra en http://localhost:4180
```

## Cambiar algo

| Qué | Dónde |
| --- | --- |
| Precios, productos, textos de la carta, teléfono, dirección | `carta.json` |
| Los demás textos | `fuente/pagina.mjs` |
| Colores y tamaños | `fuente/estilo.css` |
| Fotos | `medios/fotos/` (mismo nombre y mismas medidas) |

Después de cambiar algo, `npm run alpaso` y se vuelve a subir `sitio/`.

## Subirla a Netlify

En el proyecto de Al Paso, abrir **Deploys** y arrastrar la carpeta `sitio` al recuadro del final de la página. Si se parte de un .zip, primero hay que descomprimirlo. El recuadro no aparece cuando el proyecto está conectado a un repositorio de Git: ahí se actualiza desde el repositorio.

`_headers` y `404.html` ya vienen dentro de la carpeta.

## De dónde sale cada imagen

- `medios/fotos/`: las 15 fotos del sitio anterior.
- `medios/recortes/`: recortes de esas mismas fotos (persona, manos y platos), con el fondo quitado.
- `medios/coca/`: la Coca-Cola, creada en 3D con Blender. `3d/etiqueta.mjs` dibuja la etiqueta, `3d/lata.py` hace la lata, el hielo y el mesón, y `guiones/tomas.py` los deja listos. Coca-Cola es una marca de The Coca-Cola Company.
- `medios/generado/`: íconos e imagen para compartir (`guiones/iconos.mjs`, con la página corriendo).
- `publico/img/`: texturas de acero y mezclilla y la máscara del chorro de kétchup (`guiones/*.py`).
- `publico/letras/`: Sansita, Poppins y Spline Sans Mono, con su licencia libre (OFL).

`guiones/vista.mjs` prepara una copia para la vista previa en Claude.
