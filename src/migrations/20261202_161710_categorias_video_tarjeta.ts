import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

/*
 * «Vídeo de la tarjeta» en las categorías técnicas (tanda 27, t6). Solo esquema.
 *
 * IDEMPOTENTE (aprobado por dirección, 2026-12-01): la rama `preview` de Neon ya tiene la columna,
 * de la versión anterior de esta migración (20261201_200053, regenerada aquí encima de
 * 20261201_222639). Las mismas tres sentencias que genera `migrate:create`, con IF NOT EXISTS /
 * IF EXISTS para que se apliquen igual en una base que ya las tenga y en una nueva.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "categorias_tecnicas" ADD COLUMN IF NOT EXISTS "video_tarjeta_id" integer;
  DO $$ BEGIN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'categorias_tecnicas_video_tarjeta_id_videos_id_fk'
    ) THEN
      ALTER TABLE "categorias_tecnicas" ADD CONSTRAINT "categorias_tecnicas_video_tarjeta_id_videos_id_fk" FOREIGN KEY ("video_tarjeta_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;
    END IF;
  END $$;
  CREATE INDEX IF NOT EXISTS "categorias_tecnicas_video_tarjeta_idx" ON "categorias_tecnicas" USING btree ("video_tarjeta_id");`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "categorias_tecnicas" DROP CONSTRAINT IF EXISTS "categorias_tecnicas_video_tarjeta_id_videos_id_fk";
  DROP INDEX IF EXISTS "categorias_tecnicas_video_tarjeta_idx";
  ALTER TABLE "categorias_tecnicas" DROP COLUMN IF EXISTS "video_tarjeta_id";`);
}
