import type { CollectionConfig, Endpoint, PayloadRequest } from "payload";

import { CAMPO_OCULTAR, MAX_BYTES, type Coleccion } from "../lib/csvMaquinas/columnas";
import { huellaDeObjeto, huellaDeTexto } from "../lib/csvMaquinas/csv";
import { csvDeMaquinas } from "../lib/csvMaquinas/exportar";
import { leerManifiesto, manifiestoDe, planDeshacer } from "../lib/csvMaquinas/manifiesto";
import { planear, type Contexto, type DocMaquina } from "../lib/csvMaquinas/plan";
import { esAdministrador } from "../lib/seguridad/acceso";

/**
 * EXPORTAR E IMPORTAR EN CSV las máquinas usadas y nuevas (2026-11-29, tanda 26, tarea 6). SOLO PARA
 * EL ADMINISTRADOR: sin sesión, 401; con otro rol, 403. Se añade desde `payload.config.ts` (como
 * `conListados`) y no toca los ficheros de las colecciones.
 *
 * - `GET  /api/<colección>/csv/exportar`   el CSV, respetando el filtro de la lista (`where[…]`).
 * - `POST /api/<colección>/csv/simular`    `{ csv }` → el plan: qué crea, qué cambia, qué está mal.
 *   No escribe nada. Devuelve la huella del archivo y del plan.
 * - `POST /api/<colección>/csv/aplicar`    `{ csv, huella, planHash }`: se rechaza (409) si el archivo
 *   o los datos cambiaron desde la simulación; aplica exactamente lo simulado y devuelve el
 *   MANIFIESTO. Solo crea y actualiza: NUNCA borra.
 * - `POST /api/<colección>/csv/deshacer`   `{ manifiesto }`: devuelve cada campo a lo que había (si
 *   nadie lo cambió después) y deja OCULTAS las creadas. Tampoco borra.
 *
 * Cada guardado pasa por los ganchos de la colección (revalidación, registro de actividad…).
 */

const RELACIONES: Record<Coleccion, string[]> = {
  "equipos-usados": ["categoria"],
  "equipos-nuevos": ["marca", "tipo"],
};

type Cuerpo = { csv?: unknown; huella?: unknown; planHash?: unknown; manifiesto?: unknown };

const json = (cuerpo: unknown, status = 200) =>
  Response.json(cuerpo, { status, headers: { "cache-control": "no-store" } });

/** 401 sin sesión, 403 si no es Administrador; `null` si todo bien. */
function guardia(req: PayloadRequest): Response | null {
  if (!req.user) return json({ mensaje: "Sin sesión." }, 401);
  if (!esAdministrador(req.user)) {
    return json({ mensaje: "El CSV de máquinas es solo para el Administrador." }, 403);
  }
  return null;
}

async function leerCuerpo(req: PayloadRequest): Promise<Cuerpo> {
  try {
    return ((await req.json?.()) as Cuerpo | undefined) ?? {};
  } catch {
    return {};
  }
}

function textoCsv(c: Cuerpo): string | Response {
  if (typeof c.csv !== "string" || c.csv.trim() === "")
    return json({ mensaje: "Falta el archivo." }, 400);
  if (c.csv.length > MAX_BYTES) return json({ mensaje: "El archivo es demasiado grande." }, 413);
  return c.csv;
}

type FilaBase = { id: number; slug?: string | null; marca?: unknown } & Record<string, unknown>;

/** Lo que el plan necesita de la base: las máquinas que hay y las relaciones por slug. */
async function contexto(req: PayloadRequest, coleccion: Coleccion): Promise<Contexto> {
  const todas = async (collection: "categorias-usada" | "marcas-maquinaria" | "tipos-maquinaria") =>
    (
      await req.payload.find({
        collection,
        depth: 0,
        limit: 0,
        pagination: false,
        select: collection === "tipos-maquinaria" ? { slug: true, marca: true } : { slug: true },
        overrideAccess: true,
      })
    ).docs as unknown as { id: number; slug?: string | null; marca?: unknown }[];

  const existentes = (
    await req.payload.find({
      collection: coleccion,
      depth: 0,
      limit: 0,
      pagination: false,
      user: req.user,
      overrideAccess: false,
    })
  ).docs as unknown as DocMaquina[];

  const [categorias, marcas, tipos] = await Promise.all([
    coleccion === "equipos-usados" ? todas("categorias-usada") : Promise.resolve([]),
    coleccion === "equipos-nuevos" ? todas("marcas-maquinaria") : Promise.resolve([]),
    coleccion === "equipos-nuevos" ? todas("tipos-maquinaria") : Promise.resolve([]),
  ]);
  const idMarca = (m: unknown) =>
    m && typeof m === "object" ? Number((m as { id?: unknown }).id) : Number(m);

  return {
    coleccion,
    existentes,
    resolver: (rel, slug, dentro) => {
      if (rel === "categoria-usada") return categorias.find((c) => c.slug === slug)?.id ?? null;
      if (rel === "marca-maquinaria") return marcas.find((c) => c.slug === slug)?.id ?? null;
      return (
        tipos.find((t) => t.slug === slug && (dentro == null || idMarca(t.marca) === dentro))?.id ??
        null
      );
    },
  };
}

