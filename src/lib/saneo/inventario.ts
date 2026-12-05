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
  "payload_preferences",
  "payload_locked_documents",
  "payload_migrations",
  "payload_jobs",
  "payload_kv",
];
export const excluida = (tabla: string): boolean =>
  EXCLUIDAS.some((p) => tabla === p || tabla.startsWith(`${p}_`) || tabla.startsWith(`_${p}_`));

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
