import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "categorias_tecnicas" ADD COLUMN "video_tarjeta_id" integer;
  ALTER TABLE "categorias_tecnicas" ADD CONSTRAINT "categorias_tecnicas_video_tarjeta_id_videos_id_fk" FOREIGN KEY ("video_tarjeta_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "categorias_tecnicas_video_tarjeta_idx" ON "categorias_tecnicas" USING btree ("video_tarjeta_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "categorias_tecnicas" DROP CONSTRAINT "categorias_tecnicas_video_tarjeta_id_videos_id_fk";
  
  DROP INDEX "categorias_tecnicas_video_tarjeta_idx";
  ALTER TABLE "categorias_tecnicas" DROP COLUMN "video_tarjeta_id";`)
}
