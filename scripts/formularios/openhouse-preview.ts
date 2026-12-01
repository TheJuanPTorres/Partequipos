/**
 * LA OPEN HOUSE EN EL PREVIEW (2026-11-28, tarea 7: constructor de formularios), para probarlo
 * pintado sin entrar al panel:
 *
 *   npm run preview:ejecutar -- payload run scripts/formularios/openhouse-preview.ts <modo> [archivo]
 *
 * Modos:
 * - `crear`: crea el formulario «QA-Open House» (nombre, cédula opcional, empresa, NIT, teléfono,
 *   correo, «¿Tienes maquinaria pesada?», «¿A cuál Open House vas a asistir?» con Cali,
 *   acompañantes 1–2, «¿Eres cliente actual?», términos) y la página `/qa-openhouse` con su bloque.
 * - `ver`: cuenta lo que hay (formulario, página y respuestas QA-).
 * - `respuestas`: guarda 2 respuestas QA- por la API local (como la acción del formulario, sin pasar
 *   por el navegador) para probar la lista, el filtro, el CSV y el borrado en el panel.
 * - `csv <archivo>`: escribe el CSV de las respuestas con la MISMA función que el endpoint del panel
 *   (el endpoint, con sesión de Administrador, lo prueba C).
 * - `borrar`: borra las respuestas, la página y el formulario de prueba.
 *
 * SOLO EN EL PREVIEW: se niega fuera de `preview:ejecutar` o si la base no es la del preview.
 */
import { writeFileSync } from "node:fs";

import { csvDeRespuestas } from "../../src/lib/formulariosPublicos/csv";
import { veredictoEntornoPreview } from "../../src/lib/preview/entornoPreview";

const MODOS = ["crear", "ver", "respuestas", "csv", "borrar"] as const;
type Modo = (typeof MODOS)[number];
const [modo, archivo] = process.argv.slice(2) as [Modo | undefined, string | undefined];
if (!modo || !MODOS.includes(modo)) throw new Error(`Modo: ${MODOS.join(" | ")}`);
if (modo === "csv" && !archivo) throw new Error("`csv` necesita el archivo de salida.");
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

const TITULO = "QA-Open House";
const SLUG = "qa-openhouse";

async function formulario() {
  return (
    await payload.find({
      collection: "formularios",
      where: { slug: { equals: SLUG } },
      depth: 0,
      limit: 1,
    })
  ).docs[0];
}

async function ver() {
  const f = await formulario();
  const pagina = (
    await payload.find({
      collection: "paginas",
      where: { slug: { equals: SLUG } },
      depth: 0,
      limit: 1,
    })
  ).docs[0];
  const r = f
    ? await payload.count({
        collection: "respuestas-formularios",
        where: { formulario: { equals: f.id } },
      })
    : { totalDocs: 0 };
  console.log(
    `formulario: ${f ? `id ${f.id}, ${f.campos?.length ?? 0} campos` : "—"} · página: ${pagina ? `id ${pagina.id}` : "—"} · respuestas: ${r.totalDocs}`,
  );
}

