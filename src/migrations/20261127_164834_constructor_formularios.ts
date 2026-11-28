import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_formularios_campos_tipo" AS ENUM('texto', 'correo', 'telefono', 'numero', 'area', 'lista', 'opciones', 'si-no', 'casilla');
  CREATE TYPE "public"."enum_formularios_campos_ancho" AS ENUM('completo', 'medio');
  CREATE TABLE "formularios_campos_opciones" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"etiqueta" varchar,
  	"valor" varchar
  );
  
  CREATE TABLE "formularios_campos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tipo" "enum_formularios_campos_tipo" DEFAULT 'texto' NOT NULL,
  	"etiqueta" varchar NOT NULL,
  	"obligatorio" boolean DEFAULT false,
  	"ancho" "enum_formularios_campos_ancho" DEFAULT 'completo',
  	"clave" varchar,
  	"ayuda" varchar
  );
  
  CREATE TABLE "formularios" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titulo" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"activo" boolean DEFAULT true,
  	"descripcion" varchar,
  	"texto_boton" varchar,
  	"mensaje_exito" varchar,
  	"terminos_activos" boolean DEFAULT false,
  	"terminos_texto" varchar,
  	"terminos_enlace" varchar,
  	"correo_aviso" varchar,
  	"actualizado_por_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "respuestas_formularios_valores" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"etiqueta" varchar,
  	"valor" varchar,
  	"clave" varchar,
  	"tipo" varchar
  );
  
  CREATE TABLE "respuestas_formularios" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"formulario_id" integer NOT NULL,
  	"formulario_titulo" varchar,
  	"autorizacion_datos" boolean,
  	"autorizacion_texto" varchar,
  	"terminos_aceptados" boolean,
  	"terminos_texto" varchar,
  	"origen" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "paginas_blocks_formulario" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ancla" varchar,
  	"antetitulo" varchar,
  	"titulo" varchar,
  	"formulario_id" integer,
  	"block_name" varchar
  );
  
  CREATE TABLE "_paginas_v_blocks_formulario" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ancla" varchar,
  	"antetitulo" varchar,
  	"titulo" varchar,
  	"formulario_id" integer,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "formularios_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "respuestas_formularios_id" integer;
  ALTER TABLE "formularios_campos_opciones" ADD CONSTRAINT "formularios_campos_opciones_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."formularios_campos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "formularios_campos" ADD CONSTRAINT "formularios_campos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."formularios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "formularios" ADD CONSTRAINT "formularios_actualizado_por_id_users_id_fk" FOREIGN KEY ("actualizado_por_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "respuestas_formularios_valores" ADD CONSTRAINT "respuestas_formularios_valores_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."respuestas_formularios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "respuestas_formularios" ADD CONSTRAINT "respuestas_formularios_formulario_id_formularios_id_fk" FOREIGN KEY ("formulario_id") REFERENCES "public"."formularios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "paginas_blocks_formulario" ADD CONSTRAINT "paginas_blocks_formulario_formulario_id_formularios_id_fk" FOREIGN KEY ("formulario_id") REFERENCES "public"."formularios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "paginas_blocks_formulario" ADD CONSTRAINT "paginas_blocks_formulario_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."paginas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_paginas_v_blocks_formulario" ADD CONSTRAINT "_paginas_v_blocks_formulario_formulario_id_formularios_id_fk" FOREIGN KEY ("formulario_id") REFERENCES "public"."formularios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_paginas_v_blocks_formulario" ADD CONSTRAINT "_paginas_v_blocks_formulario_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_paginas_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "formularios_campos_opciones_order_idx" ON "formularios_campos_opciones" USING btree ("_order");
  CREATE INDEX "formularios_campos_opciones_parent_id_idx" ON "formularios_campos_opciones" USING btree ("_parent_id");
  CREATE INDEX "formularios_campos_order_idx" ON "formularios_campos" USING btree ("_order");
  CREATE INDEX "formularios_campos_parent_id_idx" ON "formularios_campos" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "formularios_slug_idx" ON "formularios" USING btree ("slug");
  CREATE INDEX "formularios_actualizado_por_idx" ON "formularios" USING btree ("actualizado_por_id");
  CREATE INDEX "formularios_updated_at_idx" ON "formularios" USING btree ("updated_at");
  CREATE INDEX "formularios_created_at_idx" ON "formularios" USING btree ("created_at");
  CREATE INDEX "respuestas_formularios_valores_order_idx" ON "respuestas_formularios_valores" USING btree ("_order");
  CREATE INDEX "respuestas_formularios_valores_parent_id_idx" ON "respuestas_formularios_valores" USING btree ("_parent_id");
  CREATE INDEX "respuestas_formularios_formulario_idx" ON "respuestas_formularios" USING btree ("formulario_id");
  CREATE INDEX "respuestas_formularios_updated_at_idx" ON "respuestas_formularios" USING btree ("updated_at");
  CREATE INDEX "respuestas_formularios_created_at_idx" ON "respuestas_formularios" USING btree ("created_at");
  CREATE INDEX "paginas_blocks_formulario_order_idx" ON "paginas_blocks_formulario" USING btree ("_order");
  CREATE INDEX "paginas_blocks_formulario_parent_id_idx" ON "paginas_blocks_formulario" USING btree ("_parent_id");
  CREATE INDEX "paginas_blocks_formulario_path_idx" ON "paginas_blocks_formulario" USING btree ("_path");
  CREATE INDEX "paginas_blocks_formulario_formulario_idx" ON "paginas_blocks_formulario" USING btree ("formulario_id");
  CREATE INDEX "_paginas_v_blocks_formulario_order_idx" ON "_paginas_v_blocks_formulario" USING btree ("_order");
  CREATE INDEX "_paginas_v_blocks_formulario_parent_id_idx" ON "_paginas_v_blocks_formulario" USING btree ("_parent_id");
  CREATE INDEX "_paginas_v_blocks_formulario_path_idx" ON "_paginas_v_blocks_formulario" USING btree ("_path");
  CREATE INDEX "_paginas_v_blocks_formulario_formulario_idx" ON "_paginas_v_blocks_formulario" USING btree ("formulario_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_formularios_fk" FOREIGN KEY ("formularios_id") REFERENCES "public"."formularios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_respuestas_formularios_fk" FOREIGN KEY ("respuestas_formularios_id") REFERENCES "public"."respuestas_formularios"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_formularios_id_idx" ON "payload_locked_documents_rels" USING btree ("formularios_id");
  CREATE INDEX "payload_locked_documents_rels_respuestas_formularios_id_idx" ON "payload_locked_documents_rels" USING btree ("respuestas_formularios_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "formularios_campos_opciones" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "formularios_campos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "formularios" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "respuestas_formularios_valores" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "respuestas_formularios" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "paginas_blocks_formulario" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_paginas_v_blocks_formulario" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "formularios_campos_opciones" CASCADE;
  DROP TABLE "formularios_campos" CASCADE;
  DROP TABLE "formularios" CASCADE;
  DROP TABLE "respuestas_formularios_valores" CASCADE;
  DROP TABLE "respuestas_formularios" CASCADE;
  DROP TABLE "paginas_blocks_formulario" CASCADE;
  DROP TABLE "_paginas_v_blocks_formulario" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_formularios_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_respuestas_formularios_fk";
  
  DROP INDEX "payload_locked_documents_rels_formularios_id_idx";
  DROP INDEX "payload_locked_documents_rels_respuestas_formularios_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "formularios_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "respuestas_formularios_id";
  DROP TYPE "public"."enum_formularios_campos_tipo";
  DROP TYPE "public"."enum_formularios_campos_ancho";`)
}
