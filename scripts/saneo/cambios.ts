/**
 * SANEAMIENTO, CAMBIOS APROBADOS (2026-12-05). Dos cambios de datos, y nada más:
 *
 *   1. Los dos enlaces `http://` de «Nosotros» pasan a `https://` (en la página y en su última
 *      versión, que es la que abre el panel).
 *   2. La página de pruebas «Demo código» (`/openhous/`) se DESPUBLICA: pasa a borrador. No se
 *      borra.
 *
 *   npx tsx scripts/saneo/cambios.ts SIMULAR
 *   npx tsx scripts/saneo/cambios.ts APLICAR  <copia.json>   (fichero nuevo: no puede existir)
 *   npx tsx scripts/saneo/cambios.ts DESHACER <copia.json>   (el que escribió APLICAR)
 *
 * SIMULAR trabaja en una transacción de solo lectura. APLICAR escribe la COPIA PREVIA de cada
 * celda antes de confirmar, y cada escritura exige que la celda siga como se leyó. DESHACER
 * devuelve cada celda a su valor de antes, solo si sigue como la dejó APLICAR; si alguien la
 * cambió después, para sin tocar nada.
 *
 * Solo puede escribir en las celdas de `CELDAS` (`src/lib/saneo/cambios.ts`). No revalida el
 * sitio: eso lo hace el runbook después (POST /api/revalidar/).
 *
 * La base sale de `DATABASE_URI`. No imprime la cadena de conexión: solo el host. APLICAR y
 * DESHACER exigen además `SANEO_HOST_ESPERADO` (el host de la base, o su primer segmento, que
 * escribe a mano quien ejecuta el runbook): si falta o no es el de la cadena, para sin conectar.
 */
import fs from "node:fs";
import { createRequire } from "node:module";

import {
  aHttps,
  type Cambio,
  celdaDe,
  CELDAS,
  ENLACES_A_HTTPS,
  PAGINA_DEMO,
  cadenaDesviada,
  hostNoEsperado,
  validarCopia,
} from "../../src/lib/saneo/cambios";
import { codigoDeError, hostDeLaBase } from "../../src/lib/saneo/inventario";

type Fila = Record<string, unknown>;
type Cliente = {
  connect(): Promise<void>;
  end(): Promise<void>;
  query(texto: string, valores?: unknown[]): Promise<{ rows: Fila[]; rowCount: number | null }>;
};

const MODOS = ["SIMULAR", "APLICAR", "DESHACER"] as const;
const [modo, copia] = process.argv.slice(2) as [(typeof MODOS)[number] | undefined, string?];
if (!modo || !MODOS.includes(modo)) {
  throw new Error("Uso: cambios.ts SIMULAR | APLICAR <copia.json> | DESHACER <copia.json>");
}
if (modo !== "SIMULAR" && !copia) throw new Error(`${modo} necesita el fichero de la copia.`);
if (modo === "APLICAR" && fs.existsSync(copia!)) {
  throw new Error("El fichero de la copia ya existe: APLICAR no pisa una copia anterior.");
}
if (modo === "DESHACER" && !fs.existsSync(copia!)) {
  throw new Error("No encuentro el fichero de la copia.");
}
const uri = process.env.DATABASE_URI;
if (!uri) throw new Error("Falta DATABASE_URI.");
const host = hostDeLaBase(uri);
// GUARDA DE LA BASE: para escribir, quien lo lanza tiene que haber dicho a qué base va
// (`SANEO_HOST_ESPERADO`: el host, o su primer segmento) y tiene que ser la de la cadena. Se
// comprueba ANTES de conectar. SIMULAR solo lee y no la exige.
if (modo !== "SIMULAR") {
  // Y la cadena no puede llevar parámetros que manden la conexión a otro sitio que ese host.
  const motivo = cadenaDesviada(uri) ?? hostNoEsperado(host, process.env.SANEO_HOST_ESPERADO);
  if (motivo) throw new Error(`PARA: ${motivo} No se ha conectado ni escrito nada.`);
}

const pg = createRequire(import.meta.url)("pg") as { Client: new (o: object) => Cliente };
let c: Cliente;
try {
  c = new pg.Client({ connectionString: uri });
  await c.connect();
} catch (error) {
  // Sin el mensaje del original: el de Postgres nombra al usuario o la base.
  throw new Error(`No se pudo conectar a ${host} (código ${codigoDeError(error)}).`);
}
console.log(`Base: ${host} · ${modo}`);

/** Escribe una celda permitida, solo si sigue valiendo `esperado`. Tiene que tocar UNA fila. */
async function escribir(x: Cambio, nuevo: string, esperado: string): Promise<void> {
  const celda = celdaDe(x.tabla, x.columna);
  if (!celda) throw new Error(`Celda no permitida: ${x.tabla}.${x.columna}`);
  const r = await c.query(
    `UPDATE "${celda.tabla}" SET "${celda.columna}" = $1::"${celda.conversion}"
      WHERE "id"::text = $2 AND "${celda.columna}" = $3::"${celda.conversion}"`,
    [nuevo, x.id, esperado],
  );
  if (r.rowCount !== 1) {
    throw new Error(
      `${celda.tabla}.${celda.columna} fila ${x.id}: no tiene el valor esperado (alguien la cambió, o ya estaba hecho). No se ha escrito NADA.`,
    );
  }
}

