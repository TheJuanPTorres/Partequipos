import { IconBrandWhatsapp, IconPlayerPlayFilled } from "@tabler/icons-react";
import { createElement, type CSSProperties, type ReactNode } from "react";

import { FormularioSolicitud } from "@/components/forms/FormularioSolicitud";
import { DialogoYouTube } from "@/components/portada/DialogoYouTube";
import wa from "@/components/whatsapp/botonWhatsapp.module.css";
import { escalarValor } from "@/lib/estilos/escalaPostcss.mjs";
import { arbolDeHtml, VACIAS, type Nodo } from "@/lib/html/arbol";
import type { Especial } from "@/lib/html/especiales";
import { limpiarCss } from "@/lib/html/limpiarCss";
import { declaracionesEnLinea, limpiarHtml } from "@/lib/html/limpiarHtml";
import { enlaceWhatsApp } from "@/lib/whatsapp";
import type { WidgetEnPagina } from "@/lib/widgets/enPagina";

import { WidgetAislado } from "./WidgetAislado";

import estilos from "./contenidoHtml.module.css";

/**
 * EL HTML Y EL CSS PROPIOS, PINTADOS EN EL SERVIDOR (tanda 27, tarea 4). Lo usan el modo «Código»
 * de una página y el bloque «HTML»; lo usará el componente HTML del editor visual (Puck, fase 4).
 *
 * - Vuelve a limpiar lo guardado (ya limpio: no cambia nada) por si algo entró sin el panel.
 * - Pinta el árbol con React: las etiquetas especiales pasan a sus componentes reales, estén
 *   donde estén. Sin `dangerouslySetInnerHTML` para el HTML.
 * - El CSS va en un `<style>` dentro del contenedor, con todas sus reglas prefijadas por su id.
 * - Sin JavaScript nuevo en la web: lo único de cliente son el formulario y el vídeo, los mismos
 *   componentes de siempre, y el iframe de `<pt-widget>` (su JavaScript corre AISLADO).
 */

/** Lo que las etiquetas especiales necesitan de la página. */
export type ContextoHtml = {
  /** Ruta de la página: se guarda con cada solicitud. */
  origen: string;
  siteKey: string | null;
  /** El número de WhatsApp de la empresa (global `seo`); sin él, no hay botón de WhatsApp. */
  whatsapp: string | null;
  /** Los «Widgets interactivos» de la página, para `<pt-widget>` (tanda 28, tarea 2). */
  widgets?: readonly WidgetEnPagina[];
};

type Props = {
  html: string;
  css?: string | null;
  /** El id del contenedor, sin «#» (p. ej. `pt-pagina-12`): encierra el CSS. */
  ambito: string;
  contexto: ContextoHtml;
  /** Bloque dentro de una página de bloques: lleva el aire de sección arriba y abajo. */
  bloque?: boolean;
};

/** Atributos de HTML con otro nombre en React. */
const PROPS_REACT: Record<string, string> = {
  class: "className",
  srcset: "srcSet",
  colspan: "colSpan",
  rowspan: "rowSpan",
};

const SIN_TEXTO_SUELTO = new Set(["table", "thead", "tbody", "tfoot", "tr", "colgroup"]);

/** Un `style` en línea (ya limpio) como objeto de React, con los `px` escalados (#499). */
function estiloReact(style: string): CSSProperties {
  const salida: Record<string, string> = {};
  for (const [prop, valor] of declaracionesEnLinea(style)) {
    if (!valor) continue;
    const clave = prop.startsWith("--")
      ? prop
      : prop.replace(/^-ms-/, "ms-").replace(/-([a-z])/g, (_, l: string) => l.toUpperCase());
    salida[clave] = escalarValor(valor);
  }
  return salida as CSSProperties;
}

function propsDe(atributos: Record<string, string>): Record<string, unknown> {
  const props: Record<string, unknown> = {};
  for (const [a, v] of Object.entries(atributos)) {
    if (a === "style") props.style = estiloReact(v);
    else if (a === "open" || a === "reversed") props[a] = true;
    else props[PROPS_REACT[a] ?? a] = v;
  }
  return props;
}

