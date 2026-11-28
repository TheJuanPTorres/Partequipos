import type { Payload } from "payload";

import { estadoCorreo } from "@/lib/correo/estado";
import { leerSmtpEnVigor } from "@/lib/correo/servidor";

import { Aviso } from "../aviso/Aviso";

/**
 * En «Formularios»: avisa si el correo de salida NO está configurado, para que quien edita sepa que
 * las respuestas se guardan igual pero no llegará ningún aviso. Campo `ui` de SERVIDOR; solo dice
 * si hay SMTP, nunca el usuario ni la contraseña.
 */
export default async function AvisoCorreoFormulario({ payload }: { payload: Payload }) {
  const e = estadoCorreo(await leerSmtpEnVigor(payload));
  if (e.configurado) return null;
  return (
    <Aviso tono="aviso" titulo="El correo de salida no está configurado.">
      <p>
        Las respuestas se guardan igual en «Respuestas de formularios», pero no se enviará ningún
        aviso por correo. Motivo: {e.motivo}. Un administrador lo configura en «Correo y
        formularios».
      </p>
    </Aviso>
  );
}
