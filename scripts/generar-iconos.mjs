/**
 * Dibuja los iconos de la web, del iPhone y de Android, y la pantalla de carga de los dos,
 * a partir del logo (lib/logo.ts) y de los colores de la app (lib/paleta.ts).
 *
 *   node scripts/generar-iconos.mjs
 */
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { A, BOLA, TRAZO_GAJO, gajosDelLogo, letraA, logo } from "../lib/logo.ts";
import { BLANCO, COLORES, NOCHE } from "../lib/paleta.ts";

/** En el icono los gajos llegan hasta el borde: con cualquier recorte del teléfono queda un anillo. */
const GAJOS = gajosDelLogo(37, 118, 2.8);
const TALLA_A = 1.12;
const escalar = (n, dentro) => `<g transform="translate(50 50) scale(${n}) translate(-50 -50)">${dentro}</g>`;

/** `forma` recorta el lienzo: llena, redonda (tarjeta) o circulo. */
function icono(forma, talla = 1) {
  const recorte = { llena: "", redonda: '<rect width="100" height="100" rx="22"/>', circulo: '<circle cx="50" cy="50" r="50"/>' }[forma];
  const gajos = GAJOS.map(({ color, d }) => `<path d="${d}" fill="${COLORES[color]}" stroke="${COLORES[color]}" stroke-width="${TRAZO_GAJO}" stroke-linejoin="round"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><clipPath id="r">${recorte}</clipPath><g${recorte && ' clip-path="url(#r)"'}>
    <rect width="100" height="100" fill="${BLANCO}"/>${escalar(talla, gajos + escalar(TALLA_A, letraA(NOCHE, COLORES.amarillo)))}</g></svg>`;
}
const carga = (fondo, a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${fondo}"/>${escalar(0.25, logo(COLORES, a))}</svg>`;

async function dibujar(archivo, lado, svg, fondo) {
  const imagen = sharp(Buffer.from(svg), { density: (72 * lado) / 100 }).resize(lado, lado);
  // El iPhone y la tienda de Apple no aceptan transparencia.
  await (fondo ? imagen.flatten({ background: fondo }) : imagen).png({ compressionLevel: 9, palette: true, colours: 128 }).toFile(archivo);
}

// ---------- Android: vectores ----------
const RES = "android/app/src/main/res";
const AVISO = '<?xml version="1.0" encoding="utf-8"?>\n<!-- Lo escribe scripts/generar-iconos.mjs. -->';
const NS = 'xmlns:android="http://schemas.android.com/apk/res/android"';
/** El camino de un SVG, con las comas que entiende Android. */
const camino = (d) => d.replace(/(\d) (?=-?\d)/g, "$1,");
const grupo = (n, dentro, extra = "") => `<group android:pivotX="50" android:pivotY="50" android:scaleX="${n}" android:scaleY="${n}"${extra}>${dentro}</group>`;
const gajoAndroid = ({ d }, color) => `<path android:pathData="${camino(d)}" android:fillColor="${color}" android:strokeColor="${color}" android:strokeWidth="${TRAZO_GAJO}" android:strokeLineJoin="round" />`;
const aAndroid = (color, extra = "") => `<path${extra} android:pathData="${camino(A.d)}" android:strokeColor="${color}" android:strokeWidth="${A.trazo}" android:strokeLineCap="round" android:strokeLineJoin="round" />`;
const bolaAndroid = (color) => `<path android:fillColor="${color}" android:pathData="M${BOLA.x - BOLA.r},${BOLA.y}a${BOLA.r},${BOLA.r} 0,1 1,${BOLA.r * 2} 0a${BOLA.r},${BOLA.r} 0,1 1,-${BOLA.r * 2} 0z" />`;
/** Un lienzo de `lado` dp con el dibujo de 100 centrado. */
const vector = (lado, dentro, ns = ` ${NS}`) => {
  const m = lado / 2 - 50;
  return `<vector${ns} android:width="${lado}dp" android:height="${lado}dp" android:viewportWidth="${lado}" android:viewportHeight="${lado}">
  <group android:translateX="${m}" android:translateY="${m}">
    ${dentro}
  </group>
</vector>`;
};
/** Del icono adaptable se ven, como mucho, los 72 dp del centro. */
const VISIBLE = 0.72;
/** El icono de la pantalla de carga: solo se ve un círculo de 192 dp de los 288. */
const EN_CARGA = 1.72;

const delLogo = gajosDelLogo();
const quieto = delLogo.map((g) => gajoAndroid(g, COLORES[g.color])).join("\n    ") + aAndroid("@color/letra") + bolaAndroid(COLORES.amarillo);
// Los gajos nacen uno tras otro por los dos lados, se dibuja la A y cae la bola: así empieza también la portada.
const animado = `${delLogo.map((g, i) => grupo(0, gajoAndroid(g, COLORES[g.color]), ` android:name="gajo${i}"`)).join("\n    ")}
    ${aAndroid("@color/letra", ' android:name="a" android:trimPathEnd="0"')}
    <group android:name="bola" android:pivotX="${BOLA.x}" android:pivotY="${BOLA.y}" android:scaleX="0" android:scaleY="0" android:translateY="-22">${bolaAndroid(COLORES.amarillo)}</group>`;
const mover = (nombre, cambios) => `<target android:name="${nombre}"><aapt:attr name="android:animation"><set>${cambios
  .map(([propiedad, de, a, espera, dura, como]) => `<objectAnimator android:propertyName="${propiedad}" android:valueFrom="${de}" android:valueTo="${a}" android:startOffset="${espera}" android:duration="${dura}" android:interpolator="@android:interpolator/${como}" android:valueType="floatType" />`)
  .join("")}</set></aapt:attr></target>`;
const animaciones = [
  ...delLogo.map((_, i) => {
    const espera = 20 + Math.min((i + 6) % 12, 12 - ((i + 6) % 12)) * 48;
    return mover(`gajo${i}`, ["scaleX", "scaleY"].map((p) => [p, 0, 1, espera, 340, "overshoot"]));
  }),
  mover("a", [["trimPathEnd", 0, 1, 260, 320, "fast_out_slow_in"]]),
  mover("bola", [["scaleX", 0, 1, 420, 90, "linear"], ["scaleY", 0, 1, 420, 90, "linear"], ["translateY", -22, 0, 420, 480, "bounce"]]),
];
const colores = (fondo, letra) => `${AVISO}\n<resources>\n    <color name="fondo">${fondo}</color>\n    <color name="letra">${letra}</color>\n    <bool name="de_dia">${fondo === BLANCO}</bool>\n</resources>\n`;

const vectores = {
  "drawable/ic_launcher_background.xml": `${AVISO}\n${vector(108, `<path android:fillColor="${BLANCO}" android:pathData="M-20,-20h140v140h-140z" />${grupo(VISIBLE, GAJOS.map((g) => gajoAndroid(g, COLORES[g.color])).join("\n    "))}`)}\n`,
  "drawable/ic_launcher_foreground.xml": `${AVISO}\n${vector(108, grupo(VISIBLE * TALLA_A, aAndroid(NOCHE) + bolaAndroid(COLORES.amarillo)))}\n`,
  // Para los iconos con el color del fondo de pantalla (Android 13): el logo entero, de un color.
  "drawable/ic_launcher_monochrome.xml": `${AVISO}\n${vector(108, grupo(0.63, delLogo.map((g) => gajoAndroid(g, BLANCO)).join("\n    ") + aAndroid(BLANCO) + bolaAndroid(BLANCO)))}\n`,
  // La pantalla de carga: animada desde Android 12, y quieta antes.
  "drawable/carga.xml": `${AVISO}\n${vector(288, grupo(EN_CARGA, quieto))}\n`,
  "drawable-v31/carga.xml": `${AVISO}\n<animated-vector ${NS} xmlns:aapt="http://schemas.android.com/aapt">\n<aapt:attr name="android:drawable">${vector(288, grupo(EN_CARGA, animado), "")}</aapt:attr>\n${animaciones.join("\n")}\n</animated-vector>\n`,
  "values/colores.xml": colores(BLANCO, NOCHE),
  "values-night/colores.xml": colores(NOCHE, BLANCO),
};

const IOS = "ios/App/App/Assets.xcassets";
const deNoche = { appearances: [{ appearance: "luminosity", value: "dark" }] };
const info = { info: { author: "xcode", version: 1 } };
const color = (hexa) => ({ "color-space": "srgb", components: { alpha: "1.000", ...Object.fromEntries(["red", "green", "blue"].map((c, i) => [c, `0x${hexa.slice(1 + i * 2, 3 + i * 2).toUpperCase()}`])) } });
const ios = {
  "Splash.imageset/Contents.json": { images: [{ filename: "carga.png", idiom: "universal" }, { ...deNoche, filename: "carga-noche.png", idiom: "universal" }], ...info },
  "Fondo.colorset/Contents.json": { colors: [{ color: color(BLANCO), idiom: "universal" }, { ...deNoche, color: color(NOCHE), idiom: "universal" }], ...info },
};

await Promise.all(["public/iconos", ...["drawable", "drawable-v31", "values", "values-night"].map((c) => `${RES}/${c}`), `${IOS}/Fondo.colorset`].map((c) => mkdir(c, { recursive: true })));
await Promise.all([
  dibujar("app/icon.png", 96, icono("circulo")),
  dibujar("app/apple-icon.png", 180, icono("llena"), BLANCO),
  dibujar("public/iconos/icono-192.png", 192, icono("redonda")),
  dibujar("public/iconos/icono-512.png", 512, icono("redonda")),
  // Android recorta hasta un 20 % por lado: el anillo asoma también en la zona segura.
  dibujar("public/iconos/icono-recortable.png", 512, icono("llena", 0.88), BLANCO),
  dibujar(`${IOS}/AppIcon.appiconset/AppIcon-512@2x.png`, 1024, icono("llena"), BLANCO),
  dibujar(`${IOS}/Splash.imageset/carga.png`, 2048, carga(BLANCO, NOCHE), BLANCO),
  dibujar(`${IOS}/Splash.imageset/carga-noche.png`, 2048, carga(NOCHE, BLANCO), NOCHE),
  ...Object.entries(vectores).map(([archivo, xml]) => writeFile(`${RES}/${archivo}`, xml)),
  ...Object.entries(ios).map(([archivo, datos]) => writeFile(`${IOS}/${archivo}`, `${JSON.stringify(datos, null, 2)}\n`)),
]);
console.log("Iconos listos.");
