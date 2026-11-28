/**
 * PRUEBA DEL CSV DE MÁQUINAS EN EL PREVIEW (2026-11-29, tanda 26, tarea 6), con filas «QA-»:
 *
 *   npm run preview:ejecutar -- payload run scripts/maquinas/csv-preview.ts [limpiar]
 *
 * Llama a los MISMOS manejadores que los endpoints del panel (`endpointsCsv`), con un administrador,
 * un editor y sin usuario, contra la base del preview: exportar, simular, aplicar, un archivo que
 * cambia después de simular (409), deshacer, una fila que alguien cambió después, y el 403 / 401.
 * Al terminar BORRA lo suyo (las máquinas «QA-»); `limpiar` solo borra. SOLO EN EL PREVIEW.
 */
import { veredictoEntornoPreview } from "../../src/lib/preview/entornoPreview";

const soloLimpiar = process.argv[2] === "limpiar";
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
const { endpointsCsv } = await import("../../src/collections/csvMaquinas");
const payload = await getPayload({ config });

type Coleccion = "equipos-usados" | "equipos-nuevos";
let fallos = 0;
const dime = (ok: boolean, t: string, d = "") => {
  if (!ok) fallos++;
  console.log(`${ok ? "✓" : "✗"} ${t}${d ? ` — ${d}` : ""}`);
};

async function usuario(rol: string) {
  const r = await payload.find({
    collection: "users",
    where: { rol: { equals: rol } },
    depth: 0,
    limit: 1,
    overrideAccess: true,
  });
  return r.docs[0] ?? null;
}
const admin = await usuario("administrador");
const editor = await usuario("editor");
if (!admin || !editor) throw new Error("Hace falta un administrador y un editor en el preview.");

async function llamar(
  col: Coleccion,
  ruta: string,
  user: unknown,
  cuerpo?: unknown,
  query: Record<string, unknown> = {},
) {
  const e = endpointsCsv(col).find((x) => x.path === ruta);
  if (!e) throw new Error(`Sin endpoint ${ruta}`);
  const req = { user, payload, query, json: async () => cuerpo ?? {}, headers: new Headers() };
  const r = await e.handler(req as never);
  const texto = await r.text();
  let json: Record<string, unknown> | null = null;
  try {
    json = JSON.parse(texto) as Record<string, unknown>;
  } catch {
    /* CSV */
  }
  return { status: r.status, texto, json };
}

async function limpiar(col: Coleccion) {
  const r = await payload.delete({
    collection: col,
    where: { nombre: { like: "QA-CSV" } },
    overrideAccess: true,
  });
  console.log(`limpieza ${col}: ${r.docs.length} máquinas QA- borradas`);
}

