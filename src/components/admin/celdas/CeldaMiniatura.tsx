import Image from "next/image";
import type { DefaultServerCellComponentProps } from "payload";
import { cache } from "react";

import { hrefDeFicha, tituloDeFila } from "@/lib/panel/enlaceFicha";
import { primeraImagen } from "@/lib/panel/miniatura";
import { VISTAS_RAPIDAS } from "@/lib/panel/vistaRapida/definicion";

import BotonVistaRapida from "../vistaRapida/BotonVistaRapida";

/*
 * Una consulta por imagen y petición (`cache`): solo `url`, `filename` y las
 * medidas, sin poblar nada. Media es de lectura pública.
 */
const leerImagen = cache(
  async (payload: DefaultServerCellComponentProps["payload"], id: number | string) => {
    try {
      return await payload.findByID({
        collection: "media",
        id,
        depth: 0,
        // `filename` hace falta: `url` es virtual y sale de él (sin él, llega null).
        select: { url: true, filename: true, _objectKey: true, width: true, height: true },
      });
    } catch {
      return null;
    }
  },
);

/**
 * Celda de lista con la MINIATURA de la primera imagen (galería o imagen
 * destacada), pequeña y diferida (F3, decisiones-panel.md §24). Componente de
 * servidor; `next/image` la pide a 40 px (1x y 2x) con `loading="lazy"`.
 * Decorativa (`alt=""`): el nombre de la fila ya dice qué es.
 *
 * LA MINIATURA ES UN BOTÓN DE «VISTA RÁPIDA» (tanda 28 t1) en las colecciones que la tienen
 * definida (`vistaRapida/definicion.ts`): abre una ventana con las fotos y los datos del elemento
 * sin salir de la lista. La ficha la abre el NOMBRE de la fila (`CeldaNombreFicha`, o la columna
 * del título, que `conListados` enlaza cuando no es la primera).
 *
 * EN EL RESTO, SI ES LA PRIMERA COLUMNA, ENLAZA A LA FICHA (2026-11-24, urgente): en la lista de
 * Payload solo la primera columna abre la ficha, y Payload le pasa `link` a su celda; una celda
 * propia tiene que pintar el enlace ella. Lo vigila `listadosAbrenFicha.test.ts`.
 */
export default async function CeldaMiniatura(props: DefaultServerCellComponentProps) {
  const { cellData, payload, collectionConfig, rowData } = props;
  const id = primeraImagen(cellData);
  const imagen = id !== null ? await leerImagen(payload, id) : null;
  const miniatura = !imagen?.url ? (
    <span className="pq-miniatura pq-miniatura--vacia">Sin foto</span>
  ) : (
    <span className="pq-miniatura">
      <Image
        alt=""
        height={40}
        loading="lazy"
        sizes="40px"
        src={imagen.url}
        style={{ objectFit: "cover" }}
        width={40}
      />
    </span>
  );

  const fila = (rowData as { id?: unknown } | undefined)?.id;
  if (
    VISTAS_RAPIDAS[collectionConfig.slug] &&
    (typeof fila === "number" || typeof fila === "string")
  ) {
    const campoTitulo = collectionConfig.admin?.useAsTitle;
    const titulo = campoTitulo ? (rowData as Record<string, unknown>)[campoTitulo] : undefined;
    return (
      <BotonVistaRapida
        coleccion={collectionConfig.slug}
        id={String(fila)}
        nombre={typeof titulo === "string" && titulo.trim() ? titulo : "este elemento"}
      >
        {miniatura}
      </BotonVistaRapida>
    );
  }

  const href = props.link ? hrefDeFicha(props) : undefined;
  if (!href) return miniatura;
  return (
    <a href={href} className="pq-celda-enlace">
      {miniatura}
      <span className="sr-only">{tituloDeFila(props)}</span>
    </a>
  );
}
