import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

/*
 * «Nombre · Marca» en los tipos de equipo (campo `etiqueta`, título del tipo en el panel).
 * Aprobado por JP (2026-12-02): hay un tipo con el mismo nombre por marca (cuatro «Miniexcavadora») y
 * el selector «Tipo de equipo» no los distinguía.
 *
 * Esquema: una columna de texto. Datos: relleno de los tipos que ya existen, con SQL explícito (§3.5),
 * solo donde la etiqueta está vacía y la marca existe: no pisa nada ni borra nada.
 *
 * IDEMPOTENTE: IF NOT EXISTS / IF EXISTS, y el relleno solo toca filas con la etiqueta vacía, así que
 * se aplica igual en una base nueva, en una que ya tenga la columna y si se repite.
 * Misma regla que `componerEtiqueta`: «<nombre> · <marca>» (recortados); sin marca, el nombre solo.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "tipos_equipo" ADD COLUMN IF NOT EXISTS "etiqueta" varchar;
  UPDATE "tipos_equipo" AS t
    SET "etiqueta" = btrim(t."nombre") || ' · ' || btrim(m."nombre")
    FROM "marcas" AS m
    WHERE m."id" = t."marca_id"
      AND (t."etiqueta" IS NULL OR t."etiqueta" = '')
      AND btrim(t."nombre") <> ''
      AND btrim(m."nombre") <> '';
  UPDATE "tipos_equipo" AS t
    SET "etiqueta" = btrim(t."nombre")
    WHERE (t."etiqueta" IS NULL OR t."etiqueta" = '')
      AND btrim(t."nombre") <> '';`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "tipos_equipo" DROP COLUMN IF EXISTS "etiqueta";`);
}
