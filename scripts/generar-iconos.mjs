/**
 * Dibuja los iconos de la web y del iPhone a partir del logo de Aurora Studios.
 * Los de Android son vectores escritos a mano en android/app/src/main/res.
 *
 *   node scripts/generar-iconos.mjs
 */
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const TINTA = "#15141b";
const LOGO = `
  <path d="M16.5 81L50 15l33.5 66" fill="none" stroke="#fdfcf9" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M33.5 89a16.5 16.5 0 0 1 33 0z" fill="#ffd43b"/>`;

/** El logo centrado, ocupando `parte` del lienzo. La placa es redondeada, o llena hasta el borde. */
const lamina = (parte, placa) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  ${placa === "redonda" ? `<rect width="100" height="100" rx="24" fill="${TINTA}"/><rect x="1" y="1" width="98" height="98" rx="23" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="2"/>` : `<rect width="100" height="100" fill="${TINTA}"/>`}
  <g transform="translate(50 50) scale(${parte}) translate(-50 -50)">${LOGO}</g>
</svg>`;

async function dibujar(archivo, lado, parte, placa) {
  const imagen = sharp(Buffer.from(lamina(parte, placa)), { density: (72 * lado) / 100 }).resize(lado, lado);
  // El iPhone y la tienda de Apple no aceptan transparencia.
  await (placa === "redonda" ? imagen : imagen.flatten({ background: TINTA })).png({ compressionLevel: 9, palette: true, colours: 128 }).toFile(archivo);
}

const IOS = "ios/App/App/Assets.xcassets";
await mkdir("public/iconos", { recursive: true });
await Promise.all([
  dibujar("app/icon.png", 96, 0.6, "redonda"),
  dibujar("app/apple-icon.png", 180, 0.6, "llena"),
  dibujar("public/iconos/icono-192.png", 192, 0.6, "redonda"),
  dibujar("public/iconos/icono-512.png", 512, 0.6, "redonda"),
  // Android recorta hasta un 20 % por lado: el logo se queda en la zona segura.
  dibujar("public/iconos/icono-recortable.png", 512, 0.48, "llena"),
  dibujar(`${IOS}/AppIcon.appiconset/AppIcon-512@2x.png`, 1024, 0.6, "llena"),
  ...["", "-1", "-2"].map((n) => dibujar(`${IOS}/Splash.imageset/splash-2732x2732${n}.png`, 2732, 0.15, "llena")),
]);
console.log("Iconos listos.");
