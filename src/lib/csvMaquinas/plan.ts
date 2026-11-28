import { filasConLinea, leerCsv } from "./csv";
import {
  CAMPO_OCULTAR,
  COLUMNAS,
  MAX_FILAS,
  VACIAR,
  aTexto,
  editables,
  parsearValor,
  type Coleccion,
  type Columna,
  type Relacion,
} from "./columnas";

/**
 * EL PLAN DE UNA IMPORTACIÓN (2026-11-29): compara el CSV con lo que hay y dice, sin escribir nada,
 * qué CREA, qué CAMBIA («antes → después» por campo) y qué está mal. Lógica pura, con pruebas: lo
 * que necesita de la base (las máquinas existentes y las relaciones por slug) se lo da quien llama.
 *
 * Reglas:
 * - La fila se casa con una existente por `id` y, sin él, por `slug` (dentro de su categoría o de su
 *   tipo). Sin coincidencia, se CREA. Nunca hay borrado.
 * - Una celda vacía no toca el dato; `-` lo vacía (solo si el campo no es obligatorio).
 * - Una fila mala, una columna desconocida, una relación que no existe o un duplicado BLOQUEAN el
 *   archivo entero: no se escribe nada.
 * - Las máquinas nuevas se crean OCULTAS salvo que el CSV diga explícitamente que se muestren.
 */

export type DocMaquina = { id: number; slug?: string | null } & Record<string, unknown>;

export type Contexto = {
  coleccion: Coleccion;
  existentes: DocMaquina[];
  /** El id de lo que se llama así (por slug); `dentro` es el id de la marca para los tipos. */
  resolver: (rel: Relacion, slug: string, dentro?: number | null) => number | null;
};

export type CambioCampo = {
  campo: string;
  etiqueta: string;
  antes: string;
  despues: string;
  /** El valor de Payload antes y después (para aplicar y para deshacer). */
  valorAntes: unknown;
  valorDespues: unknown;
};

export type FilaPlan =
  | { linea: number; accion: "crear"; nombre: string; datos: Record<string, unknown> }
  | { linea: number; accion: "cambiar"; id: number; nombre: string; cambios: CambioCampo[] }
  | { linea: number; accion: "igual"; id: number; nombre: string };

export type ErrorPlan = { linea: number; columna?: string; mensaje: string };

export type Plan = {
  coleccion: Coleccion;
  filas: FilaPlan[];
  errores: ErrorPlan[];
  resumen: { crear: number; cambiar: number; igual: number };
  bloqueado: boolean;
};

export const COLUMNAS_FIJAS = ["id", "slug"] as const;

