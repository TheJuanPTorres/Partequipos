"use client";

import { useTableColumns } from "@payloadcms/ui";
import { useEffect, useRef } from "react";

import { CAMPO_ACCIONES } from "@/lib/panel/archivos/columna";

/**
 * La columna «Acciones» SIEMPRE a la vista (tanda 27 t5). Payload deja apagada una columna nueva
 * a quien ya tenía guardadas sus columnas de esa lista, y el botón «Vista previa» va en cada
 * fila: si la columna existe y está apagada, se enciende (una vez por carga). No pinta nada.
 */
export default function ColumnaAccionesSiempre() {
  const { columns, toggleColumn } = useTableColumns();
  const hecho = useRef(false);
  const apagada = columns?.some((c) => c.accessor === CAMPO_ACCIONES && !c.active) ?? false;

  useEffect(() => {
    if (!apagada || hecho.current) return;
    hecho.current = true;
    void toggleColumn(CAMPO_ACCIONES);
  }, [apagada, toggleColumn]);

  return null;
}
