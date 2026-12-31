/* ===== Night Class Kenpo — interacciones del sitio ===== */
(function(){
  "use strict";
  var $=function(s,c){return (c||document).querySelector(s);};
  var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s));};

  /* ---- Tema claro/oscuro ---- */
  var TKEY="nck-tema";
  function leerTema(){try{return localStorage.getItem(TKEY);}catch(e){return null;}}
  function ponerTema(t){
    document.documentElement.dataset.tema=t;
    try{localStorage.setItem(TKEY,t);}catch(e){}
    $$(".js-tema .ic-sol,.js-tema .ic-luna").forEach(function(el){el.style.display="none";});
    var sel=t==="claro"?".ic-luna":".ic-sol";
    $$(".js-tema "+sel).forEach(function(el){el.style.display="block";});
  }
  (function(){ponerTema(leerTema()||"oscuro");})();
  $$(".js-tema").forEach(function(b){b.addEventListener("click",function(){
    ponerTema(document.documentElement.dataset.tema==="claro"?"oscuro":"claro");
  });});

  /* ---- Nav fija ---- */
  var nav=$(".nav");
  function alScroll(){ if(nav) nav.classList.toggle("fija",window.scrollY>24); }
  alScroll(); window.addEventListener("scroll",alScroll,{passive:true});

  /* ---- Menú móvil ---- */
  var menu=$(".menu-movil");
  function abrirMenu(v){
    if(!menu)return;
    menu.classList.toggle("abierto",v);
    document.body.classList.toggle("sin-scroll",v);
  }
  $$(".js-burger").forEach(function(b){b.addEventListener("click",function(){abrirMenu(true);});});
  $$(".js-cerrar-menu").forEach(function(b){b.addEventListener("click",function(){abrirMenu(false);});});
  if(menu) $$("a",menu).forEach(function(a){a.addEventListener("click",function(){abrirMenu(false);});});

  /* ---- Reveal ---- */
  if("IntersectionObserver" in window){
    var io=new IntersectionObserver(function(ents){
      ents.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("ver"); io.unobserve(e.target); } });
    },{threshold:.12,rootMargin:"0px 0px -8% 0px"});
    $$("[data-rev]").forEach(function(el){io.observe(el);});
  }else{
    $$("[data-rev]").forEach(function(el){el.classList.add("ver");});
  }

  /* ---- Contador hero ---- */
  function contar(el){
    var fin=parseInt(el.getAttribute("data-n"),10); if(isNaN(fin)){el.textContent=el.getAttribute("data-n");return;}
    var ini=null,dur=1200;
    function paso(t){ if(!ini)ini=t; var p=Math.min((t-ini)/dur,1);
      el.textContent=Math.round(fin*(0.2+0.8*p*(2-p)));
      if(p<1)requestAnimationFrame(paso); else el.textContent=fin; }
    requestAnimationFrame(paso);
  }
  if("IntersectionObserver" in window){
    var ioc=new IntersectionObserver(function(ents){ents.forEach(function(e){if(e.isIntersecting){contar(e.target);ioc.unobserve(e.target);}});},{threshold:.6});
    $$(".js-contar").forEach(function(el){ioc.observe(el);});
  }else{$$(".js-contar").forEach(function(el){el.textContent=el.getAttribute("data-n");});}

  /* ---- Brillo puntero en tarjetas valor ---- */
  $$(".valor").forEach(function(c){
    c.addEventListener("pointermove",function(e){
      var r=c.getBoundingClientRect();
      c.style.setProperty("--mx",(e.clientX-r.left)+"px");
      c.style.setProperty("--my",(e.clientY-r.top)+"px");
    });
  });

  /* ---- Lightbox unificado (imágenes + videos) ---- */
  var lb=$(".lb"), lbMedia=$(".lb-media"), lbCap=$(".lb-cap"), grupoActual=[], idx=0;
  function abrirLB(grupo,i){
    grupoActual=grupo; idx=i; pintarLB();
    lb.classList.add("abierta"); document.body.classList.add("sin-scroll");
  }
  function cerrarLB(){
    lb.classList.remove("abierta"); document.body.classList.remove("sin-scroll");
    lbMedia.innerHTML="";
  }
  function pintarLB(){
    var it=grupoActual[idx]; if(!it)return;
    lbMedia.innerHTML="";
    if(it.tipo==="video"){
      var v=document.createElement("video");
      v.src=it.src; v.controls=true; v.autoplay=true; v.playsInline=true; v.loop=true;
      v.setAttribute("playsinline",""); lbMedia.appendChild(v);
    }else{
      var im=document.createElement("img"); im.src=it.src; im.alt=it.tt||""; lbMedia.appendChild(im);
    }
    lbCap.innerHTML=(it.lug?"<span>"+it.lug+"</span> · ":"")+(it.tt||"");
    $$(".lb-nav").forEach(function(b){b.style.display=grupoActual.length>1?"grid":"none";});
  }
  function mover(d){ idx=(idx+d+grupoActual.length)%grupoActual.length; pintarLB(); }
  if(lb){
    $(".lb .cerrar-x").addEventListener("click",cerrarLB);
    $(".lb-nav.ant").addEventListener("click",function(){mover(-1);});
    $(".lb-nav.sig").addEventListener("click",function(){mover(1);});
    lb.addEventListener("click",function(e){if(e.target===lb)cerrarLB();});
    document.addEventListener("keydown",function(e){
      if(!lb.classList.contains("abierta"))return;
      if(e.key==="Escape")cerrarLB(); if(e.key==="ArrowRight")mover(1); if(e.key==="ArrowLeft")mover(-1);
    });
  }

  /* clases (videos) */
  var clips=$$(".clip");
  var grpClases=clips.map(function(c){return {tipo:"video",src:c.getAttribute("data-vid"),tt:c.getAttribute("data-tt"),lug:c.getAttribute("data-lug")};});
  clips.forEach(function(c,i){c.addEventListener("click",function(){abrirLB(grpClases,i);});
    c.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();abrirLB(grpClases,i);}});});

  /* galería (fotos) */
  var fotos=$$(".gfoto");
  var grpGal=fotos.map(function(f){return {tipo:"img",src:f.getAttribute("data-img"),tt:f.getAttribute("data-tt"),lug:f.getAttribute("data-cat")};});
  fotos.forEach(function(f,i){f.addEventListener("click",function(){abrirLB(grpGal,i);});
    f.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();abrirLB(grpGal,i);}});});

  /* año footer */
  $$(".js-anio").forEach(function(e){e.textContent=new Date().getFullYear();});
})();
