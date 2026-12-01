import type { DefaultServerCellComponentProps } from "payload";

/**
 * «Dónde» del registro de actividad: el nombre de la colección o del global tal como sale en el
 * menú del panel («Equipos usados», «Pie de página»), en lugar de su nombre interno.
 */
export default function CeldaColeccionRegistro({
  cellData,
  rowData,
  payload,
}: DefaultServerCellComponentProps) {
  const slug = typeof cellData === "string" ? cellData : "";
  const global = (rowData as { tipo?: unknown } | undefined)?.tipo === "global";
  const etiqueta = (e: unknown): string | null =>
    typeof e === "string"
      ? e
      : e && typeof e === "object" && "es" in e
        ? String((e as { es: unknown }).es)
        : null;
  const nombre = global
    ? etiqueta(payload.config.globals.find((g) => g.slug === slug)?.label)
    : etiqueta(payload.config.collections.find((c) => c.slug === slug)?.labels?.plural);
  return <span title={slug}>{nombre ?? slug}</span>;
}
