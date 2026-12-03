import { nombreWidgetValido } from "../widgets/aislado";
import type { EtiquetaEspecial } from "./reglas";

/**
 * ETIQUETAS ESPECIALES del HTML propio (tanda 27, tarea 4, punto 6). El editor las escribe en su
 * HTML y la web las SUSTITUYE en el servidor por el componente real:
 *
 * - `<pt-formulario tipo="contacto">` o `<pt-formulario id="…">`: el formulario de solicitud de
 *   siempre (Zod en el servidor, Turnstile, aviso por correo). El `id` queda para el constructor de
 *   formularios (tarea 7); hasta que exista, cualquier `id` pinta el de contacto.
 *   Opcionales: `titulo` (para lectores de pantalla) y `boton` (texto del botón).
 * - `<pt-youtube id="…">`: un vídeo de YouTube sin cookies, que no carga nada hasta pulsarlo.
 *   `id` son los 11 caracteres del vídeo (o su enlace completo). Opcional: `titulo`.
 * - `<pt-boton-whatsapp texto="…">`: el botón de WhatsApp con el número de la empresa.
 *   Opcional: `mensaje` (el texto con el que se abre la conversación).
 *
 * - `<pt-widget nombre="…">` (tanda 28, tarea 2): uno de los «Widgets interactivos» de la página,
 *   en su iframe aislado (`src/lib/widgets/aislado.ts`). Si la página no tiene un widget con ese
 *   nombre, no se pinta nada.
 *
 * Los atributos se VALIDAN: si uno falta o no vale, la etiqueta entera se quita y el panel lo dice.
 */

export type Especial =
  | {
      etiqueta: "pt-formulario";
      tipo: "contacto";
      id: string | null;
      titulo: string | null;
      boton: string | null;
    }
  | { etiqueta: "pt-youtube"; video: string; titulo: string | null }
  | { etiqueta: "pt-boton-whatsapp"; texto: string; mensaje: string | null }
  | { etiqueta: "pt-widget"; nombre: string };

export type ResultadoEspecial = { ok: true; especial: Especial } | { ok: false; motivo: string };

/** Texto corto sin marcado: sin `<`, `>` ni saltos, recortado, y con un máximo. */
function textoCorto(v: string | undefined, max: number): string | null | false {
  if (v === undefined) return null;
  const t = v.replace(/\s+/g, " ").trim();
  if (!t) return null;
  if (t.length > max || /[<>]/.test(t)) return false;
  return t;
}

/** El id de un vídeo de YouTube: los 11 caracteres, o sacado de un enlace suyo. */
export function idDeYouTube(v: string): string | null {
  const t = v.trim();
  if (/^[\w-]{11}$/.test(t)) return t;
  let u: URL;
  try {
    u = new URL(t);
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  const host = u.hostname.replace(/^www\.|^m\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1);
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else id = u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1] ?? null;
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

const SOBRAN = (atributos: Record<string, string>, validos: readonly string[]) =>
  Object.keys(atributos).filter((a) => !validos.includes(a));

/** Valida una etiqueta especial con sus atributos (ya en minúsculas, como los da el analizador). */
export function validarEspecial(
  etiqueta: EtiquetaEspecial,
  atributos: Record<string, string>,
): ResultadoEspecial {
  switch (etiqueta) {
    case "pt-formulario": {
      const sobran = SOBRAN(atributos, ["tipo", "id", "titulo", "boton"]);
      if (sobran.length) return { ok: false, motivo: `atributo no válido: ${sobran.join(", ")}` };
      const tipo = atributos.tipo?.trim();
      const id = atributos.id?.trim() || null;
      if (tipo === undefined && !id) return { ok: false, motivo: 'falta tipo="contacto" o id="…"' };
      if (tipo !== undefined && tipo !== "contacto")
        return { ok: false, motivo: 'el único tipo es "contacto"' };
      if (id !== null && !/^[a-z0-9][a-z0-9-]{0,59}$/.test(id))
        return { ok: false, motivo: "el id solo lleva minúsculas, números y guiones" };
      const titulo = textoCorto(atributos.titulo, 120);
      const boton = textoCorto(atributos.boton, 40);
      if (titulo === false) return { ok: false, motivo: "el título pasa de 120 caracteres" };
      if (boton === false) return { ok: false, motivo: "el texto del botón pasa de 40 caracteres" };
      return { ok: true, especial: { etiqueta, tipo: "contacto", id, titulo, boton } };
    }
    case "pt-youtube": {
      const sobran = SOBRAN(atributos, ["id", "titulo"]);
      if (sobran.length) return { ok: false, motivo: `atributo no válido: ${sobran.join(", ")}` };
      const video = atributos.id ? idDeYouTube(atributos.id) : null;
      if (!video)
        return { ok: false, motivo: 'falta id="…" con el vídeo de YouTube (11 caracteres)' };
      const titulo = textoCorto(atributos.titulo, 120);
      if (titulo === false) return { ok: false, motivo: "el título pasa de 120 caracteres" };
      return { ok: true, especial: { etiqueta, video, titulo } };
    }
    case "pt-boton-whatsapp": {
      const sobran = SOBRAN(atributos, ["texto", "mensaje"]);
      if (sobran.length) return { ok: false, motivo: `atributo no válido: ${sobran.join(", ")}` };
      const texto = textoCorto(atributos.texto, 60);
      if (!texto) return { ok: false, motivo: 'falta texto="…" (hasta 60 caracteres)' };
      const mensaje = textoCorto(atributos.mensaje, 200);
      if (mensaje === false) return { ok: false, motivo: "el mensaje pasa de 200 caracteres" };
      return { ok: true, especial: { etiqueta, texto, mensaje } };
    }
    case "pt-widget": {
      const sobran = SOBRAN(atributos, ["nombre"]);
      if (sobran.length) return { ok: false, motivo: `atributo no válido: ${sobran.join(", ")}` };
      const nombre = atributos.nombre?.trim();
      if (!nombreWidgetValido(nombre))
        return { ok: false, motivo: 'falta nombre="…" (minúsculas, números y guiones)' };
      return { ok: true, especial: { etiqueta, nombre } };
    }
  }
}
