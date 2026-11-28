"use client";

import { useAuth } from "@payloadcms/ui";
import { useSearchParams } from "next/navigation";

/**
 * Sobre la lista de «Respuestas de formularios»: «Descargar CSV» con el filtro de la lista, SOLO
 * para el Administrador (el servidor lo exige igual). El CSV es de UN formulario: sin el filtro por
 * formulario, el botón explica qué falta.
 */
export default function BarraRespuestas() {
  const { user } = useAuth();
  const params = useSearchParams();
  if ((user as { rol?: string } | null)?.rol !== "administrador") return null;

  const filtro = params.get("where[formulario][equals]");
  const exportar = filtro
    ? `/api/respuestas-formularios/exportar?where[formulario][equals]=${encodeURIComponent(filtro)}`
    : null;

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 12,
        alignItems: "center",
        margin: "0 0 16px",
      }}
    >
      {exportar ? (
        <a href={exportar} download className="btn btn--style-primary btn--size-small">
          Descargar CSV de este formulario
        </a>
      ) : (
        <span style={{ fontSize: 13 }}>
          Para descargar el CSV, filtra la lista por un formulario (Filtros → Formulario).
        </span>
      )}
    </div>
  );
}