try {
  if (modo === "DESHACER") {
    const cambios = validarCopia(JSON.parse(fs.readFileSync(copia!, "utf8")));
    await c.query("BEGIN");
    for (const x of cambios) {
      await escribir(x, x.antes, x.despues);
      console.log(`   DEVUELTA ${x.tabla}.${x.columna} fila ${x.id} (${x.motivo})`);
    }
    await c.query("COMMIT");
    console.log(`DESHACER: ${cambios.length} celda(s) devueltas a su valor de antes.`);
  } else {
    await c.query(modo === "SIMULAR" ? "BEGIN READ ONLY" : "BEGIN");
    const cambios: Cambio[] = [];

    // Los tipos de estado existen y admiten los dos valores (solo lee): si el esquema cambió,
    // falla aquí, también en SIMULAR, y no a mitad de APLICAR.
    for (const celda of CELDAS) {
      if (celda.conversion === "jsonb") continue;
      await c.query(`SELECT $1::"${celda.conversion}", $2::"${celda.conversion}"`, [
        "published",
        "draft",
      ]);
    }

    // ------------------------------------------------------------ 1. Enlaces a https
    const patron = ENLACES_A_HTTPS.map((e) => `%${e}%`);
    const bloques = [
      {
        tabla: "paginas_blocks_presentacion_imagen",
        sql: `SELECT "id"::text AS id, "texto"::text AS v FROM "paginas_blocks_presentacion_imagen"
               WHERE "texto"::text LIKE ANY($1::text[]) ORDER BY 1`,
        motivo: "enlace a https (página)",
      },
      {
        // De las versiones, solo la última de cada página: es la que abre el panel.
        tabla: "_paginas_blocks_pres_imagen_v",
        sql: `SELECT b."id"::text AS id, b."texto"::text AS v FROM "_paginas_blocks_pres_imagen_v" b
               JOIN "_paginas_v" v ON v."id" = b."_parent_id" AND v."latest" = true
               WHERE b."texto"::text LIKE ANY($1::text[]) ORDER BY 1`,
        motivo: "enlace a https (última versión)",
      },
    ];
    for (const b of bloques) {
      for (const f of (await c.query(b.sql, [patron])).rows) {
        const hecho = aHttps(String(f.v));
        if (!hecho) continue;
        cambios.push({
          tabla: b.tabla,
          columna: "texto",
          id: String(f.id),
          antes: String(f.v),
          despues: hecho.texto,
          motivo: `${b.motivo}: ${hecho.cambiados} enlace(s)`,
        });
      }
    }
    console.log(`1. Enlaces http:// de «Nosotros»: ${cambios.length} celda(s) por cambiar`);

    // ------------------------------------------------------------ 2. Despublicar «Demo código»
    const paginas = (
      await c.query(
        `SELECT "id"::text AS id, "_status"::text AS estado FROM "paginas"
          WHERE "slug" = $1 AND "titulo" = $2`,
        [PAGINA_DEMO.slug, PAGINA_DEMO.titulo],
      )
    ).rows;
    if (paginas.length > 1) throw new Error("Hay más de una página «Demo código»: PARA.");
    const antesDeLaDemo = cambios.length;
    const demo = paginas[0];
    if (!demo) {
      console.log("2. «Demo código»: no existe con esa dirección y ese título. Nada que hacer.");
    } else if (demo.estado !== "published") {
      console.log(`2. «Demo código» (página ${String(demo.id)}): ya no está publicada.`);
    } else {
      cambios.push({
        tabla: "paginas",
        columna: "_status",
        id: String(demo.id),
        antes: "published",
        despues: "draft",
        motivo: "despublicar «Demo código»",
      });
      const versiones = (
        await c.query(
          `SELECT "id"::text AS id FROM "_paginas_v"
            WHERE "parent_id"::text = $1 AND "latest" = true AND "version__status"::text = 'published'`,
          [String(demo.id)],
        )
      ).rows;
      for (const v of versiones) {
        cambios.push({
          tabla: "_paginas_v",
          columna: "version__status",
          id: String(v.id),
          antes: "published",
          despues: "draft",
          motivo: "despublicar «Demo código» (última versión)",
        });
      }
      console.log(
        `2. «Demo código» (página ${String(demo.id)}): publicada; ${cambios.length - antesDeLaDemo} celda(s) por cambiar`,
      );
    }

    for (const x of cambios) {
      const resumen = x.columna === "texto" ? "http:// → https://" : `${x.antes} → ${x.despues}`;
      console.log(`   ${x.tabla}.${x.columna} fila ${x.id}: ${resumen} (${x.motivo})`);
    }

    if (modo === "SIMULAR") {
      await c.query("ROLLBACK");
      console.log(
        cambios.length
          ? `SIMULAR: no se escribió nada. APLICAR cambiaría ${cambios.length} celda(s).`
          : "SIMULAR: nada que cambiar.",
      );
    } else if (!cambios.length) {
      await c.query("ROLLBACK");
      console.log("APLICAR: nada que cambiar. No se escribió nada ni se creó la copia.");
    } else {
      for (const x of cambios) await escribir(x, x.despues, x.antes);
      // La copia, ANTES de confirmar: si no se puede escribir, no se confirma nada.
      fs.writeFileSync(copia!, JSON.stringify(cambios, null, 1), { flag: "wx" });
      await c.query("COMMIT");
      console.log(`APLICAR: ${cambios.length} celda(s) cambiadas. Copia previa en ${copia}`);
    }
  }
} catch (error) {
  await c.query("ROLLBACK").catch(() => {});
  throw error;
} finally {
  // Sin dejar que un fallo al cerrar la conexión parezca un fallo del cambio (ya confirmado).
  await c.end().catch(() => {});
}
