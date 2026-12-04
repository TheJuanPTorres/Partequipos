/**
 * BORRAR FILAS DE PRUEBA (QA-) SOLO EN EL PREVIEW (2026-12-02, encargo de JP; NUNCA en el sitio
 * publicado). Por la API local de Payload, para que se borren también los ficheros del Blob del
 * preview (los ganchos de almacenamiento de cada colección).
 *
 *   npm run preview:ejecutar -- payload run scripts/preview/borrar-filas-qa.ts listar
 *   npm run preview:ejecutar -- payload run scripts/preview/borrar-filas-qa.ts borrar
 *
 * - `listar`: cada fila de la lista, con su id, su título y si es de prueba (marca «QA», «PRUEBA»
 *   o «prueba» en el título, el nombre del fichero o el texto alternativo). No borra nada. De las
 *   solicitudes solo dice si llevan la marca: su nombre y correo son datos personales.
 * - `borrar`: SOLO si TODAS las filas existen y son de prueba; si una no lo es, no borra NINGUNA.
 *   Primero los vídeos (antes que sus pósteres, que son imágenes), luego el resto. Comprueba
 *   después que ninguna sigue.
 */
import { veredictoEntornoPreview } from "../../src/lib/preview/entornoPreview";

const modo = process.argv.find((a) => a === "listar" || a === "borrar");
if (!modo) throw new Error("Uso: listar | borrar");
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

type Coleccion = "videos" | "media" | "documentos" | "solicitudes" | "modelos-repuesto";
const rango = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/**
 * Las tandas, cada una aprobada por JP por separado. En este orden: los vídeos antes que sus
 * pósteres (imágenes). Tanda 1 (borrada el 2026-12-02): la lista del encargo. Tanda 2: las QA- de
 * la pasada del paso 2 de seguridad. Se elige con `tanda2` en la línea de órdenes.
 */
const TANDAS: Record<"1" | "2", [Coleccion, number[]][]> = {
  "1": [
    ["videos", [15, 16]],
    ["media", rango(4493, 4506)],
    ["documentos", rango(320, 323)],
    ["solicitudes", [48]],
    ["modelos-repuesto", [1259, 1260, 1261]],
  ],
  "2": [
    ["videos", [17]],
    ["media", [4507, 4508]],
    ["documentos", [324, 325]],
  ],
};
const LISTA = TANDAS[process.argv.includes("tanda2") ? "2" : "1"];

/** «QA» como palabra (QA-, QA …) o «prueba» como palabra, sin distinguir mayúsculas. */
const MARCA = /\bQA\b|\bprueba\b/i;

type Fila = { coleccion: Coleccion; id: number; titulo: string; deQa: boolean; existe: boolean };

async function leer(coleccion: Coleccion, id: number): Promise<Fila> {
  const doc = (await payload
    .findByID({ collection: coleccion, id, depth: 0, disableErrors: true })
    .catch(() => null)) as Record<string, unknown> | null;
  if (!doc) return { coleccion, id, titulo: "(no existe)", deQa: false, existe: false };
  const textos = ["titulo", "descripcion", "nombre", "alt", "filename", "slug", "mensaje"]
    .map((k) => doc[k])
    .filter((x): x is string => typeof x === "string");
  const deQa = textos.some((t) => MARCA.test(t));
  const titulo =
    coleccion === "solicitudes"
      ? deQa
        ? "(solicitud con marca de prueba)"
        : "(solicitud SIN marca: no se muestra, datos personales)"
      : String(doc.titulo ?? doc.descripcion ?? doc.nombre ?? doc.alt ?? doc.filename ?? "").slice(
          0,
          120,
        );
  return { coleccion, id, titulo, deQa, existe: true };
}

const filas: Fila[] = [];
for (const [coleccion, ids] of LISTA) for (const id of ids) filas.push(await leer(coleccion, id));
for (const f of filas)
  console.log(`${f.deQa ? "✓ QA " : "✗ NO"} ${f.coleccion} ${f.id} · ${f.titulo}`);

const malas = filas.filter((f) => !f.existe || !f.deQa);
if (modo === "listar") {
  console.log(
    malas.length
      ? `\n${malas.length} fila(s) que NO se borrarían: ${malas.map((f) => `${f.coleccion} ${f.id}`).join(", ")}`
      : `\nLas ${filas.length} filas existen y son de prueba.`,
  );
} else {
  if (malas.length)
    throw new Error(
      `No se borra nada: ${malas.map((f) => `${f.coleccion} ${f.id}`).join(", ")} no existe(n) o no es de prueba.`,
    );
  for (const f of filas) {
    await payload.delete({ collection: f.coleccion, id: f.id });
    console.log(`  borrada ${f.coleccion} ${f.id}`);
  }
  const quedan: string[] = [];
  for (const f of filas)
    if ((await leer(f.coleccion, f.id)).existe) quedan.push(`${f.coleccion} ${f.id}`);
  if (quedan.length) throw new Error(`Siguen: ${quedan.join(", ")}`);
  console.log(`✓ ${filas.length} filas borradas; ninguna sigue.`);
}
