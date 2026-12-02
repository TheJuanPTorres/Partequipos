import type { Field } from "payload";

import { campoJavascript } from "../seguridad/acceso";
import { CAMPO_CODIGO } from "./codigoField";
import {
  ALTO_INICIAL_POR_DEFECTO,
  ALTO_MAXIMO,
  ALTO_MINIMO,
  MAXIMO_CSS_WIDGET,
  MAXIMO_HTML_WIDGET,
  MAXIMO_JS_WIDGET,
  MAXIMO_WIDGETS_POR_PAGINA,
  nombreWidgetValido,
} from "../widgets/aislado";

/**
 * «WIDGETS INTERACTIVOS» de una página (tanda 28, tarea 2): HTML, CSS y JavaScript que corren
 * AISLADOS en su propio recuadro (iframe con sandbox y CSP propia: `src/lib/widgets/aislado.ts`).
 * Solo los edita quien puede usar JavaScript (`campoJavascript`); los demás los ven de solo
 * lectura. El gancho `widgetsDePagina` cierra además la API.
 */

export const AYUDA_WIDGETS =
  "Piezas con JavaScript que corren AISLADAS en su propio recuadro: contadores, cuentas atrás, carruseles, calculadoras o animaciones. " +
  'Se colocan con <pt-widget nombre="…"></pt-widget> en el HTML de la página (modo Código o bloque «HTML») o con el bloque «Widget». ' +
  "Lo que NO pueden hacer: cambiar el resto de la página, leer la sesión ni las cookies, llamar a la web, abrir ventanas, enviar formularios ni cargar scripts, fuentes o imágenes de otros sitios (solo imágenes y vídeos de «Fotos y archivos»: usa «Copiar dirección»). " +
  "El recuadro ajusta su alto solo. Dentro se usan los colores del sitio (var(--color-marca), var(--color-texto)…) y la letra del sistema. " +
  "Ojo: no enlaces a otras webs desde un widget (se abrirían dentro del recuadro), y por encima de 1600 px su contenido no crece como el resto de la web. Guía: docs/guia-editor.md, «Widgets interactivos».";

const longitud = (max: number, que: string) => (valor: unknown) =>
  typeof valor === "string" && valor.length > max
    ? `${que} pasa de ${max.toLocaleString("es-CO")} caracteres.`
    : true;

export function campoWidgets(): Field {
  return {
    name: "widgets",
    type: "array",
    label: "Widgets interactivos",
    labels: { singular: "Widget", plural: "Widgets" },
    maxRows: MAXIMO_WIDGETS_POR_PAGINA,
    access: { create: campoJavascript, update: campoJavascript },
    admin: {
      description: AYUDA_WIDGETS,
      initCollapsed: true,
      // La portada no los tiene.
      condition: (data) => (data as { slug?: string } | undefined)?.slug !== "inicio",
    },
    validate: (filas: unknown) => {
      if (!Array.isArray(filas)) return true;
      const nombres = filas.map((f) => (f as { nombre?: unknown })?.nombre);
      const repetido = nombres.find((n, i) => typeof n === "string" && nombres.indexOf(n) !== i);
      return repetido ? `Hay dos widgets con el nombre «${String(repetido)}».` : true;
    },
    fields: [
      {
        type: "row",
        fields: [
          {
            name: "nombre",
            type: "text",
            label: "Nombre",
            required: true,
            validate: (v: unknown) =>
              nombreWidgetValido(v) ||
              "Solo minúsculas, números y guiones (hasta 40), p. ej. «cuenta-atras».",
            admin: {
              width: "50%",
              description: 'El que pones en <pt-widget nombre="…"> o en el bloque «Widget».',
            },
          },
          {
            name: "titulo",
            type: "text",
            label: "Título para lectores de pantalla",
            required: true,
            maxLength: 120,
            admin: { width: "50%", description: "Qué es, en pocas palabras (no se ve)." },
          },
        ],
      },
      {
        name: "html",
        type: "code",
        label: "HTML",
        validate: longitud(MAXIMO_HTML_WIDGET, "El HTML"),
        admin: { language: "html", components: { Field: CAMPO_CODIGO } },
      },
      {
        name: "css",
        type: "code",
        label: "CSS",
        validate: longitud(MAXIMO_CSS_WIDGET, "El CSS"),
        admin: { language: "css", components: { Field: CAMPO_CODIGO } },
      },
      {
        name: "js",
        type: "code",
        label: "JavaScript",
        validate: longitud(MAXIMO_JS_WIDGET, "El JavaScript"),
        admin: { language: "javascript", components: { Field: CAMPO_CODIGO } },
      },
      {
        name: "altoInicial",
        type: "number",
        label: "Alto inicial (px)",
        defaultValue: ALTO_INICIAL_POR_DEFECTO,
        min: ALTO_MINIMO,
        max: ALTO_MAXIMO,
        admin: {
          description:
            "El alto del recuadro mientras carga; después se ajusta solo a su contenido. Pon uno parecido para que la página no salte.",
        },
      },
    ],
  };
}
