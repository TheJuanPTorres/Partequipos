"use client";

import { IconExternalLink, IconFile, IconX } from "@tabler/icons-react";
import { getImageProps } from "next/image";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

import { VisorLibro } from "@/components/documentos/VisorLibro";
import { contarPaginasPdf } from "@/lib/documentos/contarPaginas";
import { paginasDelLibro } from "@/lib/documentos/paginasLibro";
import { duracionLegible, type VistaPrevia } from "@/lib/panel/archivos/vistaPrevia";

import { Aviso } from "../aviso/Aviso";

type Uso = { coleccion: string; titulo: string; href: string };
type Respuesta = { vista: VistaPrevia; usos: Uso[] | null; hayMas: boolean };
type Estado =
  { fase: "cargando" } | { fase: "error"; mensaje: string } | { fase: "lista"; datos: Respuesta };

/** Por encima de esto no se descarga el PDF solo para contar sus páginas. */
const MAX_BYTES_PARA_CONTAR = 15 * 1024 * 1024;
const TAMANOS_DE_MUESTRA = [16, 24, 40, 64];
const FRASE_DE_MUESTRA = "El veloz murciélago hindú comía feliz cardillo y kiwi. 0123456789";
const ENFOCABLES =
  'a[href], button:not([disabled]), video[controls], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * VENTANA DE «VISTA PREVIA» de un archivo del panel (tanda 27 t5).
 *
 * DIÁLOGO NATIVO (`<dialog>` con `showModal`): el resto de la página queda inerte, el foco no
 * sale, Esc y la X cierran, y al cerrar el foco vuelve al botón del ojo (`BotonVistaPrevia`).
 *
 * DENTRO DE «ELEGIR EXISTENTE» se monta en el cajón de Payload, no en `body`: ese cajón tiene su
 * propia trampa de foco (`focus-trap`), que devolvería el foco al cajón si la ventana estuviera
 * fuera. Y Tab y Esc se paran aquí, para que ni esa trampa ni el «Esc cierra el cajón» de Payload
 * actúen: Esc cierra solo esta ventana y lo elegido no se pierde.
 *
 * Los datos y «Dónde se usa» llegan de `GET /api/<colección>/<id>/vista-previa/` al abrir.
 */
export default function VentanaVistaPrevia({
  coleccion,
  id,
  nombre,
  origen,
  alCerrar,
}: {
  coleccion: string;
  id: number | string;
  nombre: string;
  /** El botón que la abre: dice si está dentro de un cajón de Payload. */
  origen: () => HTMLElement | null;
  alCerrar: () => void;
}) {
  const titulo = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  // Dónde se monta: el cajón de Payload que contiene el botón, o la página. Solo se pinta en el
  // navegador (`BotonVistaPrevia` la carga sin servidor).
  const [destino] = useState<Element>(
    () => origen()?.closest('[class*="modal-item"]') ?? document.body,
  );
  const [estado, setEstado] = useState<Estado>({ fase: "cargando" });

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (!d.open) d.showModal();

    // En la fase de captura de `window`: antes que la trampa de foco y el Esc de Payload.
    function alTeclear(e: KeyboardEvent) {
      if (!d || !d.open) return;
      if (e.key === "Escape") {
        // El cierre lo hace el propio diálogo (`cancel`); que no cierre además el cajón.
        e.stopPropagation();
        return;
      }
      if (e.key !== "Tab") return;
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
    window.addEventListener("keydown", alTeclear, true);
    return () => window.removeEventListener("keydown", alTeclear, true);
  }, []);

  useEffect(() => {
    const cancelar = new AbortController();
    fetch(`/api/${coleccion}/${encodeURIComponent(String(id))}/vista-previa/`, {
      credentials: "include",
      signal: cancelar.signal,
    })
      .then(async (r) => {
        const cuerpo = (await r.json().catch(() => null)) as
          (Partial<Respuesta> & { error?: string }) | null;
        if (!r.ok || !cuerpo?.vista) {
          throw new Error(cuerpo?.error ?? "No se pudo cargar la vista previa.");
        }
        setEstado({ fase: "lista", datos: cuerpo as Respuesta });
      })
      .catch((error: unknown) => {
        if (cancelar.signal.aborted) return;
        setEstado({
          fase: "error",
          mensaje:
            error instanceof Error && error.message
              ? error.message
              : "No se pudo cargar la vista previa.",
        });
      });
    return () => cancelar.abort();
  }, [coleccion, id]);

  return createPortal(
    <dialog
      ref={dialogo}
      className="pq-vp"
      aria-labelledby={titulo}
      onClose={alCerrar}
      // Un clic en el fondo (fuera de la caja) cierra; dentro, no llega a la fila de la lista.
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === dialogo.current) dialogo.current?.close();
      }}
    >
      <div className="pq-vp__caja">
        <header className="pq-vp__cabecera">
          <h2 id={titulo} className="pq-vp__titulo">
            <span className="pq-vp__antetitulo">Vista previa</span>
            {estado.fase === "lista" ? estado.datos.vista.nombre : nombre}
          </h2>
          <button
            type="button"
            className="pq-vp__cerrar"
            aria-label="Cerrar la vista previa"
            onClick={() => dialogo.current?.close()}
          >
            <IconX aria-hidden="true" size={20} />
          </button>
        </header>

        <div className="pq-vp__cuerpo" aria-live="polite" aria-busy={estado.fase === "cargando"}>
          {estado.fase === "cargando" ? <p className="pq-vp__estado">Cargando…</p> : null}
          {estado.fase === "error" ? (
            <Aviso tono="error" rol="alerta">
              {estado.mensaje}
            </Aviso>
          ) : null}
          {estado.fase === "lista" ? <Contenido datos={estado.datos} /> : null}
        </div>
      </div>
    </dialog>,
    destino,
  );
}

