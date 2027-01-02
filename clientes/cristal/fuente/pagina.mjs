// El HTML de cristalgroupchile.cl. Los textos salen de textos.json.
import { CONSEJOS, ICONOS, ola, piezasLogo } from "./dibujos.mjs";

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const enlaces = (t) => esc(t).replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

export function pagina({ d, img, marcas, logoSvg, css, js, jsonld, titulo, descripcion, compartir }) {
  const ico = (k, c = "") => `<svg class="ico${c ? " " + c : ""}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${k}"/></svg>`;
  const piezas = piezasLogo(logoSvg), pieza = (k) => `<svg class="pieza pieza--${k}" viewBox="0 0 ${piezas[k][0].split(" ").slice(2).join(" ")}" aria-hidden="true"><use href="#p-${k}"/></svg>`;
  const wa = (t) => `https://wa.me/${d.whatsapp}${t ? `?text=${encodeURIComponent(t)}` : ""}`, tel = "tel:" + d.telefono.replace(/\s/g, ""), ig = `https://www.instagram.com/${d.instagram}/`;
  const fuera = 'target="_blank" rel="noopener"', lista = d.comunas.map((c) => c.nombre);
  const nav = [["#nosotros", "Nosotros"], ["#piscinas", "Piscinas"], ["#jardines", "Jardines"], ["#trabajos", "Trabajos"], ["#zonas", "Zonas"], ["#preguntas", "Preguntas"]];
  const servicios = (s, id, clase) => `<ol class="servicios carrusel ${clase}" data-servicios aria-label="${id === "piscinas" ? "Servicios para tu piscina" : "Servicios para tu jardín"}">
${s.map((x, i) => `<li class="servicio${i ? "" : " activo"}" data-de="${x.vista}"><h3><button type="button" aria-expanded="${!i}" aria-controls="${id}-${i}">${x.nombre}</button></h3><div class="servicio__mas" id="${id}-${i}"><div><p>${x.texto}</p><a class="enlace" href="#cotiza" data-pide="${esc(x.pide)}">${x.boton || "Cotizar"}<span class="oculto"> ${x.boton ? "" : x.nombre.toLowerCase()}</span>${ico("sigue")}</a></div></div></li>`).join("\n")}
</ol>`;

  return `<!doctype html>
<html lang="es-CL">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${titulo}</title>
<meta name="description" content="${esc(descripcion)}">
<link rel="canonical" href="${d.sitio}/">
<meta name="theme-color" content="#22c7f2">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_CL">
<meta property="og:site_name" content="${d.nombre}">
<meta property="og:url" content="${d.sitio}/">
<meta property="og:title" content="Cristal Group | Piscinas cristalinas, jardines impecables">
<meta property="og:description" content="Soluciones integrales para el hogar: piscinas y jardines en Villa Alemana, Quillota y Concón. Evaluación y diagnóstico gratis. Cotiza por WhatsApp.">
<meta property="og:image" content="${compartir}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Un patio con piscina cristalina, jardín y casa, con la forma del logo de Cristal Group">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="icon" href="icono-48.png" sizes="48x48" type="image/png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<link rel="preload" href="letra/geologica.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${css}">
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>
<script type="module" src="${js}"></script>
</head>
<body>
<svg class="almacen" aria-hidden="true"><defs>${Object.entries(ICONOS(marcas)).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join("")}${Object.entries(piezas).map(([k, [caja, p]]) => `<symbol id="p-${k}" viewBox="${caja}"><path d="${p}"/></symbol>`).join("")}</defs></svg>
<a class="salta" href="#contenido">Saltar al contenido</a>
<canvas class="lienzo" id="mundo" aria-hidden="true"></canvas>

<header class="barra" data-barra>
  <a class="barra__marca" href="#inicio" aria-label="Cristal Group, ir al inicio">${img.logo("38px")}<span>CRISTAL<b>GROUP</b></span></a>
  <nav class="barra__nav" aria-label="Principal">${nav.map(([h, t]) => `<a href="${h}">${t}</a>`).join("")}</nav>
  <a class="barra__wa" href="${wa()}" ${fuera} aria-label="Escríbenos por WhatsApp">${ico("whatsapp")}</a>
  <a class="boton boton--sol barra__cotiza" href="#cotiza">Cotiza aquí</a>
  <button class="barra__menu" type="button" aria-haspopup="dialog" aria-controls="menu"><span>Menú</span><i></i></button>
</header>

<dialog class="menu" id="menu" aria-label="Menú">
  <button class="menu__cierra" type="button" aria-label="Cerrar menú">${ico("equis")}</button>
  <nav aria-label="Menú">${[["#inicio", "Inicio"], ...nav.slice(0, 4), ["#proceso", "Cómo trabajamos"], ["#zonas", "Zonas"], ["#consejos", "Consejos"], ["#preguntas", "Preguntas"]].map(([h, t]) => `<a href="${h}">${t}</a>`).join("")}</nav>
  <p class="menu__pie"><a class="boton boton--sol" href="#cotiza">Cotiza aquí</a><a class="boton boton--wa" href="${wa()}" ${fuera}>${ico("whatsapp")}WhatsApp</a></p>
</dialog>

<main id="contenido">

<section class="seccion s-inicio" id="inicio" data-vista="inicio" data-pega="todo">
  <div class="fondo"></div>
  <h1 class="titular"><span class="titular__linea">Piscinas <span class="junto"><em class="t-agua">cristalinas</em>,</span></span> <span class="titular__linea titular__linea--der">jardines <span class="junto"><em class="t-pasto">impecables</em>.</span></span></h1>
  <div class="hueco s-inicio__hueco" aria-hidden="true">${img.logoGrande()}</div>
  <div class="s-inicio__pie">
    <div class="s-inicio__dice">
      <p>Mantención y recuperación de piscinas, y cuidado integral de jardines. Un solo equipo para que tú solo te preocupes de disfrutar.</p>
      <p class="botones"><a class="boton boton--sol" href="#cotiza">Cotiza aquí</a><a class="boton boton--claro" href="#trabajos">Ver trabajos</a></p>
    </div>
    <div class="s-inicio__donde">
      <p><b>Evaluación y diagnóstico gratis</b></p>
      <p>Atendemos en ${lista.join(", ").replace(/, ([^,]*)$/, " y $1")}</p>
    </div>
  </div>
  <p class="pista" aria-hidden="true">Toca el agua</p>
</section>

<section class="seccion s-nosotros" id="nosotros" aria-labelledby="t-nosotros">
  <div class="fondo">${ola()}</div>
  <div class="tramo" data-vista="nosotros-pool">
    <div class="hueco" aria-hidden="true"></div><div class="tramo__texto"><p class="gigante">Partimos como <b class="azul">Cristal Pool</b></p><p>Dedicados a la mantención profesional de piscinas.</p></div>
  </div>
  <div class="tramo" data-vista="nosotros-group">
    <div class="hueco" aria-hidden="true"></div><div class="tramo__texto"><h2 class="gigante" id="t-nosotros">Somos <b>Cristal Group</b></h2><p>Hoy crecimos para cuidar también tu jardín y tu hogar, con un solo equipo y la misma forma de trabajar.</p><p>Atendemos en Villa Alemana, Quillota y Concón con una red de especialistas que te da tranquilidad: evaluamos sin costo, te explicamos lo que necesitas y nos encargamos del resto.</p></div>
  </div>
  <div class="tramo" data-vista="nosotros-areas" data-areas data-velo=".areas">
    <div class="hueco" aria-hidden="true"></div><div class="tramo__texto"><h3 class="grande">Un solo equipo, todas las soluciones para tu hogar.</h3>
    <ul class="areas">${d.areas.map((a) => `<li><a href="${a.a || wa(a.wa)}"${a.a ? "" : " " + fuera} data-mira="nosotros-${a.pieza}">${pieza(a.pieza)}<span><b>${a.nombre}</b>${a.especialidad ? ' <small>Especialidad</small>' : ""}<br>${a.texto}</span>${ico("sigue")}</a></li>`).join("")}</ul></div>
  </div>
  <div class="tapa s-mision" data-vista="piscinas" data-tarde>
    ${ola()}
    <div class="ancho">
      <h3 class="rotulo">Nuestra misión</h3>
      <p class="mision" data-palabras>Que tú solo disfrutes: nosotros nos encargamos de que tu piscina esté <em class="azul">cristalina</em> y tu jardín, <em class="verde">impecable.</em></p>
      <h3 class="oculto">Nuestros valores</h3>
      <ul class="valores">${d.valores.map(([n, t]) => `<li><h4>${n}</h4><p>${t}</p></li>`).join("")}</ul>
      <ul class="cifras" aria-label="Cristal Group en cifras">${d.cifras.map(([n, t]) => `<li><b>${n}</b><span>${t}</span></li>`).join("")}</ul>
    </div>
    ${ola("ola--abajo")}
  </div>
</section>

<section class="seccion s-piscinas" id="piscinas" aria-labelledby="t-piscinas" data-vista="piscinas" data-velo=".servicios" data-pega="sale">
  <div class="fondo">${ola()}<div class="caustica"></div></div>
  <div class="ancho escena">
    <div class="escena__cabeza"><h2 class="titulo" id="t-piscinas">Tu piscina, siempre cristalina</h2><p>Limpieza, mantención y reparación. Nos encargamos de todo para que el agua esté limpia, sana y lista para disfrutar.</p></div>
    <div class="hueco" aria-hidden="true"></div>${servicios(d.piscinas, "piscinas", "servicios--agua")}
  </div>
</section>

<section class="seccion s-trabajos" id="trabajos" aria-labelledby="t-trabajos">
  <div class="fondo">${ola()}</div>
  <div class="historia" data-historia>
    <div class="historia__marco"><canvas class="historia__foto" aria-hidden="true"></canvas></div>
    <div class="historia__camino">
      <div class="historia__cabeza" data-vista="trabajos-inicio" data-pega="entra" data-arco=".8"><h2 class="titulo" id="t-trabajos">Del agua verde al agua cristalina</h2><p>Así recuperamos esta piscina, paso a paso.</p><div class="hueco" aria-hidden="true"></div></div>
      <ol class="historia__pasos">${d.trabajo.map((t, i) => `<li data-vista="${t.vista}">${i ? '<div class="hueco" aria-hidden="true"></div>' : ""}<figure><a href="${img.grande(t.foto)}" data-grande="${esc(`${t.nombre}. ${t.texto}`)}">${img.foto(t.foto, "(min-width: 900px) 46vw, 92vw", t.alt)}</a></figure><div class="tarjeta"><span class="tarjeta__num" aria-hidden="true">${i + 1}</span><h3>${t.nombre}</h3><p>${t.texto}</p></div></li>`).join("")}</ol>
    </div>
  </div>
  <div class="tapa s-comparar" data-vista="jardines" data-tarde>
    ${ola()}
    <div class="ancho s-comparar__reja">
      <figure class="comparador" data-comparador>
        <div class="comparador__marco">${img.foto("comparar-despues", "(min-width: 900px) 44vw, 92vw", "Después: piscina recién pintada, lista para llenar", "comparador__b")}${img.foto("comparar-antes", "(min-width: 900px) 44vw, 92vw", "Antes: la misma piscina con agua verde", "comparador__a")}<canvas aria-hidden="true"></canvas><span class="comparador__cinta comparador__cinta--a">Antes</span><span class="comparador__cinta comparador__cinta--b">Después</span><span class="comparador__mango" aria-hidden="true"></span><input type="range" min="0" max="100" value="50" step="1" aria-label="Comparar antes y después: mueve para ver más del antes o del después"></div>
        <figcaption>Recuperación y pintura de piscina. Trabajo realizado por Cristal Group.</figcaption>
      </figure>
      <div class="s-comparar__lado">
        <h3 class="grande">Desliza la barra para comparar el antes y el después</h3>
        <p>¿Tu piscina está verde? Te ayudamos a recuperarla.</p>
        <p class="botones"><a class="boton boton--sol" href="#cotiza" data-pide="Recuperación de agua verde">Cotiza aquí</a></p>
        <div class="otro">
          <h3>Recuperación de agua verde</h3>
          <p>Tratamiento y limpieza para devolverle a tu piscina su color y transparencia.</p>
          <div class="otro__par">${[["agua-verde-antes", "Antes", "Antes: piscina con agua verde"], ["agua-verde-despues", "Después", "Después: la misma piscina con agua limpia y transparente"]].map(([f, t, a]) => `<a href="${img.grande(f)}" data-grande="${a}">${img.foto(f, "(min-width: 900px) 20vw, 44vw", a)}<span>${t}</span></a>`).join("")}</div>
          <a class="enlace" href="#cotiza" data-pide="Recuperación de agua verde">Quiero este resultado${ico("sigue")}</a>
        </div>
        <a class="insta" href="${ig}" ${fuera}>${ico("instagram")}<span>Mira más trabajos en Instagram<b>@${d.instagram}</b></span>${ico("sigue")}</a>
      </div>
    </div>
    ${ola("ola--abajo")}
  </div>
</section>

<section class="seccion s-jardines" id="jardines" aria-labelledby="t-jardines" data-vista="jardines-pasto" data-velo=".servicios" data-pega="sale">
  <div class="fondo">${ola()}</div>
  <div class="ancho escena escena--der">
    <div class="escena__cabeza"><h2 class="titulo" id="t-jardines">Jardines sanos y bonitos todo el año</h2><p>Poda, riego, diseño y mantención para que tu jardín luzca ordenado y bien cuidado.</p></div>
    <div class="hueco" aria-hidden="true"></div>${servicios(d.jardines, "jardines", "servicios--hoja")}
    <p class="escena__pie"><b>Combínalo con tu piscina.</b> Un solo equipo para todo tu patio, con una sola coordinación.<br><a class="boton boton--marino" href="#cotiza" data-pide="Mantención de jardín">Cotizar jardín</a></p>
  </div>
</section>

<section class="seccion s-proceso" id="proceso" aria-labelledby="t-proceso">
  <div class="fondo">${ola()}</div>
  <div class="s-proceso__cabeza ancho" data-vista="proceso-1"><h2 class="titulo" id="t-proceso">Así trabajamos, paso a paso</h2><p>Un proceso simple y claro, desde tu primer mensaje hasta que disfrutas el resultado.</p></div>
  <div class="hueco" aria-hidden="true"></div>
  <ol class="pasos carrusel" data-pasos>${d.proceso.map(([n, t], i) => `<li class="paso" data-vista="proceso-${i + 1}"><span class="paso__num" aria-hidden="true">${i + 1}</span><div class="paso__texto"><h3>${n}</h3><p>${t}</p>${i ? "" : `<a class="boton boton--wa" href="${wa("Hola Cristal Group, quiero cotizar un servicio.")}" ${fuera}>${ico("whatsapp")}Escríbenos por WhatsApp</a>`}</div></li>`).join("")}</ol>
</section>

<section class="seccion s-porque" id="porque" aria-labelledby="t-porque" data-vista="porque" data-pega="todo">
  <div class="fondo">${ola()}</div>
  <div class="ancho s-porque__reja">
    <h2 class="titulo" id="t-porque">Razones para confiar en nosotros</h2>
    <p class="cero" aria-hidden="true">$0</p>
    <div class="hueco" aria-hidden="true"></div>
    <div class="s-porque__gratis"><h3>Evaluamos gratis</h3><p>Antes de cotizar revisamos tu piscina o jardín y te decimos qué necesita, sin costo y sin compromiso.</p><a class="boton boton--marino" href="#cotiza">Cotiza aquí</a></div>
    <ul class="razones">${d.razones.map(([n, t]) => `<li><h3>${n}</h3><p>${t}</p></li>`).join("")}</ul>
  </div>
</section>

<section class="seccion s-zonas" id="zonas" aria-labelledby="t-zonas" data-vista="zonas">
  <div class="fondo">${ola()}</div>
  <div class="ancho s-zonas__reja">
    <div class="s-zonas__cabeza"><h2 class="titulo" id="t-zonas">Atendemos en Villa Alemana, Quillota y Concón</h2><p>Coordinamos todo por WhatsApp y evaluamos tu piscina o jardín sin costo.</p></div>
    <div class="hueco" aria-hidden="true"></div>
    <ul class="comunas">${d.comunas.map((c, i) => `<li class="comuna comuna--${c.id}${i ? "" : " activa"}"><button type="button" data-pueblo="${c.id}" aria-pressed="${!i}"><b>${c.nombre}</b><span>${c.provincia}</span></button><a class="enlace" href="#cotiza" data-comuna="${c.nombre}" aria-label="Cotizar en ${c.nombre}">Cotizar${ico("sigue")}</a></li>`).join("")}</ul>
    <p class="s-zonas__otra">¿Estás en una comuna cercana? <a href="${wa("Hola Cristal Group, ¿atienden en mi comuna?")}" ${fuera}>Escríbenos y lo conversamos.</a></p>
    <p class="s-zonas__nota">Mapa referencial de las comunas donde atendemos. Relieve: Terrain Tiles de Mapzen, con datos SRTM de NASA y USGS.</p>
  </div>
  <div class="pines" aria-hidden="true">${["concon", "quillota", "villa-alemana"].map((id) => `<span class="pin pin--${id}" data-pin="${id}">${d.comunas.find((c) => c.id === id).nombre}</span>`).join("")}<span class="pin pin--mar" data-pin="mar">Océano Pacífico</span></div>
</section>

<section class="seccion tapa s-consejos" id="consejos" aria-labelledby="t-consejos" data-vista="preguntas" data-tarde data-pega="todo" data-junto="#preguntas">
  ${ola()}
  <div class="ancho">
    <div class="s-consejos__cabeza"><h2 class="titulo" id="t-consejos">Tips para disfrutar más tu piscina y tu jardín</h2><p>Pequeños hábitos que ayudan a mantener el agua limpia y el jardín sano entre cada mantención.</p></div>
    <ul class="consejos">${d.consejos.map((c) => `<li class="consejo consejo--${c.id} ${c.de === "Piscina" ? "de-agua" : "de-hoja"}"><div class="consejo__dibujo" aria-hidden="true">${CONSEJOS[c.id]}</div><div><h3>${c.nombre}</h3><p>${c.texto}</p></div></li>`).join("")}</ul>
  </div>
  ${ola("ola--abajo")}
</section>

<section class="seccion s-preguntas" id="preguntas" aria-labelledby="t-preguntas" data-vista="preguntas" data-pega="todo">
  <div class="fondo">${ola()}</div>
  <div class="ancho s-preguntas__reja">
    <div class="s-preguntas__cabeza"><h2 class="titulo" id="t-preguntas">¿Tienes dudas?</h2><p>Aquí respondemos las más comunes. Si no encuentras la tuya, escríbenos y te ayudamos.</p><p><a class="boton boton--wa" href="${wa("Hola Cristal Group, tengo una consulta.")}" ${fuera}>${ico("whatsapp")}Hacer una consulta</a></p></div>
    <div class="hueco" aria-hidden="true"></div>
    <div class="preguntas">${d.preguntas.map(([p, r], i) => `<details name="dudas"${i ? "" : " open"}><summary>${p}<i></i></summary><div><p>${enlaces(r)}</p></div></details>`).join("")}</div>
  </div>
</section>

<section class="seccion s-cotiza" id="cierre" aria-labelledby="t-disfruta">
  <div class="fondo">${ola()}</div>
  <div class="disfruta" data-vista="disfruta" data-pega="todo">
    <h2 class="titular titular--cierre" id="t-disfruta"><span class="titular__linea">Tú disfruta.</span> <span class="titular__linea titular__linea--der">Nosotros nos encargamos.</span></h2>
    <div class="hueco" aria-hidden="true"></div>
    <div class="disfruta__pie"><a class="disfruta__foto" href="${img.grande("atardecer")}" data-grande="Atardecer junto a una piscina recién pintada">${img.foto("atardecer", "(min-width: 900px) 24vw, 60vw", "Piscina recién pintada de color turquesa al atardecer")}</a><p>Evaluación y diagnóstico gratis para tu piscina o jardín en Villa Alemana, Quillota y Concón.</p><button class="boton boton--claro luces" type="button" aria-pressed="true">${ico("sol")}<span>Apaga las luces</span></button></div>
  </div>
  <div class="ancho cotiza" id="cotiza" data-vista="cotiza" data-pega="entra" data-arco=".62">
    <div class="cotiza__dice">
      <h2 class="titulo">Cotiza aquí</h2>
      <p>Cuéntanos qué necesitas y te respondemos con tu cotización por WhatsApp. La evaluación y el diagnóstico son gratis.</p>
      <ul class="contactos"><li><a href="${wa()}" ${fuera}>${ico("whatsapp")}<span>WhatsApp<b>${d.telefono}</b></span></a></li><li><a href="${tel}">${ico("fono")}<span>Llámanos<b>${d.telefono}</b></span></a></li><li><a href="${ig}" ${fuera}>${ico("instagram")}<span>Instagram<b>@${d.instagram}</b></span></a></li></ul>
    </div>
    <div class="hueco" aria-hidden="true"></div>
    <form class="ficha" id="ficha" novalidate>
      <h3>Solicita tu cotización</h3>
      <p class="ficha__guia">Completa estos datos y se abrirá WhatsApp con tu mensaje listo para enviar.</p>
      <div class="campo" data-campo="nombre"><label for="nombre">Tu nombre</label><input id="nombre" name="nombre" type="text" autocomplete="name" placeholder="Ej: Camila Rojas" aria-describedby="e-nombre" required><p class="error" id="e-nombre">Escribe tu nombre para poder atenderte.</p></div>
      <fieldset class="campo" data-campo="comuna" aria-describedby="e-comuna"><legend>Comuna</legend><div class="opciones">${d.formulario.comunas.map((c) => { const [v, t] = Array.isArray(c) ? c : [c, c]; return `<label><input type="radio" name="comuna" value="${v}"><span>${t}</span></label>`; }).join("")}</div><p class="error" id="e-comuna">Elige tu comuna.</p></fieldset>
      <fieldset class="campo"><legend>¿Qué necesitas? <small>Puedes elegir varios</small></legend>
        <p class="opciones__de">Piscina</p><div class="opciones opciones--agua">${d.formulario.piscina.map(([v, t]) => `<label><input type="checkbox" name="servicio" value="${v}"><span>${t}</span></label>`).join("")}</div>
        <p class="opciones__de">Jardín</p><div class="opciones opciones--hoja">${d.formulario.jardin.map(([v, t]) => `<label><input type="checkbox" name="servicio" value="${v}"><span>${t}</span></label>`).join("")}</div>
      </fieldset>
      <div class="campo"><label for="detalle">Cuéntanos más <small>Opcional</small></label><textarea id="detalle" name="detalle" rows="3" placeholder="Ej: piscina de 8x4 m con agua verde, o jardín de 100 m² para mantención mensual"></textarea></div>
      <button class="boton boton--sol ficha__envia" type="submit">${ico("whatsapp")}Enviar por WhatsApp</button>
      <p class="ficha__nota" role="status">Sin costo y sin compromiso.</p>
    </form>
  </div>
</section>

</main>

<footer class="tapa pie">
  ${ola()}
  <div class="ancho pie__reja">
    <div class="pie__marca">${img.logo("72px")}<p>Soluciones integrales para el hogar. Piscinas y jardines en Villa Alemana, Quillota y Concón, con confianza, orden y seguridad en cada servicio.</p></div>
    <nav aria-label="Empresa"><h2>Empresa</h2><a href="#nosotros">Nosotros</a><a href="#proceso">Cómo trabajamos</a><a href="#trabajos">Trabajos</a><a href="#consejos">Consejos</a><a href="#preguntas">Preguntas frecuentes</a></nav>
    <nav aria-label="Servicios"><h2>Servicios</h2><a href="#piscinas">Mantención de piscinas</a><a href="#piscinas" data-abre="piscinas-verde">Recuperación de agua verde</a><a href="#piscinas" data-abre="piscinas-pintura">Pintura y reparaciones</a><a href="#jardines">Mantención de jardines</a><a href="#jardines" data-abre="jardines-poda">Poda, riego y diseño</a></nav>
    <div><h2>Contacto</h2><a href="${wa()}" ${fuera}>WhatsApp: ${d.telefono}</a><a href="${tel}">Llamar: ${d.telefono}</a><a href="${ig}" ${fuera}>Instagram: @${d.instagram}</a><p>${lista.join(" · ")}</p></div>
  </div>
  <p class="pie__gigante" aria-hidden="true">CRISTAL GROUP</p>
  <div class="ancho pie__fin"><p>© ${new Date().getFullYear()} Cristal Group. Todos los derechos reservados.</p><a href="#inicio">Volver arriba ${ico("sube")}</a></div>
</footer>

<nav class="muelle" aria-label="Accesos rápidos" data-muelle><a href="#piscinas">${pieza("agua")}<span>Piscinas</span></a><a href="#jardines">${pieza("hoja")}<span>Jardines</span></a><a href="#trabajos">${ico("lupa")}<span>Trabajos</span></a><a class="muelle__wa" href="${wa("Hola Cristal Group, quiero cotizar un servicio.")}" ${fuera}>${ico("whatsapp")}<span>WhatsApp</span></a><a class="muelle__cotiza" href="#cotiza"><span>Cotiza</span></a></nav>

<div class="salto" aria-hidden="true"><svg viewBox="0 0 1440 120" preserveAspectRatio="none"><path d="M0 76C150 108 300 118 470 92 700 57 860 4 1090 10c150 4 260 40 350 30v81H0Z"/></svg><div class="salto__agua"></div><svg class="salto__abajo" viewBox="0 0 1440 120" preserveAspectRatio="none"><path d="M0 0h1440v40c-90 10-200-26-350-30C860 4 700 57 470 92 300 118 150 108 0 76Z"/></svg><p class="salto__nombre"></p></div>

<dialog class="visor" aria-label="Foto ampliada"><button type="button" aria-label="Cerrar foto">${ico("equis")}</button><figure><img alt="" width="1200" height="1600"><figcaption></figcaption></figure></dialog>
</body>
</html>`;
}
