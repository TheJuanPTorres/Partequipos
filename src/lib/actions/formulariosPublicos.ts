"use server";

import config from "@payload-config";
import { headers } from "next/headers";
import { getPayload } from "payload";

import type { EstadoPublico } from "@/lib/formulariosPublicos/estado";
import { procesarFormularioPublico } from "@/lib/formulariosPublicos/procesar";
import { limiteDeEnvios } from "@/lib/formularios/antiSpam";
import { getFormularioPublico } from "@/lib/queries/getFormularioPublico";
import { verificarTurnstile } from "@/lib/turnstile";

/**
 * Envío de los formularios del constructor. Todo lo que importa pasa en el servidor: la definición
 * del formulario (la que está guardada, no la que diga el navegador), la validación de CADA campo,
 * Turnstile y guardar. La decisión vive en `procesarFormularioPublico` (con pruebas). El fichero solo
 * exporta la acción: un «use server» no puede exportar otra cosa (por eso el estado vive aparte).
 */
export async function enviarFormularioPublico(
  _anterior: EstadoPublico,
  formData: FormData,
): Promise<EstadoPublico> {
  const cabeceras = await headers();
  const ip =
    cabeceras.get("cf-connecting-ip") ??
    cabeceras.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    undefined;

  return procesarFormularioPublico(formData, {
    ip,
    // El mismo límite por IP de las solicitudes: en memoria, sin guardar la IP (antiSpam.ts).
    permitirIp: (direccion) => limiteDeEnvios.permitir(direccion),
    cargarFormulario: (id) => getFormularioPublico(id),
    verificar: verificarTurnstile,
    guardar: async (r) => {
      const payload = await getPayload({ config });
      // La API local ignora el control de acceso: la colección puede tener `create: false`.
      await payload.create({
        collection: "respuestas-formularios",
        data: {
          formulario: Number(r.formularioId),
          formularioTitulo: r.formularioTitulo,
          valores: r.valores.map((v) => ({
            clave: v.clave,
            etiqueta: v.etiqueta,
            tipo: v.tipo,
            valor: v.valor,
          })),
          // Prueba de la autorización del tratamiento de datos (Ley 1581): solo se llega aquí con
          // la casilla marcada; la fecha es la de la respuesta (`createdAt`).
          autorizacionDatos: true,
          autorizacionTexto: r.autorizacionTexto,
          ...(r.terminos !== null
            ? { terminosAceptados: r.terminos, terminosTexto: r.terminosTexto }
            : {}),
          origen: r.origen,
        },
      });
    },
    registrarError: (error) => {
      console.error("[formularios] No se pudo guardar una respuesta:", error);
    },
  });
}
