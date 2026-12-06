import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
/** * Global «Soporte» (correo y WhatsApp de soporte de «Acerca del sitio»). SOLO AÑADE una tabla * vacía: no toca ninguna existente ni siembra datos (el contacto lo escribe el Administrador en * el panel). */

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "soporte" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"correo" varchar,
  	"whatsapp" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  `)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE IF EXISTS "soporte" CASCADE;`)
}
