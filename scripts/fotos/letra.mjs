/** La letra y la marca que comparten los envases (artes.mjs) y los carteles de precio (carteles.mjs). */
import path from "node:path";
import { pathToFileURL } from "node:url";
import { logo } from "../../lib/logo.ts";
import { BLANCO, COLORES } from "../../lib/paleta.ts";

export const archivo = (...p) => pathToFileURL(path.resolve(...p)).href;
/** El signo más de la letra es muy chico al lado de los números: va agrandado. */
export const WHATSAPP = '<span class="mas">+</span>56 9 2099 9516', WEB = "aurorastudios.shop";
export const pesos = (n) => `$${n.toLocaleString("es-CL")}`;

export const simbolo = (lado, a = BLANCO, extra = "") => `<svg class="simbolo" width="${lado}" height="${lado}" viewBox="0 0 100 100" style="${extra}">${logo(COLORES, a)}</svg>`;
export const marca = (alto, color, x, y, extra = "") => `<div class="marca" style="left:${x}px;top:${y}px;height:${alto}px;font-size:${alto * 0.74}px;color:${color};${extra}">${simbolo(alto, color)}<span><b>aurora</b><i>studios</i></span></div>`;
/** Un renglón que llena el ancho pedido: primero estira la letra y, si no alcanza, cambia de cuerpo. Lo mide `ajustar`. */
export const renglon = (texto, ancho, cuerpo, x, y, color, extra = "") => `<div class="r" data-w="${ancho}" style="left:${x}px;top:${y}px;font-size:${cuerpo}px;color:${color};${extra}">${texto}</div>`;

export const estilo = (letras) => `
@font-face{font-family:Any;src:url("${archivo(letras, "anybody.ttf")}");font-stretch:50% 150%;font-weight:100 900}
@font-face{font-family:Rub;src:url("${archivo(letras, "rubik.ttf")}");font-weight:300 900}
@font-face{font-family:Mano;src:url("${archivo(letras, "marcador.ttf")}")}
*{box-sizing:border-box;margin:0;padding:0}html,body{background:transparent}
.arte{position:relative;overflow:hidden;font-family:Rub;line-height:1.2}
.arte>*{position:absolute}.lamina{left:0;top:0}
.r,.t{font-family:Any;font-weight:900;white-space:nowrap;line-height:1.08;letter-spacing:-.012em;position:absolute}
.r{display:inline-block}
.marca{display:flex;align-items:center;gap:.32em;font-family:Any;white-space:nowrap;line-height:1}
.marca b{font-variation-settings:"wdth" 128,"wght" 850}.marca i{font-style:normal;font-variation-settings:"wdth" 122,"wght" 420}.marca span{transform:translateY(.02em)}
.sello text{font-family:Any;font-weight:900;fill:#fff;text-anchor:middle;font-variation-settings:"wdth" 88,"wght" 900}.sello .chico{font-variation-settings:"wdth" 100,"wght" 600}
.barras text{font-family:Rub;font-weight:600;text-anchor:middle}
.banda{left:0;width:100%}
.canto{font:800 20px Any;fill:#ffb52e;letter-spacing:.06em}
.cm{font-family:Any;font-variation-settings:"wdth" 74,"wght" 850}
.ronda{font-family:Any;font-size:98px;font-variation-settings:"wdth" 92,"wght" 850}
.mano{font-family:Mano;white-space:nowrap;line-height:1}
.mas{font-size:1.5em;line-height:0;margin-right:.02em;position:relative;top:.045em}`;

/** Corre dentro de la página. Más angosta que 62, la letra se pega consigo misma. */
export async function ajustar() {
  await Promise.all([document.fonts.load("900 40px Any"), document.fonts.load("600 40px Rub"), document.fonts.load("40px Mano")]);
  await document.fonts.ready;
  for (const e of document.querySelectorAll("[data-w]")) {
    const meta = +e.dataset.w, ancho = (x) => { e.style.fontVariationSettings = `"wdth" ${x}, "wght" ${getComputedStyle(e).fontWeight}`; return e.offsetWidth; };
    if (ancho(62) > meta || ancho(150) < meta) {
      const x = ancho(62) > meta ? 62 : 150;
      e.style.fontSize = `${(parseFloat(getComputedStyle(e).fontSize) * meta) / ancho(x)}px`;
      ancho(x);
      continue;
    }
    let a = 62, b = 150;
    for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (ancho(m) > meta) b = m; else a = m; }
    ancho(a);
  }
}
