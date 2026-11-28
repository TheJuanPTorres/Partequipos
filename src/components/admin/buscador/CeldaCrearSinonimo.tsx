"use client";

import { useRouter } from "next/navigation";
import type { DefaultCellComponentProps } from "payload";

import { CrearSinonimo } from "./CrearSinonimo";

/** Columna «Sinónimo» de «Búsquedas sin resultado»: el botón «Crear sinónimo» de cada fila. */
export default function CeldaCrearSinonimo({ rowData }: DefaultCellComponentProps) {
  const router = useRouter();
  const fila = rowData as { id?: unknown; texto?: unknown } | undefined;
  const id = fila?.id;
  const texto = typeof fila?.texto === "string" ? fila.texto : "";
  if ((typeof id !== "number" && typeof id !== "string") || !texto) return null;
  // Guardado: la lista se vuelve a pedir (la fila desaparece si la búsqueda se quitó).
  return <CrearSinonimo id={id} texto={texto} alTerminar={() => router.refresh()} />;
}
