import type { CollectionConfig, Field } from "payload";

import { enlaceDeTerminos } from "../lib/formulariosPublicos/definicion";
import {
  ETIQUETAS_TIPO,
  MAX_CAMPOS,
  MAX_OPCIONES,
  TIPOS_CAMPO,
  TIPOS_CON_OPCIONES,
  claveDeEtiqueta,
  claveUnica,
} from "../lib/formulariosPublicos/tipos";
import { slugField } from "../lib/fields/slugField";
import { escrituraContenido, soloAdmin, soloPersonal } from "../lib/seguridad/acceso";
import { revalidarTodoElSitio } from "../lib/revalidation";

/**
 * FORMULARIOS (2026-11-27, tarea 7): el constructor de formularios del panel, para landings como
 * `/openhouse`. Cada formulario es una lista de campos de una lista CERRADA de tipos (texto,
 * correo, teléfono, número, área de texto, lista desplegable, opciones, sí/no y casilla), cada uno
 * con etiqueta, obligatorio, ayuda y ancho. **Nunca HTML, código ni subida de ficheros.**
 *
 * Se pinta con el aspecto del formulario de solicitud (`FormularioPublico`) y se coloca en una
 * página con el bloque «Formulario del constructor» (o con Puck, tarea 8). Lo que se envía se
 * valida en el SERVIDOR contra esta definición (`validar.ts`): tipo, obligatorio y opciones
 * permitidas, y se rechaza todo campo que no exista.
 *
 * LA CASILLA DE TRATAMIENTO DE DATOS (Ley 1581) no está aquí: la añade el código SIEMPRE y no se
 * puede quitar. Los «términos y condiciones» sí son opcionales por formulario.
 *
 * Es una colección PRIVADA (`read: soloPersonal`): la definición no se ofrece por la API pública;
 * las páginas la leen con la API local. Las respuestas, en «Respuestas de formularios».
 */

const esAdminONo = soloAdmin;

const CAMPO_OPCIONES: Field = {
  name: "opciones",
  type: "array",
  label: "Opciones",
  labels: { singular: "Opción", plural: "Opciones" },
  maxRows: MAX_OPCIONES,
  admin: {
    condition: (_datos, fila) => TIPOS_CON_OPCIONES.includes(fila?.tipo),
    description: "Lo que la persona puede elegir. Una lista u opciones sin opciones no se pinta.",
  },
  fields: [
    {
      type: "row",
      fields: [
        { name: "etiqueta", type: "text", required: true, label: "Texto", maxLength: 200 },
        {
          name: "valor",
          type: "text",
          label: "Valor guardado",
          maxLength: 200,
          admin: { description: "Vacío: el mismo texto." },
        },
      ],
    },
  ],
};

