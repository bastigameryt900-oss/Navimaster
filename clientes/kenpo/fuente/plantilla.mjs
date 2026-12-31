// Genera index.html a partir de datos.json
const IC = {
  escudo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 2 4 5v6c0 5 3.5 8.5 8 11 4.5-2.5 8-6 8-11V5z"/></svg>',
  rayo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
  diana:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>',
  corazon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 21s-7.5-4.6-10-9.2C.6 9 1.7 5.5 5 5c2-.3 3.3.9 4 2 1-1.5 2.5-2.4 4.5-2C17 5.5 18 9 17 11.8 15.5 16.4 12 21 12 21z"/></svg>',
  gente:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5a3 3 0 0 1 0 6"/><path d="M19 20a6 6 0 0 0-3-5"/></svg>',
  fuego:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 2s5 4 5 9a5 5 0 0 1-10 0c0-2 1-3 1-3 0 2 1.5 3 1.5 3C8 9 12 7 12 2z"/></svg>',
  shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 2 4 5v6c0 5 3.5 8.5 8 11 4.5-2.5 8-6 8-11V5z"/><path d="m9 12 2 2 4-4"/></svg>',
  pesa:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6.5 6.5 17.5 17.5M4 8l-1 1 2 2M20 16l1-1-2-2M8 4 7 5l2 2M16 20l1-1-2-2"/></svg>',
  foco:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>',
  flecha:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  sol:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/></svg>',
  luna:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>',
  menu:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
  x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  wa:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M.1 24l1.7-6.2A11.9 11.9 0 1 1 12 24a11.9 11.9 0 0 1-5.8-1.5L.1 24zm6.4-3.8.4.2a9.9 9.9 0 1 0-3.4-3.4l.2.4-1 3.7 3.8-.9zM17.5 14c-.1-.2-.5-.4-1-.6s-1.4-.7-1.6-.8-.4-.1-.6.1-.6.8-.8 1-.3.2-.6.1a8.1 8.1 0 0 1-2.4-1.5 9 9 0 0 1-1.6-2c-.2-.3 0-.4.1-.6l.5-.5c.1-.2.2-.3.3-.5a.6.6 0 0 0 0-.5c0-.2-.6-1.5-.9-2s-.4-.5-.6-.5h-.5a1 1 0 0 0-.7.3A3 3 0 0 0 5 8.8c0 1.3.9 2.6 1.1 2.8a11 11 0 0 0 4.3 3.8c2 .9 2 .6 2.4.5a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.2z"/></svg>',
  ig:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>',
  pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 22s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  reloj:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
};
const BEN_IC = [IC.shield, IC.pesa, IC.foco, IC.gente];
const esc = s => String(s==null?"":s).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const mmss = s => (s>=60? Math.floor(s/60)+":"+String(s%60).padStart(2,"0") : "0:"+String(s).padStart(2,"0"));

