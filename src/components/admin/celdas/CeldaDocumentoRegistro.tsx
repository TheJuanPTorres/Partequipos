import type { DefaultServerCellComponentProps } from "payload";

/**
 * «Documento» del registro de actividad: enlace a la ficha que se cambió (o al global), con su
 * título de entonces. Un documento borrado no tiene ficha: solo su número.
 */
export default function CeldaDocumentoRegistro({
  cellData,
  rowData,
  payload,
}: DefaultServerCellComponentProps) {
  const fila = (rowData ?? {}) as {
    tipo?: unknown;
    coleccion?: unknown;
    titulo?: unknown;
    accion?: unknown;
  };
  const admin = payload.config.routes.admin;
  const slug = typeof fila.coleccion === "string" ? fila.coleccion : "";
  const titulo = typeof fila.titulo === "string" && fila.titulo ? fila.titulo : null;
  if (fila.tipo === "global")
    return <a href={`${admin}/globals/${encodeURIComponent(slug)}`}>Abrir</a>;
  const id = typeof cellData === "string" && cellData ? cellData : null;
  if (!id) return <span>—</span>;
  const texto = titulo ?? `n.º ${id}`;
  if (fila.accion === "borrar") return <span>{texto} (borrado)</span>;
  return (
    <a href={`${admin}/collections/${encodeURIComponent(slug)}/${encodeURIComponent(id)}`}>
      {texto}
    </a>
  );
}
