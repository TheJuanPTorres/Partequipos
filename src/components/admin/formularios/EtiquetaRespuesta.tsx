"use client";

import { useRowLabel } from "@payloadcms/ui";

/** Título de cada fila de «Respuestas»: el campo y su respuesta, recortada. */
export default function EtiquetaRespuesta() {
  const { data, rowNumber } = useRowLabel<{ etiqueta?: string; valor?: string }>();
  const valor = (data?.valor ?? "").trim();
  const corto = valor.length > 60 ? `${valor.slice(0, 60)}…` : valor;
  return (
    <span>
      {data?.etiqueta || `Respuesta ${(rowNumber ?? 0) + 1}`}
      {corto ? `: ${corto}` : ""}
    </span>
  );
}
