"use client";

import {
  IconChevronLeft,
  IconChevronRight,
  IconExternalLink,
  IconPencil,
  IconPhotoOff,
} from "@tabler/icons-react";
import { getImageProps } from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";

import { urlMiniatura } from "@/lib/panel/miniatura";
import type { Foto, VistaRapida } from "@/lib/panel/vistaRapida/definicion";
import {
  filasUnicas,
  MARCA_BOTON,
  moverFoto,
  vecinasDe,
  type FilaDeLista,
} from "@/lib/panel/vistaRapida/vecinas";

import { Aviso } from "../aviso/Aviso";
import { MarcoVentana } from "../ventana/MarcoVentana";

type Estado =
  { fase: "cargando" } | { fase: "error"; mensaje: string } | { fase: "lista"; vista: VistaRapida };
type FilaConBoton = FilaDeLista & { boton: HTMLButtonElement };

const SIN_CARGAR = "No se pudo cargar la vista rápida.";

/** Las filas de la lista donde está el botón, tal como se ven ahora (filtro y orden incluidos). */
function filasDeLaLista(origen: HTMLElement | null, coleccion: string): FilaConBoton[] {
  const lista = origen?.closest("table") ?? document;
  const botones = [...lista.querySelectorAll<HTMLButtonElement>(`button[${MARCA_BOTON}]`)];
  return filasUnicas(
    botones.map((boton) => ({
      boton,
      coleccion: boton.dataset.coleccion ?? "",
      id: boton.dataset.id ?? "",
      nombre: boton.dataset.nombre ?? "",
    })),
    coleccion,
  );
}

/**
 * VENTANA DE «VISTA RÁPIDA» de una fila (tanda 28 t1): todas las fotos del elemento en grande, sus
 * datos, «Editar», «Ver en el sitio» y «Anterior / Siguiente» por las filas de la lista, sin
 * cerrar. El diálogo (foco, Esc, X) es el marco común, `MarcoVentana`.
 *
 * Los datos se piden al abrir y al cambiar de fila: `GET /api/<colección>/<id>/vista-rapida/`.
 */
