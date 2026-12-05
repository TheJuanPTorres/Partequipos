import net from "node:net";
import tls from "node:tls";

import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";

import { veredictoAlmacen } from "@/lib/blob/almacen";
import { leerSmtpEnVigor } from "@/lib/correo/servidor";

import { ALMACEN_EN_USO } from "./almacenamiento";

type Entorno = Record<string, string | undefined>;

/**
 * ESTADO DE LOS SERVICIOS de «Acerca del sitio» (tanda 31, T8), leído EN EL MOMENTO de abrir la
 * página (solo la ve el Administrador). Cada comprobación solo LEE, tiene su tiempo límite y nunca
 * devuelve un valor de una variable, un token, un usuario ni una contraseña: solo el veredicto y
 * un detalle redactado aquí.
 */
export type Nivel = "ok" | "aviso" | "fallo";
export type EstadoServicio = { nombre: string; nivel: Nivel; detalle: string; ms?: number };

/** Espera la promesa como mucho `ms`; si no, rechaza con «sin respuesta en N s». */
export async function conTiempoLimite<T>(p: Promise<T>, ms: number): Promise<T> {
  let reloj: ReturnType<typeof setTimeout> | undefined;
  const limite = new Promise<never>((_, rechazar) => {
    reloj = setTimeout(() => rechazar(new Error(`sin respuesta en ${ms / 1000} s`)), ms);
  });
  try {
    return await Promise.race([p, limite]);
  } finally {
    clearTimeout(reloj);
  }
}

/** Mide una comprobación: su resultado con los milisegundos, o «fallo» con un motivo corto. */
async function medir(
  nombre: string,
  comprobar: () => Promise<{ nivel: Nivel; detalle: string }>,
  limiteMs: number,
): Promise<EstadoServicio> {
  const inicio = Date.now();
  try {
    const r = await conTiempoLimite(comprobar(), limiteMs);
    return { nombre, ...r, ms: Date.now() - inicio };
  } catch (error) {
    return { nombre, nivel: "fallo", detalle: motivoCorto(error), ms: Date.now() - inicio };
  }
}

/** Un motivo de error corto y sin datos: el código de red si lo hay; si no, el mensaje recortado. */
export function motivoCorto(error: unknown): string {
  const e = error as { code?: unknown; message?: unknown } | null;
  if (e && typeof e.code === "string" && /^[A-Z_]+$/.test(e.code)) return `error ${e.code}`;
  const m = e && typeof e.message === "string" ? e.message : "error desconocido";
  // Una cadena de conexión o un token nunca deben salir: se corta en el primer «://» o «=».
  return m
    .split(/:\/\/|=/)[0]!
    .slice(0, 120)
    .trim();
}

/** «PostgreSQL 17.5» a partir de `select version()`. */
export function versionPostgres(texto: string): string {
  const m = /PostgreSQL\s+(\d+(?:\.\d+)?)/.exec(texto);
  return m ? `PostgreSQL ${m[1]}` : "PostgreSQL";
}

export async function comprobarBase(payload: Payload): Promise<EstadoServicio> {
  return medir(
    "Base de datos",
    async () => {
      const db = payload.db as unknown as {
        drizzle: { execute: (q: unknown) => Promise<{ rows?: Record<string, unknown>[] }> };
      };
      const r = await db.drizzle.execute(sql.raw("select version() as version"));
      const fila = (Array.isArray(r) ? r[0] : r.rows?.[0]) as { version?: unknown } | undefined;
      const version = typeof fila?.version === "string" ? versionPostgres(fila.version) : "";
      return { nivel: "ok", detalle: `Responde${version ? ` (${version})` : ""}.` };
    },
    8_000,
  );
}

/** Qué decir del token del almacén, sin el id del almacén ni el token. */
export function textoAlmacen(env: Entorno): { nivel: Nivel; detalle: string } {
  const v = veredictoAlmacen(env);
  const deEsteEntorno =
    env.VERCEL_ENV === "production" ? "el del sitio publicado" : "el de los previews";
  if (v.valido) return { nivel: "ok", detalle: `Almacén en uso: ${deEsteEntorno}.` };
  if (v.almacen === null)
    return { nivel: "fallo", detalle: "No hay credencial del almacén en este despliegue." };
  return {
    nivel: "fallo",
    detalle: `La credencial no es del almacén de este entorno (debería ser ${deEsteEntorno}). Las subidas se rechazan.`,
  };
}

