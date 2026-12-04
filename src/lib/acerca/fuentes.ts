import { readFile } from "node:fs/promises";
import path from "node:path";

import { leerPlantillaIncidencia, type PlantillaIncidencia } from "./plantillaIncidencia";

/**
 * Fuentes de texto de «Acerca del sitio», en `docs/entregables/` (la carpeta de los manuales de D;
 * `next.config.ts` la incluye en las funciones del panel con `outputFileTracingIncludes`).
 */
export const RUTA_PLANTILLA_INCIDENCIA = "docs/entregables/plantilla-incidencia.md";

/** La plantilla, o `null` si el fichero aún no está (la página lo dice; no hay copia de respaldo). */
export async function cargarPlantillaIncidencia(): Promise<PlantillaIncidencia | null> {
  try {
    const md = await readFile(path.join(process.cwd(), RUTA_PLANTILLA_INCIDENCIA), "utf8");
    const p = leerPlantillaIncidencia(md);
    return p.campos.length ? p : null;
  } catch {
    return null;
  }
}

/**
 * CONTACTO DE SOPORTE. MARCADOR hasta que lo dé JP: con `null`, «Acerca del sitio» lo dice y la
 * incidencia solo se puede copiar (no se manda por correo a una dirección inventada).
 */
export const CONTACTO_SOPORTE: { nombre: string; correo: string } | null = null;
