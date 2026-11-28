"use client";

import { useConfig, useDocumentInfo, useFormFields } from "@payloadcms/ui";
import { useRouter } from "next/navigation";

import { CrearSinonimo } from "./CrearSinonimo";

/** El mismo «Crear sinónimo» dentro de la ficha de una búsqueda sin resultado. */
export default function CampoCrearSinonimo() {
  const router = useRouter();
  const { config } = useConfig();
  const { id, collectionSlug } = useDocumentInfo();
  const texto = useFormFields(([campos]) => campos.texto?.value);
  if ((typeof id !== "number" && typeof id !== "string") || typeof texto !== "string" || !texto) {
    return null;
  }
  return (
    <div className="field-type pq-sinonimo-campo">
      <span className="field-label">Sinónimo</span>
      <CrearSinonimo
        id={id}
        texto={texto}
        alTerminar={(quitada) => {
          // La búsqueda ya no existe: de vuelta a la lista.
          if (quitada) router.push(`${config.routes.admin}/collections/${collectionSlug}`);
        }}
      />
    </div>
  );
}
