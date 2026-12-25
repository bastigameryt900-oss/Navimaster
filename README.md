# App de Aurora Studios

La app de [aurorastudios.shop](https://aurorastudios.shop) para web, Android y iPhone: servicios y precios,
proyectos, y un armador de cotizaciones que abre WhatsApp con el mensaje listo.

Las tres versiones salen del mismo código: Next.js genera una web estática (`out/`) y
[Capacitor](https://capacitorjs.com) la empaqueta como app.

## Empezar

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # deja la web lista en out/
```

Las órdenes de Capacitor (`npx cap …`) piden Node 24 o superior.

## Actualizar servicios, precios y proyectos

Todo el contenido está en `data/catalogo.json`, copiado de la web. Cuando cambie algo en aurorastudios.shop:

```bash
npm run importar   # vuelve a leer la web
npm run promo      # rehace el video promocional con los precios nuevos (opcional)
npm run build
```

Las apps instaladas además consultan los precios de la web cada vez que se abren, así que un cambio de precio
se ve sin publicar una versión nueva. Un servicio nuevo sí necesita estos pasos.

## Publicar la web

**En Netlify**, donde ya está aurorastudios.shop: *Add new site → Import an existing project*, elige este
repositorio y publica. `netlify.toml` trae todo configurado. Después puedes ponerle un subdominio, por ejemplo
`app.aurorastudios.shop`, en *Domain management*.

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
| `npm run iconos` | Iconos de la web y de iPhone. Los de Android son vectores en `android/app/src/main/res` | — |
| `npm run laminas` | La portada fija y la imagen para compartir | Playwright |
| `npm run promo` | El video promocional, con su música | Playwright, ffmpeg y Python con numpy |
| `scripts/3d/servicios.sh` | Las animaciones 3D de los servicios | Blender como módulo (`bpy` 5.3, Python 3.13) y ffmpeg |
| `scripts/3d/portada.py` | La luz de la portada, calculada para cada altura del sol | Blender como módulo |

## Cómo está organizado

- `app/`: páginas, colores y animaciones CSS.
- `components/`: pantallas (`pantallas/`), piezas y botones (`ui/`).
- `lib/luz.ts`: el sol de la portada. Su altura es la variable `--dia`, y de ella salen todos los colores.
- `lib/movimiento.ts`: cómo se hunden y rebotan los botones.
- `lib/escena/`: el dibujo de la portada en WebGL.
- `public/licencias/`: licencias de las tipografías Archivo y Geist.