export const Formulario: CollectionConfig = {
  slug: "formularios",
  labels: { singular: "Formulario", plural: "Formularios" },
  admin: {
    useAsTitle: "titulo",
    group: "Mensajes recibidos",
    description:
      "Constructor de formularios para landings (p. ej. una Open House). Se coloca en una página con el bloque «Formulario del constructor». La casilla de autorización del tratamiento de datos va SIEMPRE y no se puede quitar. Las respuestas llegan a «Respuestas de formularios».",
  },
  access: {
    read: soloPersonal,
    create: escrituraContenido,
    update: escrituraContenido,
    delete: esAdminONo,
  },
  fields: [
    { name: "titulo", type: "text", required: true, label: "Título", maxLength: 120 },
    slugField({ from: "titulo", unique: true }),
    {
      name: "activo",
      type: "checkbox",
      defaultValue: true,
      label: "Activo",
      admin: {
        position: "sidebar",
        description:
          "Desmarcado, el formulario no se pinta ni acepta envíos (las respuestas se conservan).",
      },
    },
    {
      name: "descripcion",
      type: "textarea",
      label: "Texto de introducción",
      maxLength: 600,
      admin: { description: "Opcional. Texto simple bajo el título (no admite formato ni HTML)." },
    },
    {
      name: "campos",
      type: "array",
      label: "Campos",
      labels: { singular: "Campo", plural: "Campos" },
      maxRows: MAX_CAMPOS,
      admin: {
        initCollapsed: true,
        components: { RowLabel: "/components/admin/formularios/EtiquetaCampo" },
        description:
          "Pide la cédula solo si es imprescindible (p. ej., control de entrada): es un dato personal. Los campos salen en este orden; «medio» pone dos campos en la misma fila en pantallas grandes.",
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "tipo",
              type: "select",
              required: true,
              defaultValue: "texto",
              label: "Tipo",
              options: TIPOS_CAMPO.map((t) => ({ label: ETIQUETAS_TIPO[t], value: t })),
              admin: { width: "40%" },
            },
            {
              name: "etiqueta",
              type: "text",
              required: true,
              label: "Etiqueta",
              maxLength: 160,
              admin: { width: "60%", description: "La pregunta o el nombre del campo." },
            },
          ],
        },
        {
          type: "row",
          fields: [
            {
              name: "obligatorio",
              type: "checkbox",
              label: "Obligatorio",
              defaultValue: false,
              admin: { width: "33%" },
            },
            {
              name: "ancho",
              type: "select",
              label: "Ancho",
              defaultValue: "completo",
              options: [
                { label: "Completo", value: "completo" },
                { label: "Medio", value: "medio" },
              ],
              admin: { width: "33%" },
            },
            {
              name: "clave",
              type: "text",
              label: "Identificador",
              admin: {
                width: "34%",
                readOnly: true,
                description: "Interno: se genera solo y no cambia al renombrar el campo.",
              },
            },
          ],
        },
        {
          name: "ayuda",
          type: "text",
          label: "Ayuda",
          maxLength: 300,
          admin: { description: "Opcional: una línea bajo el campo." },
        },
        CAMPO_OPCIONES,
      ],
    },
    {
      type: "collapsible",
      label: "Botón y mensaje",
      admin: { initCollapsed: false },
      fields: [
        {
          name: "textoBoton",
          type: "text",
          label: "Texto del botón",
          maxLength: 60,
          admin: { placeholder: "Enviar" },
        },
        {
          name: "mensajeExito",
          type: "textarea",
          label: "Mensaje al enviar",
          maxLength: 400,
          admin: {
            placeholder: "Recibimos tu información. Gracias.",
            description: "Lo que ve la persona al enviar bien. Texto simple.",
          },
        },
      ],
    },
    {
      type: "collapsible",
      label: "Términos y condiciones (opcional)",
      admin: {
        initCollapsed: true,
        description:
          "Una segunda casilla obligatoria, además de la del tratamiento de datos (que siempre va). Déjala apagada si no la necesitas.",
      },
      fields: [
        {
          name: "terminosActivos",
          type: "checkbox",
          label: "Pedir «Acepto los términos»",
          defaultValue: false,
        },
        {
          name: "terminosTexto",
          type: "text",
          label: "Texto de la casilla",
          maxLength: 200,
          admin: { placeholder: "Acepto los términos y condiciones" },
        },
        {
          name: "terminosEnlace",
          type: "text",
          label: "Enlace de los términos",
          maxLength: 300,
          validate: (valor: unknown) => {
            const v = typeof valor === "string" ? valor.trim() : "";
            return v === "" || enlaceDeTerminos(v) !== null
              ? true
              : "Escribe una ruta del sitio (/terminos/) o una dirección que empiece por https://.";
          },
          admin: {
            placeholder: "/terminos-y-condiciones/",
            description:
              "Opcional. Una ruta del sitio o una dirección https://. Se abre en otra pestaña.",
          },
        },
      ],
    },
    {
      name: "correoAviso",
      type: "email",
      label: "Correo del aviso",
      admin: {
        position: "sidebar",
        description:
          "A este buzón llega un aviso por cada respuesta. Sin él, las respuestas se guardan igual y se ven en «Respuestas de formularios». En los previews el aviso va solo al buzón de pruebas.",
      },
    },
    {
      name: "avisoCorreo",
      type: "ui",
      admin: { components: { Field: "/components/admin/formularios/AvisoCorreoFormulario" } },
    },
  ],
  hooks: {
    // Identificador estable de cada campo y valor de cada opción: se generan una vez y no cambian.
    beforeValidate: [
      ({ data }) => {
        if (!data || !Array.isArray(data.campos)) return data;
        const usadas = new Set<string>(
          data.campos.map((c: { clave?: string | null }) => (c.clave ?? "").trim()).filter(Boolean),
        );
        for (const c of data.campos as {
          clave?: string | null;
          etiqueta?: string | null;
          opciones?: { valor?: string | null; etiqueta?: string | null }[] | null;
        }[]) {
          if (!(c.clave ?? "").trim() && (c.etiqueta ?? "").trim()) {
            const nueva = claveUnica(claveDeEtiqueta(c.etiqueta ?? ""), usadas);
            usadas.add(nueva);
            c.clave = nueva;
          }
          for (const o of c.opciones ?? []) {
            if (!(o.valor ?? "").trim() && (o.etiqueta ?? "").trim()) o.valor = o.etiqueta;
          }
        }
        return data;
      },
    ],
    afterChange: [
      ({ doc }) => {
        // La página que lleva el formulario (estática) se refresca al cambiarlo.
        revalidarTodoElSitio("formularios");
        return doc;
      },
    ],
  },
  timestamps: true,
};
