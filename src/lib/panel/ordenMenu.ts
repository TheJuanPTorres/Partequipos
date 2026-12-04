/**
 * ORDEN DEL MENÚ LATERAL DE CADA USUARIO (tanda 29 t4, 2026-12-03).
 *
 * El orden por defecto es el de `menu.ts` (grupos lógicos). Cada usuario puede cambiarlo
 * arrastrando o con «Subir»/«Bajar», y se guarda en SUS preferencias de Payload
 * (`payload-preferences`, clave `CLAVE_ORDEN_MENU`), como el plegado de los grupos. «Restaurar
 * orden» la vacía.
 *
 * La preferencia guarda NOMBRES de grupo y CLAVES de entrada, no posiciones: un grupo o una entrada
 * nuevos (o que el rol del usuario no veía) no se pierden; salen en su sitio por defecto, detrás de
 * los ya ordenados. Lo que la preferencia nombra y ya no existe se ignora.
 */
export const CLAVE_ORDEN_MENU = "pq-menu-orden";

export type OrdenMenu = {
  grupos?: string[];
  entradas?: Record<string, string[]>;
};

type GrupoOrdenable = { nombre: string; entradas: { clave: string }[] };

/** Lee la preferencia guardada sin fiarse de su forma: lo que no sea una lista de textos se ignora. */
export function leerOrdenMenu(valor: unknown): OrdenMenu | null {
  if (!valor || typeof valor !== "object") return null;
  const v = valor as Record<string, unknown>;
  const textos = (x: unknown): string[] | undefined =>
    Array.isArray(x) && x.every((y) => typeof y === "string") ? (x as string[]) : undefined;
  const grupos = textos(v.grupos);
  const entradas: Record<string, string[]> = {};
  if (v.entradas && typeof v.entradas === "object") {
    for (const [grupo, lista] of Object.entries(v.entradas as Record<string, unknown>)) {
      const t = textos(lista);
      if (t) entradas[grupo] = t;
    }
  }
  if (!grupos && Object.keys(entradas).length === 0) return null;
  return { ...(grupos ? { grupos } : {}), entradas };
}

/** Ordena `lista` según `orden` (por `clave`); lo que `orden` no nombra va detrás, en su orden. */
function segun<T>(lista: T[], orden: string[] | undefined, clave: (t: T) => string): T[] {
  if (!orden?.length) return lista;
  const pos = new Map(orden.map((c, i) => [c, i]));
  return lista
    .map((elemento, i) => ({ elemento, i, p: pos.get(clave(elemento)) }))
    .sort((a, b) => {
      if (a.p !== undefined && b.p !== undefined) return a.p - b.p;
      if (a.p !== undefined) return -1;
      if (b.p !== undefined) return 1;
      return a.i - b.i;
    })
    .map(({ elemento }) => elemento);
}

/** Aplica el orden del usuario al menú por defecto. Sin orden, el menú tal cual. */
export function aplicarOrdenMenu<G extends GrupoOrdenable>(
  grupos: G[],
  orden: OrdenMenu | null,
): G[] {
  if (!orden) return grupos;
  return segun(grupos, orden.grupos, (g) => g.nombre).map((g) => ({
    ...g,
    entradas: segun(g.entradas, orden.entradas?.[g.nombre], (e) => e.clave),
  }));
}

/** El orden que se guarda: el del menú tal como se ve. */
export function ordenDe(grupos: GrupoOrdenable[]): OrdenMenu {
  return {
    grupos: grupos.map((g) => g.nombre),
    entradas: Object.fromEntries(grupos.map((g) => [g.nombre, g.entradas.map((e) => e.clave)])),
  };
}

/** Mueve el elemento `desde` a la posición `hasta` (copia; fuera de rango, igual). */
export function mover<T>(lista: T[], desde: number, hasta: number): T[] {
  if (desde === hasta || desde < 0 || hasta < 0 || desde >= lista.length || hasta >= lista.length)
    return lista;
  const copia = [...lista];
  const [elemento] = copia.splice(desde, 1);
  copia.splice(hasta, 0, elemento as T);
  return copia;
}

/** ¿El menú está en el orden por defecto? (para no ofrecer «Restaurar» sin nada que restaurar). */
export function esOrdenPorDefecto(porDefecto: GrupoOrdenable[], actual: GrupoOrdenable[]): boolean {
  return JSON.stringify(ordenDe(porDefecto)) === JSON.stringify(ordenDe(actual));
}
