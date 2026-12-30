import { buscarProductos, soloParecido } from "../buscar.ts";
import { ahorroPct, estrellas, maximo, minimo, precioEn, ranking, type Linea } from "../calculos.ts";
import { fechaLarga, lista, monto, porciento, precio } from "../formato.ts";
import { CATEGORIAS, conPrecios, sinPrecios, tienda } from "../paises.ts";
import { plano } from "../texto.ts";
import type { CategoriaId, Producto } from "../tipos.ts";
import { aLineas, comparables, masConveniente, sobreCompra, sobreProducto, tipico } from "./apoyo.ts";
import { montos, negar, revisarPregunta } from "./reglas.ts";
import type { Accion, Consulta, Respuesta } from "./tipos.ts";

/** Palabras que acompañan a la pregunta pero no son un producto. */
const RUIDO =
  /\b(hola|buenas|buenos dias|por favor|porfa|gracias|justo|donde|cual(es)?|que|cuanto|cuesta[ns]?|vale[ns]?|esta[ns]?|sale[ns]?|es|son|hay|mas|menos|barat[oa]s?|car[oa]s?|economic[oa]s?|conviene[ns]?|precios?|super(mercado)?s?|tiendas?|comprar|compro|compra|quiero|quisiera|busco|buscame|necesito|dime|dame|muestrame|encuentra|encuentrame|tienen|tienes|algun[oa]?|un[oa]?s?|el|la|los|las|de|del|al?|en|y|para|con|me|mi|mis|hoy|ahora|semana|kilos?|kg|litros?|por|marca|ofertas?|rebajas?|productos?|unidad(es)?|ver|cosas|algo|lo|se|si|te|puedo|puedes|pueden|como|mejor(es)?|estrellas?|recomiendas?|recomiendame|cada|tan|muy|no|si|porque|ese|esa|este|esta|eso|esto|ir|voy|ahorro|ahorrar|ahorras)\b/g;

const PASILLOS: [CategoriaId, RegExp][] = [
  ["frescos", /\b(frutas?( y verduras?)?|verduras?|frescos|feria)\b/],
  ["lacteos", /\blacteos?\b/],
  ["carnes", /\b(carnes|congelados?|fiambres?|cecinas?|embutidos?)\b/],
  ["despensa", /\b(despensa|abarrotes|almacen)\b/],
  ["desayuno", /\b(dulces|golosinas|snacks?)\b/],
  ["bebidas", /\b(bebidas|gaseosas|refrescos|liquidos)\b/],
  ["limpieza", /\b(limpieza|aseo)\b/],
  ["cuidado", /\b(cuidado personal|higiene|aseo personal|perfumeria)\b/],
  ["mascotas", /\bmascotas?\b/],
];

const BASICOS = ["arroz", "fideos", "leche", "huevos", "pan", "aceite", "azucar", "atun", "papas", "te", "papel higienico", "detergente"];
const IDEAS: [RegExp, string, string[]][] = [
  [/\b(asado|parrillada|parrilla|barbacoa)\b/, "un asado", ["longaniza", "salchichas", "hamburguesas", "pan", "tomate", "mayonesa", "coca cola", "servilletas"]],
  [/\b(desayunos?|merienda|la once|tomar once)\b/, "el desayuno", ["leche", "pan", "mantequilla", "cafe", "te", "mermelada", "huevos"]],
  [/\b(completos?|hot ?dogs?|panchos?|perros calientes)\b/, "unos completos", ["salchichas", "pan", "palta", "tomate", "mayonesa", "ketchup"]],
  [/\b(queque|torta|bizcocho|panqueques?|pancakes?|hornear|reposteria)\b/, "hornear", ["harina", "huevos", "azucar", "mantequilla", "leche"]],
  [/\bensaladas?\b/, "una ensalada", ["tomate", "palta", "limon", "zanahoria", "atun", "aceite"]],
  [/\b(limpiar|aseo|limpieza)\b.*\b(casa|bano|cocina|depa\w*)\b/, "limpiar la casa", ["cloro", "lavaloza", "detergente", "esponja", "papel higienico"]],
  [/\b(compra|mercaderia|lista|mercado|canasta) (del mes|mensual|basica|semanal|de la semana|para la semana|para el mes)\b|\b(lo|cosas) basic[oa]s?\b/, "lo básico", BASICOS],
];

