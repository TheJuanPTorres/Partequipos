/**
 * El NOMBRE CORTO para el texto accesible del botón de tienda (tanda 27): sin «para maquinaria
 * pesada» («Filtración para maquinaria pesada» → «Filtración»). Puro.
 */
export function nombreCortoTienda(nombre: string | undefined): string {
  const corto = (nombre ?? "")
    .replace(/\s+para\s+maquinaria\s+pesada\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return corto || "el producto";
}
