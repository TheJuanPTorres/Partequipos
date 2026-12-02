import type { CollectionConfig } from "payload";

import { ACCIONES, SLUG_REGISTRO } from "../lib/registro/actividad";
import { esAdministrador, soloAdmin } from "../lib/seguridad/acceso";
import { CAMPO_JSON } from "../lib/fields/codigoField";

/**
 * REGISTRO DE ACTIVIDAD (2026-11-28, plan aprobado por dirección): quién cambió qué y cuándo en el
 * panel. Solo lo ve el Administrador (por la API, el editor recibe 403, y el menú no lo enseña).
 * NADIE lo crea, lo edita ni lo borra a mano, ni el Administrador: solo escribe el servidor
 * (`src/lib/registro/ganchos.ts`, con `overrideAccess`), y lo más antiguo lo borra él mismo
 * pasada la retención (`RETENCION_DIAS`).
 *
 * Guarda los NOMBRES de los campos que cambiaron, nunca sus valores: no entra ningún dato
 * personal. Detalle de qué se registra y qué no en `src/lib/registro/actividad.ts`.
 */
const soloServidor = () => false;

export const RegistroActividad: CollectionConfig = {
  slug: SLUG_REGISTRO,
  labels: { singular: "Registro de actividad", plural: "Registro de actividad" },
  admin: {
    group: "Configuración",
    useAsTitle: "titulo",
    defaultColumns: ["createdAt", "usuario", "accion", "coleccion", "documentoId", "campos"],
    description:
      "Quién cambió qué y cuándo en el panel (creó, editó, publicó o borró). Solo se apuntan los nombres de los campos que cambiaron, nunca su contenido. Se conserva 12 meses; lo más antiguo se borra solo. Nadie puede editar ni borrar estas entradas.",
    hidden: ({ user }) => !esAdministrador(user),
    pagination: { defaultLimit: 50 },
  },
  defaultSort: "-createdAt",
  access: {
    read: soloAdmin,
    create: soloServidor,
    update: soloServidor,
    delete: soloServidor,
  },
  fields: [
    {
      name: "accion",
      type: "select",
      label: "Acción",
      required: true,
      options: ACCIONES.map((a) => ({ value: a.value, label: a.label })),
      admin: { readOnly: true },
    },
    {
      name: "tipo",
      type: "select",
      label: "Tipo",
      required: true,
      defaultValue: "coleccion",
      options: [
        { value: "coleccion", label: "Colección" },
        { value: "global", label: "Global" },
      ],
      admin: { readOnly: true },
    },
    {
      name: "coleccion",
      type: "text",
      label: "Dónde",
      required: true,
      index: true,
      admin: {
        readOnly: true,
        description: "La colección o el global (su nombre interno).",
        components: { Cell: "/components/admin/celdas/CeldaColeccionRegistro" },
      },
    },
    {
      name: "documentoId",
      type: "text",
      label: "Documento",
      admin: {
        readOnly: true,
        components: { Cell: "/components/admin/celdas/CeldaDocumentoRegistro" },
      },
    },
    {
      name: "titulo",
      type: "text",
      label: "Título del documento",
      admin: {
        readOnly: true,
        description:
          "El título en el momento del cambio. Vacío en Solicitudes, Respuestas y Usuarios (datos personales).",
      },
    },
    {
      name: "campos",
      type: "json",
      label: "Campos que cambiaron",
      admin: {
        readOnly: true,
        description: "Solo los nombres, nunca el contenido.",
        components: {
          Cell: "/components/admin/celdas/CeldaCamposRegistro",
          // Monaco desde nuestro origen (la CSP no deja ir al CDN).
          Field: CAMPO_JSON,
        },
      },
    },
    {
      name: "usuario",
      type: "relationship",
      relationTo: "users",
      label: "Usuario",
      // No obligatorio: si se borra la cuenta, sus entradas se quedan (sin usuario) y la base no
      // impide borrarla.
      index: true,
      admin: { readOnly: true },
    },
    {
      name: "rol",
      type: "text",
      label: "Rol en ese momento",
      admin: { readOnly: true },
    },
  ],
};
