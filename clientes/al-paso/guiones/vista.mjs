// Copia de la página para la vista previa de Claude: sin lo que sólo sirve en el dominio.
//   node clientes/al-paso/guiones/vista.mjs [carpeta]
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const R = join(dirname(fileURLToPath(import.meta.url)), ".."), S = join(R, "sitio"), V = process.argv[2] || join(R, "vista");
const lee = (r) => readFileSync(join(S, r), "utf8");
const quita = (t, r) => { if (!r.test(t)) throw new Error(`No está: ${r}`); r.lastIndex = 0; return t.replace(r, ""); };
mkdirSync(V, { recursive: true });

let h = lee("index.html").replace(/(estilo\.css|app\.js)\?v=[0-9a-f]+/g, "$1").replace(", viewport-fit=cover", "");
for (const r of [/<link rel="(?:canonical|icon|apple-touch-icon|manifest)"[^>]*>/g, /<meta (?:property="og:|name="twitter:|name="description")[^>]*>/g, /<script type="application\/ld\+json">.*?<\/script>/gs, /<li><a [^>]*href="al-paso\.vcf"[^>]*>.*?<\/a><\/li>/gs]) h = quita(h, r);
h = h.replace(/<title>.*?<\/title>/, `<title>Al Paso Food Truck</title><meta name="claude:search" content="Página web de Al Paso, un carro de sándwiches chilenos: churrasco, completo, barros luco, bebidas y papas. Se mira la carta con precios, se arma el pedido en una comanda de papel y se manda por WhatsApp; también sugiere qué pedir según el billete que tengas. Toldo a rayas, mostaza, mesón de acero con una línea de kétchup, una lata de Coca-Cola que gira, fotos y un carrito que maneja hasta su parada. Es un menú en línea y sitio de food truck.">`);
// Menos archivos: de cada imagen quedan los tamaños más grandes.
h = h.replace(/ (image)?srcset="([^"]+)" (image)?sizes="[^"]+"/g, (todo, pre, juego) => { const l = juego.split(", "); return l.length > 2 ? todo.replace(juego, l.slice(1).join(", ")) : pre ? todo.replace(juego, l.at(-1)) : ""; });
writeFileSync(join(V, "index.html"), h);
const css = lee("estilo.css").replace(/url\("?(img\/guirnalda(?:-luz)?\.svg)"?\)/g, (_, r) => `url("data:image/svg+xml,${encodeURIComponent(lee(r))}")`);
if (/\.svg/.test(css)) throw new Error("Queda un SVG suelto en el estilo");
writeFileSync(join(V, "estilo.css"), css);
const js = lee("app.js"); if (!/\b270\b/.test(js)) throw new Error("Cambió el tamaño chico de la lata");
writeFileSync(join(V, "app.js"), js.replace(/\b270\b/, "536"));
const lista = (d) => readdirSync(join(S, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? lista(join(d, e.name)) : [join(d, e.name)]));
let n = 3;
for (const f of [...lista("img"), ...lista("letras")]) {
  if (/\.(svg|txt)$/.test(f) || !((h + css).includes(f) || /giro\/\d+-536/.test(f))) continue;
  mkdirSync(dirname(join(V, f)), { recursive: true }); copyFileSync(join(S, f), join(V, f)); n++;
}
console.log(`${n} archivos en ${V}`);
