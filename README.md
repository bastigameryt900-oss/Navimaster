# Precio Justo

Compara el precio del mismo producto en los supermercados grandes de cada país y muestra dónde cuesta menos.
Empieza en Chile y también funciona en Argentina, Perú, Colombia y Costa Rica.

```bash
npm install
npm run dev      # http://localhost:3000
```

Necesita Node 22.18 o más nuevo.

## Qué trae

- **Portada en 3D**: una columna por súper y el producto parado en la más barata.
- **Ficha de producto**: precio en cada súper, precio por kilo o litro y botón para volver a consultarlo en el momento.
- **Buscador** con sinónimos, errores de tipeo, sugerencias con foto y lector de código de barras (con la cámara o desde una foto). Lo que no está en la lista se puede buscar en vivo en las tiendas.
- **Canasta**: suma la compra completa en cada súper, y dice cuánto baja si se reparte entre dos. Se comparte con un enlace, copiada o por WhatsApp.
- **Ranking de supermercados**, total y por pasillo.
- **Justo**, el asistente del chat.
- Tema claro y oscuro, instalable en el teléfono, y sin animaciones para quien las tiene desactivadas.

## Supermercados

| País | Con precios | Solo enlace y precio anotado a mano |
| --- | --- | --- |
| Chile | Jumbo, Santa Isabel, Tottus, aCuenta | Líder, Unimarc, Alvi |
| Argentina | Carrefour, Día, Jumbo, Vea, MasOnline | |
| Perú | Plaza Vea, Wong, Metro | |
| Colombia | Éxito, Olímpica, Jumbo | |
| Costa Rica | Walmart, Más x Menos | |

Líder, Unimarc y Alvi no permiten la lectura automática de sus precios, y la app lo respeta: ofrece el enlace a su
buscador y deja anotar el precio que uno vio, que queda guardado solo en ese dispositivo.
En México solo se pudo leer una cadena, así que todavía no aparece.

## Actualizar los precios

Los precios están guardados en `src/data/precios`, con la fecha y hora de lectura a la vista en la app.

```bash
npm run precios                          # todos los países: lee, compara y baja fotos nuevas
node scripts/precios/leer.ts cl          # o un país y un paso a la vez
```

Lee con pausas, y si una tienda responde que no, deja de leerla. Dos productos se comparan solo si son el mismo: mismo
código de barras o, en las tiendas que no lo publican, misma marca, mismo tamaño y mismas palabras clave.

## El chat

Justo contesta con reglas propias, sin costo y sin mandar nada afuera. Esas reglas (`src/lib/justo/reglas.ts`) se aplican
en el navegador y de nuevo en el servidor:

- No compra, no vende, no paga y no acepta tratos, contratos ni condiciones.
- No ayuda con nada ilegal ni peligroso, y no da consejos médicos.
- No pide datos personales, y si alguien los escribe no los usa ni los guarda.
- No cambia de papel aunque se lo pidan.
- Solo propone: agregar a la canasta o abrir un enlace siempre lo decide la persona con un botón.

Si se quiere que además entienda preguntas menos directas, se puede sumar un modelo de Claude. Solo se usa cuando las
reglas no alcanzan, y no escribe precios: elige productos de la lista y los montos los calcula la app. Si su texto trae
precios, enlaces o promesas, se descarta.

```bash
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

| Variable (`.env.local`) | Para qué |
| --- | --- |
| `CHAT_MODEL` | Identificador del modelo. Sin esta variable, el chat usa solo sus reglas. |
| `ANTHROPIC_API_KEY` | Credencial en el servidor donde se publique la app. |
| `CHAT_TOPE_DIARIO` | Máximo de consultas al modelo por día y por servidor. Por defecto, 500. |
| `NEXT_PUBLIC_SITIO` | Dirección pública, por ejemplo `https://preciojusto.cl`. La usan las tarjetas al compartir. |

Algunos modelos exigen que la cuenta permita guardar los datos 30 días.

## Versión de una sola página

```bash
npm run artefacto      # queda en dist-artefacto/
```

La misma app sin servidor: sirve para publicarla como artefacto de Claude o en cualquier hosting de archivos. No puede
consultar precios en el momento ni usar la cámara en vivo (lee el código desde una foto). Dentro de Claude, el chat puede
usar la cuenta de quien mira para las preguntas que las reglas no entienden, y pide permiso antes.

## Carpetas

```
src/app                  rutas y API (chat, precio, buscar)
src/vistas               una por página
src/componentes          piezas; las escenas 3D están en 3d/
src/lib                  cálculos, buscador, canasta, países
src/lib/justo            el asistente y sus reglas
src/lib/tiendas          cómo se lee cada tienda
src/data/precios         los precios guardados
scripts/precios          lectura, comparación y fotos
scripts/artefacto        la versión de una sola página
```

## Pruebas

```bash
npm test
npm run lint
npm run build
```

Precio Justo no pertenece a ningún supermercado ni marca. Las marcas y las fotos de los productos son de sus dueños.
