"use client";

import { toast, useAllFormFields, useConfig, useDocumentInfo } from "@payloadcms/ui";
import { useEffect, useRef } from "react";

import {
  camposQueApuntan,
  EVENTO_ELIMINADOS,
  type DetalleEliminados,
  type CampoCliente,
  type EstadoFormulario,
} from "@/lib/panel/archivos/referencias";

/**
 * EL CAMPO SE VACÍA AL ELIMINAR SU ARCHIVO (tanda 30, T1). Va dentro del formulario de cada
 * ficha y de cada parte del sitio (`beforeDocumentControls`, también en los cajones). Cuando se
 * elimina un archivo en cualquier sitio del panel (`pq:archivos-eliminados`), los campos de este
 * formulario que lo tenían se vacían al instante, sin recargar. No marca el formulario como
 * cambiado: en la base el campo ya está vacío (clave foránea `ON DELETE SET NULL`).
 */
export default function LimpiarArchivoEliminado() {
  const [campos, despachar] = useAllFormFields();
  const { collectionSlug, globalSlug } = useDocumentInfo();
  const { config, getEntityConfig } = useConfig();
  const actual = useRef(campos);
  useEffect(() => {
    actual.current = campos;
  }, [campos]);

  useEffect(() => {
    const entidad = collectionSlug
      ? getEntityConfig({ collectionSlug })
      : globalSlug
        ? getEntityConfig({ globalSlug })
        : null;
    if (!entidad) return;
    const alEliminar = (e: Event) => {
      const { slug, ids } = (e as CustomEvent<DetalleEliminados>).detail ?? {};
      if (!slug || !ids?.length) return;
      // El propio archivo eliminado no se toca: su vista se cierra o redirige.
      if (collectionSlug === slug) return;
      const cambios = camposQueApuntan(
        entidad.fields as unknown as CampoCliente[],
        actual.current as unknown as EstadoFormulario,
        { slug, ids: new Set(ids) },
        (config as unknown as { blocks?: { slug: string; fields: CampoCliente[] }[] }).blocks ?? [],
      );
      for (const c of cambios) despachar({ type: "UPDATE", path: c.ruta, value: c.valor });
      if (cambios.length) {
        toast.info(
          cambios.length === 1
            ? "Se quitó de este formulario el archivo eliminado."
            : `Se quitó de ${cambios.length} campos de este formulario el archivo eliminado.`,
        );
      }
    };
    window.addEventListener(EVENTO_ELIMINADOS, alEliminar);
    return () => window.removeEventListener(EVENTO_ELIMINADOS, alEliminar);
  }, [collectionSlug, globalSlug, getEntityConfig, config, despachar]);

  return null;
}
