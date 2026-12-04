"use client";

import { toast } from "@payloadcms/ui";

import { crearAlmacen, instalarEnToast } from "@/lib/panel/almacenAvisos";
import { traducirAviso } from "@/lib/panel/avisosEnIngles";

/*
 * El almacén ÚNICO de avisos del panel (tanda 30, T2; detalle en `src/lib/panel/almacenAvisos.ts`).
 * Al cargar en el navegador sustituye los métodos de `toast` de `@payloadcms/ui` (el que usa
 * Payload) por los del almacén, traduciendo los textos fijos en inglés (`AVISOS_EN_INGLES`). Lo pinta
 * `PilaAvisos`; la vista de Sonner de Payload queda montada, vacía y oculta.
 */
export const almacenAvisos = crearAlmacen(traducirAviso);

if (typeof window !== "undefined") instalarEnToast(toast, almacenAvisos);
