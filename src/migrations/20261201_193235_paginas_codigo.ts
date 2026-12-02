import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_paginas_construccion" AS ENUM('bloques', 'codigo', 'visual');
  CREATE TYPE "public"."enum__paginas_v_version_construccion" AS ENUM('bloques', 'codigo', 'visual');
  CREATE TABLE "paginas_blocks_codigo_html" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ancla" varchar,
  	"html" varchar,
  	"css" varchar,
  	"avisos" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_paginas_v_blocks_codigo_html" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ancla" varchar,
  	"html" varchar,
  	"css" varchar,
  	"avisos" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "paginas" ADD COLUMN "construccion" "enum_paginas_construccion" DEFAULT 'bloques';
  ALTER TABLE "paginas" ADD COLUMN "codigo_mostrar_titulo" boolean DEFAULT true;
  ALTER TABLE "paginas" ADD COLUMN "codigo_html" varchar;
  ALTER TABLE "paginas" ADD COLUMN "codigo_css" varchar;
  ALTER TABLE "paginas" ADD COLUMN "codigo_avisos" varchar;
  ALTER TABLE "_paginas_v" ADD COLUMN "version_construccion" "enum__paginas_v_version_construccion" DEFAULT 'bloques';
  ALTER TABLE "_paginas_v" ADD COLUMN "version_codigo_mostrar_titulo" boolean DEFAULT true;
  ALTER TABLE "_paginas_v" ADD COLUMN "version_codigo_html" varchar;
  ALTER TABLE "_paginas_v" ADD COLUMN "version_codigo_css" varchar;
  ALTER TABLE "_paginas_v" ADD COLUMN "version_codigo_avisos" varchar;
  ALTER TABLE "users" ADD COLUMN "puede_usar_codigo" boolean DEFAULT false;
  ALTER TABLE "paginas_blocks_codigo_html" ADD CONSTRAINT "paginas_blocks_codigo_html_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."paginas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_paginas_v_blocks_codigo_html" ADD CONSTRAINT "_paginas_v_blocks_codigo_html_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_paginas_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "paginas_blocks_codigo_html_order_idx" ON "paginas_blocks_codigo_html" USING btree ("_order");
  CREATE INDEX "paginas_blocks_codigo_html_parent_id_idx" ON "paginas_blocks_codigo_html" USING btree ("_parent_id");
  CREATE INDEX "paginas_blocks_codigo_html_path_idx" ON "paginas_blocks_codigo_html" USING btree ("_path");
  CREATE INDEX "_paginas_v_blocks_codigo_html_order_idx" ON "_paginas_v_blocks_codigo_html" USING btree ("_order");
  CREATE INDEX "_paginas_v_blocks_codigo_html_parent_id_idx" ON "_paginas_v_blocks_codigo_html" USING btree ("_parent_id");
  CREATE INDEX "_paginas_v_blocks_codigo_html_path_idx" ON "_paginas_v_blocks_codigo_html" USING btree ("_path");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "paginas_blocks_codigo_html" CASCADE;
  DROP TABLE "_paginas_v_blocks_codigo_html" CASCADE;
  ALTER TABLE "paginas" DROP COLUMN "construccion";
  ALTER TABLE "paginas" DROP COLUMN "codigo_mostrar_titulo";
  ALTER TABLE "paginas" DROP COLUMN "codigo_html";
  ALTER TABLE "paginas" DROP COLUMN "codigo_css";
  ALTER TABLE "paginas" DROP COLUMN "codigo_avisos";
  ALTER TABLE "_paginas_v" DROP COLUMN "version_construccion";
  ALTER TABLE "_paginas_v" DROP COLUMN "version_codigo_mostrar_titulo";
  ALTER TABLE "_paginas_v" DROP COLUMN "version_codigo_html";
  ALTER TABLE "_paginas_v" DROP COLUMN "version_codigo_css";
  ALTER TABLE "_paginas_v" DROP COLUMN "version_codigo_avisos";
  ALTER TABLE "users" DROP COLUMN "puede_usar_codigo";
  DROP TYPE "public"."enum_paginas_construccion";
  DROP TYPE "public"."enum__paginas_v_version_construccion";`)
}
