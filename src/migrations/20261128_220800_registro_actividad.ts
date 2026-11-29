import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_registro_actividad_accion" AS ENUM('crear', 'editar', 'publicar', 'despublicar', 'borrar', 'inicio-sesion');
  CREATE TYPE "public"."enum_registro_actividad_tipo" AS ENUM('coleccion', 'global');
  CREATE TABLE "registro_actividad" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"accion" "enum_registro_actividad_accion" NOT NULL,
  	"tipo" "enum_registro_actividad_tipo" DEFAULT 'coleccion' NOT NULL,
  	"coleccion" varchar NOT NULL,
  	"documento_id" varchar,
  	"titulo" varchar,
  	"campos" jsonb,
  	"usuario_id" integer,
  	"rol" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "registro_actividad_id" integer;
  ALTER TABLE "registro_actividad" ADD CONSTRAINT "registro_actividad_usuario_id_users_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "registro_actividad_coleccion_idx" ON "registro_actividad" USING btree ("coleccion");
  CREATE INDEX "registro_actividad_usuario_idx" ON "registro_actividad" USING btree ("usuario_id");
  CREATE INDEX "registro_actividad_updated_at_idx" ON "registro_actividad" USING btree ("updated_at");
  CREATE INDEX "registro_actividad_created_at_idx" ON "registro_actividad" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_registro_actividad_fk" FOREIGN KEY ("registro_actividad_id") REFERENCES "public"."registro_actividad"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_registro_actividad_id_idx" ON "payload_locked_documents_rels" USING btree ("registro_actividad_id");`)
}

// La reversión lleva IF EXISTS: el DROP TABLE … CASCADE ya se lleva la clave foránea y el índice
// de `payload_locked_documents_rels` (como en `20261014_020810_marcas_usada`).
export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "registro_actividad" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "registro_actividad" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_registro_actividad_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_registro_actividad_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "registro_actividad_id";
  DROP TYPE "public"."enum_registro_actividad_accion";
  DROP TYPE "public"."enum_registro_actividad_tipo";`)
}
