# Cristal Group

La página de https://cristalgroupchile.cl, hecha desde cero. Es HTML, CSS y JavaScript sin dependencias: se sube la carpeta `sitio/` y listo.

```
npm run cristal       # arma clientes/cristal/sitio
npm run cristal:ver   # la muestra en http://localhost:4182
```

## La idea

El logo es el patio. La página abre con el logo de Cristal Group, que se levanta y se convierte en un patio en 3D: la gota azul es la piscina; la casa, la casa; la hoja, el jardín, y la llave, el taller. Al bajar se recorre ese mismo patio, del agua verde al agua cristalina, y el día avanza hasta que se encienden las luces.

## Cambiar algo

| Qué | Dónde |
| --- | --- |
| Teléfono, comunas, servicios, pasos, consejos y preguntas | `textos.json` |
| Los demás textos | `fuente/pagina.mjs` |
| Colores y tamaños | `fuente/estilo.css` |
| Fotos | `medios/fotos/` (mismo nombre y mismas medidas) |
| Qué muestra el patio en cada sección | `fuente/js/vistas.js` |

Después de cambiar algo, `npm run cristal` y se vuelve a subir `sitio/`.

## Subirla a Netlify

En el proyecto de Cristal Group, abrir **Deploys** y arrastrar la carpeta `sitio` al recuadro del final de la página. Si se parte de un .zip, primero hay que descomprimirlo. El recuadro no aparece cuando el proyecto está conectado a un repositorio de Git: ahí se actualiza desde el repositorio.

`_headers`, `404.html`, `robots.txt` y `sitemap.xml` ya vienen dentro de la carpeta. Los enlaces antiguos (`#piscinas`, `#cotiza` y los demás) siguen funcionando.

## Cómo está hecho el 3D

- `3d/patio.py` arma el patio en Blender, hornea las luces (día, tarde y noche) y `3d/empacar.py` lo deja en `medios/3d/`.
- `fuente/js/gl.js` y `mundo.js` lo dibujan con WebGL 2, sin librerías: agua que responde al toque, reflejos, pasto, sombras y el mapa en relieve.
- `fuente/js/camino.js` une la página con el patio. Cada sección dice en `data-vista` qué se ve; `data-pega`, si el patio sube con ella, y `data-velo`, qué texto no se puede tapar.
- Si el equipo no alcanza a dibujarlo fluido, baja la resolución solo. Sin WebGL, o sin el modelo, se muestran imágenes del mismo patio (`medios/generado/estampas/`).
- Con «reducir movimiento» activado en el equipo no hay viajes ni animaciones.

## De dónde sale cada imagen

- `medios/fotos/`: las fotos de trabajos del sitio anterior. `medios/profundidad/` es su relieve calculado, para el efecto de profundidad.
- `medios/logo-cristal-group.svg`: el logo original, redibujado en vectores (`guiones/logo.py`).
- `medios/3d/relieve.webp`: la zona entre Concón, Quillota y Villa Alemana. Terrain Tiles de Mapzen, con datos SRTM de NASA y USGS (`guiones/relieve.py`).
- `medios/generado/`: íconos, imagen para compartir y respaldo sin 3D (`guiones/iconos.mjs`, con la copia de prueba corriendo).
- `publico/letra/`: Geologica, con su licencia libre (OFL).

`guiones/vista.mjs` prepara una copia para la vista previa en Claude.
