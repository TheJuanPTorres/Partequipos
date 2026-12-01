/**
 * FILAS «QA- publicar en bloque» EN ARTÍCULOS Y PÁGINAS (2026-11-28), SOLO EN EL PREVIEW, para
 * `npm run panel:revision -- <preview> publicar`.
 *
 *   npm run preview:ejecutar -- payload run scripts/qa/filas-qa-borradores.ts crear|retirar
 *
 * - `crear`: 2 artículos y 2 páginas PUBLICADOS con el título «QA- publicar en bloque 1/2».
 * - `retirar`: los borra (con sus versiones) y comprueba que no queda ninguno.
 */
import { veredictoEntornoPreview } from "../../src/lib/preview/entornoPreview";

const modo = process.argv.find((a) => a === "crear" || a === "retirar");
if (!modo) throw new Error("Uso: crear | retirar");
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

const MARCA = "QA- publicar en bloque";
const COLECCIONES = ["articulos", "paginas"] as const;
const buscar = async (c: (typeof COLECCIONES)[number]) =>
  (
    await payload.find({
      collection: c,
      where: { titulo: { like: MARCA } },
      draft: true,
      depth: 0,
      limit: 20,
    })
  ).docs.filter((d) => String(d.titulo).startsWith(MARCA));

if (modo === "crear") {
  for (const c of COLECCIONES) {
    if ((await buscar(c)).length) throw new Error(`${c}: ya hay filas QA-; \`retirar\` primero.`);
  }
  for (const n of [1, 2]) {
    await payload.create({
      collection: "articulos",
      data: {
        titulo: `${MARCA} ${n}`,
        slug: `qa-publicar-en-bloque-articulo-${n}`,
        fechaPublicacion: new Date().toISOString(),
        _status: "published",
      },
    });
    await payload.create({
      collection: "paginas",
      data: { titulo: `${MARCA} ${n}`, slug: `qa-publicar-en-bloque-${n}`, _status: "published" },
    });
  }
  for (const c of COLECCIONES) {
    const docs = await buscar(c);
    const bien = docs.length === 2 && docs.every((d) => d._status === "published");
    console.log(`${bien ? "✓" : "✗"} ${c}: ${docs.length} filas QA- publicadas`);
    if (!bien) throw new Error(`${c}: no quedaron 2 publicadas`);
  }
} else {
  for (const c of COLECCIONES) {
    for (const d of await buscar(c))
      await payload.delete({ collection: c, id: d.id, overrideAccess: true });
    const quedan = (await buscar(c)).length;
    console.log(`${quedan === 0 ? "✓" : "✗"} ${c}: quedan ${quedan} filas QA-`);
    if (quedan) throw new Error(`${c}: quedan filas QA-`);
  }
}