export async function comprobarArchivos(
  payload: Payload,
  env: Entorno = process.env,
): Promise<EstadoServicio> {
  return medir(
    `Almacén de archivos (${ALMACEN_EN_USO.nombre})`,
    async () => {
      const credencial = textoAlmacen(env);
      if (credencial.nivel !== "ok") return credencial;
      const { docs } = await payload.find({
        collection: "media",
        depth: 0,
        limit: 1,
        overrideAccess: true,
        pagination: false,
        select: { _objectKey: true, filename: true, url: true },
        sort: "-updatedAt",
      });
      const url = (docs[0] as { url?: unknown } | undefined)?.url;
      if (typeof url !== "string" || !/^https:\/\//.test(url)) {
        return {
          nivel: "aviso",
          detalle: `${credencial.detalle} Sin imágenes para probar la lectura.`,
        };
      }
      const r = await fetch(url, { method: "HEAD", redirect: "manual", cache: "no-store" });
      if (r.ok) return { nivel: "ok", detalle: `${credencial.detalle} Sirve archivos.` };
      return {
        nivel: "fallo",
        detalle: `${credencial.detalle} La última imagen subida responde HTTP ${r.status}.`,
      };
    },
    8_000,
  );
}

/** ¿El saludo del servidor SMTP es el de «listo» (220)? */
export function saludoSmtpValido(saludo: string): boolean {
  return /^220[ -]/.test(saludo);
}

/**
 * Abre una conexión al servidor SMTP y lee su saludo; no se identifica ni envía nada. Prueba que
 * el servidor está y responde, no el usuario ni la contraseña (eso es «Enviar correo de prueba»).
 */
function saludoSmtp(host: string, port: number, ssl: boolean, limiteMs: number): Promise<string> {
  return new Promise((resolver, rechazar) => {
    const socket = ssl
      ? tls.connect({ host, port, servername: host, timeout: limiteMs })
      : net.connect({ host, port, timeout: limiteMs });
    let datos = "";
    const fin = (error?: Error) => {
      socket.destroy();
      if (error) rechazar(error);
      else resolver(datos);
    };
    socket.setEncoding("utf8");
    socket.on("data", (trozo: string) => {
      datos += trozo;
      if (datos.includes("\n")) {
        socket.write("QUIT\r\n");
        fin();
      }
    });
    socket.on("timeout", () => fin(new Error(`sin respuesta en ${limiteMs / 1000} s`)));
    socket.on("error", (e) => fin(e));
  });
}

export async function comprobarCorreo(payload: Payload): Promise<EstadoServicio> {
  return medir(
    "Correo de salida (SMTP)",
    async () => {
      const enVigor = await leerSmtpEnVigor(payload);
      if (enVigor.origen === "ninguno") {
        return {
          nivel: "aviso",
          detalle:
            "Sin configurar: los avisos de los formularios no se envían (las solicitudes se guardan igual).",
        };
      }
      const c = enVigor.config;
      const saludo = await saludoSmtp(c.host, c.port, c.cifrado === "ssl", 6_000);
      const donde = `${enVigor.origen === "panel" ? "el del panel" : "el de Vercel"}, ${c.host}:${c.port}`;
      return saludoSmtpValido(saludo)
        ? {
            nivel: "ok",
            detalle: `El servidor responde (${donde}). Para probar el envío, «Enviar correo de prueba» en «Correo y formularios».`,
          }
        : { nivel: "fallo", detalle: `El servidor no saluda como un SMTP (${donde}).` };
    },
    8_000,
  );
}

/** Las tres, en paralelo. */
export async function estadoDeLosServicios(payload: Payload): Promise<EstadoServicio[]> {
  return Promise.all([
    comprobarBase(payload),
    comprobarArchivos(payload),
    comprobarCorreo(payload),
  ]);
}
