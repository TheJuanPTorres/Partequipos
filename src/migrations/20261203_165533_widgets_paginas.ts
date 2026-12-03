import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/*
 * WIDGETS INTERACTIVOS Y CABECERA/PIE OCULTABLES (tanda 28, tarea 2): la lista «Widgets
 * interactivos» de las páginas, el bloque «Widget» (con sus tablas de versiones), «Mostrar la
 * cabecera / el pie del sitio» y el permiso «Puede usar JavaScript». Solo esquema; las casillas
 * nacen marcadas (DEFAULT true) y el permiso desmarcado. IDEMPOTENTE (IF NOT EXISTS / IF EXISTS):
 * el preview ya tiene estas tablas de la versión anterior (20261202_213904).
 */

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "paginas_blocks_widget" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ancla" varchar,
  	"nombre" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE IF NOT EXISTS "paginas_widgets" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nombre" varchar,
  	"titulo" varchar,
  	"html" varchar,
  	"css" varchar,
  	"js" varchar,
  	"alto_inicial" numeric DEFAULT 320
  );
  
  CREATE TABLE IF NOT EXISTS "_paginas_v_blocks_widget" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ancla" varchar,
  	"nombre" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE IF NOT EXISTS "_paginas_v_version_widgets" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"nombre" varchar,
  	"titulo" varchar,
  	"html" varchar,
  	"css" varchar,
  	"js" varchar,
  	"alto_inicial" numeric DEFAULT 320,
  	"_uuid" varchar
  );
  
  ALTER TABLE "paginas" ADD COLUMN IF NOT EXISTS "mostrar_cabecera" boolean DEFAULT true;
  ALTER TABLE "paginas" ADD COLUMN IF NOT EXISTS "mostrar_pie" boolean DEFAULT true;
  ALTER TABLE "_paginas_v" ADD COLUMN IF NOT EXISTS "version_mostrar_cabecera" boolean DEFAULT true;
  ALTER TABLE "_paginas_v" ADD COLUMN IF NOT EXISTS "version_mostrar_pie" boolean DEFAULT true;
  ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "puede_usar_javascript" boolean DEFAULT false;
  DO $$ BEGIN
  ALTER TABLE "paginas_blocks_widget" ADD CONSTRAINT "paginas_blocks_widget_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."paginas"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END $$;
  DO $$ BEGIN
  ALTER TABLE "paginas_widgets" ADD CONSTRAINT "paginas_widgets_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."paginas"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END $$;
  DO $$ BEGIN
  ALTER TABLE "_paginas_v_blocks_widget" ADD CONSTRAINT "_paginas_v_blocks_widget_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_paginas_v"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END $$;
  DO $$ BEGIN
  ALTER TABLE "_paginas_v_version_widgets" ADD CONSTRAINT "_paginas_v_version_widgets_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_paginas_v"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END $$;
  CREATE INDEX IF NOT EXISTS "paginas_blocks_widget_order_idx" ON "paginas_blocks_widget" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "paginas_blocks_widget_parent_id_idx" ON "paginas_blocks_widget" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "paginas_blocks_widget_path_idx" ON "paginas_blocks_widget" USING btree ("_path");
  CREATE INDEX IF NOT EXISTS "paginas_widgets_order_idx" ON "paginas_widgets" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "paginas_widgets_parent_id_idx" ON "paginas_widgets" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "_paginas_v_blocks_widget_order_idx" ON "_paginas_v_blocks_widget" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "_paginas_v_blocks_widget_parent_id_idx" ON "_paginas_v_blocks_widget" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "_paginas_v_blocks_widget_path_idx" ON "_paginas_v_blocks_widget" USING btree ("_path");
  CREATE INDEX IF NOT EXISTS "_paginas_v_version_widgets_order_idx" ON "_paginas_v_version_widgets" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "_paginas_v_version_widgets_parent_id_idx" ON "_paginas_v_version_widgets" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE IF EXISTS "paginas_blocks_widget" CASCADE;
  DROP TABLE IF EXISTS "paginas_widgets" CASCADE;
  DROP TABLE IF EXISTS "_paginas_v_blocks_widget" CASCADE;
  DROP TABLE IF EXISTS "_paginas_v_version_widgets" CASCADE;
  ALTER TABLE "paginas" DROP COLUMN IF EXISTS "mostrar_cabecera";
  ALTER TABLE "paginas" DROP COLUMN IF EXISTS "mostrar_pie";
  ALTER TABLE "_paginas_v" DROP COLUMN IF EXISTS "version_mostrar_cabecera";
  ALTER TABLE "_paginas_v" DROP COLUMN IF EXISTS "version_mostrar_pie";
  ALTER TABLE "users" DROP COLUMN IF EXISTS "puede_usar_javascript";`)
}
