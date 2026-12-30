import { iniciaPedido } from "./pedido.js";
import { iniciaLucas } from "./lucas.js";
import { iniciaSalsa } from "./salsa.js";
import { iniciaLata } from "./lata.js";
import { iniciaFotos } from "./fotos.js";
import { iniciaBarra, iniciaEntradas, iniciaEscena, iniciaMordida, iniciaVuelo } from "./movimiento.js";

document.documentElement.classList.remove("sin-js");
document.querySelector("[data-anio]").textContent = new Date().getFullYear();
// Si una parte falla, el resto de la página sigue andando.
for (const f of [iniciaPedido, iniciaLucas, iniciaBarra, iniciaFotos, iniciaVuelo, iniciaEscena, iniciaEntradas, iniciaMordida, iniciaSalsa, iniciaLata]) {
  try { f(); } catch (e) { console.error(f.name, e); }
}
