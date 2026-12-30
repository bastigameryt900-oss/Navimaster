// La página de Al Paso. Recibe los datos de carta.json y las imágenes ya preparadas, y devuelve el HTML.
import { borde, pliegues, estrella, carro } from "./dibujos.mjs";

const pesos = (n) => "$" + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const esc = (t) => String(t).replace(/(\d) (?=ml)/g, "$1\u00a0").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

export const SALUDO = "¡Hola, Al Paso! Quisiera reservar/pedir.";

export function simbolos(iconos) {
  const plato = `<symbol id="s-plato" viewBox="-112 -112 224 224"><path d="${borde(104, 36)}" fill="#fff"/><path d="${pliegues(86, 106, 36)}" stroke="#14110E" stroke-opacity=".13" stroke-width="1.6" fill="none"/><circle r="85" fill="none" stroke="#14110E" stroke-opacity=".10" stroke-width="1.6"/></symbol>`;
  const etiqueta = `<symbol id="s-etiqueta" viewBox="-58 -58 116 116"><path d="${borde(52, 16)}" fill="currentColor"/></symbol>`;
  const estrellas = `<symbol id="s-estrella" viewBox="-10 -10 20 20"><path d="${estrella(9.5)}" fill="currentColor"/></symbol>`;
  const dibujos = Object.entries(iconos).map(([n, d]) => `<symbol id="i-${n}" viewBox="0 0 24 24">${d}</symbol>`).join("");
  return `<svg class="simbolos" width="0" height="0" aria-hidden="true" focusable="false">${plato}${etiqueta}${estrellas}${dibujos}</svg>`;
}
export const icono = (n, clase = "") => `<svg class="icono${clase ? " " + clase : ""}" width="22" height="22" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`;

const cantidad = (p, texto = "Agregar") => `<div class="cantidad" data-cantidad="${p.id}">
<button type="button" class="cantidad__menos" data-resta="${p.id}" aria-label="Quitar ${esc(p.nombre)}">${icono("menos")}</button>
<output class="cantidad__n" aria-label="Cantidad de ${esc(p.nombre)}">0</output>
<button type="button" class="cantidad__mas" data-suma="${p.id}" aria-label="Agregar ${esc(p.nombre)}, ${pesos(p.precio)}"><span>${texto}</span>${icono("mas")}</button>
</div>`;

const precio = (n) => `<span class="precio"><svg aria-hidden="true"><use href="#s-etiqueta"/></svg><b>${pesos(n)}</b></span>`;

function producto(p, img) {
  const foto = p.plato
    ? `<div class="plato${p.plato === "coca" ? " plato--coca" : ""}" data-plato><svg class="plato__borde" aria-hidden="true"><use href="#s-plato"/></svg>${img.plato(p.plato, p.alt)}</div>`
    : "";
  return `<li class="prod${p.plato ? "" : " prod--fila"}" id="${p.id}">${foto}
<div class="prod__texto"><h4>${esc(p.nombre)}</h4><p>${esc(p.detalle).replace("Coca-Cola", '<span class="junto">Coca-Cola</span>')}</p>${p.nota ? `<p class="aviso">${esc(p.nota)}</p>` : ""}</div>
${cantidad(p)}</li>`;
}

function grupo(g, img) {
  return `<section class="grupo grupo--${g.id}" aria-labelledby="g-${g.id}">
<header class="grupo__cabeza">${precio(g.productos[0].precio)}<h3 id="g-${g.id}">${esc(g.nombre)}</h3></header>
${g.plato ? `<div class="bandeja" data-plato>${img.bandeja(g.plato.archivo, g.plato.alt)}</div>` : ""}
<ul class="prods">${g.productos.map((p) => producto(p, img)).join("")}</ul>
</section>`;
}

