import { unaLinea } from "../correo/avisoSolicitud";
import { buzonDePruebas } from "../correo/smtp";

/**
 * EL AVISO POR CORREO de una respuesta del constructor (2026-11-27). Lógica pura, con pruebas.
 *
 * - El asunto NO lleva datos de la persona (solo el título del formulario).
 * - Destino: en el sitio publicado, el «Correo del aviso» del formulario; fuera de él, SOLO el buzón
 *   de pruebas (la base del preview es un clon con datos reales), con el asunto marcado. Sin
 *   destino, no se envía y el panel lo dice.
 */

export type RespuestaParaCorreo = {
  id: number | string;
  formularioTitulo: string;
  valores: { etiqueta: string; valor: string }[];
  terminosAceptados?: boolean | null;
};

type Entorno = Record<string, string | undefined>;

export function destinoAvisoRespuesta(
  correoDelFormulario: string | null | undefined,
  env: Entorno = process.env,
  buzonPruebasDelPanel?: string | null,
): { to: string; marcaPrueba: boolean } | null {
  if (env.VERCEL_ENV === "production") {
    const to = (correoDelFormulario ?? "").trim();
    return to ? { to, marcaPrueba: false } : null;
  }
  const prueba = buzonDePruebas(env, buzonPruebasDelPanel);
  return prueba ? { to: prueba, marcaPrueba: true } : null;
}

export function correoDeRespuesta(
  r: RespuestaParaCorreo,
  urlBase: string,
  marcaPrueba: boolean,
): { subject: string; text: string } {
  const enlace = `${urlBase.replace(/\/+$/, "")}/admin/collections/respuestas-formularios/${r.id}`;
  const asunto = `Nueva respuesta: ${unaLinea(r.formularioTitulo, 100)}`;
  return {
    subject: marcaPrueba ? `[PRUEBA] ${asunto}` : asunto,
    text: [
      `Formulario: ${r.formularioTitulo}`,
      "",
      ...r.valores.map((v) => `${v.etiqueta}: ${v.valor || "—"}`),
      "",
      "Autorizó el tratamiento de datos personales: sí.",
      r.terminosAceptados === true ? "Aceptó los términos y condiciones: sí." : "",
      "",
      `Ábrela en el panel: ${enlace}`,
    ]
      .filter((l, i, a) => !(l === "" && a[i - 1] === ""))
      .join("\n"),
  };
}
