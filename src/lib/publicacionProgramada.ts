import { timingSafeEqual } from "node:crypto";

import type { PayloadRequest } from "payload";

import { esPersonal } from "./seguridad/acceso";

/**
 * PUBLICACIÓN PROGRAMADA (2026-11-28, dirección; aparcado de B en COLA.md).
 *
 * Con `schedulePublish` en los borradores (`VERSIONES_CON_BORRADORES`), Payload 3.89 añade la
 * tarea `schedulePublish` y la colección de trabajos `payload-jobs` (oculta, sin acceso por la
 * API). «Programar» en el panel encola un trabajo con `waitUntil` = la fecha elegida; al
 * ejecutarse, hace `payload.update({ _status })` con el usuario que lo programó, así que pasan
 * los ganchos de siempre (validación de la dirección web, enlaces, revalidación de la página).
 *
 * NADA EJECUTA LA COLA POR SÍ SOLO EN VERCEL (el `autoRun` de Payload no vale en serverless):
 * lo hace un Vercel Cron que llama a `GET /api/payload-jobs/run`. Vercel manda en esa llamada
 * `Authorization: Bearer <CRON_SECRET>` si la variable existe; aquí solo se acepta eso. Sin
 * `CRON_SECRET`, nadie puede ejecutar la cola por HTTP (lo programado espera).
 */

/** Un secreto más corto que esto no se acepta (la documentación de Vercel pide ≥ 16). */
const LARGO_MINIMO = 16;

/** ¿La cabecera `Authorization` es exactamente `Bearer <secreto>`? Comparación en tiempo constante. */
export function bearerDelCronValido(
  autorizacion: string | null | undefined,
  secreto: string | undefined,
): boolean {
  if (!secreto || secreto.length < LARGO_MINIMO || !autorizacion) return false;
  const esperado = Buffer.from(`Bearer ${secreto}`);
  const recibido = Buffer.from(autorizacion);
  return recibido.length === esperado.length && timingSafeEqual(recibido, esperado);
}

/** `jobs.access.run`: solo el cron de Vercel, con su secreto. Ni el personal ni el público. */
export const ejecutarColaSoloCron = ({ req }: { req: PayloadRequest }): boolean =>
  bearerDelCronValido(req.headers.get("authorization"), process.env.CRON_SECRET);

/** `jobs.access.queue` y `cancel`: solo el personal con sesión. */
export const colaSoloPersonal = ({ req }: { req: PayloadRequest }): boolean =>
  esPersonal(req.user ?? null);
