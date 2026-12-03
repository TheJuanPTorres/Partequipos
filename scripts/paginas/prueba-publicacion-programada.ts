/**
 * PRUEBA DE LA PUBLICACIÓN PROGRAMADA (2026-11-28), SOLO EN EL PREVIEW.
 *
 *   npm run preview:ejecutar -- payload run scripts/paginas/prueba-publicacion-programada.ts crear <url-del-preview>
 *   npm run preview:ejecutar -- payload run scripts/paginas/prueba-publicacion-programada.ts retirar
 *
 * - `crear`: una página y un artículo de prueba como BORRADOR. Para cada uno, encola la tarea
 *   `schedulePublish` de Payload como lo hace el panel (`waitUntil` y el usuario que programa).
 *   Comprueba que antes de la hora la cola no lo publica y que después sí: publicado, con versión
 *   nueva y visible para una consulta pública. Después, un «despublicar» programado lo devuelve a
 *   borrador. Y que `GET /api/payload-jobs/run` del preview responde 401 sin el Bearer del cron.
 *   La cola se ejecuta aquí con `payload.jobs.run()`; en Vercel la ejecuta el cron (PR aparte).
 * - `retirar`: borra las dos y comprueba que no quedan ni ellas ni sus trabajos.
 */
import type { Where } from "payload";

import { fetchAlPreview, origenDePreview } from "../../src/lib/preview/derivacion.mjs";
import { veredictoEntornoPreview } from "../../src/lib/preview/entornoPreview";

const modo = process.argv.find((a) => a === "crear" || a === "retirar");
if (!modo) throw new Error("Uso: crear <url-del-preview> | retirar");
if (process.env.ENTORNO_PREVIEW !== "1") {
  throw new Error("Solo con npm run preview:ejecutar (entorno del preview).");
}
const v = veredictoEntornoPreview({
  DATABASE_URI: process.env.DATABASE_URI,
  BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN,
  VERCEL_AUTOMATION_BYPASS_SECRET: process.env.VERCEL_AUTOMATION_BYPASS_SECRET,
});
if (!v.valido) throw new Error(`No es el preview: ${v.motivo}`);
const url = process.argv.find((a) => a.startsWith("https://"));
const origen = url ? origenDePreview(url) : null;
if (modo === "crear" && !origen)
  throw new Error("Falta la URL del preview (https://partequipos-…vercel.app).");

process.env.PAYLOAD_DISABLE_PUSH = "true";
process.env.PAYLOAD_SIN_GENERAR_TIPOS = "true";
const { default: config } = await import("../../src/payload.config");
const { getPayload } = await import("payload");
const payload = await getPayload({ config });

const SLUG_PAGINA = "prueba-programada";
const TITULO_ARTICULO = "Prueba programada B";
const fallos: string[] = [];
const comprobar = (ok: boolean, que: string) => {
  console.log(`${ok ? "✓" : "✗"} ${que}`);
  if (!ok) fallos.push(que);
};
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Coleccion = "paginas" | "articulos";
async function buscar(coleccion: Coleccion) {
  const where: Where =
    coleccion === "paginas"
      ? { slug: { equals: SLUG_PAGINA } }
      : { titulo: { equals: TITULO_ARTICULO } };
  const r = await payload.find({ collection: coleccion, where, draft: true, depth: 0, limit: 5 });
  return r.docs as { id: number; _status?: string }[];
}
async function trabajosDe(coleccion: Coleccion, id: number) {
  // La colección de trabajos no está en los tipos generados de las colecciones propias.
  const r = await payload.db.find({
    collection: "payload-jobs",
    limit: 0,
    where: {
      and: [
        { taskSlug: { equals: "schedulePublish" } },
        { "input.doc.value": { equals: String(id) } },
        { "input.doc.relationTo": { equals: coleccion } },
      ],
    },
  });
  return r.docs;
}