const idDe = (v: unknown): number | null => {
  if (typeof v === "number") return v;
  if (v && typeof v === "object" && "id" in v) return idDe((v as { id: unknown }).id);
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

export function planear(textoCsv: string, ctx: Contexto): Plan {
  const columnas = COLUMNAS[ctx.coleccion];
  const porClave = new Map(columnas.map((c) => [c.clave, c]));
  const errores: ErrorPlan[] = [];
  const filas: FilaPlan[] = [];

  const { cabecera } = leerCsv(textoCsv);
  for (const h of cabecera) {
    if (!h || (COLUMNAS_FIJAS as readonly string[]).includes(h) || porClave.has(h)) continue;
    errores.push({ linea: 1, columna: h, mensaje: `Columna desconocida «${h}».` });
  }
  if (!cabecera.includes("id") && !cabecera.includes("slug") && !cabecera.includes("nombre")) {
    errores.push({ linea: 1, mensaje: "La hoja no trae ni «id», ni «slug», ni «nombre»." });
  }

  const datosFilas = filasConLinea(textoCsv);
  if (datosFilas.length > MAX_FILAS) {
    errores.push({
      linea: 1,
      mensaje: `El archivo trae ${datosFilas.length} filas: el máximo por importación es ${MAX_FILAS}.`,
    });
  }

  const porId = new Map(ctx.existentes.map((d) => [d.id, d]));
  const vistos = new Set<string>();
  const col = (clave: string) => porClave.get(clave);

  for (const { linea, celdas } of datosFilas.slice(0, MAX_FILAS)) {
    const celda = (clave: string) => {
      const i = cabecera.indexOf(clave);
      return i < 0 ? "" : (celdas[i] ?? "").trim();
    };
    const errorFila: ErrorPlan[] = [];
    const error = (mensaje: string, columna?: string) =>
      errorFila.push({ linea, mensaje, ...(columna ? { columna } : {}) });

    // 1. Valores de las columnas editables.
    const nuevos = new Map<string, { col: Columna; valor: unknown }>();
    for (const c of editables(ctx.coleccion)) {
      if (!cabecera.includes(c.clave)) continue;
      const r = parsearValor(c, celda(c.clave));
      if ("error" in r) error(r.error, c.clave);
      else if (!r.vacio) nuevos.set(c.clave, { col: c, valor: r.valor });
    }

    // 2. Relaciones por slug (la que depende de otra se busca dentro de ella).
    const relaciones = new Map<string, number | null>();
    for (const [clave, { col: c, valor }] of nuevos) {
      if (c.tipo !== "relacion") continue;
      if (valor === null) {
        error("No se puede vaciar: es obligatorio.", clave);
        continue;
      }
      let dentro: number | null = null;
      if (c.dentroDe) {
        const padre = nuevos.get(c.dentroDe);
        if (padre && typeof padre.valor === "string") {
          dentro = ctx.resolver(col(c.dentroDe)!.relacion!, padre.valor);
        }
      }
      const id = ctx.resolver(c.relacion!, String(valor), dentro);
      if (id === null) error(`«${valor}» no existe.`, clave);
      relaciones.set(clave, id);
    }

    // 3. Con qué fila existente se casa.
    const idCelda = celda("id");
    const slugCelda = celda("slug");
    let existente: DocMaquina | null = null;
    if (idCelda !== "") {
      const n = Number(idCelda);
      existente = Number.isInteger(n) ? (porId.get(n) ?? null) : null;
      if (!existente) error(`El id «${idCelda}» no existe.`, "id");
    } else if (slugCelda !== "") {
      const claveRel = ctx.coleccion === "equipos-usados" ? "categoria" : "tipo";
      const relId = relaciones.get(claveRel) ?? null;
      if (relId === null && !errorFila.some((e) => e.columna === claveRel)) {
        error(
          `Para casar por «slug» hace falta la columna «${claveRel}» con valor, o el «id».`,
          "slug",
        );
      }
      existente =
        ctx.existentes.find((d) => d.slug === slugCelda && idDe(d[claveRel]) === relId) ?? null;
    }

    const nombre = celda("nombre") || String(existente?.nombre ?? "") || `(fila ${linea})`;
    const marcaDuplicado = existente ? `id:${existente.id}` : `nuevo:${slugCelda || nombre}`;
    if (vistos.has(marcaDuplicado) && (existente || slugCelda)) {
      error("Esta máquina aparece más de una vez en el archivo.");
    }
    vistos.add(marcaDuplicado);

    // 4a. Fila nueva.
    if (!existente) {
      if (idCelda === "") {
        for (const c of editables(ctx.coleccion).filter((x) => x.obligatoriaAlCrear)) {
          if (
            (!nuevos.has(c.clave) || nuevos.get(c.clave)?.valor === null) &&
            !errorFila.some((e) => e.columna === c.clave)
          ) {
            error("Falta para poder crear la máquina.", c.clave);
          }
        }
        if (errorFila.length === 0) {
          const datos: Record<string, unknown> = {};
          for (const [clave, { col: c, valor }] of nuevos) {
            if (valor === null) continue;
            datos[c.campo!] = c.tipo === "relacion" ? relaciones.get(clave) : valor;
          }
          if (slugCelda !== "") datos.slug = slugCelda;
          // Oculta hasta que se diga lo contrario: una máquina sin fotos no sale sola en la web.
          if (!(CAMPO_OCULTAR[ctx.coleccion] in datos)) datos[CAMPO_OCULTAR[ctx.coleccion]] = false;
          filas.push({ linea, accion: "crear", nombre, datos });
        }
      }
      errores.push(...errorFila);
      continue;
    }

    // 4b. Fila existente: solo lo que cambia.
    const cambios: CambioCampo[] = [];
    for (const [clave, { col: c, valor }] of nuevos) {
      const antesCrudo = existente[c.campo!];
      const nuevoCrudo = c.tipo === "relacion" ? (relaciones.get(clave) ?? null) : valor;
      if (valor === null && c.obligatoriaAlCrear) {
        if (c.tipo !== "relacion")
          errorFila.push({ linea, columna: clave, mensaje: "No se puede vaciar: es obligatorio." });
        continue;
      }
      const antes = aTexto(c.tipo === "relacion" ? idDe(antesCrudo) : antesCrudo, c.tipo);
      const despues = aTexto(nuevoCrudo, c.tipo);
      if (antes === despues) continue;
      cambios.push({
        campo: c.campo!,
        etiqueta: c.etiqueta,
        antes,
        despues,
        valorAntes: c.tipo === "relacion" ? idDe(antesCrudo) : (antesCrudo ?? null),
        valorDespues: nuevoCrudo,
      });
    }
    errores.push(...errorFila);
    if (errorFila.length === 0) {
      filas.push(
        cambios.length > 0
          ? { linea, accion: "cambiar", id: existente.id, nombre, cambios }
          : { linea, accion: "igual", id: existente.id, nombre },
      );
    }
  }

  const resumen = {
    crear: filas.filter((f) => f.accion === "crear").length,
    cambiar: filas.filter((f) => f.accion === "cambiar").length,
    igual: filas.filter((f) => f.accion === "igual").length,
  };
  return { coleccion: ctx.coleccion, filas, errores, resumen, bloqueado: errores.length > 0 };
}

export { VACIAR };