export function construirPagina(d){
  const C=d.contacto, waURL="https://wa.me/"+C.whatsapp+"?text="+encodeURIComponent("Hola, quiero coordinar mi primera clase gratis de Kenpo.");
  const igURL="https://www.instagram.com/"+C.instagram+"/";

  const navLinks = d.nav.map(n=>`<a href="#${n.id}">${esc(n.txt)}</a>`).join("");
  const navLinksM = d.nav.map((n,i)=>`<a href="#${n.id}"><span>0${i+1}</span>${esc(n.txt)}</a>`).join("");

  const valores = d.nosotros.valores.map((v,i)=>`
    <article class="valor" data-rev data-d="${(i%2)+1}">
      <div class="ic">${IC[v.ic]||IC.escudo}</div>
      <h4>${esc(v.t)}</h4><p>${esc(v.d)}</p>
    </article>`).join("");

  const cadena = d.nosotros.linaje.cadena.map(c=>`
    <div class="linaje-item"><div class="n">${esc(c.n)}</div><div class="r">${esc(c.r)}</div></div>`).join("");

  const secuencia = d.disciplina.secuencia.map(p=>`
    <div class="paso" data-rev data-d="1"><div class="np">${esc(p.n)}</div><h4>${esc(p.t)}</h4><p>${esc(p.d)}</p></div>`).join("");

  const beneficios = d.disciplina.beneficios.map((b,i)=>`
    <div class="benef"><div class="mk">${BEN_IC[i]||IC.shield}</div><div><h4>${esc(b.t)}</h4><p>${esc(b.d)}</p></div></div>`).join("");

  const docs = d.disciplina.docs.map(x=>`
    <figure class="doc" data-rev><img src="medios/${x.img}" alt="${esc(x.t)}" loading="lazy"><figcaption>${esc(x.t)}</figcaption></figure>`).join("");

  const cint = d.cinturones.lista.map((b,i)=>{
    const rayas = b.s>0 ? Array.from({length:b.s},(_,k)=>`<span class="raya" style="right:${14+k*9}px"></span>`).join("") : "";
    return `<article class="cint" style="--cc:${b.c}" data-rev>
      <div class="cint-top"><span class="cint-grado">${esc(b.g)}</span></div>
      <div class="cint-belt" style="--cc:${b.c}"><span class="tip"></span>${rayas}</div>
      <h3>${esc(b.n)}</h3><p>${esc(b.d)}</p>
      <span class="num">${String(i+1).padStart(2,"0")}</span>
    </article>`;}).join("");

  const clips = d.clases.videos.map((v,i)=>`
    <div class="clip${v.destacado?" grande":""}" data-vid="medios/clases/${v.f}.mp4" data-tt="${esc(v.t)}" data-lug="${esc(v.l)}" tabindex="0" role="button" aria-label="Ver video: ${esc(v.t)}" data-rev>
      <img src="medios/posters/${v.f}.jpg" alt="${esc(v.t)}" loading="lazy" width="${v.w}" height="${v.h}">
      <div class="clip-grad"></div>
      <span class="clip-dur">${mmss(v.s)}</span>
      <span class="clip-ig">${IC.ig}</span>
      <div class="clip-play">${IC.play}</div>
      <div class="clip-info"><span class="lug">${IC.pin} ${esc(v.l)}</span><h4>${esc(v.t)}</h4><p>${esc(v.d)}</p></div>
    </div>`).join("");

  const gfotos = d.galeria.fotos.map(f=>`
    <figure class="gfoto" data-img="medios/${f.img}" data-tt="${esc(f.t)}" data-cat="${esc(f.cat)}" tabindex="0" role="button" aria-label="Ampliar: ${esc(f.t)}" data-rev>
      <img src="medios/${f.img}" alt="${esc(f.t)}" loading="lazy">
      <figcaption><div class="cat">${esc(f.cat)}</div><div class="tt">${esc(f.t)}</div></figcaption>
    </figure>`).join("");

  const sedes = C.sedes.map(s=>`
    <div class="sede" data-rev><h4>${IC.pin} ${esc(s.n)}</h4><p class="dir">${esc(s.dir)}</p>
      <span class="hora">${IC.reloj} ${esc(s.dias)} · <b>${esc(s.hora)}</b></span></div>`).join("");

  const membresias = C.membresias.map(m=>`<span>${esc(m)}</span>`).join("");
  const tira = Array.from({length:2},()=>`<span>Disciplina</span><span>Técnica</span><span>Respeto</span><span>Evolución</span><span>Defensa personal</span><span>Comunidad</span>`).join("");

  const jsonld = {
    "@context":"https://schema.org","@type":"SportsActivityLocation",
    "name":"Night Class Kenpo · Power Evolution","description":d.marca.lema,
    "url":"https://"+d.marca.dominio,"telephone":"+"+C.whatsapp,
    "sameAs":[igURL],
    "address":C.sedes.map(s=>({"@type":"PostalAddress","streetAddress":s.dir,"addressRegion":"Valparaíso","addressCountry":"CL"})),
    "sport":"Kenpo Karate"
  };

  return `<!DOCTYPE html>
<html lang="es" data-tema="oscuro">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<title>Kenpo Karate</title>
<meta name="claude:search" content="Sitio de la academia Night Class Kenpo · Power Evolution en Concón y Quintero, Chile. Clases nocturnas de American Kenpo Karate y defensa personal bajo el linaje de G.M. Larry Tatum. Primera clase gratis, galería de clases en video y área de alumnos cifrada.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Academia de American Kenpo Karate en Concón y Quintero. Clases nocturnas de defensa personal para todas las edades, bajo el linaje de G.M. Larry Tatum. Tu primera clase es gratis.">
<meta name="theme-color" content="#09090b">
<link rel="canonical" href="https://${d.marca.dominio}/">
<meta property="og:type" content="website">
<meta property="og:title" content="Night Class Kenpo · Power Evolution">
<meta property="og:description" content="American Kenpo Karate en Concón y Quintero. Clases nocturnas de defensa personal. Tu primera clase es gratis.">
<meta property="og:image" content="https://${d.marca.dominio}/medios/og.webp">
<meta property="og:url" content="https://${d.marca.dominio}/">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="medios/belts/negro.webp" type="image/webp">
<link rel="apple-touch-icon" href="medios/logo-kenpo.webp">
<link rel="preload" as="font" type="font/woff2" href="medios/fuentes/special-gothic.woff2" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="medios/fuentes/hanken.woff2" crossorigin>
<link rel="stylesheet" href="fuente/estilo.css">
<link rel="stylesheet" href="fuente/area.css">
<script type="application/ld+json">${JSON.stringify(jsonld)}</script>
</head>
<body>
<div class="fondo"></div><div class="grano"></div>

<!-- NAV -->
<header class="nav">
  <div class="env">
    <a href="#top" class="logo"><img src="medios/logo-kenpo.webp" alt=""><div>Night <b>Class</b><span>Kenpo · Power Evolution</span></div></a>
    <nav class="nav-links">${navLinks}</nav>
    <div class="nav-acc">
      <button class="icono-btn js-tema" aria-label="Cambiar tema">${IC.sol}${IC.luna}</button>
      <button class="icono-btn js-abrir-acceso" aria-label="Área de alumnos">${IC.lock}</button>
      <a class="btn btn-oro" href="${waURL}" target="_blank" rel="noopener">Clase gratis</a>
      <button class="icono-btn burger js-burger" aria-label="Menú">${IC.menu}</button>
    </div>
  </div>
</header>

<!-- MENÚ MÓVIL -->
<div class="menu-movil">
  <button class="icono-btn cerrar js-cerrar-menu" aria-label="Cerrar">${IC.x}</button>
  <nav>${navLinksM}</nav>
  <div class="mm-pie">
    <a class="btn btn-oro" href="${waURL}" target="_blank" rel="noopener">Clase gratis</a>
    <button class="btn btn-linea js-abrir-acceso">${IC.lock} Alumnos</button>
  </div>
</div>

<main id="top">

<!-- HERO -->
<section class="hero">
  <div class="hero-bg"><img src="medios/galeria-3.webp" alt="" fetchpriority="high"></div>
  <div class="env"><div class="hero-grid">
    <div>
      <div class="hero-kick kicker">${esc(d.hero.kicker)}</div>
      <div class="hero-free"><span class="pt"></span>${esc(d.hero.cta1)}</div>
      <h1><span class="l1">${esc(d.hero.t1)}</span><span class="l2">${esc(d.hero.t2)}</span></h1>
      <p class="hero-sub">${esc(d.hero.sub)}</p>
      <div class="hero-cta">
        <a class="btn btn-oro" href="${waURL}" target="_blank" rel="noopener">${IC.wa} ${esc(d.hero.cta1)}</a>
        <a class="btn btn-linea" href="#clases">${IC.play} ${esc(d.hero.cta2)}</a>
      </div>
      <div class="hero-datos">
        ${d.hero.datos.map(x=>`<div class="hero-dato"><div class="n js-contar" data-n="${esc(x.n)}">0</div><div class="l">${esc(x.l)}</div></div>`).join("")}
      </div>
    </div>
    <div class="hero-emblema">
      <div class="anillo"></div><div class="anillo b"></div>
      <img src="medios/logo-kenpo.webp" alt="Emblema Black Tiger Kenpo">
    </div>
  </div></div>
  <div class="scroll-ind">Scroll<div class="riel"></div></div>
</section>

<!-- NOSOTROS -->
<section class="seccion" id="nosotros">
  <div class="env">
    <div class="nos-grid">
      <div class="nos-txt">
        <div class="kicker" data-rev>${esc(d.nosotros.kicker)}</div>
        <h2 class="t-sec" data-rev>${esc(d.nosotros.titulo)}</h2>
        ${d.nosotros.parr.map(p=>`<p data-rev>${esc(p)}</p>`).join("")}
        <div class="linaje" data-rev>
          <h3>${esc(d.nosotros.linaje.titulo)}</h3>${cadena}
        </div>
      </div>
      <div class="valores">${valores}</div>
    </div>
  </div>
</section>

<!-- TIRA -->
<div class="tira"><div class="tira-in">${tira}</div></div>

<!-- DISCIPLINA -->
<section class="seccion" id="disciplina">
  <div class="env">
    <div class="kicker" data-rev>${esc(d.disciplina.kicker)}</div>
    <h2 class="t-sec" data-rev>${esc(d.disciplina.titulo)}</h2>
    <p class="intro" data-rev>${esc(d.disciplina.intro)}</p>
    <div class="secuencia">${secuencia}</div>
    <div class="disc-cita-wrap" data-rev>
      <blockquote class="disc-cita">${esc(d.disciplina.cita)}<span class="aut">— ${esc(d.disciplina.citaAutor)}</span></blockquote>
    </div>
    <div class="disc-bottom">
      <div class="beneficios" data-rev>${beneficios}</div>
      <div class="docs" data-rev>${docs}</div>
    </div>
  </div>
</section>

<!-- CINTURONES -->
<section class="seccion" id="cinturones">
  <div class="env">
    <div class="kicker" data-rev>${esc(d.cinturones.kicker)}</div>
    <h2 class="t-sec" data-rev>${esc(d.cinturones.titulo)}</h2>
    <p class="intro" data-rev>${esc(d.cinturones.intro)}</p>
  </div>
  <div class="env"><div class="cint-rail">${cint}</div>
    <div class="cint-cta" data-rev>El material técnico de cada grado vive en el <strong>área de alumnos</strong>, con acceso privado.
      <button class="btn btn-linea js-abrir-acceso">${IC.lock} Entrar</button></div>
  </div>
</section>

<!-- CLASES -->
<section class="seccion" id="clases">
  <div class="env">
    <div class="kicker" data-rev>${esc(d.clases.kicker)}</div>
    <h2 class="t-sec" data-rev>${esc(d.clases.titulo)}</h2>
    <p class="intro" data-rev>${esc(d.clases.intro)}</p>
    <div class="clases-grid">${clips}</div>
  </div>
</section>

<!-- GALERÍA -->
<section class="seccion" id="galeria">
  <div class="env">
    <div class="kicker" data-rev>${esc(d.galeria.kicker)}</div>
    <h2 class="t-sec" data-rev>${esc(d.galeria.titulo)}</h2>
    <div class="gal-grid">${gfotos}</div>
  </div>
</section>

<!-- CONTACTO -->
<section class="seccion" id="contacto">
  <div class="env">
    <div class="kicker" data-rev>${esc(d.contacto.kicker)}</div>
    <h2 class="t-sec" data-rev>${esc(d.contacto.titulo)}</h2>
    <div class="cont-grid">
      <div>${sedes}
        <div class="membresias" data-rev>${membresias}</div>
      </div>
      <div class="cont-cta" data-rev>
        <span class="free"><span class="pt" style="width:8px;height:8px;border-radius:50%;background:currentColor"></span> Sin costo</span>
        <h3>${esc(d.contacto.sub)}</h3>
        <p>Elige por dónde prefieres escribirnos:</p>
        <div class="cont-canales">
          <a class="canal wa" href="${waURL}" target="_blank" rel="noopener"><span class="ic">${IC.wa}</span><span class="tx"><b>WhatsApp</b><span>${esc(C.whatsappTxt)}</span></span><span class="fl">${IC.flecha}</span></a>
          <a class="canal ig" href="${igURL}" target="_blank" rel="noopener"><span class="ic">${IC.ig}</span><span class="tx"><b>Instagram</b><span>@${esc(C.instagram)}</span></span><span class="fl">${IC.flecha}</span></a>
        </div>
      </div>
    </div>
  </div>
</section>

</main>

<!-- FOOTER -->
<footer class="pie">
  <div class="env">
    <div class="pie-grid">
      <div>
        <div class="logo"><img src="medios/logo-kenpo.webp" alt="" style="width:38px"><div>Night <b>Class</b><span>Kenpo · Power Evolution</span></div></div>
        <p>${esc(d.marca.lema)}</p>
      </div>
      <div><h5>Navegación</h5>${d.nav.map(n=>`<a href="#${n.id}">${esc(n.txt)}</a>`).join("")}</div>
      <div><h5>Contacto</h5>
        <a href="${waURL}" target="_blank" rel="noopener">WhatsApp ${esc(C.whatsappTxt)}</a>
        <a href="${igURL}" target="_blank" rel="noopener">Instagram @${esc(C.instagram)}</a>
        ${C.sedes.map(s=>`<a href="#contacto">${esc(s.n)}</a>`).join("")}
        <button class="btn btn-ghost js-abrir-acceso" style="padding-left:0">${IC.lock} Área de alumnos</button>
      </div>
    </div>
    <div class="pie-bottom">
      <span>© <span class="js-anio">2026</span> Night Class Kenpo · Power Evolution — Concón, Chile</span>
      <span>FEKACHI · LTKKA Chile</span>
    </div>
  </div>
</footer>

<!-- MODAL ACCESO -->
<div class="capa" id="modal-acceso">
  <div class="modal">
    <button class="icono-btn cerrar-x js-cerrar-acceso" aria-label="Cerrar">${IC.x}</button>
    <div class="ic-top">${IC.lock}</div>
    <p class="et">Área de alumnos</p>
    <h2>Ingresa tu código</h2>
    <p class="ayuda">Usa el código privado de tu grado. Te lo entrega tu profesor y abre el material de tu cinturón y de los anteriores.</p>
    <form id="form-acceso" autocomplete="off">
      <div class="campo">
        <label for="codigo">Código de acceso</label>
        <input id="codigo" name="codigo" type="password" inputmode="text" placeholder="NC-XXXXX-XXXXX" autocomplete="off" autocapitalize="characters" spellcheck="false">
        <button type="button" class="ver" aria-label="Mostrar código">${IC.sol}</button>
      </div>
      <p class="msg" role="alert"></p>
      <button type="submit" class="btn btn-oro" id="btn-entrar">${IC.lock} Entrar</button>
    </form>
    <div class="nota">${IC.shield}<span>Acceso cifrado de extremo a extremo. No guardamos tu nombre ni tu clave: el material sólo se descifra en tu dispositivo con tu código.</span></div>
  </div>
</div>

<!-- ÁREA DE ALUMNOS -->
<div class="area" id="area">
  <div class="area-nav"><div class="env">
    <div class="area-id"><div class="pin">${IC.shield}</div><div><b id="area-id-nombre">Área de alumnos</b><span id="area-id-grado"></span></div></div>
    <div style="display:flex;gap:.5rem">
      <button class="icono-btn js-tema" aria-label="Tema">${IC.sol}${IC.luna}</button>
      <button class="btn btn-linea js-salir">Salir</button>
    </div>
  </div></div>
  <div class="env">
    <div id="belt-tabs" class="belt-tabs"></div>
    <div id="area-panel" class="area-panel"></div>
    <div class="area-fin">Night Class Kenpo · Power Evolution — material técnico privado para alumnos inscritos.</div>
  </div>
</div>

<!-- LIGHTBOX público -->
<div class="lb"><button class="icono-btn cerrar-x" aria-label="Cerrar">${IC.x}</button>
  <button class="lb-nav ant" aria-label="Anterior">${IC.flecha}</button>
  <div class="lb-media"></div>
  <button class="lb-nav sig" aria-label="Siguiente">${IC.flecha}</button>
  <div class="lb-cap"></div>
</div>
<!-- LIGHTBOX área -->
<div class="lb" id="lb-area"><button class="icono-btn cerrar-x" aria-label="Cerrar">${IC.x}</button>
  <button class="lb-nav ant" aria-label="Anterior">${IC.flecha}</button>
  <div class="lb-media" id="lb-area-media"></div>
  <button class="lb-nav sig" aria-label="Siguiente">${IC.flecha}</button>
  <div class="lb-cap" id="lb-area-cap"></div>
</div>

<script src="fuente/js/sitio.js" defer></script>
<script src="fuente/js/alumnos.js" defer></script>
</body>
</html>`;
}
