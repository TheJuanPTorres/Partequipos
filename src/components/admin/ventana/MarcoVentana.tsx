"use client";

import { IconX } from "@tabler/icons-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const ENFOCABLES =
  'a[href], button:not([disabled]), video[controls], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * EL MARCO DE LAS VENTANAS DEL PANEL: la «Vista previa» de un archivo (tanda 27 t5) y la «Vista
 * rápida» de una fila (tanda 28 t1) comparten este diálogo y sus reglas.
 *
 * DIÁLOGO NATIVO (`<dialog>` con `showModal`): el resto de la página queda inerte, el foco no
 * sale, Esc y la X cierran, y al cerrar quien la abrió devuelve el foco a su botón (`alCerrar`).
 *
 * DENTRO DE «ELEGIR EXISTENTE» se monta en el cajón de Payload, no en `body`: ese cajón tiene su
 * propia trampa de foco (`focus-trap`), que devolvería el foco al cajón si la ventana estuviera
 * fuera. Y Tab y Esc se paran aquí, para que ni esa trampa ni el «Esc cierra el cajón» de Payload
 * actúen: Esc cierra solo esta ventana y lo elegido no se pierde.
 *
 * Solo se pinta en el navegador: quien la usa la carga sin servidor (`dynamic(..., { ssr: false })`).
 */
export function MarcoVentana({
  antetitulo,
  titulo,
  etiquetaCerrar,
  origen,
  alCerrar,
  ocupada = false,
  acciones,
  alTeclear,
  children,
}: {
  /** «Vista previa», «Vista rápida»… */
  antetitulo: string;
  titulo: string;
  etiquetaCerrar: string;
  /** El botón que la abre: dice si está dentro de un cajón de Payload. */
  origen: () => HTMLElement | null;
  alCerrar: () => void;
  /** `aria-busy` del cuerpo mientras carga. */
  ocupada?: boolean;
  /** Botones de la cabecera, antes de la X (p. ej. «Anterior» y «Siguiente»). */
  acciones?: ReactNode;
  /** Teclas propias de la ventana (flechas…). Tab y Esc ya los trata el marco. */
  alTeclear?: (e: KeyboardEvent) => void;
  children: ReactNode;
}) {
  const idTitulo = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  const teclas = useRef(alTeclear);
  useEffect(() => {
    teclas.current = alTeclear;
  }, [alTeclear]);
  // Dónde se monta: el cajón de Payload que contiene el botón, o la página.
  const [destino] = useState<Element>(
    () => origen()?.closest('[class*="modal-item"]') ?? document.body,
  );

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (!d.open) d.showModal();

    // En la fase de captura de `window`: antes que la trampa de foco y el Esc de Payload.
    function teclear(e: KeyboardEvent) {
      if (!d || !d.open) return;
      if (e.key === "Escape") {
        // El cierre lo hace el propio diálogo (`cancel`); que no cierre además el cajón.
        e.stopPropagation();
        return;
      }
      if (e.key !== "Tab") {
        teclas.current?.(e);
        return;
      }
      e.stopPropagation();
      const enfocables = [...d.querySelectorAll<HTMLElement>(ENFOCABLES)].filter(
        (el) => el.getClientRects().length > 0,
      );
      const primero = enfocables[0];
      const ultimo = enfocables.at(-1);
      if (!primero || !ultimo) return;
      const activo = document.activeElement;
      if (e.shiftKey && (activo === primero || !d.contains(activo))) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && (activo === ultimo || !d.contains(activo))) {
        e.preventDefault();
        primero.focus();
      }
    }
    window.addEventListener("keydown", teclear, true);
    return () => window.removeEventListener("keydown", teclear, true);
  }, []);

  return createPortal(
    <dialog
      ref={dialogo}
      className="pq-vp"
      aria-labelledby={idTitulo}
      onClose={alCerrar}
      // Un clic en el fondo (fuera de la caja) cierra; dentro, no llega a la fila de la lista.
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === dialogo.current) dialogo.current?.close();
      }}
    >
      <div className="pq-vp__caja">
        <header className="pq-vp__cabecera">
          <h2 id={idTitulo} className="pq-vp__titulo">
            <span className="pq-vp__antetitulo">{antetitulo}</span>
            {titulo}
          </h2>
          {acciones}
          <button
            type="button"
            className="pq-vp__cerrar"
            aria-label={etiquetaCerrar}
            onClick={() => dialogo.current?.close()}
          >
            <IconX aria-hidden="true" size={20} />
          </button>
        </header>

        <div className="pq-vp__cuerpo" aria-live="polite" aria-busy={ocupada}>
          {children}
        </div>
      </div>
    </dialog>,
    destino,
  );
}
