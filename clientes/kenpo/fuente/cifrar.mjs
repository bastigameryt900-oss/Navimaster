// Cifra el material de alumnos (AES-256-GCM) y genera el acceso por códigos.
// Compatible con WebCrypto del navegador: blob = iv(12) || ciphertext || tag(16).
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ITERS = 600000;
const ALF = "23456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford, sin 0/1/I/L/O/U
const ORDEN = ["blanco","amarillo","naranjo","purpura","azul","verde","cafe-1","cafe-2","cafe-3","negro"];
const NIVEL_NOMBRE = {1:"Cinturón Blanco",2:"Cinturón Amarillo",3:"Cinturón Naranjo",4:"Cinturón Púrpura",5:"Cinturón Azul",6:"Cinturón Verde",7:"Cinturón Café I",8:"Cinturón Café II",9:"Cinturón Café III",10:"Cinturón Negro"};
// páginas comunes del programa (para todos los grados) con su título
const PROG_PAGS = [
  [1,"Portada del programa"],[2,"Breve historia del Kenpo Karate Americano"],[3,"Linaje y fundamentos"],
  [4,"Consideraciones generales y tabla de grados"],
  [38,"Principios del Kenpo (1)"],[39,"Principios del Kenpo (2)"],[40,"Principios del Kenpo (3)"],
  [41,"Principios del Kenpo (4)"],[42,"Principios del Kenpo (5)"],[43,"Principios del Kenpo (6)"],
  [44,"Principios del Kenpo (7)"],[45,"Promesas del American Kenpo por grado"],
  [46,"Familia de técnicas por tipo de ataque"],[47,"Matriz de exámenes LTKKA Chile"]
];

function rnd(n){return crypto.randomBytes(n);}
function b64(buf){return Buffer.from(buf).toString("base64");}
function hexid(){return crypto.randomBytes(6).toString("hex");}
function codigoNuevo(){
  let g=()=>Array.from({length:5},()=>ALF[crypto.randomInt(ALF.length)]).join("");
  return "NC-"+g()+"-"+g();
}
function normaliza(c){return c.toUpperCase().replace(/[^A-Z0-9]/g,"");}
function enc(keyBuf,plain){
  const iv=rnd(12);
  const c=crypto.createCipheriv("aes-256-gcm",keyBuf,iv);
  const ct=Buffer.concat([c.update(plain),c.final()]);
  return Buffer.concat([iv,ct,c.getAuthTag()]);
}
function encJSON(keyBuf,obj){return enc(keyBuf,Buffer.from(JSON.stringify(obj),"utf8"));}

