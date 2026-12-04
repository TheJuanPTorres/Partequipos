"use client";

import { useAuth, useDocumentInfo } from "@payloadcms/ui";
import { useId } from "react";

import { OPCIONES_TEMA } from "@/lib/panel/tema";

import { useTemaPanel } from "./TemaPanel";

/**
 * «Tema del panel» en la cuenta (tanda 29 t5): campo `ui` de Usuarios, sin columna en la base.
 * Solo se pinta en la ficha del PROPIO usuario (su cuenta): el tema es suyo, y en la ficha de otro
 * usuario no tendría sentido cambiar el de quien mira. Sustituye al selector de Payload («Tema
 * del panel» de «Ajustes»), que no tiene «Según la hora» y se oculta con CSS (`custom.scss`).
 *
 * Radios nativos en un `fieldset` con su `legend`: teclado (flechas) y lector de pantalla de serie.
 */
export function SelectorTema() {
  const tema = useTemaPanel();
  const { user } = useAuth();
  const { id } = useDocumentInfo();
  const nombre = useId();

  if (!tema || !user || id === undefined || String(user.id) !== String(id)) return null;

  return (
    <fieldset className="pq-selector-tema field-type">
      <legend className="field-label">Tema del panel</legend>
      <p className="field-description">
        Se guarda para tu usuario y se aplica al momento. Solo cambia cómo ves el panel, no la web.
      </p>
      <div className="pq-selector-tema__opciones">
        {OPCIONES_TEMA.map((o) => (
          <label className="pq-selector-tema__opcion" key={o.valor}>
            <input
              checked={tema.preferencia === o.valor}
              name={nombre}
              onChange={() => tema.elegir(o.valor)}
              type="radio"
              value={o.valor}
            />
            <span>{o.etiqueta}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