export default function VentanaVistaRapida({
  inicial,
  origen,
  alCerrar,
}: {
  inicial: FilaDeLista;
  /** El botón que la abrió. */
  origen: () => HTMLElement | null;
  /** Recibe la miniatura de la fila que se estaba viendo, para devolverle el foco. */
  alCerrar: (ultimo: HTMLElement | null) => void;
}) {
  const [fila, setFila] = useState<FilaDeLista>(inicial);
  const [estado, setEstado] = useState<Estado>({ fase: "cargando" });
  const [foto, setFoto] = useState(0);
  // Las filas no cambian mientras la ventana está abierta: la lista queda inerte debajo.
  const [filas] = useState(() => filasDeLaLista(origen(), inicial.coleccion));
  const vecinas = useMemo(() => vecinasDe(filas, fila.id), [filas, fila.id]);

  useEffect(() => {
    const cancelar = new AbortController();
    fetch(`/api/${fila.coleccion}/${encodeURIComponent(fila.id)}/vista-rapida/`, {
      credentials: "include",
      signal: cancelar.signal,
    })
      .then(async (r) => {
        const cuerpo = (await r.json().catch(() => null)) as {
          vista?: VistaRapida;
          error?: string;
        } | null;
        if (!r.ok || !cuerpo?.vista) throw new Error(cuerpo?.error ?? SIN_CARGAR);
        setEstado({ fase: "lista", vista: cuerpo.vista });
      })
      .catch((error: unknown) => {
        if (cancelar.signal.aborted) return;
        setEstado({
          fase: "error",
          mensaje: error instanceof Error && error.message ? error.message : SIN_CARGAR,
        });
      });
    return () => cancelar.abort();
  }, [fila.coleccion, fila.id]);

  const irA = useCallback((destino: FilaDeLista | null) => {
    if (!destino) return;
    setEstado({ fase: "cargando" });
    setFoto(0);
    setFila({ coleccion: destino.coleccion, id: destino.id, nombre: destino.nombre });
  }, []);

  const fotos = estado.fase === "lista" ? estado.vista.fotos : [];
  const total = fotos.length;

  // ← y → pasan de foto, salvo si se está escribiendo o en un control que usa las flechas.
  const alTeclear = useCallback(
    (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (e.altKey || e.ctrlKey || e.metaKey || total < 2) return;
      const en = e.target as HTMLElement | null;
      if (en?.closest("input, textarea, select, video, [contenteditable]")) return;
      e.preventDefault();
      setFoto((actual) => moverFoto(actual, e.key === "ArrowLeft" ? -1 : 1, total));
    },
    [total],
  );

  // En los extremos los botones se anuncian desactivados (`aria-disabled`) pero conservan el
  // foco: con `disabled`, al llegar a la última fila el foco se perdía.
  const navegacion =
    vecinas.total > 1 ? (
      <div className="pq-vr__filas" role="group" aria-label="Otras filas de la lista">
        <button
          type="button"
          className="pq-vr__fila"
          aria-disabled={!vecinas.anterior}
          onClick={() => irA(vecinas.anterior)}
        >
          <IconChevronLeft aria-hidden="true" size={18} />
          <span>Anterior</span>
        </button>
        <span className="pq-vr__posicion">
          {vecinas.posicion} de {vecinas.total}
        </span>
        <button
          type="button"
          className="pq-vr__fila"
          aria-disabled={!vecinas.siguiente}
          onClick={() => irA(vecinas.siguiente)}
        >
          <span>Siguiente</span>
          <IconChevronRight aria-hidden="true" size={18} />
        </button>
      </div>
    ) : null;

  return (
    <MarcoVentana
      antetitulo="Vista rápida"
      titulo={estado.fase === "lista" ? estado.vista.titulo : fila.nombre}
      etiquetaCerrar="Cerrar la vista rápida"
      origen={origen}
      alCerrar={() => alCerrar(filas.find((f) => f.id === fila.id)?.boton ?? null)}
      ocupada={estado.fase === "cargando"}
      acciones={navegacion}
      alTeclear={alTeclear}
    >
      {estado.fase === "cargando" ? <p className="pq-vp__estado">Cargando…</p> : null}
      {estado.fase === "error" ? (
        <Aviso tono="error" rol="alerta">
          {estado.mensaje}
        </Aviso>
      ) : null}
      {estado.fase === "lista" ? (
        <>
          <Galeria
            fotos={fotos}
            actual={Math.min(foto, Math.max(0, total - 1))}
            alElegir={setFoto}
            nombre={estado.vista.titulo}
          />
          <Ficha vista={estado.vista} />
        </>
      ) : null}
    </MarcoVentana>
  );
}