export function cifrarArea(matDir, sitioDir, {regenerar=false}={}){
  const areaDir=path.join(sitioDir,"area");
  const dDir=path.join(areaDir,"d"), mDir=path.join(areaDir,"m");
  fs.rmSync(areaDir,{recursive:true,force:true});
  fs.mkdirSync(dDir,{recursive:true}); fs.mkdirSync(mDir,{recursive:true});

  const curriculo=JSON.parse(fs.readFileSync(path.join(matDir,"curriculo.json"),"utf8"));
  const porId=Object.fromEntries(curriculo.map(b=>[b.id,b]));
  const colores={blanco:"#eeeae2",amarillo:"#e2b928",naranjo:"#d9772b",purpura:"#7d4bb0",azul:"#2f62b8",verde:"#2f8a4c","cafe-1":"#a0612b","cafe-2":"#8a4f22","cafe-3":"#74401b",negro:"#1b1b1f"};
  const grados={blanco:"9° Kyu",amarillo:"8° Kyu",naranjo:"7° Kyu",purpura:"6° Kyu",azul:"5° Kyu",verde:"4° Kyu","cafe-1":"3° Kyu","cafe-2":"2° Kyu","cafe-3":"1° Kyu",negro:"1° — 10° Dan"};

  // ---- llavero persistente (códigos y claves estables) ----
  const llaveroPath=path.join(matDir,"llavero.json");
  let LL;
  if(fs.existsSync(llaveroPath) && !regenerar){
    LL=JSON.parse(fs.readFileSync(llaveroPath,"utf8"));
  }else{
    LL={ salt:b64(rnd(16)), iters:ITERS, claves:{}, codigos:{} };
    LL.claves.prog=b64(rnd(32));
    for(let i=1;i<=10;i++) LL.claves[i]=b64(rnd(32));
    const usados=new Set();
    const nuevo=()=>{let c;do{c=codigoNuevo();}while(usados.has(c));usados.add(c);return c;};
    for(let i=1;i<=10;i++) LL.codigos[i]=nuevo();
    LL.codigos.admin=nuevo();
    fs.writeFileSync(llaveroPath,JSON.stringify(LL,null,1));
    fs.chmodSync(llaveroPath,0o600);
  }
  const saltBuf=Buffer.from(LL.salt,"base64");
  const claveBuf=g=>Buffer.from(LL.claves[g],"base64");

  const faltan=[];
  const guardarMedia=(grupo,archivo,mime)=>{
    const p=path.join(matDir,archivo);
    if(!fs.existsSync(p)){faltan.push(archivo);return null;}
    const id=hexid();
    fs.writeFileSync(path.join(dDir,id),enc(claveBuf(grupo),fs.readFileSync(p)));
    return id;
  };

  // ---- manifiesto del programa general ----
  const progPaginas=[];
  for(const [n,t] of PROG_PAGS){
    const id=guardarMedia("prog",`programa/p${String(n).padStart(2,"0")}.webp`,"image/webp");
    if(id) progPaginas.push({p:n,t,d:id});
  }
  const pdfId=guardarMedia("prog","programa-tecnico-ltkka-chile.pdf","application/pdf");
  const midProg=hexid();
  fs.writeFileSync(path.join(mDir,midProg),encJSON(claveBuf("prog"),{
    paginas:progPaginas, pdf: pdfId?{d:pdfId,nombre:"Programa-Tecnico-LTKKA-Chile.pdf"}:null
  }));

  // ---- manifiestos por cinturón ----
  const mids={prog:midProg};
  ORDEN.forEach((id,idx)=>{
    const lvl=idx+1, b=porId[id]||{};
    const grupo=lvl;
    // formas (texto)
    const forms=(b.forms||[]).map(f=> typeof f==="string"?f : (f.t||("Forma "+(f.p||"")))).filter(Boolean);
    // páginas del plan de este grado
    const plans=[];
    (b.plans||[]).forEach(p=>{
      const n=p.p, mid=guardarMedia(grupo,`programa/p${String(n).padStart(2,"0")}.webp`,"image/webp");
      if(mid) plans.push({p:n,t:p.t||("Página "+n),d:mid});
    });
    // técnicas (sólo blanco trae fotos)
    const techniques=[];
    (b.techniques||[]).forEach(t=>{
      const fotos=(t.images||[]).map(im=>guardarMedia(grupo,`tecnicas/${im}.webp`,"image/webp")).filter(Boolean);
      if(fotos.length) techniques.push({title:t.title,fotos});
    });
    // videos propios del dojo (sólo los de /videos/blanco/)
    const videos=[];
    (b.videos||[]).forEach(v=>{
      const m=/\/videos\/blanco\/([\w-]+)\.mp4/.exec(v.src||"");
      if(!m)return;
      const vid=guardarMedia(grupo,`videos/${m[1]}.mp4`,"video/mp4");
      const pos=guardarMedia(grupo,`videos/${m[1]}.jpg`,"image/jpeg");
      if(vid) videos.push({title:v.title,d:vid,poster:pos});
    });
    const youtube=(b.youtube||[]).map(y=>({id:y.id,title:y.title,kind:y.kind,note:y.note||""}));
    const mid=hexid(); mids[lvl]=mid;
    fs.writeFileSync(path.join(mDir,mid),encJSON(claveBuf(grupo),{
      nombre:(b.name||id), grado:grados[id]||b.grade||"", color:colores[id]||"#888",
      resumen:(b.text||""), forms, plans, techniques, videos, youtube
    }));
  });

  // ---- grants por código ----
  const grants=[];
  const itemBelt=lvl=>({g:String(lvl),t:"belt",lvl,m:mids[lvl],k:LL.claves[lvl],
    n:(porId[ORDEN[lvl-1]]?.name)||ORDEN[lvl-1],gr:grados[ORDEN[lvl-1]]||"",c:colores[ORDEN[lvl-1]]||"#888"});
  const itemProg=()=>({g:"prog",t:"prog",lvl:0,m:mids.prog,k:LL.claves.prog});
  function grantPara(nivel,nombreNivel){
    const items=[itemProg()];
    for(let l=1;l<=nivel;l++) items.push(itemBelt(l));
    const W=crypto.pbkdf2Sync(normaliza(LL.codigos[nivel===10&&nombreNivel?"admin":nivel]), saltBuf, ITERS, 32, "sha256");
    return enc(W, Buffer.from(JSON.stringify({nivel, nn:nombreNivel||NIVEL_NOMBRE[nivel], items}),"utf8"));
  }
  // 10 grants de cinturón
  for(let l=1;l<=10;l++){
    const W=crypto.pbkdf2Sync(normaliza(LL.codigos[l]),saltBuf,ITERS,32,"sha256");
    const items=[itemProg()]; for(let x=1;x<=l;x++) items.push(itemBelt(x));
    grants.push(b64(enc(W,Buffer.from(JSON.stringify({nivel:l,nn:NIVEL_NOMBRE[l],items}),"utf8"))));
  }
  // grant admin (todo)
  {
    const W=crypto.pbkdf2Sync(normaliza(LL.codigos.admin),saltBuf,ITERS,32,"sha256");
    const items=[itemProg()]; for(let x=1;x<=10;x++) items.push(itemBelt(x));
    grants.push(b64(enc(W,Buffer.from(JSON.stringify({nivel:10,nn:"Administrador · Instructor",items}),"utf8"))));
  }
  // mezclar para no revelar el orden por nivel
  for(let i=grants.length-1;i>0;i--){const j=crypto.randomInt(i+1);[grants[i],grants[j]]=[grants[j],grants[i]];}

  fs.writeFileSync(path.join(areaDir,"acceso.json"),JSON.stringify({v:1,salt:LL.salt,iters:LL.iters,grants}));

  // ---- hoja privada de claves (NO va al repo ni al sitio) ----
  const hoja=[];
  hoja.push("CLAVES DE ACCESO · ÁREA DE ALUMNOS — Night Class Kenpo");
  hoja.push("=".repeat(58));
  hoja.push("");
  hoja.push("Entrega a cada alumno SOLO el código de su grado.");
  hoja.push("Cada código abre el material de ese cinturón y de todos los anteriores.");
  hoja.push("Guárdalas en un lugar privado (no las publiques ni las subas a la web).");
  hoja.push("");
  for(let l=1;l<=10;l++) hoja.push(`  ${NIVEL_NOMBRE[l].padEnd(22)} ${LL.codigos[l]}`);
  hoja.push("");
  hoja.push(`  ${"Administrador/Instructor".padEnd(22)} ${LL.codigos.admin}`);
  hoja.push("");
  hoja.push("Si una clave se filtra, avísame y la rotamos (se genera una nueva sin tocar el resto).");
  const hojaPath=path.join(matDir,"CLAVES-ALUMNOS.txt");
  fs.writeFileSync(hojaPath,hoja.join("\n")); fs.chmodSync(hojaPath,0o600);

  const nBlobs=fs.readdirSync(dDir).length;
  return {blobs:nBlobs, manifiestos:11, grants:grants.length, faltan, hojaPath, llaveroPath};
}
