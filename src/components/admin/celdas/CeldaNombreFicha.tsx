import type { DefaultServerCellComponentProps } from "payload";

import CeldaMiniatura from "./CeldaMiniatura";

/**
 * Celda de lista con la MINIATURA y el NOMBRE juntos (tanda 21, tarea 3, punto 1). En la lista de
 * Payload solo la primera columna enlaza; aquí lo hace esta celda.
 *
 * Desde la tanda 28 t1 son DOS controles, uno al lado del otro: la miniatura es el botón de la
 * «Vista rápida» (`CeldaMiniatura`) y el NOMBRE es el enlace que abre la ficha. No van uno dentro
 * del otro: un botón dentro de un enlace no es válido ni se puede usar con el teclado.
 */
export default async function CeldaNombreFicha(props: DefaultServerCellComponentProps) {
  const { cellData, rowData, collectionConfig, payload } = props;
  const id = (rowData as { id?: unknown } | undefined)?.id;
  const nombre = typeof cellData === "string" && cellData.trim() ? cellData : "Sin nombre";
  const admin = payload.config.routes.admin;
  const href =
    typeof id === "number" || typeof id === "string"
      ? `${admin}/collections/${collectionConfig.slug}/${id}`
      : undefined;
  const imagenes = (rowData as { imagenes?: unknown } | undefined)?.imagenes;
  return (
    <span className="pq-celda-nombre">
      <CeldaMiniatura {...props} cellData={imagenes} link={false} />
      <a className="pq-celda-nombre__texto" href={href}>
        {nombre}
      </a>
    </span>
  );
}
