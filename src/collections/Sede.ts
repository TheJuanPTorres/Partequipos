import type { CollectionConfig } from "payload";

import { validarLatitud, validarLongitud } from "../lib/fields/reglasPortada";
import { borradoAdmin, escrituraContenido, lecturaContenido } from "../lib/seguridad/acceso";
import { revalidarMarcasDeRepuestos } from "../lib/revalidation";
import { validarCoordenadas, validarEnlaceMaps } from "../lib/sedes/enlaceMaps";
import { revalidarPortada } from "./hooks/portadaHooks";
import { conPestanas } from "../lib/fields/pestanasFicha";

const portada = revalidarPortada("sedes");

/**
 * Sedes de Partequipos: el globo de la sección 9 de la home de ux-9.
 *
 * **No tienen URL propia**, como los equipos usados: el sitio actual no tiene
 * una página por sede, así que no se inventan URLs. Por eso no llevan slug.
 *
 * Una sede tiene VARIAS líneas de negocio, cada una con su dirección: en Bogotá
 * maquinaria, repuestos y almacén están en sitios distintos, y en Antioquia en
 * dos municipios (Guarne y Medellín). De ahí el array de líneas.
 *
 * Coordenadas en dos números y no en un campo `point`: en Postgres, `point`
 * exige la extensión PostGIS, que no está activada y es una dependencia de
 * infraestructura más para la base del cliente (§10.7).
 *
 * Los datos de ux-9 son de una maqueta: las direcciones y teléfonos se
 * confirman con el cliente antes de publicarse o de ir al JSON-LD
 * (docs/diseno/analisis-home-ux9.md §1).
 *
 * Fase G (2026-10-02): como en ux-9, la ficha lleva la etiqueta «Ciudad,
 * Departamento» (`ciudad` y `departamento`) y el teléfono va POR LÍNEA, no por
 * sede: en Antioquia cada línea tiene el suyo. El array `telefonos` de la sede
 * se quitó (estaba vacío en todas las bases).
 */
export const Sede: CollectionConfig = {
  slug: "sedes",
  labels: { singular: "Sede", plural: "Sedes" },
  admin: {
    useAsTitle: "nombre",
    defaultColumns: ["nombre", "orden"],
    group: "Empresa y sedes",
    description: "Sedes del mapa de la portada. No generan URLs propias.",
  },
  /*
   * ORDEN POR ARRASTRE (2026-11-19, dirección; informe del panel §6): `_order` oculto de Payload,
   * con el orden inicial de hoy puesto por la migración `orden_resto`. Lo nuevo entra al final. La
   * web lo usa cuando se pasen sus consultas a `_order` (§6.3).
   */
  orderable: true,
  access: {
    read: lecturaContenido,
    create: escrituraContenido,
    update: escrituraContenido,
    delete: borradoAdmin,
  },
  hooks: {
    // La portada y las páginas de marca y tipo de repuestos (sedes compactas) las muestran.
    afterChange: [
      portada.afterChange,
      ({ doc }) => {
        revalidarMarcasDeRepuestos(`sedes ${doc?.id ?? ""}`);
        return doc;
      },
    ],
    afterDelete: [
      portada.afterDelete,
      ({ doc }) => {
        revalidarMarcasDeRepuestos(`sedes ${doc?.id ?? ""} borrada`);
        return doc;
      },
    ],
  },
  // Con `orderable`, la lista se ordena por el arrastre (sin esto, avisa de que hay que ordenar
  // por «Orden» antes de arrastrar).
  defaultSort: "_order",
  fields: conPestanas(
    [
      {
        name: "nombre",
        type: "text",
        required: true,
        label: "Nombre",
        admin: {
          description:
            "Nombre de la sede. La ficha dice «Sede <nombre>». Ej. «Bogotá», «Antioquia».",
        },
      },
      {
        type: "row",
        fields: [
          {
            name: "ciudad",
            type: "text",
            required: true,
            label: "Ciudad",
            admin: { width: "50%", description: "Ej. «Medellín» en la sede Antioquia." },
          },
          {
            name: "departamento",
            type: "text",
            required: true,
            label: "Departamento",
            admin: {
              width: "50%",
              description: "Ej. «Antioquia». Etiqueta: «Ciudad, Departamento».",
            },
          },
        ],
      },
      {
        type: "row",
        fields: [
          {
            name: "latitud",
            type: "number",
            required: true,
            label: "Latitud",
            validate: validarLatitud,
            admin: { step: 0.000001, width: "50%" },
          },
          {
            name: "longitud",
            type: "number",
            required: true,
            label: "Longitud",
            validate: validarLongitud,
            admin: { step: 0.000001, width: "50%" },
          },
        ],
      },
      {
        name: "lineas",
        type: "array",
        label: "Líneas de negocio",
        labels: { singular: "Línea", plural: "Líneas" },
        admin: {
          description:
            "Cada línea con su dirección y, si se tiene, su enlace de Google Maps. Ej. Maquinaria · Diagonal 16 # 96 G – 85. Puede quedar vacía mientras se consiguen los datos de la sede: entonces solo sale su nombre y su punto en el mapa.",
        },
        fields: [
          { name: "linea", type: "text", required: true, label: "Línea" },
          {
            name: "localidad",
            type: "text",
            label: "Municipio",
            admin: { description: "Solo si no es el de la sede. Ej. «Guarne» en Antioquia." },
          },
          { name: "direccion", type: "text", required: true, label: "Dirección" },
          {
            name: "telefono",
            type: "text",
            label: "Teléfono",
            admin: {
              description:
                "Opcional: si la sede no tiene teléfono, déjalo vacío. Con indicativo. Ej. (601) 492 62 60.",
            },
          },
          {
            name: "enlaceMaps",
            type: "text",
            label: "Enlace de Google Maps",
            validate: validarEnlaceMaps,
            admin: {
              description:
                "Opcional, y lo más exacto para «Ver en Google Maps». Cómo copiarlo: abre Google Maps, busca el sitio y haz clic en él, pulsa «Compartir» y luego «Copiar enlace», y pégalo aquí (empieza por https://maps.app.goo.gl/). Si lo dejas vacío, el botón usa las coordenadas de abajo y, si tampoco hay, busca la dirección escrita, que a veces lleva a otro sitio.",
            },
          },
          {
            name: "coordenadas",
            type: "text",
            label: "Coordenadas",
            validate: validarCoordenadas,
            admin: {
              description:
                "Opcional: solo se usan si no hay enlace. Latitud y longitud con punto decimal, separadas por una coma. Ej. 4.6467, -74.1287. Cómo copiarlas: en Google Maps, clic derecho sobre el punto exacto y clic en los números que salen arriba del menú.",
            },
          },
        ],
      },
      { name: "foto", type: "upload", relationTo: "media", label: "Foto" },
      {
        name: "tipo",
        type: "select",
        label: "Tipo de sede",
        defaultValue: "secundaria",
        options: [
          { label: "Principal", value: "principal" },
          { label: "Secundaria", value: "secundaria" },
        ],
        admin: {
          position: "sidebar",
          description:
            "En el mapa, la principal lleva un punto más grande con doble círculo y la secundaria uno más pequeño con un solo círculo. La lista dice de cuál se trata.",
        },
      },
      {
        name: "orden",
        type: "number",
        label: "Orden",
        admin: {
          position: "sidebar",
          description:
            "Ya no se usa: la web pone las sedes en el orden de la lista. Para cambiarlo, arrastra las filas por su asa en la lista de Sedes.",
        },
      },
    ],
    { fotos: { foto: "tarjeta" } },
  ),
};
