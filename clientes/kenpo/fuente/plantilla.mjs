// Arma el HTML: la portada es una grilla y cada zona es un apartado con su propia dirección.
// La portada y los apartados viajan juntos en <template>, para pasar de uno a otro sin esperar.
import fs from "node:fs";

const TRAZO = JSON.parse(fs.readFileSync(new URL("./kenpo-trazo.json", import.meta.url), "utf8"));
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

const ICONOS = {
  flecha: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  atras: '<path d="M20 12H5M11 6l-6 6 6 6"/>',
  cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  mapa: '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
  wsp: '<path d="M4.2 19.8l1.1-3.9A7.9 7.9 0 1 1 8.3 18.7z"/><path d="M9.2 8.6c-.5.5-.7 1.3-.2 2.3a8.6 8.6 0 0 0 4 4c1 .5 1.8.3 2.3-.2l.5-.9-2-1.2-.8.7a6 6 0 0 1-2.2-2.2l.7-.8-1.2-2z" fill="currentColor" stroke="none"/>',
  ig: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.6" cy="7.4" r=".9" fill="currentColor" stroke="none"/>',
  llave: '<circle cx="8" cy="15" r="4"/><path d="M11 12.2L19.5 4M16 7.5l2.5 2.5"/>',
  hoja: '<path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h5"/>',
};
const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(ICONOS).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${v}</symbol>`).join("")}</svg>`;
const i = n => `<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`;

// El cinturón: dos mitades de franja, dos puntas y el nudo encima.
const cinto = (c, clase = "") => `<div class="cinto ${clase}" data-c="${c}" aria-hidden="true"><i class="fr iz"></i><i class="fr de"></i><i class="pi"></i><i class="pd"></i><i class="nu"></i></div>`;

// Patrón del Kenpo: la rueda de líneas que llevan bordada en la espalda.
const patron = clase => {
  const giro = a => a ? ` transform="rotate(${a})"` : "", R = 96, linea = a => { const r = a * Math.PI / 180, x = (R * Math.cos(r)).toFixed(1), y = (R * Math.sin(r)).toFixed(1); return `<path pathLength="1" d="M${-x} ${-y}L${x} ${y}"/>`; };
  const g = [`<circle pathLength="1" r="96"/>`, [0, 45, 90, 135].map(linea).join(""), [0, 45].map(a => `<rect pathLength="1" x="-67.9" y="-67.9" width="135.8" height="135.8"${giro(a)}/>`).join(""), [0, 45, 90, 135].map(a => `<ellipse pathLength="1" rx="96" ry="39.8"${giro(a)}/>`).join(""), `<circle pathLength="1" r="52"/>`];
  return `<svg class="patron ${clase}" viewBox="-100 -100 200 200" aria-hidden="true">${g.map((x, k) => `<g data-f="${k}" style="--k:${k}">${x}</g>`).join("")}</svg>`;
};

