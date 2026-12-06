/**
 * SANEAMIENTO, INVENTARIO DE SOLO LECTURA (2026-12-04). Saca de la base lo que no se ve leyendo el
 * sitio publicado: direcciones fijas en campos que no se pintan, restos de pruebas, borradores,
 * versiones, filas ocultas y la tabla de redirecciones. NO ESCRIBE NADA: trabaja entera en una
 * transacción `BEGIN READ ONLY` y termina con `ROLLBACK`. No tiene modo de aplicar.
 *
 *   npx tsx scripts/saneo/inventario-lectura.ts <carpeta-de-salida>
 *
 * Lo ejecuta dirección contra el sitio publicado con su runbook; en el preview, con
 * `npm run preview:ejecutar -- npx tsx scripts/saneo/inventario-lectura.ts <carpeta>`.
 *
 * DATOS PERSONALES: no lee las tablas de solicitudes, usuarios, sesiones, preferencias, registro
 * de actividad ni búsquedas de los visitantes (`EXCLUIDAS`, en `src/lib/saneo/inventario.ts`). La salida va FUERA del repositorio.
 *
 * La base sale de `DATABASE_URI`. No imprime la cadena de conexión: solo el host. El host del
 * almacén de archivos se enmascara en todo lo que escribe.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

import {
  claseDeDireccion,
  excluida,
  codigoDeError,
  hostDeLaBase,
} from "../../src/lib/saneo/inventario";

type Fila = Record<string, unknown>;
type Cliente = {
  connect(): Promise<void>;
  end(): Promise<void>;
  query(texto: string, valores?: unknown[]): Promise<{ rows: Fila[] }>;
};

const NOMBRE_SEGURO = /^[a-z_][a-z0-9_]*$/;
const DIRECCION = /https?:\/\/[^\s"'<>\\)\]]+/gi;
const PATRON_SQL =
  "(vercel\\.app|wp-content|wp-json|wp-includes|wp-admin|http://|partequipos\\.com|localhost)";
const RESTOS =
  /(?<![\p{L}\d])(prueba|pruebas|test|testing|lorem|ipsum|qa|demo|ejemplo|dummy|placeholder|borrador|copy|hello world)(?![\p{L}\d])/iu;
const RESTOS_SQL =
  "(prueba|test|lorem|ipsum|\\mqa\\M|demo|ejemplo|dummy|placeholder|borrador|-copy|hello world)";

const mascara = (s: unknown): string =>
  String(s ?? "")
    .replace(/[a-z0-9]+\.public\.blob\.vercel-storage\.com/gi, "ALMACEN-ARCHIVOS")
    .replace(/[\r\n\t]+/g, " ");
const celda = (v: unknown): string => `"${mascara(v).replace(/"/g, '""')}"`;
const linea = (...c: unknown[]): string => `${c.map(celda).join(",")}\n`;

const [salida] = process.argv.slice(2);
if (!salida) throw new Error("Uso: inventario-lectura.ts <carpeta-de-salida>");
const uri = process.env.DATABASE_URI;
if (!uri) throw new Error("Falta DATABASE_URI.");
// Antes de nada que pueda fallar con la cadena en el mensaje: su host, con un error propio.
const host = hostDeLaBase(uri);
fs.mkdirSync(salida, { recursive: true });

const pg = createRequire(import.meta.url)("pg") as { Client: new (o: object) => Cliente };
let c: Cliente;
try {
  c = new pg.Client({ connectionString: uri });
  await c.connect();
} catch (error) {
  // Un error nuevo, sin `cause` y SIN el mensaje del original: el de Postgres nombra al usuario
  // («password authentication failed for user …») o la base, que son partes de la cadena.
  // Solo sale el código (28P01, 3D000, ECONNREFUSED…), que no lleva datos.
  throw new Error(`No se pudo conectar a ${host} (código ${codigoDeError(error)}).`);
}
console.log(`Base: ${host} · SOLO LECTURA`);

try {
  await c.query("BEGIN READ ONLY");
  let sinLeer = 0;

  const columnas = (
    await c.query(
      `SELECT table_name AS t, column_name AS c, data_type AS d FROM information_schema.columns
        WHERE table_schema = current_schema() ORDER BY 1, ordinal_position`,
    )
  ).rows
    .map((f) => ({ tabla: String(f.t), columna: String(f.c), tipo: String(f.d) }))
    .filter((x) => {
      const segura = NOMBRE_SEGURO.test(x.tabla) && NOMBRE_SEGURO.test(x.columna);
      if (!segura) sinLeer++;
      return segura;
    });
  if (sinLeer)
    console.log(`AVISO: ${sinLeer} columna(s) con un nombre no esperado: no se leyeron.`);
  const porTabla = new Map<string, { columna: string; tipo: string }[]>();
  for (const x of columnas) {
    if (excluida(x.tabla)) continue;
    (porTabla.get(x.tabla) ?? porTabla.set(x.tabla, []).get(x.tabla)!).push(x);
  }
  const tiene = (tabla: string, columna: string) =>
    porTabla.get(tabla)?.some((x) => x.columna === columna) ?? false;
  const esTexto = (tipo: string) => tipo === "text" || tipo === "character varying";
  /** Una tabla de versiones (`_x_v`, `_x_v_…`): solo interesa la última de cada documento. */
  const deVersiones = (tabla: string) => /^_.*_v($|_)/.test(tabla);
  /** La columna de estado de la fila (publicado o borrador), si la tabla la tiene. */
  const estadoDe = (tabla: string) =>
    tiene(tabla, "_status")
      ? `"_status"::text`
      : tiene(tabla, "version__status")
        ? `"version__status"::text`
        : "''";
  const filtroVersion = (tabla: string) => (tiene(tabla, "latest") ? ` AND "latest" = true` : "");
  const idDe = (tabla: string) =>
    tiene(tabla, "id") ? `"id"::text` : tiene(tabla, "_parent_id") ? `"_parent_id"::text` : "''";
  console.log(
    `Tablas leídas: ${porTabla.size} · excluidas (datos personales o internas): ${new Set(columnas.filter((x) => excluida(x.tabla)).map((x) => x.tabla)).size}`,
  );

  // ---------------------------------------------------------------- A. Direcciones fijas
  const a = [linea("tabla", "columna", "fila", "estado", "clase", "direccion")];
  const cuentaA = new Map<string, number>();
  for (const [tabla, cols] of porTabla) {
    for (const col of cols) {
      if (!esTexto(col.tipo) && col.tipo !== "jsonb") continue;
      const filas = (
        await c.query(
          `SELECT ${idDe(tabla)} AS id, ${estadoDe(tabla)} AS estado, "${col.columna}"::text AS v
             FROM "${tabla}" WHERE "${col.columna}"::text ~* $1${filtroVersion(tabla)}`,
          [PATRON_SQL],
        )
      ).rows;
      for (const f of filas) {
        const vistas = new Set<string>();
        for (const m of String(f.v).matchAll(DIRECCION)) {
          const url = m[0].replace(/[.,;]+$/, "");
          const clase = claseDeDireccion(url);
          if (!clase || vistas.has(url)) continue;
          vistas.add(url);
          cuentaA.set(clase, (cuentaA.get(clase) ?? 0) + 1);
          // La tienda es otro sitio del cliente: se cuenta, no se lista (son miles).
          if (clase === "tienda") continue;
          a.push(linea(tabla, col.columna, f.id, f.estado, clase, url.slice(0, 300)));
        }
      }
    }
  }
  fs.writeFileSync(path.join(salida, "a-direcciones-fijas.csv"), a.join(""));
  console.log(
    `A. Direcciones fijas: ${a.length - 1} listadas · por clase: ${[...cuentaA].map(([k, n]) => `${k} ${n}`).join(", ") || "ninguna"}`,
  );

  // ---------------------------------------------------------------- B. Restos de pruebas
  const b = [linea("tabla", "columna", "fila", "estado", "palabra", "valor")];
  for (const [tabla, cols] of porTabla) {
    if (deVersiones(tabla)) continue;
    for (const col of cols) {
      if (!esTexto(col.tipo)) continue;
      const filas = (
        await c.query(
          `SELECT ${idDe(tabla)} AS id, ${estadoDe(tabla)} AS estado, "${col.columna}" AS v
             FROM "${tabla}" WHERE length("${col.columna}") <= 200 AND "${col.columna}" ~* $1`,
          [RESTOS_SQL],
        )
      ).rows;
      for (const f of filas) {
        const v = String(f.v);
        const m = v.match(RESTOS);
        if (!m || /por ejemplo|como ejemplo/i.test(v)) continue;
        b.push(linea(tabla, col.columna, f.id, f.estado, m[0].toLowerCase(), v));
      }
    }
  }
  fs.writeFileSync(path.join(salida, "b-restos.csv"), b.join(""));
  console.log(`B. Restos (campos cortos con palabras de prueba): ${b.length - 1}`);

  // ---------------------------------------------------------------- C. Borradores y versiones
  const titulo = (tabla: string, prefijo = "") =>
    ["titulo", "nombre", "title", "slug"].map((n) => prefijo + n).find((n) => tiene(tabla, n));
  const cb = [linea("tabla", "fila", "titulo", "actualizado")];
  const cv = [
    linea(
      "tabla_de_versiones",
      "versiones",
      "documentos",
      "maximo_por_documento",
      "borradores_ultima_version",
    ),
  ];
  for (const tabla of porTabla.keys()) {
    if (!deVersiones(tabla) && tiene(tabla, "_status")) {
      const t = titulo(tabla);
      const filas = (
        await c.query(
          `SELECT "id"::text AS id, ${t ? `"${t}"::text` : "''"} AS titulo,
                  ${tiene(tabla, "updated_at") ? `"updated_at"::text` : "''"} AS actualizado
             FROM "${tabla}" WHERE "_status"::text = 'draft' ORDER BY 3`,
        )
      ).rows;
      for (const f of filas) cb.push(linea(tabla, f.id, f.titulo, f.actualizado));
    }
    if (/^_.*_v$/.test(tabla) && tiene(tabla, "parent_id")) {
      const r = (
        await c.query(
          `SELECT count(*)::int AS n, count(DISTINCT "parent_id")::int AS docs,
                  COALESCE((SELECT max(k) FROM (SELECT count(*) AS k FROM "${tabla}" GROUP BY "parent_id") x), 0)::int AS maximo
                  ${tiene(tabla, "latest") && tiene(tabla, "version__status") ? `, count(*) FILTER (WHERE "latest" = true AND "version__status"::text = 'draft')::int AS borr` : ", 0 AS borr"}
             FROM "${tabla}"`,
        )
      ).rows[0]!;
      cv.push(linea(tabla, r.n, r.docs, r.maximo, r.borr));
    }
  }
  fs.writeFileSync(path.join(salida, "c-borradores.csv"), cb.join(""));
  fs.writeFileSync(path.join(salida, "c-versiones.csv"), cv.join(""));
  console.log(`C. Borradores: ${cb.length - 1} · tablas de versiones: ${cv.length - 1}`);

  // ---------------------------------------------------------------- D. Ocultos
  const d = [linea("tabla", "columna", "fila", "titulo")];
  for (const [tabla, cols] of porTabla) {
    if (deVersiones(tabla)) continue;
    for (const col of cols) {
      if (
        col.tipo !== "boolean" ||
        !/^(mostrar|mostrar_en_[a-z_]+|visible|publicado|disponible)$/.test(col.columna)
      )
        continue;
      const t = titulo(tabla) ?? ["texto", "label", "etiqueta"].find((n) => tiene(tabla, n));
      const filas = (
        await c.query(
          `SELECT ${idDe(tabla)} AS id, ${t ? `"${t}"::text` : "''"} AS titulo FROM "${tabla}"
            WHERE "${col.columna}" = false ORDER BY 1`,
        )
      ).rows;
      for (const f of filas) d.push(linea(tabla, col.columna, f.id, f.titulo));
    }
  }
  fs.writeFileSync(path.join(salida, "d-ocultos.csv"), d.join(""));
  console.log(`D. Filas ocultas, sin publicar o no disponibles: ${d.length - 1}`);

  // ---------------------------------------------------------------- E. Redirecciones
  const e = [linea("fila", "desde", "hacia", "tipo", "origen", "aviso")];
  let avisos = 0;
  if (tiene("redirects", "desde") && tiene("redirects", "hacia")) {
    const opcional = (n: string) => (tiene("redirects", n) ? `"${n}"::text` : "''");
    const filas = (
      await c.query(
        `SELECT "id"::text AS id, "desde" AS desde, "hacia" AS hacia, ${opcional("tipo")} AS tipo,
                ${opcional("origen")} AS origen FROM "redirects" ORDER BY "desde"`,
      )
    ).rows;
    const norma = (s: unknown) =>
      String(s ?? "")
        .split("#")[0]!
        .replace(/\/+$/, "")
        .toLowerCase();
    const porDesde = new Map<string, number>();
    for (const f of filas) porDesde.set(norma(f.desde), (porDesde.get(norma(f.desde)) ?? 0) + 1);
    for (const f of filas) {
      const av: string[] = [];
      if (norma(f.desde) === norma(f.hacia)) av.push("bucle: lleva a sí misma");
      else if (porDesde.has(norma(f.hacia))) av.push("cadena: su destino es origen de otra");
      if ((porDesde.get(norma(f.desde)) ?? 0) > 1) av.push("duplicada: mismo origen en otra fila");
      if (/^https?:\/\//i.test(String(f.hacia)) && claseDeDireccion(String(f.hacia)))
        av.push(`destino con dirección completa (${claseDeDireccion(String(f.hacia))})`);
      if (RESTOS.test(String(f.desde)) || RESTOS.test(String(f.hacia)))
        av.push("palabra de prueba");
      if (av.length) avisos++;
      e.push(linea(f.id, f.desde, f.hacia, f.tipo, f.origen, av.join(" · ")));
    }
    console.log(`E. Redirecciones: ${filas.length} · con aviso: ${avisos}`);
  } else {
    console.log(
      "E. Redirecciones: la tabla no tiene las columnas esperadas (desde, hacia): no se leyó.",
    );
  }
  fs.writeFileSync(path.join(salida, "e-redirecciones.csv"), e.join(""));

  await c.query("ROLLBACK");
  console.log(`SOLO LECTURA: no se escribió nada. CSV en ${salida}`);
} catch (error) {
  await c.query("ROLLBACK").catch(() => {});
  throw error;
} finally {
  await c.end();
}
