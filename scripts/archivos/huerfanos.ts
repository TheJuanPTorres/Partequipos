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
 * Cada fila, «seguro» o «dudoso» con su motivo (`src/lib/panel/archivos/huerfanos.ts`). El análisis
 * está en `analisis-huerfanos.ts` (lo comparte el borrado).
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

import { ALMACEN_PREVIEW, almacenDeToken } from "../../src/lib/blob/almacen";
import { partesDeConexion } from "../../src/lib/db/conexion";
import { aCsv, mb } from "../../src/lib/panel/archivos/huerfanos";
import { analizarHuerfanos, type Cliente } from "./analisis-huerfanos";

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

// Antes de conectar: el error de una cadena malformada la lleva entera (con la contraseña).
const host = partesDeConexion(uri)?.host;
if (!host) throw new Error("DATABASE_URI no es una URL válida (no se imprime).");
console.log(`Base: ${host} · almacén: ${almacen} (${entorno})`);

const pg = createRequire(import.meta.url)("pg") as { Client: new (o: object) => Cliente };
const c = new pg.Client({ connectionString: uri });
await c.connect();

try {
  await c.query("BEGIN READ ONLY");
  const a = await analizarHuerfanos(c, { token, almacen, ahora });
  await c.query("ROLLBACK");

  // ---- CSV y resumen.
  const ordenar = <T extends { clase: string }>(xs: T[]) =>
    [...xs].sort((x, y) => (x.clase === y.clase ? 0 : x.clase === "seguro" ? -1 : 1));
  const rutaA = path.join(salida, `huerfanos-ficheros-${entorno}-${sello}.csv`);
  const rutaB = path.join(salida, `huerfanos-documentos-${entorno}-${sello}.csv`);
  fs.writeFileSync(
    rutaA,
    aCsv(
      ["clasificacion", "motivo", "ruta_en_almacen", "bytes", "subido"],
      ordenar(a.sueltos).map((f) => [f.clase, f.motivo, f.ruta, f.bytes, f.subido]),
    ),
  );
  fs.writeFileSync(
    rutaB,
    aCsv(
      ["clasificacion", "motivo", "coleccion", "id", "fichero", "bytes", "en_almacen", "creado"],
      ordenar(a.sinUso).map((f) => [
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
  console.log(`(a) Ficheros del almacén sin documento: ${a.sueltos.length}`);
  resumen("ficheros", a.sueltos);
  console.log(`(b) Documentos que nada usa: ${a.sinUso.length} de ${a.totalDocumentos}`);
  resumen("documentos", a.sinUso);
  console.log(`CSV: ${rutaA}`);
  console.log(`CSV: ${rutaB}`);
  console.log("SOLO LECTURA: no se ha escrito nada en la base ni en el almacén.");
} catch (error) {
  await c.query("ROLLBACK").catch(() => {});
  throw error;
} finally {
  await c.end();
}
