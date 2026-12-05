/**
 * REFERENCIAS A ARCHIVOS QUE YA NO EXISTEN (tanda 30, T1). Comprueba la base y, si hace falta, las
 * quita. Lo ejecuta dirección contra el sitio publicado con su runbook; en el preview, con
 * `npm run preview:ejecutar -- npx tsx scripts/archivos/referencias-muertas.ts SIMULAR`.
 *
 *   SIMULAR                  solo lee (transacción de solo lectura): qué apunta a qué archivo
 *                            inexistente y qué se quitaría. No escribe nada.
 *   APLICAR <copia.json>     quita esas referencias en UNA transacción y guarda antes, en
 *                            <copia.json>, el valor anterior de cada celda tocada.
 *   REVERTIR <copia.json>    devuelve cada celda a su valor anterior, solo si sigue como la dejó
 *                            APLICAR (si alguien la cambió después, la salta y lo dice).
 *
 * Qué mira:
 * 1. Las CLAVES FORÁNEAS hacia las tablas de archivos: tienen que ser `SET NULL` o `CASCADE`, así
 *    Postgres vacía el campo al eliminar el archivo. Una que no lo sea se informa (no se toca).
 * 2. El TEXTO ENRIQUECIDO y los campos JSON (`jsonb`, también los borradores): nodos
 *    `{ relationTo, value }` y bloques «Documento en visor» que apuntan a un archivo inexistente.
 *    Es lo único que puede quedar apuntando a la nada (no tiene clave foránea).
 *
 * La base sale de `DATABASE_URI`. No imprime la cadena de conexión: solo el host.
 */
import fs from "node:fs";
import { createRequire } from "node:module";

import { partesDeConexion } from "../../src/lib/db/conexion";
import { tablaDeSlug } from "../../src/lib/panel/archivos/dondeSeUsa";
import { idDe, quitarReferencias } from "../../src/lib/panel/archivos/referencias";

type Fila = Record<string, unknown>;
type Cliente = {
  connect(): Promise<void>;
  end(): Promise<void>;
  query(texto: string, valores?: unknown[]): Promise<{ rows: Fila[]; rowCount: number | null }>;
};

const BLOQUES = [{ bloque: "documentoVisor", campo: "documento", slug: "documentos" }];
const NOMBRE_SEGURO = /^[a-z_][a-z0-9_]*$/;

const [modoTxt, copia] = process.argv.slice(2);
const modo = (modoTxt ?? "").toUpperCase();
if (!["SIMULAR", "APLICAR", "REVERTIR"].includes(modo)) {
  throw new Error(
    "Uso: referencias-muertas.ts SIMULAR | APLICAR <copia.json> | REVERTIR <copia.json>",
  );
}
if (modo !== "SIMULAR" && !copia) throw new Error(`${modo} necesita la ruta del fichero de copia.`);
const uri = process.env.DATABASE_URI;
if (!uri) throw new Error("Falta DATABASE_URI.");
// Antes de conectar: el error de una cadena malformada (de `new URL` o de `pg`) la lleva entera.
const host = partesDeConexion(uri)?.host;
if (!host) throw new Error("DATABASE_URI no es una URL válida (no se imprime).");

const pg = createRequire(import.meta.url)("pg") as { Client: new (o: object) => Cliente };
const c = new pg.Client({ connectionString: uri });
await c.connect();
console.log(`Base: ${host} · modo ${modo}`);

type Celda = {
  tabla: string;
  columna: string;
  id: string;
  antes: unknown;
  despues: unknown;
  quitadas: number;
};

