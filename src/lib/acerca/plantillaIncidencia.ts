/**
 * PLANTILLA DE INCIDENCIA de «Acerca del sitio» (tanda 31, T8). La escribe D en
 * `docs/entregables/plantilla-incidencia.md`, la misma fuente que los manuales (una sola versión):
 * un `## Campo` por campo con su línea de ayuda debajo y, si el campo se elige de una lista
 * (Prioridad), sus opciones como lista `- **Opción**: definición`. Los comentarios HTML no cuentan.
 */
export type OpcionIncidencia = { nombre: string; definicion: string };
export type CampoIncidencia = { titulo: string; ayuda: string; opciones: OpcionIncidencia[] };
export type PlantillaIncidencia = { titulo: string; intro: string; campos: CampoIncidencia[] };

const sinComentarios = (md: string) => md.replace(/<!--[\s\S]*?-->/g, "");
const sinMarcas = (t: string) => t.replace(/\*\*|__|`/g, "").trim();

export function leerPlantillaIncidencia(md: string): PlantillaIncidencia {
  const lineas = sinComentarios(md).replace(/\r\n?/g, "\n").split("\n");
  let titulo = "Reportar una incidencia";
  const intro: string[] = [];
  const campos: CampoIncidencia[] = [];
  for (const cruda of lineas) {
    const linea = cruda.trim();
    if (!linea) continue;
    const h1 = /^#\s+(.+)$/.exec(linea);
    const h2 = /^##\s+(.+)$/.exec(linea);
    const opcion = /^[-*]\s+\*\*(.+?)\*\*\s*[:—–-]?\s*(.*)$/.exec(linea);
    const actual = campos.at(-1);
    if (h1) titulo = sinMarcas(h1[1] ?? "");
    else if (h2) campos.push({ titulo: sinMarcas(h2[1] ?? ""), ayuda: "", opciones: [] });
    else if (actual && opcion)
      actual.opciones.push({
        nombre: sinMarcas(opcion[1] ?? ""),
        definicion: sinMarcas(opcion[2] ?? ""),
      });
    else if (actual) actual.ayuda = [actual.ayuda, sinMarcas(linea)].filter(Boolean).join(" ");
    else if (!/^#/.test(linea)) intro.push(sinMarcas(linea));
  }
  return { titulo, intro: intro.join(" "), campos };
}

/** Campos que la página rellena sola (por su título, sin distinguir mayúsculas). */
export const CAMPO_DISPOSITIVO = /dispositivo|navegador/i;

/** El texto del correo o del portapapeles: cada campo con lo escrito, o «(sin rellenar)». */
export function textoIncidencia(
  plantilla: PlantillaIncidencia,
  valores: Record<string, string>,
): string {
  return plantilla.campos
    .map((c) => `${c.titulo}:\n${(valores[c.titulo] ?? "").trim() || "(sin rellenar)"}`)
    .join("\n\n");
}
