import type { DefaultServerCellComponentProps } from "payload";

/** «Campos que cambiaron» del registro de actividad: los nombres separados por comas, o «—». */
export default function CeldaCamposRegistro({ cellData }: DefaultServerCellComponentProps) {
  const campos = Array.isArray(cellData) ? cellData.filter((c) => typeof c === "string") : [];
  return <span>{campos.length ? campos.join(", ") : "—"}</span>;
}