async function probar(col: Coleccion, csvNuevas: string, campoCambio: string, nuevoValor: string) {
  console.log(`\n== ${col}`);
  // 401 / 403.
  for (const ruta of ["/csv/exportar", "/csv/simular", "/csv/aplicar", "/csv/deshacer"]) {
    const sin = await llamar(col, ruta, null, { csv: csvNuevas });
    const ed = await llamar(col, ruta, editor, { csv: csvNuevas });
    dime(
      sin.status === 401 && ed.status === 403,
      `${ruta}: sin sesión 401 y editor 403`,
      `${sin.status}/${ed.status}`,
    );
  }
  const ant = await llamar(col, "/csv/exportar", admin, undefined, {
    where: { nombre: { like: "QA-CSV" } },
  });
  dime(
    ant.status === 200 && ant.texto.trim().split("\n").length === 1,
    "exportar con filtro QA-: solo la cabecera",
  );

  // Simular.
  const sim = await llamar(col, "/csv/simular", admin, { csv: csvNuevas });
  const plan = sim.json?.plan as
    { resumen: { crear: number }; bloqueado: boolean; errores: unknown[] } | undefined;
  dime(
    sim.status === 200 && plan?.resumen.crear === 2 && !plan.bloqueado,
    "simular: crearía 2, sin errores",
    JSON.stringify(plan?.errores ?? []),
  );
  const huella = String(sim.json?.huella);
  const planHash = String(sim.json?.planHash);

  // Un archivo que cambia después de simular se RECHAZA; una huella falsa también.
  const otro = await llamar(col, "/csv/aplicar", admin, {
    csv: `${csvNuevas}\nQA-CSV Extra;`,
    huella,
    planHash,
  });
  dime(
    otro.status === 409 || otro.status === 422,
    "aplicar un archivo distinto del simulado: rechazado",
    String(otro.status),
  );
  const falsa = await llamar(col, "/csv/aplicar", admin, { csv: csvNuevas, huella: "x", planHash });
  dime(falsa.status === 409, "aplicar con huella falsa: 409", String(falsa.status));

  // Aplicar.
  const ap = await llamar(col, "/csv/aplicar", admin, { csv: csvNuevas, huella, planHash });
  const man = ap.json?.manifiesto as { creados: number[] } | undefined;
  dime(
    ap.status === 200 && man?.creados.length === 2,
    "aplicar: crea 2 y devuelve el manifiesto",
    String(ap.status),
  );
  const creadas = await payload.find({
    collection: col,
    where: { nombre: { like: "QA-CSV" } },
    depth: 0,
    limit: 10,
    overrideAccess: true,
  });
  const campoOculto = col === "equipos-usados" ? "disponible" : "mostrarEnWeb";
  dime(
    creadas.docs.length === 2 &&
      creadas.docs.every((d) => (d as unknown as Record<string, unknown>)[campoOculto] === false),
    `las 2 creadas existen y están ocultas (${campoOculto}=false)`,
  );

  // Exportar con filtro y ida y vuelta.
  const exp = await llamar(col, "/csv/exportar", admin, undefined, {
    where: { nombre: { like: "QA-CSV" } },
  });
  const lineas = exp.texto.replace("﻿", "").trim().split("\r\n");
  dime(
    exp.status === 200 && lineas.length === 3,
    "exportar con filtro QA-: cabecera y 2 filas",
    String(lineas.length),
  );
  const vuelta = await llamar(col, "/csv/simular", admin, { csv: exp.texto });
  const pv = vuelta.json?.plan as
    { resumen: { crear: number; cambiar: number; igual: number } } | undefined;
  dime(
    pv?.resumen.crear === 0 && pv.resumen.cambiar === 0 && pv.resumen.igual === 2,
    "lo exportado se simula sin cambios (ida y vuelta)",
    JSON.stringify(pv?.resumen),
  );

  // Cambiar un valor en el CSV exportado.
  const cab = lineas[0]!.split(";");
  const iCampo = cab.indexOf(campoCambio);
  const filas = lineas.slice(1).map((l) => l.split(";"));
  filas[0]![iCampo] = nuevoValor;
  const csvCambio = `${cab.join(";")}\r\n${filas.map((f) => f.join(";")).join("\r\n")}\r\n`;
  const sim2 = await llamar(col, "/csv/simular", admin, { csv: csvCambio });
  const p2 = sim2.json?.plan as
    | { resumen: { cambiar: number }; filas: { cambios?: { antes: string; despues: string }[] }[] }
    | undefined;
  dime(
    p2?.resumen.cambiar === 1,
    "simular el cambio: cambia 1",
    JSON.stringify(p2?.filas.find((f) => f.cambios)?.cambios),
  );
  const ap2 = await llamar(col, "/csv/aplicar", admin, {
    csv: csvCambio,
    huella: sim2.json?.huella,
    planHash: sim2.json?.planHash,
  });
  const man2 = ap2.json?.manifiesto;
  dime(ap2.status === 200, "aplicar el cambio", String(ap2.status));

  // Alguien cambia OTRA vez el mismo campo después: deshacer NO lo toca y lo avisa.
  const idCambiado = (man2 as { cambios: { id: number }[] }).cambios[0]!.id;
  const campoPayload = (man2 as { cambios: { campos: { campo: string }[] }[] }).cambios[0]!
    .campos[0]!.campo;
  const des = await llamar(col, "/csv/deshacer", admin, { manifiesto: JSON.stringify(man2) });
  dime(
    des.status === 200 && des.json?.restauradas === 1,
    "deshacer: devuelve el campo a lo que había",
    JSON.stringify(des.json),
  );
  const trasDeshacer = await payload.findByID({
    collection: col,
    id: idCambiado,
    depth: 0,
    overrideAccess: true,
  });
  const antesVal = (man2 as { cambios: { campos: { antes: unknown }[] }[] }).cambios[0]!.campos[0]!
    .antes;
  dime(
    String((trasDeshacer as unknown as Record<string, unknown>)[campoPayload] ?? "") ===
      String(antesVal ?? ""),
    `el campo «${campoPayload}» volvió a «${antesVal ?? ""}»`,
  );

  // Cambio posterior de otra persona: deshacer avisa y no toca.
  const ap3 = await llamar(col, "/csv/aplicar", admin, {
    csv: csvCambio,
    huella: sim2.json?.huella,
    planHash: sim2.json?.planHash,
  });
  dime(ap3.status === 200, "volver a aplicar el cambio (para probar el aviso)");
  await payload.update({
    collection: col,
    id: idCambiado,
    data: { [campoPayload]: campoPayload === "anio" ? 1999 : "QA-CSV cambio posterior" } as never,
    overrideAccess: true,
  });
  const des2 = await llamar(col, "/csv/deshacer", admin, {
    manifiesto: JSON.stringify(ap3.json?.manifiesto),
  });
  const avisos = (des2.json?.avisos as string[] | undefined) ?? [];
  dime(
    des2.status === 200 && des2.json?.restauradas === 0 && avisos.length === 1,
    "si alguien cambió después: no se toca y se avisa",
    avisos[0] ?? "",
  );

  // Deshacer lo creado: las deja ocultas, sin borrar.
  const des3 = await llamar(col, "/csv/deshacer", admin, { manifiesto: JSON.stringify(man) });
  const siguen = await payload.count({
    collection: col,
    where: { nombre: { like: "QA-CSV" } },
    overrideAccess: true,
  });
  dime(
    des3.status === 200 && des3.json?.ocultas === 2 && siguen.totalDocs === 2,
    "deshacer lo creado: 2 ocultas y NINGUNA borrada",
    `${des3.json?.ocultas}/${siguen.totalDocs}`,
  );

  // Un manifiesto de otra lista o un archivo dañado se rechazan.
  const malo = await llamar(col, "/csv/deshacer", admin, { manifiesto: "{}" });
  dime(malo.status === 400, "un manifiesto que no es de esta lista: 400");
  const grande = await llamar(col, "/csv/simular", admin, {
    csv: `nombre\n${"x".repeat(1_100_000)}`,
  });
  dime(grande.status === 413, "un archivo demasiado grande: 413");
}

