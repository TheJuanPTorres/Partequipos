import type { Payload } from "payload";

import { enlaceWhatsApp } from "../whatsapp";

/** El contacto de soporte listo para pintar; `null` si el global está vacío («sin configurar»). */
export type ContactoSoporte = {
  correo: string | null;
  whatsapp: { numero: string; href: string } | null;
};

const lleno = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);

/** Decide qué se muestra a partir de lo guardado en el global `soporte`. Pura, para las pruebas. */
export function contactoDeSoporte(
  global: { correo?: unknown; whatsapp?: unknown } | null | undefined,
): ContactoSoporte | null {
  const correo = lleno(global?.correo);
  const numero = lleno(global?.whatsapp);
  const enlace = numero ? enlaceWhatsApp(numero) : undefined;
  const whatsapp = numero && enlace ? { numero, href: enlace.href } : null;
  return correo || whatsapp ? { correo, whatsapp } : null;
}

/** Lee el global en cada visita (sin caché: guardar se ve en la siguiente carga). */
export async function cargarContactoSoporte(payload: Payload): Promise<ContactoSoporte | null> {
  try {
    const g = await payload.findGlobal({ slug: "soporte", depth: 0 });
    return contactoDeSoporte(g);
  } catch (error) {
    console.error("[acerca] no se pudo leer el global «Soporte»:", error);
    return null;
  }
}
