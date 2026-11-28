import type { Catalogo, Faceta, FacetaPintada, OpcionConCuenta, Seleccion } from "./tipos";

/** ¿Cumple el registro lo elegido en ESTA faceta? Sin nada elegido, sí. */
export function cumple<T>(
  item: T,
  faceta: Faceta<T>,
  elegidos: readonly string[] | undefined,
): boolean {
  if (!elegidos?.length) return true;
  if (faceta.tipo === "lista") {
    const o = faceta.de(item);
    return o !== null && elegidos.includes(o.valor);
  }
  const n = faceta.de(item);
  // Sin el dato, no entra en ningún tramo: no se puede afirmar que cumpla.
  if (n === null || !Number.isFinite(n)) return false;
  return faceta.tramos.some(
    (t) =>
      elegidos.includes(t.valor) &&
      (t.desde === undefined || n >= t.desde) &&
      (t.hasta === undefined || n < t.hasta),
  );
}

/** Los registros que cumplen todas las facetas (menos `salvo`, si se da). */
export function filtrar<T>(
  items: readonly T[],
  catalogo: Catalogo<T>,
  seleccion: Seleccion,
  salvo?: string,
): T[] {
  const activas = catalogo.facetas.filter(
    (f) => f.clave !== salvo && seleccion.valores[f.clave]?.length,
  );
  return items.filter((item) => activas.every((f) => cumple(item, f, seleccion.valores[f.clave])));
}

/**
 * Las facetas con el recuento de cada opción. Cada faceta cuenta con los
 * demás filtros aplicados pero no con el suyo: así «Hitachi (27)» dice
 * cuántas habría al añadir Hitachi a lo elegido. Se pintan las opciones con
 * algo que contar y las elegidas (aunque se queden en 0, para poder quitarlas).
 * Una faceta sin ninguna opción no se pinta.
 *
 * `mantener` (listados con filtros en vivo): las opciones que el resto de filtros
 * deja en 0 también se devuelven (con `cuenta` 0), para que el panel no cambie de
 * alto al filtrar; solo se omiten las que NINGÚN elemento del listado tiene.
 */
export function facetasConCuenta<T>(
  items: readonly T[],
  catalogo: Catalogo<T>,
  seleccion: Seleccion,
  mantener = false,
): FacetaPintada[] {
  const salida: FacetaPintada[] = [];
  for (const faceta of catalogo.facetas) {
    const elegidos = seleccion.valores[faceta.clave] ?? [];
    const base = filtrar(items, catalogo, seleccion, faceta.clave);
    let opciones: OpcionConCuenta[];
    if (faceta.tipo === "lista") {
      // Etiquetas de TODO el listado: una opción elegida que hoy cuenta 0
      // sigue teniendo su nombre.
      // Si una opción se escribe de varias formas («Bogotá» y «bogota»), gana la más usada y, a
      // igualdad, la mejor escrita (`etiquetaPreferida`), no la primera que aparezca.
      const variantes = new Map<string, Map<string, number>>();
      for (const item of items) {
        const o = faceta.de(item);
        if (!o) continue;
        const porEtiqueta = variantes.get(o.valor) ?? new Map<string, number>();
        porEtiqueta.set(o.etiqueta, (porEtiqueta.get(o.etiqueta) ?? 0) + 1);
        variantes.set(o.valor, porEtiqueta);
      }
      const etiquetas = new Map(
        [...variantes].map(([valor, porEtiqueta]) => [valor, etiquetaPreferida(porEtiqueta)]),
      );
      const cuentas = new Map<string, number>();
      for (const item of base) {
        const o = faceta.de(item);
        if (o) cuentas.set(o.valor, (cuentas.get(o.valor) ?? 0) + 1);
      }
      opciones = [...etiquetas]
        .map(([valor, etiqueta]) => ({
          valor,
          etiqueta,
          cuenta: cuentas.get(valor) ?? 0,
          activa: elegidos.includes(valor),
        }))
        .filter((o) => mantener || o.cuenta > 0 || o.activa);
      // orden-libre: las opciones de un filtro (marcas, años…), no un listado del panel.
      opciones.sort(
        faceta.ordenOpciones === "valor-desc"
          ? (a, b) => b.valor.localeCompare(a.valor, "es", { numeric: true })
          : (a, b) => a.etiqueta.localeCompare(b.etiqueta, "es"),
      );
    } else {
      opciones = faceta.tramos
        .map((t) => ({
          valor: t.valor,
          etiqueta: t.etiqueta,
          cuenta: base.filter((item) => cumple(item, faceta, [t.valor])).length,
          activa: elegidos.includes(t.valor),
        }))
        .filter(
          (o) =>
            o.cuenta > 0 ||
            o.activa ||
            (mantener && items.some((item) => cumple(item, faceta, [o.valor]))),
        );
    }
    if (opciones.length) salida.push({ clave: faceta.clave, etiqueta: faceta.etiqueta, opciones });
  }
  return salida;
}

