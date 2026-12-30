/** Correcciones hechas a mano después de revisar los cruces automáticos. */
export type Ajuste = {
  /** Productos que no deben entrar (se prueba contra el nombre en cada tienda). */
  fuera?: RegExp[];
  /** Pares "producto => candidato" que el cruce por nombre no debe unir. */
  noUnir?: RegExp[];
  /** Cambios al nombre que se muestra: errores de tipeo del catálogo y sobras del formato. */
  textos?: [RegExp, string][];
};

export const AJUSTES: Record<string, Ajuste> = {
  cl: {
    noUnir: [
      /Espirales Lucchetti Proslow => /,
      /Margarina Sure[nñ]a .*=> .*con Mantequilla/i,
      /Huevos Cintazul Extra Blancos .*=> .*Extra Grande/i,
      /Servilletas Abolengo .*=> .*C[oó]ctel/i,
      /Ladysoft .*Malla .*=> /i,
    ],
    textos: [
      [/^Cereal Sabor Chocolate (\d+ g) Milo$/, "Cereal Milo Sabor Chocolate $1"],
      [/^Bebida (Original Limón|Frutal Original|Original) Botella 3 L (\S+)$/, "Bebida $2 3 L"],
      [/^Galleta Mini Tritón Vainilla Bolsa 40 g McKay$/, "Galletas McKay Tritón Mini Vainilla 40 g"],
      [/^Pollo Pechuga Deshuesada (Envasada|Congelada) (\d+ g) Super Pollo$/, "Pechuga de Pollo Deshuesada Super Pollo $1 $2"],
      [/^Desinfectante en Aerosol Original Lata 990 ml Lysoform$/, "Desinfectante Lysoform Original en Aerosol 2 un. 495 ml"],
      [/^Manjar Tradicional Bolsa 1 kg Colun$/, "Manjar Colun Tradicional Bolsa 1 kg"],
      [/^(Atún Lomitos en \S+) 91 g drenado, 140 g neto$/, "$1 Cuisine & Co 91 g drenado"],
      [/^(Duraznos Aconcagua en Mitades) 340 g drenado, 590 g neto$/, "$1 340 g drenado"],
      [/^Bebida Pap /, "Bebida Pap "],
      [/ Aroma 1 L Rinde 4 L$/, " Concentrado 1 L"],
    ],
  },
  ar: {
    textos: [
      [/ N\d+ /, " "],
      [/ 4flex/, ""],
      [/Clásica Hellmann's sin /i, "clásica Hellmann's "],
      [/^La Paulina manteca calidad extra/, "Manteca La Paulina calidad extra"],
      [/Mulitiuso/, "Multiuso"],
      [/ Livana /, " Liviana "],
      [/^Galletitas Oreo Mini rellenas con crema sabor original/, "Galletitas Oreo Mini Original"],
      [/ Balance 5 Sobres$/, " 5 sobres"],
    ],
  },
  pe: {
    textos: [
      [/ Doble Hoja Paquete 1 un\.$/, ""],
      [/^Ricocan Paté/, "Paté Ricocan"],
      [/ Paquete (\d)/i, " $1"],
      [/^Sillau /, "Sillao "],
    ],
  },
  co: {
    textos: [
      [/ Pague 10 Lleve 12 Sobres 90 g$/, " 12 sobres 90 g"],
      [/ gratis más contenido/, ""],
      [/, Vainil$/, " Vainilla"],
      [/ Oferta$/, ""],
      [/ c-u$/, ""],
      [/\+ grt 4Velas flot$/, ""],
      [/^Coca-Cola Gaseosa/, "Gaseosa Coca-Cola"],
      [/^Raid insecticida/, "Insecticida Raid"],
      [/^Milo Nuggets trozos con malta cubiertos sabor chocolate/, "Milo Nuggets con chocolate"],
      [/ 2 Rollos 135H$/, " 2 rollos"],
      [/ Milag\. 50FPS/, " FPS 50"],
    ],
  },
  cr: {
    fuera: [/2838 L/, /Maxi Malta/i],
    textos: [
      [/mantantiaL/, "manantial"],
      [/enrriquecida/, "enriquecida"],
      [/^Pastillae/, "Pastilla"],
      [/ todos los tamaños con pollo y carne/, " pollo y carne"],
      [/^Cafe 1820 Molido/, "Café 1820 Molido"],
      [/ por agua añadida/, ""],
    ],
  },
};