function Galeria({
  fotos,
  actual,
  alElegir,
  nombre,
}: {
  fotos: Foto[];
  actual: number;
  alElegir: (i: number) => void;
  nombre: string;
}) {
  const foto = fotos[actual];
  // Por el optimizador, al ancho de la ventana: el original puede pesar varios MB.
  const props = useMemo(() => {
    if (!foto) return null;
    if (!foto.ancho || !foto.alto) return { src: foto.url };
    const { props: p } = getImageProps({
      src: foto.url,
      alt: "",
      width: foto.ancho,
      height: foto.alto,
      sizes: "(max-width: 1100px) 100vw, 1100px",
    });
    return { src: p.src, srcSet: p.srcSet, sizes: p.sizes, width: foto.ancho, height: foto.alto };
  }, [foto]);

  if (!foto || !props) {
    return (
      <>
        <div className="pq-vp__sin-vista">
          <IconPhotoOff aria-hidden="true" size={48} stroke={1.25} />
          <p>Sin foto</p>
        </div>
        <Aviso tono="aviso" titulo="Este elemento no tiene ninguna foto">
          En la web saldrá sin imagen. Ábrelo con «Editar» y súbele al menos una.
        </Aviso>
      </>
    );
  }

  const varias = fotos.length > 1;
  return (
    <section className="pq-vr__galeria" aria-label={`Fotos de ${nombre}`}>
      <div className="pq-vp__lienzo pq-vr__lienzo">
        {varias ? (
          <button
            type="button"
            className="pq-vr__flecha pq-vr__flecha--anterior"
            aria-label="Foto anterior"
            aria-disabled={actual === 0}
            onClick={() => alElegir(moverFoto(actual, -1, fotos.length))}
          >
            <IconChevronLeft aria-hidden="true" size={24} />
          </button>
        ) : null}
        {/* eslint-disable-next-line @next/next/no-img-element -- ya sale del optimizador */}
        <img
          {...props}
          key={foto.url}
          alt={foto.alt || `Foto ${actual + 1} de ${nombre}`}
          className="pq-vp__imagen"
          decoding="async"
          // Una imagen pequeña no se amplía. Con sus medidas, la caja se RESERVA antes de que
          // cargue (ancho y proporción): si no, la ventana se abría sin foto y saltaba al llegar.
          style={
            foto.ancho && foto.alto
              ? {
                  width: `min(100%, ${foto.ancho}px)`,
                  aspectRatio: `${foto.ancho} / ${foto.alto}`,
                }
              : undefined
          }
        />
        {varias ? (
          <button
            type="button"
            className="pq-vr__flecha pq-vr__flecha--siguiente"
            aria-label="Foto siguiente"
            aria-disabled={actual === fotos.length - 1}
            onClick={() => alElegir(moverFoto(actual, 1, fotos.length))}
          >
            <IconChevronRight aria-hidden="true" size={24} />
          </button>
        ) : null}
      </div>
      {varias ? (
        <>
          <p className="pq-vr__contador">
            Foto {actual + 1} de {fotos.length}
          </p>
          <ul className="pq-vr__tira" aria-label="Elegir foto">
            {fotos.map((f, i) => (
              <li key={`${f.url}-${i}`}>
                <button
                  type="button"
                  className="pq-vr__mini"
                  aria-label={`Ver la foto ${i + 1} de ${fotos.length}`}
                  aria-current={i === actual ? "true" : undefined}
                  onClick={() => alElegir(i)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- miniatura del optimizador */}
                  <img
                    src={urlMiniatura(f.url) ?? f.url}
                    alt=""
                    width={64}
                    height={48}
                    loading="lazy"
                    decoding="async"
                  />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}

function Ficha({ vista }: { vista: VistaRapida }) {
  return (
    <>
      <p className="pq-vr__resumen">
        <span className="pq-vp__coleccion">{vista.tipo}</span>
        {vista.estado ? (
          <span className="pq-vr__estado" data-tono={vista.estado.tono}>
            {vista.estado.texto}
          </span>
        ) : null}
      </p>
      <dl className="pq-vp__datos">
        {vista.datos.map((d) => (
          <div key={d.etiqueta}>
            <dt>{d.etiqueta}</dt>
            <dd>{d.valor}</dd>
          </div>
        ))}
      </dl>
      <p className="pq-vr__acciones">
        <a className="pq-vr__accion pq-vr__accion--principal" href={vista.editar}>
          <IconPencil aria-hidden="true" size={16} />
          Editar
        </a>
        {vista.verEnSitio ? (
          <a
            className="pq-vr__accion"
            href={vista.verEnSitio}
            target="_blank"
            rel="noopener noreferrer"
          >
            Ver en el sitio
            <span className="sr-only"> (se abre en otra pestaña)</span>
            <IconExternalLink aria-hidden="true" size={14} />
          </a>
        ) : null}
      </p>
    </>
  );
}