/** Ordena según lo elegido (sin tocar la lista recibida). */
export function ordenar<T>(items: readonly T[], catalogo: Catalogo<T>, seleccion: Seleccion): T[] {
  const orden = catalogo.ordenes.find((o) => o.valor === seleccion.orden) ?? catalogo.ordenes[0];
  return [...items].sort(orden.comparar);
}

/**
 * Una página de una lista ya filtrada y ordenada. `primeraPagina` (por defecto, `porPagina`) es lo
 * que cabe en la página 1 cuando es distinto (el índice del blog: el destacado y tres filas de tres
 * son 10); la página 2 empieza justo donde acaba la 1, sin repetir ni saltarse ninguno.
 */
export function paginar<T>(
  items: readonly T[],
  pagina: number,
  porPagina: number,
  primeraPagina: number = porPagina,
): { elementos: T[]; total: number; paginas: number } {
  const total = items.length;
  const paginas = total <= primeraPagina ? 1 : 1 + Math.ceil((total - primeraPagina) / porPagina);
  if (pagina <= 1) return { elementos: items.slice(0, primeraPagina), total, paginas };
  const inicio = primeraPagina + (pagina - 2) * porPagina;
  return { elementos: items.slice(inicio, inicio + porPagina), total, paginas };
}

/**
 * Compara dos números que pueden faltar: los que faltan, siempre al final
 * (en los dos sentidos). Para los `comparar` de los adaptadores.
 */
export function compararNumeros(
  a: number | null | undefined,
  b: number | null | undefined,
  sentido: "asc" | "desc",
): number {
  const fa = typeof a !== "number" || !Number.isFinite(a);
  const fb = typeof b !== "number" || !Number.isFinite(b);
  if (fa || fb) return fa === fb ? 0 : fa ? 1 : -1;
  return sentido === "asc" ? a - b : b - a;
}

/**
 * La etiqueta de una opción escrita de varias formas: la más usada; a igualdad, la que lleva más
 * tildes o eñes y después más mayúsculas («Bogotá» antes que «bogota»); y si no, la primera.
 */
export function etiquetaPreferida(porEtiqueta: ReadonlyMap<string, number>): string {
  // Cada tilde o eñe se descompone en NFD en letra + marca: cuántas tiene.
  const especiales = (t: string) => t.normalize("NFD").length - t.normalize("NFC").length;
  const mayusculas = (t: string) => t.replace(/[^\p{Lu}]/gu, "").length;
  let mejor = "";
  let veces = -1;
  for (const [etiqueta, n] of porEtiqueta) {
    const gana =
      n > veces ||
      (n === veces &&
        (especiales(etiqueta) > especiales(mejor) ||
          (especiales(etiqueta) === especiales(mejor) &&
            mayusculas(etiqueta) > mayusculas(mejor))));
    if (gana) {
      mejor = etiqueta;
      veces = n;
    }
  }
  return mejor;
}
