import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "media" ADD COLUMN "_objectkey" varchar;
  ALTER TABLE "documentos" ADD COLUMN "_objectkey" varchar;
  ALTER TABLE "videos" ADD COLUMN "_objectkey" varchar;
  ALTER TABLE "animaciones" ADD COLUMN "_objectkey" varchar;
  ALTER TABLE "fuentes" ADD COLUMN "_objectkey" varchar;
  ALTER TABLE "users" ADD COLUMN "reset_password_requested_at" timestamp(3) with time zone;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "media" DROP COLUMN "_objectkey";
  ALTER TABLE "documentos" DROP COLUMN "_objectkey";
  ALTER TABLE "videos" DROP COLUMN "_objectkey";
  ALTER TABLE "animaciones" DROP COLUMN "_objectkey";
  ALTER TABLE "fuentes" DROP COLUMN "_objectkey";
  ALTER TABLE "users" DROP COLUMN "reset_password_requested_at";`)
}
