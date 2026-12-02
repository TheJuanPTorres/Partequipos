import type { Field } from "payload";

import { campoCodigo } from "../seguridad/acceso";

/**
 * CAMPOS DE CÓDIGO (tanda 27, tarea 4): el HTML y el CSS de una página en modo «Código» y del
 * bloque «HTML». Editor `code` de Payload (Monaco, con resaltado). Solo los edita quien puede usar
 * código (`campoCodigo`); los demás los ven de solo lectura.
 *
 * Lo que se guarda ya está LIMPIO (`src/collections/hooks/codigoPagina.ts`), y lo que se quitó se
 * lee en «Lo que se quitó al guardar».
 */

/**
 * El `Field` que carga Monaco desde nuestro origen antes de pintar el campo de Payload (la CSP no
 * deja ir al CDN): `src/components/admin/codigo/CampoMonaco.tsx`. TODO campo `code` o `json`
 * visible en el panel lo usa (lo vigila `src/lib/panel/monaco.test.ts`).
 */
export const CAMPO_CODIGO = "/components/admin/codigo/CampoMonaco#CampoCodigo";
export const CAMPO_JSON = "/components/admin/codigo/CampoMonaco#CampoJson";

export const MAXIMO_HTML = 100_000;
export const MAXIMO_CSS = 50_000;

export const AYUDA_HTML =
  "HTML de la página, sin <html>, <head> ni <body>. Se permiten las etiquetas de texto y estructura (section, div, h2–h6, p, listas, tablas, enlaces e imágenes de «Fotos y archivos»: usa su botón «Copiar dirección»). " +
  "No se permiten scripts, iframes, formularios propios, <style> ni eventos (onclick…): se quitan al guardar y abajo se dice qué y por qué. " +
  'Componentes de la web: <pt-formulario tipo="contacto" titulo="…" boton="…"></pt-formulario> (formulario de solicitud), ' +
  '<pt-youtube id="ID-DEL-VÍDEO" titulo="…"></pt-youtube> (vídeo sin cookies que carga al pulsar) y ' +
  '<pt-boton-whatsapp texto="…" mensaje="…"></pt-boton-whatsapp> (botón con el WhatsApp de la empresa). Guía: docs/guia-editor.md, «Crear una página con código».';

export const AYUDA_CSS =
  "CSS de la página. Cada regla se encierra en este contenido: no afecta a la cabecera, al pie ni a otras páginas. " +
  "Se permiten @media, @supports y @keyframes, y las variables del sitio (var(--color-marca), var(--espacio-seccion), var(--espacio-interno)…). " +
  "Se quitan @import, @font-face, url() que no sean de «Fotos y archivos», position: fixed, z-index desde 50 y los selectores html, body y :root. " +
  "Diseña en px como siempre: desde 1600 px de pantalla todo crece en proporción, como el resto de la web.";

const longitud = (max: number, que: string) => (valor: unknown) =>
  typeof valor === "string" && valor.length > max
    ? `${que} pasa de ${max.toLocaleString("es-CO")} caracteres.`
    : true;

/** HTML, CSS y el informe de lo quitado. */
export function camposDeCodigo(): Field[] {
  return [
    {
      name: "html",
      type: "code",
      label: "HTML",
      access: { create: campoCodigo, update: campoCodigo },
      validate: longitud(MAXIMO_HTML, "El HTML"),
      admin: { language: "html", description: AYUDA_HTML, components: { Field: CAMPO_CODIGO } },
    },
    {
      name: "css",
      type: "code",
      label: "CSS",
      access: { create: campoCodigo, update: campoCodigo },
      validate: longitud(MAXIMO_CSS, "El CSS"),
      admin: { language: "css", description: AYUDA_CSS, components: { Field: CAMPO_CODIGO } },
    },
    {
      name: "avisos",
      type: "textarea",
      label: "Lo que se quitó al guardar",
      admin: {
        readOnly: true,
        condition: (_data, hermanos) => Boolean((hermanos as { avisos?: string })?.avisos),
        description:
          "Lo que la web quitó del HTML o del CSS en el último guardado, y por qué. Lo que se guarda y se pinta es lo de arriba, ya limpio.",
      },
    },
  ];
}