function Contenido({ datos }: { datos: Respuesta }) {
  const { vista, usos, hayMas } = datos;
  return (
    <>
      {vista.tipo === "imagen" ? <Imagen vista={vista} /> : null}
      {vista.tipo === "pdf" ? <Pdf vista={vista} /> : null}
      {vista.tipo === "video" ? <Video vista={vista} /> : null}
      {vista.tipo === "fuente" ? <Fuente vista={vista} /> : null}
      {vista.tipo === "otro" ? <Otro vista={vista} /> : null}

      <p className="pq-vp__enlaces">
        <a href={vista.url} target="_blank" rel="noopener noreferrer">
          Abrir en otra pestaña
          <IconExternalLink aria-hidden="true" size={14} />
        </a>
        <a href={vista.editar} target="_blank" rel="noopener">
          Abrir su ficha en el panel
          <IconExternalLink aria-hidden="true" size={14} />
        </a>
      </p>

      <section className="pq-vp__usos" aria-labelledby="pq-vp-usos">
        <h3 id="pq-vp-usos">Dónde se usa</h3>
        {usos === null ? (
          <p>No se pudo consultar dónde se usa. Vuelve a abrir la vista previa.</p>
        ) : usos.length === 0 ? (
          <p>No se usa en ninguna ficha.</p>
        ) : (
          <>
            <ul>
              {usos.map((u) => (
                <li key={u.href}>
                  <span className="pq-vp__coleccion">{u.coleccion}</span>{" "}
                  <a href={u.href} target="_blank" rel="noopener">
                    {u.titulo}
                  </a>
                </li>
              ))}
            </ul>
            {hayMas ? <p>Y en más fichas: se muestran las primeras {usos.length}.</p> : null}
          </>
        )}
      </section>
    </>
  );
}