export function crear(d, { modo, raiz }) {
  const u = p => raiz + p;
  const ruta = id => modo === "rutas" ? (id === "portada" ? "/" : `/${id}/`) : `#${id}`;
  const ir = (id, extra = "") => `href="${ruta(id)}" data-ir="${id}"${extra}`;
  const foto = (f, alt, an, al, extra = 'loading="lazy" decoding="async"') => `<img src="${u(`medios/${f}`)}" alt="${esc(alt)}" width="${an}" height="${al}" ${extra}>`;
  const wsp = t => `https://wa.me/${d.contacto.whatsapp}?text=${encodeURIComponent(t)}`;
  const mapa = q => `https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(q)}`;
  const fuera = 'target="_blank" rel="noopener"';
  const ig = `https://www.instagram.com/${d.contacto.instagram}/`;
  const Z = Object.fromEntries(d.zonas.map(z => [z.id, z]));
  const nombre = (t, etq = "span") => `<${etq} class="nombre"><span class="ajusta">${esc(t)}</span></${etq}>`;
  const pieza = (id, clase, dentro) => `<a class="pieza p-${id} ${clase}" ${ir(id)} data-c="${Z[id].cinturon}">${dentro}</a>`;

  /* ---------- portada ---------- */
  const semana = (clase = "") => `<div class="semana ${clase}" data-semana aria-hidden="true"><ol>${[1, 2, 3, 4, 5, 6, 0].map(n => { const s = d.sedes.find(s => s.dias.includes(n)); return `<li data-d="${n}"${s ? ' class="hay"' : ""}><b>${DIAS[n][0].toUpperCase()}</b>${s ? `<small>${esc(s.n)}</small>` : ""}</li>`; }).join("")}</ol><div class="tira">${cinto("negro", "marca")}</div></div>`;
  const proxima = `<p class="proxima" data-proxima><span class="cuando"><span class="ajusta">De lunes a viernes</span></span><span class="hora">20:30</span> <span class="donde">Concón y Quintero</span></p>`;

  const portada = () => `
<div class="bento casa">
  <section class="pieza inicio" data-c="rojo">
    <svg class="escena letras" viewBox="0 0 1080 1620" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${TRAZO.map((t, k) => `<path style="--k:${k}" d="${t}"/>`).join("")}</svg>
    <svg class="escena gente" viewBox="0 0 1080 1620" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Tres integrantes de la academia hacen el saludo en las dunas de Concón"><image href="${u("medios/portada/recorte.webp")}" x="0" y="675" width="1080" height="945"/></svg>
    <video class="escena" muted loop playsinline preload="none" data-vivo data-src="${u("medios/portada/portada.mp4")}" data-src-m="${u("medios/portada/portada-m.mp4")}" aria-hidden="true" tabindex="-1"></video>
    <div class="alto">${foto("logo-kenpo.webp", "Escudo de Kenpo Karate Power Evolution", 398, 515, 'class="escudo" fetchpriority="high"')}<p>Academia de Kenpo Karate en Concón y&nbsp;Quintero</p></div>
    <div class="bajo">
      <h1><span class="solo-voz">Kenpo </span><span class="ajusta">Karate Power Evolution</span></h1>
      <a class="boton" ${ir("primera-clase")} data-c="verde">Tu primera clase no cuesta nada ${i("flecha")}</a>
    </div>
  </section>
  ${pieza("nosotros", "", `${nombre("Nosotros")}${foto("equipo.webp", "El equipo de la academia, de brazos cruzados", 1072, 589, 'class="grupo" decoding="async"')}`)}
  ${pieza("horarios", "", `${nombre("Horarios")}${proxima}${semana("chica")}`)}
  ${pieza("clases", "oscura", `<video muted loop playsinline preload="none" poster="${u("medios/portada/clases.webp")}" data-vivo data-src="${u("medios/portada/clases.mp4")}" aria-hidden="true" tabindex="-1"></video>${nombre("Clases")}`)}
  ${pieza("disciplina", "", `${patron("dibuja")}${nombre("Disciplina")}`)}
  ${pieza("galeria", "oscura", `<span class="pase">${[[1, 443], [2, 896], [3, 595]].map(([n, al]) => foto(`fotos/azul-${n}.webp`, "", 720, al)).join("")}</span>${nombre("Galería")}`)}
  ${pieza("primera-clase", "", `${nombre("Primera clase")}<span class="nota">No te cuesta nada: ven y prueba.</span><span class="ir">${i("flecha")}</span>`)}
  ${pieza("cinturones", "", `<span class="colgador" data-colgador aria-hidden="true">${["blanco", "amarillo", "naranjo", "purpura", "azul", "verde", "cafe", "negro"].map((c, k) => `<i data-c="${c}" style="--k:${k}"></i>`).join("")}</span>${nombre("Cinturones")}`)}
  ${pieza("alumnos", "", `${cinto("negro", "chico")}${nombre("Alumnos")}<span class="nota">Entra con tu código</span>`)}
  <a class="pieza p-ig" href="${ig}" ${fuera} data-c="blanco" aria-label="Instagram, @${d.contacto.instagram}">${i("ig")}<span>@night<wbr>.class<wbr>.kenpo</span></a>
</div>
${pie()}`;

  const pie = () => `<footer class="pie">
  <p>${esc(d.marca.pie)}<br>${esc(d.marca.sistema)}</p>
  <p class="enlaces"><a href="${wsp(d.contacto.mensaje)}" ${fuera}>${i("wsp")}${d.contacto.whatsappTxt}</a><a href="${ig}" ${fuera}>${i("ig")}@${d.contacto.instagram}</a></p>
</footer>`;

  /* ---------- apartados ---------- */
  const dentro = {
    nosotros: () => { const n = d.nosotros; return `
  <figure class="losa foto g-equipo">${foto("fotos/equipo.webp", "El equipo de la academia el día de su presentación", 1168, 656, 'decoding="async"')}<figcaption>${esc(n.frase)}</figcaption></figure>
  <section class="losa g-linaje" data-c="blanco"><h2>Nuestro linaje</h2><ol class="linaje">${n.linaje.map(l => `<li><b>${esc(l.n)}</b><span>${esc(l.r)}</span></li>`).join("")}</ol></section>
  <section class="losa foto g-instructor">${foto("posters/DTMiU7MDXN3.webp", "Yahir Salazar en el dojo, frente al estandarte Black Tiger Kenpo", 480, 853)}<div class="sobre"><h2>${esc(n.instructor.n)}</h2><p>${esc(n.instructor.d)}</p></div></section>
  ${n.pilares.map((p, k) => `<section class="losa g-pilar p${k + 1}" data-c="${["rojo", "tela", "tela"][k]}"><h2>${esc(p.t)}</h2><p>${esc(p.d)}</p></section>`).join("")}
  <section class="losa g-sellos" data-c="amarillo"><div>${foto("emblema-tatum.webp", "Emblema de Larry Tatum’s Kenpo Karate", 500, 404)}${foto("fekachi.webp", "Emblema de FEKACHI", 400, 396)}</div><p>${esc(d.marca.sistema)}</p></section>
  <header class="suelto"><h2 class="grande">${esc(n.valoresTit)}</h2><p>${esc(n.valoresSub)}</p></header>
  ${n.valores.map(v => `<section class="losa g-tercio" data-c="${v.c}">${nombre(v.t, "h3")}<p>${esc(v.d)}</p></section>`).join("")}`; },

    horarios: () => `
  <section class="losa g-proxima" data-c="amarillo"><h2 data-prox-tit>Próxima clase</h2>${proxima}<p class="falta" data-falta>De 20:30 a 21:30</p>${semana()}</section>
  ${d.sedes.map((s, k) => `<section class="losa g-sede" data-c="${k ? "tela" : "blanco"}">${nombre(s.n, "h2")}
    <p class="dato">${esc(s.diasTxt)}<br>${s.de} a ${s.a}</p><p>${esc(s.dir)}<br>${esc(s.seña)}</p>
    <p class="botones"><a class="boton" href="${mapa(s.mapa)}" ${fuera}>${i("mapa")}Cómo llegar</a><a class="boton hueco" ${ir("primera-clase", ` data-sede="${s.id}"`)}>Ir a probar${i("flecha")}</a></p></section>`).join("")}
  <p class="suelto">Este es el horario habitual. Si la clase cae en feriado, confirma antes por <a href="${wsp("Hola, ¿hay clase de Kenpo este día?")}" ${fuera}>WhatsApp</a>.</p>`,

    clases: () => { const c = d.clases; return `
  ${c.videos.map((v, k) => `<button type="button" class="losa foto video v${k + 1}" data-ver="${k}" data-grupo="clases" aria-label="Ver el video ${esc(v.t)}, ${v.s} segundos">${foto(`posters/${v.f}.webp`, "", 480, 853)}<span class="tocar">${i("play")}</span><span class="sobre"><b>${esc(v.t)}</b><small>${esc(v.l)}</small></span></button>`).join("")}
  <header class="suelto"><h2 class="grande">${esc(c.desarrollasTit)}</h2></header>
  ${c.desarrollas.map((x, k) => `<section class="losa g-cuarto" data-c="${["naranjo", "tela", "blanco", "tela", "tela", "blanco", "tela", "naranjo"][k]}"><h3>${esc(x.t)}</h3><p>${esc(x.d)}</p></section>`).join("")}`; },

    disciplina: () => { const x = d.disciplina; return `
  <section class="losa g-rueda" data-c="purpura" data-rueda><h2>Así se aprende</h2>${patron("rueda")}<ol>${x.secuencia.map((s, k) => `<li><button type="button" data-paso="${k}">${esc(s)}</button></li>`).join("")}</ol></section>
  <blockquote class="losa g-cita" data-c="blanco"><p>“${esc(x.cita)}”</p><footer>${esc(x.citaDe)}</footer></blockquote>
  <section class="losa g-origen" data-c="tela"><h2>${esc(x.lema)}</h2><p>${esc(x.origen)}</p></section>
  ${x.pilares.map((p, k) => `<section class="losa g-tercio g-preg" data-c="${["azul", "rojo", "verde"][k]}"><h2>${esc(p.p)}</h2><p class="tema">${esc(p.t)}</p><ul class="hebras">${p.l.map(l => `<li>${esc(l)}</li>`).join("")}</ul></section>`).join("")}
  <header class="suelto"><h2 class="grande">Lo que te llevas</h2></header>
  ${x.beneficios.map((b, k) => `<section class="losa g-cuarto" data-c="${["purpura", "tela", "blanco", "tela"][k]}"><h3>${esc(b.t)}</h3><p>${esc(b.d)}</p></section>`).join("")}
  <header class="suelto"><h2 class="grande">Láminas del dojo</h2><p>Toca una para verla en grande.</p></header>
  ${x.docs.map((q, k) => `<button type="button" class="losa foto g-doc" data-ver="${k}" data-grupo="docs">${foto(`${q.f}.webp`, "", q.an, q.al)}<span class="sobre"><b>${esc(q.t)}</b></span></button>`).join("")}`; },

    galeria: () => "\n  " + d.galeria.map((f, k) => `<button type="button" class="losa foto ${f.k} f${k + 1}" data-ver="${k}" data-grupo="galeria">${foto(`fotos/${f.f}.webp`, f.t, f.an, f.al, k < 3 ? 'decoding="async"' : undefined)}</button>`).join("\n  "),

    "primera-clase": () => `
  <form class="losa g-arma" data-c="verde" data-arma novalidate>
    <fieldset><legend>¿Dónde te queda mejor?</legend><div class="fichas">${d.sedes.map((s, k) => `<label><input type="radio" name="sede" id="sede-${s.id}" value="${s.id}"${k ? "" : " checked"}><span>${esc(s.n)}<small>${esc(s.diasTxt)}</small></span></label>`).join("")}</div></fieldset>
    <fieldset><legend>¿Para quién es la clase?</legend><div class="fichas">${[["ninos", "Para niños"], ["adultos", "Jóvenes o adultos"]].map(([v, t], k) => `<label><input type="radio" name="quien" id="quien-${v}" value="${v}"${k ? " checked" : ""}><span>${t}</span></label>`).join("")}</div></fieldset>
    <label class="campo" for="de-parte">¿Cómo te llamas? <small>Es opcional</small><input type="text" id="de-parte" name="parte" autocomplete="given-name" maxlength="40" enterkeyhint="done"></label>
  </form>
  <section class="losa g-globo" data-c="blanco"><h2>Tu mensaje</h2><p class="globo" data-globo aria-live="polite">${esc(d.contacto.mensaje)}</p><a class="boton ancho" data-mandar href="${wsp(d.contacto.mensaje)}" ${fuera}>${i("wsp")}Abrir WhatsApp</a><p class="chica">Se abre WhatsApp con el mensaje listo y tú decides si lo envías. Respondemos personalmente cada mensaje.</p></section>
  <a class="losa g-medio dato-suelto" data-c="tela" href="${wsp(d.contacto.mensaje)}" ${fuera}>${i("wsp")}<span>WhatsApp<b>${d.contacto.whatsappTxt}</b></span></a>
  <a class="losa g-medio dato-suelto" data-c="tela" href="${ig}" ${fuera}>${i("ig")}<span>Instagram<b>@night.class<wbr>.kenpo</b></span></a>`,

    cinturones: () => { const c = d.cinturones, g0 = c.grados[0]; return `
  <section class="losa g-vitrina" data-c="tela" data-vitrina><div class="muestra">${cinto(g0.c, "grande")}</div>
    <div class="ficha" aria-live="polite"><h2 class="nombre"><span class="ajusta" data-v-nombre>${esc(g0.n)}</span></h2><p class="dato" data-v-grado>${esc(g0.g)}</p><p data-v-texto>${esc(g0.d)}</p></div>
    <div class="rollos" role="group" aria-label="Elige un cinturón">${c.grados.map((g, k) => `<button type="button" data-grado="${k}" data-c="${g.c}" data-n="${esc(g.n)}" data-g="${esc(g.g)}" data-d="${esc(g.d)}" aria-pressed="${k === 0}" aria-label="${esc(g.n)}, ${esc(g.g)}"><i></i><span>${esc(k === 9 ? "Dan" : g.g)}</span></button>`).join("")}</div></section>
  <header class="suelto"><h2 class="grande">${esc(c.etapasTit)}</h2><p>Resumen la evolución de cada alumno dentro del sistema.</p></header>
  ${c.etapas.map(e => `<section class="losa g-cuarto" data-c="${e.c}">${nombre(e.t, "h3")}<p>${esc(e.d)}</p></section>`).join("")}`; },

    alumnos: () => `<div class="area bento" data-area>
    <form class="losa g-llave" data-c="blanco" data-llave autocomplete="off" novalidate><h2>Escribe tu código</h2>
      <p>Es el que te entregó tu instructor. Empieza con NC.</p>
      <label class="solo-voz" for="grado-nc">Código de tu grado</label>
      <input id="grado-nc" name="grado-nc" type="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="24" placeholder="NC-" data-lpignore="true" data-1p-ignore data-bwignore data-form-type="other">
      <button class="boton ancho" type="submit">${i("llave")}<span>Abrir mi material</span></button><p class="aviso" role="status" data-aviso></p></form>
    <section class="losa g-que" data-c="rojo"><h2>Qué hay adentro</h2><ul class="hebras"><li>Planos de tu grado</li><li>Técnicas paso a paso</li><li>Videos de formas y sets</li><li>Programa técnico</li></ul></section>
    <section class="losa g-seguro" data-c="tela"><h2>Solo se abre con tu código</h2><p>El material está cifrado y se descifra en tu propio teléfono. La página no pide ni guarda tu nombre.</p></section>
  </div>
  <noscript><p class="suelto">Para abrir el material necesitas activar JavaScript en tu navegador.</p></noscript>`,
  };

  const sigue = id => {
    const k = d.zonas.findIndex(z => z.id === id), s = d.zonas[(k + 1) % d.zonas.length];
    return `<nav class="sigue" aria-label="Otras zonas">
  <a class="losa siguiente" data-c="${s.cinturon}" ${ir(s.id)}><small>Sigue con</small>${nombre(s.nombre)}<span class="ir">${i("flecha")}</span></a>
  <ul>${[{ id: "portada", nombre: "Inicio", cinturon: "rojo" }, ...d.zonas.filter(z => z.id !== id && z.id !== s.id)].map(z => `<li><a data-c="${z.cinturon}" ${ir(z.id)}>${esc(z.nombre)}</a></li>`).join("")}</ul></nav>`;
  };

  const apartado = id => { const z = Z[id]; return `
<header class="cabeza" data-c="${z.cinturon}"><a class="volver" ${ir("portada")}>${i("atras")}Inicio</a><h1 class="nombre" tabindex="-1"><span class="ajusta">${esc(z.nombre)}</span></h1>${cinto(z.cinturon, "atado")}</header>
<p class="entrada">${esc(z.intro)}</p>
<div class="bento z-${id}">${dentro[id]()}
</div>
${sigue(id)}
${pie()}
<a class="flota" data-c="${z.cinturon}" ${ir("portada")} aria-hidden="true" tabindex="-1">${i("atras")}Inicio</a>`; };

  const vista = id => id === "portada" ? portada() : apartado(id);
  const titulo = id => id === "portada" ? `${d.marca.nombre} · Concón y Quintero` : `${Z[id].titulo} · ${d.marca.nombre}`;
  const descripcion = id => id === "portada" ? "Academia de Kenpo Karate en Concón y Quintero. Clases para niños, jóvenes y adultos bajo el linaje de G.M. Larry Tatum. Tu primera clase no cuesta nada." : Z[id].desc;
  const url = id => `https://${d.marca.dominio}${id === "portada" ? "/" : `/${id}/`}`;

  const ldNegocio = () => ({
    "@context": "https://schema.org", "@type": "SportsActivityLocation", "@id": `${url("portada")}#academia`, name: d.marca.nombre, description: descripcion("portada"), url: url("portada"),
    image: `${url("portada")}og.jpg`, logo: `${url("portada")}medios/logo-kenpo.webp`, telephone: "+" + d.contacto.whatsapp, sameAs: [ig],
    location: d.sedes.map(s => ({
      "@type": "Place", name: `${d.marca.corto} ${s.n}`, address: { "@type": "PostalAddress", streetAddress: s.dir, addressLocality: s.n, addressRegion: "Valparaíso", addressCountry: "CL" },
      openingHoursSpecification: { "@type": "OpeningHoursSpecification", dayOfWeek: s.dias.map(n => ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][n]), opens: s.de, closes: s.a },
    })),
  });
  const ldMigas = id => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Inicio", item: url("portada") }, { "@type": "ListItem", position: 2, name: Z[id].titulo, item: url(id) }] });

  const pagina = (id, v) => {
    const todas = ["portada", ...d.zonas.map(z => z.id)], ld = id === "portada" ? ldNegocio() : ldMigas(id), json = o => JSON.stringify(o).replace(/</g, "\\u003c");
    const buscar = modo === "anclas" ? `\n<meta name="claude:search" content="Web de una academia de Kenpo Karate en Concón y Quintero. La portada es una grilla bento con los colores de los cinturones y cada zona abre su propio apartado con un cinturón que se amarra: nosotros, horarios, clases en video, disciplina, galería, primera clase, cinturones y un área de alumnos cifrada. Sitio de artes marciales, dojo, karate.">` : "";
    return `<!DOCTYPE html>
<html lang="es-CL" data-modo="${modo}" data-raiz="${raiz}">
<head>
<meta charset="utf-8">
<title>${esc(modo === "anclas" ? "Kenpo Karate" : titulo(id))}</title>${buscar}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="${esc(descripcion(id))}">
<meta name="theme-color" content="#131214">
<meta name="color-scheme" content="dark">${modo === "rutas" ? `
<link rel="canonical" href="${url(id)}">${id === "alumnos" ? '\n<meta name="robots" content="noindex">' : ""}
<meta property="og:type" content="website"><meta property="og:locale" content="es_CL"><meta property="og:site_name" content="${esc(d.marca.nombre)}">
<meta property="og:title" content="${esc(titulo(id))}"><meta property="og:description" content="${esc(descripcion(id))}"><meta property="og:url" content="${url(id)}">
<meta property="og:image" content="${url("portada")}og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/icono.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="/apple-touch-icon.png">` : ""}
<link rel="preload" href="${u("letras/anybody.woff2")}" as="font" type="font/woff2" crossorigin><link rel="preload" href="${u("letras/hanken.woff2")}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${u("estilo.css")}?v=${v}">${modo === "rutas" ? `\n<script type="application/ld+json">${json(ld)}</script>` : ""}
</head>
<body>
${sprite}
<a class="salto" href="#contenido">Saltar al contenido</a>
<main id="contenido" tabindex="-1"><div class="vista ${id === "portada" ? "portada" : "apartado"}" data-vista="${id}">${vista(id)}
</div></main>
<div id="paso" class="apartado" aria-hidden="true" hidden><div class="hoja"></div></div>
<dialog id="visor" aria-label="Visor de fotos y videos"><div class="pista" tabindex="-1"></div><button type="button" class="redondo cerrar" aria-label="Cerrar">${i("cerrar")}</button><button type="button" class="redondo ant" aria-label="Anterior">${i("atras")}</button><button type="button" class="redondo sig" aria-label="Siguiente">${i("flecha")}</button></dialog>
${todas.filter(z => z !== id).map(z => `<template data-vista="${z}" data-titulo="${esc(titulo(z))}">${vista(z)}</template>`).join("\n")}
<script id="datos" type="application/json">${json({ titulo: titulo(id), sedes: d.sedes, contacto: d.contacto, clases: d.clases.videos, docs: d.disciplina.docs, galeria: d.galeria })}</script>
<script src="${u("sitio.js")}?v=${v}" defer></script>
<script src="${u("alumnos.js")}?v=${v}" defer></script>
</body>
</html>
`;
  };
  return { pagina, url, zonas: d.zonas.map(z => z.id) };
}
