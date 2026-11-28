"use client";

import { toast } from "@payloadcms/ui";
import { useId, useMemo, useRef, useState } from "react";

import { MAX_SINONIMO, sugerenciasDeDestino } from "@/lib/buscador/sinonimoNuevo";

type Respuesta = { ok?: boolean; mensaje?: string; quitada?: boolean };

/**
 * «Crear sinónimo» de una búsqueda sin resultado (2026-11-28): un botón que despliega dos campos,
 * «Lo que buscaron» (nace con el texto de la búsqueda y se puede corregir) y «Es lo mismo que» (a
 * qué palabra apunta), y guarda en «Sinónimos propios» del global «Buscador» por el endpoint de la
 * colección. El servidor comprueba la sesión y prueba que el sinónimo encuentra algo antes de
 * guardarlo.
 *
 * No es un `<form>`: en la ficha va dentro del formulario del documento. Intro guarda y Escape
 * cierra; al cerrar, el foco vuelve al botón.
 */
export function CrearSinonimo({
  id,
  texto,
  alTerminar,
}: {
  id: number | string;
  texto: string;
  /** Tras guardar: la lista se refresca; la ficha vuelve a la lista si la búsqueda se quitó. */
  alTerminar: (quitada: boolean) => void;
}) {
  const uid = useId();
  const boton = useRef<HTMLButtonElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [termino, setTermino] = useState(texto);
  const [apunta, setApunta] = useState("");
  const [quitar, setQuitar] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sugerencias = useMemo(() => sugerenciasDeDestino(), []);
  const puede = !guardando && termino.trim() !== "" && apunta.trim() !== "";

  function cerrar() {
    setAbierto(false);
    setError(null);
    // El botón vuelve a pintarse al cerrar: el foco, después de ese pintado.
    requestAnimationFrame(() => boton.current?.focus());
  }

  async function guardar() {
    if (!puede) return;
    setGuardando(true);
    setError(null);
    try {
      const r = await fetch(
        `/api/busquedas-sin-resultado/${encodeURIComponent(String(id))}/sinonimo/`,
        {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ termino, apunta, quitar }),
        },
      );
      const cuerpo = (await r.json().catch(() => null)) as Respuesta | null;
      if (!r.ok || !cuerpo?.ok) {
        setError(cuerpo?.mensaje ?? `No se pudo guardar (respuesta ${r.status} del servidor).`);
        return;
      }
      toast.success(cuerpo.mensaje ?? "Sinónimo guardado.");
      setAbierto(false);
      setApunta("");
      alTerminar(cuerpo.quitada === true);
    } catch {
      setError("No se pudo contactar con el servidor. Revisa la conexión e inténtalo otra vez.");
    } finally {
      setGuardando(false);
    }
  }

  const teclas = (ev: React.KeyboardEvent) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      ev.stopPropagation();
      void guardar();
    } else if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      cerrar();
    }
  };

  if (!abierto) {
    return (
      <button
        ref={boton}
        type="button"
        className="btn btn--style-secondary btn--size-small pq-sinonimo__abrir"
        aria-label={`Crear sinónimo para «${texto}»`}
        onClick={(ev) => {
          // En la lista, la fila no debe abrir la ficha al pulsar el botón.
          ev.stopPropagation();
          setTermino(texto);
          setAbierto(true);
        }}
      >
        Crear sinónimo
      </button>
    );
  }

  return (
    // El clic dentro del recuadro tampoco abre la ficha de la fila.
    <div
      className="pq-sinonimo"
      role="group"
      aria-label={`Crear sinónimo para «${texto}»`}
      onClick={(ev) => ev.stopPropagation()}
    >
      <label className="pq-sinonimo__campo" htmlFor={`${uid}-termino`}>
        <span>Lo que buscaron</span>
        <input
          id={`${uid}-termino`}
          type="text"
          maxLength={MAX_SINONIMO}
          value={termino}
          disabled={guardando}
          aria-describedby={`${uid}-ayuda`}
          onChange={(ev) => setTermino(ev.target.value)}
          onKeyDown={teclas}
        />
      </label>
      <label className="pq-sinonimo__campo" htmlFor={`${uid}-apunta`}>
        <span>Es lo mismo que</span>
        <input
          id={`${uid}-apunta`}
          type="text"
          maxLength={MAX_SINONIMO}
          placeholder="la palabra que usa el catálogo"
          list={`${uid}-sugerencias`}
          autoComplete="off"
          // Se abre para escribir aquí: es el único dato que falta.
          autoFocus
          value={apunta}
          disabled={guardando}
          aria-describedby={`${uid}-ayuda`}
          onChange={(ev) => setApunta(ev.target.value)}
          onKeyDown={teclas}
        />
        <datalist id={`${uid}-sugerencias`}>
          {sugerencias.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </label>
      <p className="pq-sinonimo__ayuda" id={`${uid}-ayuda`}>
        Quien escriba lo primero encontrará también lo segundo. Si buscaron varias palabras, deja
        solo la que el buscador no conoce.
      </p>
      <label className="pq-sinonimo__casilla">
        <input
          type="checkbox"
          checked={quitar}
          disabled={guardando}
          onChange={(ev) => setQuitar(ev.target.checked)}
        />
        <span>Quitarla de esta lista si ya encuentra resultados</span>
      </label>
      <div className="pq-sinonimo__botones">
        <button
          type="button"
          className="btn btn--style-primary btn--size-small"
          disabled={!puede}
          onClick={() => void guardar()}
        >
          {guardando ? "Guardando…" : "Guardar sinónimo"}
        </button>
        <button
          type="button"
          className="btn btn--style-secondary btn--size-small"
          disabled={guardando}
          onClick={cerrar}
        >
          Cancelar
        </button>
      </div>
      <p className="pq-sinonimo__error" role="alert">
        {error}
      </p>
    </div>
  );
}
