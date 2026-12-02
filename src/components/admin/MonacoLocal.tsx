"use client";

import { loader } from "@monaco-editor/react";
import type { ReactNode } from "react";

import { RUTA_MONACO } from "@/lib/panel/monaco";

/*
 * Apunta el cargador de Monaco a nuestro origen (`src/lib/panel/monaco.ts`) UNA vez, al cargar el
 * módulo en el navegador: así queda configurado antes de que se monte el primer editor `code` o
 * `json` del panel. Sin esto, el cargador pide Monaco a `cdn.jsdelivr.net`, que la CSP bloquea.
 */
if (typeof window !== "undefined") {
  loader.config({ paths: { vs: RUTA_MONACO } });
}

/** Proveedor del panel (`admin.components.providers`): no pinta nada propio. */
export default function MonacoLocal({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}