if (soloLimpiar) {
  await limpiar("equipos-usados");
  await limpiar("equipos-nuevos");
} else {
  const cat = (
    await payload.find({ collection: "categorias-usada", depth: 0, limit: 1, overrideAccess: true })
  ).docs[0];
  const tipo = (
    await payload.find({ collection: "tipos-maquinaria", depth: 1, limit: 1, overrideAccess: true })
  ).docs[0];
  const marca = tipo && typeof tipo.marca === "object" ? tipo.marca : null;
  if (!cat?.slug || !tipo?.slug || !marca?.slug)
    throw new Error("Faltan categorías o tipos en el preview.");
  try {
    await probar(
      "equipos-usados",
      `nombre;categoria;marca;anio;horometro;serial\nQA-CSV Usada 1;${cat.slug};QA;2016;8200;QA-SERIAL-1\nQA-CSV Usada 2;${cat.slug};QA;2018;4100;QA-SERIAL-2\n`,
      "anio",
      "2024",
    );
    await probar(
      "equipos-nuevos",
      `nombre;marca;tipo;codigo;peso_operativo_kg\nQA-CSV Nueva 1;${marca.slug};${tipo.slug};QA-1;12000\nQA-CSV Nueva 2;${marca.slug};${tipo.slug};QA-2;15000\n`,
      "codigo",
      "QA-9",
    );
  } finally {
    await limpiar("equipos-usados");
    await limpiar("equipos-nuevos");
  }
  console.log(fallos ? `\n${fallos} fallo(s)` : "\nTodo bien.");
}
