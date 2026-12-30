/**
 * Frutas, verduras y pan: no tienen código de barras común, así que se comparan por
 * producto y formato exactos (1 kg contra 1 kg, 1 unidad contra 1 unidad).
 */
export type Fresco = {
  nombre: string;
  q: string;
  /** Gramos que cubre el precio, o unidades si `porUnidad`. */
  cantidad: number;
  porUnidad?: boolean;
  debe: RegExp;
  no?: RegExp;
  /** Formatos que cuentan como la misma compra. */
  formato: RegExp;
};

const NO = /org[aá]nic|exportaci[oó]n|premium|extra malla|envasad|picad|jugo|baby|cherry|cocktail|congel|deshid|pelad|cubos|juliana|sin gluten|integral|precocid|semillas|especial|delgada|sin sal|linaza/i;
const KILO = /granel|\bkg\s*$/i;
const kilo = (nombre: string, q: string, debe: RegExp, no?: RegExp): Fresco => ({ nombre: `${nombre}, 1 kg`, q, cantidad: 1000, debe, no, formato: new RegExp(`${KILO.source}|(?:malla|bolsa)\\s+1\\s*kg`, "i") });

export const FRESCOS: Record<string, { no: RegExp; lista: Fresco[] }> = {
  cl: {
    no: NO,
    lista: [
      kilo("Palta Hass", "palta hass", /^palta hass/i),
      kilo("Tomate larga vida", "tomate larga vida", /^tomate(?! cherry)/i, /triple|racimo|limachino|rosado|roma/i),
      kilo("Plátano", "platano", /^pl[aá]tano/i, /barragan|liofil|frito|chips/i),
      kilo("Cebolla", "cebolla", /^cebolla/i, /morada|blanca|escabech|tubular|crujiente|polvo/i),
      kilo("Zanahoria", "zanahoria", /^zanahoria/i, /morada|tubular/i),
      kilo("Limón", "limon", /^lim[oó]n/i, /sutil|soda|bebida/i),
      kilo("Manzana Fuji", "manzana", /^manzana fuji/i),
      kilo("Naranja", "naranja", /^naranja/i),
      kilo("Marraqueta", "marraqueta", /marraqueta/i, /wholegrain|tottus/i),
      kilo("Hallulla", "hallulla", /hallulla/i, /tottus|arroz/i),
      kilo("Kiwi", "kiwi", /^kiwi/i, /gold|dorado/i),
      kilo("Durazno", "durazno granel", /^durazno/i, /conserva|mitades|cubitos|donut/i),
      kilo("Uva verde", "uva granel", /^uva (verde|blanca)/i),
      kilo("Frutilla", "frutilla granel", /^frutilla/i),
      { nombre: "Papa, malla 2 kg", q: "papa malla", cantidad: 2000, debe: /^papa/i, no: /souf|ox|prefrit/i, formato: /malla 2\s*kg/i },
      { nombre: "Lechuga costina, 1 unidad", q: "lechuga", cantidad: 1, porUnidad: true, debe: /^lechuga costina/i, no: /coraz|hidrop/i, formato: /1 un|\bun\b/i },
      { nombre: "Pimentón rojo, 1 unidad", q: "pimenton", cantidad: 1, porUnidad: true, debe: /^piment[oó]n rojo/i, no: /asado|polvo|molido/i, formato: /1 un|\bun\b/i },
      { nombre: "Zapallo italiano, 1 unidad", q: "zapallo italiano", cantidad: 1, porUnidad: true, debe: /^zapallo italiano/i, formato: /1 un|\bun\b/i },
      { nombre: "Pepino ensalada, 1 unidad", q: "pepino", cantidad: 1, porUnidad: true, debe: /^pepino/i, no: /dill|vinagre|dulce|agridulce/i, formato: /1 un|\bun\b/i },
      { nombre: "Brócoli, 1 unidad", q: "brocoli", cantidad: 1, porUnidad: true, debe: /^br[oó]coli/i, formato: /1 un|\bun\b/i },
    ],
  },
};
