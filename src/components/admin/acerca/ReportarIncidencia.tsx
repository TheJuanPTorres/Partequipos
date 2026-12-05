"use client";

import { IconClipboardCopy, IconMail } from "@tabler/icons-react";
import { useId, useState } from "react";

import {
  CAMPO_DISPOSITIVO,
  textoIncidencia,
  type PlantillaIncidencia,
} from "@/lib/acerca/plantillaIncidencia";

/**
 * «REPORTAR INCIDENCIA» (tanda 31, T8). Un formulario con los campos de la plantilla de D; no
 * guarda nada ni lo manda a ningún servidor: abre el correo de soporte con el texto o lo copia.
 * «Dispositivo y navegador» se rellena solo (se puede corregir).
 */
export function ReportarIncidencia({
  plantilla,
  correoSoporte,
  version,
}: {
  plantilla: PlantillaIncidencia;
  correoSoporte: string | null;
  version: string;
}) {
  const base = useId();
  const [abierto, setAbierto] = useState(false);
  const [valores, setValores] = useState<Record<string, string>>({});
  const [copiado, setCopiado] = useState(false);

  // Al abrir, «Dispositivo y navegador» se rellena con el del navegador (se puede corregir).
  const abrir = () => {
    const campo = plantilla.campos.find((c) => CAMPO_DISPOSITIVO.test(c.titulo));
    if (campo) {
      setValores((v) => (v[campo.titulo] ? v : { ...v, [campo.titulo]: navigator.userAgent }));
    }
    setAbierto(true);
  };

  const texto = `${textoIncidencia(plantilla, valores)}\n\nVersión del sitio: ${version}`;
  const resumen = (valores[plantilla.campos[0]?.titulo ?? ""] ?? "").trim().slice(0, 60);
  const asunto = `Incidencia en el panel de Partequipos${resumen ? `: ${resumen}` : ""}`;

  if (!abierto) {
    return (
      <button className="btn btn--style-primary btn--size-medium" onClick={abrir} type="button">
        Reportar incidencia
      </button>
    );
  }

  return (
    <form className="pq-incidencia" onSubmit={(e) => e.preventDefault()}>
      <h3 className="pq-incidencia__titulo">{plantilla.titulo}</h3>
      {plantilla.intro ? <p className="pq-incidencia__intro">{plantilla.intro}</p> : null}
      {plantilla.campos.map((c, i) => {
        const id = `${base}-${i}`;
        const ayuda = c.ayuda ? `${id}-ayuda` : undefined;
        const valor = valores[c.titulo] ?? "";
        const cambiar = (v: string) => setValores((x) => ({ ...x, [c.titulo]: v }));
        return (
          <div className="pq-incidencia__campo" key={c.titulo}>
            <label htmlFor={id}>{c.titulo}</label>
            {c.ayuda ? (
              <p className="pq-incidencia__ayuda" id={ayuda}>
                {c.ayuda}
              </p>
            ) : null}
            {c.opciones.length ? (
              <select
                aria-describedby={ayuda}
                id={id}
                onChange={(e) => cambiar(e.target.value)}
                value={valor}
              >
                <option value="">Elige una</option>
                {c.opciones.map((o) => (
                  <option key={o.nombre} value={o.nombre}>
                    {o.nombre}
                    {o.definicion ? ` — ${o.definicion}` : ""}
                  </option>
                ))}
              </select>
            ) : (
              <textarea
                aria-describedby={ayuda}
                id={id}
                onChange={(e) => cambiar(e.target.value)}
                rows={CAMPO_DISPOSITIVO.test(c.titulo) ? 2 : 3}
                value={valor}
              />
            )}
          </div>
        );
      })}
      <div className="pq-incidencia__acciones">
        {correoSoporte ? (
          <a
            className="btn btn--style-primary btn--size-medium"
            href={`mailto:${correoSoporte}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(texto)}`}
          >
            <IconMail aria-hidden="true" size={16} /> Enviar por correo
          </a>
        ) : null}
        <button
          className="btn btn--style-secondary btn--size-medium"
          onClick={async () => {
            await navigator.clipboard.writeText(texto);
            setCopiado(true);
          }}
          type="button"
        >
          <IconClipboardCopy aria-hidden="true" size={16} /> Copiar el texto
        </button>
        <button
          className="btn btn--style-subtle btn--size-medium"
          onClick={() => setAbierto(false)}
          type="button"
        >
          Cerrar
        </button>
      </div>
      <p aria-live="polite" className="pq-incidencia__estado" role="status">
        {copiado ? "Texto copiado. Pégalo en un correo a soporte y adjunta la captura." : ""}
      </p>
    </form>
  );
}
