import { COLUMNAS, aTexto, type Coleccion } from "./columnas";
import type { Plan } from "./plan";

/**
 * EL MANIFIESTO de una importación aplicada (2026-11-29): lo que se creó y lo que había antes en
 * cada campo cambiado. Lo descarga quien importa y lo conserva: «Deshacer» lo recibe. Sin tabla
 * nueva. Lógica pura, con pruebas.
 *
 * «Deshacer» NO borra nada: devuelve cada campo a lo que había (si nadie lo cambió después) y deja
 * OCULTAS las máquinas que la importación creó.
 */

export type Manifiesto = {
  version: 1;
  coleccion: Coleccion;
  fecha: string;
  creados: number[];
  cambios: {
    id: number;
    campos: { campo: string; antes: unknown; despues: unknown }[];
  }[];
};

/** El manifiesto de lo APLICADO: `idsCreados` son los ids que dio la base a las filas «crear», en su orden. */
export function manifiestoDe(plan: Plan, idsCreados: number[], fecha = new Date()): Manifiesto {
  return {
    version: 1,
    coleccion: plan.coleccion,
    fecha: fecha.toISOString(),
    creados: idsCreados,
    cambios: plan.filas.flatMap((f) =>
      f.accion === "cambiar"
        ? [
            {
              id: f.id,
              campos: f.cambios.map((c) => ({
                campo: c.campo,
                antes: c.valorAntes,
                despues: c.valorDespues,
              })),
            },
          ]
        : [],
    ),
  };
}

/** ¿Es un manifiesto de esa colección, bien formado? */
export function leerManifiesto(
  texto: string,
  coleccion: Coleccion,
): { ok: true; manifiesto: Manifiesto } | { ok: false; mensaje: string } {
  let m: unknown;
  try {
    m = JSON.parse(texto);
  } catch {
    return { ok: false, mensaje: "El manifiesto no es un JSON válido." };
  }
  const o = m as Partial<Manifiesto> | null;
  if (!o || o.version !== 1 || o.coleccion !== coleccion) {
    return { ok: false, mensaje: "Ese manifiesto no es de esta lista." };
  }
  const idOk = (n: unknown) => Number.isInteger(n) && (n as number) > 0;
  if (
    !Array.isArray(o.creados) ||
    !o.creados.every(idOk) ||
    !Array.isArray(o.cambios) ||
    !o.cambios.every(
      (c) =>
        idOk(c?.id) &&
        Array.isArray(c.campos) &&
        c.campos.every((k) => typeof k?.campo === "string"),
    )
  ) {
    return { ok: false, mensaje: "El manifiesto está incompleto o dañado." };
  }
  // Solo se puede deshacer lo que el CSV puede escribir: ningún otro campo.
  const permitidos = new Set(COLUMNAS[coleccion].flatMap((c) => (c.campo ? [c.campo] : [])));
  for (const c of o.cambios) {
    for (const k of c.campos) {
      if (!permitidos.has(k.campo)) {
        return {
          ok: false,
          mensaje: `El manifiesto toca un campo que no es del CSV: «${k.campo}».`,
        };
      }
    }
  }
  return { ok: true, manifiesto: o as Manifiesto };
}

export type TipoDeCampo = Map<string, import("./columnas").TipoColumna>;
export const tiposDeCampo = (c: Coleccion): TipoDeCampo =>
  new Map(COLUMNAS[c].flatMap((x) => (x.campo ? [[x.campo, x.tipo] as const] : [])));

export type PlanDeshacer = {
  /** Campos a devolver a su valor anterior, por máquina. */
  restaurar: { id: number; data: Record<string, unknown> }[];
  /** Máquinas creadas que se dejan ocultas. */
  ocultar: number[];
  /** Lo que NO se toca, con el motivo. */
  avisos: string[];
};

/**
 * Qué hay que hacer para deshacer. `actuales` son las máquinas como están ahora (por id). Un campo
 * cambiado por otra persona después de la importación (su valor ya no es el que puso la
 * importación) NO se toca y se avisa.
 */
export function planDeshacer(
  m: Manifiesto,
  actuales: ReadonlyMap<number, Record<string, unknown>>,
  relaciones: ReadonlySet<string>,
): PlanDeshacer {
  const tipos = tiposDeCampo(m.coleccion);
  const restaurar: PlanDeshacer["restaurar"] = [];
  const avisos: string[] = [];
  for (const c of m.cambios) {
    const doc = actuales.get(c.id);
    if (!doc) {
      avisos.push(`La máquina ${c.id} ya no existe: no se toca.`);
      continue;
    }
    const data: Record<string, unknown> = {};
    for (const k of c.campos) {
      const tipo = tipos.get(k.campo) ?? "texto";
      const crudo = doc[k.campo];
      const actual = relaciones.has(k.campo)
        ? aTexto(crudo && typeof crudo === "object" ? (crudo as { id?: unknown }).id : crudo, tipo)
        : aTexto(crudo, tipo);
      if (actual === aTexto(k.despues, tipo)) data[k.campo] = k.antes ?? null;
      else avisos.push(`Máquina ${c.id}, «${k.campo}»: lo cambiaron después, no se toca.`);
    }
    if (Object.keys(data).length > 0) restaurar.push({ id: c.id, data });
  }
  const ocultar = m.creados.filter((id) => {
    if (actuales.has(id)) return true;
    avisos.push(`La máquina creada ${id} ya no existe.`);
    return false;
  });
  return { restaurar, ocultar, avisos };
}
