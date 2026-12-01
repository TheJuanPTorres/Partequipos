/**
 * REGISTRO DE ACTIVIDAD DEL PANEL (2026-11-28, plan aprobado por dirección): quién cambió qué y
 * cuándo, para el Administrador. Este módulo es la parte PURA (sin Payload): qué acción fue, qué
 * campos cambiaron y qué se guarda. Los ganchos que escriben están en `ganchos.ts`.
 *
 * Reglas del plan:
 * - Se guardan los NOMBRES (las etiquetas) de los campos que cambiaron, NUNCA sus valores: así no
 *   entra ningún dato personal, ni de los formularios ni de nadie.
 * - Sin sesión (importadores y scripts) no se registra nada: dejan su propio manifiesto.
 * - Solicitudes y Respuestas de formularios: solo QUIÉN borró y el id, sin título ni campos.
 * - Sin IP ni navegador.
 */

/**
 * CUÁNTO SE CONSERVA EL REGISTRO, en días. **Decisión de Juan Pablo** (propuesta de dirección del
 * 2026-11-28: 12 meses), que puede cambiar: basta con cambiar este número y desplegar, sin
 * migración. Lo más antiguo lo borra el propio servidor, como mucho una vez al día por instancia
 * (`ganchos.ts`).
 */
export const RETENCION_DIAS = 365;

/**
 * Las acciones. `inicio-sesion` está PREPARADA y no se usa (decisión de dirección, 2026-11-28: los
 * inicios de sesión los decide Juan Pablo). Estar en la lista evita una migración el día que se
 * active: el valor ya cabe en la columna.
 */
export const ACCIONES = [
  { value: "crear", label: "Creó" },
  { value: "editar", label: "Editó" },
  { value: "publicar", label: "Publicó" },
  { value: "despublicar", label: "Despublicó" },
  { value: "borrar", label: "Borró" },
  { value: "inicio-sesion", label: "Inició sesión" },
] as const;

export type Accion = (typeof ACCIONES)[number]["value"];

export const SLUG_REGISTRO = "registro-actividad";

/** Colecciones con datos personales de terceros: solo se registra quién borró y el id. */
export const SOLO_BORRADO: ReadonlySet<string> = new Set(["solicitudes", "respuestas-formularios"]);

/** Colecciones que nunca se registran: el propio registro y lo que escribe el sitio, no el personal. */
export const SIN_REGISTRO: ReadonlySet<string> = new Set([
  SLUG_REGISTRO,
  "busquedas-sin-resultado",
]);

/**
 * Campos que no cuentan como cambio: los pone el servidor solo (fechas, último editor), el estado
 * de publicación (va como acción) y los internos de la cuenta (sesiones, intentos, claves).
 */
const IGNORADOS: ReadonlySet<string> = new Set([
  "id",
  "createdAt",
  "updatedAt",
  "actualizadoPor",
  "_status",
  "sessions",
  "loginAttempts",
  "lockUntil",
  "hash",
  "salt",
  "resetPasswordToken",
  "resetPasswordExpiration",
  "_verified",
  "_verificationToken",
  "apiKey",
  "apiKeyIndex",
]);

type Doc = Record<string, unknown> | null | undefined;

/** Un valor comparable: las relaciones pobladas pasan a su id, así `3` y `{id: 3, …}` son iguales. */
function normalizar(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(normalizar);
  if (valor && typeof valor === "object") {
    const o = valor as Record<string, unknown>;
    // Una relación poblada (tiene id y alguna fecha de Payload): se compara por su id.
    if ("id" in o && ("updatedAt" in o || "createdAt" in o)) return o.id;
    return Object.fromEntries(
      Object.keys(o)
        .sort()
        .map((k) => [k, normalizar(o[k])]),
    );
  }
  return valor === undefined ? null : valor;
}

/** Los campos de primer nivel que cambiaron entre dos versiones, en orden alfabético. */
export function camposCambiados(antes: Doc, despues: Doc): string[] {
  const claves = new Set([...Object.keys(antes ?? {}), ...Object.keys(despues ?? {})]);
  return [...claves]
    .filter((k) => !IGNORADOS.has(k))
    .filter(
      (k) => JSON.stringify(normalizar(antes?.[k])) !== JSON.stringify(normalizar(despues?.[k])),
    )
    .sort();
}

