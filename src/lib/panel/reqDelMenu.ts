import { createLocalReq, type Payload, type PayloadRequest } from "payload";

type Crear = (
  opciones: Parameters<typeof createLocalReq>[0],
  payload: Payload,
) => Promise<PayloadRequest>;

/**
 * La petición con la que consulta el menú del panel (`components/admin/Nav`). Payload no siempre
 * pasa `req` a `DefaultTemplate`: su 404 (`NotFoundPage`) no lo hace. Sin él, las consultas del
 * menú con `overrideAccess: false` iban SIN usuario, lanzaban «Forbidden» y tiraban la página
 * entera: cualquier URL inexistente del panel daba un error del servidor en vez de la 404
 * (tanda 31, 2026-12-04). Sin `req` y con usuario, se crea una petición local con ese usuario.
 */
export async function reqDelMenu(
  { payload, req, user }: { payload: Payload; req?: PayloadRequest; user?: unknown },
  crear: Crear = createLocalReq,
): Promise<PayloadRequest | undefined> {
  if (req) return req;
  if (!user) return undefined;
  return crear({ user: user as Parameters<typeof createLocalReq>[0]["user"] }, payload);
}