export function pagina({ carta, img, iconos, marcas, css, js, jsonld, titulo, descripcion }) {
  const n = carta.negocio, wa = `https://wa.me/${n.whatsapp}?text=${encodeURIComponent(SALUDO)}`, tel = "tel:" + n.telefono.replace(/\s/g, "");
  const P = Object.fromEntries(carta.grupos.flatMap((g) => g.productos).map((p) => [p.id, p]));

  const etiqueta = (p, clase, nombre = p.nombre) => `<button type="button" class="ofrece ofrece--${clase}" data-suma="${p.id}"><span class="oculto">Agregar </span><span class="ofrece__nombre">${esc(nombre).replace(" Italiano", '<span class="largo"> Italiano</span>')}</span> <span class="ofrece__precio">${pesos(p.precio)}</span><span class="ofrece__mas">${icono("mas")}</span></button>`;
  const junta = (a, b) => `<li><span>${esc(a.nombre)} <i>+ Coca-Cola</i></span><button type="button" class="combo" data-combo="${a.id},${b.id}" aria-label="Agregar ${esc(a.nombre)} y Coca-Cola, ${pesos(a.precio + b.precio)}"><b>${pesos(a.precio + b.precio)}</b>${icono("mas")}</button></li>`;
  const columnas = [[], [], [], []];
  carta.fotos.forEach((f, i) => columnas[i % 4].push({ ...f, i }));

  return `<!DOCTYPE html>
<html lang="es-CL" class="sin-js">
<head>
<meta charset="utf-8">
<title>${esc(titulo)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="${esc(descripcion)}">
<link rel="canonical" href="${n.url}/">
<meta name="theme-color" content="#FFC01F">
<meta name="format-detection" content="telephone=no">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(n.nombre)}">
<meta property="og:locale" content="es_CL">
<meta property="og:url" content="${n.url}/">
<meta property="og:title" content="Sabor que te deja sin palabras | ${esc(n.nombre)}">
<meta property="og:description" content="${esc(descripcion)}">
<meta property="og:image" content="${n.url}/compartir.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Al Paso Food Truck: un completo italiano y un churrasco italiano recién hechos">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.ico" sizes="32x32">
<link rel="icon" href="icono.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<link rel="preload" href="letras/sansita-900-italic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="letras/poppins-400.woff2" as="font" type="font/woff2" crossorigin>
${img.precarga("persona-cuerpo")}
<link rel="stylesheet" href="${css}">
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>
<script type="module" src="${js}"></script>
</head>
<body>
<a class="salta" href="#carta">Ir a la carta</a>
${simbolos(iconos)}
<div class="toldo" aria-hidden="true"></div>
<header class="barra" data-barra>
<div class="barra__dentro">
<a class="marca" href="#inicio">${img.logo()}<span>Al Paso</span></a>
<nav class="menu" id="menu" aria-label="Principal"><a href="#carta">Carta</a><a href="#coca-cola">Coca-Cola</a><a href="#fotos">Fotos</a><a href="#contacto">Contacto</a></nav>
<a class="barra__pedido" href="#pedido" data-ir-pedido>${icono("bolsa")}<span>Tu pedido</span><b class="cuenta" data-cuenta hidden>0</b></a>
<button type="button" class="barra__menu" aria-expanded="false" aria-controls="menu" aria-label="Menú">${icono("menu")}</button>
</div>
</header>
<main>

<section class="ventanilla" id="inicio">
<div class="ventanilla__dentro">
<div class="ventanilla__texto">
<h1>Sabor que te deja sin <span class="mordida" data-mordida>palabras.</span></h1>
<p>Sándwiches recién hechos, directo del carro a tus manos. Churrasco, completo, barros luco y más: armados al momento, con pan caliente.</p>
<div class="botones"><a class="boton" href="#carta">Ver la carta</a><a class="boton boton--linea" href="${wa}" target="_blank" rel="noopener">${icono("whatsapp")}<span class="largo">Pedir por WhatsApp</span><span class="corto">WhatsApp</span></a></div>
</div>
<div class="escena" data-escena>
<div class="giraplato" aria-hidden="true"><svg class="giraplato__gira" viewBox="-300 -300 600 600"><defs><path id="aro" d="M0-214a214 214 0 1 1-.1 0"/></defs>
<path d="${borde(276, 40)}" fill="#fff"/><path d="${pliegues(242, 282, 40)}" stroke="#14110E" stroke-opacity=".13" stroke-width="2.4"/><circle r="240" fill="none" stroke="#14110E" stroke-opacity=".12" stroke-width="2.4"/><circle r="188" fill="none" stroke="#14110E" stroke-opacity=".08" stroke-width="2"/>
<text class="giraplato__texto"><textPath href="#aro" textLength="1330" lengthAdjust="spacing">Justo y delicioso ★ Al Paso Food Truck ★ Justo y delicioso ★ Al Paso Food Truck ★ </textPath></text></svg></div>
<div class="persona" data-persona>
${img.capa("persona-cuerpo", "persona__cuerpo", "Quien atiende el carro de Al Paso sonríe y te ofrece un completo italiano y un churrasco italiano", true)}
<div class="persona__mano persona__mano--churrasco">${img.capa("persona-churrasco", "", "", true)}</div>
<div class="persona__mano persona__mano--completo">${img.capa("persona-completo", "", "", true)}</div>
</div>
<div class="helada">${img.lata("helada__img", "Lata de Coca-Cola de 350 ml con cubos de hielo")}</div>
<svg class="flecha flecha--completo" viewBox="0 0 60 90" aria-hidden="true"><path pathLength="100" d="M14 4C4 34 12 62 40 80"/><path pathLength="100" d="M41 58 42 81 20 84"/></svg>
<svg class="flecha flecha--churrasco" viewBox="0 0 60 90" aria-hidden="true"><path pathLength="100" d="M48 4C58 32 46 62 18 78"/><path pathLength="100" d="M20 55 16 79 39 83"/></svg>
${etiqueta(P["completo-italiano"], "completo")}
${etiqueta(P["churrasco-italiano"], "churrasco")}
${etiqueta(P.bebida, "bebida", "Coca-Cola")}
</div>
</div>
<div class="meson" aria-hidden="true"></div>
</section>

<div class="mesa" data-mesa>
<div class="salsa" data-salsa aria-hidden="true"><div class="salsa__sombra"></div><div></div></div>

<section class="momento" aria-labelledby="t-momento">
<div class="momento__texto" data-m-texto><h2 id="t-momento">Hecho al momento, con harta pinta.</h2>
<p>Cada pedido se arma frente a ti, con pan recién tostado. Elige, suma y mándalo directo a WhatsApp.</p></div>
<div class="momento__foto" data-m-foto>${img.chorro("Kétchup cayendo sobre un completo italiano recién armado")}</div>
</section>

<section class="carta" id="carta" aria-labelledby="t-carta">
<div class="carta__menu" data-menu>
<header class="carta__cabeza"><h2 id="t-carta">La carta</h2>
<div class="lucas" data-lucas><p id="t-lucas">¿Con cuántas lucas andas?</p>
<div class="lucas__billetes" role="group" aria-labelledby="t-lucas">${[5000, 10000, 20000].map((b) => `<button type="button" class="billete billete--${b / 1000}" data-billete="${b}" aria-pressed="false"><span class="billete__cara"><b>${pesos(b)}</b></span></button>`).join("")}</div>
</div>
<div class="lucas__ideas" data-ideas aria-live="polite" hidden></div>
</header>
${carta.grupos.map((g) => grupo(g, img)).join("\n")}
</div>

<aside class="pedido" id="pedido" aria-labelledby="t-pedido" tabindex="-1">
<div class="pedido__ranura" aria-hidden="true"></div>
<div class="pedido__caja"><div class="pedido__sombra" aria-hidden="true"></div>
<div class="pedido__papel" data-papel>
<h2 id="t-pedido">Tu pedido</h2>
<p class="pedido__intro">Arma tu pedido y salta la fila.</p>
<p class="pedido__vacio" data-vacio>Tu pedido está vacío. Elige algo rico en la carta.</p>
<ul class="lineas" data-lineas></ul>
<p class="total" data-total-fila hidden><span>Total estimado</span><b data-total>$0</b></p>
<form class="pedido__datos" data-datos hidden>
<fieldset><legend>¿Para qué hora?</legend>
<label class="opcion"><input type="radio" name="cuando" value="coordinar" checked><span>A coordinar</span></label>
<label class="opcion"><input type="radio" name="cuando" value="hora"><span>Elegir hora</span></label>
<label class="campo campo--hora" data-hora hidden><span>Hora</span><input type="time" name="hora"></label>
</fieldset>
<label class="campo"><span>¿A nombre de quién? <i>(si quieres)</i></span><input type="text" name="nombre" autocomplete="given-name" maxlength="40"></label>
<label class="campo"><span>Observaciones <i>(si quieres)</i></span><textarea name="nota" rows="2" maxlength="280" placeholder="Ej: sin palta, harto ají, retiro en ventanilla..."></textarea></label>
</form>
<a class="boton boton--wa" data-enviar href="${wa}" target="_blank" rel="noopener">${icono("whatsapp")}<span data-enviar-texto>Escribir por WhatsApp</span></a>
<p class="pedido__nota" data-nota hidden>Tu hora es una solicitud. La confirmación llega directo por WhatsApp.</p>
<button type="button" class="vaciar" data-vaciar hidden>Vaciar pedido</button>
</div></div>
</aside>
</section>
</div>

<section class="coca" id="coca-cola" aria-labelledby="t-coca" data-coca>
<div class="coca__fija">
<div class="burbujas" aria-hidden="true">${"<i></i>".repeat(22)}</div>
<h2 id="t-coca"><span>Refrescante</span> <span>en cada trago.</span></h2>
<div class="coca__centro">
<div class="coca__plato" aria-hidden="true"><svg viewBox="-300 -300 600 600"><path d="${borde(276, 40)}" fill="#fff"/><path d="${pliegues(242, 282, 40)}" stroke="#14110E" stroke-opacity=".12" stroke-width="2.4"/><circle r="240" fill="none" stroke="#14110E" stroke-opacity=".10" stroke-width="2.4"/></svg></div>
<div class="lata" data-lata>${img.giro("Lata de Coca-Cola de 350 ml, fría y con gotas de agua")}</div>
${[1, 2, 3, 4].map((k) => img.hielo(k)).join("")}
</div>
<div class="coca__info">
<p class="coca__lema">El complemento perfecto: buena comida, buenos amigos y una Coca.</p>
<div class="coca__compra">${precio(P.bebida.precio)}<div><b>Coca-Cola</b><span>Lata <span class="largo">de </span>350 ml</span></div>${cantidad(P.bebida)}</div>
<ul class="combos">${junta(P["completo-italiano"], P.bebida)}${junta(P["churrasco-italiano"], P.bebida)}</ul>
</div>
</div>
</section>

<div class="mezclilla">
<section class="nosotros" id="nosotros" aria-labelledby="t-nosotros">
<div class="bolsillo" data-ver>
<figure class="bolsillo__foto">${img.foto("general-7", "(min-width: 900px) 420px, 74vw")}</figure>
<svg class="bolsillo__tela" viewBox="0 0 420 176" aria-hidden="true"><defs><pattern id="sarga" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0h4v4H0z" fill="#2C343D"/><path d="M0 0h1.200v4H0z" fill="#3A444E"/></pattern><linearGradient id="borde-bolsillo" x2="0" y2="1"><stop offset="0" stop-opacity="0"/><stop offset="1" stop-opacity=".5"/></linearGradient></defs>
<path d="M12-10h396V6H12z" fill="url(#borde-bolsillo)"/><path d="M4 12h412v104q0 13-12 18l-180 46q-14 4-28 0L16 134Q4 129 4 116z" opacity=".3"/>
<path d="M4 4h412v104q0 13-12 18l-180 46q-14 4-28 0L16 126Q4 121 4 108z" fill="url(#sarga)"/><path d="M4 4h412v26H4z" fill="#14181C" opacity=".28"/>
<path class="puntada" pathLength="600" d="M4 14h412M4 25h412M14 30v76q0 8 8 11l178 45q10 3 20 0l178-45q8-3 8-11V30"/><circle cx="14" cy="19" r="7"/><circle cx="406" cy="19" r="7"/><circle class="brillo" cx="12.500" cy="17.500" r="2.200"/><circle class="brillo" cx="404.500" cy="17.500" r="2.200"/></svg>
${img.parche()}
</div>
<div class="nosotros__texto"><h2 id="t-nosotros">Justo y delicioso.</h2>
<p class="grande">Hay comidas que resuelven. Y hay comidas que se quedan dando vueltas en la cabeza.</p>
<p>En Al Paso, cada sándwich sale recién hecho, directo del carro a tus manos. Una pausa rápida, un antojo bien jugado y el sabor que te acompaña donde estés.</p>
<p>El hambre no espera: cuando pega fuerte, se responde con algo que tenga presencia. Sabor directo, sin vueltas y con la actitud de Al Paso.</p></div>
</section>

<section class="fotos" id="fotos" aria-labelledby="t-fotos">
<header><h2 id="t-fotos">Así se ve. Así sabe.</h2><p>El carro, la comida y el ambiente. Toca una foto para verla en grande.</p></header>
<div class="muro" data-muro>${columnas.map((c) => `<ul>${c.map((f) => `<li><button type="button" data-foto="${f.i}" aria-label="Ver en grande: ${esc(f.titulo)}">${img.foto(f.id, "(min-width: 900px) 23vw, 46vw", f.alt)}</button></li>`).join("")}</ul>`).join("")}</div>
</section>
</div>

<section class="cierre" id="ganas" aria-labelledby="t-cierre" data-cierre>
<div class="cierre__texto"><h2 id="t-cierre">¿Vas a quedarte con las ganas?</h2>
<p>Cuando el hambre llame, responde.</p>
<a class="boton boton--grande" href="#carta" data-cierre-boton>Arma tu pedido</a></div>
${img.mano("completo", "Una mano ofrece un completo italiano con kétchup y mostaza")}
${img.mano("papas", "Una mano ofrece unas papas fritas con kétchup")}
${img.mano("cafe", "Una mano ofrece un café para llevar")}
</section>

<section class="parada" id="contacto" aria-labelledby="t-contacto" data-parada>
<div class="guirnalda" aria-hidden="true"></div>
<div class="parada__texto"><h2 id="t-contacto">Guarda el número y llega a la próxima parada.</h2>
<p>Para ubicación y disponibilidad, escríbenos directo.</p>
<p class="parada__fono"><a href="${tel}">${n.telefono}</a></p>
<ul class="enlaces">
<li><a href="${wa}" target="_blank" rel="noopener">${icono("whatsapp")}WhatsApp</a></li>
<li><a href="al-paso.vcf" download>${icono("fono")}Guardar contacto</a></li>
<li><a href="https://www.instagram.com/${n.instagram}" target="_blank" rel="noopener">${icono("instagram")}Instagram</a></li>
<li><a href="${esc(n.mapa)}" target="_blank" rel="noopener">${icono("lugar")}Ver el mapa</a></li>
</ul></div>
<div class="calle">
<div class="letrero"><p><span>Próxima parada</span><b>${esc(n.direccion)}</b></p></div>
<div class="calle__carro">${carro(img.logoRuta).replace("__WA__", marcas.whatsapp)}</div>
</div>
</section>
</main>

<footer class="pie"><div class="pie__dentro">
<p class="pie__lema">Sabor que te acompaña.</p>
<nav aria-label="Pie de página"><a href="#carta">Carta</a><a href="#fotos">Fotos</a><a href="#pedido" data-ir-pedido>Tu pedido</a><a href="https://www.instagram.com/${n.instagram}" target="_blank" rel="noopener">Instagram</a></nav>
<p class="pie__legal">© <span data-anio>${new Date().getFullYear()}</span> ${esc(n.nombre)}. Todos los derechos reservados. Coca-Cola es una marca registrada de The Coca-Cola Company.</p>
</div></footer>

<a class="barrita" href="#pedido" data-barrita data-ir-pedido hidden><span class="barrita__n" data-cuenta>0</span><span>Ver tu pedido</span><b data-total>$0</b></a>

<dialog class="visor" data-visor aria-label="Fotos de Al Paso">
<div class="visor__dentro">
<img class="visor__img" data-visor-img alt="">
<p class="visor__pie"><b data-visor-titulo></b><span data-visor-cuenta></span></p>
<button type="button" class="visor__boton visor__boton--cerrar" data-cerrar aria-label="Cerrar">${icono("equis")}</button>
<button type="button" class="visor__boton visor__boton--antes" data-antes aria-label="Foto anterior">${icono("vuelve")}</button>
<button type="button" class="visor__boton visor__boton--despues" data-despues aria-label="Foto siguiente">${icono("sigue")}</button>
</div>
</dialog>
<p class="oculto" role="status" data-aviso></p>
</body>
</html>`;
}
