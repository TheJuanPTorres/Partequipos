import type { Payload } from "payload";

import { agregarSinonimo, limpiarSinonimo } from "./sinonimoNuevo";
import { gruposDelPanel } from "./sinonimos";

/**
 * «CREAR SINÓNIMO» DESDE UNA BÚSQUEDA SIN RESULTADO: lo que hace el endpoint
 * `POST /api/busquedas-sin-resultado/<id>/sinonimo/` (2026-11-28).
 *
 * 1. Solo el personal del panel, y todo con SU acceso (`overrideAccess: false`): leer la búsqueda,
 *    leer y guardar el global «Buscador» y, si lo pide, borrar la búsqueda ya atendida.
 * 2. Antes de guardar se PRUEBA por efecto: con el sinónimo puesto, ¿encuentra algo? Si la palabra
 *    de destino tampoco está en el catálogo, no se guarda y se dice (un sinónimo que no encuentra
 *    nada solo ensucia la lista). Si la prueba no se puede hacer, se guarda igual.
 * 3. Guardar el global ya refresca el buscador (su gancho invalida `datos:busqueda`).
 *
 * El buscador aplica los sinónimos PALABRA A PALABRA: una frase a la izquierda («uñas de balde»)
 * no se aplicaría. Por eso el panel deja corregir el término antes de guardar, y aquí se avisa.
 */

type Cuerpo = { termino?: unknown; apunta?: unknown; quitar?: unknown };

export type RespuestaSinonimo = {
  status: number;
  ok: boolean;
  mensaje: string;
  /** La búsqueda se borró de la lista (ya encuentra resultados y se pidió quitarla). */
  quitada?: boolean;
};

type Entrada = {
  payload: Payload;
  user: unknown;
  esPersonal: boolean;
  id: unknown;
  cuerpo: unknown;
  /** Para las pruebas: cuántos resultados da `consulta` con esos sinónimos propios (null = no se sabe). */
  contar?: (consulta: string, sinonimos: string) => Promise<number | null>;
};

/** Cuántos resultados daría una consulta con el catálogo de hoy y ESTOS sinónimos propios. */
async function contarConSinonimos(consulta: string, sinonimos: string): Promise<number | null> {
  try {
    const [{ indiceActual }, { crearIndice, buscarEnIndice }] = await Promise.all([
      import("./servidor"),
      import("./motor"),
    ]);
    const { docs } = await indiceActual();
    return buscarEnIndice(crearIndice(docs, gruposDelPanel(sinonimos)), consulta, {}, 1).total;
  } catch (error) {
    console.error("[buscador] no se pudo probar el sinónimo antes de guardarlo:", error);
    return null;
  }
}

const plural = (n: number) => `${n} resultado${n === 1 ? "" : "s"}`;

export async function crearSinonimoDesdeBusqueda(entrada: Entrada): Promise<RespuestaSinonimo> {
  const { payload, esPersonal, contar = contarConSinonimos } = entrada;
  if (!entrada.user || !esPersonal) {
    return { status: 401, ok: false, mensaje: "Inicia sesión en el panel para crear sinónimos." };
  }
  const user = entrada.user as never;
  const id = typeof entrada.id === "string" || typeof entrada.id === "number" ? entrada.id : "";
  const cuerpo = (
    entrada.cuerpo && typeof entrada.cuerpo === "object" ? entrada.cuerpo : {}
  ) as Cuerpo;

  const busqueda = id
    ? await payload.findByID({
        collection: "busquedas-sin-resultado",
        id,
        depth: 0,
        user,
        overrideAccess: false,
        disableErrors: true,
      })
    : null;
  if (!busqueda) {
    return {
      status: 404,
      ok: false,
      mensaje: "Esa búsqueda ya no está en la lista. Recarga la página.",
    };
  }

  const ajustes = await payload.findGlobal({
    slug: "buscador",
    depth: 0,
    user,
    overrideAccess: false,
  });
  // El término nace con lo que buscaron; el editor puede haberlo corregido (dejar la palabra clave).
  const termino = limpiarSinonimo(cuerpo.termino) || busqueda.texto;
  const cambio = agregarSinonimo(ajustes.sinonimos, termino, cuerpo.apunta);
  if (!cambio.ok) return { status: 400, ok: false, mensaje: cambio.mensaje };

  const conTermino = await contar(cambio.termino, cambio.texto);
  if (conTermino === 0) {
    const frase = cambio.termino.trim().includes(" ");
    return {
      status: 422,
      ok: false,
      mensaje: frase
        ? `No se guardó: con ese sinónimo, «${cambio.termino}» seguiría sin encontrar nada. El buscador aplica los sinónimos palabra a palabra: deja en el primer campo solo la palabra que no conoce.`
        : `No se guardó: «${cambio.apunta}» tampoco encuentra nada en el catálogo. Prueba con otra palabra (por ejemplo, el nombre de la categoría o de la máquina).`,
    };
  }

  if (cambio.cambio !== "estaba") {
    await payload.updateGlobal({
      slug: "buscador",
      data: { sinonimos: cambio.texto },
      depth: 0,
      user,
      overrideAccess: false,
    });
  }

  const conBusqueda =
    cambio.termino === busqueda.texto ? conTermino : await contar(busqueda.texto, cambio.texto);
  let quitada = false;
  if (cuerpo.quitar === true && conBusqueda !== null && conBusqueda > 0) {
    try {
      await payload.delete({
        collection: "busquedas-sin-resultado",
        id: busqueda.id,
        user,
        overrideAccess: false,
      });
      quitada = true;
    } catch (error) {
      console.error("[buscador] sinónimo guardado, pero no se pudo quitar la búsqueda:", error);
    }
  }

  const guardado =
    cambio.cambio === "estaba"
      ? `«${cambio.termino}» = «${cambio.apunta}» ya estaba en «Sinónimos propios».`
      : cambio.cambio === "sumado"
        ? `Guardado: «${cambio.termino}» se sumó al grupo de «${cambio.apunta}».`
        : `Guardado: «${cambio.termino}» = «${cambio.apunta}».`;
  const efecto =
    conBusqueda === null
      ? ""
      : conBusqueda > 0
        ? ` Buscar «${busqueda.texto}» ya encuentra ${plural(conBusqueda)}.`
        : ` Pero buscar «${busqueda.texto}» entero sigue sin encontrar nada: se queda en la lista.`;
  return { status: 200, ok: true, mensaje: `${guardado}${efecto}`, quitada };
}
