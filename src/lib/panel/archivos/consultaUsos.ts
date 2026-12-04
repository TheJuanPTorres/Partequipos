import { sql } from "@payloadcms/db-postgres";
import type { Block, CollectionSlug, GlobalSlug, Payload, PayloadRequest } from "payload";

import { BloqueDocumentoVisor } from "../../../collections/bloques/documentoVisor";
import { SLUG_REGISTRO } from "../../registro/actividad";
import {
  consultaDeUsos,
  tablaDeSlug,
  type CampoDeBloque,
  type Catalogo,
  type ClaveForanea,
  type Raiz,
} from "./dondeSeUsa";

/**
 * «Dónde se usa» un archivo, contra la base (vista previa del panel, tanda 27 t5). Solo lectura.
 *
 * - El catálogo (claves foráneas y columnas JSON) se lee UNA vez por proceso: solo cambia con un
 *   despliegue (migraciones).
 * - Una consulta para los usos (`dondeSeUsa.ts`) y una por colección para los títulos, CON el
 *   acceso de quien pregunta: una ficha que no puede leer no sale.
 */

/** Los bloques que el editor de texto admite (`payload.config.ts`, `BlocksFeature`). */
export const BLOQUES_DE_TEXTO: Block[] = [BloqueDocumentoVisor];

/** Colecciones cuyas referencias no son un «uso» (historial y tablas internas). */
const NO_CUENTAN = (slug: string) => slug.startsWith("payload-") || slug === SLUG_REGISTRO;

export const MAX_USOS = 100;

export type Uso = { coleccion: string; titulo: string; href: string };
export type Usos = { usos: Uso[]; hayMas: boolean };

type Fila = Record<string, unknown>;

let catalogoEnCurso: Promise<Catalogo> | null = null;

export async function filas(payload: Payload, consulta: string): Promise<Fila[]> {
  const db = payload.db as unknown as {
    drizzle: { execute: (q: unknown) => Promise<{ rows?: Fila[] } | Fila[]> };
  };
  const resultado = await db.drizzle.execute(sql.raw(consulta));
  return Array.isArray(resultado) ? resultado : (resultado.rows ?? []);
}

async function leerCatalogo(payload: Payload): Promise<Catalogo> {
  const [claves, columnas] = await Promise.all([
    filas(
      payload,
      `SELECT t.relname AS tabla, a.attname AS columna, d.relname AS destino
         FROM pg_constraint c
         JOIN pg_class t ON t.oid = c.conrelid
         JOIN pg_class d ON d.oid = c.confrelid
         JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
        WHERE c.contype = 'f' AND cardinality(c.conkey) = 1
          AND c.connamespace = current_schema()::regnamespace`,
    ),
    filas(
      payload,
      `SELECT table_name AS tabla, column_name AS columna, data_type AS tipo
         FROM information_schema.columns
        WHERE table_schema = current_schema() AND (data_type = 'jsonb' OR column_name = 'latest')`,
    ),
  ]);
  return {
    claves: claves.map((f) => ({
      tabla: String(f.tabla),
      columna: String(f.columna),
      destino: String(f.destino),
    })) satisfies ClaveForanea[],
    json: columnas
      .filter((f) => f.tipo === "jsonb")
      .map((f) => ({ tabla: String(f.tabla), columna: String(f.columna) })),
    conUltima: columnas.filter((f) => f.columna === "latest").map((f) => String(f.tabla)),
  };
}

export function catalogo(payload: Payload): Promise<Catalogo> {
  catalogoEnCurso ??= leerCatalogo(payload).catch((error) => {
    catalogoEnCurso = null;
    throw error;
  });
  return catalogoEnCurso;
}

