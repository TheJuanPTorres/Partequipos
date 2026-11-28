"use client";

import { useRowLabel } from "@payloadcms/ui";

import { ETIQUETAS_TIPO, type TipoCampo } from "@/lib/formulariosPublicos/tipos";

/** Título de cada fila de «Campos»: «3. Teléfono (Teléfono)», con la etiqueta y el tipo. */
export default function EtiquetaCampo() {
  const { data, rowNumber } = useRowLabel<{ etiqueta?: string; tipo?: TipoCampo }>();
  const n = (rowNumber ?? 0) + 1;
  const etiqueta = data?.etiqueta?.trim();
  const tipo = data?.tipo ? ETIQUETAS_TIPO[data.tipo] : "";
  return <span>{etiqueta ? `${n}. ${etiqueta}${tipo ? ` · ${tipo}` : ""}` : `Campo ${n}`}</span>;
}
