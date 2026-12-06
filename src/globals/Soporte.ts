import type { GlobalConfig } from "payload";

import { soloAdmin } from "../lib/seguridad/acceso";
import { validarTelefono } from "../lib/seo/empresa";

/**
 * SOPORTE (2026-12-04, dirección): el contacto de soporte técnico que muestra «Acerca del sitio»
 * (`/admin/acerca`) y al que va «Reportar incidencia». Antes era una constante del código
 * (`CONTACTO_SOPORTE`, vacía); ahora lo rellena el Administrador en el panel publicado.
 *
 * Solo el Administrador lo ve y lo edita, y no sale en la web ni en la API sin sesión de
 * administrador. Vacío, «Acerca del sitio» avisa «sin configurar» y la incidencia solo se copia.
 * Ningún dato real en el código ni en las pruebas: los ejemplos son inventados.
 */
export const Soporte: GlobalConfig = {
  slug: "soporte",
  label: "Soporte",
  admin: {
    group: "Configuración",
    description:
      "A quién se pide ayuda cuando la web o el panel fallan. Sale en «Acerca del sitio», solo para administradores; nunca en la web.",
  },
  access: { read: soloAdmin, update: soloAdmin },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "correo",
          type: "email",
          label: "Correo de soporte",
          admin: {
            width: "50%",
            placeholder: "soporte@ejemplo.com",
            description: "«Reportar incidencia» prepara el correo a esta dirección.",
          },
        },
        {
          name: "whatsapp",
          type: "text",
          label: "WhatsApp de soporte",
          validate: validarTelefono,
          admin: {
            width: "50%",
            placeholder: "+57 300 000 0000",
            description: "Con indicativo de país. Opcional.",
          },
        },
      ],
    },
  ],
};
