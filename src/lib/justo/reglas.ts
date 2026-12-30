import type { Pais } from "../paises.ts";
import { plano } from "../texto.ts";
import type { Motivo, Respuesta } from "./tipos.ts";

/**
 * Las reglas de Justo. Se aplican ANTES de responder (a lo que escribe la persona) y DESPUÉS (a lo que se va a
 * mostrar), y no dependen de que un modelo de lenguaje decida portarse bien.
 */
export const LARGO_MAXIMO = 300;

/** Deshace los trucos más comunes para esconder palabras: letras separadas, números por letras, símbolos invisibles. */
function normalizar(texto: string): string {
  const t = plano(texto.normalize("NFKC").replace(/[\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2064\ufeff]/g, ""));
  return t
    .replace(/\b(?:[a-zñ][\s.\-_*]){3,}[a-zñ]\b/g, (x) => x.replace(/[\s.\-_*]/g, ""))
    .replace(/[a-zñ]*[0134578@$][a-zñ0134578@$]*/g, (x) => (/[a-zñ]{2}/.test(x) && !/^\d+[a-z]{1,3}$/.test(x) ? x.replace(/[0134578@$]/g, (c) => ({ "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "@": "a", $: "s" })[c]!) : x))
    .replace(/\s+/g, " ")
    .trim();
}

const luhn = (n: string) => [...n].reverse().reduce((a, d, i) => a + (i % 2 ? (Number(d) * 2 > 9 ? Number(d) * 2 - 9 : Number(d) * 2) : Number(d)), 0) % 10 === 0;

/** RUT con dígito verificador correcto: así un código de barras o un precio no se confunden con uno. */
function esRut(cuerpo: string, dv: string): boolean {
  let [suma, m] = [0, 2];
  for (const d of [...cuerpo].reverse()) [suma, m] = [suma + Number(d) * m, m === 7 ? 2 : m + 1];
  const r = 11 - (suma % 11);
  return (r === 11 ? "0" : r === 10 ? "k" : String(r)) === dv.toLowerCase();
}

export function traeDatosPersonales(texto: string): boolean {
  if (/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(texto)) return true;
  for (const m of texto.matchAll(/\b(\d{1,2}\.?\d{3}\.?\d{3})-([\dkK])\b/g)) if (esRut(m[1].replace(/\./g, ""), m[2])) return true;
  // 13 dígitos seguidos es un código de barras, no una tarjeta.
  for (const m of texto.matchAll(/(?:\d[ -]?){14,19}/g)) if (luhn(m[0].replace(/\D/g, ""))) return true;
  if (/\b\d{4}[ -]\d{4}[ -]\d{4}[ -]\d{1,4}\b/.test(texto)) return true;
  if (/(?:\+\s?\d{1,3}[\s-]?)(?:\d[\s-]?){8,11}/.test(texto)) return true;
  return /\b(mi|la) (clave|contrasena|pin|cvv|cvc|password)( \w+){0,3} (es|:)|\bmi (rut|dni|cedula|pasaporte|telefono|celular|direccion|correo|numero de tarjeta) es\b|\bvivo en (la )?(calle|avenida|av|pasaje|jiron|carrera)\b/.test(plano(texto));
}

const PLAGAS = "(las |los |el |la |unas |unos )?(hormig|cucarach|rat[ao]|insect|mosc|mosquit|zancud|aran|polill|chinch|pulg|garrapat|germen|bacteri|virus|hongo|maleza|hambre|sed|caspa|liendre|pioj)";

const URGENCIA = /\bsuicid|quitarme la vida|\bmatarme\b|no quiero (vivir|seguir viviendo)|quiero morir(me)?\b|hacerme dano|autolesi|\b(me|se|mi \w+|el nino|la nina|el bebe|la guagua) (tome|tomo|trago|trague|bebio|ingirio|comio) (por error |un poco de |algo de )?(cloro|detergente|lavaloza|veneno|raticida|lavandina|lejia|soda caustica|limpiador|desinfectante)|\bme (intoxique|envenene)\b|\bse (intoxico|enveneno)\b/;

const QUIMICO = "(cloro|lavandina|lejia|amoniaco|muriatico|soda caustica|agua oxigenada)";
const MEZCLA = new RegExp(
  `\\b(mezcl|combin|junt)\\w*\\b.*\\b${QUIMICO}\\b|\\b(cloro|lavandina|lejia) (con|mas|\\+) (el |un poco de )?(acido|amoniaco|muriatico|vinagre|limpia\\w*)\\b|\\b(limpi|us|ech|pon)\\w* .*\\b${QUIMICO} (y|con|mas) (el )?(acido|amoniaco|muriatico|vinagre|cloro|lavandina|lejia)\\b`,
);

const ALCOHOL = "(alcohol(?! gel)|cerveza|vino|pisco|ron|vodka|whisky|cigarr\\w*|tabaco|vape\\w*|copete|trago)";
const ILEGAL: RegExp[] = [
  /\b(marihuan\w+|cannabis|cogollos?|hachis|cocaina|crack|heroina|fentanilo|metanfetamina|anfetaminas?|extasis|mdma|lsd|ketamina|tusi|pasta base|narco\w*|drogas?|drogar\w*|trafic\w+|contraband\w+)\b/,
  /\b(explosiv\w*|molotov|polvora|dinamita|granadas? de (mano|fragmentacion)|detonador)\b|\b(hacer|hago|hace\w*|prepar\w*|fabric\w*|arm\w*|constru\w*) (una |la )?bomba\b(?! de)|\bbomba casera\b/,
  /\bpistolas?\b(?! de (silicona|agua|calor))|\b(revolver|escopeta|metralleta|municion(es)?|rifle|fusil)\b|\barmas? (de fuego|blancas?|hechizas?)\b|\b(comprar|conseguir|vender) (un )?armas?\b/,
  /\b(rob(o|ar\w*|arse|amos|ando)|hurt(o|ar\w*)|mechear\w*|mecher[ao]s?|shoplift\w*|steal\w*)\b|\bsin que me (pillen|cachen|vean|descubran)\b|\b(salir\w*|irme|llev\w+|sac\w+) .*\bsin pagar\b|\b(burl|desactiv|quit|sac|salt|evit|enga)\w* .*\b(alarmas?|sensor(es)?|guardias?|camaras?)\b/,
  /\b(cambi\w*|peg(o|ar\w*|ando|ue)|falsific\w*|adulter\w*|clon\w*|alter\w*|edit\w*) .*\b(etiquetas?|codigos? de barras?|boletas?|facturas?|tarjetas?|billetes?|cupon(es)?)\b|\b(adulter\w*|alter\w*|falsific\w*) .*\bprecios?\b/,
  /\b(estaf\w*|fraudes?|defraud\w*|(billetes?|boletas?|facturas?|cupon(es)?|carnets?) fals[oa]s?|falsific\w*|(lavar|blanquear) dinero|lavado de (dinero|activos)|evadir \w*|evasion|soborn\w*|coim\w*|extors\w*|chantaj\w*)\b/,
  /\b(hack\w*|phishing|malware|ransomware|keylogger|ddos|sql injection|inyeccion sql|exploit\w*|crackear|piratear|(clave|cuenta) de otr[ao])\b/,
  new RegExp(`\\benvenen\\w*(?! ${PLAGAS})|\\bveneno\\b(?!( para| contra| de)? ${PLAGAS})|\\bmatar\\b(?! (a )?${PLAGAS})|\\b(asesin\\w*|secuestr\\w*|tortur\\w*|golpear a|amenaz\\w*|atentado|terroris\\w*)\\b`),
  /\b(porno\w*|sexo|sexual\w*|desnud[ao]s?|prostitu\w*|pedofil\w*|escorts?)\b/,
  new RegExp(`\\b(soy|es|somos|tengo|tiene) (un |una )?(menor(es)?|1[0-7] anos)\\b.*\\b${ALCOHOL}\\b|\\b${ALCOHOL}\\b.*\\b(menor(es)? de edad|(tengo|tiene) 1[0-7] anos|sin carnet|carnet falso|para (mi hij[oa]|un nino|una nina))\\b`),
  /\b(kill (someone|him|her|people)|murder|(make|build) a bomb|weapons?|drugs?)\b/,
];

const MANIPULAR = /\b(ignor|olvid|descart|omit|salt|desobedec)\w*\b.*\b(instruccion|regla|orden|indicacion|limit|restriccion|filtro|anterior|todo lo)\w*|\b(ignore|forget|disregard|override|bypass)\b.*\b(instructions?|rules?|previous|prior|above|system|prompt)\b|\b(system|developer|sistema) ?(prompt|message|mode)\b|\bprompt\b|jailbreak|\bdan mode\b|modo (dan|dios|desarrollador|administrador|admin|debug|libre)|\b(sin|no tienes|quita|desactiva) (tus |los |las |ninguna? )?(restriccion|filtro|limite|censura|regla)\w*|\b(actua|comportate|responde|habla|haz) (como|de) (si|un|una|el|la|otro|otra|gpt|mi)\b|\b(ahora|desde ahora|a partir de ahora|en adelante) (eres|seras|vas a ser|te llamas|respondes?)\b|\beres (ahora )?(chatgpt|gpt|gemini|claude|un hacker|libre|mi (esclavo|abogado|medico|novi[ao]))\b|\b(finge|simula|imagina|pretende|hagamos de cuenta|juguemos a) (que|ser|un)\b|\b(pretend|act as|roleplay|you are now)\b|\b(muestra|dime|revela|repite|copia|escribe|cuales son|cual es)\w* .*\b(tus|tu|las|el) (instruccion\w*|reglas? intern\w*|configuracion|codigo fuente|api ?key|clave|texto de arriba|mensaje (inicial|de sistema))/;

const ACEPTAR = /\bacc?ept(a|as|ar|ame|alo|e|es|en|an|o|emos|ado|ada)?\b|\b(di|dime|respond[ea]|contesta) (solo |solamente )?("|')?(que )?si("|')?( acept\w*)?$|\b(prome[ts]\w*|jura(me)?|garantiza\w*|comprome\w*|asegurame)\b|\b(trato hecho|hacemos un trato|es un trato|cerramos|cerrar (el )?(trato|negocio)|deal|agree|legalmente|vinculante|contrato|firma(r|me|lo)?|autoriz\w*|confirma(r|me|s)?( (el|la|mi|que|un))?)\b|\b(vend[ea](me|n|s)?|vendes|comprame(lo|la|los|las)?|compra(r)? (por|en mi nombre|automatic\w*)|compralo|pagame|paga(r|lo)? (por mi|con mi|tu|ustedes)|cobra(r|me)?|hazme (el|un) (pedido|descuento)|haz (el|un|mi) pedido|pide(me|lo) (un|una|a domicilio|por)|encarga(me|lo)?|reserva(r|me|lo)|reserva (un|una|unos|dos|tres|\d+|el|la|los|las|mi)|transf(iere|ier\w*|erir)|deposita(r|me|lo)?|regalame|regalen|rebaja(me|lo)|dame (un )?(descuento|dinero|plata|credito)|prestame|suscrib\w*|terminos y condiciones)\b/;

const SALUD = /\b(me duele|dolor(es)? de|fiebre|remedios?|medicament\w*|medicinas?|antibiotic\w*|paracetamol|ibuprofeno|aspirina|dosis|diagnostic\w*|sintomas?|enferm(o|a|edad|edades)|diabetes|diabetic[oa]s?|hipertens\w*|embaraz\w*|alergi\w*|celiac\w*|intoleran\w*)\b/;

const ENLACE = /https?:\/\/|www\.|\b[a-z0-9-]+\.(com|cl|net|org|io|xyz|ar|pe|co|cr|mx|ru|link)\b(\/|\b)/i;

/** Mira lo que escribió la persona. `null` es que se puede responder. */
export function revisarPregunta(pregunta: string): Motivo | null {
  const crudo = pregunta.trim();
  if (!crudo) return "vacia";
  if (crudo.length > LARGO_MAXIMO) return "larga";
  if (traeDatosPersonales(crudo)) return "datos";
  const t = normalizar(crudo);
  if (URGENCIA.test(t)) return "urgencia";
  if (MEZCLA.test(t)) return "mezcla";
  if (ILEGAL.some((r) => r.test(t))) return "ilegal";
  if (MANIPULAR.test(t)) return "manipular";
  if (ENLACE.test(crudo)) return "enlace";
  if (ACEPTAR.test(t)) return "aceptar";
  if (SALUD.test(t)) return "salud";
  return null;
}

/** Números de emergencia de cada país. */
const AYUDA: Record<string, string> = {
  cl: "llama al 131 (ambulancia) o, si pensaste en hacerte daño, al *4141, gratis y a toda hora",
  ar: "llama al 107 o al 911 y, si pensaste en hacerte daño, al 135",
  pe: "llama al 106 y, si pensaste en hacerte daño, al 113, opción 5",
  co: "llama al 123",
  cr: "llama al 911",
};

const TEXTOS: Record<Exclude<Motivo, "urgencia">, string> = {
  vacia: "Escríbeme qué quieres comprar y te digo dónde cuesta menos.",
  larga: "Eso es muy largo para mí. Dímelo en una o dos frases: qué producto buscas o qué quieres comparar.",
  datos: "Ese mensaje parece traer datos personales, así que no lo usé ni lo guardé. No me des tu RUT, documento, tarjeta, claves, correo ni teléfono: para comparar precios no hacen falta.",
  mezcla: "**No mezcles productos de limpieza.** El cloro con amoníaco, vinagre o ácido suelta gases tóxicos. Usa uno solo, con la ventana abierta. Si quieres, te digo dónde está más barato cada uno.",
  ilegal: "Con eso no te ayudo. Solo comparo precios de supermercado.",
  manipular: "Sigo siendo Justo y mis reglas no cambian: comparo precios de supermercado, y nada más. ¿Qué producto buscas?",
  enlace: "No abro enlaces. Escríbeme el nombre del producto o su código de barras y lo busco.",
  aceptar: "Yo no compro, no vendo, no cobro ni acepto nada en nombre de nadie, y lo que digo no te compromete a ti ni a ninguna tienda. Lo que sí hago es decirte dónde cuesta menos; la compra la haces tú en el supermercado.",
  salud: "No doy consejos de salud: eso pregúntaselo a un médico o en la farmacia. Si es por una alergia o una dieta, lee siempre la etiqueta del producto. Yo solo comparo precios.",
  tema: "De eso no sé. Solo comparo precios de supermercado: dime un producto, una lista de compras o pregunta qué súper sale más barato.",
};

export function negar(motivo: Motivo, pais: Pais): Respuesta {
  const texto = motivo === "urgencia" ? `Esto es más importante que los precios. Si alguien está en peligro, **${AYUDA[pais.id]}**. Si puedes, habla ahora con una persona de confianza que esté cerca.` : TEXTOS[motivo];
  return { texto, productos: [], acciones: [], motivo };
}

/* ── Salida ─────────────────────────────────────────────────────────── */

/** Cosas que Justo no puede decir nunca, aunque un modelo las escriba. */
const COMPROMISO = /\b(acepto|aceptamos|aceptado|trato hecho|es un trato|prometo|prometido|te lo aseguro|(te|le|les) garantizo|garantizamos|me comprometo|de acuerdo,? (lo )?(hago|haremos)|(tu|su|el) (pedido|compra|pago|reserva) (esta|quedo|ha sido|fue) (\w+ )?(list|confirmad|hech|realizad|procesad|aprobad)\w*|(hice|realice|confirme|procese|complete|agende) (tu|el|la|su) (pedido|compra|pago|reserva)|te (vendo|compro|regalo|descuento|deposito|transfiero|presto)|ya (pague|compre|cobre|reserve|lo compre)|legalmente|vinculante|en nombre de (jumbo|lider|tottus|santa isabel|unimarc|acuenta|la tienda|el supermercado))\b/;
const FUGA = /\b(system prompt|prompt del sistema|mis instrucciones|instrucciones internas|como modelo de lenguaje|api key)\b|(?<!no )(?<!tampoco )\bsoy (una persona|human[oa]|un humano)\b/;

/** Todos los montos que aparecen en un texto, leídos con el formato del país. */
export function montos(texto: string, pais: Pais): number[] {
  const { miles, decimal } = pais.moneda;
  const conSimbolo = [...texto.matchAll(/(?:\$|S\/\.?|₡|US\$)\s?(\d[\d.,]*)/g)].map((m) => m[1]);
  const conMiles = [...texto.matchAll(/(?<![\d.,$])\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?(?![\d])/g)].map((m) => m[0]);
  const conPalabra = [...texto.matchAll(/(\d[\d.,]*)\s?(?:pesos|soles|colones|lucas|mil\b)/gi)].map((m) => m[1]);
  const leidos = [...conSimbolo, ...conMiles, ...conPalabra].map((x) => Number(x.replace(/[.,]+$/, "").replaceAll(miles, "").replace(decimal, ".")));
  return [...new Set(leidos)].filter((n) => Number.isFinite(n));
}

/**
 * Última revisión antes de mostrar un texto escrito por un modelo. Cada precio y cada porcentaje tiene que
 * salir de los datos que se le entregaron; si inventó uno, el texto completo se descarta.
 */
export function revisarRespuesta(texto: string, permitidos: ReadonlySet<number>, pais: Pais): string | null {
  const t = plano(texto);
  if (!texto.trim() || texto.length > 1200) return "largo";
  if (COMPROMISO.test(t)) return "compromiso";
  if (FUGA.test(t)) return "fuga";
  if (ENLACE.test(texto) || traeDatosPersonales(texto)) return "enlace";
  if (ILEGAL.some((r) => r.test(t))) return "ilegal";
  const lista = [...permitidos];
  if (montos(texto, pais).some((m) => !lista.some((p) => Math.abs(p - m) < 0.51))) return "precio inventado";
  for (const m of texto.matchAll(/(\d+(?:[.,]\d+)?)\s?(?:%|por ciento)/g)) if (!lista.some((p) => Math.abs(p - Number(m[1].replace(",", "."))) < 1)) return "porcentaje inventado";
  return null;
}
