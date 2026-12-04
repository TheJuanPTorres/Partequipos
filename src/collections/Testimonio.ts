import {
  ValidationError,
  type CollectionBeforeChangeHook,
  type CollectionBeforeValidateHook,
  type CollectionConfig,
  type Where,
} from "payload";

import {
  TESTIMONIOS_PUBLICOS,
  exentoDeAutorizacion,
  publicadoEfectivo,
  validarCita,
  validarPublicacionTestimonio,
  validarVideoDelCliente,
} from "../lib/fields/reglasPortada";
import { borradoAdmin, escrituraContenido, lecturaFiltrada } from "../lib/seguridad/acceso";
import { validarYouTube, videoDeYouTube } from "../lib/fields/youtube";
import { revalidarPortada } from "./hooks/portadaHooks";
import { avisoField } from "../lib/fields/avisoField";
import { conPestanas } from "../lib/fields/pestanasFicha";

const portada = revalidarPortada("testimonios");

/**
 * Por la API, el personal del panel lee todo; con el token de lectura, SOLO lo
 * publicado y autorizado; sin sesión ni token, nada (`lecturaFiltrada`).
 * Con el token se devuelve una CONSULTA, no `false`: la respuesta sale en 200 con menos
 * filas, así que esto se verifica por el efecto, no por el código (§10.15).
 */
const leerTestimonios = lecturaFiltrada(TESTIMONIOS_PUBLICOS as unknown as Where);

/**
 * RECHAZA, con error visible, la petición que pide publicar sin autorización.
 *
 * Tiene que ser `beforeValidate` y no `beforeChange`: en Payload 3 los ganchos
 * `beforeChange` de colección corren ANTES de validar los campos, así que un
 * `beforeChange` que corrige el dato deja a la validación sin nada que
 * rechazar. Medido: el editor «publicaba», no veía error, y el testimonio
 * quedaba sin publicar sin que lo supiera.
 *
 * Solo en el PASO a publicado (no lo estaba y ahora sí). En una actualización
 * Payload entrega `data` ya mezclado con lo guardado, así que retirar la
 * autorización de uno publicado llega con `publicado: true`: eso NO da error,
 * lo despublica el gancho de abajo, que es lo que se quiere (quitarlo de la web
 * cuanto antes). Medido: la primera versión lo rechazaba.
 */
const noPublicarSinAutorizacion: CollectionBeforeValidateHook = ({ data, originalDoc, req }) => {
  if (data?.publicado !== true || originalDoc?.publicado === true) return data;
  const autorizado = data.autorizacionUso ?? originalDoc?.autorizacionUso;
  const exento = exentoDeAutorizacion(
    data.videoDelCliente ?? originalDoc?.videoDelCliente,
    !!videoDeYouTube(data.youtube ?? originalDoc?.youtube),
  );
  const veredicto = validarPublicacionTestimonio(true, autorizado, exento);
  if (veredicto === true) return data;
  throw new ValidationError({
    collection: "testimonios",
    errors: [{ path: "publicado", message: veredicto }],
    req,
  });
};

/**
 * RED DETRÁS: el servidor nunca guarda «publicado» sin autorización.
 * En una actualización PARCIAL un campo puede no venir en la petición: se toma
 * el valor ya guardado, para no despublicar por omisión uno autorizado.
 */
const sinAutorizacionNoSePublica: CollectionBeforeChangeHook = ({ data, originalDoc }) => ({
  ...data,
  publicado: publicadoEfectivo(
    data.publicado ?? originalDoc?.publicado,
    data.autorizacionUso ?? originalDoc?.autorizacionUso,
    exentoDeAutorizacion(
      data.videoDelCliente ?? originalDoc?.videoDelCliente,
      !!videoDeYouTube(data.youtube ?? originalDoc?.youtube),
    ),
  ),
});

/**
 * Testimonios de clientes: la sección 10 de la home de ux-9.
 *
 * SON PERSONAS REALES. Publicar su nombre, foto y cita con fines comerciales
 * exige su autorización (Ley 1581 de 2012; licencia L4 de
 * docs/diseno/decisiones-home-ux9.md). La protección práctica es doble:
 *
 * 1. **No se puede publicar sin la autorización marcada**: el campo `publicado`
 *    lo valida, y un gancho lo fuerza a `false` en el servidor si falta —
 *    también al RETIRAR la autorización de uno ya publicado.
 * 2. **El público no lee lo no publicado**: el acceso de lectura filtra.
 *
 * Un testimonio nuevo nace SIN publicar.
 */
