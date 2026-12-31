/* ============================================================
   Área de alumnos — acceso cifrado (AES-GCM + PBKDF2, WebCrypto)
   No hay nombres ni claves en el código: todo el material está
   cifrado y sólo se abre con el código de cada grado.
   ============================================================ */
(function(){
  "use strict";
  var $=function(s,c){return (c||document).querySelector(s);};
  var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s));};
  var subtle=window.crypto && window.crypto.subtle;
  var SKEY="nck-acceso";

  var ICON={
    img:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>',
    play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
    lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    doc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>',
    shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 2 4 5v6c0 5 3.5 8.5 8 11 4.5-2.5 8-6 8-11V5z"/><path d="m9 12 2 2 4-4"/></svg>'
  };

  /* ---- utilidades ---- */
  function b64toBuf(b){var s=atob(b),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a;}
  function normalizar(c){return (c||"").toUpperCase().replace(/[^A-Z0-9]/g,"");}

  async function derivarW(code,salt,iters){
    var base=await subtle.importKey("raw",new TextEncoder().encode(code),{name:"PBKDF2"},false,["deriveKey"]);
    return subtle.deriveKey({name:"PBKDF2",salt:salt,iterations:iters,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["decrypt"]);
  }
  async function importarClave(raw){return subtle.importKey("raw",raw,{name:"AES-GCM"},false,["decrypt"]);}
  async function abrir(key,buf){
    var iv=buf.slice(0,12),ct=buf.slice(12);
    return subtle.decrypt({name:"AES-GCM",iv:iv},key,ct);
  }
  async function bajar(id,carpeta){
    var r=await fetch("area/"+carpeta+"/"+id,{cache:"force-cache"});
    if(!r.ok)throw new Error("no se pudo cargar");
    return new Uint8Array(await r.arrayBuffer());
  }

  /* ---- estado ---- */
  var ACCESO=null;           // acceso.json
  var SESION=null;           // {nivel, grupos:{id:{key,manifest,tipo,lvl}}}
  var urlCache={};           // blobId -> objectURL

  async function cargarAcceso(){
    if(ACCESO)return ACCESO;
    var r=await fetch("area/acceso.json",{cache:"no-store"});
    if(!r.ok)throw new Error("Área no disponible");
    ACCESO=await r.json(); return ACCESO;
  }

  /* intenta un código: devuelve la sesión o null */
  async function intentar(code){
    code=normalizar(code); if(!code)return null;
    var ac=await cargarAcceso();
    var salt=b64toBuf(ac.salt);
    var W=await derivarW(code,salt,ac.iters);
    for(var i=0;i<ac.grants.length;i++){
      try{
        var buf=b64toBuf(ac.grants[i]);
        var pt=await abrir(W,buf);
        var grant=JSON.parse(new TextDecoder().decode(pt));
        // construir sesión
        var grupos={};
        for(var j=0;j<grant.items.length;j++){
          var it=grant.items[j];
          grupos[it.g]={ raw:b64toBuf(it.k), key:await importarClave(b64toBuf(it.k)), mid:it.m, tipo:it.t, lvl:it.lvl||0, nombre:it.n||"", grado:it.gr||"", color:it.c||"#888" };
        }
        return { nivel:grant.nivel, nombreNivel:grant.nn||"", grupos:grupos };
      }catch(e){ /* este grant no era */ }
    }
    return null;
  }

  async function manifiesto(g){
    if(g.manifest)return g.manifest;
    var buf=await bajar(g.mid,"m");
    var pt=await abrir(g.key,buf);
    g.manifest=JSON.parse(new TextDecoder().decode(pt));
    return g.manifest;
  }

  /* descifra un blob de media y devuelve objectURL (cacheado) */
  async function mediaURL(g,id,mime){
    if(urlCache[id])return urlCache[id];
    var buf=await bajar(id,"d");
    var pt=await abrir(g.key,buf);
    var url=URL.createObjectURL(new Blob([pt],{type:mime}));
    urlCache[id]=url; return url;
  }

  /* ============ UI ============ */
  var modal=$("#modal-acceso"), area=$("#area"), msg=$(".modal .msg"), input=$("#codigo");

  function abrirModal(){ if(modal){modal.classList.add("abierta");document.body.classList.add("sin-scroll");setTimeout(function(){input&&input.focus();},300);} }
  function cerrarModal(){ if(modal){modal.classList.remove("abierta");document.body.classList.remove("sin-scroll");} if(msg){msg.textContent="";msg.classList.remove("ok");} }
  function abrirArea(){ area.classList.add("abierta"); document.body.classList.add("sin-scroll"); }
  function cerrarArea(){ area.classList.remove("abierta"); document.body.classList.remove("sin-scroll"); }

  $$(".js-abrir-acceso").forEach(function(b){b.addEventListener("click",function(e){e.preventDefault();
    if(SESION)abrirArea(); else abrirModal();});});
  $$(".js-cerrar-acceso").forEach(function(b){b.addEventListener("click",cerrarModal);});
  if(modal)modal.addEventListener("click",function(e){if(e.target===modal)cerrarModal();});
  var verBtn=$(".campo .ver");
  if(verBtn)verBtn.addEventListener("click",function(){input.type=input.type==="password"?"text":"password";});

  var form=$("#form-acceso"), btnEntrar=$("#btn-entrar");
  if(form)form.addEventListener("submit",async function(e){
    e.preventDefault();
    if(!subtle){msg.textContent="Tu navegador no permite el acceso seguro.";return;}
    var code=input.value;
    btnEntrar.disabled=true; var txt=btnEntrar.innerHTML; btnEntrar.innerHTML='<span class="cargando"></span> Verificando…'; msg.textContent="";
    try{
      var s=await intentar(code);
      if(s){
        SESION=s;
        try{sessionStorage.setItem(SKEY,normalizar(code));}catch(e2){}
        msg.classList.add("ok"); msg.textContent="Acceso correcto.";
        await render();
        setTimeout(function(){cerrarModal();abrirArea();input.value="";msg.classList.remove("ok");msg.textContent="";},350);
      }else{
        msg.textContent="Código incorrecto. Revisa la tarjeta de tu grado.";
      }
    }catch(err){ msg.textContent="No se pudo verificar. Intenta de nuevo."; }
    btnEntrar.disabled=false; btnEntrar.innerHTML=txt;
  });

  $$(".js-salir").forEach(function(b){b.addEventListener("click",function(){
    SESION=null; try{sessionStorage.removeItem(SKEY);}catch(e){}
    Object.keys(urlCache).forEach(function(k){URL.revokeObjectURL(urlCache[k]);}); urlCache={};
    cerrarArea();
  });});

  /* ----- render del área ----- */
  var panel=$("#area-panel"), tabsCont=$("#belt-tabs"), areaId=$("#area-id-nombre"), areaIdSub=$("#area-id-grado");

  function ordenGrupos(){
    var gs=Object.keys(SESION.grupos).map(function(k){return SESION.grupos[k];});
    var belts=gs.filter(function(g){return g.tipo==="belt";}).sort(function(a,b){return a.lvl-b.lvl;});
    var prog=gs.filter(function(g){return g.tipo==="prog";})[0];
    return {belts:belts,prog:prog};
  }

  async function render(){
    var o=ordenGrupos();
    var miBelt=o.belts[o.belts.length-1];
    if(areaId)areaId.textContent=miBelt?("Cinturón "+miBelt.nombre):"Alumno";
    if(areaIdSub)areaIdSub.textContent=SESION.nombreNivel||(miBelt?miBelt.grado:"");
    // tabs
    tabsCont.innerHTML="";
    o.belts.forEach(function(g,i){
      var t=document.createElement("button"); t.className="belt-tab"; t.setAttribute("data-g",g.mid);
      t.innerHTML='<span class="pt" style="--cc:'+g.color+'"></span>'+g.nombre;
      t.addEventListener("click",function(){activar(g,t);});
      tabsCont.appendChild(t);
    });
    if(o.prog){
      var tp=document.createElement("button"); tp.className="belt-tab"; tp.innerHTML='<span class="pt" style="--cc:#d9a441"></span>Programa general';
      tp.addEventListener("click",function(){activarProg(o.prog,tp);});
      tabsCont.appendChild(tp);
    }
    // abrir mi propio cinturón
    var tabs=$$(".belt-tab",tabsCont);
    if(miBelt){ activar(miBelt,tabs[o.belts.indexOf(miBelt)]); }
    else if(o.prog){ activarProg(o.prog,tabs[tabs.length-1]); }
  }

  function marcarTab(t){ $$(".belt-tab",tabsCont).forEach(function(x){x.classList.remove("activo");}); if(t)t.classList.add("activo"); }

  async function activar(g,tab){
    marcarTab(tab); panel.innerHTML='<div class="vacio"><span class="cargando"></span> Descifrando material…</div>';
    try{
      var m=await manifiesto(g);
      var h="";
      h+='<div class="area-head"><p class="et">Grado '+esc(m.grado)+'</p><h1 style="--cc:'+g.color+'">Cinturón '+esc(m.nombre)+'</h1>'+(m.resumen?'<p>'+esc(m.resumen)+'</p>':'')+'</div>';
      // formas
      if(m.forms&&m.forms.length){
        h+='<div class="bloque"><h3>Formas y sets</h3><div class="chips">';
        m.forms.forEach(function(f){h+='<span class="chip">'+esc(f)+'</span>';});
        h+='</div></div>';
      }
      // plan / páginas del programa de este grado
      if(m.plans&&m.plans.length){
        h+='<div class="bloque"><h3>Programa del grado <span class="c">'+m.plans.length+'</span></h3><div class="rejilla rej-pag" id="pags-'+g.mid+'"></div></div>';
      }
      // técnicas
      if(m.techniques&&m.techniques.length){
        h+='<div class="bloque"><h3>Técnicas de defensa <span class="c">'+m.techniques.length+'</span></h3><div class="rejilla rej-tec" id="tec-'+g.mid+'"></div></div>';
      }
      // videos propios
      if(m.videos&&m.videos.length){
        h+='<div class="bloque"><h3>Videos del dojo <span class="c">'+m.videos.length+'</span></h3><div class="rejilla rej-vid" id="vid-'+g.mid+'"></div></div>';
      }
      // youtube
      if(m.youtube&&m.youtube.length){
        h+='<div class="bloque"><h3>Videos de referencia</h3><div class="rejilla rej-vid">'+m.youtube.map(ytCard).join("")+'</div></div>';
      }
      panel.innerHTML=h;
      enlazarYT();
      if(m.plans&&m.plans.length) pintarPaginas(g,m.plans,$("#pags-"+g.mid));
      if(m.techniques&&m.techniques.length) pintarTecnicas(g,m.techniques,$("#tec-"+g.mid));
      if(m.videos&&m.videos.length) pintarVideos(g,m.videos,$("#vid-"+g.mid));
    }catch(e){ panel.innerHTML='<div class="vacio">No se pudo abrir el material de este grado.</div>'; }
  }

  async function activarProg(g,tab){
    marcarTab(tab); panel.innerHTML='<div class="vacio"><span class="cargando"></span> Descifrando material…</div>';
    try{
      var m=await manifiesto(g);
      var h='<div class="area-head"><p class="et">Para todos los grados</p><h1>Programa Técnico · LTKKA Chile</h1><p>Documentos base del American Kenpo: historia, principios, promesas y matriz de exámenes.</p></div>';
      h+='<div class="aviso-seg"><div class="ic">'+ICON.shield+'</div><div><h4>Tu acceso es privado y cifrado</h4><p>Este material sólo se abre con el código de tu grado. No se guarda tu nombre ni tu clave en la página.</p></div></div>';
      if(m.pdf){ h+='<div class="area-pdf"><div class="ic">'+ICON.doc+'</div><div class="tx"><b>Programa Técnico completo (PDF)</b><span>Descárgalo para estudiar sin conexión.</span></div><button class="btn btn-oro js-pdf">Descargar PDF</button></div>'; }
      if(m.paginas&&m.paginas.length){ h+='<div class="bloque"><h3>Páginas del programa <span class="c">'+m.paginas.length+'</span></h3><div class="rejilla rej-pag" id="pags-prog"></div></div>'; }
      panel.innerHTML=h;
      if(m.paginas&&m.paginas.length) pintarPaginas(g,m.paginas,$("#pags-prog"));
      var pb=$(".js-pdf"); if(pb&&m.pdf)pb.addEventListener("click",async function(){
        pb.disabled=true;var t=pb.innerHTML;pb.innerHTML='<span class="cargando"></span> Preparando…';
        try{var u=await mediaURL(g,m.pdf.d,"application/pdf");var a=document.createElement("a");a.href=u;a.download=m.pdf.nombre||"programa-kenpo.pdf";document.body.appendChild(a);a.click();a.remove();}catch(e){}
        pb.disabled=false;pb.innerHTML=t;
      });
    }catch(e){ panel.innerHTML='<div class="vacio">No se pudo abrir el programa.</div>'; }
  }

  /* ---- pintores (descifrado perezoso) ---- */
  function pintarPaginas(g,plans,cont){
    plans.forEach(function(p){
      var c=document.createElement("div"); c.className="tarjeta pag";
      c.innerHTML='<div class="thumb"><div class="ph">'+ICON.img+'Página '+p.p+'</div></div><div class="pie-t">'+esc(p.t||("Página "+p.p))+'</div>';
      cont.appendChild(c);
      mediaURL(g,p.d,"image/webp").then(function(u){ c.querySelector(".thumb").innerHTML='<img loading="lazy" src="'+u+'" alt="'+esc(p.t||"")+'">'; });
      c.addEventListener("click",function(){ lbArea([{src:urlCache[p.d],tt:p.t||("Página "+p.p)}],0,g,[{id:p.d,mime:"image/webp",tt:p.t||("Página "+p.p)}]); });
    });
  }
  function pintarTecnicas(g,techs,cont){
    techs.forEach(function(t){
      var c=document.createElement("div"); c.className="tarjeta";
      c.innerHTML='<div class="thumb"><div class="ph">'+ICON.img+'Ver</div></div><div class="pie-t">'+esc(t.title)+'</div>';
      cont.appendChild(c);
      if(t.fotos&&t.fotos[0]) mediaURL(g,t.fotos[0],"image/webp").then(function(u){ c.querySelector(".thumb").innerHTML='<img loading="lazy" src="'+u+'" alt="'+esc(t.title)+'">'; });
      c.addEventListener("click",function(){
        var items=(t.fotos||[]).map(function(id,i){return {id:id,mime:"image/webp",tt:t.title+" · "+(i+1)};});
        lbAreaCargar(g,items,0);
      });
    });
  }
  function pintarVideos(g,vids,cont){
    vids.forEach(function(v){
      var c=document.createElement("div"); c.className="tarjeta vid";
      c.innerHTML='<div class="thumb"><div class="ph">'+ICON.play+'</div><div class="play"><i>'+ICON.play+'</i></div></div><div class="pie-t">'+esc(v.title)+'</div>';
      cont.appendChild(c);
      if(v.poster) mediaURL(g,v.poster,"image/jpeg").then(function(u){ var th=c.querySelector(".thumb");th.querySelector(".ph").outerHTML='<img loading="lazy" src="'+u+'" alt="'+esc(v.title)+'">'; });
      c.addEventListener("click",function(){ lbAreaCargar(g,[{id:v.d,mime:"video/mp4",tt:v.title,video:true}],0); });
    });
  }

  function ytCard(y){
    return '<div class="yt-card"><div class="yt-embed" data-id="'+esc(y.id)+'"><div class="tapa"><i>'+ICON.play+'</i></div></div>'+
      '<div class="pie-t"><span class="k">'+esc(y.kind||"referencia")+'</span>'+esc(y.title)+(y.note?'<span class="nn">'+esc(y.note)+'</span>':'')+'</div></div>';
  }
  function enlazarYT(){
    $$(".yt-embed").forEach(function(e){
      var t=e.querySelector(".tapa"); if(!t)return;
      t.addEventListener("click",function(){
        var id=e.getAttribute("data-id");
        e.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0" allow="autoplay;encrypted-media;fullscreen" allowfullscreen title="Video"></iframe>';
      });
    });
  }

  /* lightbox del área: descifra on-demand */
  var lbA=$("#lb-area");
  async function lbAreaCargar(g,items,i){
    // precarga la primera
    var it=items[i];
    var url=await mediaURL(g,it.id,it.mime);
    var vistos=items.map(function(x){return {id:x.id,mime:x.mime,tt:x.tt,video:x.video};});
    mostrarLBA(g,vistos,i,url);
  }
  function mostrarLBA(g,items,i,primeraUrl){
    var cont=$("#lb-area-media"), cap=$("#lb-area-cap");
    function pinta(idx,url){
      var it=items[idx];
      if(it.video){ cont.innerHTML='<video src="'+url+'" controls autoplay loop playsinline></video>'; }
      else{ cont.innerHTML='<img src="'+url+'" alt="'+esc(it.tt||"")+'">'; }
      cap.textContent=it.tt||"";
      $$("#lb-area .lb-nav").forEach(function(b){b.style.display=items.length>1?"grid":"none";});
    }
    pinta(i,primeraUrl);
    lbA.classList.add("abierta");
    var cur=i;
    async function mov(d){ cur=(cur+d+items.length)%items.length; var u=await mediaURL(g,items[cur].id,items[cur].mime); pinta(cur,u); }
    lbA._ant=function(){mov(-1);}; lbA._sig=function(){mov(1);};
  }
  function lbArea(){ /* compat */ }
  if(lbA){
    $("#lb-area .cerrar-x").addEventListener("click",function(){lbA.classList.remove("abierta");$("#lb-area-media").innerHTML="";});
    $("#lb-area .lb-nav.ant").addEventListener("click",function(){lbA._ant&&lbA._ant();});
    $("#lb-area .lb-nav.sig").addEventListener("click",function(){lbA._sig&&lbA._sig();});
    lbA.addEventListener("click",function(e){if(e.target===lbA){lbA.classList.remove("abierta");$("#lb-area-media").innerHTML="";}});
  }

  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}

  /* auto-acceso si quedó código en la sesión del navegador */
  (async function(){
    var c=null; try{c=sessionStorage.getItem(SKEY);}catch(e){}
    if(c&&subtle){ try{ var s=await intentar(c); if(s){SESION=s; await render();} }catch(e){} }
  })();
})();