/** Partes de una pregunta que arman una lista: "ármame una lista con…", "necesito comprar…". */
const ENTRADA = /^(hola|buenas|por favor|porfa|justo|me|puedes|podrias|arma(me|r)?|haz(me)?|hacer?|dame|quiero|necesito|busco|tengo que|voy a|comprar?|llevar|mi|una?|la|el|lista|compra|canasta|mercado|changuito|es|son|con|de|del|para|semana|mes)\b[\s:,]*/;

function aLista(texto: string): { que: string; cantidad: number }[] {
  const NUMEROS: Record<string, number> = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 };
  let t = plano(texto).replace(/[¿?¡!.]+(?=\s|$)/g, " ").trim();
  while (ENTRADA.test(t)) t = t.replace(ENTRADA, "");
  return t
    .split(/,(?!\d)|;|\n|\+| y | mas /)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => {
      const m = /^(\d{1,2}|un|una|dos|tres|cuatro|cinco|seis)\s+(?!(?:kg|kilos?|g|gr|l|litros?|ml|cc|un)\b)(.+)$/.exec(x);
      return { que: (m?.[2] ?? x).replace(RUIDO, " ").replace(/\s+/g, " ").trim(), cantidad: m ? Math.min(20, Number(m[1]) || NUMEROS[m[1]] || 1) : 1 };
    })
    .filter((x) => x.que.length > 1);
}

/**
 * Responde solo con el catálogo y reglas: sin internet, sin modelo de lenguaje y siempre igual.
 * `seguro` dice si entendió bien la pregunta; si no, vale la pena consultarle a un modelo.
 */