export const Testimonio: CollectionConfig = {
  slug: "testimonios",
  labels: { singular: "Testimonio", plural: "Testimonios" },
  admin: {
    useAsTitle: "nombre",
    defaultColumns: ["nombre", "empresa", "autorizacionUso", "publicado"],
    group: "Portada",
    description:
      "Testimonios de la portada. Un testimonio no se publica sin la autorización de uso de la persona.",
  },
  /*
   * ORDEN POR ARRASTRE (2026-11-19, dirección; informe del panel §6): `_order` oculto de Payload,
   * con el orden inicial de hoy puesto por la migración `orden_resto`. Lo nuevo entra al final. La
   * web lo usa cuando se pasen sus consultas a `_order` (§6.3).
   */
  orderable: true,
  access: {
    read: leerTestimonios,
    create: escrituraContenido,
    update: escrituraContenido,
    delete: borradoAdmin,
  },
  hooks: {
    beforeValidate: [noPublicarSinAutorizacion],
    beforeChange: [sinAutorizacionNoSePublica],
    afterChange: [portada.afterChange],
    afterDelete: [portada.afterDelete],
  },
  // Con `orderable`, la lista se ordena por el arrastre (sin esto, avisa de que hay que ordenar
  // por «Orden» antes de arrastrar).
  defaultSort: "_order",
  fields: conPestanas(
    [
      { name: "nombre", type: "text", required: true, label: "Nombre de la persona" },
      { name: "empresa", type: "text", label: "Empresa" },
      { name: "ciudad", type: "text", label: "Ciudad o departamento" },
      {
        name: "cita",
        type: "textarea",
        label: "Testimonio",
        validate: (
          valor: unknown,
          { siblingData }: { siblingData: { videoDelCliente?: boolean; youtube?: string } },
        ) =>
          validarCita(
            valor,
            exentoDeAutorizacion(
              siblingData?.videoDelCliente,
              !!videoDeYouTube(siblingData?.youtube),
            ),
          ),
        admin: {
          description:
            "La frase de la persona. Es opcional solo en un vídeo ya publicado en el canal de YouTube de Partequipos (casilla de abajo).",
        },
      },
      { name: "foto", type: "upload", relationTo: "media", label: "Foto" },
      {
        name: "video",
        type: "relationship",
        relationTo: "videos",
        label: "Vídeo del testimonio",
        admin: {
          description: "Opcional. Un MP4 propio; para YouTube, el campo de abajo.",
        },
      },
      /*
       * Fase H: en ux-9 los cuatro testimonios abren un vídeo de YouTube con su
       * segundo de inicio (la nota de la fase B decía que ninguno tenía vídeo:
       * era falsa). Se abre desde youtube-nocookie.com y solo al pulsar.
       */
      {
        name: "youtube",
        type: "text",
        label: "Vídeo de YouTube del testimonio",
        validate: validarYouTube,
        admin: {
          description: "Opcional. Enlace de YouTube; si lleva «&t=21s», empieza en ese segundo.",
        },
      },
      {
        name: "videoDelCliente",
        type: "checkbox",
        label: "Vídeo ya publicado en el canal de YouTube de Partequipos",
        defaultValue: false,
        validate: (valor: unknown, { siblingData }: { siblingData: { youtube?: string } }) =>
          validarVideoDelCliente(valor, !!videoDeYouTube(siblingData?.youtube)),
        admin: {
          description:
            "Márcala solo si el vídeo del enlace de YouTube ya está publicado en el canal de Partequipos. Entonces la frase y la autorización de uso son opcionales. Si más adelante llegan, añádelas aquí.",
        },
      },
      {
        type: "collapsible",
        label: "Autorización de uso",
        admin: { initCollapsed: false },
        fields: [
          {
            name: "autorizacionUso",
            type: "checkbox",
            label:
              "Tengo la autorización firmada de esta persona para publicar su nombre, foto y testimonio",
            defaultValue: false,
            admin: { components: { Cell: "/components/admin/celdas/CeldaAutorizacion" } },
          },
          {
            name: "fechaAutorizacion",
            type: "date",
            label: "Fecha de la autorización",
            admin: { condition: (_, s) => s?.autorizacionUso === true },
            validate: (
              valor: unknown,
              { siblingData }: { siblingData: { autorizacionUso?: boolean } },
            ) =>
              siblingData?.autorizacionUso === true && !valor
                ? "Indica la fecha de la autorización."
                : true,
          },
          {
            name: "referenciaAutorizacion",
            type: "text",
            label: "Dónde está el documento",
            admin: {
              condition: (_, s) => s?.autorizacionUso === true,
              description: "Para poder encontrarlo si la persona pide retirar su testimonio.",
            },
          },
        ],
      },
      // Junto a «Publicado»: sin la autorización no se puede publicar (F4).
      avisoField("avisoAutorizacion", "AvisoAutorizacion", { sidebar: true }),
      {
        name: "publicado",
        type: "checkbox",
        label: "Publicado",
        defaultValue: false,
        validate: (
          valor: unknown,
          {
            siblingData,
          }: {
            siblingData: { autorizacionUso?: boolean; videoDelCliente?: boolean; youtube?: string };
          },
        ) =>
          validarPublicacionTestimonio(
            valor,
            siblingData?.autorizacionUso,
            exentoDeAutorizacion(
              siblingData?.videoDelCliente,
              !!videoDeYouTube(siblingData?.youtube),
            ),
          ),
        admin: {
          components: { Cell: "/components/admin/celdas/CeldaPublicado" },
          position: "sidebar",
          description:
            "Solo se puede marcar con la autorización de uso marcada, o con la casilla del vídeo ya publicado en el canal de Partequipos.",
        },
      },
      { name: "orden", type: "number", label: "Orden", admin: { position: "sidebar" } },
    ],
    { fotos: { foto: "tarjeta" } },
  ),
};
