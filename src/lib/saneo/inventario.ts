/**
 * Reglas puras del inventario de saneamiento (`scripts/saneo/inventario-lectura.ts`): qué tablas
 * no se leen y cómo se clasifica una dirección fija. Aquí, y no en el script, para poder probarlas.
 */

/** Tablas que NO se leen: datos personales o internas de Payload. Por prefijo. */
export const EXCLUIDAS = [
  "users",
  "solicitudes",
  "registro_actividad",
  "busquedas_sin_resultado",
  // Destinatarios de los avisos de los formularios: correos de personas de la empresa.
  "correo_formularios",
  "payload_preferences",
  "payload_locked_documents",
  "payload_migrations",
  "payload_jobs",
  "payload_kv",
];
export const excluida = (tabla: string): boolean =>
  EXCLUIDAS.some((p) => tabla === p || tabla.startsWith(`${p}_`) || tabla.startsWith(`_${p}_`));

/**
 * El host de una cadena de conexión, para enseñarlo. Una cadena mal formada NO puede acabar en un
 * mensaje de error: el de `new URL()` lleva la cadena entera, con la contraseña. Aquí el error es
 * propio y no la incluye (ni como `cause`).
 */
export function hostDeLaBase(cadena: string): string {
  let host = "";
  try {
    const u = new URL(cadena);
    if (u.protocol === "postgres:" || u.protocol === "postgresql:") host = u.hostname;
  } catch {
    // Sin relanzar: el error original lleva la cadena.
  }
  if (!host) {
    throw new Error(
      "DATABASE_URI no es una cadena de conexión de Postgres válida (no se muestra). Cópiala otra vez, con «Show password».",
    );
  }
  return host;
}

/** El código de un error de conexión (`28P01`, `ECONNREFUSED`…), y nada más: sin su mensaje. */
export function codigoDeError(error: unknown): string {
  const codigo = (error as { code?: unknown } | null)?.code;
  return typeof codigo === "string" && /^[A-Za-z0-9_]{1,24}$/.test(codigo) ? codigo : "desconocido";
}

/** Quita de un texto cualquier cadena de conexión y la contraseña que lleve. */
export function sinCadena(texto: string, cadena: string): string {
  let t = texto.split(cadena).join("[cadena de conexión]");
  t = t.replace(/postgres(?:ql)?:\/\/[^\s"'`]+/gi, "[cadena de conexión]");
  return t;
}

/** Lo que interesa de una dirección fija. `null`: no interesa (otro sitio por https). */
export function claseDeDireccion(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase();
  if (/wp-content|wp-json|wp-includes|wp-admin/.test(u.pathname)) return "wordpress";
  if (host === "partequipos.vercel.app") return "dominio-publicado";
  if (host.endsWith(".vercel.app")) return "vista-previa";
  if (host === "tienda.partequipos.com") return "tienda";
  if (host === "partequipos.com" || host.endsWith(".partequipos.com")) return "dominio-viejo";
  if (host === "localhost" || host.startsWith("127.")) return "localhost";
  if (u.protocol === "http:") return "http";
  return null;
}
