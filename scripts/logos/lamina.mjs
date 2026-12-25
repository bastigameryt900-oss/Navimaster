/** La lámina para elegir: node scripts/logos/lamina.mjs salida.png */
import { dibujante } from "../video/cuadros.mjs";

const salida = process.argv[2];
process.env.OBREROS = "1";
const mide = await dibujante("/scripts/logos/lamina.html", undefined, { ancho: 1800, alto: 1000 });
const { alto } = mide.datos;
await mide.cerrar();
const d = await dibujante("/scripts/logos/lamina.html", undefined, { ancho: 1800, alto });
await d.imagen(() => window.pintar(), salida);
await d.cerrar();
console.log(`${salida}: 1800 × ${alto}`);
