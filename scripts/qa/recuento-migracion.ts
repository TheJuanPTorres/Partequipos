/**
 * Recuento por colección en la base del PREVIEW (informe de pruebas, §2.8). SOLO LEE: un
 * `SELECT count(*)` por tabla, con `pg` y sin Payload. Imprime solo números.
 *
 *   npm run preview:ejecutar -- npx tsx scripts/qa/recuento-migracion.ts
 */
import { Client } from "pg";

import { puedeTocarHeroDePrueba } from "../../src/lib/portada/heroPrueba";

const guarda = puedeTocarHeroDePrueba(process.env.DATABASE_URI, process.env.BLOB_READ_WRITE_TOKEN);
if (!guarda.permitido) {
  const e = new Error(`[recuento] ✗ NO se hace nada: ${guarda.motivo}`);
  e.stack = e.message;
  throw e;
}

const TABLAS = [
  "articulos",
  "paginas",
  "marcas",
  "tipos_equipo",
  "modelos_repuesto",
  "categorias_tecnicas",
  "marcas_maquinaria",
  "tipos_maquinaria",
  "categorias_maquinaria",
  "equipos_nuevos",
  "marcas_usada",
  "categorias_usada",
  "equipos_usados",
  "marcas_lubricante",
  "categorias_lubricante",
  "documentos",
  "redirects",
];

const cliente = new Client({
  connectionString: process.env.DATABASE_URI,
  connectionTimeoutMillis: 20000,
});
await cliente.connect();
for (const tabla of TABLAS) {
  const { rows } = await cliente.query<{ n: string }>(`SELECT count(*) AS n FROM "${tabla}"`);
  process.stdout.write(`${tabla}: ${rows[0]?.n ?? "?"}\n`);
}
await cliente.end();
