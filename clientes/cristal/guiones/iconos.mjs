// Íconos, la imagen que se ve al compartir el enlace y las imágenes del patio para equipos sin 3D. Usa la copia de prueba de la página.
//   node clientes/cristal/construir.mjs --prueba D ; node web/servir.mjs D 8824 &
//   node clientes/cristal/guiones/iconos.mjs http://127.0.0.1:8824 [iconos|compartir|vacia|estampas-d|estampas-m]
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const { chromium } = createRequire(process.env.PLAYWRIGHT_DESDE || "/opt/node22/lib/node_modules/")("playwright");
const R = join(dirname(fileURLToPath(import.meta.url)), ".."), S = join(R, "medios/generado"), base = process.argv[2] || "http://127.0.0.1:8824", que = process.argv[3] || "iconos";
mkdirSync(join(S, "estampas"), { recursive: true });
const logo = readFileSync(join(R, "medios/logo-cristal-group.svg"), "utf8"), silueta = JSON.parse(readFileSync(join(R, "medios/silueta.json"), "utf8")), dentro = logo.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");

if (que === "iconos") {
  const solo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-43 -6 326 326"><path d="${silueta}" fill="#fff"/>${dentro}</svg>`;
  writeFileSync(join(S, "favicon.svg"), solo);
  const caja = (lado, parte) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}"><defs><linearGradient id="cielo" x2="0" y2="1"><stop stop-color="#22c7f2"/><stop offset="1" stop-color="#d9f6ff"/></linearGradient></defs><path d="M0 0h${lado}v${lado}H0z" fill="url(#cielo)"/><svg x="${(lado * (1 - parte)) / 2}" y="${(lado * (1 - parte)) / 2}" width="${lado * parte}" height="${lado * parte}" viewBox="-43 -6 326 326"><path d="${silueta}" fill="#fff"/>${dentro}</svg></svg>`;
  const png = (svg, lado, nombre) => sharp(Buffer.from(svg), { density: 300 }).resize(lado, lado).png({ compressionLevel: 9 }).toFile(join(S, nombre));
  await Promise.all([png(solo, 48, "icono-48.png"), png(caja(180, 0.84), 180, "apple-touch-icon.png"), png(caja(192, 0.86), 192, "icono-192.png"), png(caja(512, 0.86), 512, "icono-512.png"), png(caja(512, 0.66), 512, "icono-512-mascara.png")]);
  const chicos = await Promise.all([16, 32, 48].map((t) => sharp(Buffer.from(solo), { density: 300 }).resize(t, t).png().toBuffer())), cab = Buffer.alloc(6 + 16 * 3);
  cab.writeUInt16LE(1, 2); cab.writeUInt16LE(3, 4); let pos = cab.length;
  chicos.forEach((b, i) => { const t = [16, 32, 48][i], o = 6 + 16 * i; cab[o] = cab[o + 1] = t; cab.writeUInt16LE(1, o + 4); cab.writeUInt16LE(32, o + 6); cab.writeUInt32LE(b.length, o + 8); cab.writeUInt32LE(pos, o + 12); pos += b.length; });
  writeFileSync(join(S, "favicon.ico"), Buffer.concat([cab, ...chicos]));
  process.exit();
}

