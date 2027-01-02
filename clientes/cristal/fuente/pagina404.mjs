export const pagina404 = ({ d, css, logo }) => `<!doctype html>
<html lang="es-CL">
<head>
<meta charset="utf-8">
<title>Página no encontrada | ${d.nombre}</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#22c7f2">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/${css}">
</head>
<body class="nada">
<main>
<a class="nada__marca" href="/" aria-label="Cristal Group, ir al inicio">${logo}</a>
<h1 class="titulo">Esta piscina está vacía.</h1>
<p>La página que buscas no existe o cambió de lugar.</p>
<p class="botones"><a class="boton boton--sol" href="/">Ir al inicio</a><a class="boton boton--claro" href="/#cotiza">Cotiza aquí</a></p>
</main>
<img class="nada__patio" src="/estampas/trabajos-preparacion-d.webp" alt="" width="1440" height="900">
</body>
</html>`;
