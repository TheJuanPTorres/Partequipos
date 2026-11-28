import type { CollectionAfterChangeHook } from "payload";

import { leerSmtpEnVigor } from "@/lib/correo/servidor";
import { correoDeRespuesta, destinoAvisoRespuesta } from "@/lib/formulariosPublicos/correo";
import { getSiteUrl } from "@/lib/seo/config";

/**
 * Avisa por correo cuando entra una respuesta nueva de un formulario del constructor. Igual que
 * `notificarSolicitud`: NUNCA puede costar una respuesta (ya está guardada; aquí solo se deja
 * constancia). Sin SMTP o sin destino no se envía y queda dicho en el registro; el panel lo
 * muestra además en el formulario (`AvisoCorreoFormulario`).
 */
export const notificarRespuesta: CollectionAfterChangeHook = async ({ doc, operation, req }) => {
  if (operation !== "create") return doc;
  try {
    const formulario = await req.payload.findByID({
      collection: "formularios",
      id: typeof doc.formulario === "object" ? doc.formulario.id : doc.formulario,
      depth: 0,
      req,
    });
    const correoFormularios = await req.payload.findGlobal({
      slug: "correo-formularios",
      depth: 0,
      req,
    });
    const destino = destinoAvisoRespuesta(
      formulario.correoAviso,
      process.env,
      correoFormularios.buzonPruebas,
    );
    if (!destino) {
      req.payload.logger.warn(
        { respuesta: doc.id },
        "[formularios] Respuesta guardada SIN aviso: falta el «Correo del aviso» del formulario (o el buzón de pruebas fuera de producción). Está en /admin.",
      );
      return doc;
    }
    const correo = await leerSmtpEnVigor(req.payload);
    if (correo.origen === "ninguno") {
      req.payload.logger.warn(
        { respuesta: doc.id },
        `[formularios] Respuesta guardada SIN aviso por correo: ${correo.motivo}. Está en /admin.`,
      );
      return doc;
    }
    const { subject, text } = correoDeRespuesta(
      {
        id: doc.id,
        formularioTitulo: doc.formularioTitulo ?? formulario.titulo,
        valores: (doc.valores ?? []).map(
          (v: { etiqueta?: string | null; valor?: string | null }) => ({
            etiqueta: v.etiqueta ?? "",
            valor: v.valor ?? "",
          }),
        ),
        terminosAceptados: doc.terminosAceptados,
      },
      getSiteUrl(),
      destino.marcaPrueba,
    );
    const enviado = (await req.payload.sendEmail({ to: destino.to, subject, text })) as
      { messageId?: string } | undefined;
    req.payload.logger.info(
      { respuesta: doc.id, messageId: enviado?.messageId },
      "[formularios] Aviso de respuesta enviado por SMTP.",
    );
  } catch (error) {
    req.payload.logger.error(
      { err: error, respuesta: doc.id },
      "[formularios] El aviso por correo FALLÓ. La respuesta está guardada en /admin.",
    );
  }
  return doc;
};