/** Las tablas de las fichas: una por colección y por global. */
export function raicesDe(config: Payload["config"]): Map<string, Raiz> {
  const raices = new Map<string, Raiz>();
  for (const c of config.collections) {
    if (!NO_CUENTAN(c.slug)) raices.set(tablaDeSlug(c.slug), { tipo: "coleccion", slug: c.slug });
  }
  for (const g of config.globals) raices.set(tablaDeSlug(g.slug), { tipo: "global", slug: g.slug });
  return raices;
}

/** Los campos de los bloques del texto que apuntan a la colección. */
export function camposDeBloques(bloques: Block[], slug: string): CampoDeBloque[] {
  return bloques.flatMap((b) =>
    b.fields.flatMap((f) =>
      (f.type === "upload" || f.type === "relationship") &&
      ([] as string[]).concat(f.relationTo).includes(slug)
        ? [{ bloque: b.slug, campo: f.name }]
        : [],
    ),
  );
}

const etiqueta = (valor: unknown, respaldo: string): string =>
  typeof valor === "string" && valor.trim() ? valor : respaldo;

export async function usosDeArchivo(req: PayloadRequest, slug: string, id: number): Promise<Usos> {
  const { payload } = req;
  const raices = raicesDe(payload.config);
  const consulta = consultaDeUsos({
    slug,
    id,
    catalogo: await catalogo(payload),
    raices,
    bloquesDeTexto: camposDeBloques(BLOQUES_DE_TEXTO, slug),
    limite: MAX_USOS + 1,
  });
  if (!consulta) return { usos: [], hayMas: false };

  const encontradas = await filas(payload, consulta);
  const hayMas = encontradas.length > MAX_USOS;
  const idsPorColeccion = new Map<string, number[]>();
  const globales = new Set<string>();
  for (const fila of encontradas.slice(0, MAX_USOS)) {
    const raiz = raices.get(String(fila.raiz));
    if (!raiz) continue;
    if (raiz.tipo === "global") globales.add(raiz.slug);
    else {
      const n = Number(fila.id);
      if (Number.isInteger(n)) {
        idsPorColeccion.set(raiz.slug, [...(idsPorColeccion.get(raiz.slug) ?? []), n]);
      }
    }
  }

  const admin = payload.config.routes.admin;
  const usos: Uso[] = [];

  await Promise.all(
    [...idsPorColeccion].map(async ([coleccion, ids]) => {
      const config = payload.collections[coleccion as CollectionSlug]?.config;
      if (!config) return;
      const campoTitulo =
        config.admin.useAsTitle && config.admin.useAsTitle !== "id"
          ? config.admin.useAsTitle
          : config.upload
            ? "filename"
            : null;
      try {
        const { docs } = await payload.find({
          collection: coleccion as CollectionSlug,
          where: { id: { in: ids } },
          depth: 0,
          limit: ids.length,
          pagination: false,
          // Con el acceso de quien pregunta: lo que no puede leer, no sale.
          overrideAccess: false,
          req,
          ...(campoTitulo ? { select: { [campoTitulo]: true } } : {}),
        });
        for (const doc of docs as unknown as Fila[]) {
          usos.push({
            coleccion: etiqueta(config.labels.singular, coleccion),
            titulo: etiqueta(campoTitulo ? doc[campoTitulo] : null, `n.º ${String(doc.id)}`),
            href: `${admin}/collections/${coleccion}/${String(doc.id)}`,
          });
        }
      } catch (error) {
        console.error(`[vista previa] no se pudieron leer los usos en ${coleccion}:`, error);
      }
    }),
  );

  for (const slugGlobal of globales) {
    const config = payload.globals.config.find((g) => g.slug === (slugGlobal as GlobalSlug));
    if (!config) continue;
    usos.push({
      coleccion: "Partes del sitio",
      titulo: etiqueta(config.label, slugGlobal),
      href: `${admin}/globals/${slugGlobal}`,
    });
  }

  usos.sort(
    (a, b) =>
      a.coleccion.localeCompare(b.coleccion, "es") || a.titulo.localeCompare(b.titulo, "es"),
  );
  return { usos, hayMas };
}
