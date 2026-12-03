/**
 * TEMA DEL PANEL (tanda 29 t5, 2026-12-03). Cuatro opciones, que cada usuario elige en su cuenta:
 *
 * | Opción          | Qué pinta                                                          |
 * | --------------- | ------------------------------------------------------------------ |
 * | `hora` (defecto) | Claro de 6:00 a 17:59 y oscuro el resto, en HORA DE BOGOTÁ         |
 * | `claro`         | Siempre claro                                                      |
 * | `oscuro`        | Siempre oscuro                                                     |
 * | `auto`          | El del sistema operativo (`prefers-color-scheme`), también en vivo |
 *
 * La elección se guarda en las preferencias de Payload del usuario (`CLAVE_TEMA`), así que le sigue
 * en cualquier equipo. El tema se aplica con el `setTheme` de Payload, que es lo que leen sus
 * componentes (Monaco pasa a `vs-dark` con él) y lo que guarda su cookie para la carga siguiente.
 *
 * Hora de Bogotá aunque el equipo esté en otra zona: Colombia no cambia de hora (UTC−5 todo el año).
 */
export const CLAVE_TEMA = "pq-tema";

export const OPCIONES_TEMA = [
  { valor: "hora", etiqueta: "Según la hora (claro de 6:00 a 18:00, hora de Bogotá)" },
  { valor: "claro", etiqueta: "Claro" },
  { valor: "oscuro", etiqueta: "Oscuro" },
  { valor: "auto", etiqueta: "Automático (el del sistema)" },
] as const;

export type PreferenciaTema = (typeof OPCIONES_TEMA)[number]["valor"];

export const TEMA_POR_DEFECTO: PreferenciaTema = "hora";

export const HORA_CLARO_DESDE = 6;
export const HORA_CLARO_HASTA = 18;

export function leerPreferenciaTema(valor: unknown): PreferenciaTema {
  const v =
    valor && typeof valor === "object" && "valor" in valor
      ? (valor as { valor: unknown }).valor
      : valor;
  return OPCIONES_TEMA.some((o) => o.valor === v) ? (v as PreferenciaTema) : TEMA_POR_DEFECTO;
}

/** La hora (0–23) en Bogotá de un instante. */
export function horaEnBogota(fecha: Date): number {
  const h = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Bogota",
    hour: "numeric",
    hourCycle: "h23",
  }).format(fecha);
  return Number(h) % 24;
}

export function temaSegunHora(fecha: Date): "light" | "dark" {
  const h = horaEnBogota(fecha);
  return h >= HORA_CLARO_DESDE && h < HORA_CLARO_HASTA ? "light" : "dark";
}

/** Lo que se le pasa a `setTheme` de Payload: `auto` lo resuelve Payload con el sistema. */
export function temaParaPayload(
  preferencia: PreferenciaTema,
  fecha: Date,
): "light" | "dark" | "auto" {
  if (preferencia === "claro") return "light";
  if (preferencia === "oscuro") return "dark";
  if (preferencia === "auto") return "auto";
  return temaSegunHora(fecha);
}
