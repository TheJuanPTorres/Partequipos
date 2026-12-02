import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/*
 * WIDGETS INTERACTIVOS (tanda 28, tarea 2): la lista «Widgets interactivos» de las páginas, el
 * bloque «Widget» (con sus tablas de versiones) y el permiso «Puede usar JavaScript» de usuarios.
 * Solo esquema. IDEMPOTENTE (IF NOT EXISTS / IF EXISTS y claves foráneas que toleran existir):
 * se regenera encima de main antes de fusionar.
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
  ALTER TABLE "users" DROP COLUMN IF EXISTS "puede_usar_javascript";`)
}