try {
  if (modo === "REVERTIR") {
    const celdas = JSON.parse(fs.readFileSync(copia!, "utf8")) as Celda[];
    await c.query("BEGIN");
    let devueltas = 0;
    for (const x of celdas) {
      if (!NOMBRE_SEGURO.test(x.tabla) || !NOMBRE_SEGURO.test(x.columna))
        throw new Error("Copia no válida.");
      const r = await c.query(
        `UPDATE "${x.tabla}" SET "${x.columna}" = $1::jsonb WHERE "id"::text = $2 AND "${x.columna}" = $3::jsonb`,
        [JSON.stringify(x.antes), x.id, JSON.stringify(x.despues)],
      );
      if (r.rowCount === 1) devueltas++;
      else
        console.log(
          `  SALTADA ${x.tabla}.${x.columna} fila ${x.id}: ya no está como la dejó APLICAR.`,
        );
    }
    await c.query("COMMIT");
    console.log(`REVERTIR: ${devueltas} de ${celdas.length} celdas devueltas a su valor anterior.`);
  } else {
    await c.query(modo === "SIMULAR" ? "BEGIN READ ONLY" : "BEGIN");

    // Las tablas de archivos: las que tienen `filename` y `mime_type` (colecciones de subidas).
    const tablasArchivo = new Set(
      (
        await c.query(
          `SELECT table_name AS t FROM information_schema.columns WHERE table_schema = current_schema()
             AND column_name IN ('filename', 'mime_type') GROUP BY table_name HAVING count(*) = 2`,
        )
      ).rows.map((f) => String(f.t)),
    );
    console.log(`Tablas de archivos: ${[...tablasArchivo].sort().join(", ")}`);

    // 1. Claves foráneas hacia ellas.
    const claves = (
      await c.query(
        `SELECT t.relname AS tabla, a.attname AS columna, d.relname AS destino, c.confdeltype AS accion
           FROM pg_constraint c JOIN pg_class t ON t.oid = c.conrelid JOIN pg_class d ON d.oid = c.confrelid
           JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
          WHERE c.contype = 'f' AND c.connamespace = current_schema()::regnamespace`,
      )
    ).rows.filter((f) => tablasArchivo.has(String(f.destino)));
    const raras = claves.filter((f) => !["n", "c"].includes(String(f.accion)));
    console.log(
      `1. Claves foráneas hacia archivos: ${claves.length}; sin SET NULL ni CASCADE: ${raras.length}`,
    );
    for (const f of raras)
      console.log(`   AVISO ${f.tabla}.${f.columna} → ${f.destino} (acción ${f.accion})`);

    // Los ids que existen, por tabla de archivos.
    const existen = new Map<string, Set<number>>();
    for (const t of tablasArchivo) {
      if (!NOMBRE_SEGURO.test(t)) continue;
      existen.set(
        t,
        new Set((await c.query(`SELECT id FROM "${t}"`)).rows.map((f) => Number(f.id))),
      );
    }

    // 2. El JSON.
    const columnas = (
      await c.query(
        `SELECT table_name AS t, column_name AS c FROM information_schema.columns
          WHERE table_schema = current_schema() AND data_type = 'jsonb' ORDER BY 1, 2`,
      )
    ).rows.map((f) => ({ tabla: String(f.t), columna: String(f.c) }));

    const celdas: Celda[] = [];
    let muertas = 0;
    for (const col of columnas) {
      if (!NOMBRE_SEGURO.test(col.tabla) || !NOMBRE_SEGURO.test(col.columna)) continue;
      const filas = (
        await c.query(
          `SELECT "id"::text AS id, "${col.columna}" AS v FROM "${col.tabla}"
            WHERE jsonb_path_exists("${col.columna}", '$.** ? (exists(@.relationTo) || exists(@.blockType))')`,
        )
      ).rows;
      for (const f of filas) {
        // Qué archivos inexistentes nombra esta celda, por colección.
        const porSlug = new Map<string, Set<number>>();
        const recorrer = (x: unknown) => {
          if (Array.isArray(x)) return x.forEach(recorrer);
          if (!x || typeof x !== "object") return;
          const o = x as Fila;
          if (typeof o.relationTo === "string") {
            const tabla = tablaDeSlug(o.relationTo);
            const id = idDe(o.value);
            if (existen.has(tabla) && id !== null && !existen.get(tabla)!.has(id)) {
              (
                porSlug.get(o.relationTo) ?? porSlug.set(o.relationTo, new Set()).get(o.relationTo)!
              ).add(id);
            }
          }
          for (const b of BLOQUES) {
            if (o.blockType !== b.bloque) continue;
            const id = idDe(o[b.campo]);
            if (id !== null && !existen.get(tablaDeSlug(b.slug))?.has(id)) {
              (porSlug.get(b.slug) ?? porSlug.set(b.slug, new Set()).get(b.slug)!).add(id);
            }
          }
          Object.values(o).forEach(recorrer);
        };
        recorrer(f.v);
        if (!porSlug.size) continue;
        let valor: unknown = f.v;
        let quitadas = 0;
        for (const [slug, ids] of porSlug) {
          const r = quitarReferencias(valor, {
            slug,
            ids,
            bloques: BLOQUES.filter((b) => b.slug === slug),
          });
          valor = r.valor;
          quitadas += r.quitadas;
        }
        muertas += quitadas;
        const lista = [...porSlug].map(([s, ids]) => `${s} ${[...ids].join(",")}`).join(" · ");
        console.log(
          `   MUERTA ${col.tabla}.${col.columna} fila ${String(f.id)}: ${lista} (${quitadas} nodo(s))`,
        );
        celdas.push({
          tabla: col.tabla,
          columna: col.columna,
          id: String(f.id),
          antes: f.v,
          despues: valor,
          quitadas,
        });
      }
    }
    console.log(
      `2. Columnas JSON revisadas: ${columnas.length}; referencias muertas: ${muertas} en ${celdas.length} celda(s)`,
    );

    if (modo === "SIMULAR") {
      await c.query("ROLLBACK");
      console.log(
        muertas
          ? "SIMULAR: no se escribió nada. APLICAR las quitaría."
          : "SIMULAR: todo en orden, nada que quitar.",
      );
    } else {
      fs.writeFileSync(copia!, JSON.stringify(celdas, null, 1));
      for (const x of celdas) {
        await c.query(
          `UPDATE "${x.tabla}" SET "${x.columna}" = $1::jsonb WHERE "id"::text = $2 AND "${x.columna}" = $3::jsonb`,
          [JSON.stringify(x.despues), x.id, JSON.stringify(x.antes)],
        );
      }
      await c.query("COMMIT");
      console.log(
        `APLICAR: ${muertas} referencias quitadas en ${celdas.length} celda(s). Copia en ${copia}.`,
      );
    }
  }
} catch (error) {
  await c.query("ROLLBACK").catch(() => {});
  throw error;
} finally {
  await c.end();
}