const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const movil = que === "estampas-m", tam = que === "compartir" ? [1200, 630] : que === "vacia" ? [1100, 840] : movil ? [390, 340] : [1440, 900];
const p = await b.newPage({ viewport: { width: tam[0], height: tam[1] }, deviceScaleFactor: que === "estampas-d" ? 1 : 2 });
p.on("pageerror", (e) => console.log("error:", String(e).slice(0, 300)));
await p.goto(`${base}/?calidad=2`); await p.waitForFunction(() => window.__cristal && document.documentElement.classList.contains("en-3d"), null, { timeout: 60000 }); await p.evaluate(() => document.fonts.ready);
if (que === "compartir") {
  await p.addStyleTag({ content: "x{}" }).catch(() => {});
  await p.evaluate(async () => {
    const pon = (s, e) => { for (const x of document.querySelectorAll(s)) Object.assign(x.style, e); };
    pon(".barra, .pista, .muelle, .s-inicio__dice p:first-child, .s-inicio__dice .botones, .s-nosotros", { display: "none" });
    pon(".s-inicio", { minHeight: "630px", height: "630px", overflow: "hidden" }); pon(".s-inicio .titular", { paddingTop: "34px", fontSize: "121px", animation: "none" }); pon(".titular__linea", { animation: "none" });
    const marca = document.querySelector(".barra__marca").cloneNode(true); marca.style.cssText = "position:absolute;z-index:3;left:44px;bottom:40px;font-size:30px;margin:0;gap:14px"; marca.querySelector("img").style.width = "62px"; document.querySelector(".s-inicio").append(marca);
    pon(".s-inicio__donde", { position: "absolute", right: "44px", bottom: "38px", fontSize: "20px", maxWidth: "205px" });
    const c = window.__cristal; Object.assign(c.E, c.vista("inicio", 3), { cx: -0.02, cy: -0.34, mw: 0.6, mh: 0.8 }); c.congela = true; c.mundo.cuadro(c.E, 4);
  });
  await p.waitForTimeout(1500);
  await sharp(await p.screenshot()).resize(1200, 630).jpeg({ quality: 88, mozjpeg: true }).toFile(join(S, "compartir.jpg"));
} else if (que === "vacia") { // La piscina sin agua de la página de error.
  await p.evaluate(() => { const c = window.__cristal; c.congela = true; for (const x of document.body.children) if (x.id !== "mundo") x.style.display = "none"; document.documentElement.style.background = document.body.style.background = "transparent";
    const { x, y, z, giro, alto, radio } = c.vista("inicio", 3), e = { ...c.vista("trabajos-preparacion", 3), x, y, z, giro, alto: alto + 7, radio: radio * 1.1, cx: 0, cy: 0.07, mw: 0.97, mh: 0.97, vi: -1.8, vd: 1.8, vt: 3, mueveX: 0, mueveY: 0 }; c.mundo.cuadro(e, 4); c.mundo.cuadro(e, 4.02); });
  await sharp(await p.screenshot({ omitBackground: true })).resize(1400).webp({ quality: 78, alphaQuality: 80, effort: 6 }).toFile(join(S, "estampas/vacia.webp"));
} else {
  const ids = ["inicio", "nosotros-pool", "nosotros-group", "nosotros-areas", "nosotros-hogar", "piscinas", "trabajos-inicio", "trabajos-antes", "trabajos-preparacion", "trabajos-pintura", "trabajos-resultado", "jardines", "proceso-1", "porque", "zonas", "preguntas", "disfruta", "cotiza"];
  await p.evaluate(async () => { const c = window.__cristal; c.congela = true; await Promise.all([c.mundo.traerTarde(), c.mundo.traerMapa()]); for (const x of document.body.children) if (x.id !== "mundo") x.style.display = "none"; document.documentElement.style.background = document.body.style.background = "transparent"; });
  for (const id of ids) {
    await p.evaluate(([id, m]) => { const c = window.__cristal, e = { ...c.vista(id, 3), ...(m ? { cx: 0, cy: 0, mw: 0.97, mh: 0.98, radio: c.vista(id, 3).radio * (id === "inicio" ? 1.36 : /antes|preparacion|pintura|resultado|porque|jardines|zonas|-inicio/.test(id) ? 1.16 : 1.04) } : {}), mueveX: 0, mueveY: 0 }; c.mundo.cuadro(e, 4); c.mundo.cuadro(e, 4.02); }, [id, movil]);
    const f = await p.screenshot({ omitBackground: true });
    await sharp(f).webp({ quality: 74, alphaQuality: 78, effort: 6 }).toFile(join(S, `estampas/${id}-${movil ? "m" : "d"}.webp`));
  }
}
await b.close();
