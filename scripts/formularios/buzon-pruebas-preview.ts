/**
 * BUZÓN DE PRUEBAS EN EL PREVIEW (2026-11-26), para comprobar los avisos de los formularios sin
 * entrar al panel:
 *
 *   npm run preview:ejecutar -- payload run scripts/formularios/buzon-pruebas-preview.ts <modo> [correo]
 *
 * Modos:
 * - `ver`: imprime el buzón de pruebas guardado y si el preview tiene SMTP en el panel (solo
 *   «sí/no» y el servidor; nunca el usuario ni la contraseña).
 * - `poner <correo>`: guarda el buzón de pruebas en la base del preview.
 * - `quitar`: lo vacía.
 * - `borrar-pruebas`: borra de «Solicitudes» las de prueba (nombre que empieza por «QA-» o
 *   «PRUEBA SIN SPAM»).
 *
 * SOLO EN EL PREVIEW: se niega fuera de `preview:ejecutar` o si la base no es la del preview
 * (`veredictoEntornoPreview`). Es un ajuste del global «Correo y formularios», no un dato de
 * visitantes. Guarda solo ese campo (el resto del global no se toca).
 */
import { veredictoEntornoPreview } from "../../src/lib/preview/entornoPreview";

const MODOS = ["ver", "poner", "quitar", "borrar-pruebas"] as const;
type Modo = (typeof MODOS)[number];

const [modo, correo] = process.argv.slice(2) as [Modo | undefined, string | undefined];
if (!modo || !MODOS.includes(modo)) throw new Error(`Modo: ${MODOS.join(" | ")} [correo]`);
if (modo === "poner" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo ?? "")) {
  throw new Error("`poner` necesita un correo válido.");
}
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

if (modo === "borrar-pruebas") {
  const r = await payload.delete({
    collection: "solicitudes",
    where: {
      or: [{ nombre: { like: "QA-" } }, { nombre: { like: "PRUEBA SIN SPAM" } }],
    },
  });
  console.log(`solicitudes de prueba borradas: ${r.docs.length}`);
} else if (modo !== "ver") {
  await payload.updateGlobal({
    slug: "correo-formularios",
    data: { buzonPruebas: modo === "poner" ? correo : null },
    depth: 0,
  });
}

const g = await payload.findGlobal({ slug: "correo-formularios", depth: 0 });
console.log(`buzón de pruebas: ${g.buzonPruebas ? g.buzonPruebas : "(vacío)"}`);
console.log(`SMTP del panel: ${g.smtpPanel?.servidor ? `sí (${g.smtpPanel.servidor})` : "no"}`);
