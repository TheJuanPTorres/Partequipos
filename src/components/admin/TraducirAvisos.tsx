"use client";

import type { ReactNode } from "react";

// Al cargar, sustituye los métodos de `toast` de Payload por el almacén propio, que traduce los
// textos fijos en inglés (`AVISOS_EN_INGLES`) y alimenta la pila (`avisos/PilaAvisos.tsx`).
import "./avisos/almacen";

/** Proveedor del panel (`admin.components.providers`): no pinta nada propio. */
export default function TraducirAvisos({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}
