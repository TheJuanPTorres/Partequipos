/**
 * INFORME DE ARCHIVOS HUÉRFANOS — SOLO LECTURA (saneamiento antes de R2).
 *
 *   npx tsx scripts/archivos/huerfanos.ts <carpeta-de-salida>
 *   (preview: npm run preview:ejecutar -- npx tsx scripts/archivos/huerfanos.ts <carpeta>)
 *
 * En el sitio publicado lo ejecuta JP con `runbook-archivos-huerfanos-lectura.ps1`.
 *
 * Escribe dos CSV en <carpeta-de-salida> y un resumen en pantalla:
 * - (a) `huerfanos-ficheros-<entorno>-<fecha>.csv`: ficheros del almacén de Blob que no son de
 *   ningún documento de las colecciones de archivos.
 * - (b) `huerfanos-documentos-<entorno>-<fecha>.csv`: documentos de esas colecciones que nada usa
 *   (campos con clave foránea, también en listas, bloques, relaciones múltiples, globales, borradores
 *   y versiones; texto enriquecido y campos JSON).
 * Cada fila, «seguro» o «dudoso» con su motivo (`src/lib/panel/archivos/huerfanos.ts`).
 *
 * NO ESCRIBE NADA:
 * - la base, en UNA transacción `BEGIN READ ONLY` que termina en ROLLBACK;
 * - el Blob, solo con `list` (nombres, tamaños y fechas; no descarga ni borra).
 * La base sale de `DATABASE_URI` y el almacén de `BLOB_READ_WRITE_TOKEN`. Solo imprime el host
 * de la base y el id del almacén, nunca la cadena ni el token.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

import { list } from "@vercel/blob";

import { ALMACEN_PREVIEW, almacenDeToken } from "../../src/lib/blob/almacen";
import { nombresDeRegistro, rutaNormal } from "../../src/lib/blob/huerfanos";
import { tablaDeSlug } from "../../src/lib/panel/archivos/dondeSeUsa";
import {
  aCsv,
  documentosEnUso,
  mb,
  nombreBase,
  nombresEnTexto,
  rutasEscritas,
  veredictoDocumento,
  veredictoFichero,
  type DocumentoArchivo,
  type Uso,
} from "../../src/lib/panel/archivos/huerfanos";
import { idDe } from "../../src/lib/panel/archivos/referencias";

type Fila = Record<string, unknown>;
type Cliente = {
  connect(): Promise<void>;
  end(): Promise<void>;
  query(texto: string, valores?: unknown[]): Promise<{ rows: Fila[] }>;
};

const NOMBRE_SEGURO = /^[a-z_][a-z0-9_]*$/;
const COLUMNAS_PADRE = new Set(["_parent_id", "parent_id"]);
/** Bloques del texto enriquecido con un campo que apunta a un archivo. */
const BLOQUES = [{ bloque: "documentoVisor", campo: "documento", tabla: "documentos" }];
/** Lo que no es un uso: tablas internas de Payload y el historial de actividad. */
const interna = (tabla: string) => tabla.startsWith("payload_") || tabla === "registro_actividad";

const salida = process.argv[2];
if (!salida) throw new Error("Uso: huerfanos.ts <carpeta-de-salida>");
if (!fs.existsSync(salida)) throw new Error(`No existe la carpeta ${salida}`);
const uri = process.env.DATABASE_URI;
if (!uri) throw new Error("Falta DATABASE_URI.");
const token = process.env.BLOB_READ_WRITE_TOKEN ?? "";
const almacen = almacenDeToken(token);
if (!almacen) throw new Error("Falta BLOB_READ_WRITE_TOKEN (o no es un token de Blob).");
const entorno = almacen === ALMACEN_PREVIEW ? "preview" : "publicado";
const ahora = new Date();
const sello = ahora.toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");

// El error de `new URL` lleva la cadena entera (con la contraseña): no se deja salir.
let host: string;
try {
  host = new URL(uri).hostname;
} catch {
  throw new Error("DATABASE_URI no es una URL válida (no se imprime).");
}
console.log(`Base: ${host} · almacén: ${almacen} (${entorno})`);

const pg = createRequire(import.meta.url)("pg") as { Client: new (o: object) => Cliente };
const c = new pg.Client({ connectionString: uri });
await c.connect();