function PtEspecial({ especial, contexto }: { especial: Especial; contexto: ContextoHtml }) {
  switch (especial.etiqueta) {
    case "pt-formulario":
      // El constructor de formularios (tarea 7) aún no existe: cualquier `id` pinta el de contacto.
      return (
        <div className={estilos.formulario}>
          <FormularioSolicitud
            tipo="contacto"
            origen={contexto.origen}
            siteKey={contexto.siteKey}
            whatsapp={contexto.whatsapp ? enlaceWhatsApp(contexto.whatsapp) : undefined}
            titulo={especial.titulo ?? "Escríbenos"}
            textoBoton={especial.boton ?? "Enviar solicitud"}
            variante="plano"
          />
        </div>
      );
    case "pt-youtube": {
      const titulo = especial.titulo ?? "Vídeo de Partequipos";
      return (
        <DialogoYouTube
          video={{ id: especial.video, inicio: null }}
          etiqueta={`Ver el vídeo: ${titulo}`}
          titulo={titulo}
          className={estilos.video}
        >
          <span className={estilos.play} aria-hidden="true">
            <IconPlayerPlayFilled focusable="false" />
          </span>
          {especial.titulo ? (
            <span className={estilos.tituloVideo} aria-hidden="true">
              {especial.titulo}
            </span>
          ) : null}
        </DialogoYouTube>
      );
    }
    case "pt-widget": {
      const w = contexto.widgets?.find((x) => x.nombre === especial.nombre);
      return w ? (
        <div className={estilos.widget}>
          <WidgetAislado src={w.src} titulo={w.titulo} altoInicial={w.altoInicial} />
        </div>
      ) : null;
    }
    case "pt-boton-whatsapp": {
      const enlace = contexto.whatsapp
        ? enlaceWhatsApp(contexto.whatsapp, especial.mensaje ?? undefined)
        : undefined;
      if (!enlace) return null;
      return (
        <a
          href={enlace.href}
          className={`${estilos.whatsapp} ${wa.botonWhatsapp}`}
          target="_blank"
          rel="noopener"
        >
          <IconBrandWhatsapp aria-hidden="true" focusable="false" stroke={1.8} />
          {especial.texto}
          <span className="sr-only"> (WhatsApp, se abre en otra pestaña)</span>
        </a>
      );
    }
  }
}

function pintar(nodos: readonly Nodo[], contexto: ContextoHtml, padre?: string): ReactNode[] {
  return nodos.flatMap((n, i): ReactNode[] => {
    if (n.tipo === "texto") {
      // React avisa del texto suelto (espacios) dentro de una tabla: no es contenido.
      if (padre && SIN_TEXTO_SUELTO.has(padre) && !n.texto.trim()) return [];
      return [n.texto];
    }
    if (n.tipo === "especial")
      return [<PtEspecial key={i} especial={n.especial} contexto={contexto} />];
    const props = { ...propsDe(n.atributos), key: i };
    return [
      VACIAS.has(n.etiqueta)
        ? createElement(n.etiqueta, props)
        : createElement(n.etiqueta, props, ...pintar(n.hijos, contexto, n.etiqueta)),
    ];
  });
}

export function HtmlSeguro({ html, css, ambito, contexto, bloque = false }: Props) {
  const arbol = arbolDeHtml(limpiarHtml(html).html);
  const hoja = css?.trim() ? limpiarCss(css, { ambito: `#${ambito}` }).css : "";
  return (
    <div id={ambito} className={`${estilos.contenido} ${bloque ? estilos.bloque : ""}`}>
      {/* CSS ya limpio y encerrado en `#ambito`; sin «</» que cierre la etiqueta. */}
      {hoja ? <style dangerouslySetInnerHTML={{ __html: hoja }} /> : null}
      {pintar(arbol, contexto)}
    </div>
  );
}
