/**
 * MENÚ LATERAL: DESPLEGADO O PLEGADO EN BARRA DE ICONOS (tanda 30, T3; 2026-12-03).
 *
 * Lógica pura de `src/components/admin/Nav/` (con pruebas): la preferencia de cada usuario, cuándo
 * el menú es un cajón (móvil y tableta) y los datos de la tarjeta del usuario.
 */

/** Clave de la preferencia del usuario en `payload-preferences`, como `pq-menu-orden` y `pq-tema`. */
export const CLAVE_MENU_PLEGADO = "pq-menu-plegado";

/** Grupo abierto del menú (acordeón: uno a la vez), por usuario. */
export const CLAVE_MENU_GRUPO = "pq-menu-grupo";

/**
 * Por debajo de 1024 px el menú es un CAJÓN deslizante con fondo (móvil y tableta). De 1024 a
 * 1279 px es una columna que EMPIEZA PLEGADA en cada carga (desplegarla ahí la pone encima del
 * contenido y no se guarda). Desde 1280 px, plegada o desplegada según la preferencia.
 */
export const ANCHO_CAJON_MAX = 1023;
export const CONSULTA_CAJON = `(max-width: ${ANCHO_CAJON_MAX}px)`;
export const ANCHO_ESTRECHO_MAX = 1279;
export const CONSULTA_ESTRECHA = `(min-width: ${ANCHO_CAJON_MAX + 1}px) and (max-width: ${ANCHO_ESTRECHO_MAX}px)`;

/** Ancho de la tarjeta plegada, en px (iconos de 20 px con su relleno). */
export const ANCHO_PLEGADO = 60;

/** Lee la preferencia guardada sin fiarse de su forma. Sin preferencia: desplegado. */
export function leerPlegado(valor: unknown): boolean {
  if (typeof valor === "boolean") return valor;
  if (valor && typeof valor === "object" && "plegado" in valor) {
    return (valor as { plegado?: unknown }).plegado === true;
  }
  return false;
}

/**
 * COPIA DEL PLEGADO EN UNA COOKIE (pasada de C, 2026-12-04). El POST de la preferencia puede
 * llegar al servidor DESPUÉS que la recarga que lo sigue, y la barra volvía con el estado
 * anterior. La cookie se escribe en el acto, antes de cualquier petición; el servidor se queda
 * con lo más reciente entre ella y la preferencia guardada (que sigue al usuario en otros equipos).
 * Valor: `<id del usuario>.<1|0>.<milisegundos>`.
 */
export const COOKIE_MENU_PLEGADO = "pq-menu-plegado";

export function valorCookiePlegado(idUsuario: string | number, plegado: boolean, en: number) {
  return `${idUsuario}.${plegado ? 1 : 0}.${Math.round(en)}`;
}

export function leerCookiePlegado(
  valor: string | undefined,
  idUsuario: string | number,
): { plegado: boolean; en: number } | null {
  const m = /^([^.]+)\.([01])\.(\d+)$/.exec(valor ?? "");
  if (!m || m[1] !== String(idUsuario)) return null;
  return { plegado: m[2] === "1", en: Number(m[3]) };
}

/** Lo más reciente entre la cookie de este navegador y la preferencia guardada. */
export function plegadoMasReciente(
  preferencia: { plegado: boolean; en: number | null },
  cookie: { plegado: boolean; en: number } | null,
): boolean {
  if (!cookie) return preferencia.plegado;
  if (preferencia.en === null || cookie.en >= preferencia.en) return cookie.plegado;
  return preferencia.plegado;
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
  icono: { top: number; bottom: number; right: number; left?: number },
  altoGlobo: number,
  altoVentana: number,
  separacion = 8,
  anchoGlobo = 0,
  anchoVentana = Number.POSITIVE_INFINITY,
) {
  const centro = (icono.top + icono.bottom) / 2;
  const top = Math.min(
    Math.max(4, centro - altoGlobo / 2),
    Math.max(4, altoVentana - altoGlobo - 4),
  );
  let left = icono.right + separacion;
  // Sin sitio a la derecha (el botón de cerrar del cajón, pegado al borde): a la izquierda.
  if (left + anchoGlobo > anchoVentana - 4) {
    left = (icono.left ?? icono.right) - separacion - anchoGlobo;
  }
  left = Math.max(4, Math.min(left, anchoVentana - anchoGlobo - 4));
  return { top: Math.round(top), left: Math.round(left) };
}

/** Lee el grupo abierto guardado. `undefined`: sin preferencia; `null`: todos cerrados. */
export function leerGrupoAbierto(valor: unknown): string | null | undefined {
  if (!valor || typeof valor !== "object" || !("abierto" in valor)) return undefined;
  const a = (valor as { abierto?: unknown }).abierto;
  if (a === null) return null;
  return typeof a === "string" && a ? a : undefined;
}

/** Texto para comparar al buscar: sin tildes, en minúsculas y con los espacios normalizados. */
export function normalizarBusqueda(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Filtra el menú con lo que se escribe en su buscador. Un grupo cuyo nombre coincide sale entero;
 * si no, solo con sus entradas que coinciden; sin ninguna, no sale. Cada palabra tiene que estar
 * (en cualquier orden): «marcas usad» encuentra «Marcas (usadas)».
 */
export function filtrarMenu<
  E extends { label: string },
  G extends { nombre: string; entradas: E[] },
>(grupos: G[], consulta: string): G[] {
  const palabras = normalizarBusqueda(consulta).split(" ").filter(Boolean);
  if (!palabras.length) return grupos;
  const casa = (texto: string) => {
    const t = normalizarBusqueda(texto);
    return palabras.every((p) => t.includes(p));
  };
  return grupos.flatMap((g) => {
    if (casa(g.nombre)) return [g];
    const entradas = g.entradas.filter((e) => casa(e.label) || casa(`${g.nombre} ${e.label}`));
    return entradas.length ? [{ ...g, entradas }] : [];
  });
}

/**
 * A qué elemento pasa el foco con las flechas, Inicio y Fin dentro del menú (`null`: la tecla no
 * es de navegación). Sin dar la vuelta: en el último, ↓ se queda.
 */
export function siguienteFoco(actual: number, total: number, tecla: string): number | null {
  if (total <= 0) return null;
  if (tecla === "Home") return 0;
  if (tecla === "End") return total - 1;
  if (tecla === "ArrowDown") return actual < 0 ? 0 : Math.min(actual + 1, total - 1);
  if (tecla === "ArrowUp") return actual < 0 ? total - 1 : Math.max(actual - 1, 0);
  return null;
}

type Tecla = {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
};

/** Ctrl+B (⌘B en Mac) o «[» solo: plegar y desplegar el menú. */
export function esAtajoPlegar(e: Tecla): boolean {
  if (e.altKey || e.shiftKey) return false;
  const mod = !!(e.ctrlKey || e.metaKey);
  return (mod && e.key.toLowerCase() === "b") || (!mod && e.key === "[");
}

/** Ctrl+K (⌘K en Mac): ir al buscador del menú. */
export function esAtajoBuscar(e: Tecla): boolean {
  return !!(e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k";
}
