/**
 * PERMISOS DE CÓDIGO Y JAVASCRIPT DE UNA CUENTA DE EDITOR, SOLO EN EL PREVIEW (tanda 28, tarea 2;
 * autorizado por JP el 2026-12-02 para que C pruebe los widgets. NUNCA en el sitio publicado).
 *
 *   npm run preview:ejecutar -- payload run scripts/preview/permisos-editor.ts listar
 *   npm run preview:ejecutar -- payload run scripts/preview/permisos-editor.ts dar <id>
 *   npm run preview:ejecutar -- payload run scripts/preview/permisos-editor.ts quitar <id>
 *
 * - `listar`: los usuarios del preview con su id, rol y los dos permisos. SIN correos ni nombres
 *   (datos personales): el id de la cuenta lo da quien la usa (en el panel, «Cuenta» → la URL).
 * - `dar <id>` / `quitar <id>`: marca o desmarca «Puede usar código» y «Puede usar JavaScript» en
 *   ESA cuenta, que tiene que ser de rol editor, y lo comprueba leyendo la base después (§10.15).
 *
 * Se niega fuera del preview (`veredictoEntornoPreview`, antes de cargar Payload).
 */
import { veredictoEntornoPreview } from "../../src/lib/preview/entornoPreview";

const modo = process.argv.find((a) => a === "listar" || a === "dar" || a === "quitar");
if (!modo) throw new Error("Uso: listar | dar <id> | quitar <id>");
if (process.env.ENTORNO_PREVIEW !== "1") {
  throw new Error("Solo con npm run preview:ejecutar (entorno del preview).");
}
const v = veredictoEntornoPreview({
  DATABASE_URI: process.env.DATABASE_URI,
  BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN,
  VERCEL_AUTOMATION_BYPASS_SECRET: process.env.VERCEL_AUTOMATION_BYPASS_SECRET,
});
if (!v.valido) throw new Error(`No es el preview: ${v.motivo}`);

process.env.PAYLOAD_DISABLE_PUSH = "true";
process.env.PAYLOAD_SIN_GENERAR_TIPOS = "true";
const { default: config } = await import("../../src/payload.config");
const { getPayload } = await import("payload");
const payload = await getPayload({ config });

if (modo === "listar") {
  const { docs } = await payload.find({ collection: "users", depth: 0, limit: 100, sort: "id" });
  for (const u of docs)
    console.log(
      `id ${u.id} · ${u.rol} · código: ${u.puedeUsarCodigo ? "sí" : "no"} · JavaScript: ${u.puedeUsarJavascript ? "sí" : "no"}`,
    );
} else {
  const id = Number(process.argv[process.argv.indexOf(modo) + 1]);
  if (!Number.isInteger(id) || id <= 0) throw new Error(`Uso: ${modo} <id>`);
  const antes = await payload.findByID({ collection: "users", id, depth: 0 });
  if (antes.rol !== "editor") throw new Error(`La cuenta ${id} no es de rol editor: no se toca.`);
  const valor = modo === "dar";
  await payload.update({
    collection: "users",
    id,
    data: { puedeUsarCodigo: valor, puedeUsarJavascript: valor },
  });
  const despues = await payload.findByID({ collection: "users", id, depth: 0 });
  if (despues.puedeUsarCodigo !== valor || despues.puedeUsarJavascript !== valor)
    throw new Error(`La base no refleja el cambio en la cuenta ${id}.`);
  console.log(
    `✓ cuenta ${id} (editor): «Puede usar código» y «Puede usar JavaScript» → ${valor ? "sí" : "no"}`,
  );
}
