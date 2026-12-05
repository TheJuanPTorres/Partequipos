/**
 * Reglas puras de los cambios de saneamiento (`scripts/saneo/cambios.ts`): qué celdas puede tocar,
 * qué se cambia en ellas y cómo se valida la copia previa antes de deshacer. Aquí, y no en el
 * script, para poder probarlas.
 */

/** Los dos enlaces de «Nosotros» que pasan a `https://` (los dos sitios responden por https). */
export const ENLACES_A_HTTPS = ["http://tumaquinaria.com.co", "http://maquitecno.co"] as const;

/** La página de pruebas que se despublica (no se borra). Tienen que coincidir las dos cosas. */
export const PAGINA_DEMO = { slug: "openhous", titulo: "Demo código" } as const;

/**
 * LAS ÚNICAS celdas que el script puede escribir, al aplicar y al deshacer. `conversion` es el
 * tipo de Postgres al que se convierte el valor (texto fijo del código, nunca de la copia).
 */
export const CELDAS = [
  { tabla: "paginas_blocks_presentacion_imagen", columna: "texto", conversion: "jsonb" },
  { tabla: "_paginas_blocks_pres_imagen_v", columna: "texto", conversion: "jsonb" },
  { tabla: "paginas", columna: "_status", conversion: "enum_paginas_status" },
  { tabla: "_paginas_v", columna: "version__status", conversion: "enum__paginas_v_version_status" },
] as const;

export type Celda = (typeof CELDAS)[number];
export type Cambio = {
  tabla: string;
  columna: string;
  /** El `id` de la fila, como texto. */
  id: string;
  /** El valor de antes y el de después, como texto (el JSON, tal como lo da Postgres). */
  antes: string;
  despues: string;
  motivo: string;
};

export const celdaDe = (tabla: string, columna: string): Celda | undefined =>
  CELDAS.find((c) => c.tabla === tabla && c.columna === columna);

/** Un JSON (como texto) con los dos enlaces en https. `null` si no hay nada que cambiar. */
export function aHttps(json: string): string | null {
  let salida = json;
  for (const enlace of ENLACES_A_HTTPS) {
    salida = salida.split(enlace).join(enlace.replace(/^http:/, "https:"));
  }
  if (salida === json) return null;
  // Sigue siendo JSON válido: solo cambia una letra dentro de cadenas.
  JSON.parse(salida);
  return salida;
}

/**
 * La copia previa, leída de un fichero: solo vale si CADA cambio apunta a una celda permitida.
 * Así un fichero equivocado o tocado a mano no puede hacer escribir en otra tabla.
 */
export function validarCopia(dato: unknown): Cambio[] {
  if (!Array.isArray(dato)) throw new Error("La copia no es una lista de cambios.");
  return dato.map((x, i) => {
    const c = x as Partial<Cambio> | null;
    const texto = (v: unknown) => typeof v === "string";
    if (
      !c ||
      !texto(c.tabla) ||
      !texto(c.columna) ||
      !texto(c.id) ||
      !texto(c.antes) ||
      !texto(c.despues)
    ) {
      throw new Error(`La copia tiene un cambio mal formado (n.º ${i + 1}).`);
    }
    if (!celdaDe(c.tabla!, c.columna!)) {
      throw new Error(`La copia nombra una celda que este script no toca (n.º ${i + 1}).`);
    }
    return {
      tabla: c.tabla!,
      columna: c.columna!,
      id: c.id!,
      antes: c.antes!,
      despues: c.despues!,
      motivo: texto(c.motivo) ? c.motivo! : "",
    };
  });
}