if (modo === "retirar") {
  for (const coleccion of ["paginas", "articulos"] as const) {
    for (const d of await buscar(coleccion)) {
      for (const j of await trabajosDe(coleccion, d.id)) {
        await payload.db.deleteOne({ collection: "payload-jobs", where: { id: { equals: j.id } } });
      }
      await payload.delete({ collection: coleccion, id: d.id, overrideAccess: true });
    }
    comprobar((await buscar(coleccion)).length === 0, `${coleccion}: no queda la de prueba`);
  }
} else {
  const admins = await payload.find({
    collection: "users",
    where: { rol: { equals: "administrador" } },
    limit: 1,
    depth: 0,
  });
  const usuario = admins.docs[0]?.id;
  if (!usuario) throw new Error("No hay administrador en el preview.");
  if ((await buscar("paginas")).length || (await buscar("articulos")).length) {
    throw new Error("Ya hay pruebas de antes: `retirar` primero.");
  }

  const pagina = await payload.create({
    collection: "paginas",
    draft: true,
    data: { titulo: "PRUEBA PROGRAMADA — B", slug: SLUG_PAGINA, _status: "draft" },
  });
  const articulo = await payload.create({
    collection: "articulos",
    draft: true,
    data: { titulo: TITULO_ARTICULO, fechaPublicacion: new Date().toISOString(), _status: "draft" },
  });

  const programar = (coleccion: Coleccion, id: number, type: "publish" | "unpublish", ms: number) =>
    payload.jobs.queue({
      task: "schedulePublish",
      // Payload 3.90: el usuario del trabajo es una relación polimórfica.
      input: {
        type,
        doc: { relationTo: coleccion, value: id },
        user: { relationTo: "users", value: usuario },
      },
      waitUntil: new Date(Date.now() + ms),
    });
  const estado = async (coleccion: Coleccion, id: number) =>
    (
      (await payload.findByID({ collection: coleccion, id, draft: true, depth: 0 })) as {
        _status?: string;
      }
    )._status;
  const versiones = async (coleccion: Coleccion, id: number) =>
    (await payload.countVersions({ collection: coleccion, where: { parent: { equals: id } } }))
      .totalDocs;
  const publica = async (coleccion: Coleccion, id: number) =>
    (
      await payload.count({
        collection: coleccion,
        where: { and: [{ id: { equals: id } }, { _status: { equals: "published" } }] },
      })
    ).totalDocs === 1;

  const docs: [Coleccion, number][] = [
    ["paginas", pagina.id],
    ["articulos", articulo.id],
  ];
  const antes = new Map<Coleccion, number>();
  for (const [c, id] of docs) {
    antes.set(c, await versiones(c, id));
    await programar(c, id, "publish", 20_000);
  }
  await payload.jobs.run();
  for (const [c, id] of docs)
    comprobar((await estado(c, id)) === "draft", `${c}: antes de la hora sigue en borrador`);

  await espera(25_000);
  await payload.jobs.run();
  for (const [c, id] of docs) {
    comprobar((await estado(c, id)) === "published", `${c}: a la hora, publicado`);
    comprobar((await versiones(c, id)) > (antes.get(c) ?? 0), `${c}: con versión nueva`);
    comprobar(await publica(c, id), `${c}: lo ve una consulta pública (solo publicado)`);
    comprobar(
      (await trabajosDe(c, id)).every((j) => Boolean((j as { completedAt?: unknown }).completedAt)),
      `${c}: trabajo completado`,
    );
  }

  for (const [c, id] of docs) await programar(c, id, "unpublish", 5_000);
  await espera(8_000);
  await payload.jobs.run();
  for (const [c, id] of docs) {
    comprobar((await estado(c, id)) === "draft", `${c}: despublicado a la hora`);
    comprobar(!(await publica(c, id)), `${c}: ya no lo ve una consulta pública`);
  }

  for (const cabecera of [undefined, "Bearer no-es-el-secreto-1234567"]) {
    const r = await fetchAlPreview(
      `${origen}/api/payload-jobs/run/`,
      origen as string,
      process.env.VERCEL_AUTOMATION_BYPASS_SECRET,
      {
        headers: cabecera ? { authorization: cabecera } : {},
      },
    );
    comprobar(
      r.status === 401,
      `GET /api/payload-jobs/run/ ${cabecera ? "con otro Bearer" : "sin Bearer"} → ${r.status} (esperado 401)`,
    );
  }
}

if (fallos.length) throw new Error(`Fallan ${fallos.length}: ${fallos.join(" · ")}`);
console.log("✓ todo en verde");
