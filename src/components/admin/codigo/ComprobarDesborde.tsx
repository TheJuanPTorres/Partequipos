"use client";

import { useDocumentInfo } from "@payloadcms/ui";
import { useEffect, useRef, useState } from "react";

import { Aviso } from "../aviso/Aviso";

/**
 * AVISO ANTES DE PUBLICAR: ¿SE SALE A 390 PX? (tanda 27, tarea 4, punto 7).
 *
 * Tras cada guardado, carga la vista previa de la página (`/vista-previa/paginas/<id>/`, el último
 * borrador, con la sesión del panel) en un marco invisible de 390 × 844 y mide lo mismo que
 * `npm run qa:desbordes`: si el documento es más ancho que la ventana, hay barra horizontal en un
 * teléfono. Si se sale, dice qué elementos y pide revisarlo antes de publicar.
 *
 * Es del mismo origen que el panel, así que se puede medir dentro. Si algo falla (el marco no
 * carga), lo dice y remite a la vista previa: no da un «bien» que no ha medido.
 */

const ANCHO = 390;
const ALTO = 844;
/** Margen para que lleguen las fotos y la letra antes de medir. */
const ESPERA_MS = 1500;
const LIMITE_MS = 20000;

type Resultado =
  | { estado: "midiendo" }
  | { estado: "bien" }
  | { estado: "sale"; ancho: number; elementos: string[] }
  | { estado: "error" };

function describir(el: Element): string {
  const id = el.id ? `#${el.id}` : "";
  const clases = [...el.classList]
    .slice(0, 2)
    .map((c) => `.${c}`)
    .join("");
  const texto = (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
  return `<${el.tagName.toLowerCase()}${id}${clases}>${texto ? ` «${texto}»` : ""}`;
}

function medir(doc: Document): Resultado {
  const raiz = doc.documentElement;
  const ancho = raiz.clientWidth;
  if (raiz.scrollWidth <= ancho + 1) return { estado: "bien" };
  const fuera = [...doc.querySelectorAll("body *")].filter((el) => {
    const r = el.getBoundingClientRect();
    return (
      r.right > ancho + 1 &&
      r.width > 0 &&
      doc.defaultView?.getComputedStyle(el).position !== "fixed"
    );
  });
  const externas = fuera.filter((el) => !fuera.includes(el.parentElement as Element)).slice(0, 4);
  return { estado: "sale", ancho: raiz.scrollWidth, elementos: externas.map(describir) };
}

export default function ComprobarDesborde() {
  const { id, lastUpdateTime } = useDocumentInfo();
  const [resultado, setResultado] = useState<Resultado>({ estado: "midiendo" });
  const [vuelta, setVuelta] = useState(0);
  const contenedor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id || !contenedor.current) return;
    setResultado({ estado: "midiendo" });
    const marco = document.createElement("iframe");
    marco.setAttribute("aria-hidden", "true");
    marco.tabIndex = -1;
    marco.title = "Comprobación a 390 px";
    Object.assign(marco.style, {
      position: "fixed",
      left: "-20000px",
      top: "0",
      width: `${ANCHO}px`,
      height: `${ALTO}px`,
      border: "0",
      pointerEvents: "none",
    });
    let espera: ReturnType<typeof setTimeout> | undefined;
    const limite = setTimeout(() => setResultado({ estado: "error" }), LIMITE_MS);
    marco.addEventListener("load", () => {
      espera = setTimeout(() => {
        clearTimeout(limite);
        try {
          const doc = marco.contentDocument;
          setResultado(doc?.querySelector("main") ? medir(doc) : { estado: "error" });
        } catch {
          setResultado({ estado: "error" });
        }
      }, ESPERA_MS);
    });
    marco.src = `/vista-previa/paginas/${encodeURIComponent(String(id))}/?comprobacion=${Date.now()}`;
    contenedor.current.appendChild(marco);
    return () => {
      clearTimeout(limite);
      if (espera) clearTimeout(espera);
      marco.remove();
    };
  }, [id, lastUpdateTime, vuelta]);

  if (!id) {
    return (
      <Aviso tono="info" titulo="Comprobación en un teléfono (390 px)">
        Guarda la página (como borrador vale) y aquí verás si algo se sale por la derecha en un
        teléfono.
      </Aviso>
    );
  }

  return (
    <div style={{ marginBottom: "var(--base)" }}>
      {/* El marco invisible va aquí, en un nodo que React no rellena. */}
      <div ref={contenedor} />
      <div aria-live="polite">
        {resultado.estado === "midiendo" ? (
          <Aviso tono="info" titulo="Comprobando la página a 390 px…" rol="ninguno" />
        ) : resultado.estado === "bien" ? (
          <Aviso tono="exito" titulo="A 390 px nada se sale por la derecha" rol="ninguno">
            Medido en el último guardado. Revisa igualmente la vista previa en móvil, tablet y
            escritorio antes de publicar.
          </Aviso>
        ) : resultado.estado === "sale" ? (
          <Aviso
            tono="aviso"
            titulo="Antes de publicar: a 390 px la página se sale por la derecha"
            rol="ninguno"
          >
            En un teléfono mide {resultado.ancho} px en lugar de {ANCHO}, y aparece una barra
            horizontal. Lo que se sale:
            <ul style={{ margin: "6px 0 0", paddingLeft: "1.2em" }}>
              {resultado.elementos.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
            Suele ser un ancho fijo (width en px), una rejilla sin «minmax(0, 1fr)» o una imagen sin
            «max-width: 100%».
          </Aviso>
        ) : (
          <Aviso tono="aviso" titulo="No se pudo comprobar la página a 390 px" rol="ninguno">
            Ábrela en la «Vista previa en vivo» con el tamaño «Móvil» y comprueba que no aparece una
            barra horizontal.
          </Aviso>
        )}
      </div>
      <button
        type="button"
        className="btn btn--style-secondary btn--size-small"
        onClick={() => setVuelta((v) => v + 1)}
      >
        Comprobar de nuevo
      </button>
    </div>
  );
}
