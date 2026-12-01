"use client";

import type { DefaultCellComponentProps } from "payload";

import BotonCopiarDireccion from "./BotonCopiarDireccion";
import BotonVistaPrevia from "./BotonVistaPrevia";

/**
 * Columna «ACCIONES» de las listas de «Fotos y archivos» (Imágenes, Documentos, Vídeos y
 * Fuentes) y del selector «Elegir existente» (tanda 27 t5; `lib/panel/archivos/acciones.ts`).
 *
 * ES EL CONTENEDOR DE LOS BOTONES DE CADA ARCHIVO: una acción nueva (p. ej. «Copiar dirección»)
 * se añade aquí, como otro botón `pq-accion-archivo` dentro de `pq-acciones-archivo`, y no en
 * una columna aparte.
 */
export default function CeldaAcciones({ rowData, collectionSlug }: DefaultCellComponentProps) {
  const fila = (rowData ?? {}) as Record<string, unknown>;
  const id = typeof fila.id === "number" || typeof fila.id === "string" ? fila.id : null;
  if (id === null) return null;
  const nombre =
    [fila.filename, fila.titulo, fila.nombre].find(
      (v): v is string => typeof v === "string" && v.trim() !== "",
    ) ?? `archivo ${id}`;
  const url = typeof fila.url === "string" && fila.url.trim() ? fila.url : null;

  return (
    <span className="pq-acciones-archivo">
      <BotonVistaPrevia coleccion={collectionSlug} id={id} nombre={nombre} />
      {url ? <BotonCopiarDireccion url={url} nombre={nombre} /> : null}
    </span>
  );
}
