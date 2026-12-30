// Íconos y la imagen que se ve al compartir el enlace. Usa la página ya construida.
//   node web/servir.mjs clientes/al-paso/sitio 4180 &  →  node clientes/al-paso/guiones/iconos.mjs
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { borde, pliegues, estrella } from "../fuente/dibujos.mjs";

const { chromium } = createRequire(process.env.PLAYWRIGHT_DESDE || "/opt/node22/lib/node_modules/")("playwright");
const R = join(dirname(fileURLToPath(import.meta.url)), ".."), S = join(R, "medios/generado"), logo = join(R, "medios/logo-al-paso.png");
mkdirSync(S, { recursive: true });

// A 16 píxeles el logo no se lee: va el toldo del carro con la estrella del logo.
const tira = (x, c) => `<path d="M${x} 0h16v20a8 8 0 0 1-16 0z" fill="${c}"/>`;
const chico = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><clipPath id="r"><rect width="64" height="64" rx="14"/></clipPath></defs><g clip-path="url(#r)"><path d="M0 0h64v64H0z" fill="#FFC01F"/>${[0, 16, 32, 48].map((x, i) => tira(x, i % 2 ? "#fff" : "#14110E")).join("")}<path d="${estrella(17, 32, 45.5, 5, 0.46)}" fill="#14110E"/></g></svg>`;
writeFileSync(join(S, "icono.svg"), chico);
const png = await Promise.all([16, 32, 48].map((t) => sharp(Buffer.from(chico), { density: 72 * t / 16 }).resize(t, t).png().toBuffer()));
const cab = Buffer.alloc(6 + 16 * png.length); cab.writeUInt16LE(1, 2); cab.writeUInt16LE(png.length, 4);
let pos = cab.length; png.forEach((b, i) => { const t = [16, 32, 48][i], o = 6 + 16 * i; cab[o] = cab[o + 1] = t; cab.writeUInt16LE(1, o + 4); cab.writeUInt16LE(32, o + 6); cab.writeUInt32LE(b.length, o + 8); cab.writeUInt32LE(pos, o + 12); pos += b.length; });
writeFileSync(join(S, "favicon.ico"), Buffer.concat([cab, ...png]));
const conLogo = async (lado, parte, nombre, fondo = process.env.FONDO || "#20252B") => { const l = await sharp(logo).resize(Math.round(lado * parte)).toBuffer(); await sharp({ create: { width: lado, height: lado, channels: 4, background: fondo } }).composite([{ input: l, gravity: "center" }]).flatten({ background: fondo }).png({ compressionLevel: 9, palette: true, quality: 92 }).toFile(join(S, nombre)); };
await conLogo(180, .92, "apple-touch-icon.png"); await conLogo(192, .94, "icono-192.png"); await conLogo(512, .94, "icono-512.png"); await conLogo(512, .74, "icono-512-mascara.png");

const css = readFileSync(join(R, "sitio/index.html"), "utf8").match(/href="(estilo\.[^"]+)"/)[1];
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto("http://localhost:4180/robots.txt");
await p.setContent(`<!DOCTYPE html><base href="http://localhost:4180/"><link rel="stylesheet" href="${css}"><style>
*{animation:none!important}body{width:1200px;height:630px;overflow:hidden;position:relative;background:#FFC01F}
.toldo{--w:60px;--c:22px;position:absolute;left:0;right:0;top:0;z-index:9}
.plato2{position:absolute;left:560px;top:28px;width:700px;height:700px;filter:drop-shadow(0 14px 22px rgba(130,76,0,.28))}
.p{position:absolute;right:26px;bottom:44px;width:482px}.lata2{position:absolute;left:612px;bottom:8px;width:190px;z-index:5}
.acero2{position:absolute;left:0;right:0;bottom:0;height:46px;background:linear-gradient(rgba(20,17,14,.42) 0,rgba(20,17,14,.1) 14%,rgba(255,255,255,.3) 50%,rgba(20,17,14,.05)),url(img/acero.webp)}
h1{position:absolute;left:56px;top:198px;font-size:98px;line-height:.88}.l{position:absolute;left:52px;top:76px;width:112px}.n{position:absolute;left:176px;top:112px;font:italic 900 40px/1 Sansita}
.s{position:absolute;left:58px;top:478px;font-weight:600;font-size:25px;line-height:1.3}</style>
<div class="toldo"></div><svg class="plato2" viewBox="-300 -300 600 600"><path d="${borde(276, 40)}" fill="#fff"/><path d="${pliegues(242, 282, 40)}" stroke="#14110E" stroke-opacity=".13" stroke-width="2.4"/><circle r="240" fill="none" stroke="#14110E" stroke-opacity=".12" stroke-width="2.4"/></svg>
<img class="p" src="PERSONA"><div class="acero2"></div><img class="lata2" src="img/lata-560.webp">
<img class="l" src="img/logo-256.webp"><div class="n">Al Paso Food Truck</div><h1>Sabor que<br>te deja sin<br>palabras.</h1><p class="s">Churrascos y completos<br>hechos al momento.</p>`.replace("PERSONA", "data:image/webp;base64," + readFileSync(join(R, "medios/recortes/persona-entera.webp")).toString("base64")));
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700);
await sharp(await p.screenshot()).jpeg({ quality: 86, mozjpeg: true }).toFile(join(S, "compartir.jpg"));
await b.close();
