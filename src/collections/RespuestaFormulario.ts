import type { CollectionConfig } from "payload";

import { notificarRespuesta } from "./hooks/notificarRespuesta";
import { csvDeRespuestas, type RespuestaParaCsv } from "../lib/formulariosPublicos/csv";
import { esAdministrador, soloAdmin, soloPersonal } from "../lib/seguridad/acceso";

/**
 * RESPUESTAS DE FORMULARIOS (2026-11-27, tarea 7): lo que la gente envía por los formularios del
 * constructor. CONTIENEN DATOS PERSONALES (nombre, correo, teléfono, a veces la cédula): como
 * «Solicitudes», son privadas.
 *
 * - **Lectura:** solo el personal del panel (`soloPersonal`): ni la API pública ni anónimos.
 * - **Crear:** nadie por la API; las crea el servidor con la API local desde la acción del formulario
 *   (que ignora el control de acceso), después de validar cada campo contra la definición.
 * - **Editar:** nadie. Una respuesta es el registro de lo que se envió.
 * - **Borrar:** solo el Administrador.
 * - **CSV:** solo el Administrador (`/api/respuestas-formularios/exportar`), de un formulario (el
 *   filtro de la lista) y con las celdas neutralizadas contra fórmulas.
 *
 * Cada respuesta guarda la PRUEBA de la autorización del tratamiento de datos (Ley 1581): la casilla
 * va siempre, y aquí se anota que se marcó y el texto aceptado (la fecha es la de la respuesta).
 * Los valores se guardan con la etiqueta que tenía el campo al enviar: renombrar o quitar un campo
 * después no cambia lo ya recibido.
 */

const soloLectura = { readOnly: true } as const;

export const RespuestaFormulario: CollectionConfig = {
  slug: "respuestas-formularios",
  labels: { singular: "Respuesta de formulario", plural: "Respuestas de formularios" },
  admin: {
    useAsTitle: "formularioTitulo",
    group: "Mensajes recibidos",
    description:
      "Lo que la gente envía por los formularios del constructor. Contienen datos personales: no se publican y solo los ve el personal. Filtra por formulario para descargar el CSV (solo el Administrador).",
    components: { beforeList: ["/components/admin/formularios/BarraRespuestas"] },
  },
  defaultSort: "-createdAt",
  access: {
    read: soloPersonal,
    create: () => false,
    update: () => false,
    delete: soloAdmin,
  },
  fields: [
    {
      name: "formulario",
      type: "relationship",
      relationTo: "formularios",
      required: true,
      label: "Formulario",
      admin: soloLectura,
    },
    {
      name: "formularioTitulo",
      type: "text",
      label: "Título del formulario (al enviar)",
      admin: soloLectura,
    },
    {
      name: "valores",
      type: "array",
      label: "Respuestas",
      labels: { singular: "Respuesta", plural: "Respuestas" },
      admin: {
        ...soloLectura,
        components: { RowLabel: "/components/admin/formularios/EtiquetaRespuesta" },
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "etiqueta",
              type: "text",
              label: "Campo",
              admin: { ...soloLectura, width: "40%" },
            },
            {
              name: "valor",
              type: "text",
              label: "Respuesta",
              admin: { ...soloLectura, width: "60%" },
            },
          ],
        },
        { name: "clave", type: "text", admin: { ...soloLectura, hidden: true } },
        { name: "tipo", type: "text", admin: { ...soloLectura, hidden: true } },
      ],
    },
    {
      name: "autorizacionDatos",
      type: "checkbox",
      label: "Autorizó el tratamiento de datos",
      admin: {
        ...soloLectura,
        position: "sidebar",
        components: { Cell: "/components/admin/celdas/CeldaAutorizo" },
        description: "Ley 1581 de 2012: la casilla va siempre en estos formularios.",
      },
    },
    {
      name: "autorizacionTexto",
      type: "text",
      label: "Texto que aceptó",
      admin: { ...soloLectura, position: "sidebar" },
    },
    {
      name: "terminosAceptados",
      type: "checkbox",
      label: "Aceptó los términos",
      admin: {
        ...soloLectura,
        position: "sidebar",
        description: "Vacío si el formulario no los pedía.",
      },
    },
    {
      name: "terminosTexto",
      type: "text",
      label: "Texto de los términos",
      admin: { ...soloLectura, position: "sidebar" },
    },
    {
      name: "origen",
      type: "text",
      label: "Página de origen",
      admin: { ...soloLectura, position: "sidebar" },
    },
  ],
  hooks: { afterChange: [notificarRespuesta] },

  // CSV de las respuestas de UN formulario (el filtro de la lista): solo el Administrador.
  endpoints: [
    {
      path: "/exportar",
      method: "get",
      handler: async (req) => {
        if (!req.user) return Response.json({ mensaje: "Sin sesión." }, { status: 401 });
        if (!esAdministrador(req.user)) {
          return Response.json(
            { mensaje: "El CSV es solo para el Administrador." },
            { status: 403 },
          );
        }
        const where = req.query?.where as { formulario?: { equals?: string } } | undefined;
        const formularioId = where?.formulario?.equals;
        if (!formularioId || !/^\d{1,12}$/.test(String(formularioId))) {
          return Response.json(
            { mensaje: "Filtra la lista por un formulario para descargar su CSV." },
            { status: 400 },
          );
        }
        const { docs } = await req.payload.find({
          collection: "respuestas-formularios",
          where: { formulario: { equals: Number(formularioId) } },
          sort: "createdAt",
          limit: 10000,
          depth: 0,
          pagination: false,
          user: req.user,
          overrideAccess: false,
        });
        const filas: RespuestaParaCsv[] = docs.map((d) => ({
          createdAt: d.createdAt,
          valores: (d.valores ?? []).map((v) => ({
            clave: v.clave ?? "",
            etiqueta: v.etiqueta ?? "",
            valor: v.valor ?? "",
          })),
          autorizacionDatos: d.autorizacionDatos,
          terminosAceptados: d.terminosAceptados,
          origen: d.origen,
        }));
        const dia = new Date().toISOString().slice(0, 10);
        return new Response(csvDeRespuestas([], filas), {
          headers: {
            "content-type": "text/csv; charset=utf-8",
            "content-disposition": `attachment; filename="respuestas-formulario-${formularioId}-${dia}.csv"`,
            "cache-control": "no-store",
          },
        });
      },
    },
  ],
  timestamps: true,
};
