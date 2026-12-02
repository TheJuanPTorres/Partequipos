/**
 * «ANTERIOR / SIGUIENTE» de la vista rápida (tanda 28 t1): las filas de la lista que se está
 * viendo, en el orden en que salen (con su filtro y su orden). Lógica pura sobre lo leído del DOM.
 */
export type FilaDeLista = { coleccion: string; id: string; nombre: string };

/** Sin repetidos (una fila puede pintar dos miniaturas) y solo de la misma colección. */
export function filasUnicas<T extends FilaDeLista>(filas: T[], coleccion: string): T[] {
  const vistas = new Set<string>();
  return filas.filter((f) => {
    if (f.coleccion !== coleccion || !f.id || vistas.has(f.id)) return false;
    vistas.add(f.id);
    return true;
  });
}

/** La fila anterior y la siguiente a `id`; `null` en los extremos o si `id` no está en la lista. */
export function vecinasDe<T extends FilaDeLista>(
  filas: T[],
  id: string,
): { anterior: T | null; siguiente: T | null; posicion: number; total: number } {
  const i = filas.findIndex((f) => f.id === id);
  return {
    anterior: i > 0 ? (filas[i - 1] ?? null) : null,
    siguiente: i >= 0 && i < filas.length - 1 ? (filas[i + 1] ?? null) : null,
    posicion: i + 1,
    total: filas.length,
  };
}

/** Paso de una foto a otra, sin salirse: en los extremos se queda. */
export function moverFoto(actual: number, paso: -1 | 1, total: number): number {
  if (total <= 0) return 0;
  return Math.min(total - 1, Math.max(0, actual + paso));
}

/** Atributo de los botones de miniatura: con él la ventana encuentra las demás filas. */
export const MARCA_BOTON = "data-vista-rapida";