/** La acción de un guardado: crear, o editar / publicar / despublicar según el estado. */
export function accionDeGuardado(operacion: "create" | "update", antes: Doc, despues: Doc): Accion {
  if (operacion === "create") return "crear";
  const era = antes?._status;
  const es = despues?._status;
  if (es === "published" && era !== "published") return "publicar";
  if (era === "published" && es === "draft") return "despublicar";
  return "editar";
}

/** Un usuario con sesión del panel, o null (scripts, visitantes del sitio). */
export function usuarioDelPanel(user: unknown): { id: number | string; rol: string | null } | null {
  if (!user || typeof user !== "object") return null;
  const u = user as { id?: unknown; collection?: unknown; rol?: unknown };
  if (u.collection !== undefined && u.collection !== "users") return null;
  if (typeof u.id !== "number" && typeof u.id !== "string") return null;
  return { id: u.id, rol: typeof u.rol === "string" ? u.rol : null };
}

/** El título legible del documento, recortado; nunca en las colecciones con datos personales. */
export function tituloDe(slug: string, doc: Doc, campoTitulo: string | undefined): string | null {
  if (SOLO_BORRADO.has(slug) || slug === "users" || !doc) return null;
  const valor = campoTitulo ? doc[campoTitulo] : undefined;
  const texto =
    typeof valor === "string" ? valor.trim() : typeof valor === "number" ? String(valor) : "";
  return texto ? texto.slice(0, 120) : null;
}

/** Lo que se guarda en una entrada (sin la fecha, que pone Payload). */
export type Entrada = {
  accion: Accion;
  tipo: "coleccion" | "global";
  coleccion: string;
  documentoId: string | null;
  titulo: string | null;
  campos: string[];
  usuario: number | string;
  rol: string | null;
};

/**
 * La entrada de un guardado o un borrado, o null si no se registra: sin sesión, una colección sin
 * registro, una de datos personales que no se borra, o una edición sin ningún cambio que cuente.
 * `etiquetas` traduce cada campo a su etiqueta del panel («pesoOperativo» → «Peso operativo (t)»).
 */
export function entradaDe({
  tipo,
  slug,
  operacion,
  antes,
  despues,
  user,
  etiquetas,
  campoTitulo,
}: {
  tipo: "coleccion" | "global";
  slug: string;
  operacion: "create" | "update" | "delete";
  antes: Doc;
  despues: Doc;
  user: unknown;
  etiquetas: ReadonlyMap<string, string>;
  campoTitulo?: string;
}): Entrada | null {
  const usuario = usuarioDelPanel(user);
  if (!usuario || SIN_REGISTRO.has(slug)) return null;
  const soloBorrado = SOLO_BORRADO.has(slug);
  if (soloBorrado && operacion !== "delete") return null;
  const id = (operacion === "delete" ? antes : despues)?.id;
  const base = {
    tipo,
    coleccion: slug,
    documentoId: tipo === "global" || id == null ? null : String(id),
    usuario: usuario.id,
    rol: usuario.rol,
  };
  if (operacion === "delete") {
    return { ...base, accion: "borrar", titulo: tituloDe(slug, antes, campoTitulo), campos: [] };
  }
  const accion = accionDeGuardado(operacion, antes, despues);
  const campos =
    operacion === "create" ? [] : camposCambiados(antes, despues).map((c) => etiquetas.get(c) ?? c);
  if (accion === "editar" && campos.length === 0) return null;
  return { ...base, accion, titulo: tituloDe(slug, despues, campoTitulo), campos };
}

/** ¿Toca limpiar lo antiguo? Como mucho una vez cada 24 h por instancia. */
export function tocaLimpiar(ultima: number | null, ahora: number): boolean {
  return ultima === null || ahora - ultima >= 24 * 60 * 60 * 1000;
}

/** La fecha antes de la cual se borra (ISO). */
export function limiteRetencion(ahora: number, dias = RETENCION_DIAS): string {
  return new Date(ahora - dias * 24 * 60 * 60 * 1000).toISOString();
}
