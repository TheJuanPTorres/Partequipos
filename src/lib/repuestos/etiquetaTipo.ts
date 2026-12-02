/**
 * Etiqueta de un tipo de equipo en el panel: «Miniexcavadora · Bobcat».
 *
 * EL PROBLEMA. Hay un tipo con el mismo nombre por marca (cuatro «Miniexcavadora»),
 * y el selector «Tipo de equipo» de los modelos pinta solo el nombre: un editor no
 * puede distinguirlos. Payload pide al servidor SOLO el campo `useAsTitle` y busca
 * solo en él, así que la marca tiene que estar DENTRO de ese campo: `etiqueta`,
 * guardado y mantenido por ganchos (`etiquetaDelTipo` y `etiquetasDeLosTipos`).
 *
 * Solo la ve el panel: el sitio público sigue leyendo `nombre`.
 */
export const SEPARADOR_ETIQUETA = " · ";

/** «<tipo> · <marca>»; sin marca conocida, el nombre solo (nunca vacío si hay nombre). */
export function componerEtiqueta(nombre: unknown, marca: unknown): string | null {
  const n = typeof nombre === "string" ? nombre.trim() : "";
  if (!n) return null;
  const m = typeof marca === "string" ? marca.trim() : "";
  return m ? `${n}${SEPARADOR_ETIQUETA}${m}` : n;
}
