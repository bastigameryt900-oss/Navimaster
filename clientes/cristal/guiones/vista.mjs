// Copia de la página para la vista previa de Claude: sin lo que sólo sirve en el dominio.
//   node clientes/cristal/guiones/vista.mjs [carpeta]
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const R = join(dirname(fileURLToPath(import.meta.url)), ".."), S = join(R, "sitio"), V = process.argv[2] || join(R, "vista");
const lee = (r) => readFileSync(join(S, r), "utf8"), sinVersion = (t) => t.replace(/\?v=[0-9a-f]{8}/g, "");
const quita = (t, r) => { if (!r.test(t)) throw new Error(`No está: ${r}`); r.lastIndex = 0; return t.replace(r, ""); };
const pon = (r, c) => { mkdirSync(dirname(join(V, r)), { recursive: true }); writeFileSync(join(V, r), c); };

let h = sinVersion(lee("index.html")).replace(", viewport-fit=cover", "");
for (const r of [/<link rel="(?:canonical|icon|apple-touch-icon|manifest)"[^>]*>/g, /<meta (?:property="og:|name="twitter:|name="description")[^>]*>/g, /<script type="application\/ld\+json">.*?<\/script>/gs]) h = quita(h, r);
h = h.replace(/<title>.*?<\/title>/, `<title>Cristal Group</title><meta name="claude:search" content="Página web de Cristal Group, una empresa que mantiene piscinas y jardines en Villa Alemana, Quillota y Concón. El logo se levanta y se convierte en un patio en 3D con piscina, casa y jardín, que se recorre al bajar: del agua verde al agua cristalina, servicios, pasos, mapa en relieve y un formulario que arma el mensaje de WhatsApp. Celeste, azul, verde y naranjo, con olas entre las secciones y el día que avanza hasta que se encienden las luces.">`);
h = h.replace(/(["(])img\/(logo[\w-]*\.svg)/g, (_, a, f) => `${a}data:image/svg+xml,${encodeURIComponent(lee("img/" + f))}`);
if (/\.svg/.test(h)) throw new Error("Queda un SVG suelto en la página");
// Cada campo con su nombre propio, para que lo escrito vuelva a su lugar cuando la vista previa se actualiza.
let n = 0; h = h.replace(/<input (type="(?:radio|checkbox)")/g, (_, t) => `<input id="opcion-${++n}" ${t}`);
const vuelve = `<script type="module">const h=self.claude?.hot,$=i=>document.getElementById(i),v=e=>/checkbox|radio/.test(e.type)?e.checked:e.value,was={},t={},L=new Promise(r=>addEventListener('DOMContentLoaded',r)).then(()=>document.querySelectorAll('input,textarea,select').forEach(e=>{if(/^[cr]|-o/.test(e.type)||!/[^a-z](file|select-m.*|pass(wd|words?|code|phrase|port)?|pwd|[a-z]*(secret|token)|(api|private)[\\W_]*keys?|cc(n.*)?|(credit|debit)?card(n.*)?|cv[vc]|security[\\W_]*(code|num.*)|ssn|iban|pin(code)?|t?otp|(account|routing)[\\W_]*n(um(ber)?|o)|one-time)[^a-z]/i.test(['',e.type,e.id,e.name,e.autocomplete,e.ariaLabel,e.placeholder,e.labels?.[0]?.textContent,''].join().replace(/[A-Z]+/g,c=>' '+c)))was[e.id]=v(e)}));let n=0;for(const x of['keydown','pointerdown'])addEventListener(x,e=>e.isTrusted&&(n=0),true);addEventListener('input',e=>{t[e.target.id]=1;h?.snapshot(()=>({_:Object.keys(t).filter(i=>i in was&&$(i)).map(i=>[i,was[i],v($(i))]),n:n+1}))},true);h?.ready(async d=>{await L;if((n=d.n|0)<9)d._?.forEach(([i,a,b])=>{const e=$(i),c=e&&v(e);if(e&&was[i]===a&&c!==b)if(b===!!b)e.click();else if(e.value=b,e.value!==b)e.value=c;else for(const x of['input','change'])e.dispatchEvent(new Event(x,{bubbles:true}))})})</script>`;
const cierre = h.lastIndexOf("</body>"); if (cierre < 0) throw new Error("No está el cierre de la página"); h = h.slice(0, cierre) + vuelve + h.slice(cierre);

// El modelo viaja como texto: aquí no se pueden entregar archivos comprimidos.
let js = sinVersion(lee("app.js")); if (!js.includes('"3d/patio.paq"')) throw new Error("Cambió la ruta del patio");
js = `{const f=window.fetch.bind(window);window.fetch=async(r,o)=>String(r).includes("3d/patio.paq")?new Response(Uint8Array.from(atob((await(await f("3d/patio.json")).json()).patio),c=>c.charCodeAt(0))):f(r,o)}\n${js}`;
const css = sinVersion(lee("estilo.css")); if (/\.svg/.test(css)) throw new Error("Queda un SVG suelto en el estilo");
pon("index.html", h); pon("estilo.css", css); pon("app.js", js);
pon("3d/patio.json", JSON.stringify({ patio: readFileSync(join(S, "3d/patio.paq")).toString("base64") }));
const lista = (d) => readdirSync(join(S, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? lista(join(d, e.name)) : [join(d, e.name)]));
let total = 4;
for (const f of ["img", "3d", "estampas", "letra"].flatMap(lista)) {
  if (/\.(svg|paq|bin|txt)$/.test(f) || /vacia/.test(f) || !(/^(3d|estampas)\//.test(f) || (h + css + js).includes(f))) continue;
  mkdirSync(dirname(join(V, f)), { recursive: true }); copyFileSync(join(S, f), join(V, f)); total++;
}
console.log(`${total} archivos en ${V}`);