export function endpointsCsv(coleccion: Coleccion): Endpoint[] {
  return [
    {
      path: "/csv/exportar",
      method: "get",
      handler: async (req) => {
        const no = guardia(req);
        if (no) return no;
        const { docs } = await req.payload.find({
          collection: coleccion,
          where: (req.query?.where as never) ?? undefined,
          sort: "id",
          limit: 5000,
          depth: 1,
          pagination: false,
          user: req.user,
          overrideAccess: false,
        });
        const dia = new Date().toISOString().slice(0, 10);
        return new Response(csvDeMaquinas(coleccion, docs as unknown as FilaBase[] as never), {
          headers: {
            "content-type": "text/csv; charset=utf-8",
            "content-disposition": `attachment; filename="${coleccion}-${dia}.csv"`,
            "cache-control": "no-store",
          },
        });
      },
    },
    {
      path: "/csv/simular",
      method: "post",
      handler: async (req) => {
        const no = guardia(req);
        if (no) return no;
        const csv = textoCsv(await leerCuerpo(req));
        if (typeof csv !== "string") return csv;
        const plan = planear(csv, await contexto(req, coleccion));
        return json({
          plan,
          huella: huellaDeTexto(csv),
          planHash: huellaDeObjeto(plan.filas),
        });
      },
    },
    {
      path: "/csv/aplicar",
      method: "post",
      handler: async (req) => {
        const no = guardia(req);
        if (no) return no;
        const cuerpo = await leerCuerpo(req);
        const csv = textoCsv(cuerpo);
        if (typeof csv !== "string") return csv;
        // Se vuelve a planear con lo que hay AHORA: tiene que ser exactamente lo simulado.
        const plan = planear(csv, await contexto(req, coleccion));
        if (plan.bloqueado) {
          return json({ mensaje: "El archivo tiene errores: no se escribe nada.", plan }, 422);
        }
        if (
          cuerpo.huella !== huellaDeTexto(csv) ||
          cuerpo.planHash !== huellaDeObjeto(plan.filas)
        ) {
          return json(
            {
              mensaje:
                "El archivo o los datos cambiaron desde la simulación: no se aplica. Vuelve a simular.",
            },
            409,
          );
        }
        const creados: number[] = [];
        const hechas: typeof plan.filas = [];
        try {
          for (const f of plan.filas) {
            if (f.accion === "crear") {
              const doc = await req.payload.create({
                collection: coleccion,
                data: f.datos as never,
                depth: 0,
                user: req.user,
                overrideAccess: false,
              });
              creados.push(doc.id as number);
              hechas.push(f);
            } else if (f.accion === "cambiar") {
              await req.payload.update({
                collection: coleccion,
                id: f.id,
                data: Object.fromEntries(f.cambios.map((c) => [c.campo, c.valorDespues])) as never,
                depth: 0,
                user: req.user,
                overrideAccess: false,
              });
              hechas.push(f);
            }
          }
        } catch (error) {
          req.payload.logger.error(
            { err: error },
            "[csv-maquinas] La importación se detuvo a medias.",
          );
          return json(
            {
              mensaje: `La importación se detuvo en la fila ${plan.filas[hechas.length]?.linea ?? "?"}: ${
                error instanceof Error ? error.message : "error"
              }. Lo hecho hasta ahí está en el manifiesto: descárgalo y, si quieres, deshazlo.`,
              manifiesto: manifiestoDe({ ...plan, filas: hechas }, creados),
            },
            500,
          );
        }
        return json({
          ok: true,
          resumen: plan.resumen,
          manifiesto: manifiestoDe(plan, creados),
        });
      },
    },
    {
      path: "/csv/deshacer",
      method: "post",
      handler: async (req) => {
        const no = guardia(req);
        if (no) return no;
        const cuerpo = await leerCuerpo(req);
        if (typeof cuerpo.manifiesto !== "string")
          return json({ mensaje: "Falta el manifiesto." }, 400);
        const m = leerManifiesto(cuerpo.manifiesto, coleccion);
        if (!m.ok) return json({ mensaje: m.mensaje }, 400);
        const ids = Array.from(
          new Set([...m.manifiesto.creados, ...m.manifiesto.cambios.map((c) => c.id)]),
        );
        const { docs } = await req.payload.find({
          collection: coleccion,
          where: { id: { in: ids } },
          depth: 0,
          limit: 0,
          pagination: false,
          user: req.user,
          overrideAccess: false,
        });
        const actuales = new Map(
          (docs as unknown as FilaBase[]).map((d) => [d.id, d as Record<string, unknown>]),
        );
        const plan = planDeshacer(m.manifiesto, actuales, new Set(RELACIONES[coleccion]));
        for (const r of plan.restaurar) {
          await req.payload.update({
            collection: coleccion,
            id: r.id,
            data: r.data as never,
            depth: 0,
            user: req.user,
            overrideAccess: false,
          });
        }
        for (const id of plan.ocultar) {
          await req.payload.update({
            collection: coleccion,
            id,
            data: { [CAMPO_OCULTAR[coleccion]]: false } as never,
            depth: 0,
            user: req.user,
            overrideAccess: false,
          });
        }
        return json({
          ok: true,
          restauradas: plan.restaurar.length,
          ocultas: plan.ocultar.length,
          avisos: plan.avisos,
        });
      },
    },
  ];
}

const BARRA: Record<Coleccion, string> = {
  "equipos-usados": "/components/admin/csv/BarraCsv#BarraCsvUsadas",
  "equipos-nuevos": "/components/admin/csv/BarraCsv#BarraCsvNuevas",
};

/** Añade los endpoints y la barra (Exportar / Importar / Deshacer) a las dos colecciones de máquinas. */
export function conCsvDeMaquinas(colecciones: CollectionConfig[]): CollectionConfig[] {
  return colecciones.map((c) => {
    if (c.slug !== "equipos-usados" && c.slug !== "equipos-nuevos") return c;
    const coleccion = c.slug as Coleccion;
    return {
      ...c,
      endpoints: [...(c.endpoints || []), ...endpointsCsv(coleccion)],
      admin: {
        ...c.admin,
        components: {
          ...c.admin?.components,
          beforeList: [...(c.admin?.components?.beforeList ?? []), BARRA[coleccion]],
        },
      },
    };
  });
}
