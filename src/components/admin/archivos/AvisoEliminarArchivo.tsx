"use client";

import { ConfirmationModal, useConfig, useModal } from "@payloadcms/ui";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import {
  borradoDe,
  EVENTO_ELIMINADOS,
  type DetalleEliminados,
  juntarUsos,
  textoUsos,
  type UsoAviso,
} from "@/lib/panel/archivos/referencias";

/**
 * ELIMINAR UN ARCHIVO EN USO (tanda 30, T1). Proveedor del panel (`admin.components.providers`).
 *
 * Envuelve `fetch` UNA vez: Payload elimina con `DELETE /api/<colección>/<id>` (desde la ficha o el
 * cajón «Editar» de un campo) o `DELETE /api/<colección>?where[id][in]…` (desde la lista). Si es
 * una colección de subidas:
 * 1. ANTES pregunta dónde se usa (`/api/<colección>/usos/`). Si se usa, avisa «Se usa en N
 *    sitios» con la lista y sus enlaces: «Quitar de todos y eliminar» o «Cancelar». Al cancelar
 *    no se envía nada (Payload enseña «No se eliminó…»).
 * 2. DESPUÉS, si se eliminó, avisa a los formularios abiertos (`pq:archivos-eliminados`): el
 *    campo que lo tenía se vacía al instante (`LimpiarArchivoEliminado`). En la base, el servidor
 *    ya quitó todas las referencias (`limpiarReferencias.ts`).
 */

type Pregunta = {
  usos: UsoAviso[];
  hayMas: boolean;
  archivos: number;
  responder: (seguir: boolean) => void;
};

const estado: {
  archivos: Set<string>;
  api: string;
  preguntar: ((p: Omit<Pregunta, "responder">) => Promise<boolean>) | null;
} = { archivos: new Set(), api: "/api", preguntar: null };

const marca = Symbol.for("partequipos.avisoEliminarArchivo");
const w = (typeof window !== "undefined" ? window : null) as
  (Window & Record<symbol, unknown>) | null;

if (w && !w[marca]) {
  const original = w.fetch.bind(w);
  w.fetch = async (entrada: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof entrada === "string" ? entrada : entrada instanceof URL ? entrada.href : entrada.url;
    const metodo = init?.method ?? (entrada instanceof Request ? entrada.method : undefined);
    const borrado = borradoDe(metodo, url, estado.archivos, estado.api);
    if (!borrado) return original(entrada, init);

    // 1. ¿Se usa? Si no se puede saber, se elimina igual (Payload ya pidió confirmación).
    try {
      const r = await original(`${estado.api}/${borrado.slug}/usos/?ids=${borrado.ids.join(",")}`, {
        credentials: "include",
        headers: { accept: "application/json" },
      });
      if (r.ok && estado.preguntar) {
        const { usos, hayMas } = juntarUsos(
          ((await r.json()) as { usos: Parameters<typeof juntarUsos>[0] }).usos ?? {},
        );
        if (usos.length > 0) {
          const seguir = await estado.preguntar({ usos, hayMas, archivos: borrado.ids.length });
          if (!seguir) {
            return new Response(
              JSON.stringify({
                errors: [{ message: "No se eliminó: el archivo se sigue usando." }],
              }),
              { status: 400, headers: { "content-type": "application/json" } },
            );
          }
        }
      }
    } catch (error) {
      console.error("[archivos] no se pudo consultar dónde se usa antes de eliminar:", error);
    }

    // 2. Eliminar y avisar a los formularios abiertos con los que de verdad se eliminaron.
    const respuesta = await original(entrada, init);
    if (respuesta.ok) {
      let ids = borrado.ids;
      try {
        const j = (await respuesta.clone().json()) as {
          doc?: { id?: unknown };
          docs?: { id?: unknown }[];
        };
        const devueltos = [j.doc?.id, ...(j.docs ?? []).map((d) => d.id)]
          .map(Number)
          .filter((n) => Number.isInteger(n));
        if (devueltos.length) ids = devueltos;
      } catch {
        /* sin cuerpo: los pedidos */
      }
      w.dispatchEvent(
        new CustomEvent<DetalleEliminados>(EVENTO_ELIMINADOS, {
          detail: { slug: borrado.slug, ids },
        }),
      );
    }
    return respuesta;
  };
  w[marca] = true;
}

const SLUG_MODAL = "pq-eliminar-archivo-en-uso";

export default function AvisoEliminarArchivo({ children }: { children?: ReactNode }) {
  const { config } = useConfig();
  const { openModal, closeModal, isModalOpen } = useModal();
  const [pregunta, setPregunta] = useState<Pregunta | null>(null);
  const vista = useRef(false);

  useEffect(() => {
    estado.api = config.routes.api;
    estado.archivos = new Set(config.collections.filter((c) => c.upload).map((c) => c.slug));
  }, [config]);

  useEffect(() => {
    estado.preguntar = (p) => new Promise<boolean>((responder) => setPregunta({ ...p, responder }));
    return () => {
      estado.preguntar = null;
    };
  }, []);

  useEffect(() => {
    if (pregunta) openModal(SLUG_MODAL);
  }, [pregunta, openModal]);

  const responder = useCallback(
    (seguir: boolean) => {
      setPregunta((p) => {
        p?.responder(seguir);
        return null;
      });
      vista.current = false;
      closeModal(SLUG_MODAL);
    },
    [closeModal],
  );

  // Cerrada con Escape o fuera del recuadro: es «Cancelar».
  const visible = isModalOpen(SLUG_MODAL);
  // Solo después de haberse VISTO abierta (en el primer pintado aún no lo está).
  useEffect(() => {
    if (visible) vista.current = true;
    else if (vista.current && pregunta) responder(false);
  }, [visible, pregunta, responder]);

  return (
    <>
      {children}
      {pregunta ? (
        <ConfirmationModal
          modalSlug={SLUG_MODAL}
          className="pq-eliminar-en-uso"
          heading={`${textoUsos(pregunta.usos.length, pregunta.hayMas, pregunta.archivos)}`}
          body={
            <>
              <p>
                {pregunta.archivos > 1 ? "Estos archivos se quitarán" : "Este archivo se quitará"}{" "}
                de todos estos sitios al eliminar{pregunta.archivos > 1 ? "los" : "lo"}. Los campos
                quedarán vacíos y el sitio no lo mostrará.
              </p>
              <ul className="pq-eliminar-en-uso__lista">
                {pregunta.usos.map((u) => (
                  <li key={u.href}>
                    <span className="pq-eliminar-en-uso__coleccion">{u.coleccion}</span>{" "}
                    <a href={u.href} target="_blank" rel="noopener noreferrer">
                      {u.titulo}
                      <span className="pq-solo-lectores"> (se abre en otra pestaña)</span>
                    </a>
                  </li>
                ))}
              </ul>
              {pregunta.hayMas ? <p>Y en más fichas: se muestran las primeras.</p> : null}
            </>
          }
          confirmLabel="Quitar de todos y eliminar"
          cancelLabel="Cancelar"
          onConfirm={() => responder(true)}
          onCancel={() => responder(false)}
        />
      ) : null}
    </>
  );
}