export function pensar(q: Consulta): { respuesta: Respuesta; seguro: boolean } {
  const { catalogo: c, pais } = q;
  const base = `/${pais.id}`;
  const canasta = pais.palabras.canasta;
  const listo = (texto: string, productos: Producto[] = [], acciones: Accion[] = [], seguro = true) => ({
    // Muchos nombres terminan en "un.": sin esto la frase quedaría con dos puntos seguidos.
    respuesta: { texto: texto.replace(/\.(\*\*)?\./g, ".$1"), productos: [...new Set(productos.map((p) => p.id))].slice(0, 8), acciones, motivo: null },
    seguro,
  });

  const motivo = revisarPregunta(q.pregunta);
  if (motivo) return { respuesta: negar(motivo, pais), seguro: true };

  const t = plano(q.pregunta).replace(/[¿?¡!]+|\.(?=\s|$)/g, " ").replace(/\s+/g, " ").trim();
  const porId = new Map(c.productos.map((p) => [p.id, p]));
  const vistos = q.vistos.flatMap((id) => porId.get(id) ?? []);
  const nombradas = pais.tiendas.filter((x) => new RegExp(`\\b${plano(x.nombre)}\\b`).test(t));
  const cuenta = nombradas.reduce((x, y) => x.replaceAll(plano(y.nombre), " "), t).replace(RUIDO, " ").replace(/[^a-z0-9ñ%]+/g, " ").trim();
  const [pasillo, palabraPasillo] = PASILLOS.find(([, re]) => re.test(cuenta)) ?? [];
  const soloPasillo = pasillo && cuenta.replace(palabraPasillo!, "").trim().length < 3;
  const nombrePasillo = CATEGORIAS.find((x) => x.id === pasillo)?.nombre.toLowerCase();
  const halla = (texto: string) => {
    const si = buscarProductos(c.productos, texto, true);
    const sinNumeros = texto.replace(/\b\d+\w*\b/g, " ").trim();
    return si.length || sinNumeros.length < 2 ? si : buscarProductos(c.productos, sinNumeros, true);
  };
  const hallados = cuenta.length > 1 && !soloPasillo ? halla(cuenta) : [];
  const irASupers: Accion = { tipo: "ir", a: `${base}/supermercados`, texto: "Ver la comparación completa" };
  const agregar = (ps: Producto[]): Accion => ({ tipo: "agregar", ids: ps.map((p) => p.id), texto: ps.length > 1 ? `Agregar los ${ps.length} a mi ${canasta}` : `Agregar a mi ${canasta}` });

  // Charla corta.
  if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|ola|alo|que tal|holi)( justo)?$/.test(t)) return listo(`Hola, soy Justo. Dime un producto o una lista de compras y te digo en qué supermercado de ${pais.nombre} cuesta menos.`);
  if (/^(muchas |mil )?gracias|^(ok|vale|dale|genial|perfecto|buenisimo|bacan|chevere|excelente|listo)( gracias)?$|^(chao|adios|nos vemos|hasta luego)/.test(t)) return listo("De nada. Cuando quieras comparar otro precio, aquí estoy.");
  if (/\bquien (eres|sos)\b|\bque eres\b|\b(eres|sos) (un |una )?(robot|bot|persona|human[oa]|ia|maquina|real)\b|como te llamas|quien te (hizo|creo)|que (sabes|puedes) hacer|para que sirves|como funciona|^ayuda$/.test(t))
    return listo(`Soy Justo, el asistente automático de Precio Justo; no soy una persona. Busco productos, te digo dónde cuestan menos y calculo en qué súper conviene hacer tu compra. No vendo, no cobro y no pido datos.`);

  // De dónde salen los precios.
  if (/\b(actualiza\w*|al dia|de cuando|cada cuanto|de donde (sacas|salen|vienen)|como (sabes|comparas|comparan|obtienes)|(son|es) (real|reales|verdaderos?|exactos?|confiables?)|confiables?)\b/.test(t))
    return listo(`Son los precios de las tiendas en línea, leídos el ${fechaLarga(pais, c.leido)}. Comparo productos idénticos: misma marca y mismo tamaño. En el local pueden variar, así que confirma antes de pagar.`, [], [irASupers]);
  if (/\b(delivery|despacho|envio|a domicilio|horarios?|abren|cierran|abierto|devolucion\w*|reclamo|tarjeta|cuotas|puntos|sucursal(es)?|direccion|estacionamiento|trabajo|empleo)\b/.test(t))
    return listo("Eso lo define cada supermercado y yo no lo sé. Te dejo sus sitios para que lo veas directo.", [], (nombradas.length ? nombradas : conPrecios(pais)).slice(0, 5).map((x) => ({ tipo: "abrir", url: x.web, texto: x.nombre })));

  // Tiendas que no dejan leer sus precios.
  const cerradas = nombradas.filter((x) => x.estado !== "con-precios");
  if (cerradas.length) {
    const p = hallados[0];
    return listo(
      `${lista(cerradas.map((x) => x.nombre))} no ${cerradas.length > 1 ? "dejan" : "deja"} leer sus precios de forma automática, así que no los tengo.${p ? ` Mira **${p.nombre}** en su sitio y anota el precio en su ficha para compararlo.` : " Puedes verlos en su sitio y anotarlos en la ficha de cada producto."}`,
      p ? [p] : [],
      cerradas.map((x) => ({ tipo: "abrir", url: p ? x.buscar(p.nombre) : x.web, texto: `Abrir ${x.nombre}` })),
    );
  }

  // La canasta guardada.
  const lineasCanasta = aLineas(c, Object.entries(q.canasta).map(([id, cantidad]) => ({ id, cantidad })));
  const enDos = /\b(dos|2) (super(mercado)?s?|tiendas|lugares|partes)\b|\brepart\w+/.test(t);
  if ((new RegExp(`\\b(mi|esta) (canasta|lista|changuito|carrito|carro|mercado|compra)\\b|\\bmi ${plano(canasta)}\\b`).test(t) && !/,/.test(t)) || (enDos && !hallados.length)) {
    if (lineasCanasta.length)
      return listo(sobreCompra(pais, c.tiendas, lineasCanasta, `Tu ${canasta} de ${lineasCanasta.length} ${lineasCanasta.length > 1 ? "productos" : "producto"}`), lineasCanasta.map((l) => l.p), [{ tipo: "ir", a: `${base}/canasta`, texto: `Abrir mi ${canasta}` }]);
    return listo(`Tu ${canasta} todavía no tiene productos. Agrégalos con el botón + o dime qué necesitas, por ejemplo: «leche, arroz y huevos».`, [], [{ tipo: "ir", a: `${base}/buscar`, texto: "Ver los pasillos" }]);
  }

  // "¿y en Jumbo?" sobre lo último que se mostró.
  if (nombradas.length && cuenta.length < 3 && vistos.length) {
    const x = nombradas[0];
    const frases = vistos.slice(0, 2).map((p) => {
      const v = precioEn(p, x.id)?.p;
      if (!v) return `**${p.nombre}** no está`;
      return `**${p.nombre}** cuesta ${precio(pais, v)}${v > minimo(p).p ? ` (${precio(pais, v - minimo(p).p)} más que en ${tienda(minimo(p).t).nombre})` : ", el precio más bajo"}`;
    });
    return listo(`En ${x.nombre}, ${lista(frases)}.`, vistos);
  }

  // "Tengo 10.000 pesos".
  if (/\b(tengo|con|presupuesto|alcanza|gastar|hasta|maximo)\b.*\d/.test(t)) {
    const plata = Math.max(0, ...montos(q.pregunta, pais), ...[...t.matchAll(/(\d[\d.,]*) (lucas|mil)\b/g)].map((m) => Number(m[1].replace(/[.,]/g, "")) * 1000));
    const que = aLista(cuenta.replace(/\b(\d[\d.,]*|pesos|soles|colones|lucas|mil|presupuesto|tengo|alcanza|gastar|hasta|maximo)\b/g, " ")).flatMap((x) => halla(x.que).slice(0, 1));
    const pedido = que.length ? que : BASICOS.flatMap((x) => { const h = halla(x); return h.length ? [masConveniente(h) ?? tipico(h)] : []; });
    if (plata > 0) {
      const planes = c.tiendas
        .map((tt) => {
          let total = 0;
          const lleva = pedido.filter((p) => {
            const v = precioEn(p, tt)?.p;
            if (!v || total + v > plata) return false;
            total += v;
            return true;
          });
          return { tt, total, lleva };
        })
        .sort((a, b) => b.lleva.length - a.lleva.length || a.total - b.total);
      const [m] = planes;
      if (m.lleva.length) return listo(`Con ${precio(pais, plata)} te rinde más **${tienda(m.tt).nombre}**: alcanza para ${lista(m.lleva.map((p) => p.nombre))}. En total, **${precio(pais, m.total)}**.`, m.lleva, [agregar(m.lleva)]);
      return listo(`Con ${precio(pais, plata)} no alcanza para ninguno de los productos que comparo.`);
    }
  }

  // Qué súper conviene.
  if (/\b(super(mercado)?s?|tiendas?|donde)\b/.test(t) && /\b(barat|conviene|economic|car[oa]|ahorr|mejor|convenient)/.test(t) && !hallados.length) {
    const { productos, filas } = ranking(soloPasillo ? { ...c, productos: c.productos.filter((p) => p.cat === pasillo) } : c);
    if (productos >= 3) {
      const [a, z] = [filas[0], filas[filas.length - 1]];
      return listo(
        `Sumando ${productos} productos idénticos${soloPasillo ? ` de ${nombrePasillo}` : ""}, el más barato es **${tienda(a.t).nombre}**: ${monto(pais, a.total)}. En ${tienda(z.t).nombre}, el más caro, serían ${monto(pais, z.total - a.total)} más. Eso sí, ninguno gana en todo: por eso conviene mirar producto por producto.`,
        [],
        [irASupers],
      );
    }
  }

  // Ofertas y productos estrella.
  const pideOfertas = /\b(ofertas?|rebajas?|conviene|estrellas?|destacad\w*|ahorr\w*|recomiend\w*|hoy)\b/.test(t);
  if (pideOfertas && !hallados.length && (soloPasillo || cuenta.length < 3)) {
    const suyos = soloPasillo ? c.productos.filter((p) => p.cat === pasillo && p.precios.length > 1).sort((a, b) => ahorroPct(b) - ahorroPct(a)).slice(0, 5) : estrellas(c, 5);
    if (suyos.length) {
      const [a, b] = suyos;
      return listo(
        `Donde más se nota comparar${soloPasillo ? ` en ${nombrePasillo}` : ""}: **${a.nombre}** cuesta ${precio(pais, minimo(a).p)} en ${tienda(minimo(a).t).nombre} y ${precio(pais, maximo(a).p)} en ${tienda(maximo(a).t).nombre}, un ${porciento(ahorroPct(a))} menos.${b ? ` También **${b.nombre}**, a ${precio(pais, minimo(b).p)} en ${tienda(minimo(b).t).nombre}.` : ""}`,
        suyos,
      );
    }
  }

  const compra = (que: string[], cantidades: number[], inicio: string, seguro: boolean) => {
    const opciones = que.map((x, i) => ({ x, cantidad: cantidades[i] ?? 1, p: tipico(halla(x).filter((p) => !soloParecido(x, p))) }));
    const lineas = opciones.flatMap((o): Linea[] => (o.p ? [{ p: o.p, cantidad: o.cantidad }] : []));
    return { lineas, faltan: opciones.filter((o) => !o.p).map((o) => o.x), texto: lineas.length > 1 ? sobreCompra(pais, c.tiendas, lineas, inicio) : "", seguro };
  };

  // "Quiero hacer un asado".
  const idea = IDEAS.find(([re]) => re.test(t));
  if (idea && !/,/.test(t) && (!hallados.length || /\b(hacer|preparar|para (el|la|mi|un|una|unos|unas))\b/.test(t))) {
    const x = compra(idea[2], [], "Todo", true);
    if (x.lineas.length > 2) return listo(`Para ${idea[1]} te propongo ${lista(x.lineas.map((l) => l.p.nombre))}. ${x.texto}`, x.lineas.map((l) => l.p), [agregar(x.lineas.map((l) => l.p))]);
  }

  // Una lista de compras.
  const pedido = aLista(q.pregunta);
  // "Arroz grano largo y ancho" es un producto, no una lista.
  if (pedido.length > 1 && (/,(?!\d)|\n/.test(q.pregunta) || !hallados.length)) {
    const x = compra(pedido.map((y) => y.que), pedido.map((y) => y.cantidad), "Esa compra", true);
    if (x.lineas.length > 1)
      return listo(`${x.texto} Elegí lo más común de cada cosa; puedes cambiarlo.${x.faltan.length ? ` No tengo ${lista(x.faltan)}.` : ""}`, x.lineas.map((l) => l.p), [agregar(x.lineas.map((l) => l.p))], x.faltan.length <= x.lineas.length);
  }

  // "¿cuál es la más barata?" sobre lo último que se mostró.
  if (!hallados.length && vistos.length > 1 && cuenta.length < 3 && /\b(barat|conviene|economic|kilo|litro|unidad|cual)/.test(t)) {
    const p = masConveniente(vistos) ?? [...vistos].sort((a, b) => minimo(a).p - minimo(b).p)[0];
    return listo(sobreProducto(pais, p, "De esos conviene más "), [p, ...vistos], [agregar([p])]);
  }

  // Un producto o un tipo de producto.
  if (hallados.length) {
    const en = nombradas[0];
    const seguro = cuenta.split(" ").length <= 5;
    // "Carne" también encuentra pollo y salchichas; para recomendar una, primero las que se llaman así.
    const clave = cuenta.split(" ").find((x) => x.length > 2) ?? cuenta;
    const literales = hallados.filter((p) => plano(p.nombre).includes(clave));
    const candidatos = literales.length > 1 ? literales : hallados;
    const mejor = masConveniente(candidatos, en && candidatos.some((p) => precioEn(p, en.id)) ? en.id : undefined);
    const p = mejor ?? hallados[0];
    const cuantos = comparables(candidatos).length;
    const verTodos: Accion = { tipo: "ir", a: `${base}/buscar?q=${encodeURIComponent(cuenta)}`, texto: `Ver los ${hallados.length}` };
    const acciones = hallados.length > 1 ? [verTodos, agregar([p])] : [agregar([p])];
    const unidad = p.medida && { g: "por kilo", ml: "por litro", m: "por metro", un: "por unidad" }[p.medida.tipo];
    if (en) {
      const v = precioEn(p, en.id)?.p;
      const barato = minimo(p);
      if (!v) return listo(`No está en ${en.nombre}. ${sobreProducto(pais, p)}`, [p, ...hallados], acciones, seguro);
      return listo(
        `En ${en.nombre}, **${p.nombre}** cuesta **${precio(pais, v)}**${mejor && cuantos > 2 ? `, lo más conveniente ${unidad} de ${cuantos} que comparo` : ""}. ${v > barato.p ? `En ${tienda(barato.t).nombre} está a ${precio(pais, barato.p)}, ${precio(pais, v - barato.p)} menos.` : "Es el precio más bajo."}`,
        [p, ...hallados],
        acciones,
        seguro,
      );
    }
    if (mejor && cuantos > 2) return listo(sobreProducto(pais, p, `De ${cuantos} que comparo, ${unidad} conviene más `), [p, ...hallados], acciones, seguro);
    return listo(sobreProducto(pais, p, soloParecido(cuenta, p) ? `No tengo «${cuenta}» tal cual. Lo más parecido es ` : ""), [p, ...hallados], acciones, seguro);
  }

  if (soloPasillo) {
    const suyos = c.productos.filter((p) => p.cat === pasillo).sort((a, b) => b.popular - a.popular);
    if (suyos.length) return listo(`En ${nombrePasillo} comparo ${suyos.length} productos. Estos son los más buscados.`, suyos, [{ tipo: "ir", a: `${base}/buscar?pasillo=${pasillo}`, texto: "Ver el pasillo" }]);
  }

  // Puede ser un producto que no está en la lista, o algo que no tiene que ver con el súper.
  const palabras = cuenta.split(" ").filter((x) => x.length > 2);
  if (/^\d{8,14}$/.test(cuenta)) return listo("No tengo ese código en mi lista. Prueba escribiendo el nombre del producto.", [], [{ tipo: "ir", a: `${base}/buscar?q=${cuenta}`, texto: "Buscar el código en las tiendas" }]);
  if (palabras.length && palabras.length <= 3 && !/\b(quien|cuando|por que|porque|presidente|partido|tiempo|clima|futbol|capital|historia|chiste|poema|cancion|codigo|tarea|traduc\w*|escribe\w*|cuenta(me)?|explica\w*|opinas?|piensas?|amor|triste|feliz|llov\w*|llueve|manana|ayer|hora|dolar|bitcoin|noticias?|guerra|religion|dios|pelicula|musica|jugar)\b/.test(t)) {
    const x = palabras.join(" ");
    return listo(
      `No tengo «${x}» entre los ${c.productos.length} productos que comparo. Búscalo con otro nombre o directo en las tiendas.`,
      [],
      [{ tipo: "ir", a: `${base}/buscar?q=${encodeURIComponent(x)}`, texto: "Buscarlo en las tiendas" }, ...sinPrecios(pais).slice(0, 1).map((y): Accion => ({ tipo: "abrir", url: y.buscar(x), texto: `Buscar en ${y.nombre}` }))],
      false,
    );
  }
  return { respuesta: negar("tema", pais), seguro: false };
}

export const responderLocal = (q: Consulta): Respuesta => pensar(q).respuesta;
