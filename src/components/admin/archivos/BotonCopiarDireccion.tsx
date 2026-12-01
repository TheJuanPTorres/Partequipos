"use client";

import { IconCheck, IconCopy } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";

/**
 * «COPIAR DIRECCIÓN» de un archivo (tanda 27, tarea 4, punto 7): copia la dirección pública del
 * fichero (la del almacén de Blob) para pegarla en el HTML de una página en modo «Código» o en un
 * enlace. Va en la celda de acciones de «Fotos y archivos» (`CeldaAcciones`), junto a la vista
 * previa. Un aviso breve «Copiada» se anuncia por `aria-live`.
 */

const DURACION_AVISO_MS = 2000;

/** La dirección completa: si Payload da una ruta (`/api/media/file/…`), con el origen del panel. */
export function direccionCompleta(url: string, origen: string): string {
  return /^https?:\/\//i.test(url) ? url : new URL(url, origen).toString();
}

async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    // Sin permiso del portapapeles (o sin https): la forma antigua.
    const area = document.createElement("textarea");
    area.value = texto;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

export default function BotonCopiarDireccion({ url, nombre }: { url: string; nombre: string }) {
  const [estado, setEstado] = useState<"" | "copiada" | "error">("");
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(temporizador.current), []);

  return (
    <>
      <button
        type="button"
        className="pq-accion-archivo"
        aria-label={`Copiar dirección de ${nombre}`}
        title="Copiar dirección"
        onClick={async (e) => {
          // Dentro de «Elegir existente», la fila no tiene que darse por elegida.
          e.stopPropagation();
          const ok = await copiar(direccionCompleta(url, window.location.origin));
          setEstado(ok ? "copiada" : "error");
          clearTimeout(temporizador.current);
          temporizador.current = setTimeout(() => setEstado(""), DURACION_AVISO_MS);
        }}
      >
        {estado === "copiada" ? (
          <IconCheck aria-hidden="true" size={18} stroke={1.75} />
        ) : (
          <IconCopy aria-hidden="true" size={18} stroke={1.75} />
        )}
      </button>
      <span className="pq-accion-archivo-aviso" aria-live="polite">
        {estado === "copiada" ? "Copiada" : estado === "error" ? "No se pudo copiar" : ""}
      </span>
    </>
  );
}