try {
  await c.query("BEGIN READ ONLY");

  // ---- Catálogo: claves foráneas, columnas y tablas con `latest` (versiones).
  const claves = (
    await c.query(
      `SELECT t.relname AS tabla, a.attname AS columna, d.relname AS destino
         FROM pg_constraint k JOIN pg_class t ON t.oid = k.conrelid JOIN pg_class d ON d.oid = k.confrelid
         JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = k.conkey[1]
        WHERE k.contype = 'f' AND cardinality(k.conkey) = 1
          AND k.connamespace = current_schema()::regnamespace`,
    )
  ).rows.map((f) => ({
    tabla: String(f.tabla),
    columna: String(f.columna),
    destino: String(f.destino),
  }));
  const columnas = (
    await c.query(
      `SELECT table_name AS t, column_name AS c, data_type AS tipo FROM information_schema.columns
        WHERE table_schema = current_schema() ORDER BY 1, 2`,
    )
  ).rows.map((f) => ({ tabla: String(f.t), columna: String(f.c), tipo: String(f.tipo) }));
  const conLatest = new Set(columnas.filter((x) => x.columna === "latest").map((x) => x.tabla));
  const porTabla = new Map<string, Set<string>>();
  for (const x of columnas)
    (porTabla.get(x.tabla) ?? porTabla.set(x.tabla, new Set()).get(x.tabla)!).add(x.columna);
  const tablasArchivo = new Set(
    [...porTabla].filter(([, cs]) => cs.has("filename") && cs.has("mime_type")).map(([t]) => t),
  );
  console.log(`Colecciones de archivos: ${[...tablasArchivo].sort().join(", ")}`);

  /** De una tabla a la de su ficha, subiendo por `_parent_id` / `parent_id`. */
  const camino = (tabla: string): { tabla: string; padre: string | null }[] => {
    const pasos: { tabla: string; padre: string | null }[] = [];
    let actual = tabla;
    for (let i = 0; i < 10; i++) {
      const p = claves.find((k) => k.tabla === actual && COLUMNAS_PADRE.has(k.columna));
      pasos.push({ tabla: actual, padre: p?.columna ?? null });
      if (!p) return pasos;
      actual = p.destino;
    }
    throw new Error(`Cadena de tablas demasiado larga desde ${tabla}`);
  };
  /** SELECT con la columna pedida de t0, el id de la ficha y si es una versión antigua. */
  const consulta = (tabla: string, expresion: string, condicion: string) => {
    const pasos = camino(tabla);
    if (!pasos.every((p) => NOMBRE_SEGURO.test(p.tabla))) return null;
    const uniones = pasos
      .slice(1)
      .map((p, i) => `JOIN "${p.tabla}" t${i + 1} ON t${i + 1}."id" = t${i}."${pasos[i]!.padre}"`);
    const viejas = pasos
      .map((p, i) => (conLatest.has(p.tabla) ? `t${i}."latest" IS NOT TRUE` : null))
      .filter(Boolean);
    const raiz = pasos[pasos.length - 1]!.tabla;
    return {
      raiz,
      sql: `SELECT ${expresion} AS v, t${pasos.length - 1}."id" AS raiz_id, ${viejas.length ? viejas.join(" OR ") : "false"} AS vieja
              FROM "${tabla}" t0 ${uniones.join(" ")} WHERE ${condicion}`,
    };
  };
  /** Nombre de la ficha para el informe: `_paginas_v` → `paginas`. */
  const fichaDe = (raiz: string) => raiz.replace(/^_(.+)_v$/, "$1");

  // ---- (b) Los documentos de archivo y sus usos.
  const documentos: DocumentoArchivo[] = [];
  const datos = new Map<string, { filename: string; filesize: number }>();
  for (const t of [...tablasArchivo].sort()) {
    if (!NOMBRE_SEGURO.test(t)) continue;
    const objeto = porTabla.get(t)!.has("_objectkey") ? `"_objectkey"` : "NULL";
    for (const f of (
      await c.query(
        `SELECT id, filename, url, ${objeto} AS clave, filesize, created_at FROM "${t}" ORDER BY id`,
      )
    ).rows) {
      const id = Number(f.id);
      documentos.push({
        tabla: t,
        id,
        rutas: nombresDeRegistro({ filename: f.filename, url: f.url, _objectKey: f.clave }).map(
          rutaNormal,
        ),
        creado: new Date(String(f.created_at)),
      });
      datos.set(`${t}:${id}`, {
        filename: String(f.filename ?? ""),
        filesize: Number(f.filesize ?? 0),
      });
    }
  }
  const existe = new Set(documentos.map((d) => `${d.tabla}:${d.id}`));
  const usos = new Map<string, Uso[]>();
  const anotar = (tabla: string, id: number, raiz: string, raizId: unknown, vieja: unknown) => {
    const k = `${tabla}:${id}`;
    if (!existe.has(k) || interna(raiz)) return;
    const uso: Uso = tablasArchivo.has(raiz)
      ? { tipo: "archivo", tabla: raiz, id: Number(raizId) }
      : { tipo: vieja === true ? "version" : "actual", donde: fichaDe(raiz) };
    if (uso.tipo === "archivo" && uso.tabla === tabla && uso.id === id) return;
    (usos.get(k) ?? usos.set(k, []).get(k)!).push(uso);
  };

  // Campos con clave foránea hacia una tabla de archivos.
  let ramas = 0;
  for (const k of claves) {
    if (!tablasArchivo.has(k.destino) || COLUMNAS_PADRE.has(k.columna)) continue;
    if (!NOMBRE_SEGURO.test(k.columna)) continue;
    const q = consulta(k.tabla, `t0."${k.columna}"`, `t0."${k.columna}" IS NOT NULL`);
    if (!q) continue;
    ramas++;
    for (const f of (await c.query(q.sql)).rows)
      anotar(k.destino, Number(f.v), q.raiz, f.raiz_id, f.vieja);
  }
  // Texto enriquecido y campos JSON.
  const json = columnas.filter((x) => x.tipo === "jsonb" && NOMBRE_SEGURO.test(x.columna));
  for (const col of json) {
    const q = consulta(
      col.tabla,
      `t0."${col.columna}"`,
      `jsonb_path_exists(t0."${col.columna}", '$.** ? (exists(@.relationTo) || exists(@.blockType))')`,
    );
    if (!q) continue;
    for (const f of (await c.query(q.sql)).rows) {
      const recorrer = (x: unknown) => {
        if (Array.isArray(x)) return x.forEach(recorrer);
        if (!x || typeof x !== "object") return;
        const o = x as Fila;
        if (typeof o.relationTo === "string") {
          const id = idDe(o.value);
          if (id !== null) anotar(tablaDeSlug(o.relationTo), id, q.raiz, f.raiz_id, f.vieja);
        }
        for (const b of BLOQUES) {
          if (o.blockType !== b.bloque) continue;
          const id = idDe(o[b.campo]);
          if (id !== null) anotar(b.tabla, id, q.raiz, f.raiz_id, f.vieja);
        }
        Object.values(o).forEach(recorrer);
      };
      recorrer(f.v);
    }
  }
  console.log(`Usos revisados: ${ramas} campos con clave foránea y ${json.length} columnas JSON`);

  // URL de archivos escritas a mano en cualquier texto (fuera de las tablas de archivos).
  const escritas = new Map<string, Set<string>>();
  const textos = columnas.filter(
    (x) =>
      ["text", "character varying", "jsonb"].includes(x.tipo) &&
      !tablasArchivo.has(x.tabla) &&
      !interna(x.tabla) &&
      NOMBRE_SEGURO.test(x.tabla) &&
      NOMBRE_SEGURO.test(x.columna),
  );
  for (const x of textos) {
    const filas = (
      await c.query(
        `SELECT "${x.columna}"::text AS v FROM "${x.tabla}"
          WHERE "${x.columna}"::text LIKE '%vercel-storage.com/%' OR "${x.columna}"::text LIKE '%/file/%'`,
      )
    ).rows;
    for (const f of filas) {
      for (const r of rutasEscritas(String(f.v))) {
        const n = nombreBase(r);
        (escritas.get(n) ?? escritas.set(n, new Set()).get(n)!).add(`${x.tabla}.${x.columna}`);
      }
    }
  }
  console.log(
    `Columnas de texto revisadas: ${textos.length}; nombres escritos a mano: ${escritas.size}`,
  );

  await c.query("ROLLBACK");

  // ---- Nombres de fichero en el código (src/), los enlazados a mano.
  const enCodigo = new Set<string>();
  const leer = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) leer(p);
      else if (/\.(tsx?|mjs|js|css|scss)$/.test(e.name)) {
        for (const n of nombresEnTexto(fs.readFileSync(p, "utf8"))) enCodigo.add(n);
      }
    }
  };
  if (!fs.existsSync("src"))
    throw new Error("Ejecútalo desde la raíz del repositorio (falta src/).");
  leer("src");

  // ---- (a) El almacén.
  const ficheros: { ruta: string; size: number; subido: Date }[] = [];
  let cursor: string | undefined;
  let paginas = 0;
  do {
    const p = await list({ token, cursor, limit: 1000 });
    paginas++;
    for (const b of p.blobs)
      ficheros.push({ ruta: rutaNormal(b.pathname), size: b.size, subido: new Date(b.uploadedAt) });
    cursor = p.hasMore ? p.cursor : undefined;
  } while (cursor);
  const tamano = new Map(ficheros.map((f) => [f.ruta, f.size]));
  console.log(`Almacén: ${ficheros.length} ficheros (${paginas} llamada(s) a list)`);

  const deDocumento = new Set(documentos.flatMap((d) => d.rutas));
  const compartido = almacen === ALMACEN_PREVIEW;
  const filasA = ficheros
    .filter((f) => !deDocumento.has(f.ruta))
    .sort((a, b) => a.subido.getTime() - b.subido.getTime())
    .map((f) => {
      const n = nombreBase(f.ruta);
      const v = veredictoFichero({
        escritoEn: [...(escritas.get(n) ?? [])],
        enCodigo: enCodigo.has(n),
        subido: f.subido,
        ahora,
        almacenCompartido: compartido,
      });
      return {
        clase: v.clase,
        motivo: v.motivos.join(" · "),
        ruta: f.ruta,
        bytes: f.size,
        subido: f.subido,
      };
    });

  const enUso = documentosEnUso(documentos, usos);
  const filasB = documentos
    .filter((d) => !enUso.has(`${d.tabla}:${d.id}`))
    .map((d) => {
      const k = `${d.tabla}:${d.id}`;
      const dd = datos.get(k)!;
      const n = dd.filename.toLowerCase();
      const v = veredictoDocumento({
        usos: usos.get(k) ?? [],
        escritoEn: [...(escritas.get(n) ?? [])],
        enCodigo: n !== "" && enCodigo.has(n),
        creado: d.creado,
        ahora,
      });
      const presentes = d.rutas.filter((r, i, a) => tamano.has(r) && a.indexOf(r) === i);
      const bytes = presentes.length
        ? presentes.reduce((s, r) => s + tamano.get(r)!, 0)
        : dd.filesize;
      return {
        clase: v.clase,
        motivo: v.motivos.join(" · "),
        coleccion: d.tabla,
        id: d.id,
        fichero: d.rutas[0] ?? dd.filename,
        bytes,
        enAlmacen: presentes.length ? "sí" : "no",
        creado: d.creado,
      };
    });

  // ---- CSV y resumen.
  const ordenar = <T extends { clase: string }>(xs: T[]) =>
    [...xs].sort((a, b) => (a.clase === b.clase ? 0 : a.clase === "seguro" ? -1 : 1));
  const rutaA = path.join(salida, `huerfanos-ficheros-${entorno}-${sello}.csv`);
  const rutaB = path.join(salida, `huerfanos-documentos-${entorno}-${sello}.csv`);
  fs.writeFileSync(
    rutaA,
    aCsv(
      ["clasificacion", "motivo", "ruta_en_almacen", "bytes", "subido"],
      ordenar(filasA).map((f) => [f.clase, f.motivo, f.ruta, f.bytes, f.subido]),
    ),
  );
  fs.writeFileSync(
    rutaB,
    aCsv(
      ["clasificacion", "motivo", "coleccion", "id", "fichero", "bytes", "en_almacen", "creado"],
      ordenar(filasB).map((f) => [
        f.clase,
        f.motivo,
        f.coleccion,
        f.id,
        f.fichero,
        f.bytes,
        f.enAlmacen,
        f.creado,
      ]),
    ),
  );
  const resumen = (nombre: string, xs: { clase: string; bytes: number }[]) => {
    for (const clase of ["seguro", "dudoso"]) {
      const ys = xs.filter((x) => x.clase === clase);
      console.log(
        `  ${nombre}, ${clase}: ${ys.length} (${mb(ys.reduce((s, x) => s + x.bytes, 0))} MB)`,
      );
    }
  };
  console.log(`(a) Ficheros del almacén sin documento: ${filasA.length}`);
  resumen("ficheros", filasA);
  console.log(`(b) Documentos que nada usa: ${filasB.length} de ${documentos.length}`);
  resumen("documentos", filasB);
  console.log(`CSV: ${rutaA}`);
  console.log(`CSV: ${rutaB}`);
  console.log("SOLO LECTURA: no se ha escrito nada en la base ni en el almacén.");
} catch (error) {
  await c.query("ROLLBACK").catch(() => {});
  throw error;
} finally {
  await c.end();
}
