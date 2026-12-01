/**
 * PÁGINAS DE PRUEBA DEL MODO «CÓDIGO» Y DEL BLOQUE «HTML» (tanda 27, tarea 4), SOLO EN EL PREVIEW.
 *
 *   npm run preview:ejecutar -- payload run scripts/paginas/paginas-codigo-prueba.ts crear|retirar
 *
 * - `crear`: dos páginas PUBLICADAS en el preview, con «PRUEBA T4 —» en el título:
 *   `prueba-t4-codigo` (modo Código: la landing de campaña de la guía, con formulario, vídeo y
 *   WhatsApp) y `prueba-t4-bloque-html` (modo Bloques con dos bloques «HTML»: la rejilla de tres
 *   tarjetas y la tabla). Pasan por el gancho de limpieza como cualquier guardado.
 * - `retirar`: las borra (con sus versiones) y comprueba que no queda ninguna.
 */
import { veredictoEntornoPreview } from "../../src/lib/preview/entornoPreview";
import {
  CSS_LANDING,
  CSS_TARJETAS,
  IMAGEN_EJEMPLO,
  LANDING_CAMPANA,
  REJILLA_TARJETAS,
  TABLA,
} from "../../src/lib/html/fragmentos";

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

const SLUGS = ["prueba-t4-codigo", "prueba-t4-bloque-html"] as const;
const MARCA = "PRUEBA T4 —";

const buscar = async () =>
  (
    await payload.find({
      collection: "paginas",
      where: { slug: { in: [...SLUGS] } },
      draft: true,
      depth: 0,
      limit: 10,
    })
  ).docs;

if (modo === "crear") {
  if ((await buscar()).length) throw new Error("Ya existen; `retirar` primero.");
  // Una foto real del preview para la rejilla, en lugar de la de ejemplo (que no existe).
  const foto = (
    await payload.find({
      collection: "media",
      where: { mimeType: { in: ["image/webp", "image/jpeg"] } },
      depth: 0,
      limit: 1,
      sort: "-createdAt",
    })
  ).docs[0];
  const rejilla = foto?.url ? REJILLA_TARJETAS.replace(IMAGEN_EJEMPLO, foto.url) : REJILLA_TARJETAS;

  const codigo = await payload.create({
    collection: "paginas",
    data: {
      titulo: `${MARCA} Jornada de puertas abiertas (modo Código)`,
      slug: SLUGS[0],
      construccion: "codigo",
      codigo: { mostrarTitulo: false, html: LANDING_CAMPANA, css: CSS_LANDING },
      _status: "published",
    },
  });
  const bloques = await payload.create({
    collection: "paginas",
    data: {
      titulo: `${MARCA} Página con bloques «HTML»`,
      slug: SLUGS[1],
      bloques: [
        { blockType: "codigoHtml", html: rejilla, css: CSS_TARJETAS },
        { blockType: "codigoHtml", html: TABLA, css: "" },
      ],
      _status: "published",
    },
  });
  for (const p of [codigo, bloques]) {
    const avisos = [
      p.codigo?.avisos,
      ...(p.bloques ?? []).map((b) => ("avisos" in b ? b.avisos : null)),
    ].filter(Boolean);
    console.log(
      `✓ /${p.slug}/ (id ${p.id}, ${p._status})${avisos.length ? ` · avisos: ${avisos.join(" | ")}` : " · sin avisos"}`,
    );
  }
} else {
  for (const d of await buscar())
    await payload.delete({ collection: "paginas", id: d.id, overrideAccess: true });
  const quedan = (await buscar()).length;
  console.log(`${quedan === 0 ? "✓" : "✗"} quedan ${quedan} páginas de prueba`);
  if (quedan) throw new Error("Quedan páginas de prueba");
}
