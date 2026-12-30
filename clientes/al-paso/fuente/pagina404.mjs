export const pagina404 = ({ n, css, dibujos: { borde, pliegues } }) => `<!DOCTYPE html>
<html lang="es-CL">
<head>
<meta charset="utf-8">
<title>Página no encontrada | ${n.nombre}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#FFC01F">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/icono.svg" type="image/svg+xml">
<link rel="stylesheet" href="/${css}">
</head>
<body class="nada">
<div class="toldo" aria-hidden="true"></div>
<main>
<div class="nada__plato" aria-hidden="true"><svg viewBox="-112 -112 224 224"><path d="${borde(104, 36)}" fill="#fff"/><path d="${pliegues(86, 106, 36)}" stroke="#14110E" stroke-opacity=".13" stroke-width="1.6" fill="none"/><circle r="85" fill="none" stroke="#14110E" stroke-opacity=".1" stroke-width="1.6"/></svg></div>
<h1>Este plato está vacío.</h1>
<p>La página que buscas no existe o cambió de lugar.</p>
<p class="botones"><a class="boton" href="/#carta">Ver la carta</a><a class="boton boton--linea" href="/">Ir al inicio</a></p>
</main>
</body>
</html>`;