if (modo === "crear") {
  if (await formulario()) throw new Error("Ya existe: bórralo antes (modo borrar).");
  const f = await payload.create({
    collection: "formularios",
    data: {
      titulo: TITULO,
      slug: SLUG,
      activo: true,
      descripcion: "Regístrate para asistir a la Open House de Partequipos.",
      textoBoton: "Quiero asistir",
      mensajeExito: "¡Listo! Te esperamos en la Open House. Te escribiremos para confirmar tu asistencia.",
      terminosActivos: true,
      terminosTexto: "Acepto los términos y condiciones del evento",
      terminosEnlace: "/tratamiento-de-datos/",
      campos: [
        { tipo: "texto", etiqueta: "Nombre completo", obligatorio: true, ancho: "completo" },
        {
          tipo: "texto",
          etiqueta: "Cédula",
          obligatorio: false,
          ancho: "medio",
          ayuda: "Solo si es imprescindible (control de entrada).",
        },
        { tipo: "texto", etiqueta: "Empresa", obligatorio: true, ancho: "medio" },
        { tipo: "texto", etiqueta: "NIT", obligatorio: false, ancho: "medio" },
        { tipo: "telefono", etiqueta: "Teléfono", obligatorio: true, ancho: "medio" },
        { tipo: "correo", etiqueta: "Correo", obligatorio: true, ancho: "completo" },
        { tipo: "si-no", etiqueta: "¿Tienes maquinaria pesada?", obligatorio: true },
        {
          tipo: "lista",
          etiqueta: "¿A cuál Open House vas a asistir?",
          obligatorio: true,
          ancho: "completo",
          opciones: [
            { etiqueta: "Bogotá" },
            { etiqueta: "Medellín" },
            { etiqueta: "Cali" },
            { etiqueta: "Barranquilla" },
          ],
        },
        {
          tipo: "opciones",
          etiqueta: "Acompañantes",
          obligatorio: true,
          opciones: [{ etiqueta: "1" }, { etiqueta: "2" }],
        },
        { tipo: "si-no", etiqueta: "¿Eres cliente actual?", obligatorio: true },
      ],
    },
  });
  const p = await payload.create({
    collection: "paginas",
    data: {
      titulo: TITULO,
      slug: SLUG,
      diseno: "bloques",
      _status: "published",
      bloques: [
        {
          blockType: "formulario",
          antetitulo: "Open House",
          titulo: "Regístrate",
          formulario: f.id,
        },
      ],
    } as never,
  });
  console.log(`creados: formulario ${f.id}, página ${p.id} (/${SLUG}/)`);
  await ver();
} else if (modo === "ver") {
  await ver();
} else if (modo === "respuestas") {
  const f = await formulario();
  if (!f) throw new Error("No hay formulario de prueba: crea antes la Open House.");
  for (const n of [1, 2]) {
    await payload.create({
      collection: "respuestas-formularios",
      data: {
        formulario: f.id,
        formularioTitulo: f.titulo,
        valores: [
          { clave: "nombre_completo", etiqueta: "Nombre completo", tipo: "texto", valor: `QA-Prueba ${n}` },
          { clave: "empresa", etiqueta: "Empresa", tipo: "texto", valor: "QA Empresa de prueba SAS" },
          { clave: "a_cual_open_house_vas_a_asistir", etiqueta: "¿A cuál Open House vas a asistir?", tipo: "lista", valor: "Cali" },
        ],
        autorizacionDatos: true,
        autorizacionTexto:
          "Autorizo el tratamiento de mis datos personales según la política de tratamiento de datos.",
        terminosAceptados: true,
        terminosTexto: "Acepto los términos y condiciones del evento",
        origen: "/qa-openhouse",
      },
    });
  }
  await ver();
} else if (modo === "csv") {
  const f = await formulario();
  if (!f) throw new Error("No hay formulario de prueba.");
  const { docs } = await payload.find({
    collection: "respuestas-formularios",
    where: { formulario: { equals: f.id } },
    sort: "createdAt",
    limit: 1000,
    depth: 0,
  });
  const csv = csvDeRespuestas(
    [],
    docs.map((d) => ({
      createdAt: d.createdAt,
      valores: (d.valores ?? []).map((x) => ({
        clave: x.clave ?? "",
        etiqueta: x.etiqueta ?? "",
        valor: x.valor ?? "",
      })),
      autorizacionDatos: d.autorizacionDatos,
      terminosAceptados: d.terminosAceptados,
      origen: d.origen,
    })),
  );
  writeFileSync(archivo as string, csv, "utf8");
  console.log(`CSV escrito: ${docs.length} respuestas.`);
} else {
  const f = await formulario();
  if (f) {
    await payload.delete({
      collection: "respuestas-formularios",
      where: { formulario: { equals: f.id } },
    });
  }
  await payload.delete({ collection: "paginas", where: { slug: { equals: SLUG } } });
  await payload.delete({ collection: "formularios", where: { slug: { equals: SLUG } } });
  // El de la prueba de C con el editor (#627), si lo dejó.
  await payload.delete({
    collection: "formularios",
    where: { titulo: { like: "QA-C prueba #627" } },
  });
  await ver();
}