/** Los datos del archivo, en una lista de pares. Los vacíos no salen. */
function Datos({ pares }: { pares: [string, string | null | undefined][] }) {
  return (
    <dl className="pq-vp__datos">
      {pares
        .filter((par): par is [string, string] => Boolean(par[1]))
        .map(([nombre, valor]) => (
          <div key={nombre}>
            <dt>{nombre}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
    </dl>
  );
}

function Imagen({ vista }: { vista: VistaPrevia }) {
  const { alt, avisoAlt, ancho, alto } = vista.imagen ?? {};
  // Por el optimizador, al ancho de la ventana: el original puede pesar varios MB.
  const props = useMemo(() => {
    if (!ancho || !alto) return { src: vista.url };
    const { props: p } = getImageProps({
      src: vista.url,
      alt: "",
      width: ancho,
      height: alto,
      sizes: "(max-width: 1100px) 100vw, 1100px",
    });
    return { src: p.src, srcSet: p.srcSet, sizes: p.sizes, width: ancho, height: alto };
  }, [vista.url, ancho, alto]);

  return (
    <>
      <div className="pq-vp__lienzo">
        {/* eslint-disable-next-line @next/next/no-img-element -- ya sale del optimizador */}
        <img
          {...props}
          alt={alt ?? ""}
          className="pq-vp__imagen"
          decoding="async"
          // Una imagen pequeña no se amplía: con `sizes`, el navegador la daría por tan ancha
          // como la ventana.
          style={ancho ? { maxWidth: `min(100%, ${ancho}px)` } : undefined}
        />
      </div>
      {avisoAlt ? (
        <Aviso tono="aviso" titulo={alt ? "Texto alternativo flojo" : "Falta el texto alternativo"}>
          {avisoAlt} Ábrela en su ficha y describe lo que se ve.
        </Aviso>
      ) : null}
      <Datos
        pares={[
          ["Texto alternativo", alt],
          ["Medidas", ancho && alto ? `${ancho} × ${alto} px` : null],
          ["Peso", vista.peso],
          ["Formato", vista.formato],
        ]}
      />
    </>
  );
}

function Pdf({ vista }: { vista: VistaPrevia }) {
  const paginas = useMemo(() => vista.pdf?.paginas ?? [], [vista.pdf]);
  const libro = useMemo(() => paginasDelLibro(paginas), [paginas]);
  const primera = paginas[0];
  const contable = !primera && (vista.bytes ?? Infinity) <= MAX_BYTES_PARA_CONTAR;
  // `undefined`: contando; `null`: no se pudo.
  const [contadas, setContadas] = useState<number | null | undefined>(contable ? undefined : null);

  useEffect(() => {
    if (!contable) return;
    const cancelar = new AbortController();
    fetch(vista.url, { signal: cancelar.signal })
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((datos) => contarPaginasPdf(new Uint8Array(datos)))
      .then(setContadas)
      .catch(() => {
        if (!cancelar.signal.aborted) setContadas(null);
      });
    return () => cancelar.abort();
  }, [contable, vista.url]);

  const total = primera
    ? String(paginas.length)
    : contadas === undefined
      ? "Contando…"
      : contadas === null
        ? "No se pudo contar"
        : String(contadas);

  return (
    <>
      {primera ? (
        <div
          className="pq-vp__libro"
          style={{ ["--proporcion" as string]: String(primera.width / primera.height) }}
        >
          <VisorLibro
            titulo={vista.titulo ?? vista.nombre}
            pdf={{ url: vista.url, tamano: vista.peso }}
            paginas={libro}
            conTitulo={false}
          />
        </div>
      ) : (
        <div className="pq-vp__sin-vista">
          <IconFile aria-hidden="true" size={48} stroke={1.25} />
          <p>
            Este PDF aún no tiene sus «Páginas como imágenes», así que aquí no se puede hojear:
            ábrelo en otra pestaña.
          </p>
        </div>
      )}
      <Datos
        pares={[
          ["Nombre en el panel", vista.titulo],
          ["Páginas", total],
          ["Peso", vista.peso],
          ["Formato", vista.formato],
        ]}
      />
    </>
  );
}

function Video({ vista }: { vista: VistaPrevia }) {
  const [duracion, setDuracion] = useState<number | null>(null);

  // La duración, de los metadatos (unos kB) con un vídeo que no se pinta: el de la ventana no
  // descarga nada hasta que se le da a reproducir (`preload="none"`).
  useEffect(() => {
    const sonda = document.createElement("video");
    sonda.preload = "metadata";
    sonda.muted = true;
    const listo = () => setDuracion(Number.isFinite(sonda.duration) ? sonda.duration : null);
    sonda.addEventListener("loadedmetadata", listo);
    sonda.src = vista.url;
    return () => {
      sonda.removeEventListener("loadedmetadata", listo);
      sonda.removeAttribute("src");
      sonda.load();
    };
  }, [vista.url]);

  return (
    <>
      <div className="pq-vp__lienzo">
        <video
          className="pq-vp__video"
          controls
          preload="none"
          playsInline
          poster={vista.video?.poster ?? undefined}
          aria-label={vista.video?.descripcion ?? vista.nombre}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d)) setDuracion(d);
          }}
        >
          <source src={vista.url} />
        </video>
      </div>
      <Datos
        pares={[
          ["Qué muestra", vista.video?.descripcion],
          ["Duración", duracionLegible(duracion) ?? "Se sabrá al reproducirlo"],
          ["Peso", vista.peso],
          ["Formato", vista.formato],
        ]}
      />
    </>
  );
}

function Fuente({ vista }: { vista: VistaPrevia }) {
  const familia = useId().replace(/[^a-zA-Z0-9]/g, "");
  const nombreFamilia = `pq-muestra-${familia}`;
  const [estado, setEstado] = useState<"cargando" | "lista" | "error">("cargando");

  useEffect(() => {
    const fuente = new FontFace(nombreFamilia, `url(${JSON.stringify(vista.url)})`);
    let viva = true;
    fuente
      .load()
      .then((cargada) => {
        if (!viva) return;
        document.fonts.add(cargada);
        setEstado("lista");
      })
      .catch(() => {
        if (viva) setEstado("error");
      });
    return () => {
      viva = false;
      document.fonts.delete(fuente);
    };
  }, [nombreFamilia, vista.url]);

  return (
    <>
      {estado === "error" ? (
        <Aviso tono="error" rol="alerta">
          No se pudo cargar la fuente para la muestra.
        </Aviso>
      ) : (
        <div
          className="pq-vp__muestra"
          aria-busy={estado === "cargando"}
          style={{ fontFamily: `"${nombreFamilia}", var(--pq-font-sans)` } as CSSProperties}
        >
          {TAMANOS_DE_MUESTRA.map((px) => (
            <p key={px} style={{ fontSize: px }}>
              <span className="pq-vp__tamano">{px} px</span>
              {FRASE_DE_MUESTRA}
            </p>
          ))}
        </div>
      )}
      <Datos
        pares={[
          ["Nombre en el panel", vista.fuente?.nombre],
          ["Peso", vista.peso],
          ["Formato", vista.formato],
        ]}
      />
    </>
  );
}

function Otro({ vista }: { vista: VistaPrevia }) {
  return (
    <>
      <div className="pq-vp__sin-vista">
        <IconFile aria-hidden="true" size={48} stroke={1.25} />
        <p>Este tipo de archivo no tiene vista previa: ábrelo en otra pestaña.</p>
      </div>
      <Datos
        pares={[
          ["Nombre", vista.nombre],
          ["Tipo", vista.formato],
          ["Peso", vista.peso],
        ]}
      />
    </>
  );
}
