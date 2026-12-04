/**
 * MENÚ LATERAL: DESPLEGADO O PLEGADO EN BARRA DE ICONOS (tanda 30, T3; 2026-12-03).
 *
 * Lógica pura de `src/components/admin/Nav/` (con pruebas): la preferencia de cada usuario, cuándo
 * el menú es un cajón (móvil y tableta) y los datos de la tarjeta del usuario.
 */

/** Clave de la preferencia del usuario en `payload-preferences`, como `pq-menu-orden` y `pq-tema`. */
export const CLAVE_MENU_PLEGADO = "pq-menu-plegado";

/**
 * Hasta este ancho el menú es un CAJÓN deslizante con fondo (móvil y tableta); por encima, una
 * columna fija, desplegada o plegada. 1024 es el `mid-break` de Payload.
 */
export const ANCHO_CAJON_MAX = 1024;
export const CONSULTA_CAJON = `(max-width: ${ANCHO_CAJON_MAX}px)`;

/** Ancho de la barra plegada, en px (iconos de 20 px con su relleno). */
export const ANCHO_PLEGADO = 64;

/** Lee la preferencia guardada sin fiarse de su forma. Sin preferencia: desplegado. */
export function leerPlegado(valor: unknown): boolean {
  if (typeof valor === "boolean") return valor;
  if (valor && typeof valor === "object" && "plegado" in valor) {
    return (valor as { plegado?: unknown }).plegado === true;
  }
  return false;
}

/** Iniciales del avatar: dos letras del nombre de la cuenta o, sin nombre, del correo. */
export function iniciales(nombre: string | null | undefined, correo: string | null | undefined) {
  const base = (nombre ?? "").trim() || (correo ?? "").split("@")[0] || "";
  const partes = base
    .split(/[\s._-]+/)
    .map((p) => p.replace(/[^\p{L}\p{N}]/gu, ""))
    .filter(Boolean);
  if (partes.length >= 2) return (partes[0]![0]! + partes[1]![0]!).toUpperCase();
  const una = partes[0] ?? "";
  return (una.slice(0, 2) || "?").toUpperCase();
}

/** Nombre que se enseña en la tarjeta: el de la cuenta o la parte del correo antes de la arroba. */
export function nombreVisible(
  nombre: string | null | undefined,
  correo: string | null | undefined,
) {
  const n = (nombre ?? "").trim();
  if (n) return n;
  const local = (correo ?? "").split("@")[0] ?? "";
  return local || "Mi cuenta";
}

/** Etiqueta del rol para la tarjeta. */
export function etiquetaRol(rol: unknown): string {
  if (rol === "administrador") return "Administrador";
  if (rol === "editor") return "Editor";
  return "Usuario";
}

/**
 * Dónde se pinta el globo con el nombre de una entrada de la barra plegada: a la derecha del
 * icono, centrado en vertical y sin salirse de la ventana por arriba ni por abajo.
 */
export function posicionGlobo(
  icono: { top: number; bottom: number; right: number },
  altoGlobo: number,
  altoVentana: number,
  separacion = 8,
) {
  const centro = (icono.top + icono.bottom) / 2;
  const top = Math.min(
    Math.max(4, centro - altoGlobo / 2),
    Math.max(4, altoVentana - altoGlobo - 4),
  );
  return { top: Math.round(top), left: Math.round(icono.right + separacion) };
}
