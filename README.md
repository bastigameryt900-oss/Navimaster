# Aurora Studios

Aquí están las dos cosas:

- **El sitio, [aurorastudios.shop](https://aurorastudios.shop)**, en español, inglés y portugués: carpeta `web/`.
- **La app** para Android, iPhone y navegador: servicios y precios, proyectos, y un armador de cotizaciones que abre
  WhatsApp con el mensaje listo. Las tres versiones salen del mismo código: Next.js genera una web estática (`out/`) y
  [Capacitor](https://capacitorjs.com) la empaqueta.

Los servicios y precios de las dos salen del mismo archivo: `data/catalogo.json`.

## Empezar

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # deja la web lista en out/
```

Las órdenes de Capacitor (`npx cap …`) piden Node 24 o superior.

## El sitio aurorastudios.shop

```bash
npm run web        # lo deja en web/sitio, listo para subir
npm run web:ver    # lo abre en http://localhost:4300, con las mismas reglas que el servidor
```

Para publicarlo, arrastra la carpeta `web/sitio` a *Deploys* en el proyecto de Netlify donde está aurorastudios.shop.
Son páginas ya escritas en HTML: cargan sin esperar a los guiones, y los buscadores las leen enteras.

Tiene un diseño propio, distinto del de la app: un mundo de papel. Valparaíso se despliega como un libro al abrir la
página, cada servicio se arma desde una hoja plana y el formulario es una carta. Comparten los colores (`lib/paleta.ts`),
el logo y los precios.

- `web/textos/` tiene todos los textos, un archivo por idioma. Lo que va entre `*asteriscos*` sale destacado en el título.
- `web/partes/` son las secciones, `web/estilo/` su aspecto y `web/cliente/` lo que se mueve.
- `web/cliente/papel/` es el papel: cada figura es un molde con pliegues que se dobla y da sombra en vivo (WebGL). Si el
  equipo no puede con ellas, quedan imágenes fijas.
- `web/videos/` son los dos videos con voz, dibujados con las mismas figuras.
- Con el movimiento reducido en el teléfono o el computador, la página se queda quieta y se lee igual.

Las imágenes y los videos se rehacen con estas órdenes, que usan los navegadores de Playwright y, los videos, `ffmpeg`:

```bash
npm run web:fotos      # las imágenes fijas de cada figura
npm run web:videos     # los dos videos con voz (con `-- proceso` o `-- servicios`, solo uno)
```

## Cambiar precios, servicios y proyectos

1. Cambia el número en `data/catalogo.json`, y la fecha de `actualizado`.
2. `npm run explicacion` rehace el video que explica los servicios en la app: la voz dice los precios nuevos. Después,
   `npm run web:videos -- servicios` pone esa voz en el del sitio y acomoda los dibujos. `npm run promo` rehace el video
   promocional de la app.
3. `npm run web` para el sitio y `npm run build` para la app.

Las apps instaladas consultan los precios del sitio cada vez que se abren, así que un cambio de precio se ve sin publicar
una versión nueva, siempre que la opción se siga llamando igual. Un servicio nuevo sí necesita una versión nueva, y además
sus textos en `web/textos/`, su color en `web/datos.ts` y `lib/catalogo.ts`, su animación en la app (`scripts/3d/servicios.py`)
y su figura de papel en el sitio (`web/cliente/papel/modelos.ts`).

## Cambiar lo que dicen los videos con voz

Son dos: «Cómo trabajamos» y la explicación de cada servicio, que en el sitio y en la app se abre con «Ver explicación».
Lo que dice la voz está en `data/guion-proceso.json` y `data/guion-servicios.json`, escena por escena. Cambia el texto y corre:

```bash
export MODELOS=/ruta/a/los/modelos PYTHON=/ruta/a/python
npm run proceso        # «Cómo trabajamos»
npm run explicacion    # la explicación de los servicios
```

Con eso se graba otra vez la voz, y la música, los dibujos, los subtítulos y los capítulos se acomodan solos a lo
que dura cada frase. Cada uno tarda unos cinco minutos. Con `COPIA=video.mp4` guarda además uno de 1080 × 1920, para publicarlo.
El sitio usa la misma voz con sus propios dibujos: al terminar, corre `npm run web:videos`.

- Lo que va entre `[corchetes]` aparece dibujado justo cuando la voz lo dice. Si el dibujo debe decir otra cosa, va
  después de una barra: `[todo funcione|todo funciona]`.
- `{web-1}` es el precio de esa opción en `data/catalogo.json`: la voz lo dice y el video lo muestra.
- `se_lee` corrige cómo se pronuncia algo: «V Región» se dice «Quinta Región».
- `voz.quien` elige la voz: de 0 a 4 son de mujer y de 5 a 9, de hombre. `voz.ritmo` es la velocidad.
- `escena` elige el dibujo: `hola`, `charla`, `piezas`, `productos`, `entrega`, `compromisos`, `servicio` o `cierre`.
- En la explicación, `en` y `pt` son los subtítulos para el sitio en inglés y portugués: una línea por cada frase.

La voz es sintética y se graba sin internet, con dos modelos abiertos. Al principio de `scripts/video/voz.py` dice
cuáles son y de dónde se bajan.

## El video publicitario

Es vertical, dura 44 segundos y lo cuentan dos voces que se turnan. El texto está en `data/guion-anuncio.json`, con las
mismas reglas del video de «Cómo trabajamos»; además, cada escena dice cuál de las dos `voces` habla.

```bash
npm run build      # el teléfono del anuncio muestra esta app, filmada cuadro a cuadro
MODELOS=/ruta/a/los/modelos PYTHON=/ruta/a/python npm run anuncio -- anuncio.mp4
```

Los precios salen de `data/catalogo.json`, tanto los que se dicen como los que se ven; el pedido de WhatsApp y su total son
los que arma la app mientras se la filma. Si cambias un precio, basta con repetir las dos órdenes.

La portada es una escena en 3D con la app. Sus textos («Próximamente», «Nuestra app»…) están al final de `scripts/3d/portada.py`.
Demora unos tres minutos; con `BOCETO=1` sale chica y en segundos, para probar. Usa la filmación del anuncio, así que
las dos órdenes tienen que compartir la carpeta `TALLER`.

```bash
TALLER=/ruta/al/taller PYTHON=/ruta/a/python npm run portada -- portada.png
PYTHON=/ruta/a/python node scripts/video/con-portada.mjs portada.png anuncio.mp4 anuncio-con-portada.mp4
```

La segunda la pone al comienzo del video, durante un segundo, para que salga de miniatura donde no se puede subir una imagen.

## Las fotos de producto

Cada servicio es un producto de vitrina, con su envase y su precio, fotografiado en un set de estudio. Todo está hecho en
3D: no son fotos de cámara. Salen siete (una por servicio y la repisa con todos), en publicación, historia, cuadrada para
el catálogo de WhatsApp y sin texto, más un texto por foto para copiar y pegar.

```bash
PYTHON=/ruta/a/python LETRAS=/ruta/a/las/letras CUADROS=/ruta/a/las/imágenes bash scripts/fotos/todo.sh carpeta/
```

Los precios salen de `data/catalogo.json`. Si cambias uno, `SOLO_TEXTOS=1` rehace las etiquetas en segundos sin repetir
las fotos; la repisa es la excepción, porque los lleva impresos: agrega `grupo` al final de la orden normal.

- `artes.mjs` imprime los envases, `envases.py` los arma y `fotos.py` los pone en el set, con su luz y su cámara.
- `carteles.mjs` escribe los títulos y las etiquetas de precio, y `componer.py` los junta con la foto.
- `LETRAS` lleva `anybody.ttf`, `rubik.ttf` y `marcador.ttf` (Permanent Marker), las tres de Google Fonts.
- `CUADROS` lleva las escenas de la película de los Reels; al lado va `pantalla.png`, el sitio que muestra el teléfono.

## El reel con el trabajo del estudio

Es vertical, dura 26 segundos y muestra las páginas de Al Paso, Kenpo Power Evolution y aurorastudios.shop, cada una en
un teléfono vestido de su negocio; después pasan las fotos de producto con sus precios. El texto está en
`data/guion-reel.json`, con las mismas reglas del video de «Cómo trabajamos».

```bash
export TALLER=/ruta/al/taller PYTHON=/ruta/a/python MODELOS=/ruta/a/los/modelos

# Una sola vez, con la carpeta que dejaron las fotos de producto (fotos=…):
ARTES=$fotos/artes TELA=/ruta/a/altura.npy bash scripts/fotos/telefonos.sh $TALLER/3d
node scripts/fotos/carteles.mjs /ruta/a/las/letras $TALLER/carteles
$PYTHON scripts/fotos/capas.py $fotos/fotos $TALLER/carteles $TALLER/fotos

node scripts/video/paginas.mjs $TALLER/paginas   # filma las páginas
npm run reel -- reel.mp4                          # el video y su portada
```

Los teléfonos sirven para cualquier página: si una cambia, basta con filmarla de nuevo (`paginas.mjs $TALLER/paginas alpaso`)
y repetir la última orden. Los precios salen de `data/catalogo.json`; los de la repisa van impresos en su foto.

- `paginas.mjs` recorre cada página con toques de verdad y deja borrosas las caras de las fotos de grupo. No se guarda
  en el repositorio nada de lo que filma.
- `reel.html` pone cada cuadro de la página en la pantalla del teléfono y arma las transiciones.
- `musica-reel.py` compone la música, que cambia con cada negocio, y calza los sonidos con lo que se ve.

## El video que explica cada servicio

Es vertical, dura 84 segundos y se llama «Con todas sus letras»: cada servicio es un envase que se da vuelta y muestra su
etiqueta en grande, con qué es, qué trae y cuánto cuesta. Lo cuentan dos voces. El texto está en `data/guion-letras.json`:
en `escenas`, lo que se dice, con las mismas reglas del video de «Cómo trabajamos»; en `etiquetas`, lo que se lee.

```bash
export TALLER=/ruta/al/taller PYTHON=/ruta/a/python MODELOS=/ruta/a/los/modelos

# Una sola vez, con las mismas LETRAS y CUADROS de las fotos de producto: cerca de una hora y media.
LETRAS=/ruta/a/las/letras CUADROS=/ruta/a/las/imágenes bash scripts/fotos/giros.sh $TALLER

npm run letras -- letras.mp4      # el video y su portada, en unos diez minutos
```

Los precios salen de `data/catalogo.json`. Las etiquetas se escriben al momento de armar el video, así que para cambiar un
precio o un texto basta con repetir la última orden; si cambia algo que se dice, hay que borrar antes `tiempos.json` del taller.

- `etiquetas.js` y `etiquetas.css` son la etiqueta: el marcador, los imanes y los precios se ponen cuando la voz los nombra.
- `giros.py` filma los envases que llegan, giran y se van; `etiquetas.mjs` imprime las etiquetas que llevan mientras giran.
- `letras.html` junta todo: pone la etiqueta sobre el envase quieto, mueve la cámara y hace funcionar la lupa.
- `musica-letras.py` compone la música, que cambia de tono y de instrumento con cada servicio, y los sonidos.

## Términos, privacidad y cookies

Los del sitio están en `web/textos/`, en los tres idiomas. La app los lleva dentro, en `data/legal.json`, para leerlos
sin conexión: son los mismos en español, así que si cambias uno, cambia el otro. Lo propio de la app (qué guarda el
teléfono y qué no) va aparte, en `lib/legal.ts`.

## Logos

```bash
npm run logos -- carpeta/     # seis logos nuevos y el actual, en SVG, PNG y con animación
```

Los dibujos están en `scripts/logos/simbolos.mjs`. Para usar otro en la app, cambia `lib/logo.ts` y corre `npm run iconos`.

## Publicar la app en el navegador

**En Netlify**: *Add new site → Import an existing project*, elige este repositorio y publica. `netlify.toml` trae todo
configurado. Es un sitio aparte de aurorastudios.shop: ponle un subdominio, por ejemplo `app.aurorastudios.shop`, en
*Domain management*.

**En cualquier otro hosting**, sube la carpeta `out/` a la raíz de un dominio o subdominio. Indica la dirección al
compilar, para que funcione la imagen que aparece al compartir el enlace:

```bash
SITIO=https://app.aurorastudios.shop npm run build
```

En iPhone y Android se puede instalar desde el navegador y abre sin conexión.

## Android

Hace falta el SDK de Android y Java 21.

```bash
npm run build && npx cap sync android
cd android && ./gradlew assembleRelease     # APK en app/build/outputs/apk/release/
cd android && ./gradlew bundleRelease       # AAB para Google Play
```

La firma no está en el repositorio. Crea `android/firma.properties` con los datos de tu llave:

```properties
almacen=/ruta/a/aurora-studios.keystore
alias=aurora
clave=…
```

Guarda esa llave: sin ella no se pueden publicar actualizaciones de la misma app. En cada versión nueva, sube
`versionCode` y `versionName` en `android/app/build.gradle`.

## iPhone

Se compila en un Mac con Xcode y una cuenta de Apple Developer.

```bash
npm run build && npx cap sync ios && npx cap open ios
```

En Xcode elige tu equipo en *Signing & Capabilities* y usa *Product → Archive* para subirla a App Store.

## Imágenes y videos

Todo está hecho con código, sin bancos de imágenes. Solo hace falta volver a generarlo si cambias el diseño.

| Orden | Qué hace | Necesita |
| --- | --- | --- |
| `npm run iconos` | Los iconos y la pantalla de carga de la web, iPhone y Android | — |
| `npm run laminas` | El anillo de la portada en imagen fija y la imagen para compartir | Playwright |
| `npm run proceso` | El video con voz de «Cómo trabajamos» | Playwright, ffmpeg y Python con numpy, scipy, soundfile y sherpa-onnx |
| `npm run explicacion` | El video con voz que explica cada servicio y sus precios | Lo mismo que `proceso` |
| `npm run web:fotos` | Las imágenes fijas de las figuras de papel del sitio y las que salen al compartirlo (`-- compartir`) | Playwright |
| `npm run web:videos` | Los dos videos con voz del sitio, con la voz de los de la app | Playwright y ffmpeg |
| `npm run promo` | El video promocional, con su música | Playwright, ffmpeg y Python con numpy |
| `npm run anuncio` | El video publicitario a dos voces | Lo mismo que `proceso`, y la app compilada en `out/` |
| `npm run portada` | La portada del video publicitario | El anuncio ya hecho, Playwright y Python con Blender (`bpy`), fontTools, brotli y skia-pathops |
| `npm run reel` | El reel con el trabajo del estudio y su portada | Lo mismo que `proceso`, y Python con Blender (`bpy` 5.3), shapely y Pillow |
| `npm run logos` | Los logos en todos sus formatos | Playwright y ffmpeg |
| `scripts/fotos/todo.sh` | Las fotos de producto, sus etiquetas de precio y sus textos | Playwright y Python con Blender (`bpy` 5.3), numpy, scipy, shapely y Pillow |
| `scripts/3d/servicios.sh` | Las animaciones 3D de los servicios | Blender como módulo (`bpy` 5.3, Python 3.13), ffmpeg y la letra Anybody en `.ttf` |

## Cómo está organizado

- `app/`: páginas, estilos y animaciones CSS.
- `components/`: pantallas (`pantallas/`), piezas y botones (`ui/`).
- `lib/paleta.ts`: los colores de la marca y qué color lleva cada servicio.
- `lib/logo.ts`: el dibujo del logo, el mismo en la app, los iconos y los videos.
- `lib/luz.ts`: el día y la noche. Los mueve la variable `--dia`, y de ella salen los colores de cada página.
- `lib/movimiento.ts`: cómo se hunden los botones y la ola de colores que los recorre.
- `lib/escena/`: el anillo 3D de la portada, en WebGL.
- `web/`: el sitio aurorastudios.shop. De lo de arriba usa solo los colores, el logo y los datos.
- `public/licencias/`: licencias de las tipografías Anybody y Rubik.
